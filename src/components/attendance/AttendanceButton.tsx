"use client"

import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { LocationChecker } from './LocationChecker';
import { CameraCapture } from './CameraCapture';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/shared/LoadingSpinner';
import { CheckCircle2, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface AttendanceButtonProps {
  type: 'check-in' | 'check-out';
}

type Step = 'location' | 'camera' | 'processing' | 'success';

export function AttendanceButton({ type }: AttendanceButtonProps) {
  const [step, setStep] = useState<Step>('location');
  const [latitude, setLatitude] = useState<number>(0);
  const [longitude, setLongitude] = useState<number>(0);
  const { profile } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const title = type === 'check-in' ? 'Absensi Masuk' : 'Absensi Keluar';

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
    // Optimistic UI: show success immediately
    setStep('success');
    toast({
      title: 'Berhasil!',
      description: `${title} berhasil dicatat.`,
      variant: 'success' as 'default',
    });

    // Process upload in background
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
    } catch (err) {
      // Rollback: show error and return to camera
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
                Mengkompresi foto dan menambahkan watermark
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
