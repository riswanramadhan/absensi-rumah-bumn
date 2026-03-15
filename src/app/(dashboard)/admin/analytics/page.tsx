"use client"

import { useEffect, useState, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { BarChart3, Users, TrendingUp, Calendar, FileText, Stethoscope } from 'lucide-react';
import type { Profile, Attendance } from '@/types/database';

// Lazy-load recharts (~370KB) - only loaded when charts are visible
const AnalyticsCharts = dynamic(() => import('@/components/analytics/AnalyticsCharts'), {
  loading: () => <PageLoading />,
  ssr: false,
});

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const supabase = useMemo(() => createClient(), []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
      const endDate = month === 12
        ? `${year + 1}-01-01`
        : `${year}-${String(month + 1).padStart(2, '0')}-01`;

      const [profilesRes, attendancesRes] = await Promise.all([
        supabase.from('profiles').select('id,full_name,division,position,role'),
        supabase.from('attendances').select('id,user_id,date,status,check_in_time,check_out_time').gte('date', startDate).lt('date', endDate),
      ]);

      setProfiles(profilesRes.data || []);
      setAttendances(attendancesRes.data || []);
    } catch {
      setProfiles([]);
      setAttendances([]);
    } finally {
      setLoading(false);
    }
  }, [supabase, month, year]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Exclude pimpinan_sistem from all calculations
  const nonPimpinanProfiles = profiles.filter(p => p.role !== 'pimpinan_sistem');
  const nonPimpinanIds = new Set(nonPimpinanProfiles.map(p => p.id));
  const filteredAttendances = attendances.filter(a => nonPimpinanIds.has(a.user_id));

  // Daily attendance trend
  const daysInMonth = new Date(year, month, 0).getDate();
  const dailyData = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayAttendances = filteredAttendances.filter((a) => a.date === dateStr);
    return {
      day: `${day}`,
      hadir: dayAttendances.filter((a) => a.status === 'hadir').length,
      izin: dayAttendances.filter((a) => a.status === 'izin').length,
      sakit: dayAttendances.filter((a) => a.status === 'sakit').length,
    };
  });

  // Get unique divisions from actual profiles (not hardcoded)
  const allDivisions = [...new Set(nonPimpinanProfiles.map(p => p.division))].filter(Boolean).sort();

  // Per-division stats - use actual divisions from profiles
  const divisionData = allDivisions.map((div) => {
    const divUsers = nonPimpinanProfiles.filter((p) => p.division === div);
    const divAttendances = filteredAttendances.filter((a) =>
      divUsers.some((u) => u.id === a.user_id)
    );
    return {
      name: div.length > 15 ? div.substring(0, 15) + '…' : div,
      fullName: div,
      total: divUsers.length,
      hadir: divAttendances.filter((a) => a.status === 'hadir').length,
      izin: divAttendances.filter((a) => a.status === 'izin').length,
      sakit: divAttendances.filter((a) => a.status === 'sakit').length,
    };
  });

  // Status pie chart - count DISTINCT users per status (not total days)
  const userStatusMap = new Map<string, Set<string>>();
  for (const att of filteredAttendances) {
    if (!userStatusMap.has(att.status)) {
      userStatusMap.set(att.status, new Set());
    }
    userStatusMap.get(att.status)!.add(att.user_id);
  }

  const statusSummary = [
    { name: 'Hadir', value: userStatusMap.get('hadir')?.size ?? 0 },
    { name: 'Izin', value: userStatusMap.get('izin')?.size ?? 0 },
    { name: 'Sakit', value: userStatusMap.get('sakit')?.size ?? 0 },
    { name: 'Tanpa Keterangan', value: userStatusMap.get('tanpa_keterangan')?.size ?? 0 },
  ].filter((s) => s.value > 0);

  // Top 5 performers - exclude pimpinan_sistem
  const topPerformers = nonPimpinanProfiles
    .map((p) => ({
      name: p.full_name,
      division: p.division,
      role: p.role,
      hadir: filteredAttendances.filter(
        (a) => a.user_id === p.id && a.status === 'hadir'
      ).length,
    }))
    .sort((a, b) => b.hadir - a.hadir)
    .slice(0, 5);

  // Summary stats - count distinct users for izin/sakit instead of total days
  const totalUsers = nonPimpinanProfiles.length;
  const totalHadir = filteredAttendances.filter((a) => a.status === 'hadir').length;
  const usersIzin = new Set(filteredAttendances.filter(a => a.status === 'izin').map(a => a.user_id)).size;
  const usersSakit = new Set(filteredAttendances.filter(a => a.status === 'sakit').map(a => a.user_id)).size;
  const avgDaily = daysInMonth > 0 ? Math.round(totalHadir / daysInMonth) : 0;

  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];

  return (
    <ProtectedRoute allowedRoles={['administrator_sistem', 'pimpinan_sistem']}>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <BarChart3 className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Analitik Kehadiran</h1>
          </div>
          <div className="flex gap-2">
            <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
              <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {months.map((m, i) => (
                  <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
              <SelectTrigger className="w-[100px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {[2024, 2025, 2026].map((y) => (
                  <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <PageLoading />
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Users className="h-8 w-8 text-blue-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">Total Peserta</p>
                      <p className="text-2xl font-bold">{totalUsers}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-8 w-8 text-green-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">Total Kehadiran</p>
                      <p className="text-2xl font-bold">{totalHadir}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <FileText className="h-8 w-8 text-yellow-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">User Izin</p>
                      <p className="text-2xl font-bold">{usersIzin}</p>
                      <p className="text-xs text-muted-foreground">orang</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Stethoscope className="h-8 w-8 text-red-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">User Sakit</p>
                      <p className="text-2xl font-bold">{usersSakit}</p>
                      <p className="text-xs text-muted-foreground">orang</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Charts - lazy loaded */}
            <AnalyticsCharts
              dailyData={dailyData}
              divisionData={divisionData}
              statusSummary={statusSummary}
              topPerformers={topPerformers}
            />
          </>
        )}
      </div>
    </ProtectedRoute>
  );
}
