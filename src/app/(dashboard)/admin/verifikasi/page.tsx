"use client"

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { formatDateTable, formatTimeShort, getTodayDateString } from '@/utils/date-formatter';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { CheckSquare, Eye, Search } from 'lucide-react';
import type { Attendance } from '@/types/database';
import { formatLateDuration } from '@/utils/attendance-rules';

export default function VerifikasiPage() {
  const { profile } = useAuth();
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState(getTodayDateString());
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const fetchAttendances = async () => {
      setLoading(true);
      try {
        const { data } = await supabase
          .from('attendances')
          .select('id,user_id,date,check_in_time,check_out_time,check_in_photo,check_out_photo,status,is_late,late_minutes, profiles(full_name, division, position, username)')
          .eq('date', dateFilter)
          .order('check_in_time', { ascending: true });

        setAttendances(data || []);
      } catch {
        setAttendances([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAttendances();
  }, [dateFilter, supabase]);

  const filteredAttendances = attendances.filter(att => {
    const profile = att.profiles as unknown as { full_name: string; division: string; position: string; username: string } | undefined;
    if (divisionFilter !== 'all' && profile?.division !== divisionFilter) return false;
    if (searchQuery && !profile?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const divisions = [...new Set(attendances.map(a => {
    const p = a.profiles as unknown as { division: string } | undefined;
    return p?.division;
  }).filter(Boolean))];

  if (loading && !profile) return <PageLoading />;

  return (
    <ProtectedRoute allowedRoles={['administrator_sistem', 'pimpinan_sistem']}>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <CheckSquare className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Verifikasi Absensi</h1>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-40"
          />
          <Select value={divisionFilter} onValueChange={setDivisionFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Semua Divisi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Divisi</SelectItem>
              {divisions.map(d => d && (
                <SelectItem key={d} value={d}>{d}</SelectItem>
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
              Data Absensi - {formatDateTable(dateFilter)} ({filteredAttendances.length} orang)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <PageLoading />
            ) : filteredAttendances.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">
                Tidak ada data absensi untuk tanggal dan filter yang dipilih
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama</TableHead>
                    <TableHead>Divisi</TableHead>
                    <TableHead>Check-in</TableHead>
                    <TableHead>Check-out</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ketepatan</TableHead>
                    <TableHead>Foto</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAttendances.map((att) => {
                    const p = att.profiles as unknown as { full_name: string; division: string; position: string } | undefined;
                    return (
                      <TableRow key={att.id}>
                        <TableCell className="font-medium">{p?.full_name}</TableCell>
                        <TableCell>{p?.division}</TableCell>
                        <TableCell>{formatTimeShort(att.check_in_time)}</TableCell>
                        <TableCell>{formatTimeShort(att.check_out_time)}</TableCell>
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
                        <TableCell>
                          <div className="flex gap-2">
                            {att.check_in_photo && (
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button variant="outline" size="sm">
                                    <Eye className="mr-1 h-3 w-3" /> In
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="w-[min(96vw,1100px)] max-w-5xl">
                                  <DialogHeader>
                                    <DialogTitle>Foto Check-in - {p?.full_name}</DialogTitle>
                                  </DialogHeader>
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={att.check_in_photo} alt="Check-in" loading="lazy" className="mx-auto max-h-[82vh] w-full rounded-lg object-contain" />
                                </DialogContent>
                              </Dialog>
                            )}
                            {att.check_out_photo && (
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button variant="outline" size="sm">
                                    <Eye className="mr-1 h-3 w-3" /> Out
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="w-[min(96vw,1100px)] max-w-5xl">
                                  <DialogHeader>
                                    <DialogTitle>Foto Check-out - {p?.full_name}</DialogTitle>
                                  </DialogHeader>
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={att.check_out_photo} alt="Check-out" loading="lazy" className="mx-auto max-h-[82vh] w-full rounded-lg object-contain" />
                                </DialogContent>
                              </Dialog>
                            )}
                          </div>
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
