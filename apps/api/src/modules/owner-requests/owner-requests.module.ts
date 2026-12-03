import { Module } from '@nestjs/common';
import { OwnerRequestsService } from './owner-requests.service';
import { OwnerRequestsController } from './owner-requests.controller';
import { AuditModule } from '../audit/audit.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [AuditModule, NotificationsModule],
  providers: [OwnerRequestsService],
  controllers: [OwnerRequestsController],
  exports: [OwnerRequestsService],
})
export class OwnerRequestsModule {}
