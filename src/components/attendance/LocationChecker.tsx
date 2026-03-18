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
          `Anda berada ${result.distance}m dari kantor Rumah BUMN Makassar. Maksimal jarak yang diizinkan adalah ${OFFICE_LOCATION.radius}m.`
        );
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal mendapatkan lokasi');
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex flex-col items-center gap-4">
          <div className="rounded-full bg-blue-50 p-4">
            <MapPin className="h-8 w-8 text-primary" />
          </div>

          <div className="text-center">
            <h3 className="text-lg font-semibold">Verifikasi Lokasi</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Pastikan Anda berada di area Rumah BUMN Makassar (radius {OFFICE_LOCATION.radius}m)
            </p>
          </div>

          {TESTING_MODE && (
            <Badge variant="outline" className="border-amber-500 text-amber-600 gap-1.5">
              <FlaskConical className="h-3 w-3" />
              Testing Mode — GPS validation bypassed
            </Badge>
          )}

          {position && (
            <div className="w-full rounded-lg bg-muted p-3 text-sm">
              <div className="flex items-center gap-2">
                {isValid ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
                <span>
                  Jarak dari kantor: <strong>{distance}m</strong>
                  {TESTING_MODE && distance > 200 && (
                    <span className="ml-1 text-amber-600">(bypassed)</span>
                  )}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Koordinat: {position.latitude.toFixed(6)}, {position.longitude.toFixed(6)}
                {' '}(Akurasi: {Math.round(position.accuracy)}m)
              </p>
            </div>
          )}

          {error && (
            <div className="w-full rounded-lg bg-red-50 p-3 text-sm text-red-600">
              <p>{error}</p>
              {isIOSSafari && (
                <p className="mt-2 text-xs text-red-700">
                  Tips iOS Safari: pastikan Location Services aktif, Safari diizinkan akses lokasi (While Using App), dan nyalakan Precise Location.
                </p>
              )}
            </div>
          )}

          <Button onClick={handleCheck} disabled={loading} className="w-full">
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
        </div>
      </CardContent>
    </Card>
  );
}
