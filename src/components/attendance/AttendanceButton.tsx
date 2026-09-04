"use client"

import { useEffect, useMemo, useState, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { useToast } from '@/hooks/use-toast';
import { LocationChecker } from './LocationChecker';
import { CameraCapture } from './CameraCapture';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { CheckCircle2, ArrowLeft, Sparkles, Clock as ClockIcon, MapPin, Camera } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatTimeShort, getTodayDateString } from '@/utils/date-formatter';
import { generateGenZMessage } from '@/utils/gen-z-messages';
import {
  AttendanceHoliday,
  formatLateDuration,
  getAttendanceBlockReason,
} from '@/utils/attendance-rules';

interface AttendanceButtonProps {
  type: 'check-in' | 'check-out';
}

type Step = 'location' | 'camera' | 'processing' | 'success';
type AttendanceType = AttendanceButtonProps['type'];

const titleByType: Record<AttendanceType, string> = {
  'check-in': 'Absensi Masuk',
  'check-out': 'Absensi Keluar',
};

const messageContextByType: Record<AttendanceType, 'check_in' | 'check_out'> = {
  'check-in': 'check_in',
  'check-out': 'check_out',
};

export function AttendanceButton({ type }: AttendanceButtonProps) {
  const [step, setStep] = useState<Step>('location');
  const [latitude, setLatitude] = useState<number>(0);
  const [longitude, setLongitude] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [holiday, setHoliday] = useState<AttendanceHoliday | null>(null);
  const [holidayLoading, setHolidayLoading] = useState(true);
  const submittedRef = useRef(false);
  const { profile } = useAuth();
  const {
    todayAttendance,
    loading: attendanceLoading,
    setOptimisticCheckIn,
    setOptimisticCheckOut,
    refetchAll,
  } = useAttendance(profile?.id);
  const { toast } = useToast();
  const router = useRouter();

  const title = titleByType[type];
  const successMessage = generateGenZMessage(messageContextByType[type]);
  const progressStep = step === 'location' ? 1 : step === 'camera' ? 2 : 3;
  const finalStepLabel = step === 'processing' ? 'Mengirim' : 'Selesai';
  const FinalStepIcon = step === 'processing' ? ClockIcon : CheckCircle2;
  const todayDate = getTodayDateString();
  const calendarBlockReason = useMemo(
    () => getAttendanceBlockReason({ date: todayDate, holiday }),
    [holiday, todayDate],
  );
  const guardReason = useMemo(() => {
    if (profile?.role === 'pimpinan_sistem') {
      return 'Pimpinan Sistem tidak wajib melakukan absensi.';
    }

    if (calendarBlockReason) return calendarBlockReason;

    if (todayAttendance?.status && ['izin', 'sakit', 'tanpa_keterangan'].includes(todayAttendance.status)) {
      return `Status absensi hari ini adalah ${todayAttendance.status}. Absensi tidak dapat dilakukan.`;
    }

    if (type === 'check-in' && todayAttendance?.check_in_time) {
      return 'Anda sudah melakukan absensi masuk hari ini.';
    }

    if (type === 'check-out' && !todayAttendance?.check_in_time) {
      return 'Lakukan absensi masuk terlebih dahulu sebelum absensi keluar.';
    }

    if (type === 'check-out' && todayAttendance?.check_out_time) {
      return 'Anda sudah melakukan absensi keluar hari ini.';
    }

    return null;
  }, [calendarBlockReason, profile?.role, todayAttendance, type]);
  const updateAttendanceByType: Record<AttendanceType, (isoTimestamp: string) => void> = {
    'check-in': setOptimisticCheckIn,
    'check-out': setOptimisticCheckOut,
  };

  useEffect(() => {
    let cancelled = false;

    const loadHoliday = async () => {
      try {
        const response = await fetch(`/api/holidays?date=${encodeURIComponent(todayDate)}`);
        const result = await response.json();
        if (!cancelled) setHoliday(result.holiday ?? null);
      } catch {
        if (!cancelled) setHoliday(null);
      } finally {
        if (!cancelled) setHolidayLoading(false);
      }
    };

    void loadHoliday();
    return () => { cancelled = true; };
  }, [todayDate]);

  const pageHeader = (
    <div className="mb-5 flex items-center gap-3">
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 rounded-full border border-white/90 bg-white/75 shadow-sm"
        onClick={() => router.push('/dashboard')}
        aria-label="Kembali ke dashboard"
      >
        <ArrowLeft className="h-5 w-5" />
      </Button>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-blue-600">Proses Absensi</p>
        <h1 className="text-xl font-bold tracking-[-0.02em] text-slate-900 sm:text-2xl">{title}</h1>
      </div>
    </div>
  );

  if (step === 'location' && (attendanceLoading || holidayLoading)) {
    return (
      <div className="mx-auto w-full max-w-2xl">
        {pageHeader}
        <Card>
          <CardContent className="flex min-h-56 flex-col items-center justify-center gap-3 py-10">
            <LoadingSpinner size={42} />
            <p className="text-sm font-medium text-slate-500">Memeriksa status absensi...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (step === 'location' && guardReason) {
    return (
      <div className="mx-auto w-full max-w-2xl">
        {pageHeader}
        <Card className="border-amber-100 bg-gradient-to-b from-white to-amber-50/70">
          <CardContent className="flex flex-col items-center gap-4 py-10 text-center sm:py-12">
            <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-amber-100 text-amber-700">
              <ClockIcon className="h-8 w-8" aria-hidden="true" />
            </div>
            <div className="w-full max-w-md">
              <h2 className="text-lg font-bold text-slate-900">Absensi tidak tersedia</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{guardReason}</p>
            </div>
            <Button className="mt-2 w-full max-w-xs rounded-2xl" onClick={() => router.push('/absensi')}>
              Lihat Status Absensi
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleLocationValid = (lat: number, lon: number) => {
    setLatitude(lat);
    setLongitude(lon);
    setStep('camera');
  };

  const handleLocationError = (error: string) => {
    toast({
      title: 'Lokasi Tidak Valid',
      description: error,
      variant: 'destructive',
    });
  };

  const handleCapture = async (imageBlob: Blob) => {
    // Prevent double submission
    if (submittedRef.current || submitting) return;
    submittedRef.current = true;
    setSubmitting(true);

    // Show processing step
    setStep('processing');

    try {
      const formData = new FormData();
      formData.append('photo', imageBlob, 'attendance.jpg');
      formData.append('latitude', latitude.toString());
      formData.append('longitude', longitude.toString());
      formData.append('userName', profile?.full_name || '');
      formData.append('userPosition', profile?.position || '');
      formData.append('type', type);

      const response = await fetch(`/api/attendance/${type}`, {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Gagal melakukan absensi');
      }

      // Optimistic update — immediately update dashboard state
      const now = new Date().toISOString();
      updateAttendanceByType[type](now);

      // Show success
      setStep('success');
      const toastByType: Record<
        AttendanceType,
        { title: string; description: string; variant: 'destructive' | 'success' }
      > = {
        'check-in': result.is_late
          ? {
              title: 'Terlambat',
              description: `Anda terlambat ${result.late_duration_text || formatLateDuration(result.late_minutes || 0)}.`,
              variant: 'destructive',
            }
          : {
              title: 'Tepat Waktu',
              description: 'Check-in Anda tercatat tepat waktu.',
              variant: 'success',
            },
        'check-out': {
          title: 'Berhasil!',
          description: successMessage,
          variant: 'success',
        },
      };

      toast(toastByType[type]);

      // Refetch actual data from server in background
      refetchAll();

      // Auto-navigate to dashboard after 2.5 seconds
      setTimeout(() => {
        router.push('/dashboard');
      }, 2500);
    } catch (err) {
      // Rollback: show error and return to camera
      submittedRef.current = false;
      setSubmitting(false);
      setStep('camera');
      toast({
        title: 'Gagal',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
        variant: 'destructive',
      });
    }
  };

  const handleCameraCancel = () => {
    setStep('location');
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      {pageHeader}

      <ol className="mb-5 grid grid-cols-3 gap-2" aria-label="Tahapan absensi">
        {[
          { label: 'Lokasi', icon: MapPin, value: 1 },
          { label: 'Foto', icon: Camera, value: 2 },
          { label: finalStepLabel, icon: FinalStepIcon, value: 3 },
        ].map(({ label, icon: Icon, value }) => {
          const active = progressStep >= value;
          return (
            <li
              key={label}
              aria-current={progressStep === value ? 'step' : undefined}
              className={`flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border px-2 text-xs font-semibold transition-colors ${active ? 'border-blue-100 bg-blue-50 text-blue-700' : 'border-white/80 bg-white/55 text-slate-400'}`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </li>
          );
        })}
      </ol>

      {step === 'location' && (
        <LocationChecker
          onLocationValid={handleLocationValid}
          onError={handleLocationError}
        />
      )}

      {step === 'camera' && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-slate-100 bg-white/55 pb-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-600">Langkah 2 dari 2</p>
            <CardTitle className="text-lg">Ambil Foto Selfie</CardTitle>
          </CardHeader>
          <CardContent className="pt-5 sm:pt-6">
            <CameraCapture
              onCapture={handleCapture}
              onCancel={handleCameraCancel}
              userName={profile?.full_name || ''}
              userPosition={profile?.position || ''}
              userDivision={profile?.division || ''}
              latitude={latitude}
              longitude={longitude}
              attendanceType={type}
            />
          </CardContent>
        </Card>
      )}

      {step === 'processing' && (
        <Card className="overflow-hidden">
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <div className="rounded-[24px] bg-blue-50 p-5 shadow-inner">
              <LoadingSpinner size={46} />
            </div>
            <div className="w-full text-center">
              <p className="font-bold text-slate-900">Memproses Absensi...</p>
              <p className="mt-1 text-sm text-slate-500">
                Mengupload foto dan menyimpan data absensi
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 'success' && (
        <Card className="overflow-hidden border-green-100 bg-gradient-to-b from-white to-green-50/60">
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <div className="rounded-full bg-green-100 p-4 shadow-[0_14px_35px_rgba(34,197,94,0.2)]">
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            </div>
            <div className="w-full text-center">
              <h3 className="text-xl font-bold text-green-700">{title} Berhasil!</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Data absensi Anda telah dicatat dengan sukses
              </p>
              <p className="mt-1 text-sm font-medium text-green-600 flex items-center gap-1">
                <ClockIcon className="h-4 w-4" /> Waktu: {formatTimeShort(new Date().toISOString())}
              </p>
            </div>
            <div className="flex w-full max-w-sm items-start gap-2 rounded-2xl border border-amber-100 bg-amber-50 p-4">
              <Sparkles className="h-5 w-5 mt-0.5 text-amber-500" />
              <p className="text-sm text-amber-700">
                {successMessage}
              </p>
            </div>
            <Button onClick={() => router.push('/dashboard')} className="mt-4 h-12 w-full max-w-sm rounded-2xl">
              Kembali ke Dashboard
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
