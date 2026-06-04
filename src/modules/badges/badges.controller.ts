import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { BadgesService } from './badges.service';

@ApiTags('badges')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('badges')
export class BadgesController {
  constructor(private readonly badgesService: BadgesService) {}

  @Get()
  all() {
    return this.badgesService.getAllBadges().then((data) => ({ data }));
  }

  @Get('mine')
  mine(@CurrentUser('id') userId: string) {
    return this.badgesService.getUserBadges(userId).then((data) => ({ data }));
  }
}
