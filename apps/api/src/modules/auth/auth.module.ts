import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule, type JwtModuleOptions, type JwtSignOptions } from '@nestjs/jwt';
import { resolveJwtSecret } from '../../common/config/env';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AdminBootstrapService } from './admin-bootstrap.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService): JwtModuleOptions => ({
        secret: resolveJwtSecret(config),
        signOptions: {
          expiresIn: (config.get<string>('JWT_EXPIRES_IN') ?? '7d') as JwtSignOptions['expiresIn'],
        },
      }),
    }),
  ],
  providers: [AuthService, AdminBootstrapService],
  controllers: [AuthController],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
