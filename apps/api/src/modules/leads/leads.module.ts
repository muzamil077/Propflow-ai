import { Module } from '@nestjs/common';
import { LeadsService } from './leads.service';
import { LeadsController } from './leads.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { FollowUpsModule } from '../follow-ups/follow-ups.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [NotificationsModule, FollowUpsModule, AuditModule],
  providers: [LeadsService],
  controllers: [LeadsController],
  exports: [LeadsService],
})
export class LeadsModule {}
