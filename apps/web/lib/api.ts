const SERVER_API = process.env.API_URL ?? 'http://localhost:4000';
const CLIENT_TIMEOUT_MS = 20_000;
const SERVER_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  status: number;
  body: unknown;
  requestId?: string;

  constructor(status: number, message: string, body?: unknown, requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
    this.requestId = requestId;
  }
}

async function fetchWithTimeout(
  input: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const externalSignal = init.signal;
  const forwardAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    if (timedOut) {
      throw new ApiError(504, 'The request timed out. Please try again.', null);
    }
    throw error;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', forwardAbort);
  }
}

function parseJsonBody(text: string): { ok: boolean; value: unknown } {
  if (!text) return { ok: true, value: null };
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, value: null };
  }
}

function errorMessage(body: unknown, fallback: string): string {
  if (body && typeof body === 'object' && 'message' in body) {
    const message = (body as { message: unknown }).message;
    if (Array.isArray(message)) return message.map(String).join(', ');
    if (message) return String(message);
  }
  return fallback;
}

export async function api<T>(
  path: string,
  init?: RequestInit,
  timeoutMs = CLIENT_TIMEOUT_MS,
): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetchWithTimeout(
    `/api${path}`,
    {
      ...init,
      credentials: 'include',
      headers,
      cache: 'no-store',
    },
    timeoutMs,
  );

  const text = await response.text();
  const parsed = parseJsonBody(text);
  const body = parsed.ok ? parsed.value : null;
  const requestId = response.headers.get('x-request-id') ?? undefined;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      errorMessage(body, `Request failed (${response.status})`),
      body,
      requestId,
    );
  }
  if (!parsed.ok) {
    throw new ApiError(
      502,
      'The server returned an unexpected response. Please try again.',
      null,
      requestId,
    );
  }

  return body as T;
}

/** Server-side fetch against the API. Public pages only. */
export async function serverApi<T>(path: string, timeoutMs = SERVER_TIMEOUT_MS): Promise<T> {
  const response = await fetchWithTimeout(`${SERVER_API}/api${path}`, { cache: 'no-store' }, timeoutMs);
  const text = await response.text();
  const parsed = parseJsonBody(text);
  const body = parsed.ok ? parsed.value : null;
  const requestId = response.headers.get('x-request-id') ?? undefined;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      errorMessage(body, `Request failed (${response.status})`),
      body,
      requestId,
    );
  }
  if (!parsed.ok) {
    throw new ApiError(
      502,
      'The server returned an unexpected response. Please try again.',
      null,
      requestId,
    );
  }
  return body as T;
}

export async function serverApiSafe<T>(path: string): Promise<T | null> {
  try {
    return await serverApi<T>(path);
  } catch {
    return null;
  }
}
