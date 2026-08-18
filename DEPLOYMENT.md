# Production Architecture & Deployment Guide — SocialFlow Personal

## Target Architecture
- **Frontend & Serverless Hosting**: Vercel (React 19 Vite SPA + Express Serverless API Engine)
- **Database**: Supabase PostgreSQL (`DATABASE_URL`)
- **Production Video Storage**: Vercel Blob (`BLOB_READ_WRITE_TOKEN`) via `@vercel/blob`
- **AI Intelligence**: Google Gemini 3.7 Flash (`GEMINI_API_KEY`)
- **Scheduler Engine**: Secure Serverless Endpoint (`/api/scheduler/run`) triggered by External Cron (Cron-job.org / GitHub Actions / Vercel Cron)

---

## 1. System Requirements & Runtime Environment
- **Node.js**: >= 18.0.0 (Node 20 or 22 LTS recommended)
- **Platform**: Vercel / Node Serverless Container
- **Port**: `3000` (Local & Container proxy)

---

## 2. Production Commands
```bash
# 1. Install production dependencies
npm install

# 2. Compile TypeScript backend bundle (dist/server.cjs) and Vite static client (dist/)
npm run build

# 3. Launch application
npm start
```

---

## 3. Supabase Database Migration
Execute `server/db/schema.sql` directly in your Supabase SQL Editor:

```sql
-- Creates schema for owner state, social accounts, media metadata, posts, and attempts
CREATE TABLE IF NOT EXISTS app_state (key VARCHAR(64) PRIMARY KEY, data JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS social_accounts (platform VARCHAR(32) PRIMARY KEY, data JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS media (id VARCHAR(64) PRIMARY KEY, data JSONB NOT NULL, drive_file_id VARCHAR(128), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS posts (id VARCHAR(64) PRIMARY KEY, title TEXT, media_id VARCHAR(64), status VARCHAR(32) NOT NULL DEFAULT 'draft', scheduling_mode VARCHAR(32) NOT NULL DEFAULT 'same_time', global_scheduled_at TIMESTAMPTZ, data JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE INDEX IF NOT EXISTS idx_posts_status_scheduled ON posts (status, global_scheduled_at) WHERE status IN ('scheduled', 'processing');
CREATE TABLE IF NOT EXISTS publish_attempts (id VARCHAR(64) PRIMARY KEY, post_id VARCHAR(64), platform VARCHAR(32) NOT NULL, status VARCHAR(32) NOT NULL, data JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
```

---

## 4. Serverless Scheduler & Duplicate Publish Prevention
- **Scheduler Endpoint**: `POST /api/scheduler/run` or `GET /api/scheduler/run`
- **Authentication**: Pass header `Authorization: Bearer <SCHEDULER_SECRET>` or `x-scheduler-secret: <SCHEDULER_SECRET>`
- **Atomic Locking**: When invoked, due posts are queried and claimed immediately with state transition `scheduled -> processing`.
- **Zero Local PC Dependency**: Scheduled posts publish automatically through external cron invoking the serverless endpoint without requiring any local user computer to be on.

---

## 5. Health Check Endpoint
- **URL**: `GET /api/health`
- **Output**: `{"status": "ok", "time": "2026-08-17T...Z"}`
