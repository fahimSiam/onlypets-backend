import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PointsService } from './points.service';

@ApiTags('points')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('points')
export class PointsController {
  constructor(private readonly pointsService: PointsService) {}

  @Get('me')
  getTotal(@CurrentUser('id') userId: string) {
    return this.pointsService.getTotal(userId).then((total) => ({ data: { total } }));
  }

  @Get('me/history')
  getHistory(@CurrentUser('id') userId: string, @Query('page') page = 1) {
    return this.pointsService.getHistory(userId, +page).then((data) => ({ data }));
  }
}
