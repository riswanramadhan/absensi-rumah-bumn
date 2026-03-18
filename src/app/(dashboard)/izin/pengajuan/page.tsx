"use client"

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CameraCapture } from '@/components/attendance/CameraCapture';
import { AlertTriangle, ArrowLeft, Camera, Info, Loader2, MapPin, Upload } from 'lucide-react';
import { getTodayDateString } from '@/utils/date-formatter';
import { getCurrentPosition, type GPSPosition } from '@/utils/gps-validator';
import { generateGenZMessage } from '@/utils/gen-z-messages';
import {
  calculateDurationMinutes,
  formatDurationMinutes,
  getTemporaryLeaveValidationError,
  shouldAffectAttendance,
  TEMPORARY_LEAVE_THRESHOLD_MINUTES,
  type LeaveRequestMode,
} from '@/utils/leave-utils';

function formatProofCaptureTime(value: string): string {
  const date = new Date(value);
  return `${date.toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Makassar',
  })} WITA`;
}

export default function PengajuanIzinPage() {
  const { profile } = useAuth();
  const [leaveType, setLeaveType] = useState('');
  const [requestMode, setRequestMode] = useState<LeaveRequestMode>('date_range');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [temporaryDate, setTemporaryDate] = useState(getTodayDateString());
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [reason, setReason] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [proofLocation, setProofLocation] = useState<GPSPosition | null>(null);
  const [proofCapturedAt, setProofCapturedAt] = useState<string | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [capturingProof, setCapturingProof] = useState(false);
  const [preparingProofCamera, setPreparingProofCamera] = useState(false);
  const [confirmLongLeaveOpen, setConfirmLongLeaveOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

  const isTemporaryLeave = leaveType === 'izin' && requestMode === 'partial_day';

  const temporaryDuration = useMemo(() => {
    if (!isTemporaryLeave || !startTime || !endTime) {
      return null;
    }

    return calculateDurationMinutes(startTime, endTime);
  }, [isTemporaryLeave, startTime, endTime]);

  const temporaryValidationError = useMemo(() => {
    if (!isTemporaryLeave || !startTime || !endTime) {
      return null;
    }

    return getTemporaryLeaveValidationError(startTime, endTime);
  }, [isTemporaryLeave, startTime, endTime]);

  const isOverSixHours = temporaryDuration !== null && shouldAffectAttendance(temporaryDuration);

  const clearProofPhoto = () => {
    if (proofPreviewUrl) {
      URL.revokeObjectURL(proofPreviewUrl);
    }

    setProofPreviewUrl(null);
    setAttachment(null);
    setProofLocation(null);
    setProofCapturedAt(null);
  };

  const openProofCamera = async () => {
    setPreparingProofCamera(true);
    setCapturingProof(false);

    try {
      const position = await getCurrentPosition({ purpose: 'leave' });
      setProofLocation(position);
      setProofCapturedAt(new Date(position.timestamp).toISOString());
      setCapturingProof(true);
    } catch (err) {
      toast({
        title: 'Lokasi Gagal Didapatkan',
        description: err instanceof Error ? err.message : 'Gagal mendapatkan lokasi untuk foto bukti izin.',
        variant: 'destructive',
      });
    } finally {
      setPreparingProofCamera(false);
    }
  };

  const handleProofCaptured = (imageBlob: Blob) => {
    if (!proofLocation) {
      toast({
        title: 'Lokasi belum tersedia',
        description: 'Silakan ulangi ambil foto bukti agar koordinat lokasi tersimpan.',
        variant: 'destructive',
      });
      return;
    }

    if (proofPreviewUrl) {
      URL.revokeObjectURL(proofPreviewUrl);
    }

    const file = new File([imageBlob], `bukti-izin-${Date.now()}.jpg`, { type: 'image/jpeg' });
    const previewUrl = URL.createObjectURL(imageBlob);

    setAttachment(file);
    setProofPreviewUrl(previewUrl);
    setProofCapturedAt(new Date().toISOString());
    setCapturingProof(false);

    toast({
      title: 'Foto Bukti Tersimpan',
      description: 'Foto bukti izin dan lokasi berhasil disimpan.',
    });
  };

  const validateForm = (): string | null => {
    if (!leaveType || !reason.trim()) {
      return 'Semua field wajib diisi';
    }

    if (isTemporaryLeave) {
      if (!temporaryDate) {
        return 'Tanggal izin sementara wajib dipilih.';
      }

      if (!startTime || !endTime) {
        return 'Jam mulai dan jam selesai wajib diisi untuk izin sementara.';
      }

      return getTemporaryLeaveValidationError(startTime, endTime);
    }

    if (!startDate || !endDate) {
      return 'Tanggal mulai dan tanggal selesai wajib diisi.';
    }

    if (new Date(endDate) < new Date(startDate)) {
      return 'Tanggal selesai harus setelah tanggal mulai';
    }

    if (leaveType === 'izin') {
      if (!attachment) {
        return 'Foto bukti izin wajib diambil melalui kamera.';
      }

      if (!proofLocation) {
        return 'Lokasi bukti izin belum tersedia. Silakan ambil ulang foto bukti.';
      }
    }

    return null;
  };

  const submitLeaveRequest = async () => {
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('type', leaveType);
      formData.append('reason', reason.trim());
      formData.append('request_mode', isTemporaryLeave ? 'partial_day' : 'date_range');

      if (isTemporaryLeave) {
        formData.append('start_date', temporaryDate);
        formData.append('end_date', temporaryDate);
        formData.append('start_time', startTime);
        formData.append('end_time', endTime);
      } else {
        formData.append('start_date', startDate);
        formData.append('end_date', endDate);
      }

      if (attachment) {
        formData.append('attachment', attachment);
      }

      if (leaveType === 'izin' && proofLocation) {
        formData.append('proof_latitude', proofLocation.latitude.toString());
        formData.append('proof_longitude', proofLocation.longitude.toString());
        formData.append('proof_accuracy', proofLocation.accuracy.toString());
        formData.append('proof_captured_at', proofCapturedAt || new Date().toISOString());
      }

      const response = await fetch('/api/leave', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Gagal mengajukan izin/sakit');
      }

      if (proofPreviewUrl) {
        URL.revokeObjectURL(proofPreviewUrl);
      }

      if (isTemporaryLeave && temporaryDuration !== null) {
        const durationText = formatDurationMinutes(temporaryDuration);
        const description = isOverSixHours
          ? `Pengajuan izin sementara ${durationText} berhasil. Jika disetujui, tanggal tersebut akan dihitung izin.`
          : `Pengajuan izin sementara ${durationText} berhasil. Jika disetujui, status kehadiran tetap hadir.`;

        toast({ title: 'Berhasil!', description });
      } else {
        toast({ title: 'Berhasil!', description: generateGenZMessage('leave_submitted') });
      }

      router.push('/izin');
    } catch (err) {
      toast({
        title: 'Gagal',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateForm();
    if (validationError) {
      toast({ title: 'Error', description: validationError, variant: 'destructive' });
      return;
    }

    if (isTemporaryLeave && isOverSixHours) {
      setConfirmLongLeaveOpen(true);
      return;
    }

    await submitLeaveRequest();
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push('/izin')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-bold">Pengajuan Izin / Sakit</h1>
      </div>

      <Dialog open={confirmLongLeaveOpen} onOpenChange={setConfirmLongLeaveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-700">
              <AlertTriangle className="h-5 w-5" /> Konfirmasi Izin Sementara
            </DialogTitle>
            <DialogDescription>
              Durasi izin sementara Anda melebihi {TEMPORARY_LEAVE_THRESHOLD_MINUTES / 60} jam.
              Jika pengajuan ini disetujui, tanggal tersebut akan dihitung sebagai izin dan check-in/check-out tidak bisa dilakukan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmLongLeaveOpen(false)}
              disabled={loading}
            >
              Kembali
            </Button>
            <Button
              onClick={async () => {
                setConfirmLongLeaveOpen(false);
                await submitLeaveRequest();
              }}
              disabled={loading}
            >
              Lanjutkan Pengajuan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle>Form Pengajuan</CardTitle>
          <CardDescription>Isi form berikut untuk mengajukan izin atau sakit</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Tipe Pengajuan *</Label>
              <Select
                value={leaveType}
                onValueChange={(value) => {
                  setLeaveType(value);

                  if (value === 'izin' && leaveType !== 'izin') {
                    clearProofPhoto();
                  }

                  if (value !== 'izin') {
                    setRequestMode('date_range');
                    setTemporaryDate(getTodayDateString());
                    setStartTime('');
                    setEndTime('');
                    setCapturingProof(false);
                    clearProofPhoto();
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih tipe" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="izin">Izin</SelectItem>
                  <SelectItem value="sakit">Sakit</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {leaveType === 'izin' && (
              <div className="space-y-2">
                <Label>Jenis Izin *</Label>
                <Select
                  value={requestMode}
                  onValueChange={(value) => {
                    setRequestMode(value as LeaveRequestMode);
                    setStartDate('');
                    setEndDate('');
                    setTemporaryDate(getTodayDateString());
                    setStartTime('');
                    setEndTime('');
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih jenis izin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date_range">Izin Rentang Hari</SelectItem>
                    <SelectItem value="partial_day">Izin Sementara (Per Hari)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Izin sementara berlaku untuk satu tanggal saja, dengan jam izin antara 08:00 sampai 17:00.
                </p>
              </div>
            )}

            {leaveType === 'sakit' && (
              <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
                Pengajuan sakit menggunakan rentang tanggal.
              </div>
            )}

            {!isTemporaryLeave ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="start_date">Tanggal Mulai *</Label>
                  <Input
                    id="start_date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required={!isTemporaryLeave}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_date">Tanggal Selesai *</Label>
                  <Input
                    id="end_date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required={!isTemporaryLeave}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
                <div className="space-y-2">
                  <Label htmlFor="leave_date">Tanggal Izin Sementara *</Label>
                  <Input
                    id="leave_date"
                    type="date"
                    value={temporaryDate}
                    onChange={(e) => setTemporaryDate(e.target.value)}
                    required={isTemporaryLeave}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="start_time">Jam Mulai *</Label>
                    <Input
                      id="start_time"
                      type="time"
                      min="08:00"
                      max="17:00"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      required={isTemporaryLeave}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end_time">Jam Selesai *</Label>
                    <Input
                      id="end_time"
                      type="time"
                      min="08:00"
                      max="17:00"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      required={isTemporaryLeave}
                    />
                  </div>
                </div>

                <div className="rounded-md bg-white p-3 text-xs text-muted-foreground">
                  Durasi maksimal jam kerja izin sementara adalah 08:00 - 17:00.
                </div>

                {temporaryValidationError && (
                  <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <AlertTriangle className="mt-0.5 h-4 w-4" />
                    <p>{temporaryValidationError}</p>
                  </div>
                )}

                {!temporaryValidationError && temporaryDuration !== null && (
                  <div
                    className={`flex items-start gap-2 rounded-md border p-3 text-sm ${
                      isOverSixHours
                        ? 'border-amber-300 bg-amber-100 text-amber-800'
                        : 'border-green-300 bg-green-100 text-green-800'
                    }`}
                  >
                    {isOverSixHours ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4" />
                    ) : (
                      <Info className="mt-0.5 h-4 w-4" />
                    )}
                    <p>
                      Durasi izin sementara: <strong>{formatDurationMinutes(temporaryDuration)}</strong>.{' '}
                      {isOverSixHours
                        ? 'Jika disetujui, tanggal ini akan dihitung izin dan absensi nonaktif.'
                        : 'Jika disetujui, status kehadiran tetap hadir.'}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="reason">Alasan *</Label>
              <Textarea
                id="reason"
                placeholder="Jelaskan alasan izin/sakit Anda..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={4}
                required
              />
            </div>

            {leaveType === 'izin' && (
              <div className="space-y-3 rounded-lg border border-sky-200 bg-sky-50 p-4">
                <div className="space-y-1">
                  <Label>Foto Bukti Izin + Lokasi *</Label>
                  <p className="text-xs text-sky-800">
                    Foto bukti izin wajib disertakan. Lokasi diambil dari GPS saat kamera dibuka tanpa pembatasan radius kantor.
                  </p>
                </div>

                {capturingProof ? (
                  <div className="rounded-lg border bg-white p-3">
                    <CameraCapture
                      onCapture={handleProofCaptured}
                      onCancel={() => setCapturingProof(false)}
                      userName={profile?.full_name || ''}
                      userPosition={profile?.position || 'Peserta Magang'}
                      latitude={proofLocation?.latitude || 0}
                      longitude={proofLocation?.longitude || 0}
                      attendanceType="leave-proof"
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        onClick={openProofCamera}
                        disabled={loading || preparingProofCamera}
                      >
                        {preparingProofCamera ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Camera className="mr-2 h-4 w-4" />
                        )}
                        {attachment ? 'Ambil Ulang Foto Bukti' : 'Ambil Foto Bukti'}
                      </Button>
                      {attachment && (
                        <Button type="button" variant="outline" onClick={clearProofPhoto}>
                          Hapus Bukti
                        </Button>
                      )}
                    </div>

                    {attachment && proofPreviewUrl && proofLocation ? (
                      <div className="space-y-3 rounded-lg border bg-white p-3">
                        <div className="overflow-hidden rounded-md border">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={proofPreviewUrl} alt="Bukti Izin" className="w-full" />
                        </div>
                        <div className="rounded-md bg-slate-50 p-3 text-xs text-slate-700">
                          <p className="font-semibold">Metadata lokasi bukti:</p>
                          <p className="mt-1 flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {proofLocation.latitude.toFixed(6)}, {proofLocation.longitude.toFixed(6)}
                          </p>
                          <p>Akurasi GPS: {Math.round(proofLocation.accuracy)}m</p>
                          <p>Diambil: {proofCapturedAt ? formatProofCaptureTime(proofCapturedAt) : '-'}</p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-red-600">
                        Foto bukti izin belum tersedia. Anda harus ambil foto sebelum mengirim pengajuan.
                      </p>
                    )}
                  </>
                )}
              </div>
            )}

            {leaveType === 'sakit' && (
              <div className="space-y-2">
                <Label htmlFor="attachment">Surat Keterangan (opsional, max 2MB)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="attachment"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                  />
                  {attachment && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setAttachment(null)}
                    >
                      Hapus
                    </Button>
                  )}
                </div>
                {attachment && (
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Upload className="h-3 w-3" />
                    {attachment.name} ({(attachment.size / 1024).toFixed(1)} KB)
                  </p>
                )}
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={loading || (leaveType === 'izin' && (!attachment || !proofLocation))}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Mengirim...
                </>
              ) : (
                'Kirim Pengajuan'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
