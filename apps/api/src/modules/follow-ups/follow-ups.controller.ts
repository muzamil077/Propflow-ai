import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { FollowUpsService } from './follow-ups.service';
import { UpdateFollowUpStepsDto } from './follow-ups.dto';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import { requireAgency } from '../../common/auth/auth-user.interface';
import { Roles } from '../../common/auth/roles.decorator';
import type { FollowUpStatus } from '@propflow/shared';

@Controller('follow-ups')
export class FollowUpsController {
  constructor(private readonly followUps: FollowUpsService) {}

  @Get()
  @Roles('AGENCY_OWNER', 'MANAGER')
  async list(@CurrentUser() user: AuthUser, @Query('status') status?: FollowUpStatus) {
    return this.followUps.list(requireAgency(user), status);
  }

  @Get('steps')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async steps(@CurrentUser() user: AuthUser) {
    return this.followUps.getSteps(requireAgency(user));
  }

  @Put('steps')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async updateSteps(@CurrentUser() user: AuthUser, @Body() dto: UpdateFollowUpStepsDto) {
    return this.followUps.updateSteps(requireAgency(user), dto);
  }

  @Get('lead/:leadId')
  async forLead(@CurrentUser() user: AuthUser, @Param('leadId') leadId: string) {
    const agencyId = requireAgency(user);
    const lead = await this.followUps.getForLead(leadId);
    if (lead && lead.agencyId !== agencyId) return null;
    return lead;
  }

  @Post(':leadId/start')
  async start(@CurrentUser() user: AuthUser, @Param('leadId') leadId: string) {
    return this.followUps.enroll(leadId, requireAgency(user));
  }

  @Post(':leadId/stop')
  async stop(@CurrentUser() user: AuthUser, @Param('leadId') leadId: string) {
    return this.followUps.stop(leadId, requireAgency(user));
  }

  @Post(':leadId/pause')
  async pause(@CurrentUser() user: AuthUser, @Param('leadId') leadId: string) {
    return this.followUps.pause(leadId, requireAgency(user));
  }

  @Post(':leadId/resume')
  async resume(@CurrentUser() user: AuthUser, @Param('leadId') leadId: string) {
    return this.followUps.resume(leadId, requireAgency(user));
  }

  @Post('run')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async run(@CurrentUser() user: AuthUser) {
    return this.followUps.runDue(requireAgency(user));
  }
}
