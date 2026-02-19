-- Migration: Add deletion_logs table for periodic cleanup audit trail
-- Run this migration in Supabase SQL editor

CREATE TABLE IF NOT EXISTS deletion_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  records_deleted JSONB,
  status TEXT CHECK (status IN ('success', 'partial', 'failed')),
  error_message TEXT
);

-- Allow service role to insert logs
ALTER TABLE deletion_logs ENABLE ROW LEVEL SECURITY;

-- Only service role (admin) can read/write deletion logs
CREATE POLICY "Service role can manage deletion logs" ON deletion_logs
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- Allow authenticated admins to read logs
CREATE POLICY "Admins can read deletion logs" ON deletion_logs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('pimpinan_sistem', 'administrator_sistem')
    )
  );
