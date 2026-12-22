import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import {
  CONNECT_RETRY_DELAYS_MS,
  QUERY_RETRY_DELAYS_MS,
  classifyTransientPrismaError,
  retryPrismaOperation,
} from './prisma-retry';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });

    // Neon can refuse a query when its compute wakes up or a pooled connection
    // resets. Retry transient read queries (and writes whose connection was
    // never established) before surfacing the error to the request.
    const extended = this.$extends({
      query: {
        $allOperations: ({ operation, args, query }) =>
          retryPrismaOperation(
            operation,
            () => query(args),
            (attempt, delayMs, error) => {
              const failure = classifyTransientPrismaError(error) ?? 'error';
              this.logger.warn(
                `Transient database ${failure} during ${operation}; retrying in ${delayMs}ms (retry ${attempt}/${QUERY_RETRY_DELAYS_MS.length}).`,
              );
            },
          ),
      },
    });

    // $extends returns a new client with the query hook attached. Route client
    // and model-delegate calls through it while keeping Nest lifecycle hooks
    // (which are not part of the extended client) on this instance.
    return new Proxy(this, {
      get(target, property) {
        const value = Reflect.get(extended, property, extended);
        if (value !== undefined) {
          return typeof value === 'function' ? value.bind(extended) : value;
        }
        const fallback = Reflect.get(target, property, target);
        return typeof fallback === 'function' ? fallback.bind(target) : fallback;
      },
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
