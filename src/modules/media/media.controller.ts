import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MediaService } from './media.service';

@ApiTags('media')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload/image')
  imageUploadUrl(
    @CurrentUser('id') userId: string,
    @Body() body: { contentType: string; folder: 'posts' | 'stories' | 'avatars' | 'pets' },
  ) {
    return this.mediaService
      .getImageUploadUrl(userId, body.contentType, body.folder)
      .then((data) => ({ data }));
  }

  @Post('upload/video/init')
  videoUploadInit(@CurrentUser('id') userId: string) {
    return this.mediaService
      .initVideoUpload(userId)
      .then((data) => ({ data }));
  }
}
