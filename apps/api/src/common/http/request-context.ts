import type { Request } from 'express';

export interface RequestWithContext extends Request {
  requestId?: string;
  user?: { sub?: string; role?: string };
}

export function requestPathForLogs(request: Request): string {
  const routePath = (request.route as { path?: string } | undefined)?.path;
  if (routePath) {
    return `${request.baseUrl ?? ''}${routePath}`;
  }
  return request.path || '/';
}
