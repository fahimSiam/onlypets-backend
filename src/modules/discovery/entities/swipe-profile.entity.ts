import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum SwipeAction {
  LIKE = 'like',
  PASS = 'pass',
  SUPERLIKE = 'superlike',
}

@Entity('swipe_profiles')
@Unique(['swiperId', 'targetId'])
export class SwipeProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'swiperId' })
  swiper: User;

  @Column()
  swiperId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'targetId' })
  target: User;

  @Column()
  targetId: string;

  @Column({ type: 'enum', enum: SwipeAction })
  action: SwipeAction;

  @CreateDateColumn()
  createdAt: Date;
}
