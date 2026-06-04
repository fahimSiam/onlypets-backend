/**
 * Demo seed — run once to populate local dev DB.
 * Usage:  npx ts-node -r tsconfig-paths/register src/database/seed.ts
 */
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(__dirname, '../../.env') });

// ── inline entity imports (avoid the full NestJS boot cycle) ──────────────────
import { User, SubscriptionStatus } from '../modules/users/entities/user.entity';
import { Pet, PetSpecies } from '../modules/pets/entities/pet.entity';
import { Post, PostType, AuthorType } from '../modules/posts/entities/post.entity';
import { PostLike } from '../modules/posts/entities/post-like.entity';
import { Short } from '../modules/shorts/entities/short.entity';
import { Story } from '../modules/stories/entities/story.entity';
import { Comment } from '../modules/comments/entities/comment.entity';
import { Notification } from '../modules/notifications/entities/notification.entity';
import { Badge } from '../modules/badges/entities/badge.entity';
import { UserBadge } from '../modules/badges/entities/user-badge.entity';
import { PointsLog } from '../modules/points/entities/points-log.entity';
import { Conversation } from '../modules/messages/entities/conversation.entity';
import { Message } from '../modules/messages/entities/message.entity';
import { Streak } from '../modules/messages/entities/streak.entity';
import { SwipeProfile } from '../modules/discovery/entities/swipe-profile.entity';

const ds = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  synchronize: true,
  logging: false,
  entities: [
    User, Pet, Post, PostLike, Short, Story, Comment,
    Notification, Badge, UserBadge, PointsLog,
    Conversation, Message, Streak, SwipeProfile,
  ],
});

// ── image helpers ─────────────────────────────────────────────────────────────
const img = (seed: string, w = 800, h = 800) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;

const avatar = (seed: string) => img(seed, 200, 200);

// ── demo data ─────────────────────────────────────────────────────────────────
const USERS = [
  {
    email: 'sarah@demo.com',
    username: 'sarah_petlover',
    displayName: 'Sarah 🐕',
    bio: 'Dog mom x2. Golden retriever obsessed. 🐾',
    avatarSeed: 'sarah',
    totalPoints: 1240,
  },
  {
    email: 'mike@demo.com',
    username: 'mikethacatdad',
    displayName: 'Mike 🐱',
    bio: 'Three cats, zero regrets. Cat content daily.',
    avatarSeed: 'mike',
    totalPoints: 870,
  },
  {
    email: 'priya@demo.com',
    username: 'priya_birds',
    displayName: 'Priya 🦜',
    bio: 'Parrot whisperer. Kiwi says hi.',
    avatarSeed: 'priya',
    totalPoints: 560,
  },
  {
    email: 'james@demo.com',
    username: 'james_aquatics',
    displayName: 'James 🐟',
    bio: '200-gallon reef tank. Fish are friends.',
    avatarSeed: 'james',
    totalPoints: 320,
  },
  {
    email: 'emma@demo.com',
    username: 'emma_bunnies',
    displayName: 'Emma 🐰',
    bio: 'Rabbit rescue. Soft lives matter.',
    avatarSeed: 'emma',
    totalPoints: 990,
  },
  {
    email: 'demo@onlypets.app',
    username: 'you',
    displayName: 'You (demo)',
    bio: 'This is your account. Try posting something!',
    avatarSeed: 'demo',
    totalPoints: 50,
  },
];

const PETS = [
  { ownerIndex: 0, name: 'Buddy', species: PetSpecies.DOG, breed: 'Golden Retriever', age: 3, bio: 'Loves fetch and belly rubs 🎾', avatarSeed: 'buddy-dog' },
  { ownerIndex: 1, name: 'Luna', species: PetSpecies.CAT, breed: 'British Shorthair', age: 2, bio: 'Queen of naps 😴', avatarSeed: 'luna-cat' },
  { ownerIndex: 1, name: 'Mochi', species: PetSpecies.CAT, breed: 'Maine Coon', age: 4, bio: 'Fluffiest cat in the world', avatarSeed: 'mochi-cat' },
  { ownerIndex: 2, name: 'Kiwi', species: PetSpecies.BIRD, breed: 'Green Parrot', age: 5, bio: 'Knows 50 words and counting 🗣️', avatarSeed: 'kiwi-bird' },
  { ownerIndex: 3, name: 'Nemo', species: PetSpecies.FISH, breed: 'Clownfish', age: 1, bio: 'Reef tank royalty 🪸', avatarSeed: 'nemo-fish' },
  { ownerIndex: 4, name: 'Cotton', species: PetSpecies.RABBIT, breed: 'Holland Lop', age: 2, bio: 'Tiny floofs, big personality 🐇', avatarSeed: 'cotton-rabbit' },
];

