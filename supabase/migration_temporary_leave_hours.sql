-- ============================================
-- MIGRATION: Temporary Hourly Leave (Izin)
-- Date: 2026-03-16
-- ============================================

ALTER TABLE public.leave_requests
  ADD COLUMN IF NOT EXISTS request_mode TEXT NOT NULL DEFAULT 'date_range',
  ADD COLUMN IF NOT EXISTS start_time TIME,
  ADD COLUMN IF NOT EXISTS end_time TIME,
  ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS affects_attendance BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE public.leave_requests
  DROP CONSTRAINT IF EXISTS leave_requests_request_mode_check;
ALTER TABLE public.leave_requests
  ADD CONSTRAINT leave_requests_request_mode_check
  CHECK (request_mode IN ('date_range', 'partial_day'));

ALTER TABLE public.leave_requests
  DROP CONSTRAINT IF EXISTS leave_requests_duration_minutes_check;
ALTER TABLE public.leave_requests
  ADD CONSTRAINT leave_requests_duration_minutes_check
  CHECK (duration_minutes IS NULL OR duration_minutes > 0);

ALTER TABLE public.leave_requests
  DROP CONSTRAINT IF EXISTS leave_requests_partial_day_payload_check;
ALTER TABLE public.leave_requests
  ADD CONSTRAINT leave_requests_partial_day_payload_check
  CHECK (
    (request_mode = 'date_range' AND start_time IS NULL AND end_time IS NULL AND duration_minutes IS NULL)
    OR
    (
      request_mode = 'partial_day'
      AND type = 'izin'
      AND start_date = end_date
      AND start_time IS NOT NULL
      AND end_time IS NOT NULL
      AND duration_minutes IS NOT NULL
    )
  );

ALTER TABLE public.leave_requests
  DROP CONSTRAINT IF EXISTS leave_requests_partial_day_time_window_check;
ALTER TABLE public.leave_requests
  ADD CONSTRAINT leave_requests_partial_day_time_window_check
  CHECK (
    request_mode <> 'partial_day'
    OR (
      start_time >= TIME '08:00'
      AND end_time <= TIME '17:00'
      AND end_time > start_time
    )
  );

CREATE INDEX IF NOT EXISTS idx_leave_requests_mode_status
  ON public.leave_requests(request_mode, status);

CREATE INDEX IF NOT EXISTS idx_leave_requests_affects_attendance
  ON public.leave_requests(user_id, affects_attendance, status);
