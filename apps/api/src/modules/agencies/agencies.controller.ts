import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { AgenciesService } from './agencies.service';
import {
  InviteMemberDto,
  UpdateAgencyDto,
  UpdateAgencySettingsDto,
  UpdateMemberDto,
} from './agencies.dto';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import { requireAgency } from '../../common/auth/auth-user.interface';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('agencies')
export class AgenciesController {
  constructor(private readonly agencies: AgenciesService) {}

  @Get('me')
  async profile(@CurrentUser() user: AuthUser) {
    return this.agencies.getProfile(requireAgency(user));
  }

  @Patch('me')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateAgencyDto) {
    return this.agencies.updateProfile(requireAgency(user), user.sub, dto);
  }

  @Patch('me/settings')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async updateSettings(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateAgencySettingsDto,
  ) {
    return this.agencies.updateSettings(requireAgency(user), user.sub, dto);
  }

  @Get('me/team')
  async team(@CurrentUser() user: AuthUser) {
    return this.agencies.team(requireAgency(user));
  }

  @Get('me/agents')
  async agents(@CurrentUser() user: AuthUser) {
    return this.agencies.agentOptions(requireAgency(user));
  }

  @Post('me/team/invite')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async invite(@CurrentUser() user: AuthUser, @Body() dto: InviteMemberDto) {
    return this.agencies.invite(requireAgency(user), user, dto);
  }

  @Patch('me/team/:memberId')
  @Roles('AGENCY_OWNER')
  async updateMember(
    @CurrentUser() user: AuthUser,
    @Param('memberId') memberId: string,
    @Body() dto: UpdateMemberDto,
  ) {
    return this.agencies.updateMember(requireAgency(user), user, memberId, dto);
  }

  @Get('me/invitations')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async invitations(@CurrentUser() user: AuthUser) {
    return this.agencies.invitations(requireAgency(user));
  }

  @Get('me/emails')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async emails(@CurrentUser() user: AuthUser, @Query('status') status?: string) {
    return this.agencies.emails(requireAgency(user), status);
  }

  @Get('me/audit')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async audit(@CurrentUser() user: AuthUser) {
    return this.agencies.auditLogs(requireAgency(user));
  }
}
