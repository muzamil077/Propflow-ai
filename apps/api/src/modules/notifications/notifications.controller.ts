import { Controller, Get, Param, Post, Query } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import { requireAgency } from '../../common/auth/auth-user.interface';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser, @Query('unread') unread?: string) {
    const agencyId = requireAgency(user);
    const [items, unreadCount] = await Promise.all([
      this.notifications.list(agencyId, user.sub, unread === 'true'),
      this.notifications.unreadCount(agencyId, user.sub),
    ]);
    return { items, unreadCount };
  }

  @Post(':id/read')
  async read(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    const agencyId = requireAgency(user);
    await this.notifications.markRead(id, agencyId, user.sub);
    return { ok: true };
  }

  @Post('read-all')
  async readAll(@CurrentUser() user: AuthUser) {
    const agencyId = requireAgency(user);
    await this.notifications.markAllRead(agencyId, user.sub);
    return { ok: true };
  }
}
