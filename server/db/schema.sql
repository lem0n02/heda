-- ==============================================================================
-- SocialFlow Personal — Supabase PostgreSQL Production Migration Schema
-- ==============================================================================

-- 1. Owner & Settings Table
CREATE TABLE IF NOT EXISTS app_state (
    key VARCHAR(64) PRIMARY KEY,
    data JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Social Accounts Table
CREATE TABLE IF NOT EXISTS social_accounts (
    platform VARCHAR(32) PRIMARY KEY,
    data JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Media Metadata Table (Google Drive Cloud Storage Metadata)
CREATE TABLE IF NOT EXISTS media (
    id VARCHAR(64) PRIMARY KEY,
    data JSONB NOT NULL,
    drive_file_id VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Posts Table (With Explicit Columns & Status For Efficient Atomic Scheduling & Locking)
CREATE TABLE IF NOT EXISTS posts (
    id VARCHAR(64) PRIMARY KEY,
    title TEXT,
    media_id VARCHAR(64) REFERENCES media(id) ON DELETE SET NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'draft',
    scheduling_mode VARCHAR(32) NOT NULL DEFAULT 'same_time',
    global_scheduled_at TIMESTAMPTZ,
    data JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for high-performance scheduling queries
CREATE INDEX IF NOT EXISTS idx_posts_status_scheduled ON posts (status, global_scheduled_at) 
WHERE status IN ('scheduled', 'processing');

-- 5. Publish Attempts Log Table
CREATE TABLE IF NOT EXISTS publish_attempts (
    id VARCHAR(64) PRIMARY KEY,
    post_id VARCHAR(64) REFERENCES posts(id) ON DELETE CASCADE,
    platform VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL,
    data JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_publish_attempts_post ON publish_attempts(post_id);
