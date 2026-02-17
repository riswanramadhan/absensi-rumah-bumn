-- ============================================
-- MIGRATION: Add pimpinan_sistem role & multi-step leave approval flow
-- Run this on existing databases AFTER migration_rbac_approval.sql
-- ============================================

-- 1. Update role constraint to include pimpinan_sistem
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('peserta_magang', 'administrator_sistem', 'pimpinan_sistem'));

-- 2. Add new columns for multi-step leave approval
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS hold_note TEXT;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS hold_by UUID REFERENCES public.profiles(id);
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS hold_at TIMESTAMPTZ;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS verified_by UUID REFERENCES public.profiles(id);
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES public.profiles(id);
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS rejected_by UUID REFERENCES public.profiles(id);
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMPTZ;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- 3. DROP old status constraint FIRST (so update can use new values)
ALTER TABLE public.leave_requests DROP CONSTRAINT IF EXISTS leave_requests_status_check;

-- 4. Migrate existing leave statuses: pending → pending_verifikasi
UPDATE public.leave_requests SET status = 'pending_verifikasi' WHERE status = 'pending';

-- 5. Add new status constraint
ALTER TABLE public.leave_requests ADD CONSTRAINT leave_requests_status_check 
  CHECK (status IN ('pending_verifikasi', 'hold', 'verified', 'approved', 'rejected'));

-- 5. Update RLS policies to include pimpinan_sistem access

-- Profiles: pimpinan_sistem can update any profile (for CRUD users)
DROP POLICY IF EXISTS "profiles_update_pimpinan" ON public.profiles;
CREATE POLICY "profiles_update_pimpinan" ON public.profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'pimpinan_sistem'
    )
  );

-- Profiles: pimpinan_sistem can delete profiles
DROP POLICY IF EXISTS "profiles_delete_superadmin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete_pimpinan" ON public.profiles;
CREATE POLICY "profiles_delete_pimpinan" ON public.profiles
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'pimpinan_sistem'
    )
  );

-- Remove administrator_sistem delete access (they no longer manage users)
DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;

-- Attendances: pimpinan_sistem can read all attendances
DROP POLICY IF EXISTS "attendances_select_pimpinan" ON public.attendances;
CREATE POLICY "attendances_select_pimpinan" ON public.attendances
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'pimpinan_sistem'
    )
  );

-- Leave requests: pimpinan_sistem can read all
DROP POLICY IF EXISTS "leave_requests_select_pimpinan" ON public.leave_requests;
CREATE POLICY "leave_requests_select_pimpinan" ON public.leave_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'pimpinan_sistem'
    )
  );

-- Leave requests: pimpinan_sistem can update (approve/reject)
DROP POLICY IF EXISTS "leave_requests_update_pimpinan" ON public.leave_requests;
CREATE POLICY "leave_requests_update_pimpinan" ON public.leave_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'pimpinan_sistem'
    )
  );

-- Profiles: pimpinan_sistem can insert profiles (for creating new users)
DROP POLICY IF EXISTS "profiles_insert_pimpinan" ON public.profiles;
CREATE POLICY "profiles_insert_pimpinan" ON public.profiles
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'pimpinan_sistem'
    )
  );

-- 6. Update create_user_manual function to support pimpinan_sistem role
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

-- 7. Clean up: Delete all existing data and create fresh test accounts
-- This ensures a clean slate for testing the new role system

-- Delete in reverse FK dependency order
DELETE FROM public.leave_requests;
DELETE FROM public.attendances;
DELETE FROM public.profiles;

-- Delete auth users
DELETE FROM auth.users;

-- Create 3 test users with unique usernames
SELECT create_user_manual(
  'peserta@test.com',
  'peserta123',
  'peserta_test',
  'Peserta Magang',
  'peserta_magang',
  'General',
  'Peserta'
);

SELECT create_user_manual(
  'admin@test.com',
  'admin123',
  'admin_test',
  'Admin Sistem',
  'administrator_sistem',
  'General',
  'Administrator'
);

SELECT create_user_manual(
  'pimpinan@test.com',
  'pimpinan123',
  'pimpinan_test',
  'Pimpinan Sistem',
  'pimpinan_sistem',
  'General',
  'Pimpinan'
);
