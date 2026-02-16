"use client"

import { useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { getTodayDateString } from '@/utils/date-formatter';
import type { Attendance, AttendanceStats } from '@/types/database';

export function useAttendance(userId?: string) {
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [stats, setStats] = useState<AttendanceStats>({
    total_hadir: 0,
    total_izin: 0,
    total_sakit: 0,
    total_days: 0,
  });
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  // Fetch today's attendance for the user
  const fetchTodayAttendance = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const today = getTodayDateString();
      const { data } = await supabase
        .from('attendances')
        .select('*')
        .eq('user_id', userId)
        .eq('date', today)
        .single();
      setTodayAttendance(data);
    } catch {
      setTodayAttendance(null);
    } finally {
      setLoading(false);
    }
  }, [userId, supabase]);

  // Fetch attendance history (current month by default)
  const fetchAttendances = useCallback(async (year?: number, month?: number) => {
    if (!userId) return;
    setLoading(true);
    try {
      const now = new Date();
      const y = year ?? now.getFullYear();
      const m = month ?? now.getMonth();
      const startDate = new Date(y, m, 1).toISOString().split('T')[0];
      const endDate = new Date(y, m + 1, 0).toISOString().split('T')[0];

      const { data } = await supabase
        .from('attendances')
        .select('*')
        .eq('user_id', userId)
        .gte('date', startDate)
        .lte('date', endDate)
        .order('date', { ascending: false });

      setAttendances(data || []);

      // Calculate stats
      const hadir = (data || []).filter((a: Attendance) => a.status === 'hadir').length;
      const izin = (data || []).filter((a: Attendance) => a.status === 'izin').length;
      const sakit = (data || []).filter((a: Attendance) => a.status === 'sakit').length;
      setStats({
        total_hadir: hadir,
        total_izin: izin,
        total_sakit: sakit,
        total_days: (data || []).length,
      });
    } catch {
      setAttendances([]);
    } finally {
      setLoading(false);
    }
  }, [userId, supabase]);

  return {
    todayAttendance,
    attendances,
    stats,
    loading,
    fetchTodayAttendance,
    fetchAttendances,
  };
}
