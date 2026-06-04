import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PointsLog, PointsEvent, POINTS_MAP } from './entities/points-log.entity';
import { UsersService } from '../users/users.service';

@Injectable()
export class PointsService {
  constructor(
    @InjectRepository(PointsLog)
    private readonly logRepo: Repository<PointsLog>,
    private readonly usersService: UsersService,
  ) {}

  async credit(
    userId: string,
    event: PointsEvent,
    referenceId?: string,
    overridePoints?: number,
    petId?: string,
  ): Promise<void> {
    const points = overridePoints ?? POINTS_MAP[event];
    if (points <= 0) return;

    await this.logRepo.save(
      this.logRepo.create({ userId, event, points, referenceId, petId }),
    );
    await this.usersService.update(userId, {} as any);
    // Increment totalPoints on user directly via raw update
    await this.logRepo.manager
      .getRepository('users')
      .increment({ id: userId }, 'totalPoints', points);
  }

  async getHistory(userId: string, page = 1, limit = 20): Promise<PointsLog[]> {
    return this.logRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
    });
  }

  async getTotal(userId: string): Promise<number> {
    const result = await this.logRepo
      .createQueryBuilder('log')
      .select('SUM(log.points)', 'total')
      .where('log.userId = :userId', { userId })
      .getRawOne();
    return parseInt(result?.total ?? '0', 10);
  }
}
