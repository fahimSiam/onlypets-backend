import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum PointsEvent {
  POST_CREATED_IMAGE = 'post_created_image',
  POST_CREATED_VIDEO = 'post_created_video',
  SHORT_CREATED = 'short_created',
  STORY_CREATED = 'story_created',
  POST_LIKED = 'post_liked',
  POST_VIEWED = 'post_viewed',
  DAILY_LOGIN = 'daily_login',
  STREAK_BONUS = 'streak_bonus',
  FRIEND_MADE = 'friend_made',
}

export const POINTS_MAP: Record<PointsEvent, number> = {
  [PointsEvent.POST_CREATED_IMAGE]: 10,
  [PointsEvent.POST_CREATED_VIDEO]: 20,
  [PointsEvent.SHORT_CREATED]: 30,
  [PointsEvent.STORY_CREATED]: 5,
  [PointsEvent.POST_LIKED]: 2,
  [PointsEvent.POST_VIEWED]: 1,
  [PointsEvent.DAILY_LOGIN]: 5,
  [PointsEvent.STREAK_BONUS]: 0, // dynamic
  [PointsEvent.FRIEND_MADE]: 15,
};

@Entity('points_log')
export class PointsLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @Column({ nullable: true })
  petId: string;

  @Column({ type: 'enum', enum: PointsEvent })
  event: PointsEvent;

  @Column()
  points: number;

  @Column({ nullable: true })
  referenceId: string;

  @CreateDateColumn()
  createdAt: Date;
}
