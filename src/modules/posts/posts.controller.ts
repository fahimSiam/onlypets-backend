import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PostsService } from './posts.service';

@ApiTags('posts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  create(@CurrentUser('id') userId: string, @Body() body: any) {
    return this.postsService.create(userId, body).then((data) => ({ data }));
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.postsService.findById(id).then((data) => ({ data }));
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.postsService
      .softDelete(id, userId)
      .then(() => ({ data: { deleted: true } }));
  }

  @Post(':id/like')
  like(
    @Param('id', ParseUUIDPipe) postId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.postsService
      .like(postId, userId)
      .then(() => ({ data: { liked: true } }));
  }

  @Delete(':id/like')
  unlike(
    @Param('id', ParseUUIDPipe) postId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.postsService
      .unlike(postId, userId)
      .then(() => ({ data: { unliked: true } }));
  }

  @Post(':id/view')
  view(@Param('id', ParseUUIDPipe) postId: string) {
    return this.postsService
      .incrementViews(postId)
      .then(() => ({ data: { viewed: true } }));
  }
}
