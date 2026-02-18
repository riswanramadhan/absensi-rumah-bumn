"use client"

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { formatDateTable } from '@/utils/date-formatter';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import { FileText, Plus, ArrowRight, Clock as ClockIcon, PauseCircle, CheckCircle, CheckCircle2, XCircle, ClipboardList, Pencil, Loader2, RefreshCw, Download, ImageIcon, FileIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { generateGenZMessage } from '@/utils/gen-z-messages';
import type { LeaveRequest } from '@/types/database';

export default function IzinPage() {
  const { profile } = useAuth();
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingReq, setEditingReq] = useState<LeaveRequest | null>(null);
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editReason, setEditReason] = useState('');
  const [editFile, setEditFile] = useState<File | null>(null);
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const supabase = useMemo(() => createClient(), []);

  const fetchLeaveRequests = async () => {
    if (!profile?.id) {
      setLoading(false);
      return;
    }
    try {
      const response = await fetch('/api/leave');
      const result = await response.json();
      setLeaveRequests(result.data || []);
    } catch {
      setLeaveRequests([]);
    }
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

  const openEditDialog = (req: LeaveRequest) => {
    setEditingReq(req);
    setEditStartDate(req.start_date);
    setEditEndDate(req.end_date);
    setEditReason(req.reason);
    setEditFile(null);
  };

  const handleEditSubmit = async () => {
    if (!editingReq) return;
    setSubmittingEdit(true);
    try {
      const formData = new FormData();
      formData.append('start_date', editStartDate);
      formData.append('end_date', editEndDate);
      formData.append('reason', editReason);
      if (editFile) formData.append('attachment', editFile);

      const response = await fetch(`/api/leave/${editingReq.id}/edit`, {
        method: 'PATCH',
        body: formData,
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error);

      toast({
        title: 'Berhasil!',
        description: generateGenZMessage('leave_resubmitted'),
      });
      setEditingReq(null);
      fetchLeaveRequests();
    } catch (err) {
      toast({
        title: 'Gagal',
        description: err instanceof Error ? err.message : 'Gagal mengedit pengajuan',
        variant: 'destructive',
      });
    } finally {
      setSubmittingEdit(false);
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case 'pending_verifikasi': return <Badge variant="warning" className="flex items-center gap-1"><ClockIcon className="h-3 w-3" /> Menunggu Verifikasi</Badge>;
      case 'hold': return <Badge variant="secondary" className="flex items-center gap-1"><PauseCircle className="h-3 w-3" /> Di-hold</Badge>;
      case 'verified': return <Badge className="bg-blue-600 text-white flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Diverifikasi, Menunggu Approval</Badge>;
      case 'approved': return <Badge variant="success" className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Disetujui</Badge>;
      case 'rejected': return <Badge variant="destructive" className="flex items-center gap-1"><XCircle className="h-3 w-3" /> Ditolak</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  const getStatusDetail = (req: LeaveRequest) => {
    const holdByProfile = req.hold_by_profile as unknown as { full_name: string } | undefined;
    const verifiedByProfile = req.verified_by_profile as unknown as { full_name: string } | undefined;
    const approvedByProfile = req.approved_by_profile as unknown as { full_name: string } | undefined;
    const rejectedByProfile = req.rejected_by_profile as unknown as { full_name: string } | undefined;

    switch (req.status) {
      case 'hold':
        return (
          <div className="mt-1 rounded bg-yellow-50 p-2 text-xs text-yellow-800">
            <p><strong>Di-hold oleh:</strong> {holdByProfile?.full_name || '-'}</p>
            <p className="mt-1"><strong>Alasan:</strong> {req.hold_note || '-'}</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-2 text-yellow-700 border-yellow-400 hover:bg-yellow-100"
              onClick={() => openEditDialog(req)}
            >
              <Pencil className="mr-1 h-3 w-3" /> Edit & Kirim Ulang
            </Button>
          </div>
        );
      case 'verified':
        return (
          <div className="mt-1 rounded bg-blue-50 p-2 text-xs text-blue-800">
            <p><strong>Diverifikasi oleh:</strong> {verifiedByProfile?.full_name || '-'}</p>
            <p className="mt-1">Menunggu approval dari Pimpinan Sistem</p>
          </div>
        );
      case 'approved':
        return (
          <div className="mt-1 rounded bg-green-50 p-2 text-xs text-green-800">
            <p><strong>Disetujui oleh:</strong> {approvedByProfile?.full_name || '-'}</p>
          </div>
        );
      case 'rejected':
        return (
          <div className="mt-1 rounded bg-red-50 p-2 text-xs text-red-800">
            <p><strong>Ditolak oleh:</strong> {rejectedByProfile?.full_name || '-'}</p>
            {req.rejection_reason && (
              <p className="mt-1"><strong>Alasan:</strong> {req.rejection_reason}</p>
            )}
          </div>
        );
      default:
        return null;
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
          <p className="text-sm text-blue-800 font-medium flex items-center gap-1"><ClipboardList className="h-4 w-4" /> Alur Persetujuan (Bertingkat):</p>
          <div className="flex items-center gap-2 mt-2 text-xs text-blue-700 flex-wrap">
            <Badge variant="outline" className="border-blue-300">1. Anda Submit</Badge>
            <ArrowRight className="h-3 w-3" />
            <Badge variant="outline" className="border-blue-300">2. Admin Verifikasi</Badge>
            <ArrowRight className="h-3 w-3" />
            <Badge variant="outline" className="border-blue-300">3. Pimpinan Approve</Badge>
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
                  <TableHead>Lampiran</TableHead>
                  <TableHead>Status & Detail</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaveRequests.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell className="capitalize font-medium">{req.type}</TableCell>
                    <TableCell>{formatDateTable(req.start_date)}</TableCell>
                    <TableCell>{formatDateTable(req.end_date)}</TableCell>
                    <TableCell className="max-w-[300px]">
                      <p className="whitespace-pre-wrap text-sm">{req.reason}</p>
                    </TableCell>
                    <TableCell>
                      {req.attachment_url ? (
                        <div className="flex items-center gap-2">
                          {/\.(jpg|jpeg|png|gif|webp)$/i.test(req.attachment_url) ? (
                            <a
                              href={req.attachment_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group relative h-10 w-10 overflow-hidden rounded border border-border transition-all hover:ring-2 hover:ring-primary"
                            >
                              <img
                                src={req.attachment_url}
                                alt="Lampiran"
                                className="h-full w-full object-cover"
                                loading="lazy"
                              />
                            </a>
                          ) : (
                            <FileIcon className="h-5 w-5 text-muted-foreground" />
                          )}
                          <a
                            href={req.attachment_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline flex items-center gap-1"
                          >
                            <Download className="h-3 w-3" /> Lihat
                          </a>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="min-w-[220px]">
                      {statusBadge(req.status)}
                      {getStatusDetail(req)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog for Hold requests */}
      <Dialog open={!!editingReq} onOpenChange={(open) => !open && setEditingReq(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" /> Edit & Kirim Ulang Pengajuan
            </DialogTitle>
          </DialogHeader>
          {editingReq && (
            <div className="space-y-4 py-2">
              <div className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
                <p className="font-medium">Catatan dari Admin:</p>
                <p className="mt-1">{editingReq.hold_note || '-'}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Tanggal Mulai</Label>
                  <Input
                    type="date"
                    value={editStartDate}
                    onChange={(e) => setEditStartDate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Tanggal Selesai</Label>
                  <Input
                    type="date"
                    value={editEndDate}
                    onChange={(e) => setEditEndDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Alasan</Label>
                <Textarea
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  rows={3}
                  placeholder="Jelaskan alasan izin/sakit..."
                />
              </div>

              <div className="space-y-2">
                <Label>Lampiran Baru (opsional)</Label>
                <Input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                />
                <p className="text-xs text-muted-foreground">Upload file baru jika ingin mengganti lampiran</p>
              </div>

              {editingReq.is_edited && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <RefreshCw className="h-3 w-3" /> Pengajuan ini sudah pernah diedit sebelumnya
                </p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingReq(null)}>
              Batal
            </Button>
            <Button
              onClick={handleEditSubmit}
              disabled={submittingEdit || !editReason.trim()}
            >
              {submittingEdit ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Mengirim...</>
              ) : (
                <><Pencil className="mr-2 h-4 w-4" /> Kirim Ulang</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
