import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

// Neon can refuse the first connection after a cold start or a brief network
// interruption. Retry with backoff so a transient outage does not stop the API
// from booting. The final failure is still thrown so orchestration can restart
// the process when the database stays unreachable.
const CONNECT_RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 10000, 10000, 10000];

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  async onModuleInit() {
    const maxAttempts = CONNECT_RETRY_DELAYS_MS.length + 1;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        await this.$connect();
        if (attempt > 1) {
          this.logger.log(`Database connection established on attempt ${attempt}.`);
        }
        return;
      } catch (error) {
        if (attempt === maxAttempts) {
          this.logger.error(`Database unreachable after ${maxAttempts} attempts.`);
          throw error;
        }

        const delay = CONNECT_RETRY_DELAYS_MS[attempt - 1];
        this.logger.warn(
          `Database unavailable (attempt ${attempt}/${maxAttempts}). Retrying in ${delay / 1000}s...`,
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
