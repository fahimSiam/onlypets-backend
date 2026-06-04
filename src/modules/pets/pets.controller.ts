import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PetsService } from './pets.service';
import { Pet } from './entities/pet.entity';

@ApiTags('pets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('pets')
export class PetsController {
  constructor(private readonly petsService: PetsService) {}

  @Post()
  create(@CurrentUser('id') userId: string, @Body() body: Partial<Pet>) {
    return this.petsService.create(userId, body).then((data) => ({ data }));
  }

  @Get('mine')
  mine(@CurrentUser('id') userId: string) {
    return this.petsService.findByOwner(userId).then((data) => ({ data }));
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.petsService.findById(id).then((data) => ({ data }));
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @Body() body: Partial<Pet>,
  ) {
    return this.petsService
      .update(id, userId, body)
      .then((data) => ({ data }));
  }

  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.petsService
      .delete(id, userId)
      .then(() => ({ data: { deleted: true } }));
  }
}
