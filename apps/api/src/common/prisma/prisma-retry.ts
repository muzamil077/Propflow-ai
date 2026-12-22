// Neon can suspend idle computes and occasionally drop pooled connections.
// Keep the retry policy in one place so startup and per-query behavior stay
// aligned.
export const CONNECT_RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 10000, 10000, 10000];
export const QUERY_RETRY_DELAYS_MS = [250, 750, 1500];

type TransientFailure = 'connection' | 'dropped' | null;

const CONNECTION_FAILURE_CODES = new Set(['P1001', 'P1002', 'P2024']);
const DROPPED_CONNECTION_CODES = new Set(['P1008', 'P1017']);
const CONNECTION_FAILURE_MESSAGE =
  /can't reach database server|timed out fetching a new connection/i;
const DROPPED_CONNECTION_MESSAGE =
  /server has closed the connection|connection reset|ECONNRESET|ETIMEDOUT|EPIPE/i;
const READ_OPERATIONS = new Set([
  'findUnique',
  'findUniqueOrThrow',
  'findFirst',
  'findFirstOrThrow',
  'findMany',
  'count',
  'aggregate',
  'groupBy',
]);

export function classifyTransientPrismaError(error: unknown): TransientFailure {
  if (!error || typeof error !== 'object') return null;

  const candidate = error as {
    code?: unknown;
    errorCode?: unknown;
    name?: unknown;
    message?: unknown;
  };
  const name = typeof candidate.name === 'string' ? candidate.name : '';
  if (!name.startsWith('PrismaClient')) return null;

  const code =
    typeof candidate.code === 'string'
      ? candidate.code
      : typeof candidate.errorCode === 'string'
        ? candidate.errorCode
        : undefined;
  const message = typeof candidate.message === 'string' ? candidate.message : '';

  if ((code && CONNECTION_FAILURE_CODES.has(code)) || CONNECTION_FAILURE_MESSAGE.test(message)) {
    return 'connection';
  }
  if ((code && DROPPED_CONNECTION_CODES.has(code)) || DROPPED_CONNECTION_MESSAGE.test(message)) {
    return 'dropped';
  }
  return null;
}

export function shouldRetryPrismaOperation(operation: string, error: unknown): boolean {
  const failure = classifyTransientPrismaError(error);
  if (!failure) return false;
  // A connection that was never established cannot have executed a write, so
  // retrying is safe. A dropped connection can leave a write's outcome
  // ambiguous, so only idempotent reads are retried.
  return failure === 'connection' || READ_OPERATIONS.has(operation);
}

export async function retryPrismaOperation<T>(
  operation: string,
  run: () => Promise<T>,
  onRetry?: (attempt: number, delayMs: number, error: unknown) => void,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      const delayMs = QUERY_RETRY_DELAYS_MS[attempt - 1];
      if (delayMs === undefined || !shouldRetryPrismaOperation(operation, error)) {
        throw error;
      }
      onRetry?.(attempt, delayMs, error);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}
