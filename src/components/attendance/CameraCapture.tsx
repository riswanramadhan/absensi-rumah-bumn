"use client"

import { useRef, useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, Check, FlipHorizontal2, Loader2, RotateCcw } from 'lucide-react';
import { reverseGeocode } from '@/utils/reverse-geocode';

type CameraFacingMode = 'user' | 'environment';
type CaptureType = 'check-in' | 'check-out' | 'leave-proof';

interface CameraCaptureProps {
  onCapture: (imageBlob: Blob) => void;
  onCancel: () => void;
  userName?: string;
  userPosition?: string;
  latitude?: number;
  longitude?: number;
  attendanceType?: CaptureType;
}

function formatDate(date: Date): string {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }) + ' WITA';
}

function getFacingKeywords(mode: CameraFacingMode): string[] {
  return mode === 'environment'
    ? ['back', 'rear', 'environment', 'belakang']
    : ['front', 'user', 'facetime', 'depan'];
}

async function getPreferredDeviceId(mode: CameraFacingMode): Promise<string | null> {
  if (!navigator.mediaDevices?.enumerateDevices) {
    return null;
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoInputs = devices.filter((device) => device.kind === 'videoinput');
    const preferredKeywords = getFacingKeywords(mode);

    const preferredDevice = videoInputs.find((device) => {
      const label = device.label.toLowerCase();
      return preferredKeywords.some((keyword) => label.includes(keyword));
    });

    return preferredDevice?.deviceId || null;
  } catch {
    return null;
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getCaptureMeta(captureType: CaptureType): { label: string; bannerColor: string } {
  if (captureType === 'check-out') {
    return { label: 'ABSENSI KELUAR', bannerColor: 'rgba(220, 38, 38, 0.85)' };
  }

  if (captureType === 'leave-proof') {
    return { label: 'BUKTI IZIN', bannerColor: 'rgba(37, 99, 235, 0.85)' };
  }

  return { label: 'ABSENSI MASUK', bannerColor: 'rgba(22, 163, 74, 0.85)' };
}

function drawWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  info: { userName: string; userPosition: string; latitude: number; longitude: number; captureType: CaptureType; locationName?: string },
) {
  const now = new Date();
  const dateStr = formatDate(now);
  const timeStr = formatTime(now);
  const locationStr = info.locationName || 'Lokasi terdekat belum ditemukan';
  const captureMeta = getCaptureMeta(info.captureType);

  // ---- TOP STATUS BANNER (positioned at top to avoid face overlap) ----
  const bannerScale = Math.max(width / 960, 0.7);
  const bannerFontSize = Math.round(28 * bannerScale);
  const bannerPaddingX = Math.round(24 * bannerScale);
  const bannerPaddingY = Math.round(14 * bannerScale);

  ctx.font = `bold ${bannerFontSize}px Arial, sans-serif`;
  const bannerTextWidth = ctx.measureText(captureMeta.label).width;
  const bannerBoxWidth = bannerTextWidth + bannerPaddingX * 2;
  const bannerBoxHeight = bannerFontSize + bannerPaddingY * 2;
  const bannerX = (width - bannerBoxWidth) / 2;
  const bannerY = Math.round(16 * bannerScale);

  // Draw banner background
  const bannerRadius = Math.round(12 * bannerScale);
  ctx.fillStyle = captureMeta.bannerColor;
  ctx.beginPath();
  ctx.moveTo(bannerX + bannerRadius, bannerY);
  ctx.lineTo(bannerX + bannerBoxWidth - bannerRadius, bannerY);
  ctx.quadraticCurveTo(bannerX + bannerBoxWidth, bannerY, bannerX + bannerBoxWidth, bannerY + bannerRadius);
  ctx.lineTo(bannerX + bannerBoxWidth, bannerY + bannerBoxHeight - bannerRadius);
  ctx.quadraticCurveTo(bannerX + bannerBoxWidth, bannerY + bannerBoxHeight, bannerX + bannerBoxWidth - bannerRadius, bannerY + bannerBoxHeight);
  ctx.lineTo(bannerX + bannerRadius, bannerY + bannerBoxHeight);
  ctx.quadraticCurveTo(bannerX, bannerY + bannerBoxHeight, bannerX, bannerY + bannerBoxHeight - bannerRadius);
  ctx.lineTo(bannerX, bannerY + bannerRadius);
  ctx.quadraticCurveTo(bannerX, bannerY, bannerX + bannerRadius, bannerY);
  ctx.closePath();
  ctx.fill();

  // Banner text
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(captureMeta.label, width / 2, bannerY + bannerBoxHeight / 2);
  ctx.textAlign = 'left';

  // ---- BOTTOM INFO PANEL (positioned at bottom-left to avoid face overlap) ----
  const scale = Math.max(width / 960, 0.7);
  const fontSize = Math.round(22 * scale);
  const fontSizeLg = Math.round(28 * scale);
  const fontSizeBrand = Math.round(22 * scale);
  const padding = Math.round(20 * scale);
  const lineHeight = Math.round(36 * scale);
  ctx.font = `${fontSize}px Arial, sans-serif`;
  const locationLines = wrapText(ctx, `[Lokasi] ${locationStr}`, Math.min(Math.round(620 * scale), width - 20) - padding * 2);
  const lines = 5 + locationLines.length;
  const boxHeight = lineHeight * lines + padding * 2;
  const boxWidth = Math.min(Math.round(620 * scale), width - 20);

  const x = 10;
  const y = height - boxHeight - 10;

  // Semi-transparent background
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  const radius = Math.round(12 * scale);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + boxWidth - radius, y);
  ctx.quadraticCurveTo(x + boxWidth, y, x + boxWidth, y + radius);
  ctx.lineTo(x + boxWidth, y + boxHeight - radius);
  ctx.quadraticCurveTo(x + boxWidth, y + boxHeight, x + boxWidth - radius, y + boxHeight);
  ctx.lineTo(x + radius, y + boxHeight);
  ctx.quadraticCurveTo(x, y + boxHeight, x, y + boxHeight - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();

  // Text
  const tx = x + padding;
  let ty = y + padding + fontSizeLg;

  ctx.textBaseline = 'alphabetic';

  // Date
  ctx.font = `bold ${fontSizeLg}px Arial, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(dateStr, tx, ty);
  ty += lineHeight;

  // Time
  ctx.font = `bold ${fontSize}px Arial, sans-serif`;
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(`[Waktu] ${timeStr}`, tx, ty);
  ty += lineHeight;

  // Location
  ctx.font = `${fontSize}px Arial, sans-serif`;
  ctx.fillStyle = '#e5e7eb';
  for (const line of locationLines) {
    ctx.fillText(line, tx, ty);
    ty += lineHeight;
  }

  // User name
  ctx.font = `bold ${fontSize}px Arial, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`[Nama] ${info.userName || '-'}`, tx, ty);
  ty += lineHeight;

  // User position
  ctx.font = `${fontSize}px Arial, sans-serif`;
  ctx.fillStyle = '#d1d5db';
  ctx.fillText(`- ${info.userPosition || '-'}`, tx, ty);
  ty += lineHeight;

  // Brand
  ctx.font = `bold ${fontSizeBrand}px Arial, sans-serif`;
  ctx.fillStyle = '#10b981';
  ctx.fillText('Rumah BUMN Makassar', tx, ty);
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const trialLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(trialLine).width <= maxWidth) {
      currentLine = trialLine;
      continue;
    }

    if (currentLine) {
      lines.push(currentLine);
    }
    currentLine = word;
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines.slice(0, 2);
}

