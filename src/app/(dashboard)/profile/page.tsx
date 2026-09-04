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
import { UserCircle, Loader2, Eye, EyeOff, Lock, AtSign, Instagram, Check, X as XIcon, KeyRound, UserPen } from 'lucide-react';
import ProfilePictureUpload from '@/components/profile/ProfilePictureUpload';
import { capitalizeWords, capitalizeFirstLetter } from '@/utils/text-transform';
import { isValidIndonesianWhatsApp, normalizeIndonesianWhatsApp, toWhatsAppChatNumber } from '@/utils/phone';
import { SuccessPopup } from '@/components/shared/SuccessPopup';
import type { Profile } from '@/types/database';

function normalizeText(value: string | null | undefined): string {
  return (value || '').trim();
}

function normalizeInstagram(value: string | null | undefined): string {
  return normalizeText(value).replace(/^@/, '').toLowerCase();
}

export default function ProfilePage() {
  const { profile, refetchProfile } = useAuth();
  const [formData, setFormData] = useState<Partial<Profile & { instagram_username: string | null }>>({});
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const supabase = useMemo(() => createClient(), []);

  // Password change state
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Username change state
  const [showUsernameSection, setShowUsernameSection] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [usernameLoading, setUsernameLoading] = useState(false);

  // Success popup state
  const [successPopup, setSuccessPopup] = useState<{ open: boolean; title: string; message: string; theme: 'green' | 'blue' | 'purple' }>({
    open: false, title: '', message: '', theme: 'green'
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name,
        phone: normalizeIndonesianWhatsApp(profile.phone),
        address: profile.address,
        university: profile.university,
        major: profile.major,
        semester: profile.semester,
        instagram_username: profile.instagram_username || '',
      });
    }
  }, [profile]);

  const hasProfileChanges = useMemo(() => {
    if (!profile) return false;

    const current = {
      full_name: normalizeText(profile.full_name),
      phone: normalizeIndonesianWhatsApp(profile.phone),
      address: normalizeText(profile.address),
      university: normalizeText(profile.university),
      major: normalizeText(profile.major),
      semester: Number(profile.semester || 0),
      instagram_username: normalizeInstagram(profile.instagram_username),
    };

    const draft = {
      full_name: normalizeText(formData.full_name),
      phone: normalizeIndonesianWhatsApp(formData.phone),
      address: normalizeText(formData.address),
      university: normalizeText(formData.university),
      major: normalizeText(formData.major),
      semester: Number(formData.semester || 0),
      instagram_username: normalizeInstagram(formData.instagram_username),
    };

    return Object.keys(current).some((key) => {
      const field = key as keyof typeof current;
      return current[field] !== draft[field];
    });
  }, [formData, profile]);

  // Debounced username check
  useEffect(() => {
    if (!newUsername || newUsername.length < 3) {
      setUsernameAvailable(null);
      return;
    }
    const timer = setTimeout(async () => {
      setCheckingUsername(true);
      try {
        const res = await fetch('/api/profile/change-username', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: newUsername }),
        });
        const data = await res.json();
        setUsernameAvailable(data.available);
      } catch {
        setUsernameAvailable(null);
      } finally {
        setCheckingUsername(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [newUsername]);

  if (!profile) return <ProfileLoading />;

  const showSuccessLikePassword = (title: string, message: string) => {
    setSuccessPopup({
      open: true,
      title,
      message,
      theme: 'blue',
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!hasProfileChanges) {
      return;
    }

    if (!isValidIndonesianWhatsApp(formData.phone)) {
      toast({
        title: 'Nomor WhatsApp tidak valid',
        description: 'Gunakan nomor Indonesia dengan format +628xxxxxxxxxx.',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const igUsername = (formData.instagram_username || '').replace(/^@/, '').trim();
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name,
          phone: normalizeIndonesianWhatsApp(formData.phone),
          address: formData.address,
          university: formData.university,
          major: formData.major,
          semester: formData.semester,
          instagram_username: igUsername || null,
        })
        .eq('id', profile.id);

      if (error) throw error;

      showSuccessLikePassword('Profil Berhasil Diubah!', 'Perubahan profil kamu sudah tersimpan.');
      refetchProfile();
    } catch {
      toast({ title: 'Gagal', description: 'Gagal memperbarui profil', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({ title: 'Error', description: 'Semua field password wajib diisi', variant: 'destructive' });
      return;
    }
    if (newPassword.length < 8) {
      toast({ title: 'Error', description: 'Password baru minimal 8 karakter', variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: 'Error', description: 'Password baru tidak cocok', variant: 'destructive' });
      return;
    }

    setPasswordLoading(true);
    try {
      const res = await fetch('/api/profile/change-password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      showSuccessLikePassword('Password Berhasil Diubah!', 'Jangan lupa password barunya ya!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordSection(false);
    } catch (err) {
      toast({
        title: 'Gagal',
        description: err instanceof Error ? err.message : 'Gagal mengubah password',
        variant: 'destructive',
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleUsernameChange = async () => {
    if (!newUsername || newUsername.length < 3) {
      toast({ title: 'Error', description: 'Username minimal 3 karakter', variant: 'destructive' });
      return;
    }
    if (usernameAvailable === false) {
      toast({ title: 'Error', description: 'Username sudah dipakai', variant: 'destructive' });
      return;
    }

    setUsernameLoading(true);
    try {
      const res = await fetch('/api/profile/change-username', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newUsername }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      const savedUsername = data.newUsername || newUsername;
      showSuccessLikePassword('Username Berhasil Diubah!', `Username login kamu sekarang: @${savedUsername}`);
      setNewUsername('');
      setShowUsernameSection(false);
      refetchProfile();
    } catch (err) {
      toast({
        title: 'Gagal',
        description: err instanceof Error ? err.message : 'Gagal mengubah username',
        variant: 'destructive',
      });
    } finally {
      setUsernameLoading(false);
    }
  };

  const passwordStrength = (pw: string) => {
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score;
  };

  const strength = passwordStrength(newPassword);
  const strengthLabel = ['', 'Lemah', 'Cukup', 'Baik', 'Kuat', 'Sangat Kuat'][strength] || '';
  const strengthColor = ['', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-green-500', 'bg-emerald-500'][strength] || '';

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-8">
      <SuccessPopup
        open={successPopup.open}
        onClose={() => setSuccessPopup(prev => ({ ...prev, open: false }))}
        title={successPopup.title}
        message={successPopup.message}
        theme={successPopup.theme}
        showConfetti={true}
      />

      <div className="flex items-center gap-3">
        <UserCircle className="h-6 w-6 text-primary" />
        <h1 className="text-xl font-bold sm:text-2xl">Profil Saya</h1>
      </div>

      {/* Profile Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Informasi Pribadi</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-6 flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-5">
            <ProfilePictureUpload
              currentAvatarUrl={profile.avatar_url}
              fullName={profile.full_name}
              onUploaded={refetchProfile}
            />
            <div className="text-center sm:text-left">
              <h2 className="text-lg font-bold sm:text-xl">{profile.full_name}</h2>
              <p className="text-muted-foreground">@{profile.username}</p>
              <p className="text-sm text-muted-foreground">
                {profile.division} - {profile.position}
              </p>
              {profile.instagram_username && (
                <a
                  href={`https://instagram.com/${profile.instagram_username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-sm text-pink-600 hover:underline"
                >
                  <Instagram className="h-3.5 w-3.5" />
                  @{profile.instagram_username}
                </a>
              )}
            </div>
          </div>

          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="flex justify-between sm:block"><span className="text-muted-foreground">Universitas:</span> <span>{profile.university}</span></div>
            <div className="flex justify-between sm:block"><span className="text-muted-foreground">Jurusan:</span> <span>{profile.major}</span></div>
            <div className="flex justify-between sm:block"><span className="text-muted-foreground">Semester:</span> <span>{profile.semester}</span></div>
            <div className="flex justify-between sm:block"><span className="text-muted-foreground">Jenis Kelamin:</span> <span>{profile.gender}</span></div>
            <div className="flex justify-between sm:block"><span className="text-muted-foreground">Tempat Lahir:</span> <span>{profile.birth_place}</span></div>
            <div className="flex justify-between sm:block"><span className="text-muted-foreground">Tanggal Lahir:</span> <span>{profile.birth_date}</span></div>
            <div className="flex flex-col gap-1 sm:block"><span className="text-muted-foreground">No. WhatsApp:</span>{' '}<a href={`https://wa.me/${toWhatsAppChatNumber(profile.phone)}`} target="_blank" rel="noopener noreferrer" className="font-medium text-emerald-600 hover:underline">{normalizeIndonesianWhatsApp(profile.phone)}</a></div>
            <div className="flex justify-between sm:block"><span className="text-muted-foreground">Role:</span> <span className="capitalize">{profile.role === 'pimpinan_sistem' ? 'Pimpinan Sistem' : profile.role === 'administrator_sistem' ? 'Administrator Sistem' : 'Peserta Magang'}</span></div>
          </div>
        </CardContent>
      </Card>

      {/* Edit Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <UserPen className="h-5 w-5" /> Edit Profil
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Nama Lengkap</Label>
                <Input
                  value={formData.full_name || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, full_name: capitalizeWords(e.target.value) }))}
                  className="min-h-[44px]"
                />
              </div>
              <div className="space-y-2">
                <Label>No. WhatsApp</Label>
                <Input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={formData.phone || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: normalizeIndonesianWhatsApp(e.target.value) }))}
                  placeholder="+628123456789"
                  className="min-h-[44px]"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Universitas</Label>
                <Input
                  value={formData.university || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, university: capitalizeWords(e.target.value) }))}
                  className="min-h-[44px]"
                />
              </div>
              <div className="space-y-2">
                <Label>Jurusan</Label>
                <Input
                  value={formData.major || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, major: capitalizeWords(e.target.value) }))}
                  className="min-h-[44px]"
                />
              </div>
              <div className="space-y-2">
                <Label>Semester</Label>
                <Input
                  type="number"
                  value={formData.semester || ''}
                  onChange={(e) => {
                    const nextValue = e.target.value;
                    setFormData((prev) => ({
                      ...prev,
                      semester: nextValue === '' ? undefined : Number(nextValue),
                    }));
                  }}
                  className="min-h-[44px]"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Alamat</Label>
              <Input
                value={formData.address || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, address: capitalizeFirstLetter(e.target.value) }))}
                className="min-h-[44px]"
              />
            </div>
            {/* Instagram Username */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Instagram className="h-4 w-4 text-pink-500" />
                Username Instagram (opsional)
              </Label>
              <Input
                value={formData.instagram_username || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, instagram_username: e.target.value.replace(/^@/, '').replace(/\s/g, '') }))}
                placeholder="username (tanpa @)"
                maxLength={30}
                className="min-h-[44px]"
              />
            </div>
            <Button type="submit" disabled={loading || !hasProfileChanges} className="w-full min-h-[48px] sm:w-auto">
              {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Menyimpan...</> : 'Simpan Perubahan'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Security Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Lock className="h-5 w-5" /> Keamanan Akun
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Username Change */}
          <div className="rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 font-medium">
                  <AtSign className="h-4 w-4 text-primary" />
                  Username
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Username saat ini: <strong>@{profile.username}</strong>
                </p>
                <p className="text-xs text-muted-foreground">Username digunakan untuk login</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="min-h-[44px]"
                onClick={() => setShowUsernameSection(!showUsernameSection)}
              >
                Ubah
              </Button>
            </div>

            {showUsernameSection && (
              <div className="mt-4 space-y-3 border-t pt-4">
                <div className="space-y-2">
                  <Label>Username Baru</Label>
                  <div className="relative">
                    <Input
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                      placeholder="username_baru"
                      maxLength={20}
                      className="min-h-[44px] pr-10"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {checkingUsername && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                      {!checkingUsername && usernameAvailable === true && <Check className="h-4 w-4 text-green-500" />}
                      {!checkingUsername && usernameAvailable === false && <XIcon className="h-4 w-4 text-red-500" />}
                    </div>
                  </div>
                  {usernameAvailable === false && (
                    <p className="text-xs text-red-500">Username sudah dipakai</p>
                  )}
                  {usernameAvailable === true && (
                    <p className="text-xs text-green-500">Username tersedia!</p>
                  )}
                  <p className="text-xs text-muted-foreground">Min 3, max 20 karakter. Huruf kecil, angka, underscore.</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-[44px]"
                    onClick={() => { setShowUsernameSection(false); setNewUsername(''); }}
                  >
                    Batal
                  </Button>
                  <Button
                    size="sm"
                    className="min-h-[44px]"
                    onClick={handleUsernameChange}
                    disabled={usernameLoading || !newUsername || newUsername.length < 3 || usernameAvailable !== true}
                  >
                    {usernameLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Mengubah...</> : 'Simpan Username'}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Password Change */}
          <div className="rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 font-medium">
                  <KeyRound className="h-4 w-4 text-primary" />
                  Password
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {profile.password_changed_at
                    ? `Terakhir diubah: ${new Date(profile.password_changed_at).toLocaleDateString('id-ID')}`
                    : 'Belum pernah diubah'}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="min-h-[44px]"
                onClick={() => setShowPasswordSection(!showPasswordSection)}
              >
                Ubah
              </Button>
            </div>

            {showPasswordSection && (
              <div className="mt-4 space-y-3 border-t pt-4">
                <div className="space-y-2">
                  <Label>Password Saat Ini</Label>
                  <div className="relative">
                    <Input
                      type={showCurrentPw ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Masukkan password lama"
                      className="min-h-[44px] pr-10"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowCurrentPw(!showCurrentPw)}
                    >
                      {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Password Baru (min 8 karakter)</Label>
                  <div className="relative">
                    <Input
                      type={showNewPw ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Masukkan password baru"
                      minLength={8}
                      className="min-h-[44px] pr-10"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowNewPw(!showNewPw)}
                    >
                      {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {newPassword && (
                    <div className="space-y-1">
                      <div className="flex gap-1">
                        {[1,2,3,4,5].map(i => (
                          <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= strength ? strengthColor : 'bg-gray-200'}`} />
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">{strengthLabel}</p>
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Konfirmasi Password Baru</Label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi password baru"
                    className="min-h-[44px]"
                  />
                  {confirmPassword && confirmPassword !== newPassword && (
                    <p className="text-xs text-red-500">Password tidak cocok</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-[44px]"
                    onClick={() => {
                      setShowPasswordSection(false);
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                    }}
                  >
                    Batal
                  </Button>
                  <Button
                    size="sm"
                    className="min-h-[44px]"
                    onClick={handlePasswordChange}
                    disabled={passwordLoading || !currentPassword || !newPassword || newPassword !== confirmPassword || newPassword.length < 8}
                  >
                    {passwordLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Mengubah...</> : 'Ubah Password'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
