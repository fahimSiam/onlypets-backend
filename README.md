# OnlyPets — Backend

NestJS REST API for the OnlyPets pet social media platform.

# Raw user prompts
- i want you to create a step by step .md file here. for creating a frontend in onlypets-frontend and backned in onlypets-backend folder. I prefer the
  backend to be in nest.js. the frontend can be a cross platform technology with focus on android and ios app. the application would be a social media app
  with image+video post, shorts section, discovery section, profile section  similar to instagram ui. it would be basically an instagram clone with an extra
  section where people can choose to be friends with looking at profile cards of other people near them by swipping similar to tinder app. I want to start
  slow to deployment as I do have a small budget as a solo developer. the application would be where people post about their pets only. there would be daily
  disappearing stories. people would have streaks with their friends similar to snapchat in their dms. people would also get points based on how much they
  post. the app would be 6 months free for everyone but after that people have to pay 1$ per month to use the app. users can have pages for their pets
  linked with their personal account. If their pages get a certain amount of points(by getting views+likes the app would become free for them when they get
  the influencer badge. there would be badges for users based on how much the use and post in the app. like newcommer, rookie, fishfluencer, dogStar, based
  on what they post and what they watch. these are all the ideas of the application. Now please create a proper plan for creating the frontned, backend and
  give a plan for deployment. where i would pay small as I start and gradually increase cost when I get users. So I would also need visa card payment
  integration. Please organize all these ideas and steps to implement them in a proper coding pattern  into 2 separate .md files one in frotned folder and
  one in backend folder. ask me followup questions if you need any clarifications. make a step by step plan of phase 1,2,3 etc. make everything well
  organzied, moduler, use microservices if needed. create the base of the frotnend and backend applications 


---

## What this service does

- Handles all business logic for OnlyPets: auth, posts, stories, shorts, DMs, streaks, swipe-based friend discovery, badges, points, and Stripe subscriptions
- Serves a real-time WebSocket gateway (`/messages` namespace) for live DMs
- Orchestrates media uploads via signed URLs to Cloudflare R2 (images) and Cloudflare Stream (video)
- Runs background jobs (BullMQ) for story expiry, badge evaluation, and daily bonus points

---

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | 22+ | [nodejs.org](https://nodejs.org) |
| npm | 9+ | bundled with Node |
| Docker + Docker Compose | any recent | [docker.com](https://docker.com) |
| NestJS CLI (optional) | 10+ | `npm i -g @nestjs/cli` |

You do **not** need a local PostgreSQL or Redis installation — Docker handles both.

---

## Quick start (local development)

### 1. Clone and install dependencies

```bash
cd onlypets-backend
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

Open `.env` and fill in the required values. For local development the database and Redis lines are pre-filled and work with the Docker setup. The minimum you need to change to get the app running:

```env
JWT_SECRET=any-long-random-string
JWT_REFRESH_SECRET=another-long-random-string
```

Everything else (Cloudflare, Stripe, Google OAuth) can be left blank to start — those features will throw errors only when specifically called.

### 3. Start the database and Redis

```bash
docker compose up -d
```

This starts:
- **PostgreSQL 16** with PostGIS on `localhost:5432`
- **Redis 7** on `localhost:6379`

Check they are healthy:

```bash
docker compose ps
```

Both should show `healthy` in the status column after ~15 seconds.

### 4. Run database migrations

```bash
npm run build
npm run migration:run
```

> If no migrations exist yet (fresh project), TypeORM will create the schema on first start when `synchronize: true` is set in dev mode.

### 5. Start the dev server

```bash
npm run start:dev
```

The API starts at **http://localhost:3000**

Interactive API docs (Swagger UI) are at **http://localhost:3000/docs**

---

## All available commands

```bash
# Development (watch mode — auto-restarts on file changes)
npm run start:dev

# Debug mode (attach a Node debugger on port 9229)
npm run start:debug

# Production build
npm run build

# Run production build
npm run start

# Linting
npm run lint

# Unit tests
npm test

# Unit tests in watch mode
npm run test:watch

# Test coverage report
npm run test:cov

# End-to-end tests (requires running DB)
npm run test:e2e

# Generate a new migration (replace 'MyMigrationName' with a descriptive name)
npm run migration:generate --name=MyMigrationName

# Run all pending migrations
npm run migration:run

# Revert the last migration
npm run migration:revert
```

---

## Docker commands

```bash
# Start all services in background
docker compose up -d

# Stop all services
docker compose down

# Stop and delete all data volumes (full reset)
docker compose down -v

# View logs
docker compose logs -f

# Connect to Postgres directly
docker exec -it onlypets-postgres psql -U postgres -d onlypets

# Connect to Redis directly
docker exec -it onlypets-redis redis-cli
```

---

## Project structure

```
src/
├── main.ts                    # Bootstrap: Swagger, CORS, global pipes, helmet
├── app.module.ts              # Root module — imports all feature modules
├── config/                    # Typed config loaders (database, redis, jwt, etc.)
├── common/
│   ├── decorators/
│   │   ├── current-user.decorator.ts   # @CurrentUser() param decorator
│   │   └── public.decorator.ts         # @Public() — skips JWT guard
│   ├── filters/
│   │   └── http-exception.filter.ts    # Global error response shaper
│   ├── guards/
│   │   └── jwt-auth.guard.ts           # Applied globally, skipped by @Public()
│   └── interceptors/
│       └── transform.interceptor.ts    # Wraps all responses in { data, error }
└── modules/
    ├── auth/         # JWT, refresh tokens, Google OAuth, Apple Sign-In
    ├── users/        # Profiles, follow/unfollow, location updates
    ├── pets/         # Pet pages linked to a user account
    ├── posts/        # Image/video posts, likes, view tracking
    ├── stories/      # 24-hour disappearing stories
    ├── shorts/       # Short-form vertical video feed
    ├── feed/         # Home feed + trending aggregation
    ├── messages/     # DMs, conversations, Socket.io gateway, streak tracking
    ├── discovery/    # Explore + nearby swipe (Tinder-like friend finder)
    ├── badges/       # Badge definitions, award logic, BullMQ evaluation job
    ├── points/       # Points ledger, credit events, totals
    ├── payments/     # Stripe subscription creation, cancellation, webhook
    ├── media/        # Cloudflare R2 signed URLs + Stream upload init
    └── notifications/ # In-app notifications + Expo push
```

Every module follows the same pattern: `module → controller → service → entity → dto`

---

## Environment variables reference

```env
# ── App ──────────────────────────────────────────────────────────────────────
NODE_ENV=development          # development | production | test
PORT=3000                     # HTTP port the server listens on
APP_URL=http://localhost:3000 # Used for CORS origin — set to your frontend URL in prod

# ── Database ─────────────────────────────────────────────────────────────────
DATABASE_URL=postgresql://postgres:password@localhost:5432/onlypets
#   Format: postgresql://<user>:<password>@<host>:<port>/<dbname>
#   In prod, this will be your AWS RDS endpoint

# ── Redis ─────────────────────────────────────────────────────────────────────
REDIS_URL=redis://localhost:6379
#   In prod, this will be your AWS ElastiCache endpoint

# ── JWT ──────────────────────────────────────────────────────────────────────
JWT_SECRET=                   # Min 32 random characters. NEVER commit this.
JWT_EXPIRES_IN=15m            # Access token lifetime (15m recommended)
JWT_REFRESH_SECRET=           # Different secret from JWT_SECRET
JWT_REFRESH_EXPIRES_IN=7d     # Refresh token lifetime

# ── Google OAuth (Phase 1 — optional to start) ───────────────────────────────
GOOGLE_CLIENT_ID=             # From Google Cloud Console → APIs & Services → Credentials
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback

# ── Apple Sign-In (Phase 1 — optional to start) ──────────────────────────────
APPLE_CLIENT_ID=              # Your app's bundle ID (e.g. app.onlypets)
APPLE_TEAM_ID=                # 10-character Team ID from Apple Developer
APPLE_KEY_ID=                 # Key ID from Apple Developer → Keys
APPLE_PRIVATE_KEY=            # Contents of the .p8 file (multiline, use \n)

# ── Cloudflare R2 (image storage) ────────────────────────────────────────────
CLOUDFLARE_ACCOUNT_ID=        # Found in Cloudflare dashboard → right sidebar
CLOUDFLARE_R2_ACCESS_KEY_ID=  # R2 → Manage API tokens → Create API token
CLOUDFLARE_R2_SECRET_ACCESS_KEY=
CLOUDFLARE_R2_BUCKET=onlypets-media
CLOUDFLARE_R2_PUBLIC_URL=https://media.onlypets.app  # Public bucket URL or custom domain

# ── Cloudflare Stream (video) ─────────────────────────────────────────────────
CLOUDFLARE_STREAM_API_TOKEN=  # Cloudflare dashboard → My Profile → API Tokens
CLOUDFLARE_STREAM_SIGNING_KEY_ID=
CLOUDFLARE_STREAM_SIGNING_KEY_PEM=

# ── Stripe ────────────────────────────────────────────────────────────────────
STRIPE_SECRET_KEY=sk_test_... # Stripe Dashboard → Developers → API keys
STRIPE_WEBHOOK_SECRET=whsec_... # Created when adding a webhook endpoint in Stripe
STRIPE_PRICE_ID_MONTHLY=price_... # ID of the $1/month recurring price in Stripe

# ── Email (Resend) ───────────────────────────────────────────────────────────
RESEND_API_KEY=re_...         # resend.com → API Keys
RESEND_FROM_EMAIL=noreply@onlypets.app

# ── Expo Push Notifications ───────────────────────────────────────────────────
EXPO_ACCESS_TOKEN=            # expo.dev → Account Settings → Access Tokens
```

---

## API overview

All responses follow this shape:
```json
{ "data": <payload>, "error": null }
{ "data": null, "error": { "statusCode": 400, "message": "...", "timestamp": "..." } }
```

All endpoints except `/auth/*` and `POST /payments/webhook` require a `Bearer <accessToken>` header.

| Module | Key endpoints |
|---|---|
| **auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `GET /auth/google` |
| **users** | `GET /users/me`, `PATCH /users/me`, `GET /users/:id`, `POST /users/:id/follow` |
| **pets** | `POST /pets`, `GET /pets/mine`, `GET /pets/:id`, `PATCH /pets/:id` |
| **posts** | `POST /posts`, `GET /posts/:id`, `POST /posts/:id/like`, `POST /posts/:id/view` |
| **stories** | `POST /stories`, `POST /stories/:id/view` |
| **shorts** | `POST /shorts`, `GET /shorts/feed`, `POST /shorts/:id/like` |
| **feed** | `GET /feed`, `GET /feed/trending` |
| **messages** | `GET /conversations`, `POST /conversations/with/:userId`, `GET /conversations/:id/messages` |
| **discovery** | `GET /discovery/nearby`, `POST /discovery/swipe`, `GET /discovery/matches` |
| **badges** | `GET /badges`, `GET /badges/mine` |
| **points** | `GET /points/me`, `GET /points/me/history` |
| **payments** | `POST /payments/subscribe`, `GET /payments/status`, `POST /payments/webhook` |
| **media** | `POST /media/upload/image`, `POST /media/upload/video/init` |
| **notifications** | `GET /notifications`, `PATCH /notifications/:id/read` |

Full interactive docs at `http://localhost:3000/docs`

---

## WebSocket (real-time DMs)

Connect to the `/messages` namespace:

```js
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000/messages', {
  auth: { token: '<your-access-token>' },
  transports: ['websocket'],
});

// Join a conversation room
socket.emit('join_conversation', { conversationId: '...' });

// Send a message
socket.emit('send_message', { conversationId: '...', content: 'Hello!' });

// Listen for incoming messages
socket.on('new_message', (message) => console.log(message));

// Typing indicator
socket.emit('typing', { conversationId: '...' });
socket.on('typing', ({ userId }) => console.log(`${userId} is typing`));
```

---

## Media upload flow

The server never handles file bytes directly — it only issues signed URLs.

**Images (Cloudflare R2):**
1. `POST /media/upload/image` → returns `{ uploadUrl, publicUrl }`
2. Client `PUT`s the file directly to `uploadUrl` (expires in 5 min)
3. Client saves `publicUrl` in the post/avatar body

**Videos (Cloudflare Stream):**
1. `POST /media/upload/video/init` → returns `{ uploadUrl, videoId }`
2. Client uploads video directly to `uploadUrl`
3. Client creates post with `{ cloudflareVideoId: videoId }`

---

## Production deployment (AWS ECS)

See `PLAN.md` for the full phase-by-phase deployment strategy. Quick summary:

```bash
# Build Docker image
docker build -t onlypets-backend .

# Tag and push to ECR
aws ecr get-login-password | docker login --username AWS --password-stdin <ecr-url>
docker tag onlypets-backend:latest <ecr-url>/onlypets-backend:latest
docker push <ecr-url>/onlypets-backend:latest

# Update ECS service (forces new deployment)
aws ecs update-service --cluster onlypets --service onlypets-api --force-new-deployment
```

Set all environment variables as ECS Task Definition environment variables or via AWS Secrets Manager / Parameter Store.

---

## Stripe webhook setup (local testing)

```bash
# Install Stripe CLI
# https://stripe.com/docs/stripe-cli

# Forward webhooks to local server
stripe listen --forward-to localhost:3000/payments/webhook

# Copy the webhook signing secret printed to terminal into your .env:
# STRIPE_WEBHOOK_SECRET=whsec_...
```
