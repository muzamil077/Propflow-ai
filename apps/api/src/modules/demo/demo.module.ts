import { Controller, Post } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { Module } from '@nestjs/common';
import { FollowUpsService } from '../follow-ups/follow-ups.service';
import { SchedulingService } from '../scheduling/scheduling.service';
import { FollowUpsModule } from '../follow-ups/follow-ups.module';
import { SchedulingModule } from '../scheduling/scheduling.module';
import { Roles } from '../../common/auth/roles.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import { requireAgency } from '../../common/auth/auth-user.interface';
import { PublicModule } from '../public/public.module';
import { SavedSearchAlertsService } from '../public/saved-search-alerts.service';

@Injectable()
export class DemoService {
  constructor(
    private readonly followUps: FollowUpsService,
    private readonly scheduling: SchedulingService,
    private readonly savedSearchAlerts: SavedSearchAlertsService,
  ) {}

  async runAutomation(user: AuthUser) {
    const agencyId = requireAgency(user);
    const [followUps, reminders] = await Promise.all([
      this.followUps.runDue(agencyId),
      this.scheduling.sendDueReminders(),
    ]);
    return {
      followUps,
      reminders,
      message: 'Due follow-ups and viewing reminders have been processed.',
    };
  }

  async runSearchAlerts() {
    const result = await this.savedSearchAlerts.run();
    return {
      ...result,
      message:
        result.alertsSent > 0
          ? `${result.alertsSent} saved-search alert${result.alertsSent === 1 ? '' : 's'} sent.`
          : 'No saved searches have new matching listings right now.',
    };
  }
}

@Controller('demo')
export class DemoController {
  constructor(private readonly demo: DemoService) {}

  @Post('run-automation')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async runAutomation(@CurrentUser() user: AuthUser) {
    return this.demo.runAutomation(user);
  }

  @Post('run-search-alerts')
  @Roles('PLATFORM_ADMIN')
  async runSearchAlerts() {
    return this.demo.runSearchAlerts();
  }
}

@Module({
  imports: [FollowUpsModule, SchedulingModule, PublicModule],
  providers: [DemoService],
  controllers: [DemoController],
})
export class DemoModule {}
