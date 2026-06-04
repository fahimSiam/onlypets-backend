import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Short } from './entities/short.entity';

@Injectable()
export class ShortsService {
  constructor(
    @InjectRepository(Short)
    private readonly shortRepo: Repository<Short>,
  ) {}

  async create(userId: string, data: Partial<Short>): Promise<Short> {
    return this.shortRepo.save(this.shortRepo.create({ ...data, userId }));
  }

  async getFeed(page = 1, limit = 10): Promise<Short[]> {
    return this.shortRepo.find({
      where: { isDeleted: false },
      order: { createdAt: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
      relations: ['user'],
    });
  }

  async like(shortId: string): Promise<void> {
    await this.shortRepo.increment({ id: shortId }, 'likeCount', 1);
  }

  async view(shortId: string): Promise<void> {
    await this.shortRepo.increment({ id: shortId }, 'viewCount', 1);
  }
}
