import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { UserBadge } from './user-badge.entity';

@Entity('badges')
export class Badge {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  slug: string;

  @Column()
  name: string;

  @Column()
  description: string;

  @Column({ nullable: true })
  iconUrl: string;

  @Column({ default: 'newcomer' })
  tier: string;

  @Column({ type: 'jsonb', default: {} })
  criteria: Record<string, any>;

  @OneToMany(() => UserBadge, (ub) => ub.badge)
  userBadges: UserBadge[];

  @CreateDateColumn()
  createdAt: Date;
}
