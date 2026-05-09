"use client"

import { useEffect, useMemo, useState } from 'react';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { CalendarDays, CalendarRange, Info, Loader2, Sparkles, Trash2 } from 'lucide-react';
import { formatDateTable, getMonthName } from '@/utils/date-formatter';

interface HolidayItem {
  id: string;
  date: string;
  note: string | null;
  active: boolean;
  created_by: string | null;
  created_at: string;
}

const HOLIDAY_TYPES = [
  { value: 'Libur Nasional', description: 'Dipakai untuk hari besar atau tanggal merah nasional.' },
  { value: 'Cuti Bersama', description: 'Digunakan jika instansi ikut penyesuaian cuti bersama.' },
  { value: 'Libur Instansi', description: 'Cocok untuk agenda internal atau kebijakan kantor.' },
  { value: 'Kegiatan Khusus', description: 'Dipakai untuk event, pelatihan, atau aktivitas non-rutin.' },
  { value: 'Lainnya', description: 'Jika tidak ada kategori yang cocok, isi detail manual.' },
];

function getMonthRange(year: number, month: number): { start: string; end: string } {
  const start = new Date(year, month, 1).toISOString().split('T')[0];
  const end = new Date(year, month + 1, 0).toISOString().split('T')[0];
  return { start, end };
}

function getDayLabel(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long' });
}

function buildHolidayNote(type: string, note: string): string {
  const trimmedNote = note.trim();

  if (type === 'Lainnya') {
    return trimmedNote;
  }

  return trimmedNote ? `${type} - ${trimmedNote}` : type;
}

function splitHolidayNote(note: string | null): { type: string; detail: string } {
  if (!note) {
    return { type: 'Tanpa catatan', detail: '-' };
  }

  const matchingType = HOLIDAY_TYPES.find((item) => item.value !== 'Lainnya' && note.startsWith(item.value));
  if (!matchingType) {
    return { type: 'Lainnya', detail: note };
  }

  const detail = note.replace(`${matchingType.value} - `, '').replace(matchingType.value, '').trim();
  return {
    type: matchingType.value,
    detail: detail || '-',
  };
}

