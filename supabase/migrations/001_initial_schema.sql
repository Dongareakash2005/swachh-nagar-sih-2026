-- ============================================================
-- Swachh Nagar — SIH 2025
-- Migration 001: Initial Schema
-- Run this in Supabase SQL Editor (supabase.com → Project → SQL Editor)
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- SECTION 1: TABLES
-- ────────────────────────────────────────────────────────────

-- Reports table
-- Stores all civic issue reports submitted by citizens
CREATE TABLE IF NOT EXISTS public.reports (
  id            UUID          DEFAULT gen_random_uuid() PRIMARY KEY,
  title         TEXT          NOT NULL,
  description   TEXT,
  image_url     TEXT,                          -- Supabase Storage public URL
  voice_url     TEXT,                          -- Supabase Storage audio URL
  district      TEXT          NOT NULL DEFAULT 'Siliguri',
  ward          TEXT,
  street        TEXT,
  lat           FLOAT8,                        -- GPS latitude (real, from browser)
  lng           FLOAT8,                        -- GPS longitude (real, from browser)
  ai_tag        TEXT,                          -- AI classified issue label
  ai_confidence INTEGER       DEFAULT 0,       -- 0-99 confidence score
  ai_department TEXT,                          -- Suggested routing department
  status        TEXT          DEFAULT 'submitted'
                CHECK (status IN ('pending', 'acknowledged', 'submitted', 'in_progress', 'resolved')),
  type          TEXT          DEFAULT 'other', -- road|garbage|water|streetlight|drainage|other
  priority      TEXT          DEFAULT 'medium'
                CHECK (priority IN ('high', 'medium', 'low')),
  severity      INTEGER       DEFAULT 5
                CHECK (severity BETWEEN 1 AND 10),
  upvote_count  INTEGER       DEFAULT 0,       -- Denormalized for fast reads
  comment_count INTEGER       DEFAULT 0,       -- Denormalized for fast reads
  user_id       UUID          REFERENCES auth.users(id) ON DELETE SET NULL,
  user_name     TEXT          DEFAULT 'Citizen',
  created_at    TIMESTAMPTZ   DEFAULT now()    NOT NULL,
  updated_at    TIMESTAMPTZ   DEFAULT now()    NOT NULL
);

COMMENT ON TABLE public.reports IS 'Civic issue reports submitted by citizens via Swachh Nagar app';
COMMENT ON COLUMN public.reports.lat IS 'Real GPS latitude from browser navigator.geolocation';
COMMENT ON COLUMN public.reports.lng IS 'Real GPS longitude from browser navigator.geolocation';
COMMENT ON COLUMN public.reports.upvote_count IS 'Denormalized count — updated via trigger when upvotes change';
COMMENT ON COLUMN public.reports.comment_count IS 'Denormalized count — updated via trigger when comments change';

-- ────────────────────────────────────────────────────────────

