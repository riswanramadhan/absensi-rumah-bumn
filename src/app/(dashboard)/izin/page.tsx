"use client"

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateTable } from '@/utils/date-formatter';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import { FileText, Plus, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { LeaveRequest } from '@/types/database';

export default function IzinPage() {
  const { profile } = useAuth();
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const fetchLeaveRequests = async () => {
    if (!profile?.id) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('leave_requests')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false });

    setLeaveRequests(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchLeaveRequests();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, supabase]);

  // Real-time subscription for user's leave requests
  useEffect(() => {
    if (!profile?.id) return;

    const channel = supabase
      .channel(`leave-user-${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'leave_requests',
          filter: `user_id=eq.${profile.id}`,
        },
        () => {
          fetchLeaveRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, supabase]);

  if (loading) return <PageLoading />;

  const statusBadge = (status: string) => {
    switch (status) {
      case 'pending': return <Badge variant="warning">⏳ Menunggu Front Office</Badge>;
      case 'delivered': return <Badge variant="secondary">📨 Diproses Pimpinan RB</Badge>;
      case 'approved': return <Badge variant="success">✅ Disetujui</Badge>;
      case 'rejected': return <Badge variant="destructive">❌ Ditolak</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileText className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Izin / Sakit</h1>
        </div>
        <Button onClick={() => router.push('/izin/pengajuan')}>
          <Plus className="mr-2 h-4 w-4" />
          Ajukan Izin/Sakit
        </Button>
      </div>

      {/* Flow Info */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="p-4">
          <p className="text-sm text-blue-800 font-medium">📋 Alur Persetujuan:</p>
          <div className="flex items-center gap-2 mt-2 text-xs text-blue-700 flex-wrap">
            <Badge variant="outline" className="border-blue-300">Anda Submit</Badge>
            <ArrowRight className="h-3 w-3" />
              <Badge variant="outline" className="border-blue-300">Front Office Review</Badge>
            <ArrowRight className="h-3 w-3" />
              <Badge variant="outline" className="border-blue-300">Pimpinan RB Approve</Badge>
            <ArrowRight className="h-3 w-3" />
            <Badge variant="outline" className="border-blue-300">Status Update</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Riwayat Pengajuan</CardTitle>
        </CardHeader>
        <CardContent>
          {leaveRequests.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              Belum ada pengajuan izin/sakit
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tipe</TableHead>
                  <TableHead>Tanggal Mulai</TableHead>
                  <TableHead>Tanggal Selesai</TableHead>
                  <TableHead>Alasan</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaveRequests.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell className="capitalize font-medium">{req.type}</TableCell>
                    <TableCell>{formatDateTable(req.start_date)}</TableCell>
                    <TableCell>{formatDateTable(req.end_date)}</TableCell>
                    <TableCell className="max-w-[200px] truncate">{req.reason}</TableCell>
                    <TableCell>{statusBadge(req.status)}</TableCell>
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
