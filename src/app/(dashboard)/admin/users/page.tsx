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
  const { toast } = useToast();
  const supabase = useMemo(() => createClient(), []);

  const fetchUsers = useCallback(async () => {
    const { data } = await supabase
      .from('profiles')
      .select('id,full_name,username,division,position,role,created_at')
      .order('full_name', { ascending: true });
    setUsers(data || []);
    setLoading(false);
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

  const handleDelete = async (userId: string, fullName: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus pengguna "${fullName}"?`)) return;
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', userId);
      if (error) throw error;
      toast({ title: 'Berhasil', description: 'Pengguna berhasil dihapus' });
      fetchUsers();
    } catch {
      toast({ title: 'Gagal', description: 'Gagal menghapus pengguna', variant: 'destructive' });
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
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Users className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Kelola Pengguna</h1>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari nama, username, divisi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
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
                            onClick={() => handleDelete(user.id, user.full_name)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
