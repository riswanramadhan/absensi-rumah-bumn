"use client"

import { useEffect, useState, useMemo, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { formatDateTable } from '@/utils/date-formatter';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { CheckCircle, XCircle, Eye, Shield, Search, Loader2, ArrowRight, Clock as ClockIcon, PauseCircle, CheckCircle2, ClipboardList } from 'lucide-react';
import type { LeaveRequest } from '@/types/database';
import { formatDurationMinutes, formatTimeHHMM } from '@/utils/leave-utils';

export default function PimpinanApprovalPage() {
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [processing, setProcessing] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const { toast } = useToast();
  const supabase = useMemo(() => createClient(), []);

  const fetchLeaveRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ all: 'true' });
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const response = await fetch(`/api/leave?${params}`);
      const result = await response.json();
      setLeaveRequests(result.data || []);
    } catch {
      setLeaveRequests([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchLeaveRequests();
  }, [fetchLeaveRequests]);

  // Real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('leave-requests-pimpinan')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'leave_requests',
        },
        () => {
          fetchLeaveRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, fetchLeaveRequests]);

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    if (processing) return;

    if (action === 'reject' && !rejectionReason.trim()) {
      toast({ title: 'Gagal', description: 'Alasan penolakan wajib diisi', variant: 'destructive' });
      return;
    }

    setProcessing(id);
    try {
      const response = await fetch('/api/leave', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          action,
          admin_notes: adminNotes,
          rejection_reason: rejectionReason,
        }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error);

      const actionLabels: Record<string, string> = {
        approve: 'Pengajuan berhasil disetujui (Final Approval)',
        reject: 'Pengajuan berhasil ditolak',
      };

      toast({ title: 'Berhasil!', description: actionLabels[action] });
      setAdminNotes('');
      setRejectionReason('');
      fetchLeaveRequests();
    } catch (err) { 
      toast({
        title: 'Gagal',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
        variant: 'destructive',
      });
    } finally {
      setProcessing(null);
    }
  };

  const filteredRequests = leaveRequests.filter(req => {
    const p = req.profiles as unknown as { full_name: string; division: string } | undefined;
    if (searchQuery && !p?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const statusBadge = (status: string) => {
    switch (status) {
      case 'pending_verifikasi': return <Badge variant="warning" className="flex items-center gap-1"><ClockIcon className="h-3 w-3" /> Menunggu Verifikasi Admin</Badge>;
      case 'hold': return <Badge variant="secondary" className="flex items-center gap-1"><PauseCircle className="h-3 w-3" /> Di-hold</Badge>;
      case 'verified': return <Badge className="bg-blue-600 flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Siap Approval</Badge>;
      case 'approved': return <Badge variant="success" className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Disetujui</Badge>;
      case 'rejected': return <Badge variant="destructive" className="flex items-center gap-1"><XCircle className="h-3 w-3" /> Ditolak</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  const getScheduleLabel = (req: LeaveRequest): string => {
    if (req.request_mode === 'partial_day') {
      return `${formatDateTable(req.start_date)} • ${formatTimeHHMM(req.start_time)}-${formatTimeHHMM(req.end_time)}`;
    }

    return `${formatDateTable(req.start_date)} - ${formatDateTable(req.end_date)}`;
  };

  const getScheduleDisplay = (req: LeaveRequest) => {
    if (req.request_mode === 'partial_day') {
      return (
        <div className="space-y-0.5">
          <p className="font-medium whitespace-nowrap">{formatDateTable(req.start_date)}</p>
          <p className="text-xs text-muted-foreground">
            {formatTimeHHMM(req.start_time)} - {formatTimeHHMM(req.end_time)}
          </p>
        </div>
      );
    }

    return <p className="whitespace-nowrap">{formatDateTable(req.start_date)} - {formatDateTable(req.end_date)}</p>;
  };

  const getTemporaryImpactText = (req: LeaveRequest): string | null => {
    if (req.request_mode !== 'partial_day') return null;
    return req.affects_attendance ? 'Dihitung izin' : 'Tetap hadir';
  };

  const getScopeBadge = (req: LeaveRequest) => {
    if (req.request_mode !== 'partial_day') {
      return <Badge variant="outline">Harian</Badge>;
    }

    if (req.affects_attendance) {
      return <Badge variant="warning">Sementara 6j+</Badge>;
    }

    return <Badge variant="secondary">Sementara</Badge>;
  };

  const getActionButtons = (req: LeaveRequest) => {
    const verifiedByProfile = req.verified_by_profile as unknown as { full_name: string } | undefined;

    // Pimpinan can approve/reject verified requests
    if (req.status === 'verified') {
      return (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Diverifikasi oleh: {verifiedByProfile?.full_name || '-'}
          </p>
          <div className="flex gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="text-green-600">
                  <CheckCircle className="mr-1 h-3 w-3" /> Approve
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Approve Pengajuan (Final)</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <p className="text-sm">
                    Setujui izin <strong>{req.type}</strong> dari{' '}
                    <strong>{(req.profiles as unknown as { full_name: string })?.full_name}</strong>?
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Jadwal: {getScheduleLabel(req)}
                  </p>
                  {req.request_mode === 'partial_day' && req.duration_minutes && (
                    <p className="text-xs text-muted-foreground">{formatDurationMinutes(req.duration_minutes)}</p>
                  )}
                  {getTemporaryImpactText(req) && <p className="text-xs text-muted-foreground">{getTemporaryImpactText(req)}</p>}
                  <div className="rounded-lg bg-muted p-3">
                    <p className="text-sm font-medium mb-1">Alasan Pengajuan:</p>
                    <p className="text-sm whitespace-pre-wrap">{req.reason}</p>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Catatan (opsional)</label>
                    <Textarea
                      placeholder="Tambahkan catatan..."
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      rows={2}
                    />
                  </div>
                  <p className="text-xs text-green-600 font-medium">
                    Ini adalah persetujuan final. Setelah disetujui, status izin akan langsung berubah menjadi &quot;Disetujui&quot;.
                  </p>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Batal</Button>
                  </DialogClose>
                  <Button
                    onClick={() => handleAction(req.id, 'approve')}
                    disabled={processing === req.id}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {processing === req.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                    Approve
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="text-red-600">
                  <XCircle className="mr-1 h-3 w-3" /> Reject
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Reject Pengajuan</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <p className="text-sm">
                    Tolak izin <strong>{req.type}</strong> dari{' '}
                    <strong>{(req.profiles as unknown as { full_name: string })?.full_name}</strong>?
                  </p>
                  <div className="rounded-lg bg-muted p-3">
                    <p className="text-sm font-medium mb-1">Alasan Pengajuan:</p>
                    <p className="text-sm whitespace-pre-wrap">{req.reason}</p>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Alasan Penolakan (wajib) *</label>
                    <Textarea
                      placeholder="Berikan alasan penolakan yang jelas..."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      rows={3}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Batal</Button>
                  </DialogClose>
                  <Button
                    variant="destructive"
                    onClick={() => handleAction(req.id, 'reject')}
                    disabled={processing === req.id || !rejectionReason.trim()}
                  >
                    {processing === req.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <XCircle className="mr-2 h-4 w-4" />}
                    Reject
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      );
    }

    // Show status info for other states
    if (req.status === 'approved') {
      const approvedByProfile = req.approved_by_profile as unknown as { full_name: string } | undefined;
      return (
        <span className="text-xs text-green-600">
          Disetujui oleh: {approvedByProfile?.full_name || '-'}
        </span>
      );
    }

    if (req.status === 'rejected') {
      const rejectedByProfile = req.rejected_by_profile as unknown as { full_name: string } | undefined;
      return (
        <div className="text-xs text-red-600">
          <p>Ditolak oleh: {rejectedByProfile?.full_name || '-'}</p>
          {req.rejection_reason && <p className="mt-1">Alasan: {req.rejection_reason}</p>}
        </div>
      );
    }

    if (req.status === 'hold') {
      const holdByProfile = req.hold_by_profile as unknown as { full_name: string } | undefined;
      return (
        <div className="text-xs text-yellow-700">
          <p>Di-hold oleh: {holdByProfile?.full_name || '-'}</p>
          {req.hold_note && <p className="mt-1">Alasan: {req.hold_note}</p>}
        </div>
      );
    }

    if (req.status === 'pending_verifikasi') {
      return <span className="text-xs text-muted-foreground">Menunggu verifikasi admin</span>;
    }

    return <span className="text-xs text-muted-foreground">-</span>;
  };

  return (
    <ProtectedRoute allowedRoles={['pimpinan_sistem']}>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Approval Izin (Pimpinan)</h1>
            <p className="text-sm text-muted-foreground">
              Final approval untuk pengajuan izin yang sudah diverifikasi administrator
            </p>
          </div>
        </div>

        {/* Flow Info */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <p className="text-sm text-blue-800 font-medium flex items-center gap-1"><ClipboardList className="h-4 w-4" /> Alur Persetujuan Izin (Bertingkat):</p>
            <div className="flex items-center gap-2 mt-2 text-xs text-blue-700 flex-wrap">
              <Badge variant="outline" className="border-blue-300">1. Peserta Submit</Badge>
              <ArrowRight className="h-3 w-3" />
              <Badge variant="outline" className="border-blue-300">2. Admin Verifikasi/Hold</Badge>
              <ArrowRight className="h-3 w-3" />
              <Badge variant="outline" className="border-blue-300 bg-blue-100">3. Pimpinan Approve/Reject</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="pending_verifikasi">Menunggu Verifikasi</SelectItem>
              <SelectItem value="hold">Di-hold</SelectItem>
              <SelectItem value="verified">Siap Approval</SelectItem>
              <SelectItem value="approved">Disetujui</SelectItem>
              <SelectItem value="rejected">Ditolak</SelectItem>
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
              Pengajuan Izin ({filteredRequests.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <PageLoading />
            ) : filteredRequests.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">
                Tidak ada pengajuan izin
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama</TableHead>
                      <TableHead>Divisi</TableHead>
                      <TableHead>Tipe</TableHead>
                      <TableHead>Jadwal</TableHead>
                      <TableHead>Alasan</TableHead>
                      <TableHead>Lampiran</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Aksi / Info</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRequests.map((req) => {
                      const p = req.profiles as unknown as { full_name: string; division: string; position: string } | undefined;
                      return (
                        <TableRow key={req.id}>
                          <TableCell className="font-medium">{p?.full_name}</TableCell>
                          <TableCell>{p?.division}</TableCell>
                          <TableCell className="capitalize">{req.type}</TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              {getScheduleDisplay(req)}
                              <div>{getScopeBadge(req)}</div>
                              {req.request_mode === 'partial_day' && req.duration_minutes && (
                                <p className="text-xs text-muted-foreground">{formatDurationMinutes(req.duration_minutes)}</p>
                              )}
                              {getTemporaryImpactText(req) && <p className="text-xs text-muted-foreground">{getTemporaryImpactText(req)}</p>}
                            </div>
                          </TableCell>
                          <TableCell className="max-w-[300px]">
                            <p className="whitespace-pre-wrap text-sm">{req.reason}</p>
                          </TableCell>
                          <TableCell>
                            {req.attachment_url ? (
                              <a href={req.attachment_url} target="_blank" rel="noopener noreferrer">
                                <Button variant="outline" size="sm">
                                  <Eye className="mr-1 h-3 w-3" /> Lihat
                                </Button>
                              </a>
                            ) : (
                              <span className="text-xs text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>{statusBadge(req.status)}</TableCell>
                          <TableCell className="min-w-[200px]">{getActionButtons(req)}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
