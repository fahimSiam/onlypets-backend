import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Post,
  Delete,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@CurrentUser() user: User) {
    return { data: user };
  }

  @Patch('me')
  updateMe(
    @CurrentUser('id') userId: string,
    @Body() body: Partial<User>,
  ) {
    return this.usersService.update(userId, body).then((data) => ({ data }));
  }

  @Patch('me/location')
  updateLocation(
    @CurrentUser('id') userId: string,
    @Body() body: { latitude: number; longitude: number },
  ) {
    return this.usersService
      .updateLocation(userId, body.latitude, body.longitude)
      .then(() => ({ data: { updated: true } }));
  }

  @Get(':id')
  getUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findById(id).then((data) => ({ data }));
  }

  @Post(':id/follow')
  follow(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) targetId: string,
  ) {
    return this.usersService
      .follow(userId, targetId)
      .then(() => ({ data: { followed: true } }));
  }

  @Delete(':id/follow')
  unfollow(
    @CurrentUser('id') userId: string,
    @Param('id', ParseUUIDPipe) targetId: string,
  ) {
    return this.usersService
      .unfollow(userId, targetId)
      .then(() => ({ data: { unfollowed: true } }));
  }

  @Get(':id/followers')
  getFollowers(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.getFollowers(id).then((data) => ({ data }));
  }

  @Get(':id/following')
  getFollowing(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.getFollowing(id).then((data) => ({ data }));
  }
}
