"use client"

import { useEffect, useState, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { PageLoading } from '@/components/shared/LoadingSpinner';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { Users, Pencil, Trash2, Search, Loader2, Crown, Shield, GraduationCap } from 'lucide-react';
import { formatDateTable } from '@/utils/date-formatter';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { SuccessPopup } from '@/components/shared/SuccessPopup';
import type { Profile } from '@/types/database';

export default function UsersPage() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingUser, setEditingUser] = useState<Profile | null>(null);
  const [editRole, setEditRole] = useState('');
  const [editDivision, setEditDivision] = useState('');
  const [editPosition, setEditPosition] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [successPopup, setSuccessPopup] = useState<{ open: boolean; title: string; message: string }>({ open: false, title: '', message: '' });
  const { toast } = useToast();
  const supabase = useMemo(() => createClient(), []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('profiles')
        .select('id,full_name,username,division,position,role,created_at')
        .order('full_name', { ascending: true });
      setUsers(data || []);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = users.filter(u =>
    u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.division.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleEdit = (user: Profile) => {
    setEditingUser(user);
    setEditRole(user.role);
    setEditDivision(user.division);
    setEditPosition(user.position);
  };

  const handleSave = async () => {
    if (!editingUser) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: editRole, division: editDivision, position: editPosition })
        .eq('id', editingUser.id);

      if (error) throw error;
      toast({ title: 'Berhasil', description: 'Data pengguna berhasil diperbarui' });
      setEditingUser(null);
      fetchUsers();
    } catch {
      toast({ title: 'Gagal', description: 'Gagal memperbarui data', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const openDeleteConfirm = (userId: string, fullName: string) => {
    setDeleteTarget({ id: userId, name: fullName });
    setShowDeleteConfirm(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      // Use server-side API for complete deletion (Auth + DB + Storage)
      const res = await fetch('/api/auth/delete-user', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: deleteTarget.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus pengguna');
      setSuccessPopup({ open: true, title: 'Pengguna Dihapus', message: `${deleteTarget.name} berhasil dihapus sepenuhnya dari sistem.` });
      fetchUsers();
    } catch (err) {
      toast({ title: 'Gagal', description: err instanceof Error ? err.message : 'Gagal menghapus pengguna', variant: 'destructive' });
    } finally {
      setShowDeleteConfirm(false);
      setDeleteTarget(null);
    }
  };

  const roleBadge = (role: string) => {
    switch (role) {
      case 'pimpinan_sistem': return <Badge variant="secondary" className="flex items-center gap-1"><Crown className="h-3 w-3" /> Pimpinan Sistem</Badge>;
      case 'administrator_sistem': return <Badge className="flex items-center gap-1"><Shield className="h-3 w-3" /> Administrator Sistem</Badge>;
      default: return <Badge variant="outline" className="flex items-center gap-1"><GraduationCap className="h-3 w-3" /> Peserta Magang</Badge>;
    }
  };

  return (
    <ProtectedRoute allowedRoles={['pimpinan_sistem']}>
      <ConfirmDialog
        open={showDeleteConfirm}
        onClose={() => { setShowDeleteConfirm(false); setDeleteTarget(null); }}
        onConfirm={handleDelete}
        title="Hapus Pengguna?"
        message={`Pengguna "${deleteTarget?.name}" akan dihapus secara permanen. Data absensi dan izin terkait juga akan terhapus. Tindakan ini tidak bisa dibatalkan.`}
        confirmText="Ya, Hapus"
        variant="danger"
      />
      <SuccessPopup
        open={successPopup.open}
        onClose={() => setSuccessPopup(prev => ({ ...prev, open: false }))}
        title={successPopup.title}
        message={successPopup.message}
        theme="green"
      />
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Users className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-bold sm:text-2xl">Kelola Pengguna</h1>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari nama, username, divisi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 min-h-[44px]"
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Daftar Pengguna ({filteredUsers.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <PageLoading />
            ) : (
              <>
              {/* Desktop Table */}
              <div className="hidden sm:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama</TableHead>
                      <TableHead>Username</TableHead>
                      <TableHead>Divisi</TableHead>
                      <TableHead>Jabatan</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Terdaftar</TableHead>
                      <TableHead>Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.full_name}</TableCell>
                        <TableCell>@{user.username}</TableCell>
                        <TableCell>{user.division}</TableCell>
                        <TableCell>{user.position}</TableCell>
                        <TableCell>{roleBadge(user.role)}</TableCell>
                        <TableCell>{formatDateTable(user.created_at)}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm" onClick={() => handleEdit(user)}>
                                  <Pencil className="h-3 w-3" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Edit Pengguna: {editingUser?.full_name}</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                  <div className="space-y-2">
                                    <Label>Role</Label>
                                    <Select value={editRole} onValueChange={setEditRole}>
                                      <SelectTrigger><SelectValue /></SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="peserta_magang">Peserta Magang</SelectItem>
                                        <SelectItem value="administrator_sistem">Administrator Sistem</SelectItem>
                                        <SelectItem value="pimpinan_sistem">Pimpinan Sistem</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Divisi</Label>
                                    <Select value={editDivision} onValueChange={setEditDivision}>
                                      <SelectTrigger><SelectValue /></SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="Program Development">Program Development</SelectItem>
                                        <SelectItem value="Event & Community Management">Event & Community Management</SelectItem>
                                        <SelectItem value="Legal & Partnerships">Legal & Partnerships</SelectItem>
                                        <SelectItem value="SME Relations">SME Relations</SelectItem>
                                        <SelectItem value="Front Office">Front Office</SelectItem>
                                        <SelectItem value="Database Administrator">Database Administrator</SelectItem>
                                        <SelectItem value="Creative Design">Creative Design</SelectItem>
                                        <SelectItem value="Content Producer">Content Producer</SelectItem>
                                        <SelectItem value="Social Media Strategist">Social Media Strategist</SelectItem>
                                        <SelectItem value="Digital Marketing">Digital Marketing</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Jabatan</Label>
                                    <Select value={editPosition} onValueChange={setEditPosition}>
                                      <SelectTrigger><SelectValue /></SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="Leader">Leader</SelectItem>
                                        <SelectItem value="Anggota">Anggota</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                </div>
                                <DialogFooter>
                                  <DialogClose asChild>
                                    <Button variant="outline">Batal</Button>
                                  </DialogClose>
                                  <Button onClick={handleSave} disabled={saving}>
                                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                    Simpan
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-red-600"
                              onClick={() => openDeleteConfirm(user.id, user.full_name)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card Layout */}
              <div className="space-y-3 sm:hidden">
                {filteredUsers.map((user) => (
                  <div key={user.id} className="rounded-lg border p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold">{user.full_name}</p>
                        <p className="text-sm text-muted-foreground">@{user.username}</p>
                      </div>
                      {roleBadge(user.role)}
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
                      <span>Divisi: <span className="text-foreground">{user.division}</span></span>
                      <span>Jabatan: <span className="text-foreground">{user.position}</span></span>
                      <span>Terdaftar: <span className="text-foreground">{formatDateTable(user.created_at)}</span></span>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" className="flex-1 min-h-[40px]" onClick={() => handleEdit(user)}>
                            <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Edit Pengguna: {editingUser?.full_name}</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <div className="space-y-2">
                              <Label>Role</Label>
                              <Select value={editRole} onValueChange={setEditRole}>
                                <SelectTrigger className="min-h-[44px]"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="peserta_magang">Peserta Magang</SelectItem>
                                  <SelectItem value="administrator_sistem">Administrator Sistem</SelectItem>
                                  <SelectItem value="pimpinan_sistem">Pimpinan Sistem</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>Divisi</Label>
                              <Select value={editDivision} onValueChange={setEditDivision}>
                                <SelectTrigger className="min-h-[44px]"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Program Development">Program Development</SelectItem>
                                  <SelectItem value="Event & Community Management">Event & Community Management</SelectItem>
                                  <SelectItem value="Legal & Partnerships">Legal & Partnerships</SelectItem>
                                  <SelectItem value="SME Relations">SME Relations</SelectItem>
                                  <SelectItem value="Front Office">Front Office</SelectItem>
                                  <SelectItem value="Database Administrator">Database Administrator</SelectItem>
                                  <SelectItem value="Creative Design">Creative Design</SelectItem>
                                  <SelectItem value="Content Producer">Content Producer</SelectItem>
                                  <SelectItem value="Social Media Strategist">Social Media Strategist</SelectItem>
                                  <SelectItem value="Digital Marketing">Digital Marketing</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>Jabatan</Label>
                              <Select value={editPosition} onValueChange={setEditPosition}>
                                <SelectTrigger className="min-h-[44px]"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Leader">Leader</SelectItem>
                                  <SelectItem value="Anggota">Anggota</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <DialogFooter>
                            <DialogClose asChild>
                              <Button variant="outline" className="min-h-[44px]">Batal</Button>
                            </DialogClose>
                            <Button onClick={handleSave} disabled={saving} className="min-h-[44px]">
                              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                              Simpan
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-red-600 min-h-[40px]"
                        onClick={() => openDeleteConfirm(user.id, user.full_name)}
                      >
                        <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Hapus
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
