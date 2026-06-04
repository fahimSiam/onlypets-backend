import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Pet } from '../../pets/entities/pet.entity';
import { PostLike } from './post-like.entity';
import { Comment } from '../../comments/entities/comment.entity';

export enum PostType {
  IMAGE = 'image',
  VIDEO = 'video',
  CAROUSEL = 'carousel',
}

export enum AuthorType {
  USER = 'user',
  PET = 'pet',
}

@Entity('posts')
export class Post {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ nullable: true })
  userId: string;

  @ManyToOne(() => Pet, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'petId' })
  pet: Pet;

  @Column({ nullable: true })
  petId: string;

  @Column({ type: 'enum', enum: AuthorType, default: AuthorType.USER })
  authorType: AuthorType;

  @Column({ type: 'enum', enum: PostType, default: PostType.IMAGE })
  type: PostType;

  @Column({ type: 'text', array: true, default: [] })
  mediaUrls: string[];

  @Column({ nullable: true })
  cloudflareVideoId: string;

  @Column({ nullable: true })
  thumbnailUrl: string;

  @Column({ nullable: true, length: 2200 })
  caption: string;

  @Column({ type: 'text', array: true, default: [] })
  hashtags: string[];

  @Column({ default: 0 })
  likeCount: number;

  @Column({ default: 0 })
  commentCount: number;

  @Column({ default: 0 })
  viewCount: number;

  @Column({ default: 0 })
  pointsAwarded: number;

  @Column({ default: false })
  isDeleted: boolean;

  @OneToMany(() => PostLike, (like) => like.post)
  likes: PostLike[];

  @OneToMany(() => Comment, (comment) => comment.post)
  comments: Comment[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
