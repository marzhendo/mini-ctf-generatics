-- ==============================================================================
-- Migration: ChibiAvatar Columns & Permanent MatchArchive Table
-- Database: PostgreSQL / Supabase (Idempotent / Safe to re-run)
-- ==============================================================================

-- 1. Extend users table with pixel ChibiAvatar identity
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS avatar_id TEXT NOT NULL DEFAULT 'kucing-hoodie',
  ADD COLUMN IF NOT EXISTS avatar_color TEXT NOT NULL DEFAULT '#0BC2CF';

-- 2. Create permanent MatchArchive table so reset never erases event history
CREATE TABLE IF NOT EXISTS match_archives (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_title TEXT NOT NULL,
  event_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  total_participants INTEGER NOT NULL DEFAULT 0,
  standings JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_manual BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_match_archives_date ON match_archives (event_date DESC);

-- 3. Enable RLS with public read-only access for /history Hall of Fame
ALTER TABLE match_archives ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  CREATE POLICY "Public can view match archives" ON match_archives FOR SELECT USING (true);
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE POLICY "Service Role can manage match archives" ON match_archives FOR ALL USING (auth.role() = 'service_role');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
