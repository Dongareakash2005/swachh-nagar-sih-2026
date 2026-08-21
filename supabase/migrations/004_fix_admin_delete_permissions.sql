-- =========================================================================
-- Swachh Nagar — SIH 2026
-- Migration 004: Comprehensive Admin Authorization & Deletion Policies
--
-- Run this in your Supabase Dashboard SQL Editor (https://supabase.com/dashboard)
-- =========================================================================

-- 1. Ensure role column exists on public.profiles
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'citizen' 
  CHECK (role IN ('citizen', 'admin', 'authority'));

-- 2. Create/Update robust security definer function for Admin role check
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
STABLE
AS $$
DECLARE
  v_role TEXT;
  v_uid UUID;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Check direct profile record in database (Source of Truth)
  SELECT role INTO v_role 
  FROM public.profiles 
  WHERE id = v_uid;

  IF v_role IN ('admin', 'authority') THEN
    RETURN TRUE;
  END IF;

  -- Fallback check JWT claims
  IF (auth.jwt() ->> 'role' = 'service_role') OR
     (auth.jwt() -> 'user_metadata' ->> 'role' IN ('admin', 'authority')) OR
     (auth.jwt() -> 'app_metadata' ->> 'role' IN ('admin', 'authority')) THEN
    RETURN TRUE;
  END IF;

  RETURN FALSE;
END;
$$;

-- Grant execution permissions
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, anon, service_role;

-- 3. Reports Table RLS: Update & Delete policies for Admins
DROP POLICY IF EXISTS "reports_delete_own" ON public.reports;
DROP POLICY IF EXISTS "reports_delete_admin_or_own" ON public.reports;

CREATE POLICY "reports_delete_admin_or_own"
  ON public.reports FOR DELETE
  TO authenticated
  USING (
    public.is_admin() OR 
    auth.uid() = user_id
  );

DROP POLICY IF EXISTS "reports_update_own" ON public.reports;
DROP POLICY IF EXISTS "reports_update_admin_or_own" ON public.reports;

CREATE POLICY "reports_update_admin_or_own"
  ON public.reports FOR UPDATE
  TO authenticated
  USING (
    public.is_admin() OR 
    auth.uid() = user_id
  );

-- 4. Storage Objects RLS: Allow Admins to delete from report-images & voice-notes buckets
DROP POLICY IF EXISTS "report_images_owner_delete" ON storage.objects;
DROP POLICY IF EXISTS "report_images_admin_or_owner_delete" ON storage.objects;
DROP POLICY IF EXISTS "report_images_admin_delete" ON storage.objects;

CREATE POLICY "report_images_admin_or_owner_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'report-images' AND (
      public.is_admin() OR 
      auth.uid()::text = (storage.foldername(name))[1]
    )
  );

DROP POLICY IF EXISTS "voice_notes_owner_delete" ON storage.objects;
DROP POLICY IF EXISTS "voice_notes_admin_or_owner_delete" ON storage.objects;

CREATE POLICY "voice_notes_admin_or_owner_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'voice-notes' AND (
      public.is_admin() OR 
      auth.uid()::text = (storage.foldername(name))[1]
    )
  );

-- 5. Ensure support.akyro@gmail.com has role = 'admin' in profiles and auth metadata
DO $$
DECLARE
  v_user_id UUID;
  v_email TEXT := 'support.akyro@gmail.com';
BEGIN
  SELECT id INTO v_user_id 
  FROM auth.users 
  WHERE LOWER(email) = LOWER(v_email)
  LIMIT 1;

  IF v_user_id IS NOT NULL THEN
    INSERT INTO public.profiles (id, display_name, district, language, role, updated_at)
    VALUES (v_user_id, 'Municipal Administrator', 'Siliguri', 'english', 'admin', NOW())
    ON CONFLICT (id) DO UPDATE 
    SET role = 'admin', updated_at = NOW();

    UPDATE auth.users
    SET 
      raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb,
      raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
    WHERE id = v_user_id;

    RAISE NOTICE 'Admin permissions verified for % (UUID: %)', v_email, v_user_id;
  END IF;
END $$;

-- 6. Verification output
SELECT 
  u.id AS auth_uuid,
  u.email,
  p.role AS profiles_role,
  public.is_admin() AS current_is_admin_check
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE LOWER(u.email) = 'support.akyro@gmail.com';
