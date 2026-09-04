"use client"

import { useGeolocation } from '@/hooks/useGeolocation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, CheckCircle2, XCircle, Loader2, FlaskConical } from 'lucide-react';
import { OFFICE_LOCATION } from '@/utils/gps-validator';
import { TESTING_MODE } from '@/lib/constants';

interface LocationCheckerProps {
  onLocationValid: (latitude: number, longitude: number) => void;
  onError: (error: string) => void;
}

export function LocationChecker({ onLocationValid, onError }: LocationCheckerProps) {
  const { position, isValid, distance, error, loading, checkLocation } = useGeolocation();
  const isIOSSafari =
    typeof navigator !== 'undefined' &&
    (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

  const handleCheck = async () => {
    try {
      const result = await checkLocation();
      if (result.valid && result.position) {
        onLocationValid(result.position.latitude, result.position.longitude);
      } else {
        onError(
          `Anda berada ${result.distance}m dari kantor Rumah BUMN Makassar. Maksimal jarak yang diizinkan adalah ${OFFICE_LOCATION.radius}m.`,
        );
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mendapatkan lokasi');
    }
  };

  return (
    <Card className="w-full overflow-hidden">
      <CardContent className="p-5 sm:p-7">
        <div className="flex w-full flex-col items-center gap-5">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-[26px] bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-[0_18px_38px_rgba(37,99,235,0.3)]">
            <span className="absolute inset-1 rounded-[22px] bg-gradient-to-b from-white/20 to-transparent" aria-hidden="true" />
            <MapPin className="relative h-9 w-9" aria-hidden="true" />
          </div>

          <div className="w-full max-w-sm text-center">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-600">Langkah 1 dari 2</p>
            <h3 className="mt-1 text-xl font-bold tracking-tight text-slate-900">Verifikasi Lokasi</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Pastikan Anda berada di area Rumah BUMN Makassar (radius {OFFICE_LOCATION.radius}m)
            </p>
          </div>

          {TESTING_MODE && (
            <Badge variant="outline" className="max-w-full gap-1.5 border-amber-300 bg-amber-50 px-3 py-1 text-center text-amber-700">
              <FlaskConical className="h-3 w-3 shrink-0" />
              TGPS validation Improtant
            </Badge>
          )}

          {position && (
            <div className="w-full rounded-2xl border border-slate-200/80 bg-slate-50/90 p-4 text-sm">
              <div className="flex min-w-0 items-start gap-2">
                {isValid ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                )}
                <span className="min-w-0 break-words">
                  Jarak dari kantor: <strong>{distance}m</strong>
                </span>
              </div>
              <p className="mt-1 break-words text-xs text-muted-foreground">
                Koordinat: {position.latitude.toFixed(6)}, {position.longitude.toFixed(6)}
                {' '}(Akurasi: {Math.round(position.accuracy)}m)
              </p>
            </div>
          )}

          {error && (
            <div className="w-full rounded-2xl border border-red-100 bg-red-50 p-4 text-sm leading-5 text-red-700" role="alert">
              <p className="break-words">{error}</p>
              {isIOSSafari && (
                <p className="mt-2 text-xs text-red-700">
                  Tips iOS Safari: pastikan Location Services aktif, Safari diizinkan akses lokasi (While Using App), dan nyalakan Precise Location.
                </p>
              )}
            </div>
          )}

          <Button onClick={handleCheck} disabled={loading} className="h-12 w-full rounded-2xl">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Memeriksa lokasi...
              </>
            ) : (
              <>
                <MapPin className="mr-2 h-4 w-4" />
                {position ? 'Periksa Ulang Lokasi' : 'Periksa Lokasi'}
              </>
            )}
          </Button>
          <p className="-mt-1 w-full text-center text-[11px] leading-4 text-slate-400">
            Lokasi hanya digunakan untuk memvalidasi area absensi.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
