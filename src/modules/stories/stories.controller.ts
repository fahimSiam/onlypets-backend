import { Controller, Post, Get, Param, Body, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { StoriesService } from './stories.service';

@ApiTags('stories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('stories')
export class StoriesController {
  constructor(private readonly storiesService: StoriesService) {}

  @Post()
  create(@CurrentUser('id') userId: string, @Body() body: any) {
    return this.storiesService.create(userId, body).then((data) => ({ data }));
  }

  @Post(':id/view')
  view(@Param('id', ParseUUIDPipe) id: string) {
    return this.storiesService
      .recordView(id)
      .then(() => ({ data: { viewed: true } }));
  }
}
