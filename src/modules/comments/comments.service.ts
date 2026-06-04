import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from './entities/comment.entity';
import { PostsService } from '../posts/posts.service';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentRepo: Repository<Comment>,
    private readonly postsService: PostsService,
  ) {}

  async create(postId: string, userId: string, content: string): Promise<Comment> {
    const comment = this.commentRepo.create({ postId, userId, content });
    const saved = await this.commentRepo.save(comment);
    await this.postsService.incrementCommentCount(postId);
    return saved;
  }

  async findByPost(
    postId: string,
    page = 1,
    limit = 20,
  ): Promise<{ data: Comment[]; total: number; page: number; limit: number }> {
    const [data, total] = await this.commentRepo.findAndCount({
      where: { postId },
      relations: ['user'],
      order: { createdAt: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data, total, page, limit };
  }

  async delete(id: string, userId: string): Promise<void> {
    const comment = await this.commentRepo.findOne({ where: { id } });
    if (!comment) throw new NotFoundException('Comment not found');
    if (comment.userId !== userId) throw new ForbiddenException('Not your comment');
    await this.commentRepo.remove(comment);
  }

  async like(commentId: string): Promise<Comment> {
    const comment = await this.commentRepo.findOne({ where: { id: commentId } });
    if (!comment) throw new NotFoundException('Comment not found');
    comment.likeCount += 1;
    return this.commentRepo.save(comment);
  }
}
