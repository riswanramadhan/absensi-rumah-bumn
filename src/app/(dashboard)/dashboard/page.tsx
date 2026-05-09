"use client"

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertTriangle,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Hand,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Users,
  XCircle,
} from 'lucide-react';
import { formatTimeShort, getTodayDateString } from '@/utils/date-formatter';
import { getDailyMessage } from '@/utils/gen-z-messages';
import DashboardLoading from './loading';
import { AttendanceHoliday, getAttendanceBlockReason, isWeekendDate } from '@/utils/attendance-rules';

const MOTIVATIONAL_CHECKIN = [
  'Semangat bekerja hari ini! Kamu pasti bisa!',
  'Hari baru, semangat baru! Berikan yang terbaik!',
  'Good morning! Jadikan hari ini produktif!',
  'Kamu sudah selangkah lebih maju dari yang lain!',
  'Terus berkarya dan jangan menyerah!',
  'Setiap usaha pasti akan berbuah hasil!',
];

const MOTIVATIONAL_CHECKOUT = [
  'Kerja hari ini luar biasa! Istirahat yang cukup ya!',
  'Good job! Sampai jumpa besok dengan semangat baru!',
  'Kamu hebat! Nikmati waktu istirahatmu!',
  'Terima kasih atas dedikasimu hari ini!',
  'Absensi lengkap! Besok semangat lagi ya!',
  'Selamat beristirahat, besok kita gaspol lagi!',
];

const HOLIDAY_REST_MESSAGES = [
  'Hari libur juga bagian dari kerja yang sehat. Tarik napas, istirahat, lalu isi ulang energi kamu.',
  'Tidak perlu buru-buru hari ini. Nikmati waktu istirahatmu dan biarkan badanmu recovery.',
  'Libur itu valid. Pakai waktu hari ini untuk recharge supaya pekan berikutnya lebih ringan.',
  'Hari ini fokusnya bukan absen, tapi istirahat yang berkualitas. Kamu pantas dapat jeda.',
  'Santai dulu hari ini. Kadang progres terbaik datang setelah tubuh dan pikiran diberi ruang istirahat.',
  'Selamat menikmati hari libur. Semoga waktunya cukup untuk pulih, tenang, dan siap mulai lagi nanti.',
];

function getDeterministicMessage(messages: string[], seed: string): string {
  const hash = seed.split('').reduce((accumulator, char) => accumulator + char.charCodeAt(0), 0);
  return messages[hash % messages.length];
}

function getMotivationalMessage(type: 'checkin' | 'checkout'): string {
  const messages = type === 'checkin' ? MOTIVATIONAL_CHECKIN : MOTIVATIONAL_CHECKOUT;
  const today = new Date();
  const dayIndex = (today.getFullYear() * 366 + today.getMonth() * 31 + today.getDate()) % messages.length;
  return messages[dayIndex];
}

