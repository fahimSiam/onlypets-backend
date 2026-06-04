import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, NotificationType } from './entities/notification.entity';
import axios from 'axios';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notifRepo: Repository<Notification>,
  ) {}

  async create(data: {
    userId: string;
    type: NotificationType;
    title: string;
    body: string;
    payload?: Record<string, any>;
  }): Promise<Notification> {
    return this.notifRepo.save(
      this.notifRepo.create({
        userId: data.userId,
        type: data.type,
        title: data.title,
        body: data.body,
        data: data.payload ?? {},
      }),
    );
  }

  async getForUser(userId: string, page = 1): Promise<Notification[]> {
    return this.notifRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 20,
      skip: (page - 1) * 20,
    });
  }

  async markRead(id: string, userId: string): Promise<void> {
    await this.notifRepo.update({ id, userId }, { isRead: true });
  }

  async sendExpoPush(
    expoPushToken: string,
    title: string,
    body: string,
    data?: Record<string, any>,
  ): Promise<void> {
    if (!expoPushToken?.startsWith('ExponentPushToken')) return;
    await axios.post('https://exp.host/--/api/v2/push/send', {
      to: expoPushToken,
      title,
      body,
      data,
      sound: 'default',
    });
  }
}
