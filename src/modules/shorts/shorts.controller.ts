import { Controller, Post, Get, Param, Body, Query, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ShortsService } from './shorts.service';

@ApiTags('shorts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('shorts')
export class ShortsController {
  constructor(private readonly shortsService: ShortsService) {}

  @Post()
  create(@CurrentUser('id') userId: string, @Body() body: any) {
    return this.shortsService.create(userId, body).then((data) => ({ data }));
  }

  @Get('feed')
  feed(@Query('page') page = 1) {
    return this.shortsService.getFeed(+page).then((data) => ({ data }));
  }

  @Post(':id/like')
  like(@Param('id', ParseUUIDPipe) id: string) {
    return this.shortsService.like(id).then(() => ({ data: { liked: true } }));
  }

  @Post(':id/view')
  view(@Param('id', ParseUUIDPipe) id: string) {
    return this.shortsService.view(id).then(() => ({ data: { viewed: true } }));
  }
}