-- Comments table
-- Citizen comments on individual reports
CREATE TABLE IF NOT EXISTS public.comments (
  id         UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id  UUID        NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  user_id    UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  author     TEXT        DEFAULT 'Citizen',
  text       TEXT        NOT NULL CHECK (char_length(text) > 0),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.comments IS 'Citizen comments on civic issue reports';

-- ────────────────────────────────────────────────────────────

-- Upvotes table
-- Tracks which user upvoted which report (one upvote per user per report)
CREATE TABLE IF NOT EXISTS public.upvotes (
  id         UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  report_id  UUID        NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  user_id    UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE (report_id, user_id)            -- Prevents double-upvoting
);

COMMENT ON TABLE public.upvotes IS 'Unique upvotes per user per report — enforced at DB level';

-- ────────────────────────────────────────────────────────────

-- Profiles table
-- Extended user data beyond what Supabase Auth provides
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID        REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  display_name  TEXT        DEFAULT 'Citizen',
  district      TEXT        DEFAULT 'Siliguri',
  language      TEXT        DEFAULT 'english'
                CHECK (language IN ('english', 'hindi', 'bengali', 'santhali', 'nagpuri')),
  total_reports INTEGER     DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at    TIMESTAMPTZ DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.profiles IS 'Extended profile data for authenticated citizens';

-- ────────────────────────────────────────────────────────────
-- SECTION 2: INDEXES (for query performance)
-- ────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_reports_district     ON public.reports(district);
CREATE INDEX IF NOT EXISTS idx_reports_user_id      ON public.reports(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_status       ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_type         ON public.reports(type);
CREATE INDEX IF NOT EXISTS idx_reports_created_at   ON public.reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_priority     ON public.reports(priority);
CREATE INDEX IF NOT EXISTS idx_comments_report_id   ON public.comments(report_id);
CREATE INDEX IF NOT EXISTS idx_comments_user_id     ON public.comments(user_id);
CREATE INDEX IF NOT EXISTS idx_upvotes_report_id    ON public.upvotes(report_id);
CREATE INDEX IF NOT EXISTS idx_upvotes_user_id      ON public.upvotes(user_id);

-- ────────────────────────────────────────────────────────────
-- SECTION 3: FUNCTIONS AND TRIGGERS
-- ────────────────────────────────────────────────────────────

-- Trigger function: auto-update the updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Apply updated_at trigger to reports table
DROP TRIGGER IF EXISTS reports_updated_at ON public.reports;
CREATE TRIGGER reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Apply updated_at trigger to profiles table
DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ────────────────────────────────────────────────────────────

-- Trigger function: auto-create a profile row when a new user signs up
-- This fires on every INSERT to auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, district, language)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', 'Citizen'),
    COALESCE(NEW.raw_user_meta_data->>'district', 'Siliguri'),
    COALESCE(NEW.raw_user_meta_data->>'language', 'english')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Apply new user trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ────────────────────────────────────────────────────────────

-- Trigger function: keep upvote_count in sync when upvotes are inserted/deleted
CREATE OR REPLACE FUNCTION public.handle_upvote_count()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.reports
    SET upvote_count = upvote_count + 1
    WHERE id = NEW.report_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.reports
    SET upvote_count = GREATEST(upvote_count - 1, 0)
    WHERE id = OLD.report_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS sync_upvote_count ON public.upvotes;
CREATE TRIGGER sync_upvote_count
  AFTER INSERT OR DELETE ON public.upvotes
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_upvote_count();

-- ────────────────────────────────────────────────────────────

-- Trigger function: keep comment_count in sync when comments are inserted/deleted
CREATE OR REPLACE FUNCTION public.handle_comment_count()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.reports
    SET comment_count = comment_count + 1
    WHERE id = NEW.report_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.reports
    SET comment_count = GREATEST(comment_count - 1, 0)
    WHERE id = OLD.report_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS sync_comment_count ON public.comments;
CREATE TRIGGER sync_comment_count
  AFTER INSERT OR DELETE ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_comment_count();

-- ────────────────────────────────────────────────────────────
-- SECTION 4: ROW LEVEL SECURITY (RLS)
-- ────────────────────────────────────────────────────────────

-- Enable RLS on all tables
ALTER TABLE public.reports  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upvotes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ── reports policies ──────────────────────────────────────

-- Anyone (including anonymous visitors) can read all reports
CREATE POLICY "reports_select_public"
  ON public.reports FOR SELECT
  USING (true);

-- Only authenticated users can submit reports
CREATE POLICY "reports_insert_authenticated"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Users can only update their own reports (e.g., re-submit, add media)
CREATE POLICY "reports_update_own"
  ON public.reports FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete their own reports
CREATE POLICY "reports_delete_own"
  ON public.reports FOR DELETE
  USING (auth.uid() = user_id);

-- ── comments policies ─────────────────────────────────────

-- Anyone can read comments
CREATE POLICY "comments_select_public"
  ON public.comments FOR SELECT
  USING (true);

-- Only authenticated users can post comments
CREATE POLICY "comments_insert_authenticated"
  ON public.comments FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Users can delete their own comments
CREATE POLICY "comments_delete_own"
  ON public.comments FOR DELETE
  USING (auth.uid() = user_id);

-- ── upvotes policies ──────────────────────────────────────

-- Anyone can read upvote counts / check if they've upvoted
CREATE POLICY "upvotes_select_public"
  ON public.upvotes FOR SELECT
  USING (true);

-- Authenticated users can upvote (UNIQUE constraint prevents double upvoting at DB level)
CREATE POLICY "upvotes_insert_authenticated"
  ON public.upvotes FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Users can remove their own upvote
CREATE POLICY "upvotes_delete_own"
  ON public.upvotes FOR DELETE
  USING (auth.uid() = user_id);

-- ── profiles policies ─────────────────────────────────────

-- Anyone can read public profiles (for showing report author names)
CREATE POLICY "profiles_select_public"
  ON public.profiles FOR SELECT
  USING (true);

-- Only the profile owner can update their own profile
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- The handle_new_user trigger inserts profiles using SECURITY DEFINER,
-- so no INSERT policy is needed for the profiles table from the client.

-- ────────────────────────────────────────────────────────────
-- SECTION 5: STORAGE BUCKETS
-- ────────────────────────────────────────────────────────────
-- Run this AFTER creating the tables above.
-- These commands create storage buckets directly via SQL.
-- Alternatively, create them in Supabase Dashboard → Storage.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'report-images',
    'report-images',
    true,                    -- Public: images are accessible without auth
    10485760,                -- 10 MB max per file
    ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/heic']
  ),
  (
    'voice-notes',
    'voice-notes',
    true,                    -- Public: audio playback doesn't require auth
    5242880,                 -- 5 MB max per file
    ARRAY['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/mpeg', 'audio/aac']
  )
