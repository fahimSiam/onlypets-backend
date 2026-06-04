import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { FeedService } from './feed.service';

@ApiTags('feed')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('feed')
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  @Get()
  home(@CurrentUser('id') userId: string, @Query('page') page = 1) {
    return this.feedService
      .getHomeFeed(userId, +page)
      .then((data) => ({ data }));
  }

  @Get('trending')
  trending(@Query('page') page = 1) {
    return this.feedService.getTrending(+page).then((data) => ({ data }));
  }
}
