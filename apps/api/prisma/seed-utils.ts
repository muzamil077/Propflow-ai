import type { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

export const DEMO_PASSWORD = 'Demo1234!';

export async function hashPassword() {
  return bcrypt.hash(DEMO_PASSWORD, 10);
}

/** A date in Dubai time (UTC+4, no daylight saving). */
export function dubaiDate(dayOffset: number, time = '10:00'): Date {
  const base = new Date(Date.now() + dayOffset * 24 * 60 * 60 * 1000);
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dubai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(base);
  return new Date(`${date}T${time}:00+04:00`);
}

export function daysAgo(days: number, hours = 0): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000 - hours * 60 * 60 * 1000);
}

export function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

export function minutesAgo(minutes: number): Date {
  return new Date(Date.now() - minutes * 60 * 1000);
}

export function fils(aed: number): bigint {
  return BigInt(Math.round(aed * 100));
}

export function json(value: unknown): object {
  return JSON.parse(JSON.stringify(value)) as object;
}

export async function resetDatabase(prisma: PrismaClient) {
  await prisma.ownerRequest.deleteMany();
  await prisma.savedSearch.deleteMany();
  await prisma.aiUsageEvent.deleteMany();
  await prisma.aiToolCall.deleteMany();
  await prisma.aiMessage.deleteMany();
  await prisma.supportTicket.deleteMany();
  await prisma.aiConversation.deleteMany();
  await prisma.emailNotification.deleteMany();
  await prisma.viewingReminder.deleteMany();
  await prisma.viewing.deleteMany();
  await prisma.followUpMessage.deleteMany();
  await prisma.followUpSequence.deleteMany();
  await prisma.followUpStep.deleteMany();
  await prisma.leadNote.deleteMany();
  await prisma.leadStatusHistory.deleteMany();
  await prisma.leadAssignment.deleteMany();
  await prisma.leadProperty.deleteMany();
  await prisma.consentRecord.deleteMany();
  await prisma.optOut.deleteMany();
  await prisma.leadScore.deleteMany();
  await prisma.leadPreference.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.invitation.deleteMany();
  await prisma.knowledgeChunk.deleteMany();
  await prisma.knowledgeDocument.deleteMany();
  await prisma.knowledgeSource.deleteMany();
  await prisma.propertyStatusHistory.deleteMany();
  await prisma.propertyImage.deleteMany();
  await prisma.propertyFeature.deleteMany();
  await prisma.property.deleteMany();
  await prisma.agentAvailability.deleteMany();
  await prisma.availabilityException.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.agencyMember.deleteMany();
  await prisma.agencySettings.deleteMany();
  await prisma.user.deleteMany();
  await prisma.agency.deleteMany();
  await prisma.systemSetting.deleteMany();
}

export function leadReference(prefix: string, index: number): string {
  return `LD-${prefix}${String(index).padStart(3, '0')}`;
}
