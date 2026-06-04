import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post } from './entities/post.entity';
import { PostLike } from './entities/post-like.entity';

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post)
    private readonly postRepo: Repository<Post>,
    @InjectRepository(PostLike)
    private readonly likeRepo: Repository<PostLike>,
  ) {}

  async create(userId: string, data: Partial<Post>): Promise<Post> {
    const post = this.postRepo.create({ ...data, userId });
    return this.postRepo.save(post);
  }

  async findById(id: string): Promise<Post> {
    const post = await this.postRepo.findOne({
      where: { id, isDeleted: false },
      relations: ['user', 'pet'],
    });
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  async findByUser(userId: string, page = 1, limit = 12): Promise<Post[]> {
    return this.postRepo.find({
      where: { userId, isDeleted: false },
      order: { createdAt: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
    });
  }

  async softDelete(id: string, userId: string): Promise<void> {
    const post = await this.findById(id);
    if (post.userId !== userId) throw new ForbiddenException();
    await this.postRepo.update(id, { isDeleted: true });
  }

  async like(postId: string, userId: string): Promise<void> {
    const exists = await this.likeRepo.findOne({
      where: { postId, userId },
    });
    if (exists) throw new ConflictException('Already liked');
    await this.likeRepo.save(this.likeRepo.create({ postId, userId }));
    await this.postRepo.increment({ id: postId }, 'likeCount', 1);
  }

  async unlike(postId: string, userId: string): Promise<void> {
    const like = await this.likeRepo.findOne({ where: { postId, userId } });
    if (!like) throw new NotFoundException('Like not found');
    await this.likeRepo.remove(like);
    await this.postRepo.decrement({ id: postId }, 'likeCount', 1);
  }

  async incrementViews(id: string): Promise<void> {
    await this.postRepo.increment({ id }, 'viewCount', 1);
  }

  async isLikedBy(postId: string, userId: string): Promise<boolean> {
    return this.likeRepo
      .findOne({ where: { postId, userId } })
      .then((l) => !!l);
  }

  async incrementCommentCount(postId: string): Promise<void> {
    await this.postRepo.increment({ id: postId }, 'commentCount', 1);
  }
}
