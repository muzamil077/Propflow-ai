import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';

export interface JobLockHandle {
  key: string;
  owner: string;
}

export interface ExclusiveRunResult<T> {
  acquired: boolean;
  result?: T;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Cross-instance job leases backed by the existing SystemSetting table.
 *
 * Acquisition is a single atomic PostgreSQL upsert: an existing lease can only
 * be overwritten after its expiresAt timestamp has passed, so a crashed process
 * frees itself after the TTL without manual cleanup. Release is owner-checked
 * so a slow job that outlived its lease cannot delete a newer owner's lock.
 */
@Injectable()
export class JobLockService {
  private readonly logger = new Logger(JobLockService.name);

  constructor(private readonly prisma: PrismaService) {}

  async acquire(key: string, ttlMs: number): Promise<JobLockHandle | null> {
    const owner = randomUUID();
    const payload = JSON.stringify({ owner, expiresAt: Date.now() + ttlMs });
    const rows = await this.prisma.$queryRaw<Array<{ key: string }>>`
      INSERT INTO "SystemSetting" ("key", "value", "updatedAt")
      VALUES (${key}, ${payload}::jsonb, NOW())
      ON CONFLICT ("key") DO UPDATE
      SET "value" = EXCLUDED."value", "updatedAt" = NOW()
      WHERE COALESCE(("SystemSetting"."value" ->> 'expiresAt')::bigint, 0)
            < (EXTRACT(EPOCH FROM NOW()) * 1000)::bigint
      RETURNING "key"
    `;
    return rows.length > 0 ? { key, owner } : null;
  }

  async release(handle: JobLockHandle): Promise<void> {
    await this.prisma.$executeRaw`
      DELETE FROM "SystemSetting"
      WHERE "key" = ${handle.key}
        AND "value" ->> 'owner' = ${handle.owner}
    `;
  }

  async runExclusive<T>(
    key: string,
    ttlMs: number,
    task: () => Promise<T>,
  ): Promise<ExclusiveRunResult<T>> {
    const handle = await this.acquire(key, ttlMs);
    if (!handle) return { acquired: false };

    try {
      return { acquired: true, result: await task() };
    } finally {
      try {
        await this.release(handle);
      } catch (error) {
        this.logger.warn(`Could not release job lock ${key}: ${errorMessage(error)}`);
      }
    }
  }
}
