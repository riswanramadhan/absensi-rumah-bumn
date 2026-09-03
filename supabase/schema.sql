-- ============================================
-- SISTEM ABSENSI DIGITAL - RUMAH BUMN MAKASSAR
-- Database Schema for Supabase
-- ============================================

-- 1. PROFILES TABLE
-- Extends Supabase auth.users with application-specific fields
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  university TEXT,
  semester TEXT,
  major TEXT,
  birth_place TEXT,
  birth_date DATE,
  gender TEXT CHECK (gender IN ('Laki-laki', 'Perempuan')),
  phone TEXT,
  address TEXT,
  division TEXT NOT NULL DEFAULT 'General',
  position TEXT NOT NULL DEFAULT 'Peserta Magang',
  role TEXT NOT NULL DEFAULT 'peserta_magang' CHECK (role IN ('peserta_magang', 'administrator_sistem', 'pimpinan_sistem')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_division ON public.profiles(division);

-- 2. ATTENDANCES TABLE
CREATE TABLE IF NOT EXISTS public.attendances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in_time TIMESTAMPTZ,
  check_out_time TIMESTAMPTZ,
  check_in_photo TEXT,
  check_out_photo TEXT,
  check_in_latitude DOUBLE PRECISION,
  check_in_longitude DOUBLE PRECISION,
  check_out_latitude DOUBLE PRECISION,
  check_out_longitude DOUBLE PRECISION,
  status TEXT NOT NULL DEFAULT 'hadir' CHECK (status IN ('hadir', 'izin', 'sakit', 'alpha')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_attendances_user_id ON public.attendances(user_id);
CREATE INDEX IF NOT EXISTS idx_attendances_date ON public.attendances(date);
CREATE INDEX IF NOT EXISTS idx_attendances_status ON public.attendances(status);
CREATE INDEX IF NOT EXISTS idx_attendances_user_date ON public.attendances(user_id, date);

-- 3. LEAVE REQUESTS TABLE
CREATE TABLE IF NOT EXISTS public.leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('izin', 'sakit')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT NOT NULL,
  attachment_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'delivered', 'approved', 'rejected')),
  admin_notes TEXT,
  delivered_by UUID REFERENCES public.profiles(id),
  delivered_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_leave_requests_user_id ON public.leave_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON public.leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON public.leave_requests(start_date, end_date);

-- 4. HOLIDAYS TABLE
CREATE TABLE IF NOT EXISTS public.holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL UNIQUE,
  note TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_holidays_date ON public.holidays(date);

-- Allow everyone to read holidays (so UI can check for libur)
CREATE POLICY "holidays_select_public" ON public.holidays
  FOR SELECT USING (true);

-- Only admins or pimpinan can insert/update/delete holidays
CREATE POLICY "holidays_manage_admin" ON public.holidays
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('administrator_sistem', 'pimpinan_sistem')
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('administrator_sistem', 'pimpinan_sistem')
    )
  );

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
-- Users can read all profiles (for display purposes)
CREATE POLICY "profiles_select_all" ON public.profiles
  FOR SELECT USING (true);

-- Users can update their own profile
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Users can insert their own profile (during registration)
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Admin can update any profile
CREATE POLICY "profiles_update_admin" ON public.profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrator_sistem'
    )
  );

-- Admin can delete profiles
CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrator_sistem'
    )
  );

-- ATTENDANCES POLICIES
-- Users can read their own attendance
CREATE POLICY "attendances_select_own" ON public.attendances
  FOR SELECT USING (auth.uid() = user_id);

-- Admin can read all attendances
CREATE POLICY "attendances_select_admin" ON public.attendances
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrator_sistem'
    )
  );

-- Users can insert their own attendance
CREATE POLICY "attendances_insert_own" ON public.attendances
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own attendance (for check-out)
CREATE POLICY "attendances_update_own" ON public.attendances
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Admin can insert attendance for anyone (approved leave)
CREATE POLICY "attendances_insert_admin" ON public.attendances
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrator_sistem'
    )
  );

-- LEAVE REQUESTS POLICIES
-- Users can read their own leave requests
CREATE POLICY "leave_requests_select_own" ON public.leave_requests
  FOR SELECT USING (auth.uid() = user_id);

-- Admin can read all leave requests
CREATE POLICY "leave_requests_select_admin" ON public.leave_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrator_sistem'
    )
  );

-- Users can insert their own leave requests
CREATE POLICY "leave_requests_insert_own" ON public.leave_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admin can update leave requests (approve/reject)
CREATE POLICY "leave_requests_update_admin" ON public.leave_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'administrator_sistem'
    )
  );

-- ============================================
-- STORAGE BUCKETS
-- ============================================

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('attendance-photos', 'attendance-photos', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('leave-attachments', 'leave-attachments', true);

-- STORAGE POLICIES

-- Attendance photos: anyone authenticated can upload
CREATE POLICY "attendance_photos_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'attendance-photos' AND auth.role() = 'authenticated'
  );

-- Attendance photos: public read
CREATE POLICY "attendance_photos_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'attendance-photos');

-- Leave attachments: authenticated users can upload
CREATE POLICY "leave_attachments_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'leave-attachments' AND auth.role() = 'authenticated'
  );

-- Leave attachments: authenticated users can read
CREATE POLICY "leave_attachments_select" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'leave-attachments' AND auth.role() = 'authenticated'
  );

-- ============================================
-- TRIGGER: Auto-update updated_at
-- ============================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_attendances_updated_at
  BEFORE UPDATE ON public.attendances
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_leave_requests_updated_at
  BEFORE UPDATE ON public.leave_requests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Add lateness columns to attendances
ALTER TABLE public.attendances
  ADD COLUMN IF NOT EXISTS is_late BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS late_minutes INTEGER NOT NULL DEFAULT 0;

-- ============================================
-- SEED DATA: Create admin user (optional)
-- Run after creating the auth user via the app or Supabase dashboard
-- ============================================
-- UPDATE public.profiles SET role = 'administrator_sistem' WHERE username = 'admin';
-- UPDATE public.profiles SET role = 'admin' WHERE username = 'operator';
