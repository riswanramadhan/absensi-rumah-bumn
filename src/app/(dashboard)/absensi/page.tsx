"use client"

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LogIn, LogOut, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { formatTimeShort, getTodayDateString } from '@/utils/date-formatter';
import { getDailyMessage } from '@/utils/gen-z-messages';
import { AttendanceHoliday, formatLateDuration, getAttendanceBlockReason } from '@/utils/attendance-rules';

export default function AbsensiPage() {
  const router = useRouter();
  const { profile, loading: authLoading } = useAuth();
  const { todayAttendance, loading } = useAttendance(profile?.id);
  const [holiday, setHoliday] = useState<AttendanceHoliday | null>(null);
  const [holidayLoading, setHolidayLoading] = useState(true);

  const attendanceStatus = todayAttendance?.status;
  const isLeaveLocked = attendanceStatus === 'izin' || attendanceStatus === 'sakit';
  const hasCheckedIn = !!todayAttendance?.check_in_time;
  const hasCheckedOut = !!todayAttendance?.check_out_time;
  const isComplete = hasCheckedIn && hasCheckedOut;
  const isPimpinan = profile?.role === 'pimpinan_sistem';
  const todayDate = getTodayDateString();
  const blockReason = useMemo(
    () => getAttendanceBlockReason({ date: todayDate, holiday }),
    [holiday, todayDate]
  );
  const attendanceDisabled = !!blockReason;

  useEffect(() => {
    if (
      authLoading ||
      loading ||
      holidayLoading ||
      isPimpinan ||
      isLeaveLocked ||
      attendanceDisabled ||
      !hasCheckedIn ||
      hasCheckedOut
    ) {
      return;
    }

    router.replace('/absensi/check-out');
  }, [
    attendanceDisabled,
    authLoading,
    hasCheckedIn,
    hasCheckedOut,
    holidayLoading,
    isLeaveLocked,
    isPimpinan,
    loading,
    router,
  ]);

  useEffect(() => {
    let cancelled = false;

    const loadHoliday = async () => {
      try {
        const response = await fetch(`/api/holidays?date=${encodeURIComponent(todayDate)}`);
        const result = await response.json();
        if (!cancelled) {
          setHoliday(result.holiday ?? null);
        }
      } catch {
        if (!cancelled) {
          setHoliday(null);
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

  if (authLoading || loading || holidayLoading) {
    return (
      <div className="space-y-5">
        <div className="h-8 w-36 animate-pulse rounded-xl bg-slate-200/80" />
        <div className="flex min-h-64 items-center justify-center rounded-[24px] border border-white/80 bg-white/70">
          <Clock className="h-7 w-7 animate-spin text-blue-500" aria-label="Memuat absensi" />
        </div>
      </div>
    );
  }

  if (isPimpinan) {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-blue-600">Aktivitas Hari Ini</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Absensi</h1>
        </div>
        <Card className="border-blue-100 bg-gradient-to-b from-white to-blue-50/60">
          <CardContent className="flex flex-col items-center gap-4 py-12 px-6">
            <div className="rounded-[22px] bg-blue-100 p-4 text-blue-600"><Sparkles className="h-9 w-9" /></div>
            <p className="text-center font-semibold text-blue-800">Pimpinan Sistem tidak wajib melakukan absensi</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-blue-600">Aktivitas Hari Ini</p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-slate-900 sm:text-3xl">Absensi</h1>
          <p className="mt-1 text-sm text-slate-500">Pilih jenis absensi yang ingin dilakukan</p>
        </div>
        {isLeaveLocked && <Badge variant="secondary">Status hari ini: {attendanceStatus}</Badge>}
        {attendanceDisabled && <Badge variant="outline">Absensi Ditutup</Badge>}
        {!attendanceDisabled && !isLeaveLocked && isComplete && <Badge variant="success" className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Lengkap</Badge>}
        {!isLeaveLocked && hasCheckedIn && !hasCheckedOut && <Badge variant="warning">Sudah Check-in</Badge>}
        {!attendanceDisabled && !isLeaveLocked && !hasCheckedIn && <Badge variant="destructive">Belum Absensi</Badge>}
      </div>

      {/* Status info bar */}
      {attendanceDisabled && (
        <Card className="border-slate-200 bg-slate-50/90">
          <CardContent className="py-4 text-sm leading-5 text-slate-700">
            {blockReason}
          </CardContent>
        </Card>
      )}

      {isLeaveLocked && (
        <Card className="border-amber-200 bg-amber-50/90">
          <CardContent className="py-4 text-sm leading-5 text-amber-800">
            Hari ini Anda tercatat <strong>{attendanceStatus}</strong>. Absensi masuk dan keluar tidak tersedia.
          </CardContent>
        </Card>
      )}

      {hasCheckedIn && !isLeaveLocked && (
        <Card className="border-green-100 bg-green-50/70">
          <CardContent className="flex items-center gap-4 py-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-green-100"><CheckCircle2 className="h-5 w-5 text-green-600" /></div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <span>
                <span className="text-muted-foreground">Check-in:</span>{' '}
                <strong>{formatTimeShort(todayAttendance?.check_in_time)}</strong>
              </span>
              {hasCheckedOut && (
                <span>
                  <span className="text-muted-foreground">Check-out:</span>{' '}
                  <strong>{formatTimeShort(todayAttendance?.check_out_time)}</strong>
                </span>
              )}
              {todayAttendance?.is_late !== null && todayAttendance?.is_late !== undefined && (
                <span>
                  <span className="text-muted-foreground">Status:</span>{' '}
                  <strong>{todayAttendance.is_late ? `Terlambat ${formatLateDuration(todayAttendance.late_minutes || 0)}` : 'Tepat waktu'}</strong>
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
        <Card className={`overflow-hidden transition-all duration-300 ${hasCheckedIn || isLeaveLocked || attendanceDisabled ? 'opacity-60' : 'hover:-translate-y-1 hover:border-green-100 hover:shadow-[0_18px_45px_rgba(15,23,42,0.1)]'}`}>
          <CardHeader className="bg-gradient-to-b from-green-50/90 to-transparent pb-4">
            <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] shadow-inner ${hasCheckedIn ? 'bg-green-100' : 'bg-white text-green-600'}`}>
              {hasCheckedIn ? (
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              ) : (
                <LogIn className="h-8 w-8 text-green-600" />
              )}
            </div>
          </CardHeader>
          <CardContent className="text-center">
            <CardTitle className="mb-2">Absensi Masuk</CardTitle>
            <p className="mb-5 min-h-10 text-sm leading-5 text-slate-500">
              {hasCheckedIn
                ? `Sudah check-in pukul ${formatTimeShort(todayAttendance?.check_in_time)}`
                : isLeaveLocked
                  ? `Hari ini tercatat ${attendanceStatus}. Check-in dinonaktifkan.`
                  : attendanceDisabled
                    ? blockReason
                    : 'Lakukan absensi masuk dengan verifikasi lokasi dan foto'}
            </p>
            <Button
              className="min-h-12 w-full rounded-2xl bg-green-600 shadow-[0_8px_20px_rgba(22,163,74,0.2)] hover:bg-green-700"
              disabled={hasCheckedIn || isLeaveLocked || attendanceDisabled}
              onClick={() => router.push('/absensi/check-in')}
            >
              {hasCheckedIn
                ? <><CheckCircle2 className="mr-2 h-4 w-4" /> Sudah Check-in</>
                : isLeaveLocked
                  ? 'Tidak Tersedia'
                  : attendanceDisabled
                  ? 'Tidak Tersedia'
                  : 'Mulai Check-in'}
            </Button>
          </CardContent>
        </Card>

        <Card className={`overflow-hidden transition-all duration-300 ${!hasCheckedIn || hasCheckedOut || isLeaveLocked || attendanceDisabled ? 'opacity-60' : 'hover:-translate-y-1 hover:border-blue-100 hover:shadow-[0_18px_45px_rgba(15,23,42,0.1)]'}`}>
          <CardHeader className="bg-gradient-to-b from-blue-50/90 to-transparent pb-4">
            <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] shadow-inner ${hasCheckedOut ? 'bg-green-100' : 'bg-white text-blue-600'}`}>
              {hasCheckedOut ? (
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              ) : (
                <LogOut className="h-8 w-8 text-blue-600" />
              )}
            </div>
          </CardHeader>
          <CardContent className="text-center">
            <CardTitle className="mb-2">Absensi Keluar</CardTitle>
            <p className="mb-5 min-h-10 text-sm leading-5 text-slate-500">
              {hasCheckedOut
                ? `Sudah check-out pukul ${formatTimeShort(todayAttendance?.check_out_time)}`
                : isLeaveLocked
                  ? `Hari ini tercatat ${attendanceStatus}. Check-out dinonaktifkan.`
                : attendanceDisabled
                  ? blockReason
                : !hasCheckedIn
                  ? 'Check-in terlebih dahulu sebelum check-out'
                  : 'Lakukan absensi keluar dengan verifikasi lokasi dan foto'}
            </p>
            <Button
              variant="secondary"
              className="min-h-12 w-full rounded-2xl"
              disabled={!hasCheckedIn || hasCheckedOut || isLeaveLocked || attendanceDisabled}
              onClick={() => router.push('/absensi/check-out')}
            >
              {hasCheckedOut
                ? <><CheckCircle2 className="mr-2 h-4 w-4" /> Sudah Check-out</>
                : isLeaveLocked
                  ? 'Tidak Tersedia'
                  : attendanceDisabled
                    ? 'Tidak Tersedia'
                  : !hasCheckedIn
                    ? 'Check-in Dulu'
                    : 'Mulai Check-out'}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Motivational message when complete */}
      {isComplete && (
        <Card className="border-green-100 bg-green-50/80">
          <CardContent className="flex items-center gap-3 py-4">
            <Sparkles className="h-6 w-6 text-green-500 shrink-0" />
            <p className="text-sm text-green-700">
              {getDailyMessage('attendance_complete')}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
