import { addDays, addMinutes } from 'date-fns';
import { formatInTimeZone, fromZonedTime, toZonedTime } from 'date-fns-tz';

export interface QuietHoursSettings {
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

export function minutesToTime(minutes: number): string {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function dateStringInZone(date: Date, timeZone: string): string {
  return formatInTimeZone(date, timeZone, 'yyyy-MM-dd');
}

export function timeStringInZone(date: Date, timeZone: string): string {
  return formatInTimeZone(date, timeZone, 'HH:mm');
}

export function dayOfWeekInZone(date: Date, timeZone: string): number {
  return toZonedTime(date, timeZone).getDay();
}

export function zonedDateTimeToUtc(dateString: string, timeString: string, timeZone: string): Date {
  return fromZonedTime(`${dateString}T${timeString}:00`, timeZone);
}

export function isQuietHours(
  settings: QuietHoursSettings | null | undefined,
  timeZone: string,
  date: Date = new Date(),
): boolean {
  if (!settings?.quietHoursEnabled) return false;
  const now = toZonedTime(date, timeZone);
  const minutes = now.getHours() * 60 + now.getMinutes();
  const start = timeToMinutes(settings.quietHoursStart);
  const end = timeToMinutes(settings.quietHoursEnd);
  if (start === end) return false;
  if (start > end) return minutes >= start || minutes < end;
  return minutes >= start && minutes < end;
}

/** Returns the next moment outside quiet hours (with a small buffer). */
export function nextAllowedTime(
  settings: QuietHoursSettings | null | undefined,
  timeZone: string,
  date: Date = new Date(),
): Date {
  if (!isQuietHours(settings, timeZone, date)) return date;
  const start = timeToMinutes(settings!.quietHoursStart);
  const end = timeToMinutes(settings!.quietHoursEnd);
  const nowMinutes = timeToMinutes(timeStringInZone(date, timeZone));
  const crossesMidnight = start > end;
  const addDaysCount = crossesMidnight && nowMinutes >= start ? 1 : 0;
  const targetDate = addDays(date, addDaysCount);
  const target = zonedDateTimeToUtc(dateStringInZone(targetDate, timeZone), minutesToTime(end), timeZone);
  return addMinutes(target, 5);
}

export function nextDateAtTime(
  daysFromNow: number,
  time: string,
  timeZone: string,
  from: Date = new Date(),
): Date {
  const targetDate = addDays(from, daysFromNow);
  return zonedDateTimeToUtc(dateStringInZone(targetDate, timeZone), time, timeZone);
}

export { addDays, addMinutes };
