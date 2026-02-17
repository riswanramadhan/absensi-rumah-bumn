-- ============================================
-- MIGRATION: RBAC Enhancement + Leave Approval Flow
-- Run this on existing databases
-- ============================================

-- 1. Update role constraint on profiles (pimpinan → superadmin)
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('user', 'admin', 'superadmin'));

-- Migrate existing pimpinan users to superadmin
UPDATE public.profiles SET role = 'superadmin' WHERE role = 'pimpinan';

-- 2. Update leave_requests status constraint  
ALTER TABLE public.leave_requests DROP CONSTRAINT IF EXISTS leave_requests_status_check;
ALTER TABLE public.leave_requests ADD CONSTRAINT leave_requests_status_check 
  CHECK (status IN ('pending', 'delivered', 'approved', 'rejected'));

-- 3. Add delivery columns to leave_requests
ALTER TABLE public.leave_requests 
  ADD COLUMN IF NOT EXISTS delivered_by UUID REFERENCES public.profiles(id),
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;

-- 4. Update RLS policies for new roles
-- Drop old pimpinan policies
DROP POLICY IF EXISTS "profiles_delete_pimpinan" ON public.profiles;

-- Recreate with superadmin
CREATE POLICY "profiles_delete_superadmin" ON public.profiles
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'superadmin'
    )
  );

-- Update admin policies
DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;
CREATE POLICY "profiles_update_admin" ON public.profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'superadmin')
    )
  );

DROP POLICY IF EXISTS "attendances_select_admin" ON public.attendances;
CREATE POLICY "attendances_select_admin" ON public.attendances
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'superadmin')
    )
  );

DROP POLICY IF EXISTS "attendances_insert_admin" ON public.attendances;
CREATE POLICY "attendances_insert_admin" ON public.attendances
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'superadmin')
    )
  );

DROP POLICY IF EXISTS "leave_requests_select_admin" ON public.leave_requests;
CREATE POLICY "leave_requests_select_admin" ON public.leave_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'superadmin')
    )
  );

DROP POLICY IF EXISTS "leave_requests_update_admin" ON public.leave_requests;
CREATE POLICY "leave_requests_update_admin" ON public.leave_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'superadmin')
    )
  );

-- 5. Enable Supabase Realtime for relevant tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.attendances;
ALTER PUBLICATION supabase_realtime ADD TABLE public.leave_requests;
