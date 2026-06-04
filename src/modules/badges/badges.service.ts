import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Badge } from './entities/badge.entity';
import { UserBadge } from './entities/user-badge.entity';

export const BADGE_DEFINITIONS = [
  {
    slug: 'newcomer',
    name: 'Newcomer',
    description: 'Welcome to OnlyPets!',
    tier: 'newcomer',
    criteria: { onRegister: true },
  },
  {
    slug: 'rookie',
    name: 'Rookie',
    description: 'Posted 5 times or maintained a 7-day streak',
    tier: 'rookie',
    criteria: { minPosts: 5 },
  },
  {
    slug: 'regular',
    name: 'Regular',
    description: '50 posts or 30-day streak',
    tier: 'regular',
    criteria: { minPosts: 50 },
  },
  {
    slug: 'dogstar',
    name: 'DogStar',
    description: '20+ dog posts with 1000+ combined views',
    tier: 'pro',
    criteria: { species: 'dog', minPosts: 20, minViews: 1000 },
  },
  {
    slug: 'catwhisperer',
    name: 'CatWhisperer',
    description: '20+ cat posts with 1000+ combined views',
    tier: 'pro',
    criteria: { species: 'cat', minPosts: 20, minViews: 1000 },
  },
  {
    slug: 'fishfluencer',
    name: 'FishFluencer',
    description: '10+ fish posts with 500+ views',
    tier: 'pro',
    criteria: { species: 'fish', minPosts: 10, minViews: 500 },
  },
  {
    slug: 'birdwatcher',
    name: 'Birdwatcher',
    description: '10+ bird posts',
    tier: 'pro',
    criteria: { species: 'bird', minPosts: 10 },
  },
  {
    slug: 'influencer',
    name: 'Influencer',
    description:
      'Your pet page reached 10,000 points — subscription is now FREE!',
    tier: 'influencer',
    criteria: { petPoints: 10000 },
  },
];

@Injectable()
export class BadgesService {
  constructor(
    @InjectRepository(Badge)
    private readonly badgeRepo: Repository<Badge>,
    @InjectRepository(UserBadge)
    private readonly userBadgeRepo: Repository<UserBadge>,
  ) {}

  async seedBadges(): Promise<void> {
    for (const def of BADGE_DEFINITIONS) {
      const existing = await this.badgeRepo.findOne({
        where: { slug: def.slug },
      });
      if (!existing) {
        await this.badgeRepo.save(this.badgeRepo.create(def));
      }
    }
  }

  async awardBadge(userId: string, badgeSlug: string): Promise<UserBadge | null> {
    const badge = await this.badgeRepo.findOne({ where: { slug: badgeSlug } });
    if (!badge) return null;

    const existing = await this.userBadgeRepo.findOne({
      where: { userId, badgeId: badge.id },
    });
    if (existing) return null; // already has it

    return this.userBadgeRepo.save(
      this.userBadgeRepo.create({ userId, badgeId: badge.id }),
    );
  }

  async getUserBadges(userId: string): Promise<UserBadge[]> {
    return this.userBadgeRepo.find({
      where: { userId },
      relations: ['badge'],
      order: { earnedAt: 'DESC' },
    });
  }

  async hasBadge(userId: string, slug: string): Promise<boolean> {
    const badge = await this.badgeRepo.findOne({ where: { slug } });
    if (!badge) return false;
    return this.userBadgeRepo
      .findOne({ where: { userId, badgeId: badge.id } })
      .then((ub) => !!ub);
  }

  async getAllBadges(): Promise<Badge[]> {
    return this.badgeRepo.find({ order: { tier: 'ASC' } });
  }
}
