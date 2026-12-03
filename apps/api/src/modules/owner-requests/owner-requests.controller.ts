import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { OwnerRequestsService } from './owner-requests.service';
import { UpdateOwnerRequestDto } from './owner-requests.dto';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import { requireAgency } from '../../common/auth/auth-user.interface';

@Controller('owner-requests')
export class OwnerRequestsController {
  constructor(private readonly ownerRequests: OwnerRequestsService) {}

  @Get()
  async list(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.ownerRequests.list(requireAgency(user), { status, search });
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateOwnerRequestDto,
  ) {
    return this.ownerRequests.update(requireAgency(user), user.sub, id, dto);
  }
}
