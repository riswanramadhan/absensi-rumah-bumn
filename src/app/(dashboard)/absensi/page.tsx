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
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Absensi</h1>
        <div className="flex items-center justify-center py-12">
          <Clock className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (isPimpinan) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Absensi</h1>
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 px-6">
            <Sparkles className="h-10 w-10 text-blue-500" />
            <p className="font-medium text-blue-700">Pimpinan Sistem tidak wajib melakukan absensi</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Absensi</h1>
          <p className="text-sm text-muted-foreground sm:text-base">Pilih jenis absensi yang ingin dilakukan</p>
        </div>
        {isLeaveLocked && <Badge variant="secondary">Status hari ini: {attendanceStatus}</Badge>}
        {attendanceDisabled && <Badge variant="outline">Absensi Ditutup</Badge>}
        {!attendanceDisabled && !isLeaveLocked && isComplete && <Badge variant="success" className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Lengkap</Badge>}
        {!isLeaveLocked && hasCheckedIn && !hasCheckedOut && <Badge variant="warning">Sudah Check-in</Badge>}
        {!attendanceDisabled && !isLeaveLocked && !hasCheckedIn && <Badge variant="destructive">Belum Absensi</Badge>}
      </div>

      {/* Status info bar */}
      {attendanceDisabled && (
        <Card className="border-l-4 border-l-slate-500 bg-slate-50">
          <CardContent className="py-3 text-sm text-slate-700">
            {blockReason}
          </CardContent>
        </Card>
      )}

      {isLeaveLocked && (
        <Card className="border-l-4 border-l-amber-500 bg-amber-50">
          <CardContent className="py-3 text-sm text-amber-800">
            Hari ini Anda tercatat <strong>{attendanceStatus}</strong>. Absensi masuk dan keluar tidak tersedia.
          </CardContent>
        </Card>
      )}

      {hasCheckedIn && !isLeaveLocked && (
        <Card className="border-l-4 border-l-green-500">
          <CardContent className="flex items-center gap-4 py-3">
            <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0" />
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

      <div className="grid gap-6 sm:grid-cols-2">
        <Card className={`transition-all ${hasCheckedIn || isLeaveLocked || attendanceDisabled ? 'opacity-60' : 'cursor-pointer hover:shadow-lg hover:border-primary'}`}>
          <CardHeader>
            <div className={`mx-auto rounded-full p-4 ${hasCheckedIn ? 'bg-green-100' : 'bg-green-50'}`}>
              {hasCheckedIn ? (
                <CheckCircle2 className="h-10 w-10 text-green-600" />
              ) : (
                <LogIn className="h-10 w-10 text-green-600" />
              )}
            </div>
          </CardHeader>
          <CardContent className="text-center">
            <CardTitle className="mb-2">Absensi Masuk</CardTitle>
            <p className="text-sm text-muted-foreground mb-4">
              {hasCheckedIn
                ? `Sudah check-in pukul ${formatTimeShort(todayAttendance?.check_in_time)}`
                : isLeaveLocked
                  ? `Hari ini tercatat ${attendanceStatus}. Check-in dinonaktifkan.`
                  : attendanceDisabled
                    ? blockReason
                    : 'Lakukan absensi masuk dengan verifikasi lokasi dan foto'}
            </p>
            <Button
              className="w-full min-h-[48px] active:scale-[0.98] transition-transform"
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

        <Card className={`transition-all ${!hasCheckedIn || hasCheckedOut || isLeaveLocked || attendanceDisabled ? 'opacity-60' : 'cursor-pointer hover:shadow-lg hover:border-secondary'}`}>
          <CardHeader>
            <div className={`mx-auto rounded-full p-4 ${hasCheckedOut ? 'bg-green-100' : 'bg-blue-50'}`}>
              {hasCheckedOut ? (
                <CheckCircle2 className="h-10 w-10 text-green-600" />
              ) : (
                <LogOut className="h-10 w-10 text-blue-600" />
              )}
            </div>
          </CardHeader>
          <CardContent className="text-center">
            <CardTitle className="mb-2">Absensi Keluar</CardTitle>
            <p className="text-sm text-muted-foreground mb-4">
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
              className="w-full min-h-[48px] active:scale-[0.98] transition-transform"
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
        <Card className="border-green-200 bg-green-50">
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
