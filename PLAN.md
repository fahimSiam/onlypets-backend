# OnlyPets — Backend Plan (NestJS)

## Stack Overview

| Layer | Technology |
|---|---|
| Runtime | Node.js 22 + TypeScript |
| Framework | NestJS (Modular Monolith → Microservices) |
| Database | PostgreSQL 16 (AWS RDS) |
| Cache / Pub-Sub | Redis 7 (AWS ElastiCache) |
| ORM | TypeORM |
| File Storage | Cloudflare R2 (images) |
| Video | Cloudflare Stream (shorts, video posts) |
| Real-time | Socket.io via NestJS WebSocket Gateway |
| Background Jobs | BullMQ + Redis |
| Payments | Stripe (subscriptions + Visa/card) |
| Auth | JWT (access + refresh tokens) + Google OAuth + Apple Sign-In |
| Email | Resend (transactional email) |
| Deployment | AWS ECS (Fargate) + RDS + ElastiCache |
| CI/CD | GitHub Actions → ECR → ECS |
| Containerization | Docker |

---

## Architecture Principle

**Start as a modular monolith.** Each feature lives in its own NestJS module with clean boundaries. When traffic demands it, individual modules can be extracted into separate microservices via NestJS `ClientProxy` / RabbitMQ or SQS — without changing the module contract.

```
Phase 1–3  → Modular Monolith (single ECS service, 1 RDS instance)
Phase 4–5  → Extract Media, Notifications as separate services if needed
Phase 6+   → Full microservices if user base justifies it
```

---

## Directory Structure

```
onlypets-backend/
├── src/
│   ├── main.ts                    # Bootstrap, Swagger, CORS, global pipes
│   ├── app.module.ts              # Root module wiring
│   ├── config/                    # Typed config per service
│   │   ├── database.config.ts
│   │   ├── redis.config.ts
│   │   ├── cloudflare.config.ts
│   │   ├── stripe.config.ts
│   │   └── jwt.config.ts
│   ├── common/                    # Shared utilities (no business logic)
│   │   ├── decorators/
│   │   ├── filters/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   └── pipes/
│   ├── database/
│   │   └── migrations/
│   └── modules/
│       ├── auth/                  # JWT, OAuth, refresh tokens
│       ├── users/                 # Profiles, settings, geo-location
│       ├── pets/                  # Pet pages linked to users
│       ├── posts/                 # Image + video posts, likes, comments
│       ├── stories/               # 24h disappearing stories
│       ├── shorts/                # Short-form videos (Reels-like)
│       ├── feed/                  # Feed algorithm & aggregation
│       ├── messages/              # DMs + streak tracking
│       ├── discovery/             # Explore + nearby swipe (Tinder-like)
│       ├── badges/                # Badge definitions + assignment logic
│       ├── points/                # Points ledger + events
│       ├── payments/              # Stripe subscriptions + webhook
│       ├── media/                 # Upload orchestration (R2 + Stream)
│       └── notifications/         # Push + in-app notifications
├── test/
├── docker-compose.yml             # Local dev: Postgres + Redis
├── Dockerfile
├── .env.example
└── PLAN.md
```

---

## Data Model Overview

### Core Entities

```
User
  id, email, username, passwordHash, avatarUrl
  bio, location (Point), isVerified
  subscriptionStatus (free | trial | paid | influencer)
  trialStartedAt, subscriptionExpiresAt
  totalPoints, currentStreak
  createdAt, updatedAt

Pet (page linked to User)
  id, ownerId → User
  name, species (dog|cat|bird|fish|rabbit|other)
  breed, age, bio, avatarUrl
  totalPoints, followerCount
  createdAt

Post
  id, authorId → User | Pet (polymorphic)
  type (image | video | carousel)
  mediaUrls[], cloudflareVideoId?
  caption, hashtags[]
  likeCount, commentCount, viewCount
  pointsAwarded, isDeleted
  createdAt

Story
  id, authorId → User | Pet
  mediaUrl, cloudflareVideoId?
  type (image | video)
  viewCount
  expiresAt (createdAt + 24h)
  createdAt

Short
  id, authorId → User | Pet
  cloudflareVideoId
  thumbnailUrl, caption, hashtags[]
  duration, likeCount, commentCount, viewCount
  pointsAwarded
  createdAt

Message
  id, conversationId → Conversation
  senderId → User
  content, mediaUrl?
  type (text | image | video | gif)
  readAt, createdAt

Conversation
  id, participants[] → User[]
  lastMessageAt

Streak
  id, userId → User, friendId → User
  currentStreak, longestStreak
  lastMessageAt, isActive
  updatedAt

SwipeProfile (discovery / nearby)
  id, swiperId → User, targetId → User
  action (like | pass | superlike)
  createdAt

FriendRequest
  id, senderId → User, receiverId → User
  status (pending | accepted | declined)
  createdAt

Badge
  id, slug, name, description, iconUrl
  tier (newcomer | rookie | regular | pro | influencer)
  criteria (JSON) — thresholds evaluated by BadgeService

UserBadge
  id, userId → User, badgeId → Badge
  earnedAt

PointsLog
  id, userId → User, petId? → Pet
  event (post_created|post_liked|post_viewed|short_created|story_viewed|daily_login)
  points, referenceId, createdAt

Subscription
  id, userId → User
  stripeCustomerId, stripeSubscriptionId
  status (trialing | active | canceled | past_due)
  currentPeriodEnd
```

