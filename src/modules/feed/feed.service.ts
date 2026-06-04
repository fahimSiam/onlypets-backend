import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post } from '../posts/entities/post.entity';
import { UsersService } from '../users/users.service';

@Injectable()
export class FeedService {
  constructor(
    @InjectRepository(Post)
    private readonly postRepo: Repository<Post>,
    private readonly usersService: UsersService,
  ) {}

  async getHomeFeed(userId: string, page = 1, limit = 12): Promise<Post[]> {
    const following = await this.usersService.getFollowing(userId);
    const followingIds = following.map((u) => u.id);

    if (!followingIds.length) return this.getTrending(page, limit);

    return this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.user', 'user')
      .leftJoinAndSelect('post.pet', 'pet')
      .where('post.userId IN (:...ids)', { ids: followingIds })
      .andWhere('post.isDeleted = false')
      .orderBy('post.createdAt', 'DESC')
      .take(limit)
      .skip((page - 1) * limit)
      .getMany();
  }

  async getTrending(page = 1, limit = 12): Promise<Post[]> {
    return this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.user', 'user')
      .leftJoinAndSelect('post.pet', 'pet')
      .where('post.isDeleted = false')
      .andWhere('post.createdAt > :since', {
        since: new Date(Date.now() - 7 * 24 * 3600 * 1000),
      })
      .orderBy(
        '(post.likeCount * 3 + post.viewCount + post.commentCount * 2)',
        'DESC',
      )
      .take(limit)
      .skip((page - 1) * limit)
      .getMany();
  }
}
