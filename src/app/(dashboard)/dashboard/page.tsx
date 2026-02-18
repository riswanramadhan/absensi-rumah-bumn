"use client"

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatTimeShort } from '@/utils/date-formatter';
import { getDailyMessage } from '@/utils/gen-z-messages';
import DashboardLoading from './loading';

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
  // Use today's date as seed for consistent message per day
  const today = new Date();
  const dayIndex = (today.getFullYear() * 366 + today.getMonth() * 31 + today.getDate()) % messages.length;
  return messages[dayIndex];
}

export default function DashboardPage() {
  const { profile, loading: authLoading } = useAuth();
  const { todayAttendance, stats, loading, fetchAttendances } = useAttendance(profile?.id);
  const router = useRouter();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Live clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Today's attendance is auto-fetched by the hook.
  // We only need to fetch monthly stats here.
  useEffect(() => {
    if (profile?.id) {
      fetchAttendances();
    }
  }, [profile?.id, fetchAttendances]);

  if (authLoading || loading) return <DashboardLoading />;

  const hasCheckedIn = !!todayAttendance?.check_in_time;
  const hasCheckedOut = !!todayAttendance?.check_out_time;
  const isAdmin = profile?.role === 'administrator_sistem';
  const isPimpinan = profile?.role === 'pimpinan_sistem';

  const getStatusBadge = () => {
    if (isPimpinan) return <Badge variant="secondary">Pimpinan Sistem</Badge>;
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

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          Selamat datang, {profile?.full_name?.split(' ')[0]}! <Hand className="h-6 w-6 text-amber-500" />
        </h1>
        <p className="text-muted-foreground">
          {profile?.division} - {profile?.position}
        </p>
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
          {/* Pimpinan doesn't need attendance */}
          {isPimpinan ? (
            <div className="rounded-lg bg-blue-50 p-4 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-blue-500" />
              <p className="mt-2 font-medium text-blue-700">
                Pimpinan Sistem tidak wajib melakukan absensi
              </p>
              <p className="text-sm text-blue-600 mt-1">
                Gunakan panel admin untuk monitoring dan pengelolaan
              </p>
            </div>
          ) : (
            <>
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

              {/* Motivational Message */}
              {(hasCheckedIn || hasCheckedOut) && (
                <div className={`mt-3 rounded-lg p-3 flex items-start gap-2 ${hasCheckedOut ? 'bg-green-50' : 'bg-amber-50'}`}>
                  <Sparkles className={`h-5 w-5 mt-0.5 ${hasCheckedOut ? 'text-green-500' : 'text-amber-500'}`} />
                  <p className={`text-sm ${hasCheckedOut ? 'text-green-700' : 'text-amber-700'}`}>
                    {getMotivationalMessage(hasCheckedOut ? 'checkout' : 'checkin')}
                  </p>
                </div>
              )}

              {/* CTA Button */}
              <div className="mt-4">
                {!hasCheckedIn ? (
                  <Button
                    size="lg"
                    className="w-full text-lg py-6"
                    onClick={() => router.push('/absensi/check-in')}
                  >
                    <LogIn className="mr-2 h-5 w-5" />
                    Lakukan Absensi Masuk
                  </Button>
                ) : !hasCheckedOut ? (
                  <Button
                    size="lg"
                    variant="secondary"
                    className="w-full text-lg py-6"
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
            </>
          )}
        </CardContent>
      </Card>

      {/* Monthly Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-green-100 p-3">
              <Calendar className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Hadir</p>
              <p className="text-3xl font-bold text-green-600">{stats.total_hadir}</p>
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
