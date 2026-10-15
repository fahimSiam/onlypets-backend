import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Story } from './entities/story.entity';

@Injectable()
export class StoriesService {
  constructor(
    @InjectRepository(Story)
    private readonly storyRepo: Repository<Story>,
  ) {}

  async create(userId: string, data: Partial<Story>): Promise<Story> {
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);
    const story = this.storyRepo.create({ ...data, userId, expiresAt });
    return this.storyRepo.save(story);
  }

  async getFeedStories(followingIds: string[]): Promise<Story[]> {
    if (!followingIds.length) return [];
    return this.storyRepo
      .createQueryBuilder('story')
      .leftJoinAndSelect('story.user', 'user')
      .where('story.userId IN (:...ids)', { ids: followingIds })
      .andWhere('story.expiresAt > :now', { now: new Date() })
      .orderBy('story.createdAt', 'DESC')
      .getMany();
  }

  async recordView(storyId: string): Promise<void> {
    await this.storyRepo.increment({ id: storyId }, 'viewCount', 1);
  }

  async expireOldStories(): Promise<void> {
    await this.storyRepo.delete({ expiresAt: LessThan(new Date()) });
  }
}
