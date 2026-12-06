import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../common/prisma/prisma.service';

const BOOTSTRAP_ATTEMPTS = 3;
const RETRY_DELAY_MS = 3000;

/**
 * Creates the first platform admin from environment variables.
 *
 * - If the email does not exist, a platform admin is created with ADMIN_PASSWORD.
 * - If the email exists, the account is promoted and reactivated. The password is
 *   never overwritten on every boot; use the account settings to rotate it.
 *
 * Bootstrap is skipped when ADMIN_EMAIL or ADMIN_PASSWORD is missing, so local
 * development can run without an admin account.
 */
@Injectable()
export class AdminBootstrapService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminBootstrapService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    const email = this.config.get<string>('ADMIN_EMAIL')?.toLowerCase().trim();
    const password = this.config.get<string>('ADMIN_PASSWORD');
    const name = this.config.get<string>('ADMIN_NAME')?.trim() || 'Platform Admin';

    if (!email && !password) {
      this.logger.log('Admin bootstrap skipped: ADMIN_EMAIL and ADMIN_PASSWORD are not set.');
      return;
    }

    if (!email || !password) {
      this.logger.warn(
        'Admin bootstrap skipped: set both ADMIN_EMAIL and ADMIN_PASSWORD, or neither.',
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.logger.warn('Admin bootstrap skipped: ADMIN_EMAIL is not a valid email address.');
      return;
    }

    if (password.length < 8) {
      this.logger.warn('Admin bootstrap skipped: ADMIN_PASSWORD must be at least 8 characters.');
      return;
    }

    for (let attempt = 1; attempt <= BOOTSTRAP_ATTEMPTS; attempt += 1) {
      try {
        await this.ensureAdmin(email, password, name);
        return;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'unknown error';
        if (attempt === BOOTSTRAP_ATTEMPTS) {
          this.logger.error(`Admin bootstrap failed for ${email}: ${message}`);
          return;
        }
        this.logger.warn(
          `Admin bootstrap attempt ${attempt} failed for ${email}; retrying in ${
            RETRY_DELAY_MS / 1000
          }s.`,
        );
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
  }

  private async ensureAdmin(email: string, password: string, name: string) {
    const existing = await this.prisma.user.findUnique({ where: { email } });

    if (existing) {
      if (existing.isPlatformAdmin && existing.isActive) {
        this.logger.log(`Platform admin is ready: ${email}`);
        return;
      }

      await this.prisma.user.update({
        where: { id: existing.id },
        data: { isPlatformAdmin: true, isActive: true },
      });
      this.logger.log(`Promoted existing account to platform admin: ${email}`);
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await this.prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        isPlatformAdmin: true,
      },
    });
    this.logger.log(`Created platform admin: ${email}`);
  }
}
