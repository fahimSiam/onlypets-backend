import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Short } from './entities/short.entity';
import { ShortsService } from './shorts.service';
import { ShortsController } from './shorts.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Short])],
  providers: [ShortsService],
  controllers: [ShortsController],
  exports: [ShortsService],
})
export class ShortsModule {}
