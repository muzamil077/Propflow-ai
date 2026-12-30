import { Logger } from '@nestjs/common';
import { JobLockService } from '../src/common/jobs/job-lock.service';
import type { PrismaService } from '../src/common/prisma/prisma.service';

function createHarness() {
  const prisma = {
    $queryRaw: jest.fn(),
    $executeRaw: jest.fn(),
  };
  const service = new JobLockService(prisma as unknown as PrismaService);
  return { service, prisma };
}

describe('JobLockService', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('acquires a lease, runs the task and releases the same owner', async () => {
    const { service, prisma } = createHarness();
    prisma.$queryRaw.mockResolvedValue([{ key: 'job:test' }]);
    prisma.$executeRaw.mockResolvedValue(1);
    const task = jest.fn().mockResolvedValue('done');

    const result = await service.runExclusive('job:test', 60_000, task);

    expect(result).toEqual({ acquired: true, result: 'done' });
    expect(task).toHaveBeenCalledTimes(1);
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(1);

    const acquireCall = prisma.$queryRaw.mock.calls[0];
    const releaseCall = prisma.$executeRaw.mock.calls[0];
    const payload = JSON.parse(acquireCall[2] as string) as { owner: string; expiresAt: number };
    expect(acquireCall[1]).toBe('job:test');
    expect(payload.expiresAt).toBeGreaterThan(Date.now());
    expect(releaseCall[1]).toBe('job:test');
    expect(releaseCall[2]).toBe(payload.owner);
  });

  it('skips the task when another instance holds the lease', async () => {
    const { service, prisma } = createHarness();
    prisma.$queryRaw.mockResolvedValue([]);
    const task = jest.fn();

    await expect(service.runExclusive('job:test', 60_000, task)).resolves.toEqual({
      acquired: false,
    });
    expect(task).not.toHaveBeenCalled();
    expect(prisma.$executeRaw).not.toHaveBeenCalled();
  });

  it('releases the lease when the task fails and rethrows the task error', async () => {
    const { service, prisma } = createHarness();
    prisma.$queryRaw.mockResolvedValue([{ key: 'job:test' }]);
    prisma.$executeRaw.mockResolvedValue(1);
    const error = new Error('task failed');

    await expect(
      service.runExclusive('job:test', 60_000, async () => {
        throw error;
      }),
    ).rejects.toBe(error);
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(1);
  });

  it('propagates acquisition errors so callers can surface database outages', async () => {
    const { service, prisma } = createHarness();
    prisma.$queryRaw.mockRejectedValue(new Error('database unavailable'));

    await expect(service.runExclusive('job:test', 60_000, async () => 'never')).rejects.toThrow(
      'database unavailable',
    );
  });

  it('does not mask a successful task when release fails', async () => {
    const { service, prisma } = createHarness();
    prisma.$queryRaw.mockResolvedValue([{ key: 'job:test' }]);
    prisma.$executeRaw.mockRejectedValue(new Error('release failed'));

    await expect(service.runExclusive('job:test', 60_000, async () => 'ok')).resolves.toEqual({
      acquired: true,
      result: 'ok',
    });
  });
});
