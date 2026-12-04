import { Module } from '@nestjs/common';
import { PublicService } from './public.service';
import { PublicController } from './public.controller';
import { PropertiesModule } from '../properties/properties.module';
import { SchedulingModule } from '../scheduling/scheduling.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuditModule } from '../audit/audit.module';
import { EmailModule } from '../email/email.module';
import { SavedSearchAlertsService } from './saved-search-alerts.service';

@Module({
  imports: [
    PropertiesModule,
    SchedulingModule,
    NotificationsModule,
    AuditModule,
    EmailModule,
  ],
  providers: [PublicService, SavedSearchAlertsService],
  controllers: [PublicController],
  exports: [PublicService, SavedSearchAlertsService],
})
export class PublicModule {}
