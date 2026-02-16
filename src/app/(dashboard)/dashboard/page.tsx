"use client"

import { useEffect } from 'react';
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
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatTimeShort } from '@/utils/date-formatter';
import DashboardLoading from './loading';

export default function DashboardPage() {
  const { profile, loading: authLoading } = useAuth();
  const { todayAttendance, stats, loading, fetchTodayAttendance, fetchAttendances } = useAttendance(profile?.id);
  const router = useRouter();

  useEffect(() => {
    if (profile?.id) {
      // Fetch both in parallel
      Promise.all([fetchTodayAttendance(), fetchAttendances()]);
    }
  }, [profile?.id, fetchTodayAttendance, fetchAttendances]);

  if (authLoading || loading) return <DashboardLoading />;

  const hasCheckedIn = !!todayAttendance?.check_in_time;
  const hasCheckedOut = !!todayAttendance?.check_out_time;

  const getStatusBadge = () => {
    if (hasCheckedOut) return <Badge variant="success">Sudah Check-out</Badge>;
    if (hasCheckedIn) return <Badge variant="warning">Sudah Check-in</Badge>;
    return <Badge variant="destructive">Belum Absensi</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold">
          Selamat datang, {profile?.full_name?.split(' ')[0]}! 👋
        </h1>
        <p className="text-muted-foreground">
          {profile?.division} - {profile?.position}
        </p>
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
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Monthly Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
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
              <p className="text  -sm text-muted-foreground">Izin</p>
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