export function CameraCapture({
  onCapture,
  onCancel,
  userName = '',
  userPosition = '',
  latitude = 0,
  longitude = 0,
  attendanceType = 'check-in',
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraStarted, setCameraStarted] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [locationName, setLocationName] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('user');
  const [switchingCamera, setSwitchingCamera] = useState(false);
  const [streamVersion, setStreamVersion] = useState(0);

  const captureMeta = getCaptureMeta(attendanceType);
  const previewActionLabel = attendanceType === 'leave-proof' ? 'foto bukti izin' : 'foto selfie';

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
        track.enabled = false;
      });
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const attachStreamToVideo = useCallback(async (stream: MediaStream) => {
    const video = videoRef.current;
    if (!video) return;

    video.srcObject = stream;
    try {
      await video.play();
    } catch {
      // autoplay may be blocked, user interaction will trigger play
    }
  }, []);

  // Live clock update every second for watermark overlay
  useEffect(() => {
    if (!cameraStarted || capturedImage) return;
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, [cameraStarted, capturedImage]);

  // Resolve human readable location name from coordinates (best-effort)
  useEffect(() => {
    let cancelled = false;
    if (latitude && longitude) {
      void (async () => {
        try {
          const name = await reverseGeocode(latitude, longitude);
          if (!cancelled) setLocationName(name);
        } catch {
          if (!cancelled) setLocationName(null);
        }
      })();
    } else {
      setLocationName(null);
    }

    return () => { cancelled = true };
  }, [latitude, longitude]);

  // Assign stream to video element AFTER it's mounted via useEffect
  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (video && stream && cameraStarted && !capturedImage) {
      void attachStreamToVideo(stream);
    }
  }, [attachStreamToVideo, cameraStarted, capturedImage, streamVersion]);

  // Cleanup stream on unmount - fully release camera hardware
  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const startCamera = useCallback(async (preferredFacingMode: CameraFacingMode = facingMode) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Browser ini tidak mendukung akses kamera. Coba gunakan browser lain yang lebih baru.');
      return;
    }

    setSwitchingCamera(true);

    try {
      setError(null);
      stopCameraStream();
      await wait(120);

      let mediaStream: MediaStream | null = null;
      let lastError: unknown;
      const preferredDeviceId = await getPreferredDeviceId(preferredFacingMode);

      const attempts: MediaStreamConstraints[] = [
        ...(preferredDeviceId
          ? [{
              video: {
                deviceId: { exact: preferredDeviceId },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
              audio: false,
            }]
          : []),
        {
          video: {
            facingMode: { ideal: preferredFacingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        },
        {
          video: {
            facingMode: preferredFacingMode,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        },
        {
          video: true,
          audio: false,
        },
      ];

      for (const constraints of attempts) {
        try {
          mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch (err) {
          lastError = err;
        }
      }

      if (!mediaStream) {
        throw lastError || new Error('Kamera tidak dapat dibuka.');
      }

      streamRef.current = mediaStream;
      setFacingMode(preferredFacingMode);
      setCameraStarted(true);
      setStreamVersion((prev) => prev + 1);

      if (videoRef.current) {
        await attachStreamToVideo(mediaStream);
      }
    } catch (err) {
      console.error('Camera error:', err);
      setError(
        'Gagal mengakses kamera. Pastikan Anda mengizinkan akses kamera di pengaturan browser. ' +
        'Coba refresh halaman dan klik "Allow" saat diminta izin kamera.'
      );
    } finally {
      setSwitchingCamera(false);
    }
  }, [attachStreamToVideo, facingMode, stopCameraStream]);

  const toggleCamera = useCallback(async () => {
    const nextMode: CameraFacingMode = facingMode === 'user' ? 'environment' : 'user';
    await startCamera(nextMode);
  }, [facingMode, startCamera]);

  const takePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;

    // Ensure video is ready
    if (video.videoWidth === 0 || video.videoHeight === 0) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      // Flip horizontally for front camera preview consistency
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Draw watermark onto the canvas
    drawWatermark(ctx, canvas.width, canvas.height, {
      userName,
      userPosition,
      latitude,
      longitude,
      locationName: locationName ?? undefined,
      captureType: attendanceType,
    });

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          return;
        }

        setCapturedImage(canvas.toDataURL('image/jpeg', 0.9));
        setCapturedBlob(blob);
        stopCameraStream();
      },
      'image/jpeg',
      0.9,
    );
  }, [attendanceType, facingMode, latitude, locationName, longitude, stopCameraStream, userName, userPosition]);

  const retake = useCallback(async () => {
    setCapturedImage(null);
    setCapturedBlob(null);
    await startCamera(facingMode);
  }, [facingMode, startCamera]);

  const confirmPhoto = useCallback(() => {
    if (capturedBlob) {
      onCapture(capturedBlob);
    }
  }, [capturedBlob, onCapture]);

  const handleCancel = useCallback(() => {
    stopCameraStream();
    onCancel();
  }, [onCancel, stopCameraStream]);

  return (
    <div className="flex flex-col items-center gap-4">
      {error && (
        <div className="w-full rounded-lg bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {!cameraStarted && !capturedImage && (
        <div className="flex flex-col items-center gap-4 py-8">
          <Camera className="h-16 w-16 text-muted-foreground" />
          <p className="text-center text-sm text-muted-foreground">
            Klik tombol di bawah untuk membuka kamera dan mengambil {previewActionLabel}
          </p>
          <p className="text-xs text-muted-foreground">
            Kamera aktif: {facingMode === 'user' ? 'Depan' : 'Belakang'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => startCamera(facingMode)} disabled={switchingCamera}>
              {switchingCamera ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Camera className="mr-2 h-4 w-4" />}
              Buka Kamera
            </Button>
            <Button variant="outline" onClick={() => setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'))}>
              <FlipHorizontal2 className="mr-2 h-4 w-4" />
              Pilih {facingMode === 'user' ? 'Kamera Belakang' : 'Kamera Depan'}
            </Button>
            <Button variant="outline" onClick={handleCancel}>
              Batal
            </Button>
          </div>
        </div>
      )}

      {cameraStarted && !capturedImage && (
        <div className="w-full max-w-4xl">
          <div className="relative overflow-hidden rounded-lg bg-black">
            <video
              key={`${facingMode}-${streamVersion}`}
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="block w-full"
              style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
            />
            <div
              className="absolute top-3 left-1/2 -translate-x-1/2 rounded-lg px-5 py-2 text-sm font-bold text-white pointer-events-none select-none"
              style={{ backgroundColor: captureMeta.bannerColor }}
            >
              {captureMeta.label}
            </div>
            <div className="absolute right-2 top-2">
              <Button
                size="sm"
                variant="secondary"
                className="bg-black/60 text-white hover:bg-black/70"
                onClick={toggleCamera}
                disabled={switchingCamera}
              >
                {switchingCamera ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FlipHorizontal2 className="mr-2 h-4 w-4" />}
                {facingMode === 'user' ? 'Belakang' : 'Depan'}
              </Button>
            </div>
            <div className="absolute bottom-3 left-3 max-w-[82%] rounded-xl bg-black/72 px-4 py-3 text-sm leading-relaxed text-white shadow-lg pointer-events-none select-none sm:px-5 sm:py-4 sm:text-base">
              <p className="text-base font-bold sm:text-lg">{formatDate(currentTime)}</p>
              <p className="font-bold text-yellow-300">[Waktu] {formatTime(currentTime)}</p>
              <p className="text-slate-200">[Lokasi] {locationName || 'Mencari nama lokasi terdekat...'}</p>
              <p className="font-bold text-white">[Nama] {userName || '-'}</p>
              <p className="text-slate-200">- {userPosition || '-'}</p>
              <p className="font-bold text-emerald-400">Rumah BUMN Makassar</p>
            </div>
          </div>
          <div className="mt-4 flex justify-center gap-3">
            <Button
              size="lg"
              onClick={takePhoto}
              className="h-14 w-14 rounded-full"
            >
              <Camera className="h-6 w-6" />
            </Button>
            <Button variant="outline" onClick={handleCancel}>
              Batal
            </Button>
          </div>
        </div>
      )}

      {capturedImage && (
        <div className="w-full max-w-4xl">
          <div className="overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={capturedImage} alt="Captured" className="w-full h-auto object-contain max-h-[82vh] rounded-lg bg-black" />
          </div>
          <div className="mt-4 flex justify-center gap-3">
            <Button variant="outline" onClick={retake}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Ulangi
            </Button>
            <Button onClick={confirmPhoto}>
              <Check className="mr-2 h-4 w-4" />
              Gunakan Foto
            </Button>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
