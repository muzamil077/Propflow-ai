import { Controller, Get } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import { requireAgency } from '../../common/auth/auth-user.interface';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('analytics')
@Roles('AGENCY_OWNER', 'MANAGER', 'AGENT')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('overview')
  async overview(@CurrentUser() user: AuthUser) {
    return this.analytics.overview(requireAgency(user), user);
  }

  @Get('funnel')
  async funnel(@CurrentUser() user: AuthUser) {
    return this.analytics.funnel(requireAgency(user));
  }

  @Get('sources')
  async sources(@CurrentUser() user: AuthUser) {
    return this.analytics.sources(requireAgency(user));
  }

  @Get('agents')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async agents(@CurrentUser() user: AuthUser) {
    return this.analytics.agents(requireAgency(user));
  }

  @Get('ai')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async ai(@CurrentUser() user: AuthUser) {
    return this.analytics.ai(requireAgency(user));
  }

  @Get('trend')
  async trend(@CurrentUser() user: AuthUser) {
    return this.analytics.trend(requireAgency(user));
  }
}
