import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { SchedulingService } from './scheduling.service';
import {
  BookViewingDto,
  RescheduleViewingDto,
  SetAvailabilityDto,
  UpdateViewingStatusDto,
} from './scheduling.dto';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import { requireAgency } from '../../common/auth/auth-user.interface';
import { Roles } from '../../common/auth/roles.decorator';
import type { ViewingStatus } from '@propflow/shared';

@Controller('scheduling')
export class SchedulingController {
  constructor(private readonly scheduling: SchedulingService) {}

  @Get('availability/:agentId')
  async availability(@CurrentUser() user: AuthUser, @Param('agentId') agentId: string) {
    return this.scheduling.getAvailability(requireAgency(user), agentId);
  }

  @Put('availability/:agentId')
  async setAvailability(
    @CurrentUser() user: AuthUser,
    @Param('agentId') agentId: string,
    @Body() dto: SetAvailabilityDto,
  ) {
    if (user.role === 'AGENT' && user.sub !== agentId) {
      throw new ForbiddenException('You can only edit your own availability.');
    }
    return this.scheduling.setAvailability(requireAgency(user), agentId, dto);
  }

  @Get('slots/:agentId')
  async slots(
    @CurrentUser() user: AuthUser,
    @Param('agentId') agentId: string,
    @Query('days') days?: string,
  ) {
    return this.scheduling.getSlots({
      agencyId: requireAgency(user),
      agentId,
      days: days ? Number(days) : 14,
    });
  }

  @Get('viewings/today')
  async today(@CurrentUser() user: AuthUser) {
    return this.scheduling.today(requireAgency(user), user);
  }

  @Get('viewings')
  async viewings(
    @CurrentUser() user: AuthUser,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('status') status?: ViewingStatus,
  ) {
    return this.scheduling.listViewings(requireAgency(user), user, { from, to, status });
  }

  @Get('viewings/:id')
  async viewing(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.scheduling.getViewing(requireAgency(user), id, user);
  }

  @Post('viewings')
  async book(@CurrentUser() user: AuthUser, @Body() dto: BookViewingDto) {
    return this.scheduling.book({
      ...dto,
      agencyId: requireAgency(user),
      createdById: user.sub,
    });
  }

  @Patch('viewings/:id/status')
  async updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateViewingStatusDto,
  ) {
    return this.scheduling.updateStatus(requireAgency(user), user, id, dto.status, dto.notes);
  }

  @Post('viewings/:id/reschedule')
  async reschedule(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: RescheduleViewingDto,
  ) {
    return this.scheduling.reschedule(requireAgency(user), id, dto.startsAt, user.sub);
  }

  @Post('viewings/:id/cancel')
  async cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.scheduling.cancel(requireAgency(user), id, user.sub);
  }

  @Post('reminders/run')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async runReminders() {
    return this.scheduling.runReminders();
  }
}
