"use client"

import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import ProfileLoading from './loading';
import { UserCircle, Loader2 } from 'lucide-react';
import ProfilePictureUpload from '@/components/profile/ProfilePictureUpload';
import { generateGenZMessage } from '@/utils/gen-z-messages';
import type { Profile } from '@/types/database';

export default function ProfilePage() {
  const { profile, refetchProfile } = useAuth();
  const [formData, setFormData] = useState<Partial<Profile>>({});
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name,
        phone: profile.phone,
        address: profile.address,
        university: profile.university,
        major: profile.major,
        semester: profile.semester,
      });
    }
  }, [profile]);

  if (!profile) return <ProfileLoading />;

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name,
          phone: formData.phone,
          address: formData.address,
          university: formData.university,
          major: formData.major,
          semester: formData.semester,
        })
        .eq('id', profile.id);

      if (error) throw error;

      toast({ title: 'Berhasil', description: generateGenZMessage('profile_updated') });
      refetchProfile();
    } catch {
      toast({ title: 'Gagal', description: 'Gagal memperbarui profil', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <UserCircle className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">Profil Saya</h1>
      </div>

      {/* Profile Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Informasi Pribadi</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-6 flex items-center gap-5">
            <ProfilePictureUpload
              currentAvatarUrl={profile.avatar_url}
              fullName={profile.full_name}
              onUploaded={refetchProfile}
            />
            <div>
              <h2 className="text-xl font-bold">{profile.full_name}</h2>
              <p className="text-muted-foreground">@{profile.username}</p>
              <p className="text-sm text-muted-foreground">
                {profile.division} - {profile.position}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 text-sm">
            <div><span className="text-muted-foreground">Universitas:</span> {profile.university}</div>
            <div><span className="text-muted-foreground">Jurusan:</span> {profile.major}</div>
            <div><span className="text-muted-foreground">Semester:</span> {profile.semester}</div>
            <div><span className="text-muted-foreground">Jenis Kelamin:</span> {profile.gender}</div>
            <div><span className="text-muted-foreground">Tempat Lahir:</span> {profile.birth_place}</div>
            <div><span className="text-muted-foreground">Tanggal Lahir:</span> {profile.birth_date}</div>
            <div><span className="text-muted-foreground">No. WhatsApp:</span> {profile.phone}</div>
            <div><span className="text-muted-foreground">Role:</span> <span className="capitalize">{profile.role === 'pimpinan_sistem' ? 'Pimpinan Sistem' : profile.role === 'administrator_sistem' ? 'Administrator Sistem' : 'Peserta Magang'}</span></div>
          </div>
        </CardContent>
      </Card>

      {/* Edit Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Edit Profil</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Nama Lengkap</Label>
                <Input
                  value={formData.full_name || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>No. WhatsApp</Label>
                <Input
                  value={formData.phone || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Universitas</Label>
                <Input
                  value={formData.university || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, university: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Jurusan</Label>
                <Input
                  value={formData.major || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, major: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Semester</Label>
                <Input
                  type="number"
                  value={formData.semester || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, semester: parseInt(e.target.value) }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Alamat</Label>
              <Input
                value={formData.address || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
              />
            </div>
            <Button type="submit" disabled={loading}>
              {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Menyimpan...</> : 'Simpan Perubahan'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