---

## API Modules

### `auth`
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET  /auth/google` + callback
- `POST /auth/apple`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`

### `users`
- `GET    /users/me`
- `PATCH  /users/me`
- `GET    /users/:id`
- `GET    /users/:id/posts`
- `GET    /users/:id/followers`
- `POST   /users/:id/follow`
- `DELETE /users/:id/follow`
- `PATCH  /users/me/location`

### `pets`
- `POST   /pets`
- `GET    /pets/:id`
- `PATCH  /pets/:id`
- `DELETE /pets/:id`
- `GET    /users/me/pets`

### `posts`
- `POST   /posts`
- `GET    /posts/:id`
- `DELETE /posts/:id`
- `POST   /posts/:id/like`
- `DELETE /posts/:id/like`
- `GET    /posts/:id/comments`
- `POST   /posts/:id/comments`

### `stories`
- `POST   /stories`
- `GET    /stories/feed`
- `POST   /stories/:id/view`

### `shorts`
- `POST   /shorts`
- `GET    /shorts/feed`
- `POST   /shorts/:id/like`

### `feed`
- `GET    /feed`           # Home feed (follows + algorithm)
- `GET    /feed/trending`

### `discovery`
- `GET    /discovery/explore`
- `GET    /discovery/nearby`        # Tinder-like cards
- `POST   /discovery/swipe`         # { targetId, action: like|pass }
- `GET    /discovery/matches`       # Mutual likes → friend requests

### `messages`
- `GET    /conversations`
- `GET    /conversations/:id/messages`
- `POST   /conversations/:id/messages`
- WebSocket: `messages` namespace

### `badges`
- `GET    /badges`
- `GET    /users/me/badges`

### `points`
- `GET    /users/me/points`
- `GET    /users/me/points/history`

### `payments`
- `POST   /payments/subscribe`
- `POST   /payments/cancel`
- `GET    /payments/status`
- `POST   /payments/webhook`   # Stripe webhook (public)

### `media`
- `POST   /media/upload/image`         # Returns R2 URL
- `POST   /media/upload/video/init`    # Returns Cloudflare Stream upload URL
- `POST   /media/upload/video/confirm` # After upload completes

### `notifications`
- `GET    /notifications`
- `PATCH  /notifications/:id/read`

---

## Badge System

| Badge | Trigger |
|---|---|
| **Newcomer** | Account created |
| **Rookie** | 5 posts or 7-day streak |
| **Regular** | 50 posts or 30-day streak |
| **DogStar** | 20+ dog posts, 1000+ combined views |
| **CatWhisperer** | 20+ cat posts, 1000+ combined views |
| **FishFluencer** | 10+ fish posts, 500+ views |
| **Birdwatcher** | 10+ bird posts |
| **Pro** | 200 posts or 500 friends |
| **Influencer** | Pet page reaches 10k points → subscription becomes FREE |

Points are credited via `PointsService.credit(event)` on every relevant action. BadgeService runs via a BullMQ job every hour to evaluate thresholds.

---

## Points System

| Event | Points |
|---|---|
| Post created (image) | +10 |
| Post created (video) | +20 |
| Short created | +30 |
| Story created | +5 |
| Post liked (received) | +2 |
| Post viewed (10s+) | +1 (max 3/day per post) |
| Daily login | +5 |
| Streak maintained | +bonus (streak × 2) |
| Friend made via swipe | +15 |

---

## Subscription Model

```
Trial:   First 6 months from account creation — all features free
Active:  $1/month via Stripe recurring subscription
Free:    If any linked pet page earns "Influencer" badge → subscription waived
```

Middleware checks `user.subscriptionStatus` on protected endpoints after trial expiry. Payment integration uses Stripe Checkout + webhook to update subscription status.

---

## Background Jobs (BullMQ)

| Queue | Job | Schedule |
|---|---|---|
| `stories` | `expire-stories` | Every 5 min |
| `badges` | `evaluate-badges` | Every 1 hr |
| `points` | `daily-bonus` | Daily 00:00 UTC |
| `notifications` | `send-push` | On-demand |
| `feed` | `rebuild-feed-cache` | On post creation |

---

