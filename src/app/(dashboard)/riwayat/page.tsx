"use client"

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatDateTable, formatTimeShort, getMonthName } from '@/utils/date-formatter';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import { History, Camera, Download, X, ImageIcon } from 'lucide-react';
import type { Attendance } from '@/types/database';
import { formatLateDuration } from '@/utils/attendance-rules';

export default function RiwayatPage() {
  const { profile } = useAuth();
  const { attendances, stats, loading, fetchAttendances } = useAttendance(profile?.id);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; label: string } | null>(null);

  useEffect(() => {
    if (profile?.id) {
      fetchAttendances(selectedYear, selectedMonth);
    }
  }, [profile?.id, selectedYear, selectedMonth, fetchAttendances]);

  if (loading) return <PageLoading />;

  const statusBadge = (status: string) => {
    switch (status) {
      case 'hadir': return <Badge variant="success">Hadir</Badge>;
      case 'izin': return <Badge variant="warning">Izin</Badge>;
      case 'sakit': return <Badge variant="destructive">Sakit</Badge>;
      case 'tanpa_keterangan': return <Badge variant="outline" className="border-gray-400 text-gray-600">Tanpa Keterangan</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  const PhotoThumbnail = ({ url, label }: { url: string | null; label: string }) => {
    if (!url) return <span className="text-xs text-muted-foreground">-</span>;
    return (
      <button
        onClick={() => setPreviewPhoto({ url, label })}
        className="group relative h-12 w-12 overflow-hidden rounded-lg border border-border transition-all hover:ring-2 hover:ring-primary hover:ring-offset-1"
      >
        <img
          src={url}
          alt={label}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-all group-hover:bg-black/30">
          <Camera className="h-4 w-4 text-white opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
      </button>
    );
  };

  const handleDownloadPhoto = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, '_blank');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <History className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-bold sm:text-2xl">Riwayat Absensi</h1>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
          <SelectTrigger className="w-36 min-h-[44px] sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 12 }, (_, i) => (
              <SelectItem key={i} value={i.toString()}>{getMonthName(i)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
          <SelectTrigger className="w-24 min-h-[44px] sm:w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[2024, 2025, 2026, 2027].map(y => (
              <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats Summary */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{stats.total_hadir}</p>
            <p className="text-xs text-muted-foreground">Hadir</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-yellow-600">{stats.total_izin}</p>
            <p className="text-xs text-muted-foreground">Izin</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-600">{stats.total_sakit}</p>
            <p className="text-xs text-muted-foreground">Sakit</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-gray-600">{stats.total_tanpa_keterangan}</p>
            <p className="text-xs text-muted-foreground">Tanpa Ket.</p>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Data Absensi - {getMonthName(selectedMonth)} {selectedYear}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {attendances.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              Belum ada data absensi untuk periode ini
            </p>
          ) : (
            <div className="overflow-x-auto">
              {/* Desktop Table */}
              <div className="hidden sm:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Check-in</TableHead>
                      <TableHead>Check-out</TableHead>
                      <TableHead>Foto Masuk</TableHead>
                      <TableHead>Foto Pulang</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Ketepatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attendances.map((att: Attendance) => (
                      <TableRow key={att.id}>
                        <TableCell className="font-medium">{formatDateTable(att.date)}</TableCell>
                        <TableCell>{formatTimeShort(att.check_in_time)}</TableCell>
                        <TableCell>{formatTimeShort(att.check_out_time)}</TableCell>
                        <TableCell>
                          <PhotoThumbnail url={att.check_in_photo} label={`Check-in ${formatDateTable(att.date)}`} />
                        </TableCell>
                        <TableCell>
                          <PhotoThumbnail url={att.check_out_photo} label={`Check-out ${formatDateTable(att.date)}`} />
                        </TableCell>
                        <TableCell>{statusBadge(att.status)}</TableCell>
                        <TableCell>
                          {att.status === 'hadir' ? (
                            <Badge variant={att.is_late ? 'destructive' : 'success'}>
                              {att.is_late ? `Terlambat ${formatLateDuration(att.late_minutes || 0)}` : 'Tepat waktu'}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card Layout */}
              <div className="space-y-3 sm:hidden">
                {attendances.map((att: Attendance) => (
                  <div key={att.id} className="rounded-lg border p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">{formatDateTable(att.date)}</span>
                      {statusBadge(att.status)}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-xs text-muted-foreground">Check-in</span>
                        <p className="font-medium">{formatTimeShort(att.check_in_time) || '--:--'}</p>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground">Check-out</span>
                        <p className="font-medium">{formatTimeShort(att.check_out_time) || '--:--'}</p>
                      </div>
                    </div>
                    <div className="text-sm">
                      <span className="text-xs text-muted-foreground">Ketepatan</span>
                      <p className="font-medium">
                        {att.status === 'hadir'
                          ? att.is_late
                            ? `Terlambat ${formatLateDuration(att.late_minutes || 0)}`
                            : 'Tepat waktu'
                          : '-'}
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">Masuk:</span>
                        <PhotoThumbnail url={att.check_in_photo} label={`Check-in ${formatDateTable(att.date)}`} />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">Pulang:</span>
                        <PhotoThumbnail url={att.check_out_photo} label={`Check-out ${formatDateTable(att.date)}`} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Photo Preview Dialog */}
      <Dialog open={!!previewPhoto} onOpenChange={(open) => !open && setPreviewPhoto(null)}>
        <DialogContent className="w-[min(96vw,1100px)] max-w-5xl p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle className="flex items-center gap-2 text-base">
              <ImageIcon className="h-4 w-4" />
              {previewPhoto?.label}
            </DialogTitle>
          </DialogHeader>
          {previewPhoto && (
            <div className="flex flex-col">
              <div className="flex items-center justify-center bg-muted/30 p-2">
                <img
                  src={previewPhoto.url}
                  alt={previewPhoto.label}
                  className="max-h-[82vh] w-full rounded-lg object-contain"
                />
              </div>
              <div className="flex justify-end gap-2 p-3 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewPhoto(null)}
                >
                  <X className="mr-1 h-4 w-4" /> Tutup
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleDownloadPhoto(previewPhoto.url, `${previewPhoto.label}.jpg`)}
                >
                  <Download className="mr-1 h-4 w-4" /> Download
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
