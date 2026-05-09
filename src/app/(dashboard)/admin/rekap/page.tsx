"use client"

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { formatDateTable, formatTimeShort } from '@/utils/date-formatter';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import {
  BriefcaseBusiness,
  CalendarRange,
  Camera,
  Download,
  FileDown,
  Filter,
  FolderCog,
  Image as ImageIcon,
  Loader2,
  Search,
  Users,
} from 'lucide-react';
import type { Attendance } from '@/types/database';
import { formatLateDuration } from '@/utils/attendance-rules';

type AttendanceProfile = {
  full_name: string;
  division: string;
  position: string;
  username: string;
};

type LeaveRecord = {
  user_id: string;
  type: 'izin' | 'sakit';
  request_mode: 'date_range' | 'partial_day';
  start_date: string;
  end_date: string;
  start_time: string | null;
  end_time: string | null;
  reason: string;
  reviewer_notes: string | null;
  admin_notes: string | null;
};

type RekapAttendance = Attendance & {
  profiles?: AttendanceProfile;
};

type RekapRow = {
  attendance: RekapAttendance;
  profile?: AttendanceProfile;
  division: string;
  statusLabel: string;
  punctualityLabel: string;
  noteLabel: string;
};

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'destructive' | 'secondary' | 'outline'> = {
  hadir: 'success',
  izin: 'warning',
  sakit: 'destructive',
  tanpa_keterangan: 'secondary',
};

function padNumber(value: number): string {
  return value.toString().padStart(2, '0');
}

function createDateString(date: Date): string {
  return `${date.getFullYear()}-${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}`;
}

function getMonthRange(baseDate = new Date()): { start: string; end: string } {
  return {
    start: createDateString(new Date(baseDate.getFullYear(), baseDate.getMonth(), 1)),
    end: createDateString(new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0)),
  };
}

function formatDateForInputLabel(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function enumerateDates(start: string, end: string): string[] {
  const values: string[] = [];
  const cursor = new Date(`${start}T00:00:00`);
  const endDate = new Date(`${end}T00:00:00`);

  while (cursor <= endDate) {
    values.push(createDateString(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return values;
}

function escapeCsvValue(value: string | number | null | undefined): string {
  const text = `${value ?? ''}`.replace(/"/g, '""');
  return `"${text}"`;
}

function buildLeaveNote(leave: LeaveRecord | undefined): string {
  if (!leave) return '-';

  const segments = [`${leave.type === 'izin' ? 'Izin' : 'Sakit'}: ${leave.reason}`];

  if (leave.request_mode === 'partial_day' && leave.start_time && leave.end_time) {
    segments.push(`Jam izin ${leave.start_time.slice(0, 5)}-${leave.end_time.slice(0, 5)}`);
  }

  if (leave.reviewer_notes) {
    segments.push(`Catatan reviewer: ${leave.reviewer_notes}`);
  }

  if (leave.admin_notes) {
    segments.push(`Catatan admin: ${leave.admin_notes}`);
  }

  return segments.join(' | ');
}

function getPunctualityLabel(attendance: RekapAttendance): string {
  if (attendance.status !== 'hadir') {
    return '-';
  }

  return attendance.is_late
    ? `Terlambat ${formatLateDuration(attendance.late_minutes || 0)}`
    : 'Tepat waktu';
}

function getDivisionDisplayName(value: string | null | undefined): string {
  return value?.trim() || 'Tanpa divisi';
}

async function getImagePlacement(url: string): Promise<{
  base64: string;
  extension: 'jpeg' | 'png';
  width: number;
  height: number;
} | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;

    const blob = await response.blob();
    const base64 = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });

    if (!base64) return null;

    const dimensions = await new Promise<{ width: number; height: number } | null>((resolve) => {
      const image = new Image();
      const objectUrl = URL.createObjectURL(blob);
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({ width: image.naturalWidth, height: image.naturalHeight });
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      };
      image.src = objectUrl;
    });

    if (!dimensions) return null;

    return {
      base64,
      extension: blob.type === 'image/png' ? 'png' : 'jpeg',
      width: dimensions.width,
      height: dimensions.height,
    };
  } catch {
    return null;
  }
}

