-- ============================================================
-- Swachh Nagar — SIH 2026
-- Migration 005: Voice Complaint & AI Processing Columns
-- ============================================================

-- Ensure storage bucket 'voice-notes' exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('voice-notes', 'voice-notes', true)
ON CONFLICT (id) DO NOTHING;

-- Set up open storage policy for voice notes
DROP POLICY IF EXISTS "Public Access to voice notes" ON storage.objects;
CREATE POLICY "Public Access to voice notes"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'voice-notes');

DROP POLICY IF EXISTS "Authenticated users can upload voice notes" ON storage.objects;
CREATE POLICY "Authenticated users can upload voice notes"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'voice-notes');

-- Optional additional columns on reports table for rich AI diagnostics
ALTER TABLE public.reports 
  ADD COLUMN IF NOT EXISTS transcript TEXT,
  ADD COLUMN IF NOT EXISTS ai_summary TEXT,
  ADD COLUMN IF NOT EXISTS ai_category TEXT,
  ADD COLUMN IF NOT EXISTS ai_priority TEXT,
  ADD COLUMN IF NOT EXISTS recommended_department TEXT,
  ADD COLUMN IF NOT EXISTS ai_processing_status TEXT DEFAULT 'completed',
  ADD COLUMN IF NOT EXISTS reason TEXT;
