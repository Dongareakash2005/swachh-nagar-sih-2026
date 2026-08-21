-- ============================================================
-- Swachh Nagar — SIH 2026
-- Migration 002: Admin Roles & Security Policies
-- Run this in Supabase SQL Editor (supabase.com → Project → SQL Editor)
-- ============================================================

-- 1. Add role column to profiles table if it doesn't already exist
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'citizen' 
  CHECK (role IN ('citizen', 'admin', 'authority'));

COMMENT ON COLUMN public.profiles.role IS 'User role: citizen (default), admin, or municipal authority';

-- 2. Helper function to check if current authenticated user has admin privileges
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('admin', 'authority')
  ) OR (
    auth.jwt() ->> 'role' = 'service_role'
  ) OR (
    auth.jwt() -> 'user_metadata' ->> 'role' IN ('admin', 'authority')
  ) OR (
    auth.jwt() -> 'app_metadata' ->> 'role' IN ('admin', 'authority')
  );
$$;

-- 3. Update reports table policies to allow administrators full UPDATE and DELETE rights
DROP POLICY IF EXISTS "reports_update_own" ON public.reports;
DROP POLICY IF EXISTS "reports_update_admin_or_own" ON public.reports;
CREATE POLICY "reports_update_admin_or_own"
  ON public.reports FOR UPDATE
  USING (public.is_admin() OR auth.uid() = user_id);

DROP POLICY IF EXISTS "reports_delete_own" ON public.reports;
DROP POLICY IF EXISTS "reports_delete_admin_or_own" ON public.reports;
CREATE POLICY "reports_delete_admin_or_own"
  ON public.reports FOR DELETE
  USING (public.is_admin() OR auth.uid() = user_id);

-- 4. Update storage.objects policies to allow administrators to delete uploaded images
DROP POLICY IF EXISTS "report_images_owner_delete" ON storage.objects;
DROP POLICY IF EXISTS "report_images_admin_or_owner_delete" ON storage.objects;
CREATE POLICY "report_images_admin_or_owner_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'report-images' AND (
      public.is_admin() OR 
      auth.uid()::text = (storage.foldername(name))[1]
    )
  );

-- 5. Helper query to promote an existing user to admin by email (run as needed):
-- UPDATE public.profiles 
-- SET role = 'admin' 
-- WHERE id IN (SELECT id FROM auth.users WHERE email = 'your-admin-email@example.com');
