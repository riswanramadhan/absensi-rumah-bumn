"use client"

import { useEffect, useState, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { formatDateTable, formatTimeShort, getMonthName, getTodayDateString } from '@/utils/date-formatter';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { ClipboardList, Download, Search, Camera, FileDown, Loader2, Image as ImageIcon } from 'lucide-react';
import type { Attendance } from '@/types/database';
import { formatLateDuration } from '@/utils/attendance-rules';

export default function RekapPage() {
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [searchQuery, setSearchQuery] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [holidayDate, setHolidayDate] = useState<string>(getTodayDateString());
  const [holidayNote, setHolidayNote] = useState<string>('');
  const [holidayActive, setHolidayActive] = useState<boolean>(false);
  const [holidayLoading, setHolidayLoading] = useState<boolean>(false);
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const startDate = new Date(selectedYear, selectedMonth, 1).toISOString().split('T')[0];
        const endDate = new Date(selectedYear, selectedMonth + 1, 0).toISOString().split('T')[0];

        const { data } = await supabase
          .from('attendances')
          .select('id,user_id,date,check_in_time,check_out_time,check_in_photo,check_out_photo,status,is_late,late_minutes, profiles(full_name, division, position, username)')
          .gte('date', startDate)
          .lte('date', endDate)
          .order('date', { ascending: true })
          .limit(1000);

        setAttendances(data || []);
      } catch {
        setAttendances([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [selectedMonth, selectedYear, supabase]);

  // Holiday fetch when date changes
  useEffect(() => {
    let cancelled = false;
    const fetchHoliday = async () => {
      try {
        setHolidayLoading(true);
        const res = await fetch(`/api/holidays?date=${encodeURIComponent(holidayDate)}`);
        const json = await res.json();
        if (cancelled) return;
        if (json.holiday) {
          setHolidayActive(!!json.holiday.active);
          setHolidayNote(json.holiday.note || '');
        } else {
          setHolidayActive(false);
          setHolidayNote('');
        }
      } catch {
        setHolidayActive(false);
        setHolidayNote('');
      } finally {
        if (!cancelled) setHolidayLoading(false);
      }
    };

    void fetchHoliday();
    return () => { cancelled = true };
  }, [holidayDate]);

  const saveHoliday = async () => {
    try {
      setHolidayLoading(true);
      const res = await fetch('/api/holidays', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: holidayDate, note: holidayNote, active: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan libur');
      setHolidayActive(true);
      alert('Hari libur disimpan');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal');
    } finally {
      setHolidayLoading(false);
    }
  };

  const removeHoliday = async () => {
    try {
      setHolidayLoading(true);
      const res = await fetch('/api/holidays', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: holidayDate }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menghapus libur');
      setHolidayActive(false);
      setHolidayNote('');
      alert('Hari libur dihapus');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal');
    } finally {
      setHolidayLoading(false);
    }
  };

  const filteredAttendances = attendances.filter(att => {
    const p = att.profiles as unknown as { full_name: string } | undefined;
    if (searchQuery && !p?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const ExcelJS = (await import('exceljs')).default;
      const { saveAs } = await import('file-saver');

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Rekap Absensi');

      // Define columns
      worksheet.columns = [
        { header: 'No', key: 'no', width: 5 },
        { header: 'Tanggal', key: 'tanggal', width: 14 },
        { header: 'Nama', key: 'nama', width: 25 },
        { header: 'Divisi', key: 'divisi', width: 20 },
        { header: 'Jabatan', key: 'jabatan', width: 20 },
        { header: 'Check-in', key: 'checkin', width: 10 },
        { header: 'Foto Masuk', key: 'foto_masuk', width: 15 },
        { header: 'Check-out', key: 'checkout', width: 10 },
        { header: 'Foto Keluar', key: 'foto_keluar', width: 15 },
        { header: 'Status', key: 'status', width: 15 },
        { header: 'Ketepatan', key: 'ketepatan', width: 20 },
      ];

      // Style header row
      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
      headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
      headerRow.height = 25;

      // Add data rows with photos
      for (let i = 0; i < filteredAttendances.length; i++) {
        const att = filteredAttendances[i];
        const p = att.profiles as unknown as { full_name: string; division: string; position: string } | undefined;
        
        const rowIndex = i + 2;
        const row = worksheet.addRow({
          no: i + 1,
          tanggal: formatDateTable(att.date),
          nama: p?.full_name || '',
          divisi: p?.division || '',
          jabatan: p?.position || '',
          checkin: formatTimeShort(att.check_in_time),
          foto_masuk: '',
          checkout: formatTimeShort(att.check_out_time),
          foto_keluar: '',
          status: att.status,
          ketepatan: att.status === 'hadir' ? (att.is_late ? `Terlambat ${formatLateDuration(att.late_minutes || 0)}` : 'Tepat waktu') : '-',
        });
        row.height = 60;
        row.alignment = { vertical: 'middle' };

        // Helper: fetch image and convert to base64
        const fetchImageBase64 = async (url: string): Promise<string | null> => {
          try {
            const response = await fetch(url);
            if (!response.ok) return null;
            const blob = await response.blob();
            return new Promise((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.onerror = () => resolve(null);
              reader.readAsDataURL(blob);
            });
          } catch { return null; }
        };

        // Try to embed check-in photo
        if (att.check_in_photo) {
          const base64 = await fetchImageBase64(att.check_in_photo);
          if (base64) {
            const imageId = workbook.addImage({ base64, extension: 'jpeg' });
            worksheet.addImage(imageId, {
              tl: { col: 6, row: rowIndex - 1 },
              ext: { width: 80, height: 55 },
            });
          }
        }

        // Try to embed check-out photo
        if (att.check_out_photo) {
          const base64 = await fetchImageBase64(att.check_out_photo);
          if (base64) {
            const imageId = workbook.addImage({ base64, extension: 'jpeg' });
            worksheet.addImage(imageId, {
              tl: { col: 8, row: rowIndex - 1 },
              ext: { width: 80, height: 55 },
            });
          }
        }
      }

      const buffer = await workbook.xlsx.writeBuffer();
      saveAs(new Blob([buffer]), `Rekap_Absensi_${getMonthName(selectedMonth)}_${selectedYear}.xlsx`);
    } catch (err) {
      console.error('Export error:', err);
      alert('Gagal export data');
    } finally {
      setExporting(false);
    }
  };

  const handleExportCSV = () => {
    try {
      const BOM = '\uFEFF';
      const headers = ['No', 'Tanggal', 'Nama', 'Divisi', 'Jabatan', 'Check-in', 'Check-out', 'Status', 'Ketepatan', 'Foto Masuk URL', 'Foto Keluar URL'];
      
      const rows = filteredAttendances.map((att, i) => {
        const p = att.profiles as unknown as { full_name: string; division: string; position: string } | undefined;
        return [
          i + 1,
          formatDateTable(att.date),
          `"${(p?.full_name || '').replace(/"/g, '""')}"`,
          `"${(p?.division || '').replace(/"/g, '""')}"`,
          `"${(p?.position || '').replace(/"/g, '""')}"`,
          formatTimeShort(att.check_in_time),
          formatTimeShort(att.check_out_time),
          att.status,
          att.status === 'hadir' ? (att.is_late ? `Terlambat ${formatLateDuration(att.late_minutes || 0)}` : 'Tepat waktu') : '-',
          att.check_in_photo || '',
          att.check_out_photo || '',
        ].join(',');
      });

      const csv = BOM + headers.join(',') + '\n' + rows.join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Rekap_Absensi_${getMonthName(selectedMonth)}_${selectedYear}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Gagal export CSV');
    }
  };

  return (
    <ProtectedRoute allowedRoles={['administrator_sistem', 'pimpinan_sistem']}>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Rekap Data Absensi</h1>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleExportCSV} variant="outline" size="sm">
              <FileDown className="mr-2 h-4 w-4" />
              CSV
            </Button>
            <Button onClick={handleExportExcel} variant="outline" size="sm" disabled={exporting}>
              {exporting ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Exporting...</>
              ) : (
                <><Download className="mr-2 h-4 w-4" />Excel + Foto</>
              )}
            </Button>
          </div>
        </div>

        {/* Holiday management for admin/pimpinan */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Pengaturan Hari Libur</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <div className="flex-1 min-w-[220px]">
                <label className="text-sm text-muted-foreground">Tanggal libur</label>
                <input
                  type="date"
                  value={holidayDate}
                  onChange={(e) => setHolidayDate(e.target.value)}
                  className="mt-1 block w-full rounded-md border p-2"
                />
              </div>

              <div className="flex-1">
                <label className="text-sm text-muted-foreground">Catatan</label>
                <Input value={holidayNote} onChange={(e) => setHolidayNote((e.target as HTMLInputElement).value)} className="mt-1" />
              </div>

              <div className="flex items-center gap-2">
                <Button onClick={saveHoliday} disabled={holidayLoading}>
                  {holidayLoading ? 'Menyimpan...' : 'Set Libur'}
                </Button>
                <Button variant="outline" onClick={removeHoliday} disabled={holidayLoading || !holidayActive}>
                  Hapus Libur
                </Button>
              </div>
            </div>
            {holidayActive && (
              <p className="mt-3 text-sm text-emerald-600">Tanggal {formatDateTable(holidayDate)} terdaftar sebagai libur: {holidayNote || 'tanpa catatan'}</p>
            )}
          </CardContent>
        </Card>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 12 }, (_, i) => (
                <SelectItem key={i} value={i.toString()}>{getMonthName(i)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[2024, 2025, 2026, 2027].map(y => (
                <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Cari nama..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Rekap {getMonthName(selectedMonth)} {selectedYear} ({filteredAttendances.length} record)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <PageLoading />
            ) : filteredAttendances.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">Tidak ada data</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Nama</TableHead>
                      <TableHead>Divisi</TableHead>
                      <TableHead>Check-in</TableHead>
                      <TableHead>Foto Masuk</TableHead>
                      <TableHead>Check-out</TableHead>
                      <TableHead>Foto Keluar</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Ketepatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAttendances.map((att) => {
                      const p = att.profiles as unknown as { full_name: string; division: string } | undefined;
                      return (
                        <TableRow key={att.id}>
                          <TableCell>{formatDateTable(att.date)}</TableCell>
                          <TableCell className="font-medium">{p?.full_name}</TableCell>
                          <TableCell>{p?.division}</TableCell>
                          <TableCell>{formatTimeShort(att.check_in_time)}</TableCell>
                          <TableCell>
                            {att.check_in_photo ? (
                              <button
                                onClick={() => setPreviewPhoto(att.check_in_photo)}
                                className="relative group"
                              >
                                <img
                                  src={att.check_in_photo}
                                  alt="Foto Masuk"
                                  className="h-12 w-12 rounded-lg object-cover border hover:opacity-80 transition-opacity"
                                  loading="lazy"
                                />
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Camera className="h-4 w-4 text-white drop-shadow-md" />
                                </div>
                              </button>
                            ) : (
                              <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center">
                                <ImageIcon className="h-4 w-4 text-muted-foreground" />
                              </div>
                            )}
                          </TableCell>
                          <TableCell>{formatTimeShort(att.check_out_time)}</TableCell>
                          <TableCell>
                            {att.check_out_photo ? (
                              <button
                                onClick={() => setPreviewPhoto(att.check_out_photo)}
                                className="relative group"
                              >
                                <img
                                  src={att.check_out_photo}
                                  alt="Foto Keluar"
                                  className="h-12 w-12 rounded-lg object-cover border hover:opacity-80 transition-opacity"
                                  loading="lazy"
                                />
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Camera className="h-4 w-4 text-white drop-shadow-md" />
                                </div>
                              </button>
                            ) : (
                              <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center">
                                <ImageIcon className="h-4 w-4 text-muted-foreground" />
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant={att.status === 'hadir' ? 'success' : att.status === 'izin' ? 'warning' : 'destructive'}>
                              {att.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {att.status === 'hadir' ? (
                              <Badge variant={att.is_late ? 'destructive' : 'success'}>
                                {att.is_late ? `Terlambat ${formatLateDuration(att.late_minutes || 0)}` : 'Tepat waktu'}
                              </Badge>
                            ) : (
                              <span className="text-sm text-muted-foreground">-</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Photo Preview Modal */}
        <Dialog open={!!previewPhoto} onOpenChange={() => setPreviewPhoto(null)}>
          <DialogContent className="w-[min(96vw,1100px)] max-w-5xl p-2">
            {previewPhoto && (
              <div className="relative">
                <img
                  src={previewPhoto}
                  alt="Preview Foto Absensi"
                  className="mx-auto w-full h-auto object-contain max-h-[82vh] rounded-lg"
                />
                <a
                  href={previewPhoto}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute bottom-3 right-3"
                >
                  <Button size="sm" variant="secondary">
                    <Download className="mr-1 h-3 w-3" />
                    Download
                  </Button>
                </a>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </ProtectedRoute>
  );
}
