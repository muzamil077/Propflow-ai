import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { BuyerService } from './buyer.service';
import {
  AddFavoriteDto,
  BuyerSavedSearchAlertsDto,
  UpdateBuyerProfileDto,
} from './buyer.dto';
import { Roles } from '../../common/auth/roles.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';

@Roles('CLIENT')
@Controller('buyer')
export class BuyerController {
  constructor(private readonly buyer: BuyerService) {}

  @Get('overview')
  async overview(@CurrentUser() user: AuthUser) {
    return this.buyer.overview(user.sub);
  }

  @Get('favorites')
  async favorites(@CurrentUser() user: AuthUser) {
    return this.buyer.favorites(user.sub);
  }

  @Get('favorites/ids')
  async favoriteIds(@CurrentUser() user: AuthUser) {
    return this.buyer.favoriteIds(user.sub);
  }

  @Post('favorites')
  async addFavorite(@CurrentUser() user: AuthUser, @Body() dto: AddFavoriteDto) {
    return this.buyer.addFavorite(user.sub, dto);
  }

  @Delete('favorites/:propertyId')
  async removeFavorite(
    @CurrentUser() user: AuthUser,
    @Param('propertyId') propertyId: string,
  ) {
    return this.buyer.removeFavorite(user.sub, propertyId);
  }

  @Get('enquiries')
  async enquiries(@CurrentUser() user: AuthUser) {
    return this.buyer.enquiries(user.sub);
  }

  @Get('enquiries/:id')
  async enquiry(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.buyer.enquiry(user.sub, id);
  }

  @Get('viewings')
  async viewings(@CurrentUser() user: AuthUser) {
    return this.buyer.viewings(user.sub);
  }

  @Get('saved-searches')
  async savedSearches(@CurrentUser() user: AuthUser) {
    return this.buyer.savedSearches(user.sub);
  }

  @Patch('saved-searches/:id')
  async setSavedSearchAlerts(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: BuyerSavedSearchAlertsDto,
  ) {
    return this.buyer.setSavedSearchAlerts(user.sub, id, dto.alertsEnabled);
  }

  @Delete('saved-searches/:id')
  async removeSavedSearch(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.buyer.removeSavedSearch(user.sub, id);
  }

  @Patch('profile')
  async updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateBuyerProfileDto) {
    return this.buyer.updateProfile(user.sub, dto);
  }
}
