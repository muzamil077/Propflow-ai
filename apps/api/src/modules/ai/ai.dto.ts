import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateChatSessionDto {
  @IsOptional()
  @IsString()
  propertyId?: string;

  @IsOptional()
  @IsIn(['WEBSITE_CHAT', 'WEBSITE_FORM'])
  source?: 'WEBSITE_CHAT' | 'WEBSITE_FORM';
}

export class SendChatMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  content!: string;
}
