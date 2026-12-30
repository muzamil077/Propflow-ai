import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { validateEnv } from './common/config/env';
import { PrismaModule } from './common/prisma/prisma.module';
import { JobsModule } from './common/jobs/jobs.module';
import { RateLimitGuard } from './common/http/rate-limit.guard';
import { JwtAuthGuard } from './common/auth/jwt-auth.guard';
import { RolesGuard } from './common/auth/roles.guard';
import { AppController } from './app.controller';
import { AuthModule } from './modules/auth/auth.module';
import { AgenciesModule } from './modules/agencies/agencies.module';
import { PropertiesModule } from './modules/properties/properties.module';
import { LeadsModule } from './modules/leads/leads.module';
import { SchedulingModule } from './modules/scheduling/scheduling.module';
import { FollowUpsModule } from './modules/follow-ups/follow-ups.module';
import { AiModule } from './modules/ai/ai.module';
import { KnowledgeModule } from './modules/knowledge/knowledge.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { EmailModule } from './modules/email/email.module';
import { AuditModule } from './modules/audit/audit.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AdminModule } from './modules/admin/admin.module';
import { PublicModule } from './modules/public/public.module';
import { OwnerRequestsModule } from './modules/owner-requests/owner-requests.module';
import { BuyerModule } from './modules/buyer/buyer.module';
import { DemoModule } from './modules/demo/demo.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    ScheduleModule.forRoot(),
    PrismaModule,
    JobsModule,
    AuthModule,
    AgenciesModule,
    PropertiesModule,
    LeadsModule,
    SchedulingModule,
    FollowUpsModule,
    AiModule,
    KnowledgeModule,
    NotificationsModule,
    EmailModule,
    AuditModule,
    AnalyticsModule,
    AdminModule,
    PublicModule,
    OwnerRequestsModule,
    BuyerModule,
    DemoModule,
  ],
  controllers: [AppController],
  providers: [
    { provide: APP_GUARD, useClass: RateLimitGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
