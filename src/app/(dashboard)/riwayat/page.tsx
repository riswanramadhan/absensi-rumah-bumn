"use client"

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useAttendance } from '@/hooks/useAttendance';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDateTable, formatTimeShort, getMonthName } from '@/utils/date-formatter';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import { History } from 'lucide-react';

export default function RiwayatPage() {
  const { profile } = useAuth();
  const { attendances, stats, loading, fetchAttendances } = useAttendance(profile?.id);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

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

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <History className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Riwayat Absensi</h1>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Check-in</TableHead>
                  <TableHead>Check-out</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendances.map((att) => (
                  <TableRow key={att.id}>
                    <TableCell className="font-medium">{formatDateTable(att.date)}</TableCell>
                    <TableCell>{formatTimeShort(att.check_in_time)}</TableCell>
                    <TableCell>{formatTimeShort(att.check_out_time)}</TableCell>
                    <TableCell>{statusBadge(att.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
