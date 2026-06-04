import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SwipeProfile, SwipeAction } from './entities/swipe-profile.entity';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { Pet } from '../pets/entities/pet.entity';

@Injectable()
export class DiscoveryService {
  constructor(
    @InjectRepository(SwipeProfile)
    private readonly swipeRepo: Repository<SwipeProfile>,
    @InjectRepository(Pet)
    private readonly petRepo: Repository<Pet>,
    private readonly usersService: UsersService,
  ) {}

  async getNearbyUsers(
    userId: string,
    latitude: number,
    longitude: number,
    radiusKm = 50,
    limit = 20,
  ): Promise<User[]> {
    // Haversine distance query — replace with PostGIS ST_DWithin in production
    const alreadySwiped = await this.swipeRepo
      .find({ where: { swiperId: userId }, select: ['targetId'] })
      .then((rows) => rows.map((r) => r.targetId));

    const excludeIds = [userId, ...alreadySwiped];

    const result = await this.swipeRepo.manager
      .getRepository(User)
      .createQueryBuilder('user')
      .where('user.id NOT IN (:...ids)', { ids: excludeIds })
      .andWhere('user.latitude IS NOT NULL')
      .andWhere('user.longitude IS NOT NULL')
      .andWhere(
        `(6371 * acos(cos(radians(:lat)) * cos(radians(user.latitude)) * cos(radians(user.longitude) - radians(:lng)) + sin(radians(:lat)) * sin(radians(user.latitude)))) < :radius`,
        { lat: latitude, lng: longitude, radius: radiusKm },
      )
      .take(limit)
      .getMany();

    return result;
  }

  async swipe(
    swiperId: string,
    targetId: string,
    action: SwipeAction,
  ): Promise<{ matched: boolean }> {
    const existing = await this.swipeRepo.findOne({
      where: { swiperId, targetId },
    });
    if (!existing) {
      await this.swipeRepo.save(
        this.swipeRepo.create({ swiperId, targetId, action }),
      );
    }

    if (action === SwipeAction.LIKE || action === SwipeAction.SUPERLIKE) {
      const mutualLike = await this.swipeRepo.findOne({
        where: {
          swiperId: targetId,
          targetId: swiperId,
          action: SwipeAction.LIKE,
        },
      });
      if (mutualLike) return { matched: true };
    }
    return { matched: false };
  }

  async search(
    q: string,
    type: 'users' | 'posts' | 'hashtags' = 'users',
  ): Promise<{ users?: User[]; pets?: Pet[] }> {
    if (type === 'users') {
      const users = await this.swipeRepo.manager
        .getRepository(User)
        .createQueryBuilder('user')
        .where('user.username ILIKE :q', { q: `%${q}%` })
        .take(20)
        .getMany();
      const pets = await this.petRepo
        .createQueryBuilder('pet')
        .where('pet.name ILIKE :q', { q: `%${q}%` })
        .take(20)
        .getMany();
      return { users, pets };
    }
    return {};
  }

  async getMatches(userId: string): Promise<User[]> {
    const iLiked = await this.swipeRepo
      .find({
        where: { swiperId: userId, action: SwipeAction.LIKE },
        select: ['targetId'],
      })
      .then((r) => r.map((x) => x.targetId));

    if (!iLiked.length) return [];

    const theyLikedMe = await this.swipeRepo
      .find({
        where: { action: SwipeAction.LIKE, targetId: userId },
        select: ['swiperId'],
      })
      .then((r) => r.map((x) => x.swiperId));

    const matchIds = iLiked.filter((id) => theyLikedMe.includes(id));
    if (!matchIds.length) return [];

    return this.swipeRepo.manager
      .getRepository(User)
      .findByIds(matchIds);
  }
}
