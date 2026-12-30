import { Controller, Get, HttpCode, HttpStatus, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Public } from './common/auth/public.decorator';
import { PrismaService } from './common/prisma/prisma.service';

const DATABASE_HEALTH_TIMEOUT_MS = 5_000;

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Database health check timed out.')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  private async checkDatabase() {
    await withTimeout(this.prisma.$queryRaw`SELECT 1`, DATABASE_HEALTH_TIMEOUT_MS);
  }

  @Public()
  @Get('health')
  @HttpCode(HttpStatus.OK)
  async health() {
    await this.checkDatabase();
    return {
      status: 'ok',
      service: 'propflow-api',
      time: new Date().toISOString(),
    };
  }

  @Public()
  @Get('health/live')
  live() {
    return {
      status: 'ok',
      service: 'propflow-api',
      time: new Date().toISOString(),
    };
  }

  @Public()
  @Get('health/ready')
  async ready(@Res({ passthrough: true }) res: Response) {
    try {
      await this.checkDatabase();
      return {
        status: 'ok',
        service: 'propflow-api',
        checks: { database: 'up' },
        time: new Date().toISOString(),
      };
    } catch {
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
      return {
        status: 'error',
        service: 'propflow-api',
        checks: { database: 'down' },
        time: new Date().toISOString(),
      };
    }
  }
}
