"use client"

import { useEffect, useState, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { BarChart3, Users, TrendingUp, Calendar } from 'lucide-react';
import type { Profile, Attendance } from '@/types/database';

// Lazy-load recharts (~370KB) - only loaded when charts are visible
const AnalyticsCharts = dynamic(() => import('@/components/analytics/AnalyticsCharts'), {
  loading: () => <PageLoading />,
  ssr: false,
});

const DIVISIONS = [
  'Digital Marketing',
  'Content Creator',
  'Graphic Designer',
  'Web Developer',
  'Administration',
  'Event Organizer',
  'Customer Service',
  'Business Development',
  'Public Relations',
  'Data Analyst',
];

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const supabase = useMemo(() => createClient(), []);

  const fetchData = useCallback(async () => {
    setLoading(true);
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
    setLoading(false);
  }, [supabase, month, year]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Daily attendance trend
  const daysInMonth = new Date(year, month, 0).getDate();
  const dailyData = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayAttendances = attendances.filter((a) => a.date === dateStr);
    return {
      day: `${day}`,
      hadir: dayAttendances.filter((a) => a.status === 'hadir').length,
      izin: dayAttendances.filter((a) => a.status === 'izin').length,
      sakit: dayAttendances.filter((a) => a.status === 'sakit').length,
    };
  });

  // Per-division stats
  const divisionData = DIVISIONS.map((div) => {
    const divUsers = profiles.filter((p) => p.division === div);
    const divAttendances = attendances.filter((a) =>
      divUsers.some((u) => u.id === a.user_id)
    );
    return {
      name: div.length > 12 ? div.substring(0, 12) + '…' : div,
      fullName: div,
      total: divUsers.length,
      hadir: divAttendances.filter((a) => a.status === 'hadir').length,
      izin: divAttendances.filter((a) => a.status === 'izin').length,
      sakit: divAttendances.filter((a) => a.status === 'sakit').length,
    };
  }).filter((d) => d.total > 0);

  // Status pie chart
  const statusSummary = [
    { name: 'Hadir', value: attendances.filter((a) => a.status === 'hadir').length },
    { name: 'Izin', value: attendances.filter((a) => a.status === 'izin').length },
    { name: 'Sakit', value: attendances.filter((a) => a.status === 'sakit').length },
  ].filter((s) => s.value > 0);

  // Top performers
  const topPerformers = profiles
    .map((p) => ({
      name: p.full_name,
      division: p.division,
      hadir: attendances.filter(
        (a) => a.user_id === p.id && a.status === 'hadir'
      ).length,
    }))
    .sort((a, b) => b.hadir - a.hadir)
    .slice(0, 5);

  // Summary stats
  const totalUsers = profiles.length;
  const totalHadir = attendances.filter((a) => a.status === 'hadir').length;
  const totalIzin = attendances.filter((a) => a.status === 'izin').length;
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
                    <TrendingUp className="h-8 w-8 text-orange-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Rata-rata/Hari</p>
                      <p className="text-2xl font-bold">{avgDaily}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <BarChart3 className="h-8 w-8 text-purple-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">Total Izin/Sakit</p>
                      <p className="text-2xl font-bold">{totalIzin}</p>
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