function getHolidayRestMessage(userId: string | undefined, date: string): string {
  return getDeterministicMessage(HOLIDAY_REST_MESSAGES, `${userId || 'guest'}-${date}`);
}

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
  const supabase = useMemo(() => createClient(), []);
  const todayDate = getTodayDateString();
  const isPimpinan = profile?.role === 'pimpinan_sistem';

  const [currentTime, setCurrentTime] = useState(new Date());
  const [todayHoliday, setTodayHoliday] = useState<AttendanceHoliday | null>(null);
  const [holidayLoading, setHolidayLoading] = useState(true);
  const [pimpinanStats, setPimpinanStats] = useState<PimpinanTodayStats | null>(null);
  const [pimpinanLoading, setPimpinanLoading] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [detailModal, setDetailModal] = useState<{ title: string; users: TodayUserDetail[] } | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (profile?.id && !isPimpinan) {
      fetchAttendances();
    }
  }, [fetchAttendances, isPimpinan, profile?.id]);

  useEffect(() => {
    let cancelled = false;

    const loadHoliday = async () => {
      try {
        const response = await fetch(`/api/holidays?date=${encodeURIComponent(todayDate)}`);
        const result = await response.json();
        if (!cancelled) {
          setTodayHoliday(result.holiday ?? null);
        }
      } catch {
        if (!cancelled) {
          setTodayHoliday(null);
        }
      } finally {
        if (!cancelled) {
          setHolidayLoading(false);
        }
      }
    };

    void loadHoliday();
    return () => {
      cancelled = true;
    };
  }, [todayDate]);

  const fetchPimpinanToday = useCallback(async () => {
    if (!isPimpinan) return;

    setPimpinanLoading(true);

    try {
      const [profilesResult, attendancesResult, leavesResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, full_name, division')
          .neq('role', 'pimpinan_sistem'),
        supabase
          .from('attendances')
          .select('user_id, status, check_in_time')
          .eq('date', todayDate),
        supabase
          .from('leave_requests')
          .select('user_id, type')
          .eq('status', 'approved')
          .eq('affects_attendance', true)
          .lte('start_date', todayDate)
          .gte('end_date', todayDate),
      ]);

      const attendanceMap = new Map<string, { status: string; check_in_time: string | null }>();
      for (const attendance of attendancesResult.data || []) {
        attendanceMap.set(attendance.user_id, {
          status: attendance.status,
          check_in_time: attendance.check_in_time,
        });
      }

      const leaveMap = new Map<string, string>();
      for (const leave of leavesResult.data || []) {
        leaveMap.set(leave.user_id, leave.type);
      }

      const hadirUsers: TodayUserDetail[] = [];
      const izinUsers: TodayUserDetail[] = [];
      const sakitUsers: TodayUserDetail[] = [];
      const tanpaKetUsers: TodayUserDetail[] = [];

      for (const currentProfile of profilesResult.data || []) {
        const attendance = attendanceMap.get(currentProfile.id);
        const leave = leaveMap.get(currentProfile.id);

        if (attendance?.status === 'hadir') {
          hadirUsers.push({
            id: currentProfile.id,
            full_name: currentProfile.full_name,
            division: currentProfile.division,
            check_in_time: attendance.check_in_time,
          });
          continue;
        }

        if (attendance?.status === 'izin' || leave === 'izin') {
          izinUsers.push({
            id: currentProfile.id,
            full_name: currentProfile.full_name,
            division: currentProfile.division,
          });
          continue;
        }

        if (attendance?.status === 'sakit' || leave === 'sakit') {
          sakitUsers.push({
            id: currentProfile.id,
            full_name: currentProfile.full_name,
            division: currentProfile.division,
          });
          continue;
        }

        tanpaKetUsers.push({
          id: currentProfile.id,
          full_name: currentProfile.full_name,
          division: currentProfile.division,
        });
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
    } catch (error) {
      console.error('Failed to fetch pimpinan stats:', error);
    } finally {
      setPimpinanLoading(false);
    }
  }, [isPimpinan, supabase, todayDate]);

  useEffect(() => {
    if (!isPimpinan) return;

    void fetchPimpinanToday();
    const interval = setInterval(() => void fetchPimpinanToday(), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchPimpinanToday, isPimpinan]);

  if (authLoading || loading || holidayLoading) {
    return <DashboardLoading />;
  }

  const currentDateLabel = currentTime.toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Makassar',
  });

  const todayStatus = todayAttendance?.status;
  const isLeaveLocked = todayStatus === 'izin' || todayStatus === 'sakit';
  const hasCheckedIn = !!todayAttendance?.check_in_time;
  const hasCheckedOut = !!todayAttendance?.check_out_time;
  const isWeekend = isWeekendDate(todayDate);
  const isCustomHoliday = !!todayHoliday?.active;
  const holidayMode = isWeekend || isCustomHoliday;
  const todayBlockReason = getAttendanceBlockReason({ date: todayDate, holiday: todayHoliday });
  const holidayRestMessage = getHolidayRestMessage(profile?.id, todayDate);

  const getStatusBadge = () => {
    if (isPimpinan) {
      return <Badge variant="secondary">Pimpinan Sistem</Badge>;
    }

    if (holidayMode) {
      return <Badge variant="outline">Hari Libur</Badge>;
    }

    if (isLeaveLocked) {
      return <Badge variant="secondary" className="uppercase">Status Hari Ini: {todayStatus}</Badge>;
    }

    if (hasCheckedOut) {
      return (
        <Badge variant="success" className="flex items-center gap-1">
          <CheckCircle2 className="h-3 w-3" />
          Absensi Hari Ini Selesai
        </Badge>
      );
    }

    if (hasCheckedIn) {
      return (
        <Badge variant="warning" className="flex items-center gap-1">
          <CheckCircle2 className="h-3 w-3" />
          Sudah Check-in
        </Badge>
      );
    }

    return <Badge variant="destructive">Belum Absensi</Badge>;
  };

  const formatLiveClock = () => {
    return `${currentTime.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: 'Asia/Makassar',
    })} WITA`;
  };

  if (isPimpinan) {
    const realtimeCards = [
      {
        label: 'Hadir Hari Ini',
        count: pimpinanStats?.hadir ?? 0,
        icon: CheckCircle2,
        colorClass: 'text-green-600',
        bgClass: 'bg-green-100',
        users: pimpinanStats?.hadirUsers ?? [],
      },
      {
        label: 'Izin Hari Ini',
        count: pimpinanStats?.izin ?? 0,
        icon: FileText,
        colorClass: 'text-amber-600',
        bgClass: 'bg-amber-100',
        users: pimpinanStats?.izinUsers ?? [],
      },
      {
        label: 'Sakit Hari Ini',
        count: pimpinanStats?.sakit ?? 0,
        icon: Stethoscope,
        colorClass: 'text-red-600',
        bgClass: 'bg-red-100',
        users: pimpinanStats?.sakitUsers ?? [],
      },
      {
        label: 'Tanpa Keterangan',
        count: pimpinanStats?.tanpa_keterangan ?? 0,
        icon: AlertTriangle,
        colorClass: 'text-slate-600',
        bgClass: 'bg-slate-100',
        users: pimpinanStats?.tanpaKetUsers ?? [],
      },
    ];

    return (
      <div className="space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            Selamat datang, {profile?.full_name?.split(' ')[0]}! <Hand className="h-6 w-6 text-amber-500" />
          </h1>
          <p className="text-muted-foreground">{currentDateLabel}</p>
          <p className="mt-1 text-sm italic text-primary/80">{getDailyMessage('welcome')}</p>
          <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span className="font-mono">{formatLiveClock()}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold sm:text-lg">Monitoring Realtime Hari Ini</h2>
            <Badge variant="outline">Live</Badge>
          </div>
          <div className="flex items-center gap-2">
            {lastRefresh && (
              <span className="text-xs text-muted-foreground">
                Update: {lastRefresh.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' })}
              </span>
            )}
            <Button variant="outline" size="sm" onClick={() => void fetchPimpinanToday()} disabled={pimpinanLoading}>
              <RefreshCw className={`mr-1 h-4 w-4 ${pimpinanLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        <Card className="border-slate-200">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarDays className="h-5 w-5 text-primary" />
              Status Hari Ini
            </CardTitle>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/holidays">Buka Pengaturan Hari Libur</Link>
            </Button>
          </CardHeader>
          <CardContent className="grid gap-4 lg:grid-cols-[1fr_280px]">
            <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
              {holidayMode ? (
                <>
                  <p className="font-semibold text-slate-900">Absensi ditutup karena hari libur</p>
                  <p className="mt-1">{todayBlockReason}</p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-slate-900">Operasional normal</p>
                  <p className="mt-1">Hari ini bukan hari libur. Absensi tetap mengikuti jam operasional 06.00-21.00 WITA.</p>
                </>
              )}
            </div>
            <div className="rounded-2xl border p-4">
              <p className="text-sm text-muted-foreground">Catatan libur</p>
              <p className="mt-2 text-sm font-medium text-slate-900">
                {todayHoliday?.note || (isWeekend ? 'Libur akhir pekan' : 'Belum ada catatan tambahan')}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {realtimeCards.map((card) => {
            const Icon = card.icon;
            return (
              <Card
                key={card.label}
                className="cursor-pointer transition-all hover:scale-[1.01] hover:shadow-lg"
                onClick={() => setDetailModal({ title: card.label, users: card.users })}
              >
                <CardContent className="flex items-center gap-4 p-6">
                  <div className={`rounded-full p-3 ${card.bgClass}`}>
                    <Icon className={`h-6 w-6 ${card.colorClass}`} />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{card.label}</p>
                    <p className={`text-3xl font-bold ${card.colorClass}`}>{card.count}</p>
                    <p className="text-xs text-muted-foreground">orang</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Dialog open={!!detailModal} onOpenChange={() => setDetailModal(null)}>
          <DialogContent className="max-h-[80vh] max-w-md">
            <DialogHeader>
              <DialogTitle>{detailModal?.title}</DialogTitle>
            </DialogHeader>
            <div className="mt-2 max-h-[60vh] overflow-y-auto">
              {detailModal?.users.length ? (
                <div className="space-y-2">
                  {detailModal.users.map((user, index) => (
                    <div key={user.id} className="flex items-center gap-3 rounded-lg border p-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                        {index + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{user.full_name}</p>
                        <p className="text-xs text-muted-foreground">{user.division}</p>
                      </div>
                      {user.check_in_time && (
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">Check-in</p>
                          <p className="text-sm font-medium">{formatTimeShort(user.check_in_time)}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-muted-foreground">Tidak ada data</p>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
          Selamat datang, {profile?.full_name?.split(' ')[0]}! <Hand className="h-6 w-6 text-amber-500" />
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          {profile?.division} - {profile?.position}
        </p>
        <p className="mt-1 text-sm italic text-primary/80">{getDailyMessage('welcome')}</p>
        <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span className="font-mono">{formatLiveClock()}</span>
        </div>
      </div>

      {holidayMode ? (
        <Card className="overflow-hidden border-none bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 text-white shadow-xl">
          <CardContent className="grid gap-6 p-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-4">
              <Badge variant="outline" className="border-white/30 bg-white/10 text-white">
                Hari Libur
              </Badge>
              <div>
                <h2 className="text-2xl font-bold">
                  {isWeekend ? 'Absensi tidak tersedia karena akhir pekan.' : 'Absensi ditutup karena hari libur.'}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-200">
                  {todayBlockReason}
                </p>
                <p className="mt-3 rounded-2xl bg-white/10 p-4 text-sm leading-7 text-emerald-50">
                  {holidayRestMessage}
                </p>
              </div>
            </div>

            <div className="space-y-4 rounded-3xl bg-white/10 p-5 backdrop-blur">
              <div>
                <p className="text-sm text-slate-300">Keterangan hari ini</p>
                <p className="mt-2 text-lg font-semibold text-white">
                  {todayHoliday?.note || (isWeekend ? 'Libur Sabtu/Minggu' : 'Hari libur')}
                </p>
              </div>
              <div className="rounded-2xl bg-black/15 p-4">
                <p className="text-sm text-slate-300">Status absensi</p>
                <p className="mt-2 flex items-center gap-2 font-medium text-white">
                  <ShieldAlert className="h-4 w-4 text-amber-300" />
                  Tidak bisa absen pada hari libur
                </p>
              </div>
              <Button asChild variant="secondary" className="w-full">
                <Link href="/riwayat">Lihat Riwayat Absensi</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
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

            {(hasCheckedIn || hasCheckedOut) && !isLeaveLocked && (
              <div className={`mt-3 flex items-start gap-2 rounded-lg p-3 ${hasCheckedOut ? 'bg-green-50' : 'bg-amber-50'}`}>
                <Sparkles className={`mt-0.5 h-5 w-5 ${hasCheckedOut ? 'text-green-500' : 'text-amber-500'}`} />
                <p className={`text-sm ${hasCheckedOut ? 'text-green-700' : 'text-amber-700'}`}>
                  {getMotivationalMessage(hasCheckedOut ? 'checkout' : 'checkin')}
                </p>
              </div>
            )}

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
                  className="min-h-[56px] w-full py-6 text-lg transition-transform active:scale-[0.98]"
                  onClick={() => router.push('/absensi/check-in')}
                >
                  <LogIn className="mr-2 h-5 w-5" />
                  Lakukan Absensi Masuk
                </Button>
              ) : !hasCheckedOut ? (
                <Button
                  size="lg"
                  variant="secondary"
                  className="min-h-[56px] w-full py-6 text-lg transition-transform active:scale-[0.98]"
                  onClick={() => router.push('/absensi/check-out')}
                >
                  <LogOut className="mr-2 h-5 w-5" />
                  Lakukan Absensi Keluar
                </Button>
              ) : (
                <div className="rounded-lg bg-green-50 p-4 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-green-500" />
                  <p className="mt-2 font-medium text-green-700">Absensi hari ini sudah lengkap!</p>
                  <p className="mt-1 text-sm text-green-600">
                    Check-in: {formatTimeShort(todayAttendance?.check_in_time)} | Check-out: {formatTimeShort(todayAttendance?.check_out_time)}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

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
