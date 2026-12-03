import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { AiToolsService } from './ai-tools.service';
import { MockAiProvider } from './mock-ai.provider';
import { AI_PROVIDER } from './ai.types';
import { SchedulingModule } from '../scheduling/scheduling.module';
import { FollowUpsModule } from '../follow-ups/follow-ups.module';
import { KnowledgeModule } from '../knowledge/knowledge.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { EmailModule } from '../email/email.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    SchedulingModule,
    FollowUpsModule,
    KnowledgeModule,
    NotificationsModule,
    EmailModule,
    AuditModule,
  ],
  providers: [
    AiToolsService,
    MockAiProvider,
    { provide: AI_PROVIDER, useExisting: MockAiProvider },
    AiService,
  ],
  controllers: [AiController],
  exports: [AiService, AiToolsService],
})
export class AiModule {}
