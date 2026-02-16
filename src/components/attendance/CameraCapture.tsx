"use client"

import { useRef, useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, RotateCcw, Check } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (imageBlob: Blob) => void;
  onCancel: () => void;
  userName?: string;
  userPosition?: string;
  latitude?: number;
  longitude?: number;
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
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' WITA';
}

function drawWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  info: { userName: string; userPosition: string; latitude: number; longitude: number },
) {
  const now = new Date();
  const dateStr = formatDate(now);
  const timeStr = formatTime(now);
  const locationStr = `${info.latitude.toFixed(6)}, ${info.longitude.toFixed(6)}`;

  // Responsive sizing based on canvas width
  const scale = Math.max(width / 1280, 0.5);
  const fontSize = Math.round(14 * scale);
  const fontSizeLg = Math.round(16 * scale);
  const fontSizeBrand = Math.round(15 * scale);
  const padding = Math.round(16 * scale);
  const lineHeight = Math.round(22 * scale);
  const boxHeight = lineHeight * 6 + padding * 2;
  const boxWidth = Math.min(Math.round(420 * scale), width - 20);

  const x = width - boxWidth - 10;
  const y = height - boxHeight - 10;

  // Semi-transparent background
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  const radius = Math.round(10 * scale);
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
  ctx.font = `${fontSize}px Arial, sans-serif`;
  ctx.fillStyle = '#e5e7eb';
  ctx.fillText(timeStr, tx, ty);
  ty += lineHeight;

  // Location
  ctx.fillText(`Lokasi: ${locationStr}`, tx, ty);
  ty += lineHeight;

  // User name
  ctx.fillText(info.userName || '-', tx, ty);
  ty += lineHeight;

  // User position
  ctx.fillText(info.userPosition || '-', tx, ty);
  ty += lineHeight;

  // Brand
  ctx.font = `bold ${fontSizeBrand}px Arial, sans-serif`;
  ctx.fillStyle = '#10b981';
  ctx.fillText('Rumah BUMN Makassar', tx, ty);
}

export function CameraCapture({
  onCapture,
  onCancel,
  userName = '',
  userPosition = '',
  latitude = 0,
  longitude = 0,
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraStarted, setCameraStarted] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Live clock update every second for watermark overlay
  useEffect(() => {
    if (!cameraStarted || capturedImage) return;
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, [cameraStarted, capturedImage]);

  // Assign stream to video element AFTER it's mounted via useEffect
  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (video && stream && cameraStarted && !capturedImage) {
      video.srcObject = stream;
      video.play().catch(() => {
        // autoplay may be blocked, user interaction will trigger play
      });
    }
  }, [cameraStarted, capturedImage]);

  // Cleanup stream on unmount
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach(track => track.stop());
    };
  }, []);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      // Try different constraints for better compatibility
      let mediaStream: MediaStream;
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch {
        // Fallback to basic video constraint
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }
      streamRef.current = mediaStream;
      setCameraStarted(true);
      // srcObject will be assigned by the useEffect above after re-render
    } catch (err) {
      console.error('Camera error:', err);
      setError(
        'Gagal mengakses kamera. Pastikan Anda mengizinkan akses kamera di pengaturan browser. ' +
        'Coba refresh halaman dan klik "Allow" saat diminta izin kamera.'
      );
    }
  }, []);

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

    // Flip horizontally for selfie camera
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset transform

    // Draw watermark onto the canvas
    drawWatermark(ctx, canvas.width, canvas.height, {
      userName,
      userPosition,
      latitude,
      longitude,
    });

    canvas.toBlob(
      (blob) => {
        if (blob) {
          setCapturedImage(canvas.toDataURL('image/jpeg', 0.9));
          setCapturedBlob(blob);
          // Stop camera stream
          streamRef.current?.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }
      },
      'image/jpeg',
      0.9
    );
  }, [userName, userPosition, latitude, longitude]);

  const retake = useCallback(async () => {
    setCapturedImage(null);
    setCapturedBlob(null);
    await startCamera();
  }, [startCamera]);

  const confirmPhoto = useCallback(() => {
    if (capturedBlob) {
      onCapture(capturedBlob);
    }
  }, [capturedBlob, onCapture]);

  const handleCancel = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    onCancel();
  }, [onCancel]);

  return (
    <div className="flex flex-col items-center gap-4">
      {error && (
        <div className="w-full rounded-lg bg-red-50 p-4 text-red-600 text-sm">
          {error}
        </div>
      )}

      {!cameraStarted && !capturedImage && (
        <div className="flex flex-col items-center gap-4 py-8">
          <Camera className="h-16 w-16 text-muted-foreground" />
          <p className="text-center text-sm text-muted-foreground">
            Klik tombol di bawah untuk membuka kamera dan mengambil foto selfie
          </p>
          <div className="flex gap-3">
            <Button onClick={startCamera}>
              <Camera className="mr-2 h-4 w-4" />
              Buka Kamera
            </Button>
            <Button variant="outline" onClick={handleCancel}>
              Batal
            </Button>
          </div>
        </div>
      )}

      {cameraStarted && !capturedImage && (
        <div className="w-full max-w-md">
          <div className="relative overflow-hidden rounded-lg bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full block"
              style={{ transform: 'scaleX(-1)' }}
            />
            {/* Live watermark overlay (visible on camera preview) */}
            <div className="absolute bottom-2 right-2 rounded-lg bg-black/60 px-3 py-2 text-white text-[11px] leading-relaxed max-w-[70%] pointer-events-none select-none">
              <p className="font-bold text-xs">{formatDate(currentTime)}</p>
              <p className="text-gray-300">{formatTime(currentTime)}</p>
              <p className="text-gray-300">Lokasi: {latitude.toFixed(6)}, {longitude.toFixed(6)}</p>
              <p className="text-gray-300">{userName || '-'}</p>
              <p className="text-gray-300">{userPosition || '-'}</p>
              <p className="font-bold text-emerald-400">Rumah BUMN Makassar</p>
            </div>
          </div>
          <div className="mt-4 flex justify-center gap-3">
            <Button
              size="lg"
              onClick={takePhoto}
              className="rounded-full h-14 w-14"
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
        <div className="w-full max-w-md">
          <div className="overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={capturedImage} alt="Captured" className="w-full" />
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
