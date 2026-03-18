-- ============================================
-- MIGRATION: Leave Proof Photo Location Metadata
-- Date: 2026-03-18
-- ============================================

ALTER TABLE public.leave_requests
  ADD COLUMN IF NOT EXISTS proof_latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS proof_longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS proof_accuracy DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS proof_captured_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_leave_requests_proof_captured_at
  ON public.leave_requests(proof_captured_at);