## Real-time (Socket.io)

```
Namespace: /messages
  - authenticate via JWT in handshake
  - join room: conversation:{id}
  - emit: new_message, typing, read_receipt, streak_update

Namespace: /notifications
  - emit: new_notification, badge_earned, friend_request
```

---

## Deployment — AWS Cost Tiers

### Tier 0: Development / Launch (< 100 users) — ~$30–50/month
- ECS Fargate: 0.25 vCPU / 512 MB (1 task)
- RDS PostgreSQL: `db.t3.micro` (Free tier eligible for 12 months)
- ElastiCache: `cache.t3.micro`
- Cloudflare R2: Free tier (10 GB storage, 1M ops/month)
- Cloudflare Stream: $5/month (1000 stored min)

### Tier 1: Early Growth (100–1,000 users) — ~$80–150/month
- ECS Fargate: 0.5 vCPU / 1 GB (2 tasks + ALB)
- RDS: `db.t3.small` + automated backups
- ElastiCache: `cache.t3.small`
- Cloudflare R2/Stream: Scale with usage (~$0.015/GB egress free)

### Tier 2: Growth (1,000–10,000 users) — ~$200–400/month
- ECS Fargate: 1 vCPU / 2 GB (3 tasks)
- RDS: `db.t3.medium` with Read Replica
- ElastiCache: Cluster mode
- Consider extracting Media service as separate ECS service

### Tier 3: Scale (10,000+ users) — custom
- Multi-AZ RDS
- Auto-scaling ECS
- CloudFront CDN for R2 assets
- Consider Aurora Serverless

---

## Phase Plan

---

### Phase 1 — Foundation ✅ COMPLETE

**Goal:** Working auth, user profiles, pet pages, image upload, basic feed.

**Tasks:**
- [x] NestJS project init + TypeORM + PostgreSQL migrations
- [x] Docker Compose (local Postgres + Redis)
- [x] AuthModule: register, login, JWT, refresh token, logout
- [x] Google OAuth strategy (Apple Sign-In stub ready)
- [x] UsersModule: CRUD, follow/unfollow, profile update, location
- [x] PetsModule: Create/manage pet pages, link to user
- [x] MediaModule: R2 upload (signed URLs), Cloudflare Stream video init
- [x] PostsModule: Create/read image+video post, like, comment, view tracking
- [x] CommentsModule: Full CRUD with like on comments
- [x] FeedModule: Home feed (follows) + trending algorithm
- [x] Swagger documentation setup (`/docs`)
- [x] Global exception filter + response transform interceptor
- [x] `.env.example` + all config validated
- [x] DTOs with class-validator for all 13 modules
- [x] `database/data-source.ts` for TypeORM CLI migrations
- [x] SubscriptionGuard for paywall enforcement

**AWS Setup:** _(still pending — do when ready to deploy)_
- [ ] Create VPC, subnets, security groups
- [ ] Provision RDS `t3.micro` PostgreSQL
- [ ] Provision ElastiCache `t3.micro` Redis
- [ ] Create ECR repository
- [ ] Create ECS Fargate cluster + task definition
- [ ] Setup ALB + HTTPS via ACM certificate

---

### Phase 2 — Core Social ✅ COMPLETE

**Goal:** Stories, video posts, DMs, streaks, real-time.

**Tasks:**
- [x] StoriesModule: Create story, 24h expiry job, view tracking
- [x] Cloudflare Stream integration (video upload flow)
- [x] Video posts in PostsModule
- [x] MessagesModule: Conversations, DM send/receive
- [x] Socket.io WebSocket Gateway (`/messages` namespace) — real-time DMs, typing
- [x] Streak tracking on DM conversations (currentStreak, longestStreak)
- [x] ShortsModule: Short video feed (vertical scroll)
- [x] Push notifications via Expo (NotificationsService.sendExpoPush)
- [x] NotificationsModule: In-app notification log + mark read
- [x] Feed algorithm (weighted by recency + engagement score)

---

### Phase 3 — Discovery & Swipe ✅ COMPLETE

**Goal:** Tinder-like nearby friend discovery, explore section.

**Tasks:**
- [x] User location update endpoint (`PATCH /users/me/location`)
- [x] DiscoveryModule: Nearby users query (Haversine radius; upgrade to PostGIS in prod)
- [x] Swipe system: like / pass / superlike
- [x] Match detection: mutual likes → `{ matched: true }` response
- [ ] FriendRequest formal entity (matches work as implicit friends currently)
- [x] Discovery explore: trending posts via FeedModule
- [x] Search: `GET /discovery/search?q=&type=users` — ILIKE on username + pet name
- [x] Points awarded for friend-making via swipe (PointsEvent.FRIEND_MADE)

---

### Phase 4 — Gamification & Monetization ✅ COMPLETE

