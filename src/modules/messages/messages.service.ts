import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from './entities/conversation.entity';
import { Message, MessageType } from './entities/message.entity';
import { Streak } from './entities/streak.entity';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Conversation)
    private readonly convRepo: Repository<Conversation>,
    @InjectRepository(Message)
    private readonly msgRepo: Repository<Message>,
    @InjectRepository(Streak)
    private readonly streakRepo: Repository<Streak>,
  ) {}

  async getOrCreateConversation(
    userId: string,
    otherUserId: string,
  ): Promise<Conversation> {
    const existing = await this.convRepo
      .createQueryBuilder('conv')
      .innerJoin('conv.participants', 'p1', 'p1.id = :userId', { userId })
      .innerJoin('conv.participants', 'p2', 'p2.id = :otherUserId', {
        otherUserId,
      })
      .getOne();

    if (existing) return existing;

    const conv = this.convRepo.create();
    await this.convRepo.save(conv);
    await this.convRepo
      .createQueryBuilder()
      .relation(Conversation, 'participants')
      .of(conv.id)
      .add([userId, otherUserId]);
    return conv;
  }

  async getConversations(userId: string): Promise<Conversation[]> {
    return this.convRepo
      .createQueryBuilder('conv')
      .innerJoin('conv.participants', 'p', 'p.id = :userId', { userId })
      .leftJoinAndSelect('conv.participants', 'participants')
      .orderBy('conv.lastMessageAt', 'DESC')
      .getMany();
  }

  async getMessages(
    conversationId: string,
    userId: string,
    page = 1,
    limit = 30,
  ): Promise<Message[]> {
    const conv = await this.convRepo.findOne({
      where: { id: conversationId },
      relations: ['participants'],
    });
    if (!conv) throw new NotFoundException();
    const isMember = conv.participants.some((p) => p.id === userId);
    if (!isMember) throw new ForbiddenException();

    return this.msgRepo.find({
      where: { conversationId },
      order: { createdAt: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
      relations: ['sender'],
    });
  }

  async sendMessage(
    conversationId: string,
    senderId: string,
    data: { content?: string; mediaUrl?: string; type?: MessageType },
  ): Promise<Message> {
    const message = this.msgRepo.create({
      conversationId,
      senderId,
      content: data.content,
      mediaUrl: data.mediaUrl,
      type: data.type ?? MessageType.TEXT,
    });
    const saved = await this.msgRepo.save(message);
    await this.convRepo.update(conversationId, { lastMessageAt: new Date() });
    await this.updateStreak(conversationId, senderId);
    return saved;
  }

  private async updateStreak(
    conversationId: string,
    senderId: string,
  ): Promise<void> {
    const conv = await this.convRepo.findOne({
      where: { id: conversationId },
      relations: ['participants'],
    });
    if (!conv || conv.participants.length !== 2) return;

    const otherId = conv.participants.find((p) => p.id !== senderId)?.id;
    if (!otherId) return;

    let streak = await this.streakRepo.findOne({
      where: { userId: senderId, friendId: otherId },
    });

    const now = new Date();
    if (!streak) {
      streak = this.streakRepo.create({
        userId: senderId,
        friendId: otherId,
        currentStreak: 1,
        longestStreak: 1,
        lastMessageAt: now,
        isActive: true,
      });
    } else {
      const hoursSinceLast = streak.lastMessageAt
        ? (now.getTime() - streak.lastMessageAt.getTime()) / 3600000
        : 0;

      if (hoursSinceLast < 24) {
        // same streak
      } else if (hoursSinceLast < 48) {
        streak.currentStreak += 1;
        streak.longestStreak = Math.max(
          streak.longestStreak,
          streak.currentStreak,
        );
      } else {
        streak.currentStreak = 1;
      }
      streak.lastMessageAt = now;
      streak.isActive = true;
    }
    await this.streakRepo.save(streak);
  }

  async getStreak(userId: string, friendId: string): Promise<Streak | null> {
    return this.streakRepo.findOne({ where: { userId, friendId } });
  }
}
