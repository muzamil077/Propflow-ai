import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    const map: Record<string, { status: number; message: string }> = {
      P2002: { status: HttpStatus.CONFLICT, message: 'That record already exists.' },
      P2003: { status: HttpStatus.BAD_REQUEST, message: 'A related record is missing.' },
      P2025: { status: HttpStatus.NOT_FOUND, message: 'The requested record was not found.' },
    };

    const mapped = map[exception.code];
    if (mapped) {
      response.status(mapped.status).json({
        statusCode: mapped.status,
        message: mapped.message,
        code: exception.code,
      });
      return;
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Something went wrong while saving your data.',
      code: exception.code,
    });
  }
}
