"use client"

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Clock,
  LogIn,
  LogOut,
  CheckCircle2,
  XCircle,
  Calendar,
  FileText,
  Stethoscope,
  Sparkles,
  AlertTriangle,
  Hand,
  RefreshCw,
  Users,
  CalendarDays,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatTimeShort, getTodayDateString } from '@/utils/date-formatter';
import { getDailyMessage } from '@/utils/gen-z-messages';
import DashboardLoading from './loading';
import { AttendanceHoliday, getAttendanceBlockReason } from '@/utils/attendance-rules';
import { Input } from '@/components/ui/input';

const MOTIVATIONAL_CHECKIN = [
  "Semangat bekerja hari ini! Kamu pasti bisa!",
  "Hari baru, semangat baru! Berikan yang terbaik!",
  "Good morning! Jadikan hari ini produktif!",
  "Kamu sudah selangkah lebih maju dari yang lain!",
  "Terus berkarya dan jangan menyerah!",
  "Setiap usaha pasti akan berbuah hasil!",
];

const MOTIVATIONAL_CHECKOUT = [
  "Kerja hari ini luar biasa! Istirahat yang cukup ya!",
  "Good job! Sampai jumpa besok dengan semangat baru!",
  "Kamu hebat! Nikmati waktu istirahatmu!",
  "Terima kasih atas dedikasimu hari ini!",
  "Absensi lengkap! Besok semangat lagi ya!",
  "Selamat beristirahat, besok kita gaspol lagi!",
];

function getMotivationalMessage(type: 'checkin' | 'checkout'): string {
  const messages = type === 'checkin' ? MOTIVATIONAL_CHECKIN : MOTIVATIONAL_CHECKOUT;
  const today = new Date();
  const dayIndex = (today.getFullYear() * 366 + today.getMonth() * 31 + today.getDate()) % messages.length;
  return messages[dayIndex];
}

// Types for pimpinan realtime data
interface TodayUserDetail {
  id: string;
  full_name: string;
  division: string;
  check_in_time?: string | null;
}

interface PimpinanTodayStats {
  hadir: number;
  izin: number;
  sakit: number;
  tanpa_keterangan: number;
  hadirUsers: TodayUserDetail[];
  izinUsers: TodayUserDetail[];
  sakitUsers: TodayUserDetail[];
  tanpaKetUsers: TodayUserDetail[];
}