export default function HolidaysAdminPage() {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formDate, setFormDate] = useState(currentDate.toISOString().split('T')[0]);
  const [formType, setFormType] = useState(HOLIDAY_TYPES[0].value);
  const [formNote, setFormNote] = useState('');

  const monthRange = useMemo(() => getMonthRange(selectedYear, selectedMonth), [selectedMonth, selectedYear]);

  useEffect(() => {
    const fetchHolidays = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/holidays?start=${monthRange.start}&end=${monthRange.end}`);
        const result = await response.json();
        setHolidays(result.holidays || []);
      } catch {
        setHolidays([]);
      } finally {
        setLoading(false);
      }
    };

    void fetchHolidays();
  }, [monthRange.end, monthRange.start]);

  const upcomingHoliday = useMemo(() => {
    const today = currentDate.toISOString().split('T')[0];
    return holidays.find((holiday) => holiday.date >= today) || null;
  }, [currentDate, holidays]);

  const summary = useMemo(() => {
    const groupedTypes = holidays.reduce<Record<string, number>>((accumulator, holiday) => {
      const parsed = splitHolidayNote(holiday.note);
      accumulator[parsed.type] = (accumulator[parsed.type] || 0) + 1;
      return accumulator;
    }, {});

    return {
      total: holidays.length,
      active: holidays.filter((holiday) => holiday.active).length,
      categories: Object.keys(groupedTypes).length,
      mostUsed: Object.entries(groupedTypes).sort((left, right) => right[1] - left[1])[0]?.[0] || 'Belum ada',
    };
  }, [holidays]);

  const handleSave = async () => {
    const trimmedNote = formNote.trim();
    if (formType === 'Lainnya' && !trimmedNote) {
      alert('Catatan wajib diisi jika memilih jenis libur Lainnya.');
      return;
    }

    try {
      setSaving(true);
      const response = await fetch('/api/holidays', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: formDate,
          note: buildHolidayNote(formType, formNote),
          active: true,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Gagal menyimpan hari libur');

      setFormNote('');
      if (formDate >= monthRange.start && formDate <= monthRange.end) {
        setHolidays((previous) => {
          const exists = previous.find((item) => item.date === formDate);
          if (exists) {
            return previous
              .map((item) => (item.date === formDate ? result.holiday : item))
              .sort((left, right) => left.date.localeCompare(right.date));
          }

          return [...previous, result.holiday].sort((left, right) => left.date.localeCompare(right.date));
        });
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Gagal menyimpan hari libur');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (date: string) => {
    if (!confirm('Hapus hari libur ini?')) return;

    try {
      const response = await fetch('/api/holidays', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Gagal menghapus hari libur');
      setHolidays((previous) => previous.filter((item) => item.date !== date));
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Gagal menghapus hari libur');
    }
  };

  const selectedTypeDescription = HOLIDAY_TYPES.find((item) => item.value === formType)?.description;

  return (
    <ProtectedRoute allowedRoles={['administrator_sistem', 'pimpinan_sistem']}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <CalendarDays className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold">Pengaturan Hari Libur</h1>
            </div>
            <p className="max-w-3xl text-sm text-muted-foreground">
              Halaman ini dipakai administrator sistem dan pimpinan sistem untuk mengatur hari libur bulanan.
              Saat libur diaktifkan, dashboard user akan langsung menampilkan alasan libur dan absensi otomatis ditutup.
            </p>
          </div>

          <div className="flex gap-2">
            <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value, 10))}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }, (_, index) => (
                  <SelectItem key={index} value={index.toString()}>
                    {getMonthName(index)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value, 10))}>
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[2024, 2025, 2026, 2027, 2028].map((year) => (
                  <SelectItem key={year} value={year.toString()}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card className="border-emerald-100 bg-emerald-50/70">
            <CardContent className="p-5">
              <p className="text-sm text-emerald-700">Total Hari Libur</p>
              <p className="mt-2 text-3xl font-bold text-emerald-900">{summary.total}</p>
              <p className="text-xs text-emerald-700/80">bulan {getMonthName(selectedMonth)}</p>
            </CardContent>
          </Card>
          <Card className="border-sky-100 bg-sky-50/70">
            <CardContent className="p-5">
              <p className="text-sm text-sky-700">Status Aktif</p>
              <p className="mt-2 text-3xl font-bold text-sky-900">{summary.active}</p>
              <p className="text-xs text-sky-700/80">sedang memblokir absensi</p>
            </CardContent>
          </Card>
          <Card className="border-violet-100 bg-violet-50/70">
            <CardContent className="p-5">
              <p className="text-sm text-violet-700">Kategori Tercatat</p>
              <p className="mt-2 text-3xl font-bold text-violet-900">{summary.categories}</p>
              <p className="text-xs text-violet-700/80">jenis libur berbeda</p>
            </CardContent>
          </Card>
          <Card className="border-amber-100 bg-amber-50/70">
            <CardContent className="p-5">
              <p className="text-sm text-amber-700">Kategori Terbanyak</p>
              <p className="mt-2 text-lg font-bold text-amber-900">{summary.mostUsed}</p>
              <p className="text-xs text-amber-700/80">pola yang paling sering dipakai</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_380px]">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Tambah atau Ubah Hari Libur</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm text-muted-foreground">Tanggal libur</label>
                  <Input
                    type="date"
                    value={formDate}
                    onChange={(event) => setFormDate(event.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">Jenis libur</label>
                  <Select value={formType} onValueChange={setFormType}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {HOLIDAY_TYPES.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.value}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-700">
                <p className="font-medium text-slate-900">Breakdown pilihan</p>
                <p className="mt-1">{selectedTypeDescription}</p>
                <p className="mt-2 text-slate-600">
                  Jika kategori bawaan tidak sesuai, pilih <strong>Lainnya</strong> lalu isi catatan manual.
                </p>
              </div>

              <div>
                <label className="text-sm text-muted-foreground">Catatan libur</label>
                <Textarea
                  value={formNote}
                  onChange={(event) => setFormNote(event.target.value)}
                  placeholder={
                    formType === 'Lainnya'
                      ? 'Contoh: Libur karena penutupan kantor untuk pemeliharaan jaringan.'
                      : 'Opsional. Contoh: memperingati Waisak, penyesuaian operasional, atau catatan tambahan.'
                  }
                  className="mt-1 min-h-[120px]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                <div className="flex items-start gap-2 text-sm text-slate-700">
                  <Info className="mt-0.5 h-4 w-4 text-slate-500" />
                  <p>
                    Hari libur yang disimpan akan langsung dipakai untuk dashboard user, halaman absensi,
                    dan validasi server saat check-in atau check-out.
                  </p>
                </div>
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    'Simpan Hari Libur'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Sparkles className="h-5 w-5 text-primary" />
                Info Bulan Ini
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-2xl bg-slate-900 p-5 text-white">
                <p className="text-sm text-slate-300">Periode aktif</p>
                <p className="mt-2 text-xl font-semibold">
                  {getMonthName(selectedMonth)} {selectedYear}
                </p>
                <p className="mt-2 text-sm text-slate-300">
                  Pastikan seluruh tanggal libur bulan ini sudah tercatat agar user mendapatkan informasi yang jelas.
                </p>
              </div>

              <div className="rounded-2xl border bg-white p-4">
                <p className="text-sm text-muted-foreground">Libur terdekat</p>
                {upcomingHoliday ? (
                  <div className="mt-2 space-y-1">
                    <p className="font-semibold">{formatDateTable(upcomingHoliday.date)}</p>
                    <p className="text-sm text-slate-700">{upcomingHoliday.note || 'Tanpa catatan'}</p>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground">Belum ada jadwal libur mendatang pada periode ini.</p>
                )}
              </div>

              <div className="rounded-2xl border bg-white p-4">
                <p className="text-sm text-muted-foreground">Tips pengisian</p>
                <ul className="mt-2 space-y-2 text-sm text-slate-700">
                  <li>Gunakan kategori standar supaya dashboard user lebih konsisten.</li>
                  <li>Tambahkan catatan spesifik jika ada penyesuaian operasional.</li>
                  <li>Periksa kembali sebelum bulan berjalan dimulai.</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-lg">
              Daftar Hari Libur Bulan {getMonthName(selectedMonth)} {selectedYear}
            </CardTitle>
            <div className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">
              {holidays.length} tanggal tersimpan
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Memuat data hari libur...
              </div>
            ) : holidays.length === 0 ? (
              <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
                Belum ada hari libur yang diset untuk bulan ini.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Hari</TableHead>
                      <TableHead>Jenis</TableHead>
                      <TableHead>Catatan</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {holidays.map((holiday) => {
                      const parsedNote = splitHolidayNote(holiday.note);

                      return (
                        <TableRow key={holiday.id}>
                          <TableCell className="font-medium">{formatDateTable(holiday.date)}</TableCell>
                          <TableCell>{getDayLabel(holiday.date)}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{parsedNote.type}</Badge>
                          </TableCell>
                          <TableCell className="min-w-[280px] text-sm leading-6 text-slate-700">
                            {parsedNote.detail}
                          </TableCell>
                          <TableCell>
                            {holiday.active ? <Badge variant="success">Aktif</Badge> : <Badge variant="secondary">Nonaktif</Badge>}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="outline" size="sm" onClick={() => handleDelete(holiday.date)}>
                              <Trash2 className="mr-1 h-4 w-4" />
                              Hapus
                            </Button>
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

        <Card className="border-slate-200 bg-slate-50/70">
          <CardContent className="flex items-start gap-3 p-5 text-sm text-slate-700">
            <CalendarRange className="mt-0.5 h-5 w-5 text-slate-500" />
            <p>
              Semua pengaturan di halaman ini otomatis terbaca oleh dashboard user. Jika tanggal yang dipilih adalah akhir pekan
              atau hari libur yang diset admin atau pimpinan, user akan langsung melihat bahwa absensi tidak tersedia beserta
              alasan liburnya.
            </p>
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
