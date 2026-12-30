import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { requestPathForLogs, type RequestWithContext } from './request-context';

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{8,64}$/;
const httpLogger = new Logger('HTTP');

export function resolveRequestId(incoming: string | undefined): string {
  return incoming && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();
}

/**
 * Assigns a request ID, exposes it as X-Request-Id and writes one structured
 * JSON access log line per completed request. Route patterns are logged instead
 * of raw paths so tokens embedded in public manage/unsubscribe URLs never end
 * up in application logs.
 */
export function requestContextMiddleware(req: Request, res: Response, next: NextFunction) {
  const requestId = resolveRequestId(req.header('x-request-id'));
  (req as RequestWithContext).requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startedAt = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const path = requestPathForLogs(req);
    const payload = {
      event: 'http_request',
      requestId,
      method: req.method,
      path,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 10) / 10,
      ...(req as RequestWithContext).user?.sub
        ? { userId: (req as RequestWithContext).user?.sub }
        : {},
    };
    const line = JSON.stringify(payload);
    if (path.startsWith('/api/health')) {
      httpLogger.debug(line);
    } else if (res.statusCode >= 500) {
      httpLogger.error(line);
    } else {
      httpLogger.log(line);
    }
  });

  next();
}