export default function DashboardPage() {
  const { profile, loading: authLoading } = useAuth();
  const { todayAttendance, stats, loading, fetchAttendances } = useAttendance(profile?.id);
  const router = useRouter();
  const [currentTime, setCurrentTime] = useState(new Date());
  const supabase = useMemo(() => createClient(), []);

  // Pimpinan realtime state
  const isPimpinan = profile?.role === 'pimpinan_sistem';
  const [pimpinanStats, setPimpinanStats] = useState<PimpinanTodayStats | null>(null);
  const [pimpinanLoading, setPimpinanLoading] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [detailModal, setDetailModal] = useState<{ type: string; title: string; users: TodayUserDetail[] } | null>(null);
  const [holidayDate, setHolidayDate] = useState<string>(getTodayDateString());
  const [holidayNote, setHolidayNote] = useState('');
  const [holidayActive, setHolidayActive] = useState(false);
  const [holidaySaving, setHolidaySaving] = useState(false);
  const [todayHoliday, setTodayHoliday] = useState<AttendanceHoliday | null>(null);

  // Live clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch monthly stats for non-pimpinan
  useEffect(() => {
    if (profile?.id && !isPimpinan) {
      fetchAttendances();
    }
  }, [profile?.id, fetchAttendances, isPimpinan]);

  // Fetch realtime today stats for pimpinan
  const fetchPimpinanToday = useCallback(async () => {
    if (!isPimpinan) return;
    setPimpinanLoading(true);
    try {
      const today = getTodayDateString();

      // Fetch all non-pimpinan profiles
      const { data: allProfiles } = await supabase
        .from('profiles')
        .select('id, full_name, division')
        .neq('role', 'pimpinan_sistem');

      // Fetch today's attendances
      const { data: todayAttendances } = await supabase
        .from('attendances')
        .select('user_id, status, check_in_time')
        .eq('date', today);

      // Fetch today's approved leaves
      const { data: todayLeaves } = await supabase
        .from('leave_requests')
        .select('user_id, type')
        .eq('status', 'approved')
        .eq('affects_attendance', true)
        .lte('start_date', today)
        .gte('end_date', today);

      const profiles = allProfiles || [];
      const attendances = todayAttendances || [];
      const leaves = todayLeaves || [];

      const attendanceMap = new Map<string, { status: string; check_in_time: string | null }>();
      for (const att of attendances) {
        attendanceMap.set(att.user_id, { status: att.status, check_in_time: att.check_in_time });
      }

      const leaveMap = new Map<string, string>();
      for (const leave of leaves) {
        leaveMap.set(leave.user_id, leave.type);
      }

      const hadirUsers: TodayUserDetail[] = [];
      const izinUsers: TodayUserDetail[] = [];
      const sakitUsers: TodayUserDetail[] = [];
      const tanpaKetUsers: TodayUserDetail[] = [];

      for (const p of profiles) {
        const att = attendanceMap.get(p.id);
        const leave = leaveMap.get(p.id);

        if (att?.status === 'hadir') {
          hadirUsers.push({ id: p.id, full_name: p.full_name, division: p.division, check_in_time: att.check_in_time });
        } else if (att?.status === 'izin' || leave === 'izin') {
          izinUsers.push({ id: p.id, full_name: p.full_name, division: p.division });
        } else if (att?.status === 'sakit' || leave === 'sakit') {
          sakitUsers.push({ id: p.id, full_name: p.full_name, division: p.division });
        } else {
          tanpaKetUsers.push({ id: p.id, full_name: p.full_name, division: p.division });
        }
      }

      setPimpinanStats({
        hadir: hadirUsers.length,
        izin: izinUsers.length,
        sakit: sakitUsers.length,
        tanpa_keterangan: tanpaKetUsers.length,
        hadirUsers,
        izinUsers,
        sakitUsers,
        tanpaKetUsers,
      });
      setLastRefresh(new Date());
    } catch (err) {
      console.error('Failed to fetch pimpinan stats:', err);
    } finally {
      setPimpinanLoading(false);
    }
  }, [isPimpinan, supabase]);

  useEffect(() => {
    if (isPimpinan) {
      fetchPimpinanToday();
      // Auto-refresh every 5 minutes
      const interval = setInterval(fetchPimpinanToday, 5 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [isPimpinan, fetchPimpinanToday]);

  const fetchHolidayByDate = useCallback(async (date: string) => {
    try {
      const response = await fetch(`/api/holidays?date=${encodeURIComponent(date)}`);
      const result = await response.json();
      const nextHoliday = result.holiday ?? null;
      setHolidayActive(!!nextHoliday?.active);
      setHolidayNote(nextHoliday?.note || '');
      if (date === getTodayDateString()) {
        setTodayHoliday(nextHoliday);
      }
    } catch {
      setHolidayActive(false);
      setHolidayNote('');
      if (date === getTodayDateString()) {
        setTodayHoliday(null);
      }
    }
  }, []);

  useEffect(() => {
    if (!isPimpinan) return;
    void fetchHolidayByDate(holidayDate);
  }, [fetchHolidayByDate, holidayDate, isPimpinan]);

  const saveHoliday = useCallback(async () => {
    try {
      setHolidaySaving(true);
      const response = await fetch('/api/holidays', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: holidayDate, note: holidayNote, active: true }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Gagal menyimpan hari libur');
      }
      setHolidayActive(true);
      if (holidayDate === getTodayDateString()) {
        setTodayHoliday(result.holiday);
      }
      alert('Hari libur berhasil disimpan.');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Gagal menyimpan hari libur');
    } finally {
      setHolidaySaving(false);
    }
  }, [holidayDate, holidayNote]);

  const removeHoliday = useCallback(async () => {
    try {
      setHolidaySaving(true);
      const response = await fetch('/api/holidays', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: holidayDate }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Gagal menghapus hari libur');
      }
      setHolidayActive(false);
      setHolidayNote('');
      if (holidayDate === getTodayDateString()) {
        setTodayHoliday(null);
      }
      alert('Hari libur berhasil dihapus.');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Gagal menghapus hari libur');
    } finally {
      setHolidaySaving(false);
    }
  }, [holidayDate]);

  if (authLoading || loading) return <DashboardLoading />;

  const todayStatus = todayAttendance?.status;
  const isLeaveLocked = todayStatus === 'izin' || todayStatus === 'sakit';
  const hasCheckedIn = !!todayAttendance?.check_in_time;
  const hasCheckedOut = !!todayAttendance?.check_out_time;

  const getStatusBadge = () => {
    if (isPimpinan) return <Badge variant="secondary">Pimpinan Sistem</Badge>;
    if (isLeaveLocked) {
      return <Badge variant="secondary" className="uppercase">Status Hari Ini: {todayStatus}</Badge>;
    }
    if (hasCheckedOut) return <Badge variant="success" className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Absensi Hari Ini Selesai</Badge>;
    if (hasCheckedIn) return <Badge variant="warning" className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Sudah Check-in</Badge>;
    return <Badge variant="destructive">Belum Absensi</Badge>;
  };

  const formatLiveClock = () => {
    return currentTime.toLocaleTimeString('id-ID', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit', 
      hour12: false,
      timeZone: 'Asia/Makassar'
    }) + ' WITA';
  };

  // ========= PIMPINAN DASHBOARD =========
  if (isPimpinan) {
    const todayStr = new Date().toLocaleDateString('id-ID', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      timeZone: 'Asia/Makassar',
    });

    const realtimeCards = [
      { key: 'hadir', label: 'Hadir Hari Ini', count: pimpinanStats?.hadir ?? 0, icon: CheckCircle2, color: 'green', users: pimpinanStats?.hadirUsers ?? [] },
      { key: 'izin', label: 'Izin Hari Ini', count: pimpinanStats?.izin ?? 0, icon: FileText, color: 'yellow', users: pimpinanStats?.izinUsers ?? [] },
      { key: 'sakit', label: 'Sakit Hari Ini', count: pimpinanStats?.sakit ?? 0, icon: Stethoscope, color: 'red', users: pimpinanStats?.sakitUsers ?? [] },
      { key: 'tanpa_ket', label: 'Tanpa Keterangan', count: pimpinanStats?.tanpa_keterangan ?? 0, icon: AlertTriangle, color: 'gray', users: pimpinanStats?.tanpaKetUsers ?? [] },
    ];

    const colorMap: Record<string, { bg: string; icon: string; text: string }> = {
      green: { bg: 'bg-green-100', icon: 'text-green-600', text: 'text-green-600' },
      yellow: { bg: 'bg-yellow-100', icon: 'text-yellow-600', text: 'text-yellow-600' },
      red: { bg: 'bg-red-100', icon: 'text-red-600', text: 'text-red-600' },
      gray: { bg: 'bg-gray-100', icon: 'text-gray-600', text: 'text-gray-600' },
    };
    const todayBlockReason = getAttendanceBlockReason({ date: getTodayDateString(), holiday: todayHoliday });

    return (
      <div className="space-y-6">
        {/* Welcome */}
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2 sm:text-2xl">
            Selamat datang, {profile?.full_name?.split(' ')[0]}! <Hand className="h-6 w-6 text-amber-500" />
          </h1>
          <p className="text-muted-foreground">{todayStr}</p>
          <p className="text-sm text-primary/80 italic mt-1">{getDailyMessage('welcome')}</p>
          <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span className="font-mono">{formatLiveClock()}</span>
          </div>
        </div>

        {/* Realtime Dashboard Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold sm:text-lg">Monitoring Realtime Hari Ini</h2>
            <Badge variant="outline" className="ml-2">Live</Badge>
          </div>
          <div className="flex items-center gap-2">
            {lastRefresh && (
              <span className="text-xs text-muted-foreground">
                Update: {lastRefresh.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' })}
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={fetchPimpinanToday}
              disabled={pimpinanLoading}
            >
              <RefreshCw className={`h-4 w-4 mr-1 ${pimpinanLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarDays className="h-5 w-5 text-primary" />
              Pengaturan Hari Libur
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 lg:grid-cols-[180px_minmax(0,1fr)_auto]">
              <Input type="date" value={holidayDate} onChange={(e) => setHolidayDate(e.target.value)} />
              <Input
                value={holidayNote}
                onChange={(e) => setHolidayNote(e.target.value)}
                placeholder="Catatan libur, misalnya Waisak atau cuti bersama"
              />
              <div className="flex gap-2">
                <Button onClick={saveHoliday} disabled={holidaySaving}>
                  {holidaySaving ? 'Menyimpan...' : 'Simpan Libur'}
                </Button>
                <Button variant="outline" onClick={removeHoliday} disabled={holidaySaving || !holidayActive}>
                  Hapus
                </Button>
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              {todayBlockReason
                ? `Status hari ini: ${todayBlockReason}`
                : 'Hari ini bukan hari libur dan absensi tetap mengikuti jam operasional 06.00-21.00 WITA.'}
            </div>
          </CardContent>
        </Card>

        {/* Realtime Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {realtimeCards.map((card) => {
            const colors = colorMap[card.color];
            const Icon = card.icon;
            return (
              <Card
                key={card.key}
                className="cursor-pointer transition-all hover:shadow-lg hover:scale-[1.02]"
                onClick={() => setDetailModal({ type: card.key, title: card.label, users: card.users })}
              >
                <CardContent className="flex items-center gap-4 p-6">
                  <div className={`rounded-full ${colors.bg} p-3`}>
                    <Icon className={`h-6 w-6 ${colors.icon}`} />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{card.label}</p>
                    <p className={`text-3xl font-bold ${colors.text}`}>{card.count}</p>
                    <p className="text-xs text-muted-foreground">orang</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Detail Modal */}
        <Dialog open={!!detailModal} onOpenChange={() => setDetailModal(null)}>
          <DialogContent className="max-w-md max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>{detailModal?.title}</DialogTitle>
            </DialogHeader>
            <div className="mt-2 max-h-[60vh] overflow-y-auto">
              {detailModal?.users.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Tidak ada data</p>
              ) : (
                <div className="space-y-2">
                  {detailModal?.users.map((u, idx) => (
                    <div key={u.id} className="flex items-center gap-3 rounded-lg border p-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{u.full_name}</p>
                        <p className="text-xs text-muted-foreground">{u.division}</p>
                      </div>
                      {u.check_in_time && (
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">Check-in</p>
                          <p className="text-sm font-medium">{formatTimeShort(u.check_in_time)}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ========= REGULAR USER / ADMIN DASHBOARD =========
  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-xl font-bold flex items-center gap-2 sm:text-2xl">
          Selamat datang, {profile?.full_name?.split(' ')[0]}! <Hand className="h-6 w-6 text-amber-500" />
        </h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          {profile?.division} - {profile?.position}
        </p>
        <p className="text-sm text-primary/80 italic mt-1">{getDailyMessage('welcome')}</p>
        <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span className="font-mono">{formatLiveClock()}</span>
        </div>
      </div>

      {/* Today Status Card */}
      <Card className="border-l-4 border-l-primary">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Status Absensi Hari Ini</CardTitle>
            {getStatusBadge()}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
              <div className={`rounded-full p-2 ${hasCheckedIn ? 'bg-green-100' : 'bg-gray-100'}`}>
                {hasCheckedIn ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-gray-400" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium">Check-in</p>
                <p className="text-lg font-bold">
                  {hasCheckedIn ? formatTimeShort(todayAttendance?.check_in_time) : '--:--'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
              <div className={`rounded-full p-2 ${hasCheckedOut ? 'bg-green-100' : 'bg-gray-100'}`}>
                {hasCheckedOut ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-gray-400" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium">Check-out</p>
                <p className="text-lg font-bold">
                  {hasCheckedOut ? formatTimeShort(todayAttendance?.check_out_time) : '--:--'}
                </p>
              </div>
            </div>
          </div>

          {isLeaveLocked && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              Hari ini Anda tercatat <strong>{todayStatus}</strong>. Check-in dan check-out dinonaktifkan.
            </div>
          )}

          {/* Motivational Message */}
          {(hasCheckedIn || hasCheckedOut) && !isLeaveLocked && (
            <div className={`mt-3 rounded-lg p-3 flex items-start gap-2 ${hasCheckedOut ? 'bg-green-50' : 'bg-amber-50'}`}>
              <Sparkles className={`h-5 w-5 mt-0.5 ${hasCheckedOut ? 'text-green-500' : 'text-amber-500'}`} />
              <p className={`text-sm ${hasCheckedOut ? 'text-green-700' : 'text-amber-700'}`}>
                {getMotivationalMessage(hasCheckedOut ? 'checkout' : 'checkin')}
              </p>
            </div>
          )}

          {/* CTA Button */}
          <div className="mt-4">
            {isLeaveLocked ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-center">
                <FileText className="mx-auto h-8 w-8 text-amber-600" />
                <p className="mt-2 font-medium text-amber-800">
                  Absensi tidak tersedia karena status hari ini adalah {todayStatus}.
                </p>
              </div>
            ) : !hasCheckedIn ? (
              <Button
                size="lg"
                className="w-full text-lg py-6 min-h-[56px] active:scale-[0.98] transition-transform"
                onClick={() => router.push('/absensi/check-in')}
              >
                <LogIn className="mr-2 h-5 w-5" />
                Lakukan Absensi Masuk
              </Button>
            ) : !hasCheckedOut ? (
              <Button
                size="lg"
                variant="secondary"
                className="w-full text-lg py-6 min-h-[56px] active:scale-[0.98] transition-transform"
                onClick={() => router.push('/absensi/check-out')}
              >
                <LogOut className="mr-2 h-5 w-5" />
                Lakukan Absensi Keluar
              </Button>
            ) : (
              <div className="rounded-lg bg-green-50 p-4 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-green-500" />
                <p className="mt-2 font-medium text-green-700">
                  Absensi hari ini sudah lengkap!
                </p>
                <p className="text-sm text-green-600 mt-1">
                  Check-in: {formatTimeShort(todayAttendance?.check_in_time)} — Check-out: {formatTimeShort(todayAttendance?.check_out_time)}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Monthly Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-4 p-4 sm:p-6">
            <div className="rounded-full bg-green-100 p-3">
              <Calendar className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Hadir</p>
              <p className="text-2xl font-bold text-green-600 sm:text-3xl">{stats.total_hadir}</p>
              <p className="text-xs text-muted-foreground">hari bulan ini</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-yellow-100 p-3">
              <FileText className="h-6 w-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Izin</p>
              <p className="text-3xl font-bold text-yellow-600">{stats.total_izin}</p>
              <p className="text-xs text-muted-foreground">hari bulan ini</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-red-100 p-3">
              <Stethoscope className="h-6 w-6 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Sakit</p>
              <p className="text-3xl font-bold text-red-600">{stats.total_sakit}</p>
              <p className="text-xs text-muted-foreground">hari bulan ini</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-gray-100 p-3">
              <AlertTriangle className="h-6 w-6 text-gray-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Tanpa Ket.</p>
              <p className="text-3xl font-bold text-gray-600">{stats.total_tanpa_keterangan}</p>
              <p className="text-xs text-muted-foreground">hari bulan ini</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Links */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="cursor-pointer transition-shadow hover:shadow-lg" onClick={() => router.push('/riwayat')}>
          <CardContent className="flex items-center gap-4 p-6">
            <Clock className="h-8 w-8 text-primary" />
            <div>
              <p className="font-semibold">Riwayat Absensi</p>
              <p className="text-sm text-muted-foreground">Lihat catatan absensi Anda</p>
            </div>
          </CardContent>
        </Card>
        <Card className="cursor-pointer transition-shadow hover:shadow-lg" onClick={() => router.push('/izin/pengajuan')}>
          <CardContent className="flex items-center gap-4 p-6">
            <FileText className="h-8 w-8 text-primary" />
            <div>
              <p className="font-semibold">Pengajuan Izin/Sakit</p>
              <p className="text-sm text-muted-foreground">Ajukan izin atau sakit</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
