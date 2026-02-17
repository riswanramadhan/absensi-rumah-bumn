"use client"

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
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
import { Send, CheckCircle, XCircle, Eye, FileText, Search, Loader2, ArrowRight } from 'lucide-react';
import type { LeaveRequest } from '@/types/database';

export default function AdminIzinPage() {
  const { profile } = useAuth();
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [processing, setProcessing] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const { toast } = useToast();
  const supabase = useMemo(() => createClient(), []);

  const isSuperadmin = profile?.role === 'superadmin';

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

  // Real-time subscription for leave request updates
  useEffect(() => {
    const channel = supabase
      .channel('leave-requests-admin')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'leave_requests',
        },
        () => {
          // Refetch on any change
          fetchLeaveRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, fetchLeaveRequests]);

  const handleAction = async (id: string, action: 'deliver' | 'approve' | 'reject') => {
    if (processing) return; // Prevent double click
    setProcessing(id);
    try {
      const response = await fetch('/api/leave', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action, admin_notes: adminNotes }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error);

      const actionLabels: Record<string, string> = {
        deliver: 'Pengajuan berhasil dikirim ke Pimpinan RB',
        approve: 'Pengajuan berhasil disetujui',
        reject: 'Pengajuan berhasil ditolak',
      };

      toast({ title: 'Berhasil! ✅', description: actionLabels[action] });
      setAdminNotes('');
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
      case 'pending': return <Badge variant="warning">⏳ Menunggu</Badge>;
      case 'delivered': return <Badge variant="secondary">📨 Dikirim ke Pimpinan RB</Badge>;
      case 'approved': return <Badge variant="success">✅ Disetujui</Badge>;
      case 'rejected': return <Badge variant="destructive">❌ Ditolak</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  const getActionButtons = (req: LeaveRequest) => {
    // Admin can deliver pending requests
    if (profile?.role === 'admin' && req.status === 'pending') {
      return (
        <Dialog>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="text-blue-600">
              <Send className="mr-1 h-3 w-3" /> Kirim ke Pimpinan RB
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Kirim ke Pimpinan RB</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <p className="text-sm text-muted-foreground">
                Pengajuan izin dari <strong>{(req.profiles as unknown as { full_name: string })?.full_name}</strong> akan
                dikirim ke Pimpinan RB untuk persetujuan.
              </p>
              <div className="space-y-2">
                <label className="text-sm font-medium">Catatan Front Office (opsional)</label>
                <Textarea
                  placeholder="Tambahkan catatan jika diperlukan..."
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Batal</Button>
              </DialogClose>
              <Button
                onClick={() => handleAction(req.id, 'deliver')}
                disabled={processing === req.id}
              >
                {processing === req.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ArrowRight className="mr-2 h-4 w-4" />}
                Kirim
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      );
    }

    // Superadmin can approve/reject delivered requests
    if (profile?.role === 'superadmin' && req.status === 'delivered') {
      return (
        <div className="flex gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="text-green-600">
                <CheckCircle className="mr-1 h-3 w-3" /> Setujui
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Setujui Pengajuan</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <p className="text-sm">
                  Setujui izin <strong>{req.type}</strong> dari{' '}
                  <strong>{(req.profiles as unknown as { full_name: string })?.full_name}</strong>?
                </p>
                <p className="text-sm text-muted-foreground">
                  Tanggal: {formatDateTable(req.start_date)} - {formatDateTable(req.end_date)}
                </p>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Catatan (opsional)</label>
                  <Textarea
                    placeholder="Catatan pimpinan..."
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    rows={2}
                  />
                </div>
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
                  Setujui
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="text-red-600">
                <XCircle className="mr-1 h-3 w-3" /> Tolak
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Tolak Pengajuan</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <p className="text-sm">
                  Tolak izin <strong>{req.type}</strong> dari{' '}
                  <strong>{(req.profiles as unknown as { full_name: string })?.full_name}</strong>?
                </p>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Alasan Penolakan</label>
                  <Textarea
                    placeholder="Berikan alasan penolakan..."
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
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
                  disabled={processing === req.id}
                >
                  {processing === req.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <XCircle className="mr-2 h-4 w-4" />}
                  Tolak
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      );
    }

    return <span className="text-xs text-muted-foreground">-</span>;
  };

  return (
    <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <FileText className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Kelola Pengajuan Izin</h1>
            <p className="text-sm text-muted-foreground">
              {isSuperadmin
                ? 'Setujui atau tolak pengajuan izin dari Front Office'
                : 'Kirim pengajuan izin ke Pimpinan RB untuk persetujuan'}
            </p>
          </div>
        </div>

        {/* Flow Info */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <p className="text-sm text-blue-800 font-medium">📋 Alur Persetujuan Izin:</p>
            <div className="flex items-center gap-2 mt-2 text-xs text-blue-700 flex-wrap">
              <Badge variant="outline" className="border-blue-300">User Submit</Badge>
              <ArrowRight className="h-3 w-3" />
              <Badge variant="outline" className="border-blue-300">Front Office Deliver</Badge>
              <ArrowRight className="h-3 w-3" />
              <Badge variant="outline" className="border-blue-300">Pimpinan RB Approve/Reject</Badge>
              <ArrowRight className="h-3 w-3" />
              <Badge variant="outline" className="border-blue-300">Status → User</Badge>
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
              <SelectItem value="pending">Menunggu</SelectItem>
              <SelectItem value="delivered">Dikirim ke Pimpinan RB</SelectItem>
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
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Alasan</TableHead>
                      <TableHead>Lampiran</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Aksi</TableHead>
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
                          <TableCell className="whitespace-nowrap">
                            {formatDateTable(req.start_date)} - {formatDateTable(req.end_date)}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate">{req.reason}</TableCell>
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
                          <TableCell>{getActionButtons(req)}</TableCell>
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
