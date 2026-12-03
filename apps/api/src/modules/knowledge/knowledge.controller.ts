import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { KnowledgeService } from './knowledge.service';
import { CreateKnowledgeDto, SearchKnowledgeDto, UpdateKnowledgeDto } from './knowledge.dto';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import { requireAgency } from '../../common/auth/auth-user.interface';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('knowledge')
export class KnowledgeController {
  constructor(private readonly knowledge: KnowledgeService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    return this.knowledge.list(requireAgency(user));
  }

  @Get('stats')
  async stats(@CurrentUser() user: AuthUser) {
    return this.knowledge.stats(requireAgency(user));
  }

  @Post()
  @Roles('AGENCY_OWNER', 'MANAGER')
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateKnowledgeDto) {
    return this.knowledge.create(requireAgency(user), user.sub, dto);
  }

  @Patch('documents/:id')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateKnowledgeDto,
  ) {
    return this.knowledge.updateDocument(requireAgency(user), id, dto, user.sub);
  }

  @Post('documents/:id/approve')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async approve(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.knowledge.setStatus(requireAgency(user), id, 'APPROVED', user.sub);
  }

  @Post('documents/:id/archive')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async archive(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.knowledge.setStatus(requireAgency(user), id, 'ARCHIVED', user.sub);
  }

  @Post('search')
  async search(@CurrentUser() user: AuthUser, @Body() dto: SearchKnowledgeDto) {
    return this.knowledge.search(requireAgency(user), dto.query);
  }
}
