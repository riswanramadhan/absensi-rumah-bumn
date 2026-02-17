-- ============================================
-- MIGRATION: Role System Simplification
-- From 3 roles (user/admin/superadmin) → 2 roles (peserta_magang/administrator_sistem)
-- From 4 leave statuses → 3 (remove 'delivered')
-- Run this on existing databases
-- ============================================

-- 1. DROP old constraint FIRST (so UPDATE can use new values)
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

-- 2. Migrate existing role values
UPDATE public.profiles SET role = 'administrator_sistem' WHERE role IN ('admin', 'superadmin', 'pimpinan');
UPDATE public.profiles SET role = 'peserta_magang' WHERE role = 'user';

-- 3. ADD new constraint
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('peserta_magang', 'administrator_sistem'));

-- 3. Update default role
ALTER TABLE public.profiles ALTER COLUMN role SET DEFAULT 'peserta_magang';

-- 4. Migrate leave_requests: convert 'delivered' to 'pending' (since deliver step is removed)
UPDATE public.leave_requests SET status = 'pending' WHERE status = 'delivered';

-- 5. Update leave_requests status constraint (remove 'delivered')
ALTER TABLE public.leave_requests DROP CONSTRAINT IF EXISTS leave_requests_status_check;
ALTER TABLE public.leave_requests ADD CONSTRAINT leave_requests_status_check 
  CHECK (status IN ('pending', 'approved', 'rejected'));

-- 6. Drop obsolete delivery columns (if they exist)
ALTER TABLE public.leave_requests DROP COLUMN IF EXISTS delivered_by;
ALTER TABLE public.leave_requests DROP COLUMN IF EXISTS delivered_at;

-- 7. Update RLS policies for new roles
-- Drop ALL old role-based policies
DROP POLICY IF EXISTS "profiles_delete_pimpinan" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete_superadmin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;
DROP POLICY IF EXISTS "attendances_select_admin" ON public.attendances;
DROP POLICY IF EXISTS "attendances_insert_admin" ON public.attendances;
DROP POLICY IF EXISTS "leave_requests_select_admin" ON public.leave_requests;
DROP POLICY IF EXISTS "leave_requests_update_admin" ON public.leave_requests;

-- Recreate with administrator_sistem
CREATE POLICY "profiles_delete_superadmin" ON public.profiles
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrator_sistem'
    )
  );

CREATE POLICY "profiles_update_admin" ON public.profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrator_sistem'
    )
  );

CREATE POLICY "attendances_select_admin" ON public.attendances
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrator_sistem'
    )
  );

CREATE POLICY "attendances_insert_admin" ON public.attendances
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrator_sistem'
    )
  );

CREATE POLICY "leave_requests_select_admin" ON public.leave_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrator_sistem'
    )
  );

CREATE POLICY "leave_requests_update_admin" ON public.leave_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrator_sistem'
    )
  );

-- 8. Update create_user_manual function if it exists
CREATE OR REPLACE FUNCTION public.create_user_manual(
  p_email TEXT,
  p_password TEXT,
  p_username TEXT,
  p_full_name TEXT,
  p_role TEXT DEFAULT 'peserta_magang',
  p_division TEXT DEFAULT 'General',
  p_position TEXT DEFAULT 'Anggota'
)
RETURNS UUID AS $$
DECLARE
  v_user_id UUID;
  v_encrypted_pw TEXT;
BEGIN
  v_user_id := gen_random_uuid();
  v_encrypted_pw := crypt(p_password, gen_salt('bf'));

  INSERT INTO auth.users (
    instance_id, id, aud, role, email,
    encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, recovery_token,
    email_change_token_new, email_change
  ) VALUES (
    '00000000-0000-0000-0000-000000000000', v_user_id, 'authenticated', 'authenticated', p_email,
    v_encrypted_pw, NOW(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
    NOW(), NOW(),
    '', '', '', ''
  );

  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) VALUES (
    v_user_id, v_user_id, p_email,
    jsonb_build_object('sub', v_user_id::text, 'email', p_email),
    'email', NOW(), NOW(), NOW()
  );

  INSERT INTO public.profiles (id, username, full_name, role, division, position)
  VALUES (v_user_id, p_username, p_full_name, p_role, p_division, p_position);

  RETURN v_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. Enable Supabase Realtime for relevant tables (ignore errors if already added)
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.attendances;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.leave_requests;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
