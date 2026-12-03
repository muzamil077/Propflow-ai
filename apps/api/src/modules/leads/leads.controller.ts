import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { LeadsService } from './leads.service';
import {
  AddLeadNoteDto,
  AssignLeadDto,
  LeadQueryDto,
  SendLeadMessageDto,
  UpdateLeadStatusDto,
} from './leads.dto';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import { requireAgency } from '../../common/auth/auth-user.interface';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser, @Query() query: LeadQueryDto) {
    return this.leads.list(requireAgency(user), user, query);
  }

  @Get(':id')
  async detail(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.leads.detail(requireAgency(user), user, id);
  }

  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateLeadStatusDto,
  ) {
    return this.leads.updateStatus(requireAgency(user), user, id, dto.status, dto.reason);
  }

  @Post(':id/assign')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async assign(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: AssignLeadDto,
  ) {
    return this.leads.assign(requireAgency(user), user, id, dto.agentId, dto.reason);
  }

  @Post(':id/notes')
  async addNote(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: AddLeadNoteDto,
  ) {
    return this.leads.addNote(requireAgency(user), user, id, dto.body);
  }

  @Post(':id/takeover')
  async takeOver(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.leads.takeOver(requireAgency(user), user, id);
  }

  @Post(':id/release')
  async release(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.leads.releaseToAi(requireAgency(user), user, id);
  }

  @Post(':id/messages')
  async sendMessage(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: SendLeadMessageDto,
  ) {
    return this.leads.sendAgentMessage(requireAgency(user), user, id, dto.content);
  }

  @Post(':id/opt-out')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async optOut(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: { reason?: string },
  ) {
    return this.leads.optOut(requireAgency(user), user, id, dto?.reason);
  }

  @Delete(':id')
  @Roles('AGENCY_OWNER')
  async anonymize(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.leads.anonymize(requireAgency(user), user, id);
  }
}
