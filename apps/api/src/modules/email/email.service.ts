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

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly prisma: PrismaService) {}

  async send(input: SendEmailInput) {
    let status: EmailStatus = 'SENT';
    let provider = 'mock';
    let providerId: string | undefined;
    let error: string | undefined;

    const apiKey = process.env.RESEND_API_KEY;
    if (apiKey) {
      provider = 'resend';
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
            subject: input.subject,
            html: `<div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#0B1B26">${input.body
              .split('\n')
              .map((line) => `<p>${line || '&nbsp;'}</p>`)
              .join('')}</div>`,
          }),
        });
        if (!response.ok) {
          status = 'FAILED';
          error = await response.text();
        } else {
          const data = (await response.json()) as { id?: string };
          providerId = data.id;
        }
      } catch (err) {
        status = 'FAILED';
        error = err instanceof Error ? err.message : 'Email provider failed';
      }
    } else {
      this.logger.log(`[mock email] ${input.to} — ${input.subject}`);
    }

    return this.prisma.emailNotification.create({
      data: {
        agencyId: input.agencyId,
        leadId: input.leadId,
        viewingId: input.viewingId,
        toEmail: input.to,
        subject: input.subject,
        body: input.body,
        status,
        provider,
        providerId,
        error,
        sentAt: status === 'SENT' ? new Date() : null,
      },
    });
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
