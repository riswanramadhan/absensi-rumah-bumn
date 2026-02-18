-- ============================================
-- MIGRATION: Major Feature Update
-- 1. Editable leave requests (hold status)
-- 2. Auto absent tracking (tanpa_keterangan)
-- 3. Attendance status alignment
-- Run AFTER migration_pimpinan_role.sql
-- ============================================

-- ==============================
-- 1. UPDATE LEAVE_REQUESTS TABLE
-- ==============================

-- Add columns for editable leave request feature
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS is_edited BOOLEAN DEFAULT FALSE;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS edit_history JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS reviewer_notes TEXT;

-- ==============================
-- 2. UPDATE ATTENDANCES TABLE
-- ==============================

-- Update status constraint to include tanpa_keterangan
ALTER TABLE public.attendances DROP CONSTRAINT IF EXISTS attendances_status_check;
ALTER TABLE public.attendances ADD CONSTRAINT attendances_status_check 
  CHECK (status IN ('hadir', 'izin', 'sakit', 'tanpa_keterangan'));

-- Migrate old 'alpha' values if any
UPDATE public.attendances SET status = 'tanpa_keterangan' WHERE status = 'alpha';

-- Add columns for auto absent tracking
ALTER TABLE public.attendances ADD COLUMN IF NOT EXISTS auto_marked BOOLEAN DEFAULT FALSE;
ALTER TABLE public.attendances ADD COLUMN IF NOT EXISTS marked_at TIMESTAMPTZ;

-- Index for cron job performance
CREATE INDEX IF NOT EXISTS idx_attendances_date_status ON public.attendances(date, status);

-- ==============================
-- 3. UPDATE RLS POLICIES
-- ==============================

-- Allow users to update their own leave requests (for editing held requests)
DROP POLICY IF EXISTS "leave_requests_update_own" ON public.leave_requests;
CREATE POLICY "leave_requests_update_own" ON public.leave_requests
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow pimpinan to insert attendance for auto absent (via service role / cron)
DROP POLICY IF EXISTS "attendances_insert_pimpinan" ON public.attendances;
CREATE POLICY "attendances_insert_pimpinan" ON public.attendances
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'pimpinan_sistem'
    )
  );

-- Allow admin to update any attendance (for auto-marking)
DROP POLICY IF EXISTS "attendances_update_admin" ON public.attendances;
CREATE POLICY "attendances_update_admin" ON public.attendances
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('administrator_sistem', 'pimpinan_sistem')
    )
  );
