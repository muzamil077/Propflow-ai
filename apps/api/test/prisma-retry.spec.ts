import {
  QUERY_RETRY_DELAYS_MS,
  classifyTransientPrismaError,
  retryPrismaOperation,
  shouldRetryPrismaOperation,
} from '../src/common/prisma/prisma-retry';

function prismaError(name: string, message: string, extra: Record<string, unknown> = {}) {
  return Object.assign(new Error(message), { name, ...extra });
}

describe('Prisma transient error policy', () => {
  test('classifies connection and dropped-connection failures', () => {
    expect(classifyTransientPrismaError({ name: 'PrismaClientInitializationError', errorCode: 'P1001' })).toBe(
      'connection',
    );
    expect(classifyTransientPrismaError({ name: 'PrismaClientKnownRequestError', code: 'P2024' })).toBe(
      'connection',
    );
    expect(
      classifyTransientPrismaError(
        prismaError('PrismaClientInitializationError', "Can't reach database server at `db:5432`"),
      ),
    ).toBe('connection');
    expect(classifyTransientPrismaError({ name: 'PrismaClientKnownRequestError', code: 'P1017' })).toBe(
      'dropped',
    );
  });

  test('ignores non-transient and non-Prisma errors', () => {
    expect(classifyTransientPrismaError({ name: 'PrismaClientKnownRequestError', code: 'P2002' })).toBeNull();
    expect(classifyTransientPrismaError(new Error("Can't reach database server"))).toBeNull();
    expect(classifyTransientPrismaError(null)).toBeNull();
  });

  test('retries reads after dropped connections but not writes', () => {
    const dropped = { name: 'PrismaClientKnownRequestError', code: 'P1017' };
    expect(shouldRetryPrismaOperation('findMany', dropped)).toBe(true);
    expect(shouldRetryPrismaOperation('create', dropped)).toBe(false);
  });

  test('retries writes when the connection was never established', () => {
    const unreachable = { name: 'PrismaClientInitializationError', errorCode: 'P1001' };
    expect(shouldRetryPrismaOperation('create', unreachable)).toBe(true);
  });
});

describe('retryPrismaOperation', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('retries a transient read until it succeeds', async () => {
    const error = prismaError('PrismaClientInitializationError', "Can't reach database server");
    const onRetry = jest.fn();
    let calls = 0;

    const result = retryPrismaOperation(
      'findMany',
      async () => {
        calls++;
        if (calls < 3) throw error;
        return 'ok';
      },
      onRetry,
    );

    await jest.advanceTimersByTimeAsync(QUERY_RETRY_DELAYS_MS[0]);
    await jest.advanceTimersByTimeAsync(QUERY_RETRY_DELAYS_MS[1]);

    await expect(result).resolves.toBe('ok');
    expect(calls).toBe(3);
    expect(onRetry).toHaveBeenCalledTimes(2);
  });

  test('stops after the configured retries are exhausted', async () => {
    const error = prismaError('PrismaClientInitializationError', "Can't reach database server");
    let calls = 0;

    const result = retryPrismaOperation('count', async () => {
      calls++;
      throw error;
    });
    const assertion = expect(result).rejects.toBe(error);

    for (const delay of QUERY_RETRY_DELAYS_MS) {
      await jest.advanceTimersByTimeAsync(delay);
    }

    await assertion;
    expect(calls).toBe(QUERY_RETRY_DELAYS_MS.length + 1);
  });

  test('does not retry a non-transient error', async () => {
    const error = { name: 'PrismaClientKnownRequestError', code: 'P2002' };
    const run = jest.fn().mockRejectedValue(error);

    await expect(retryPrismaOperation('findMany', run)).rejects.toBe(error);
    expect(run).toHaveBeenCalledTimes(1);
  });
});
