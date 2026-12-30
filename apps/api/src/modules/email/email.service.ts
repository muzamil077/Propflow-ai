import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { EmailStatus } from '@propflow/shared';

export interface SendEmailInput {
  agencyId: string;
  to: string;
  subject: string;
  body: string;
  leadId?: string;
  viewingId?: string;
}

const EMAIL_PROVIDER_TIMEOUT_MS = 10_000;
const MAX_ERROR_LENGTH = 2_000;

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);
}

export function renderEmailHtml(body: string): string {
  const paragraphs = body
    .split(/\r?\n/)
    .map((line) => `<p>${line ? escapeHtml(line) : '&nbsp;'}</p>`)
    .join('');
  return `<div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#0B1B26">${paragraphs}</div>`;
}

function sanitizeSubject(subject: string): string {
  return subject.replace(/[\r\n]+/g, ' ').trim().slice(0, 998);
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      return 'Email provider request timed out.';
    }
    return error.message || error.name;
  }
  return 'Email provider failed';
}

function truncate(value: string, max = MAX_ERROR_LENGTH): string {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

export class EmailDeliveryError extends Error {
  constructor(
    message: string,
    readonly notificationId: string,
  ) {
    super(message);
    this.name = 'EmailDeliveryError';
  }
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly prisma: PrismaService) {}

  private async markFailedAndThrow(recordId: string, error: string): Promise<never> {
    this.logger.warn(`Email delivery failed for notification ${recordId}: ${error}`);
    await this.prisma.emailNotification.update({
      where: { id: recordId },
      data: { status: 'FAILED', error },
    });
    throw new EmailDeliveryError(
      `Email delivery failed for notification ${recordId}: ${error}`,
      recordId,
    );
  }

  async send(input: SendEmailInput) {
    const apiKey = process.env.RESEND_API_KEY;
    const provider = apiKey ? 'resend' : 'mock';
    const subject = sanitizeSubject(input.subject);

    // Persist the outbox row before calling the provider. If the database is
    // unavailable the provider is never contacted, and every attempt is
    // auditable even when the provider call later fails or times out.
    const record = await this.prisma.emailNotification.create({
      data: {
        agencyId: input.agencyId,
        leadId: input.leadId,
        viewingId: input.viewingId,
        toEmail: input.to,
        subject,
        body: input.body,
        status: 'QUEUED',
        provider,
      },
    });

    if (!apiKey) {
      this.logger.log(`[mock email] ${input.to} — ${subject}`);
      return this.prisma.emailNotification.update({
        where: { id: record.id },
        data: { status: 'SENT', sentAt: new Date() },
      });
    }

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM ?? 'PropFlow AI <hello@propflow.ai>',
          to: input.to,
          subject,
          html: renderEmailHtml(input.body),
        }),
        signal: AbortSignal.timeout(EMAIL_PROVIDER_TIMEOUT_MS),
      });

      if (!response.ok) {
        const responseText = await response.text().catch(() => '');
        const error = truncate(responseText || `Resend responded with HTTP ${response.status}.`);
        return this.markFailedAndThrow(record.id, error);
      }

      let providerId: string | undefined;
      try {
        const data = (await response.json()) as { id?: string };
        providerId = data.id;
      } catch {
        providerId = undefined;
      }

      return this.prisma.emailNotification.update({
        where: { id: record.id },
        data: { status: 'SENT', providerId, sentAt: new Date() },
      });
    } catch (error) {
      const message = truncate(errorMessage(error));
      return this.markFailedAndThrow(record.id, message);
    }
  }

  async list(agencyId: string, status?: string) {
    return this.prisma.emailNotification.findMany({
      where: { agencyId, ...(status ? { status: status as EmailStatus } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { lead: { select: { id: true, firstName: true, lastName: true } } },
    });
  }
}
