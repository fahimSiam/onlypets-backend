import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DiscoveryService } from './discovery.service';
import { SwipeAction } from './entities/swipe-profile.entity';
import { User } from '../users/entities/user.entity';

@ApiTags('discovery')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly discoveryService: DiscoveryService) {}

  @Get('nearby')
  nearby(
    @CurrentUser() user: User,
    @Query('radius') radius = 50,
  ) {
    return this.discoveryService
      .getNearbyUsers(user.id, user.latitude, user.longitude, +radius)
      .then((data) => ({ data }));
  }

  @Post('swipe')
  swipe(
    @CurrentUser('id') userId: string,
    @Body() body: { targetId: string; action: SwipeAction },
  ) {
    return this.discoveryService
      .swipe(userId, body.targetId, body.action)
      .then((data) => ({ data }));
  }

  @Get('matches')
  matches(@CurrentUser('id') userId: string) {
    return this.discoveryService.getMatches(userId).then((data) => ({ data }));
  }

  @Get('search')
  search(
    @Query('q') q: string,
    @Query('type') type: 'users' | 'posts' | 'hashtags' = 'users',
  ) {
    return this.discoveryService.search(q ?? '', type).then((data) => ({ data }));
  }
}