ON CONFLICT (id) DO NOTHING;  -- Safe to re-run: skips if buckets already exist

-- Storage RLS for report-images bucket
CREATE POLICY "report_images_public_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'report-images');

CREATE POLICY "report_images_authenticated_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'report-images' AND auth.uid() IS NOT NULL);

CREATE POLICY "report_images_owner_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'report-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Storage RLS for voice-notes bucket
CREATE POLICY "voice_notes_public_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'voice-notes');

CREATE POLICY "voice_notes_authenticated_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'voice-notes' AND auth.uid() IS NOT NULL);

CREATE POLICY "voice_notes_owner_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'voice-notes' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ────────────────────────────────────────────────────────────
-- SECTION 6: SEED DATA (Optional — realistic Siliguri reports)
-- Uncomment and run after schema setup to pre-populate the feed.
-- ────────────────────────────────────────────────────────────

/*
INSERT INTO public.reports (title, description, image_url, district, ward, street, lat, lng, ai_tag, ai_confidence, ai_department, status, type, priority, severity, upvote_count, user_name)
VALUES
  (
    'Major pothole on Hill Cart Road',
    'Deep pothole near Mahabirsthan causing severe traffic disruption and vehicle damage. Water logging during monsoon makes it worse.',
    'https://www.transpoco.com/hubfs/the_pothole_problem_1%2C000%2C000%20reports%20every%20year%20(one%20every%20two%20minutes).png?w=400',
    'Siliguri', 'Ward 12 - Mahabirsthan', 'Hill Cart Road',
    26.7271, 88.3953,
    'Road Infrastructure', 94, 'Public Works Department',
    'pending', 'road', 'high', 9, 47, 'Rajesh Kumar'
  ),
  (
    'Garbage overflow at Hong Kong Market',
    'Multiple garbage bins overflowing at Hong Kong vegetable market. Creating health hazard and attracting stray dogs.',
    'https://i.pinimg.com/736x/80/f3/96/80f3960217c48c2f1a8eda45ff5da35b.jpg?w=400',
    'Siliguri', 'Ward 18 - Hong Kong Market', 'Sevoke Road',
    26.7135, 88.4013,
    'Waste Management', 91, 'Waste Management Department',
    'submitted', 'garbage', 'medium', 7, 23, 'Priya Singh'
  ),
  (
    'Street light not working - Pradhan Nagar',
    'LED street light pole damaged near Pradhan Nagar Main Road. Area becomes unsafe after dark.',
    'https://i.pinimg.com/1200x/f4/c0/5c/f4c05c75472d231f783af9b203cc2ec0.jpg?w=400',
    'Siliguri', 'Ward 8 - Pradhan Nagar', 'Pradhan Nagar Main Road',
    26.7389, 88.4115,
    'Street Lighting', 96, 'Electrical Department',
    'resolved', 'streetlight', 'low', 6, 15, 'Suresh Mahato'
  ),
  (
    'Water supply disruption in Dagapur',
    'No water supply for 3 days in Dagapur residential area. Residents facing severe hardship.',
    'https://i.pinimg.com/1200x/1f/fe/4b/1ffe4b43e9dd07dda46f73aa463883e9.jpg?w=400',
    'Siliguri', 'Ward 25 - Dagapur', 'Dagapur Main Road',
    26.7089, 88.3789,
    'Water Supply', 89, 'Water Supply Department',
    'submitted', 'water', 'high', 10, 67, 'Meera Gupta'
  ),
  (
    'Drainage blockage at Siliguri Junction',
    'Main drainage blocked causing water logging during rain. Urgent attention needed before monsoon peak.',
    'https://i.pinimg.com/1200x/2b/79/8c/2b798c30e78d360375daafa709d68270.jpg?w=400',
    'Siliguri', 'Ward 15 - Siliguri Junction', 'Junction Road',
    26.7205, 88.3885,
    'Drainage System', 87, 'Drainage Department',
    'pending', 'drainage', 'high', 8, 34, 'Ravi Tiwari'
  );
*/

-- ────────────────────────────────────────────────────────────
-- END OF MIGRATION 001
-- ────────────────────────────────────────────────────────────
-- Verify with:
--   SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
--   SELECT * FROM storage.buckets;
-- ────────────────────────────────────────────────────────────
