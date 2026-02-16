"use client"

import { useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, RotateCcw, Check } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (imageBlob: Blob) => void;
  onCancel: () => void;
}

export function CameraCapture({ onCapture, onCancel }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraStarted, setCameraStarted] = useState(false);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      setStream(mediaStream);
      setCameraStarted(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch {
      setError('Gagal mengakses kamera. Pastikan Anda mengizinkan akses kamera di browser.');
    }
  }, []);

  const takePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Flip horizontally for selfie camera
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset transform

    canvas.toBlob(
      (blob) => {
        if (blob) {
          setCapturedImage(canvas.toDataURL('image/jpeg', 0.9));
          setCapturedBlob(blob);
          // Stop camera stream
          stream?.getTracks().forEach(track => track.stop());
        }
      },
      'image/jpeg',
      0.9
    );
  }, [stream]);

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

  // Cleanup on cancel
  const handleCancel = useCallback(() => {
    stream?.getTracks().forEach(track => track.stop());
    onCancel();
  }, [stream, onCancel]);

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
              className="w-full"
              style={{ transform: 'scaleX(-1)' }}
              onLoadedMetadata={() => videoRef.current?.play()}
            />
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
