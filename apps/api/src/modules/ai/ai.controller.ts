import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { AiService } from './ai.service';
import { CreateChatSessionDto, SendChatMessageDto } from './ai.dto';
import { Public } from '../../common/auth/public.decorator';

@Public()
@Controller('public')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('agencies/:slug/chat/sessions')
  async createSession(@Param('slug') slug: string, @Body() dto: CreateChatSessionDto) {
    return this.ai.createSession(slug, dto.propertyId, dto.source);
  }

  @Post('chat/:token/messages')
  async send(@Param('token') token: string, @Body() dto: SendChatMessageDto) {
    return this.ai.sendMessage(token, dto.content);
  }

  @Get('chat/:token')
  async get(@Param('token') token: string, @Query('after') after?: string) {
    return this.ai.getConversation(token, after);
  }
}