**Goal:** Full badge system, points, Stripe subscription.

**Tasks:**
- [x] PointsModule: Credit events ledger, total query, history
- [x] BadgesModule: All 9 badge definitions seeded, award logic, BullMQ evaluation queue
- [x] Influencer badge → pet.hasInfluencerBadge → subscription waiver (SubscriptionStatus.INFLUENCER)
- [x] PaymentsModule: Stripe customer creation, subscription with Stripe Payment Sheet
- [x] Stripe webhook: `invoice.payment_succeeded` + `customer.subscription.deleted` handled
- [x] SubscriptionGuard: blocks expired trials with `ForbiddenException`
- [x] Trial tracking: 6-month countdown from `trialStartedAt`
- [ ] Admin endpoints: badge management, user moderation (Phase 5)

---

### Phase 5 — Tests ✅ COMPLETE

**43 unit tests passing across 6 test suites:**

| Suite | Tests | Status |
|---|---|---|
| `auth.service.spec.ts` | register, login, Google OAuth, refresh | ✅ 7 passed |
| `users.service.spec.ts` | create, findById, isTrialExpired, validatePassword | ✅ 8 passed |
| `posts.service.spec.ts` | create, find, delete, like, unlike, view | ✅ 9 passed |
| `feed.service.spec.ts` | home feed, trending, fallback | ✅ 3 passed |
| `badges.service.spec.ts` | award, hasBadge, getAllBadges | ✅ 6 passed |
| `points.service.spec.ts` | credit, getTotal, getHistory | ✅ 10 passed |

Run tests: `npm test`

---

### Phase 6 — Deploy to Production

See `../../DEPLOYMENT.md` for the complete step-by-step guide. Summary:

**Pre-deployment checklist:**
- [ ] Set up Google OAuth credentials (Google Cloud Console)
- [ ] Set up Cloudflare R2 bucket + API token
- [ ] Set up Cloudflare Stream
- [ ] Set up Stripe products + webhook
- [ ] AWS: VPC, RDS PostgreSQL, ElastiCache Redis, ECR, ECS Fargate, ALB
- [ ] HTTPS certificate via ACM
- [ ] Domain DNS → ALB
- [ ] All `.env` production values filled
- [ ] GitHub Actions CI/CD pipeline
- [ ] Replace 1x1 placeholder app icons with real assets
- [ ] EAS production build + App Store / Play Store submission

**Estimated time to first deploy: 1 day (AWS setup) + 1-2 weeks (App Store review)**

---

### Phase 7 — Scale & Polish (Future)

**Tasks:**
- [ ] Feed caching with Redis (precomputed user feeds)
- [ ] CDN for R2 assets (Cloudflare proxying)
- [ ] Database indexing audit + query optimization
- [ ] DataDog / CloudWatch structured logging
- [ ] Read replica for feed/explore queries
- [ ] Load testing (k6)
- [ ] Admin dashboard
- [ ] GDPR: data export + account deletion endpoints
- [ ] Rate limiting per IP (Throttler already wired)

---

## Environment Variables

```bash
# App
NODE_ENV=development
PORT=3000
APP_URL=https://api.onlypets.app

# Database
DATABASE_URL=postgresql://user:pass@host:5432/onlypets

# Redis
REDIS_URL=redis://host:6379

# JWT
JWT_SECRET=
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=
JWT_REFRESH_EXPIRES_IN=7d

# Google OAuth
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=

# Apple Sign-In
APPLE_CLIENT_ID=
APPLE_TEAM_ID=
APPLE_KEY_ID=
APPLE_PRIVATE_KEY=

# Cloudflare R2
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_R2_ACCESS_KEY=
CLOUDFLARE_R2_SECRET_KEY=
CLOUDFLARE_R2_BUCKET=onlypets-media
CLOUDFLARE_R2_PUBLIC_URL=https://media.onlypets.app

# Cloudflare Stream
CLOUDFLARE_STREAM_TOKEN=
CLOUDFLARE_STREAM_SIGNING_KEY=

# Stripe
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_ID_MONTHLY=

# Resend (email)
RESEND_API_KEY=

# Expo Push
EXPO_PUSH_TOKEN=
```

---

## Coding Standards

- All modules follow `module → controller → service → entity → dto` pattern
- DTOs validated with `class-validator` + `class-transformer`
- All endpoints return `{ data, meta?, error? }` via `TransformInterceptor`
- Errors throw NestJS `HttpException` subclasses — never `throw new Error()`
- No business logic in controllers — controllers only validate + delegate
- Database queries in services only — no raw queries in controllers
- All entities extend a `BaseEntity` with `id (uuid)`, `createdAt`, `updatedAt`
- Migrations are code-generated and committed — no `synchronize: true` in prod
- BullMQ jobs are idempotent — safe to retry on failure