interface PostData {
  authorIndex: number;
  petIndex?: number;
  authorType: AuthorType;
  caption: string;
  hashtags: string[];
  imageSeed: string;
  type?: PostType;
  likeCount: number;
  commentCount: number;
  viewCount: number;
}

const POSTS: PostData[] = [
  { authorIndex: 0, petIndex: 0, authorType: AuthorType.PET, caption: 'Morning walk done ✅ Now where\'s my treat?', hashtags: ['goldenretriever', 'doglife', 'morningwalk'], imageSeed: 'dog-walk-1', likeCount: 342, commentCount: 18, viewCount: 1820 },
  { authorIndex: 0, petIndex: 0, authorType: AuthorType.PET, caption: 'Beach day with my hooman 🌊🐾', hashtags: ['beachdog', 'summervibes', 'doggo'], imageSeed: 'dog-beach-2', likeCount: 512, commentCount: 34, viewCount: 2400 },
  { authorIndex: 0, authorType: AuthorType.USER, caption: 'Buddy absolutely loves his new toy 🎾 Three hours of fetch and still going!', hashtags: ['dogmom', 'petlife', 'goldenretriever'], imageSeed: 'dog-toy-3', likeCount: 89, commentCount: 7, viewCount: 450 },
  { authorIndex: 1, petIndex: 1, authorType: AuthorType.PET, caption: 'Nap #7 of the day. Don\'t disturb 😼', hashtags: ['catlife', 'naps', 'catsofinstagram'], imageSeed: 'cat-nap-4', likeCount: 728, commentCount: 52, viewCount: 3100 },
  { authorIndex: 1, petIndex: 1, authorType: AuthorType.PET, caption: 'Found the sunspot 🌞 This is mine now', hashtags: ['britishcat', 'sunshine', 'catlovers'], imageSeed: 'cat-sun-5', likeCount: 634, commentCount: 41, viewCount: 2890 },
  { authorIndex: 1, petIndex: 2, authorType: AuthorType.PET, caption: 'Mochi being absolutely majestic 👑', hashtags: ['mainecoon', 'fluffycat', 'catsoftwitter'], imageSeed: 'cat-fluffy-6', likeCount: 445, commentCount: 29, viewCount: 1980 },
  { authorIndex: 1, authorType: AuthorType.USER, caption: 'Three cats, one sunny window. Perfect afternoon ☀️', hashtags: ['catdad', 'multipets', 'afternoon'], imageSeed: 'cats-window-7', likeCount: 201, commentCount: 15, viewCount: 890 },
  { authorIndex: 2, petIndex: 3, authorType: AuthorType.PET, caption: 'Just learned to say "I love you" 🥹❤️', hashtags: ['parrot', 'talkinpets', 'birdsofinstagram'], imageSeed: 'parrot-8', likeCount: 892, commentCount: 78, viewCount: 4200 },
  { authorIndex: 2, petIndex: 3, authorType: AuthorType.PET, caption: 'Morning singing session 🎵 The whole neighborhood heard it', hashtags: ['kiwi', 'parrot', 'birblove'], imageSeed: 'bird-sing-9', likeCount: 567, commentCount: 43, viewCount: 2600 },
  { authorIndex: 3, petIndex: 4, authorType: AuthorType.PET, caption: 'Reef update 🪸 New coral just settled in beautifully', hashtags: ['reeftank', 'clownfish', 'aquarium'], imageSeed: 'fish-tank-10', likeCount: 234, commentCount: 28, viewCount: 1100 },
  { authorIndex: 3, authorType: AuthorType.USER, caption: 'Six months of dedication. My tank is finally thriving 🌊', hashtags: ['fishkeeper', 'aquatics', 'reeftank'], imageSeed: 'aquarium-11', likeCount: 178, commentCount: 22, viewCount: 980 },
  { authorIndex: 4, petIndex: 5, authorType: AuthorType.PET, caption: 'Binkying at 6am because why not 🐇💨', hashtags: ['rabbits', 'hollowlop', 'bunnylove'], imageSeed: 'rabbit-12', likeCount: 423, commentCount: 31, viewCount: 1750 },
  { authorIndex: 4, petIndex: 5, authorType: AuthorType.PET, caption: 'Cotton discovered spinach today. Life changed forever 🌿', hashtags: ['bunny', 'rabbitsofinstagram', 'cottonbunny'], imageSeed: 'rabbit-eat-13', likeCount: 389, commentCount: 27, viewCount: 1600 },
  { authorIndex: 4, authorType: AuthorType.USER, caption: 'Rescued three bunnies this month. Meet the new floofy family! 🐰🐰🐰', hashtags: ['bunnyrescue', 'adoptdontshop', 'petlover'], imageSeed: 'rabbits-14', likeCount: 756, commentCount: 64, viewCount: 3400 },
  { authorIndex: 0, petIndex: 0, authorType: AuthorType.PET, caption: 'POV: you told me it\'s not walk time yet 😒', hashtags: ['doggo', 'dogmeme', 'goldenretriever'], imageSeed: 'dog-pov-15', likeCount: 1024, commentCount: 87, viewCount: 5200 },
];

