"use client"

import { useState, useCallback, useMemo, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { getMonthDateRange, getTodayDateString, getWitaYearMonth } from '@/utils/date-formatter';
import type { Attendance, AttendanceStats } from '@/types/database';

// Selective columns for attendance queries (avoid SELECT *)
const ATTENDANCE_COLUMNS = 'id,user_id,date,check_in_time,check_out_time,check_in_photo,check_out_photo,check_in_latitude,check_in_longitude,check_out_latitude,check_out_longitude,status,is_late,late_minutes,auto_marked,marked_at,created_at';
const ATTENDANCE_TODAY_COLUMNS = 'id,user_id,date,check_in_time,check_out_time,status,is_late,late_minutes,auto_marked,marked_at,created_at';

export function useAttendance(userId?: string) {
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [stats, setStats] = useState<AttendanceStats>({
    total_hadir: 0,
    total_izin: 0,
    total_sakit: 0,
    total_tanpa_keterangan: 0,
    total_days: 0,
  });
  const [loading, setLoading] = useState(true);
  const supabase = useMemo(() => createClient(), []);

  // Fetch today's attendance for the user
  const fetchTodayAttendance = useCallback(async () => {
    if (!userId) return;
    try {
      const today = getTodayDateString();
      const { data } = await supabase
        .from('attendances')
        .select(ATTENDANCE_TODAY_COLUMNS)
        .eq('user_id', userId)
        .eq('date', today)
        .maybeSingle();
      setTodayAttendance(data ?? null);
      return data;
    } catch {
      setTodayAttendance(null);
      return null;
    }
  }, [userId, supabase]);

  // Fetch attendance history (current month by default)
  const fetchAttendances = useCallback(async (year?: number, month?: number) => {
    if (!userId) return;
    setLoading(true);
    try {
      const current = getWitaYearMonth();
      const { start: startDate, end: endDate } = getMonthDateRange(
        year ?? current.year,
        month ?? current.month,
      );

      const { data } = await supabase
        .from('attendances')
        .select(ATTENDANCE_COLUMNS)
        .eq('user_id', userId)
        .gte('date', startDate)
        .lte('date', endDate)
        .order('date', { ascending: false });

      setAttendances(data || []);

      // Calculate stats
      const hadir = (data || []).filter((a: Attendance) => a.status === 'hadir').length;
      const izin = (data || []).filter((a: Attendance) => a.status === 'izin').length;
      const sakit = (data || []).filter((a: Attendance) => a.status === 'sakit').length;
      const tanpa = (data || []).filter((a: Attendance) => a.status === 'tanpa_keterangan').length;
      setStats({
        total_hadir: hadir,
        total_izin: izin,
        total_sakit: sakit,
        total_tanpa_keterangan: tanpa,
        total_days: (data || []).length,
      });
    } catch {
      setAttendances([]);
    } finally {
      setLoading(false);
    }
  }, [userId, supabase]);

  // Optimistic update for check-in
  const setOptimisticCheckIn = useCallback((checkInTime: string) => {
    const today = getTodayDateString();
    setTodayAttendance(prev => ({
      id: prev?.id || 'optimistic',
      user_id: userId || '',
      date: today,
      check_in_time: checkInTime,
      check_in_latitude: null,
      check_in_longitude: null,
      check_in_photo: null,
      check_out_time: prev?.check_out_time || null,
      check_out_latitude: prev?.check_out_latitude || null,
      check_out_longitude: prev?.check_out_longitude || null,
      check_out_photo: prev?.check_out_photo || null,
      status: 'hadir' as const,
      auto_marked: null,
      marked_at: null,
      created_at: prev?.created_at || new Date().toISOString(),
    }));
  }, [userId]);

  // Optimistic update for check-out
  const setOptimisticCheckOut = useCallback((checkOutTime: string) => {
    setTodayAttendance(prev => {
      if (!prev) return prev;
      return { ...prev, check_out_time: checkOutTime };
    });
  }, []);

  // Refetch all data (used after check-in/check-out)
  const refetchAll = useCallback(async () => {
    await Promise.all([fetchTodayAttendance(), fetchAttendances()]);
  }, [fetchTodayAttendance, fetchAttendances]);

  // Set up Supabase real-time subscription for today's attendance
  useEffect(() => {
    if (!userId) return;

    const today = getTodayDateString();
    const channel = supabase
      .channel(`attendance-${userId}-${today}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendances',
          filter: `user_id=eq.${userId}`,
        },
        (payload: { new: Record<string, unknown> }) => {
          const record = payload.new as unknown as Attendance;
          if (record && record.date === today) {
            setTodayAttendance(record);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, supabase]);

  // Init effect - fetch today's attendance once per userId.
  // Real-time subscription handles subsequent updates (no polling needed).
  // No "already initialised" ref here: under React StrictMode (dev) the effect
  // runs, is cleaned up (cancelled = true) and runs again, so a ref guard would
  // skip the second run and the first run's result would be discarded. The
  // cancelled flag alone is enough; production runs this once per userId.
  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const init = async () => {
      try {
        const today = getTodayDateString();
        const { data } = await supabase
          .from('attendances')
          .select(ATTENDANCE_TODAY_COLUMNS)
          .eq('user_id', userId)
          .eq('date', today)
          .maybeSingle();
        if (!cancelled) setTodayAttendance(data ?? null);
      } catch {
        if (!cancelled) setTodayAttendance(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    init();
    return () => { cancelled = true; };
  }, [userId, supabase]);

  return {
    todayAttendance,
    attendances,
    stats,
    loading,
    fetchTodayAttendance,
    fetchAttendances,
    setOptimisticCheckIn,
    setOptimisticCheckOut,
    refetchAll,
  };
}
