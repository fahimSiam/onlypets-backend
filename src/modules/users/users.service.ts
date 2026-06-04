import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, SubscriptionStatus } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async create(data: {
    email: string;
    username: string;
    password?: string;
    googleId?: string;
    appleId?: string;
    displayName?: string;
    avatarUrl?: string;
  }): Promise<User> {
    const existing = await this.userRepo.findOne({
      where: [{ email: data.email }, { username: data.username }],
    });
    if (existing) throw new ConflictException('Email or username already taken');

    const passwordHash = data.password
      ? await bcrypt.hash(data.password, 12)
      : undefined;

    const user = this.userRepo.create({
      ...data,
      passwordHash,
      isActive: true,
      subscriptionStatus: SubscriptionStatus.TRIAL,
      trialStartedAt: new Date(),
    });

    return this.userRepo.save(user);
  }

  async findById(id: string): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { email } });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { username } });
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { googleId } });
  }

  async findByAppleId(appleId: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { appleId } });
  }

  async update(id: string, data: Partial<User>): Promise<User> {
    await this.userRepo.update(id, data);
    return this.findById(id);
  }

  async updateLocation(
    id: string,
    latitude: number,
    longitude: number,
  ): Promise<void> {
    await this.userRepo.update(id, { latitude, longitude });
  }

  async follow(followerId: string, followingId: string): Promise<void> {
    const follower = await this.userRepo.findOne({
      where: { id: followerId },
      relations: ['following'],
    });
    if (!follower) throw new NotFoundException('User not found');
    const following = await this.findById(followingId);
    if (!follower.following) follower.following = [];
    follower.following.push(following);
    await this.userRepo.save(follower);
  }

  async unfollow(followerId: string, followingId: string): Promise<void> {
    const follower = await this.userRepo.findOne({
      where: { id: followerId },
      relations: ['following'],
    });
    if (!follower) throw new NotFoundException('User not found');
    follower.following = follower.following.filter((u) => u.id !== followingId);
    await this.userRepo.save(follower);
  }

  async getFollowers(userId: string): Promise<User[]> {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['followers'],
    });
    return user?.followers ?? [];
  }

  async getFollowing(userId: string): Promise<User[]> {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ['following'],
    });
    return user?.following ?? [];
  }

  async validatePassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.passwordHash);
  }

  async isTrialExpired(user: User): Promise<boolean> {
    if (!user.trialStartedAt) return false;
    const sixMonthsLater = new Date(user.trialStartedAt);
    sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);
    return new Date() > sixMonthsLater;
  }
}