interface ShortData {
  authorIndex: number;
  caption: string;
  hashtags: string[];
  thumbSeed: string;
  duration: number;
  likeCount: number;
  viewCount: number;
}

const SHORTS: ShortData[] = [
  { authorIndex: 0, caption: 'Buddy doing zoomies at the park 🐕💨', hashtags: ['zoomies', 'doggo', 'funnydog'], thumbSeed: 'short-dog-1', duration: 15, likeCount: 2341, viewCount: 18400 },
  { authorIndex: 1, caption: 'Luna vs laser pointer - she will never win 😂', hashtags: ['cats', 'laserpointer', 'funnycat'], thumbSeed: 'short-cat-2', duration: 12, likeCount: 4521, viewCount: 32000 },
  { authorIndex: 2, caption: 'Kiwi learns to whistle 🎵 took 3 months!', hashtags: ['parrot', 'birbtok', 'talkingbird'], thumbSeed: 'short-bird-3', duration: 20, likeCount: 8920, viewCount: 67000 },
  { authorIndex: 4, caption: 'Cotton\'s binky compilation 🐇 Pure happiness', hashtags: ['bunnybinky', 'rabbit', 'cuteanimals'], thumbSeed: 'short-rabbit-4', duration: 18, likeCount: 3102, viewCount: 24500 },
  { authorIndex: 3, caption: 'Nemo gets a new anemone home 🪸 Watch him claim it!', hashtags: ['reeftank', 'clownfish', 'aquarium'], thumbSeed: 'short-fish-5', duration: 25, likeCount: 1876, viewCount: 14200 },
];

