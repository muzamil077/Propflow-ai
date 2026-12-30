import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { AiService } from './ai.service';
import { CreateChatSessionDto, SendChatMessageDto } from './ai.dto';
import { Public } from '../../common/auth/public.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { RateLimit } from '../../common/http/rate-limit.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';

@Public()
@Controller('public')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @RateLimit({ limit: 10, windowMs: 60_000 })
  @Post('agencies/:slug/chat/sessions')
  async createSession(
    @Param('slug') slug: string,
    @Body() dto: CreateChatSessionDto,
    @CurrentUser() user?: AuthUser,
  ) {
    const buyerId = user?.role === 'CLIENT' ? user.sub : undefined;
    return this.ai.createSession(slug, dto.propertyId, dto.source, buyerId);
  }

  @RateLimit({ limit: 30, windowMs: 60_000 })
  @Post('chat/:token/messages')
  async send(@Param('token') token: string, @Body() dto: SendChatMessageDto) {
    return this.ai.sendMessage(token, dto.content);
  }

  @Get('chat/:token')
  async get(@Param('token') token: string, @Query('after') after?: string) {
    return this.ai.getConversation(token, after);
  }
}
