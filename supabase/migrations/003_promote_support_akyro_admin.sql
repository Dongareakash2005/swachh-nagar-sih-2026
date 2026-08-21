-- =========================================================================
-- Swachh Nagar — SIH 2026
-- Migration 003: Promote support.akyro@gmail.com to Real Administrator
--
-- Instructions:
-- 1. Open your Supabase Project Dashboard: https://supabase.com/dashboard
-- 2. Go to: SQL Editor (left sidebar)
-- 3. Paste this script and click "Run" (or Ctrl+Enter)
-- =========================================================================

-- Step 1: Ensure the 'role' column exists in public.profiles
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'citizen' 
  CHECK (role IN ('citizen', 'admin', 'authority'));

-- Step 2: Insert or Update the profile record for support.akyro@gmail.com
DO $$
DECLARE
  v_user_id UUID;
  v_email TEXT := 'support.akyro@gmail.com';
BEGIN
  -- Find the user's UUID in auth.users
  SELECT id INTO v_user_id 
  FROM auth.users 
  WHERE LOWER(email) = LOWER(v_email)
  LIMIT 1;

  IF v_user_id IS NOT NULL THEN
    -- Upsert profile with role = 'admin'
    INSERT INTO public.profiles (
      id, 
      display_name, 
      district, 
      language, 
      role, 
      updated_at
    )
    VALUES (
      v_user_id,
      COALESCE((SELECT raw_user_meta_data->>'display_name' FROM auth.users WHERE id = v_user_id), 'Municipal Admin'),
      COALESCE((SELECT raw_user_meta_data->>'district' FROM auth.users WHERE id = v_user_id), 'Siliguri'),
      'english',
      'admin',
      NOW()
    )
    ON CONFLICT (id) DO UPDATE 
    SET 
      role = 'admin',
      updated_at = NOW();

    -- Also update user metadata in auth.users so JWT claims match immediately
    UPDATE auth.users
    SET 
      raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb,
      raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
    WHERE id = v_user_id;

    RAISE NOTICE 'SUCCESS: User % (ID: %) has been granted role = "admin" in public.profiles and auth.users metadata.', v_email, v_user_id;
  ELSE
    RAISE WARNING 'User with email % was not found in auth.users. Ensure you have registered/signed in with this email first.', v_email;
  END IF;
END $$;

-- Step 3: Verify the update
SELECT 
  u.id AS auth_user_id,
  u.email,
  p.display_name,
  p.role AS database_role,
  p.district,
  p.updated_at
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE LOWER(u.email) = 'support.akyro@gmail.com';