export default function RekapPage() {
  const initialRange = useMemo(() => getMonthRange(), []);
  const [attendances, setAttendances] = useState<RekapAttendance[]>([]);
  const [leaveMap, setLeaveMap] = useState<Map<string, LeaveRecord>>(new Map());
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [startDate, setStartDate] = useState(initialRange.start);
  const [endDate, setEndDate] = useState(initialRange.end);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState('all');
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const fetchAll = async () => {
      if (!startDate || !endDate || startDate > endDate) {
        setAttendances([]);
        setLeaveMap(new Map());
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const [attendanceResult, leaveResult] = await Promise.all([
          supabase
            .from('attendances')
            .select('id,user_id,date,check_in_time,check_out_time,check_in_photo,check_out_photo,status,is_late,late_minutes,profiles(full_name,division,position,username)')
            .gte('date', startDate)
            .lte('date', endDate)
            .order('date', { ascending: true })
            .limit(2000),
          supabase
            .from('leave_requests')
            .select('user_id,type,request_mode,start_date,end_date,start_time,end_time,reason,reviewer_notes,admin_notes')
            .eq('status', 'approved')
            .eq('affects_attendance', true)
            .lte('start_date', endDate)
            .gte('end_date', startDate),
        ]);

        const leaveEntries = new Map<string, LeaveRecord>();
        for (const leave of (leaveResult.data || []) as LeaveRecord[]) {
          for (const date of enumerateDates(leave.start_date, leave.end_date)) {
            if (date < startDate || date > endDate) continue;
            leaveEntries.set(`${leave.user_id}_${date}`, leave);
          }
        }

        setAttendances((attendanceResult.data || []) as RekapAttendance[]);
        setLeaveMap(leaveEntries);
      } catch {
        setAttendances([]);
        setLeaveMap(new Map());
      } finally {
        setLoading(false);
      }
    };

    void fetchAll();
  }, [endDate, startDate, supabase]);

  const divisionOptions = useMemo(() => {
    return Array.from(
      new Set(attendances.map((attendance) => getDivisionDisplayName(attendance.profiles?.division)))
    ).sort((left, right) => left.localeCompare(right, 'id-ID'));
  }, [attendances]);

  const rekapRows = useMemo<RekapRow[]>(() => {
    return attendances
      .map((attendance) => {
        const profile = attendance.profiles;
        const division = getDivisionDisplayName(profile?.division);
        const leave = leaveMap.get(`${attendance.user_id}_${attendance.date}`);

        return {
          attendance,
          profile,
          division,
          statusLabel: attendance.status.replaceAll('_', ' '),
          punctualityLabel: getPunctualityLabel(attendance),
          noteLabel: buildLeaveNote(leave),
        };
      })
      .filter((row) => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return selectedDivision === 'all' || row.division === selectedDivision;

        const matchesQuery = [
          row.profile?.full_name,
          row.profile?.username,
          row.profile?.position,
          row.division,
          row.noteLabel,
        ]
          .filter(Boolean)
          .some((value) => value!.toLowerCase().includes(query));

        if (!matchesQuery) return false;
        return selectedDivision === 'all' || row.division === selectedDivision;
      })
      .sort((left, right) => {
        const divisionCompare = left.division.localeCompare(right.division, 'id-ID');
        if (divisionCompare !== 0) return divisionCompare;

        const nameCompare = (left.profile?.full_name || '').localeCompare(right.profile?.full_name || '', 'id-ID');
        if (nameCompare !== 0) return nameCompare;

        return left.attendance.date.localeCompare(right.attendance.date);
      });
  }, [attendances, leaveMap, searchQuery, selectedDivision]);

  const divisionRowCount = useMemo(() => {
    return rekapRows.reduce<Record<string, number>>((accumulator, row) => {
      accumulator[row.division] = (accumulator[row.division] || 0) + 1;
      return accumulator;
    }, {});
  }, [rekapRows]);

  const totals = useMemo(() => {
    return {
      rows: rekapRows.length,
      divisions: new Set(rekapRows.map((row) => row.division)).size,
      hadir: rekapRows.filter((row) => row.attendance.status === 'hadir').length,
      leave: rekapRows.filter((row) => row.attendance.status === 'izin' || row.attendance.status === 'sakit').length,
    };
  }, [rekapRows]);

  const handleExportExcel = async () => {
    setExporting(true);

    try {
      const ExcelJS = (await import('exceljs')).default;
      const { saveAs } = await import('file-saver');

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Rekap Absensi');

      worksheet.columns = [
        { header: 'No', key: 'no', width: 6 },
        { header: 'Divisi', key: 'division', width: 20 },
        { header: 'Nama', key: 'name', width: 28 },
        { header: 'Jabatan', key: 'position', width: 24 },
        { header: 'Tanggal', key: 'date', width: 16 },
        { header: 'Jam Datang', key: 'checkIn', width: 14 },
        { header: 'Foto Masuk', key: 'checkInPhoto', width: 16 },
        { header: 'Jam Pulang', key: 'checkOut', width: 14 },
        { header: 'Foto Keluar', key: 'checkOutPhoto', width: 16 },
        { header: 'Status', key: 'status', width: 14 },
        { header: 'Ketepatan', key: 'punctuality', width: 24 },
        { header: 'Catatan', key: 'note', width: 42 },
      ];

      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
      headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
      headerRow.height = 26;

      rekapRows.forEach((row, index) => {
        const nextRow = worksheet.addRow({
          no: index + 1,
          division: row.division,
          name: row.profile?.full_name || '-',
          position: row.profile?.position || '-',
          date: formatDateTable(row.attendance.date),
          checkIn: formatTimeShort(row.attendance.check_in_time),
          checkInPhoto: '',
          checkOut: formatTimeShort(row.attendance.check_out_time),
          checkOutPhoto: '',
          status: row.statusLabel,
          punctuality: row.punctualityLabel,
          note: row.noteLabel,
        });

        nextRow.height = 72;
        nextRow.alignment = { vertical: 'middle' };
      });

      const imageTasks = rekapRows.flatMap((row, index) => {
        const worksheetRow = index + 2;

        return [
          { url: row.attendance.check_in_photo, column: 6, row: worksheetRow },
          { url: row.attendance.check_out_photo, column: 8, row: worksheetRow },
        ].filter((entry) => !!entry.url);
      });

      for (const imageTask of imageTasks) {
        const image = await getImagePlacement(imageTask.url!);
        if (!image) continue;

        const maxWidth = 88;
        const maxHeight = 58;
        const scale = Math.min(maxWidth / image.width, maxHeight / image.height, 1);
        const width = Math.max(36, Math.round(image.width * scale));
        const height = Math.max(36, Math.round(image.height * scale));
        const offsetX = (maxWidth - width) / 2;
        const offsetY = (maxHeight - height) / 2;

        const imageId = workbook.addImage({ base64: image.base64, extension: image.extension });
        worksheet.addImage(imageId, {
          tl: { col: imageTask.column + offsetX / 64, row: imageTask.row - 1 + offsetY / 20 },
          ext: { width, height },
        });
      }

      let mergeStart = 2;
      let currentDivision = rekapRows[0]?.division;
      for (let index = 1; index <= rekapRows.length; index += 1) {
        const division = rekapRows[index]?.division;
        if (division !== currentDivision) {
          const mergeEnd = index + 1;
          if (currentDivision && mergeEnd > mergeStart) {
            worksheet.mergeCells(`B${mergeStart}:B${mergeEnd}`);
          }
          mergeStart = index + 2;
          currentDivision = division;
        }
      }

      worksheet.eachRow((row, rowNumber) => {
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          };

          if (rowNumber > 1) {
            cell.alignment = {
              vertical: 'middle',
              horizontal: 'left',
              wrapText: true,
            };
          }
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();
      saveAs(
        new Blob([buffer]),
        `Rekap_Absensi_${startDate}_${endDate}.xlsx`
      );
    } catch (error) {
      console.error('Export excel error:', error);
      alert('Gagal export Excel + foto');
    } finally {
      setExporting(false);
    }
  };

  const handleExportCSV = () => {
    try {
      const BOM = '\uFEFF';
      const headers = [
        'No',
        'Divisi',
        'Nama',
        'Username',
        'Jabatan',
        'Tanggal',
        'Jam Datang',
        'Jam Pulang',
        'Status',
        'Ketepatan',
        'Catatan',
        'Foto Masuk URL',
        'Foto Keluar URL',
      ];

      const rows = rekapRows.map((row, index) => [
        index + 1,
        escapeCsvValue(row.division),
        escapeCsvValue(row.profile?.full_name || '-'),
        escapeCsvValue(row.profile?.username || '-'),
        escapeCsvValue(row.profile?.position || '-'),
        escapeCsvValue(formatDateTable(row.attendance.date)),
        escapeCsvValue(formatTimeShort(row.attendance.check_in_time)),
        escapeCsvValue(formatTimeShort(row.attendance.check_out_time)),
        escapeCsvValue(row.statusLabel),
        escapeCsvValue(row.punctualityLabel),
        escapeCsvValue(row.noteLabel),
        escapeCsvValue(row.attendance.check_in_photo || ''),
        escapeCsvValue(row.attendance.check_out_photo || ''),
      ].join(','));

      const csvContent = `${BOM}${headers.join(',')}\n${rows.join('\n')}`;
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `Rekap_Absensi_${startDate}_${endDate}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Gagal export CSV');
    }
  };

  return (
    <ProtectedRoute allowedRoles={['administrator_sistem', 'pimpinan_sistem']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <CalendarRange className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold">Rekap Data Absensi</h1>
            </div>
            <p className="max-w-3xl text-sm text-muted-foreground">
              Rekap ini sudah dilengkapi filter tanggal, filter divisi, jam datang, jam pulang, status ketepatan waktu,
              serta catatan izin atau sakit agar lebih mudah dibaca dan diekspor.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/holidays">
                <FolderCog className="mr-2 h-4 w-4" />
                Kelola Hari Libur
              </Link>
            </Button>
            <Button onClick={handleExportCSV} variant="outline" size="sm">
              <FileDown className="mr-2 h-4 w-4" />
              Download CSV
            </Button>
            <Button onClick={handleExportExcel} variant="outline" size="sm" disabled={exporting}>
              {exporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menyiapkan Foto...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Excel + Foto
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card className="border-emerald-100 bg-emerald-50/70">
            <CardContent className="flex items-center gap-3 p-5">
              <div className="rounded-full bg-emerald-100 p-3">
                <Users className="h-5 w-5 text-emerald-700" />
              </div>
              <div>
                <p className="text-sm text-emerald-700">Total Rekap</p>
                <p className="text-2xl font-bold text-emerald-900">{totals.rows}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-sky-100 bg-sky-50/70">
            <CardContent className="flex items-center gap-3 p-5">
              <div className="rounded-full bg-sky-100 p-3">
                <BriefcaseBusiness className="h-5 w-5 text-sky-700" />
              </div>
              <div>
                <p className="text-sm text-sky-700">Divisi Tampil</p>
                <p className="text-2xl font-bold text-sky-900">{totals.divisions}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-amber-100 bg-amber-50/70">
            <CardContent className="flex items-center gap-3 p-5">
              <div className="rounded-full bg-amber-100 p-3">
                <Filter className="h-5 w-5 text-amber-700" />
              </div>
              <div>
                <p className="text-sm text-amber-700">Periode</p>
                <p className="text-sm font-semibold text-amber-900">
                  {formatDateForInputLabel(startDate)} - {formatDateForInputLabel(endDate)}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-violet-100 bg-violet-50/70">
            <CardContent className="flex items-center gap-3 p-5">
              <div className="rounded-full bg-violet-100 p-3">
                <FileDown className="h-5 w-5 text-violet-700" />
              </div>
              <div>
                <p className="text-sm text-violet-700">Izin / Sakit</p>
                <p className="text-2xl font-bold text-violet-900">{totals.leave}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Filter Rekap</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 lg:grid-cols-[1fr_1fr_220px_minmax(0,1fr)]">
            <div>
              <label className="text-sm text-muted-foreground">Tanggal mulai</label>
              <Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Tanggal akhir</label>
              <Input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Divisi</label>
              <Select value={selectedDivision} onValueChange={setSelectedDivision}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Semua divisi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua divisi</SelectItem>
                  {divisionOptions.map((division) => (
                    <SelectItem key={division} value={division}>
                      {division}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Cari</label>
              <div className="relative mt-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Nama, username, jabatan, catatan..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-lg">
              Data Rekap ({rekapRows.length} baris)
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Kolom divisi digabung per grup agar tampilan lebih rapi.
            </p>
          </CardHeader>
          <CardContent>
            {loading ? (
              <PageLoading />
            ) : rekapRows.length === 0 ? (
              <p className="py-10 text-center text-muted-foreground">Belum ada data untuk filter yang dipilih.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Divisi</TableHead>
                      <TableHead>Nama</TableHead>
                      <TableHead>Jabatan</TableHead>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Jam Datang</TableHead>
                      <TableHead>Foto Masuk</TableHead>
                      <TableHead>Jam Pulang</TableHead>
                      <TableHead>Foto Keluar</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Ketepatan</TableHead>
                      <TableHead>Catatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rekapRows.map((row, index) => {
                      const previousDivision = rekapRows[index - 1]?.division;
                      const showDivisionCell = previousDivision !== row.division;
                      const statusVariant = STATUS_VARIANT[row.attendance.status] || 'outline';

                      return (
                        <TableRow key={row.attendance.id} className="align-top">
                          {showDivisionCell && (
                            <TableCell
                              rowSpan={divisionRowCount[row.division]}
                              className="min-w-[180px] bg-slate-50 align-middle"
                            >
                              <div className="space-y-1">
                                <p className="font-semibold text-slate-900">{row.division}</p>
                                <p className="text-xs text-muted-foreground">
                                  {divisionRowCount[row.division]} data
                                </p>
                              </div>
                            </TableCell>
                          )}
                          <TableCell className="min-w-[220px]">
                            <div>
                              <p className="font-medium">{row.profile?.full_name || '-'}</p>
                              <p className="text-xs text-muted-foreground">@{row.profile?.username || '-'}</p>
                            </div>
                          </TableCell>
                          <TableCell className="min-w-[180px]">{row.profile?.position || '-'}</TableCell>
                          <TableCell>{formatDateTable(row.attendance.date)}</TableCell>
                          <TableCell>{formatTimeShort(row.attendance.check_in_time)}</TableCell>
                          <TableCell>
                            {row.attendance.check_in_photo ? (
                              <button onClick={() => setPreviewPhoto(row.attendance.check_in_photo)} className="relative group">
                                <img
                                  src={row.attendance.check_in_photo}
                                  alt="Foto Masuk"
                                  className="h-14 w-14 rounded-xl border object-cover shadow-sm transition-opacity group-hover:opacity-85"
                                  loading="lazy"
                                />
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
                                  <Camera className="h-4 w-4 text-white drop-shadow-md" />
                                </div>
                              </button>
                            ) : (
                              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-muted">
                                <ImageIcon className="h-4 w-4 text-muted-foreground" />
                              </div>
                            )}
                          </TableCell>
                          <TableCell>{formatTimeShort(row.attendance.check_out_time)}</TableCell>
                          <TableCell>
                            {row.attendance.check_out_photo ? (
                              <button onClick={() => setPreviewPhoto(row.attendance.check_out_photo)} className="relative group">
                                <img
                                  src={row.attendance.check_out_photo}
                                  alt="Foto Keluar"
                                  className="h-14 w-14 rounded-xl border object-cover shadow-sm transition-opacity group-hover:opacity-85"
                                  loading="lazy"
                                />
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
                                  <Camera className="h-4 w-4 text-white drop-shadow-md" />
                                </div>
                              </button>
                            ) : (
                              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-muted">
                                <ImageIcon className="h-4 w-4 text-muted-foreground" />
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusVariant} className="capitalize">
                              {row.statusLabel}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {row.punctualityLabel === '-' ? (
                              <span className="text-sm text-muted-foreground">-</span>
                            ) : (
                              <Badge variant={row.attendance.is_late ? 'destructive' : 'success'}>
                                {row.punctualityLabel}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="min-w-[320px] text-sm leading-6 text-slate-700">
                            {row.noteLabel}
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

        <Dialog open={!!previewPhoto} onOpenChange={() => setPreviewPhoto(null)}>
          <DialogContent className="w-[min(96vw,1100px)] max-w-5xl p-2">
            {previewPhoto && (
              <div className="relative">
                <img
                  src={previewPhoto}
                  alt="Preview Foto Absensi"
                  className="mx-auto max-h-[82vh] w-full rounded-lg object-contain"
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
