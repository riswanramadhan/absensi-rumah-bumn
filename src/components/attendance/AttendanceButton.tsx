"use client"

import { useState, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { useToast } from '@/hooks/use-toast';
import { LocationChecker } from './LocationChecker';
import { CameraCapture } from './CameraCapture';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { CheckCircle2, ArrowLeft, Sparkles, Clock as ClockIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatTimeShort } from '@/utils/date-formatter';
import { generateGenZMessage } from '@/utils/gen-z-messages';
import { formatLateDuration } from '@/utils/attendance-rules';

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
  const submittedRef = useRef(false);
  const { profile } = useAuth();
  const { setOptimisticCheckIn, setOptimisticCheckOut, refetchAll } = useAttendance(profile?.id);
  const { toast } = useToast();
  const router = useRouter();

  const title = titleByType[type];
  const successMessage = generateGenZMessage(messageContextByType[type]);
  const updateAttendanceByType: Record<AttendanceType, (isoTimestamp: string) => void> = {
    'check-in': setOptimisticCheckIn,
    'check-out': setOptimisticCheckOut,
  };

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
    <div className="mx-auto max-w-lg">
      <div className="mb-4 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push('/dashboard')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-bold">{title}</h1>
      </div>

      {step === 'location' && (
        <LocationChecker
          onLocationValid={handleLocationValid}
          onError={handleLocationError}
        />
      )}

      {step === 'camera' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ambil Foto Selfie</CardTitle>
          </CardHeader>
          <CardContent>
            <CameraCapture
              onCapture={handleCapture}
              onCancel={handleCameraCancel}
              userName={profile?.full_name || ''}
              userPosition={profile?.position || ''}
              latitude={latitude}
              longitude={longitude}
              attendanceType={type}
            />
          </CardContent>
        </Card>
      )}

      {step === 'processing' && (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <LoadingSpinner size={48} />
            <div className="text-center">
              <p className="font-semibold">Memproses Absensi...</p>
              <p className="text-sm text-muted-foreground">
                Mengupload foto dan menyimpan data absensi
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 'success' && (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <div className="rounded-full bg-green-100 p-4">
              <CheckCircle2 className="h-12 w-12 text-green-500" />
            </div>
            <div className="text-center">
              <h3 className="text-xl font-bold text-green-700">{title} Berhasil!</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Data absensi Anda telah dicatat dengan sukses
              </p>
              <p className="mt-1 text-sm font-medium text-green-600 flex items-center gap-1">
                <ClockIcon className="h-4 w-4" /> Waktu: {formatTimeShort(new Date().toISOString())}
              </p>
            </div>
            <div className="rounded-lg bg-amber-50 p-3 flex items-start gap-2 w-full max-w-sm">
              <Sparkles className="h-5 w-5 mt-0.5 text-amber-500" />
              <p className="text-sm text-amber-700">
                {successMessage}
              </p>
            </div>
            <Button onClick={() => router.push('/dashboard')} className="mt-4">
              Kembali ke Dashboard
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
