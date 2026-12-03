import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PropertiesService } from './properties.service';
import {
  CreatePropertyDto,
  PropertyQueryDto,
  UpdateFeaturedDto,
  UpdatePropertyDto,
  UpdatePropertyStatusDto,
} from './properties.dto';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import { requireAgency } from '../../common/auth/auth-user.interface';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('properties')
export class PropertiesController {
  constructor(private readonly properties: PropertiesService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser, @Query() query: PropertyQueryDto) {
    return this.properties.list(requireAgency(user), query);
  }

  @Get('meta')
  async meta(@CurrentUser() user: AuthUser) {
    return { communities: await this.properties.communities(requireAgency(user)) };
  }

  @Post('import/preview')
  @Roles('AGENCY_OWNER', 'MANAGER')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  async importPreview(@UploadedFile() file?: { buffer: Buffer; originalname: string }) {
    if (!file?.buffer) throw new BadRequestException('Please upload a CSV file.');
    return this.properties.importPreview(file.buffer);
  }

  @Post('import/commit')
  @Roles('AGENCY_OWNER', 'MANAGER')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  async importCommit(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file?: { buffer: Buffer; originalname: string },
  ) {
    if (!file?.buffer) throw new BadRequestException('Please upload a CSV file.');
    return this.properties.importCommit(requireAgency(user), user.sub, file.buffer);
  }

  @Get(':id')
  async get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.properties.get(requireAgency(user), id);
  }

  @Post()
  @Roles('AGENCY_OWNER', 'MANAGER')
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreatePropertyDto) {
    return this.properties.create(requireAgency(user), user.sub, dto);
  }

  @Patch(':id')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdatePropertyDto,
  ) {
    return this.properties.update(requireAgency(user), user.sub, id, dto);
  }

  @Patch(':id/status')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdatePropertyStatusDto,
  ) {
    return this.properties.updateStatus(requireAgency(user), user.sub, id, dto.status, dto.note);
  }

  @Patch(':id/confirm')
  async confirm(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.properties.confirmAvailability(requireAgency(user), user.sub, id);
  }

  @Patch(':id/featured')
  @Roles('AGENCY_OWNER', 'MANAGER')
  async featured(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateFeaturedDto,
  ) {
    return this.properties.setFeatured(
      requireAgency(user),
      user.sub,
      id,
      dto.featured,
      dto.days,
    );
  }
}