async function seed() {
  await ds.initialize();
  console.log('✅ Connected to database');

  const userRepo = ds.getRepository(User);
  const petRepo = ds.getRepository(Pet);
  const postRepo = ds.getRepository(Post);
  const postLikeRepo = ds.getRepository(PostLike);
  const shortRepo = ds.getRepository(Short);
  const storyRepo = ds.getRepository(Story);

  // ── clear existing seed data ───────────────────────────────────────────────
  const existingDemo = await userRepo.findOne({ where: { email: 'sarah@demo.com' } });
  if (existingDemo) {
    console.log('⚠️  Demo data already exists. Clearing and re-seeding...');
    const demoEmails = USERS.map(u => u.email);
    const existingUsers = await userRepo.find({ where: demoEmails.map(e => ({ email: e })) });
    for (const u of existingUsers) {
      // delete cascade handles related records
      await userRepo.remove(u);
    }
  }

  // ── create users ──────────────────────────────────────────────────────────
  const hash = await bcrypt.hash('demo1234', 10);
  const users: User[] = [];

  for (const u of USERS) {
    const user = userRepo.create({
      email: u.email,
      username: u.username,
      displayName: u.displayName,
      bio: u.bio,
      passwordHash: hash,
      avatarUrl: avatar(u.avatarSeed),
      isActive: true,
      isVerified: true,
      subscriptionStatus: SubscriptionStatus.TRIAL,
      trialStartedAt: new Date(),
      totalPoints: u.totalPoints,
    });
    users.push(await userRepo.save(user));
  }
  console.log(`✅ Created ${users.length} users`);

  // ── follow graph: everyone follows everyone except themselves ─────────────
  for (let i = 0; i < users.length - 1; i++) {
    const follower = await userRepo.findOne({ where: { id: users[i].id }, relations: ['following'] });
    if (!follower) continue;
    follower.following = users.filter((_, j) => j !== i && j < 5);
    await userRepo.save(follower);
  }
  console.log('✅ Created follow relationships');

  // ── create pets ───────────────────────────────────────────────────────────
  const pets: Pet[] = [];
  for (const p of PETS) {
    const pet = petRepo.create({
      ownerId: users[p.ownerIndex].id,
      name: p.name,
      species: p.species,
      breed: p.breed,
      age: p.age,
      bio: p.bio,
      avatarUrl: avatar(p.avatarSeed),
      totalPoints: Math.floor(Math.random() * 3000),
      followerCount: Math.floor(Math.random() * 500),
    });
    pets.push(await petRepo.save(pet));
  }
  console.log(`✅ Created ${pets.length} pets`);

  // ── create posts ──────────────────────────────────────────────────────────
  const posts: Post[] = [];
  const now = new Date();

  for (let i = 0; i < POSTS.length; i++) {
    const p = POSTS[i];
    const createdAt = new Date(now.getTime() - (POSTS.length - i) * 3 * 3600 * 1000);

    const post = postRepo.create({
      userId: users[p.authorIndex].id,
      petId: p.petIndex !== undefined ? pets[p.petIndex].id : undefined,
      authorType: p.authorType,
      type: PostType.IMAGE,
      mediaUrls: [img(p.imageSeed)],
      thumbnailUrl: img(p.imageSeed, 400, 400),
      caption: p.caption,
      hashtags: p.hashtags,
      likeCount: p.likeCount,
      commentCount: p.commentCount,
      viewCount: p.viewCount,
      createdAt,
    } as any);

    posts.push(await postRepo.save(post) as unknown as Post);
  }
  console.log(`✅ Created ${posts.length} posts`);

  // ── create shorts ─────────────────────────────────────────────────────────
  const shortCreatedAts = SHORTS.map((_, i) =>
    new Date(now.getTime() - (i + 1) * 6 * 3600 * 1000)
  );
  for (let i = 0; i < SHORTS.length; i++) {
    const s = SHORTS[i];
    await shortRepo.save(shortRepo.create({
      userId: users[s.authorIndex].id,
      cloudflareVideoId: `demo-video-${i + 1}`,
      thumbnailUrl: img(s.thumbSeed, 400, 700),
      caption: s.caption,
      hashtags: s.hashtags,
      duration: s.duration,
      likeCount: s.likeCount,
      viewCount: s.viewCount,
      createdAt: shortCreatedAts[i],
    } as any));
  }
  console.log(`✅ Created ${SHORTS.length} shorts`);

  // ── create stories (expire in 24h) ────────────────────────────────────────
  const STORY_DATA = [
    { authorIndex: 0, imageSeed: 'story-dog-1', type: 'image' },
    { authorIndex: 1, imageSeed: 'story-cat-2', type: 'image' },
    { authorIndex: 2, imageSeed: 'story-bird-3', type: 'image' },
    { authorIndex: 4, imageSeed: 'story-rabbit-4', type: 'image' },
    { authorIndex: 3, imageSeed: 'story-fish-5', type: 'image' },
  ];

  for (let i = 0; i < STORY_DATA.length; i++) {
    const s = STORY_DATA[i];
    const expiresAt = new Date(now.getTime() + 24 * 3600 * 1000);
    const createdAt = new Date(now.getTime() - i * 30 * 60 * 1000);
    await storyRepo.save(storyRepo.create({
      userId: users[s.authorIndex].id,
      mediaUrl: img(s.imageSeed, 800, 1400),
      type: s.type,
      viewCount: Math.floor(Math.random() * 200),
      expiresAt,
      createdAt,
    } as any));
  }
  console.log(`✅ Created ${STORY_DATA.length} stories`);

  // ── summary ───────────────────────────────────────────────────────────────
  console.log('\n🎉 Seed complete!\n');
  console.log('Demo accounts (password for all: demo1234)');
  console.log('─────────────────────────────────────────');
  for (const u of USERS) {
    console.log(`  ${u.email.padEnd(28)} @${u.username}`);
  }
  console.log('\nLog in as any of these accounts in the app.');

  await ds.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
