import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import { KNOWLEDGE_STATUSES, type KnowledgeStatus } from '@propflow/shared';

export class CreateKnowledgeDto {
  @IsString()
  @MinLength(2)
  title!: string;

  @IsString()
  type!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @MinLength(10)
  content!: string;

  @IsOptional()
  @IsIn(KNOWLEDGE_STATUSES)
  status?: KnowledgeStatus;
}

export class UpdateKnowledgeDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsIn(KNOWLEDGE_STATUSES)
  status?: KnowledgeStatus;
}

export class SearchKnowledgeDto {
  @IsString()
  query!: string;
}
