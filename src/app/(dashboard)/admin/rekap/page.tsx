"use client"

import { useEffect, useState, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { formatDateTable, formatTimeShort, getMonthName } from '@/utils/date-formatter';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { ClipboardList, Download, Search } from 'lucide-react';
import type { Attendance } from '@/types/database';

export default function RekapPage() {
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [searchQuery, setSearchQuery] = useState('');
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      const startDate = new Date(selectedYear, selectedMonth, 1).toISOString().split('T')[0];
      const endDate = new Date(selectedYear, selectedMonth + 1, 0).toISOString().split('T')[0];

      const { data } = await supabase
        .from('attendances')
        .select('id,user_id,date,check_in_time,check_out_time,status, profiles(full_name, division, position, username)')
        .gte('date', startDate)
        .lte('date', endDate)
        .order('date', { ascending: true })
        .limit(500);

      setAttendances(data || []);
      setLoading(false);
    };

    fetchAll();
  }, [selectedMonth, selectedYear, supabase]);

  const filteredAttendances = attendances.filter(att => {
    const p = att.profiles as unknown as { full_name: string } | undefined;
    if (searchQuery && !p?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const handleExportExcel = async () => {
    try {
      const { utils, writeFile } = await import('xlsx');

      const exportData = filteredAttendances.map(att => {
        const p = att.profiles as unknown as { full_name: string; division: string; position: string } | undefined;
        return {
          'Tanggal': formatDateTable(att.date),
          'Nama': p?.full_name || '',
          'Divisi': p?.division || '',
          'Jabatan': p?.position || '',
          'Check-in': formatTimeShort(att.check_in_time),
          'Check-out': formatTimeShort(att.check_out_time),
          'Status': att.status,
        };
      });

      const ws = utils.json_to_sheet(exportData);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, 'Rekap Absensi');
      writeFile(wb, `Rekap_Absensi_${getMonthName(selectedMonth)}_${selectedYear}.xlsx`);
    } catch {
      alert('Gagal export data');
    }
  };

  return (
    <ProtectedRoute allowedRoles={['administrator_sistem', 'pimpinan_sistem']}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Rekap Data Absensi</h1>
          </div>
          <Button onClick={handleExportExcel} variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Export Excel
          </Button>
        </div>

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
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Nama</TableHead>
                    <TableHead>Divisi</TableHead>
                    <TableHead>Check-in</TableHead>
                    <TableHead>Check-out</TableHead>
                    <TableHead>Status</TableHead>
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
                        <TableCell>{formatTimeShort(att.check_out_time)}</TableCell>
                        <TableCell>
                          <Badge variant={att.status === 'hadir' ? 'success' : att.status === 'izin' ? 'warning' : 'destructive'}>
                            {att.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
