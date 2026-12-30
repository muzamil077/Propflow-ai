import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';
import { classifyTransientPrismaError } from '../prisma/prisma-retry';
import { requestPathForLogs, type RequestWithContext } from '../http/request-context';

const KNOWN_PRISMA_ERRORS: Record<string, { status: number; message: string }> = {
  P2002: { status: HttpStatus.CONFLICT, message: 'That record already exists.' },
  P2003: { status: HttpStatus.BAD_REQUEST, message: 'A related record is missing.' },
  P2025: { status: HttpStatus.NOT_FOUND, message: 'The requested record was not found.' },
};

interface ErrorResponseBody {
  statusCode: number;
  message: string | string[];
  error?: string;
  code?: string;
  requestId?: string;
  [key: string]: unknown;
}

function isPrismaKnownRequestError(
  exception: unknown,
): exception is { code: string; name: string } {
  if (exception instanceof Prisma.PrismaClientKnownRequestError) return true;
  if (!exception || typeof exception !== 'object') return false;
  const candidate = exception as { name?: unknown; code?: unknown };
  return (
    candidate.name === 'PrismaClientKnownRequestError' &&
    typeof candidate.code === 'string' &&
    /^P\d{4}$/.test(candidate.code)
  );
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    if (host.getType() !== 'http') {
      throw exception;
    }

    const http = host.switchToHttp();
    const request = http.getRequest<RequestWithContext>();
    const response = http.getResponse<Response>();
    if (response.headersSent) return;

    const requestId = request.requestId;
    const method = request.method;
    const path = requestPathForLogs(request);

    const respond = (status: number, body: ErrorResponseBody) => {
      if (requestId) body.requestId = requestId;
      response.status(status).json(body);
    };

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();
      const body: ErrorResponseBody =
        typeof raw === 'string'
          ? { statusCode: status, message: raw }
          : { statusCode: status, message: 'Request failed.', ...(raw as Record<string, unknown>) };
      body.statusCode = status;

      if (status >= 500) {
        this.logger.error(
          JSON.stringify({
            event: 'http_exception',
            requestId,
            method,
            path,
            status,
            message: exception.message,
          }),
          exception.stack,
        );
      }
      respond(status, body);
      return;
    }

    if (isPrismaKnownRequestError(exception)) {
      const mapped = KNOWN_PRISMA_ERRORS[exception.code];
      if (mapped) {
        respond(mapped.status, {
          statusCode: mapped.status,
          message: mapped.message,
          code: exception.code,
        });
        return;
      }

      this.logger.error(
        JSON.stringify({
          event: 'prisma_error',
          requestId,
          method,
          path,
          code: exception.code,
        }),
        exception instanceof Error ? exception.stack : undefined,
      );
      respond(HttpStatus.INTERNAL_SERVER_ERROR, {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Something went wrong while saving your data.',
      });
      return;
    }

    const transientFailure = classifyTransientPrismaError(exception);
    if (transientFailure) {
      this.logger.warn(
        JSON.stringify({
          event: 'database_unavailable',
          requestId,
          method,
          path,
          failure: transientFailure,
        }),
      );
      response.setHeader('Retry-After', '2');
      respond(HttpStatus.SERVICE_UNAVAILABLE, {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        message: 'The service is temporarily unavailable. Please try again shortly.',
        code: 'SERVICE_UNAVAILABLE',
      });
      return;
    }

    this.logger.error(
      JSON.stringify({
        event: 'unhandled_error',
        requestId,
        method,
        path,
        errorName: exception instanceof Error ? exception.name : typeof exception,
      }),
      exception instanceof Error ? exception.stack : undefined,
    );
    respond(HttpStatus.INTERNAL_SERVER_ERROR, {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Something went wrong. Please try again.',
    });
  }
}
