-- ============================================
-- MIGRATION: Mobile UX & Enhanced Interactions Update
-- Date: 2026-02-19
-- ============================================

-- 1. Add Instagram username field to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS instagram_username TEXT;

-- 2. Add password change tracking
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;

-- 3. Verify migration
-- SELECT column_name, data_type FROM information_schema.columns 
-- WHERE table_name = 'profiles' AND column_name IN ('instagram_username', 'password_changed_at');
