import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString } from 'class-validator';

export enum MediaFolder {
  POSTS = 'posts',
  STORIES = 'stories',
  AVATARS = 'avatars',
  PETS = 'pets',
}

export class UploadImageDto {
  @ApiProperty()
  @IsString()
  contentType: string;

  @ApiProperty({ enum: MediaFolder })
  @IsEnum(MediaFolder)
  folder: MediaFolder;
}
