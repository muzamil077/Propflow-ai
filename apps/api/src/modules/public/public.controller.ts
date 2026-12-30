import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { PublicService } from './public.service';
import {
  InquiryDto,
  OwnerRequestDto,
  PublicAgentQueryDto,
  PublicPropertyQueryDto,
  PublicRescheduleDto,
  PublicSearchQueryDto,
  SavedSearchAlertsDto,
  SavedSearchDto,
} from './public.dto';
import { Public } from '../../common/auth/public.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { RateLimit } from '../../common/http/rate-limit.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';

@Public()
@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get('marketplace')
  async marketplace() {
    return this.publicService.marketplace();
  }

  @Get('search')
  async search(@Query() query: PublicSearchQueryDto) {
    return this.publicService.search(query);
  }

  @Get('agents')
  async agents(@Query() query: PublicAgentQueryDto) {
    return this.publicService.agents(query);
  }

  @Get('agents/:id')
  async agent(@Param('id') id: string) {
    return this.publicService.agent(id);
  }

  @Get('projects')
  async projects() {
    return this.publicService.projects();
  }

  @RateLimit({ limit: 5, windowMs: 10 * 60_000 })
  @Post('owner-requests')
  async ownerRequest(@Body() dto: OwnerRequestDto) {
    return this.publicService.createOwnerRequest(dto);
  }

  @RateLimit({ limit: 10, windowMs: 60_000 })
  @Post('saved-searches')
  async savedSearch(@Body() dto: SavedSearchDto, @CurrentUser() user?: AuthUser) {
    const buyerId = user?.role === 'CLIENT' ? user.sub : undefined;
    return this.publicService.createSavedSearch(dto, buyerId);
  }

  @Get('saved-searches/:token')
  async getSavedSearch(@Param('token') token: string) {
    return this.publicService.savedSearch(token);
  }

  @RateLimit({ limit: 20, windowMs: 60_000 })
  @Patch('saved-searches/:token')
  async updateSavedSearch(
    @Param('token') token: string,
    @Body() dto: SavedSearchAlertsDto,
  ) {
    return this.publicService.setSavedSearchAlerts(token, dto.alertsEnabled);
  }

  @Get('agencies')
  async agencies() {
    return this.publicService.agencies();
  }

  @Get('agencies/:slug')
  async agency(@Param('slug') slug: string) {
    return this.publicService.agency(slug);
  }

  @Get('agencies/:slug/properties')
  async listings(@Param('slug') slug: string, @Query() query: PublicPropertyQueryDto) {
    return this.publicService.listings(slug, query);
  }

  @Get('properties/:id')
  async listing(@Param('id') id: string) {
    return this.publicService.listing(id);
  }

  @RateLimit({ limit: 10, windowMs: 60_000 })
  @Post('agencies/:slug/inquiries')
  async inquiry(
    @Param('slug') slug: string,
    @Body() dto: InquiryDto,
    @CurrentUser() user?: AuthUser,
  ) {
    const buyerId = user?.role === 'CLIENT' ? user.sub : undefined;
    return this.publicService.createInquiry(slug, dto, buyerId);
  }

  @Get('viewings/:token')
  async viewing(@Param('token') token: string) {
    return this.publicService.getViewing(token);
  }

  @RateLimit({ limit: 10, windowMs: 60_000 })
  @Post('viewings/:token/cancel')
  async cancelViewing(@Param('token') token: string) {
    return this.publicService.cancelViewing(token);
  }

  @RateLimit({ limit: 10, windowMs: 60_000 })
  @Post('viewings/:token/reschedule')
  async rescheduleViewing(
    @Param('token') token: string,
    @Body() dto: PublicRescheduleDto,
  ) {
    return this.publicService.rescheduleViewing(token, dto.startsAt);
  }

  @Get('unsubscribe/:token')
  async unsubscribeInfo(@Param('token') token: string) {
    return this.publicService.getUnsubscribe(token);
  }

  @RateLimit({ limit: 10, windowMs: 60_000 })
  @Post('unsubscribe/:token')
  async unsubscribe(@Param('token') token: string, @Body() body: { reason?: string }) {
    return this.publicService.unsubscribe(token, body?.reason);
  }
}
