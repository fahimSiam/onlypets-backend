import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

export enum StoryType {
  IMAGE = 'image',
  VIDEO = 'video',
}

export class CreateStoryDto {
  @ApiProperty()
  @IsString()
  mediaUrl: string;

  @ApiProperty({ enum: StoryType })
  @IsEnum(StoryType)
  type: StoryType;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  cloudflareVideoId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  petId?: string;
}
