import { Controller, Get } from '@nestjs/common';
import { Public } from './common/auth/public.decorator';
import { PrismaService } from './common/prisma/prisma.service';

@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('health')
  async health() {
    await this.prisma.$queryRaw`SELECT 1`;
    return {
      status: 'ok',
      service: 'propflow-api',
      time: new Date().toISOString(),
    };
  }
}
