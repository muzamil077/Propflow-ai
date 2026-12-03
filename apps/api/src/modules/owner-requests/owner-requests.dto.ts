import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export const OWNER_REQUEST_STATUSES = [
  'ROUTED',
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'LISTING_AGREED',
  'CONVERTED',
  'DECLINED',
] as const;

export type OwnerRequestStatus = (typeof OWNER_REQUEST_STATUSES)[number];

export class UpdateOwnerRequestDto {
  @IsOptional()
  @IsIn(OWNER_REQUEST_STATUSES)
  status?: OwnerRequestStatus;

  @IsOptional()
  @IsString()
  assignedToId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
