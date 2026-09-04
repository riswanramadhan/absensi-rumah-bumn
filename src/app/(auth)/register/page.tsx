"use client"

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { buildAuthEmail } from '@/lib/auth-email';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Instagram, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { capitalizeWords, capitalizeFirstLetter } from '@/utils/text-transform';
import { isValidIndonesianWhatsApp, normalizeIndonesianWhatsApp } from '@/utils/phone';

const DIVISIONS = [
  'Program Development',
  'Event & Community Management',
  'Legal & Partnerships',
  'SME Relations',
  'Front Office',
  'Database Administrator',
  'Creative Design',
  'Content Producer',
  'Social Media Strategist',
  'Digital Marketing',
];

const POSITIONS = ['Leader', 'Anggota'];

type UsernameCheckStatus = 'idle' | 'checking' | 'available' | 'unavailable' | 'invalid' | 'error';

function validateUsernameFormat(username: string): string | null {
  if (!username) return 'Username wajib diisi';
  if (username.length < 3) return 'Username minimal 3 karakter';
  if (username.length > 20) return 'Username maksimal 20 karakter';
  if (!/^[a-z0-9_]+$/.test(username)) return 'Username hanya boleh huruf kecil, angka, dan underscore';
  return null;
}

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    full_name: '',
    username: '',
    password: '',
    confirmPassword: '',
    university: '',
    semester: '',
    major: '',
    birth_place: '',
    birth_date: '',
    gender: '',
    phone: '+62',
    address: '',
    division: '',
    position: '',
    instagram_username: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<UsernameCheckStatus>('idle');
  const [usernameMessage, setUsernameMessage] = useState('Masukkan username untuk pengecekan otomatis');
  const usernameRequestIdRef = useRef(0);
  const router = useRouter();
  const { toast } = useToast();
  const supabase = createClient();

  const normalizedUsername = formData.username.trim().toLowerCase();
  const isUsernameAvailable = usernameStatus === 'available';
  const lockFieldsAfterUsername = loading || !isUsernameAvailable;

  const updateForm = (field: string, value: string) => {
    // Auto-capitalize name-like fields
    let processedValue = value;
    if (['full_name', 'university', 'major', 'birth_place'].includes(field)) {
      processedValue = capitalizeWords(value);
    } else if (field === 'address') {
      processedValue = capitalizeFirstLetter(value);
    } else if (field === 'phone') {
      processedValue = normalizeIndonesianWhatsApp(value);
    }
    setFormData(prev => ({ ...prev, [field]: processedValue }));
  };

  useEffect(() => {
    if (!normalizedUsername) {
      setUsernameStatus('idle');
      setUsernameMessage('Masukkan username untuk pengecekan otomatis');
      return;
    }

    const formatError = validateUsernameFormat(normalizedUsername);
    if (formatError) {
      setUsernameStatus('invalid');
      setUsernameMessage(formatError);
      return;
    }

    const requestId = ++usernameRequestIdRef.current;
    setUsernameStatus('checking');
    setUsernameMessage('Memeriksa ketersediaan username...');

    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch('/api/auth/check-username', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: normalizedUsername }),
        });

        const result = await response.json();

        if (requestId !== usernameRequestIdRef.current) {
          return;
        }

        if (!response.ok) {
          setUsernameStatus('error');
          setUsernameMessage(result.error || 'Gagal mengecek username. Coba lagi.');
          return;
        }

        if (result.available) {
          setUsernameStatus('available');
          setUsernameMessage('Username tersedia, lanjut isi data lainnya.');
        } else {
          setUsernameStatus(result.code === 'invalid' ? 'invalid' : 'unavailable');
          setUsernameMessage(result.reason || 'Username sudah terdaftar. Gunakan username lain.');
        }
      } catch {
        if (requestId !== usernameRequestIdRef.current) {
          return;
        }

        setUsernameStatus('error');
        setUsernameMessage('Gagal mengecek username. Periksa koneksi internet Anda.');
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
    };
  }, [normalizedUsername]);

  const validateForm = (): string | null => {
    if (!formData.full_name.trim()) return 'Nama Lengkap wajib diisi';
    const usernameFormatError = validateUsernameFormat(normalizedUsername);
    if (usernameFormatError) return usernameFormatError;
    if (usernameStatus === 'checking') return 'Pengecekan username masih berjalan, tunggu sebentar';
    if (!isUsernameAvailable) return usernameMessage || 'Username belum tersedia';
    if (formData.password.length < 8) return 'Password minimal 8 karakter';
    if (formData.password !== formData.confirmPassword) return 'Password tidak cocok';
    if (!formData.university.trim()) return 'Asal Universitas wajib diisi';
    if (!formData.semester) return 'Semester wajib diisi';
    if (!formData.major.trim()) return 'Jurusan wajib diisi';
    if (!formData.birth_place.trim()) return 'Tempat Lahir wajib diisi';
    if (!formData.birth_date) return 'Tanggal Lahir wajib diisi';
    if (!formData.gender) return 'Jenis Kelamin wajib dipilih';
    if (!isValidIndonesianWhatsApp(formData.phone)) return 'No WhatsApp harus memakai nomor Indonesia yang valid, contoh +628123456789';
    if (!formData.address.trim()) return 'Alamat wajib diisi';
    if (!formData.division) return 'Divisi wajib dipilih';
    if (!formData.position) return 'Jabatan wajib dipilih';
    return null;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (usernameStatus === 'checking') {
      toast({ title: 'Tunggu sebentar', description: 'Pengecekan username masih berjalan', variant: 'destructive' });
      return;
    }

    const validationError = validateForm();
    if (validationError) {
      toast({ title: 'Validasi Gagal', description: validationError, variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const email = buildAuthEmail(normalizedUsername);

      // 1. Sign up with Supabase Auth - with auto-confirm
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password: formData.password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
          data: {
            username: normalizedUsername,
          },
        },
      });

      if (authError) {
        if (authError.message.includes('already registered')) {
          toast({ title: 'Error', description: 'Username sudah terdaftar. Gunakan username lain.', variant: 'destructive' });
        } else {
          toast({ title: 'Error', description: authError.message, variant: 'destructive' });
        }
        return;
      }

      if (!authData.user) {
        toast({ title: 'Error', description: 'Gagal membuat akun', variant: 'destructive' });
        return;
      }

      // 2. Create profile FIRST (before any auth state change triggers profile fetch)
      const { error: profileError } = await supabase.from('profiles').insert({
        id: authData.user.id,
        full_name: formData.full_name.trim(),
        username: normalizedUsername,
        university: formData.university.trim(),
        semester: parseInt(formData.semester),
        major: formData.major.trim(),
        birth_place: formData.birth_place.trim(),
        birth_date: formData.birth_date,
        gender: formData.gender,
        phone: normalizeIndonesianWhatsApp(formData.phone),
        address: formData.address.trim(),
        division: formData.division,
        position: formData.position.trim(),
        role: 'peserta_magang',
        instagram_username: formData.instagram_username.trim() || null,
      });

      if (profileError) {
        toast({ title: 'Error', description: 'Gagal menyimpan profil: ' + profileError.message, variant: 'destructive' });
        return;
      }

      // 3. Explicitly sign in to establish a fresh session with profile data ready
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: formData.password,
      });

      if (signInError) {
        // signUp already created session, just proceed
        console.warn('Post-registration sign-in failed, using signup session:', signInError.message);
      }

      toast({ title: 'Berhasil!', description: 'Akun berhasil dibuat. Mengalihkan ke dashboard...' });
      
      // Small delay to ensure auth state change is picked up
      await new Promise(resolve => setTimeout(resolve, 300));
      router.push('/dashboard');
      router.refresh();
    } catch {
      toast({ title: 'Error', description: 'Terjadi kesalahan. Silakan coba lagi.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-white to-sky-50 p-4 py-8">
      <Card className="w-full max-w-2xl shadow-xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-md border">
            <Image src="/logo-rumah-bumn.png" alt="Rumah BUMN" width={40} height={40} className="h-10 w-10 object-contain" />
          </div>
          <CardTitle className="text-2xl font-bold text-primary">
            Daftar Akun Baru
          </CardTitle>
          <CardDescription>
            Sistem Absensi Rumah BUMN Makassar
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleRegister}>
          <CardContent className="space-y-4">
            {/* Nama & Username */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="full_name">Nama Lengkap *</Label>
                <Input
                  id="full_name"
                  placeholder="Masukkan nama lengkap"
                  value={formData.full_name}
                  onChange={(e) => updateForm('full_name', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="username">Username *</Label>
                <Input
                  id="username"
                  placeholder="Masukkan username"
                  value={formData.username}
                  onChange={(e) => updateForm('username', e.target.value.toLowerCase().replace(/\s/g, ''))}
                  required
                />
                <div className="flex items-center gap-1 text-xs">
                  {usernameStatus === 'checking' && (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" />
                      <span className="text-amber-700">{usernameMessage}</span>
                    </>
                  )}
                  {usernameStatus === 'available' && (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                      <span className="text-green-700">{usernameMessage}</span>
                    </>
                  )}
                  {(usernameStatus === 'unavailable' || usernameStatus === 'invalid' || usernameStatus === 'error') && (
                    <>
                      <AlertCircle className="h-3.5 w-3.5 text-red-600" />
                      <span className="text-red-700">{usernameMessage}</span>
                    </>
                  )}
                  {usernameStatus === 'idle' && (
                    <span className="text-muted-foreground">{usernameMessage}</span>
                  )}
                </div>
              </div>
            </div>

            <fieldset disabled={lockFieldsAfterUsername} className="space-y-4">
              {!isUsernameAvailable && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700">
                  Field di bawah ini akan aktif otomatis setelah username tersedia.
                </div>
              )}

              {/* Password */}
              <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="password">Password * (min 8 karakter)</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Masukkan password"
                    value={formData.password}
                    onChange={(e) => updateForm('password', e.target.value)}
                    required
                    minLength={8}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Konfirmasi Password *</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Ulangi password"
                  value={formData.confirmPassword}
                  onChange={(e) => updateForm('confirmPassword', e.target.value)}
                  required
                />
              </div>
              </div>

              {/* Universitas & Jurusan */}
              <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="university">Asal Universitas *</Label>
                <Input
                  id="university"
                  placeholder="Nama universitas"
                  value={formData.university}
                  onChange={(e) => updateForm('university', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="major">Jurusan *</Label>
                <Input
                  id="major"
                  placeholder="Jurusan kuliah"
                  value={formData.major}
                  onChange={(e) => updateForm('major', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="semester">Semester *</Label>
                <Input
                  id="semester"
                  type="number"
                  min={1}
                  max={14}
                  placeholder="Semester"
                  value={formData.semester}
                  onChange={(e) => updateForm('semester', e.target.value)}
                  required
                />
              </div>
              </div>

              {/* TTL & Gender */}
              <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="birth_place">Tempat Lahir *</Label>
                <Input
                  id="birth_place"
                  placeholder="Tempat lahir"
                  value={formData.birth_place}
                  onChange={(e) => updateForm('birth_place', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="birth_date">Tanggal Lahir *</Label>
                <Input
                  id="birth_date"
                  type="date"
                  value={formData.birth_date}
                  onChange={(e) => updateForm('birth_date', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Jenis Kelamin *</Label>
                <Select value={formData.gender} onValueChange={(v) => updateForm('gender', v)} disabled={lockFieldsAfterUsername}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Laki-laki">Laki-laki</SelectItem>
                    <SelectItem value="Perempuan">Perempuan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              </div>

              {/* Phone & Instagram */}
              <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">No WhatsApp *</Label>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+628123456789"
                  value={formData.phone}
                  onChange={(e) => updateForm('phone', e.target.value)}
                  required
                  className="min-h-[44px]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="instagram" className="flex items-center gap-1.5">
                  <Instagram className="h-4 w-4 text-pink-500" />
                  Username Instagram
                </Label>
                <Input
                  id="instagram"
                  placeholder="username (tanpa @)"
                  value={formData.instagram_username}
                  onChange={(e) => updateForm('instagram_username', e.target.value.replace(/^@/, '').replace(/\s/g, ''))}
                  maxLength={30}
                  className="min-h-[44px]"
                />
              </div>
              </div>

              {/* Address */}
              <div className="space-y-2">
              <Label htmlFor="address">Alamat Lengkap *</Label>
              <Textarea
                id="address"
                placeholder="Masukkan alamat lengkap"
                value={formData.address}
                onChange={(e) => updateForm('address', e.target.value)}
                required
                rows={3}
              />
              </div>

              {/* Division & Position */}
              <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Divisi *</Label>
                <Select value={formData.division} onValueChange={(v) => updateForm('division', v)} disabled={lockFieldsAfterUsername}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih divisi" />
                  </SelectTrigger>
                  <SelectContent>
                    {DIVISIONS.map(d => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Jabatan *</Label>
                <Select value={formData.position} onValueChange={(v) => updateForm('position', v)} disabled={lockFieldsAfterUsername}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih jabatan" />
                  </SelectTrigger>
                  <SelectContent>
                    {POSITIONS.map(p => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              </div>
            </fieldset>
          </CardContent>

          <CardFooter className="flex flex-col gap-4">
            <Button
              type="submit"
              className="w-full min-h-[48px] text-base"
              disabled={loading || usernameStatus === 'checking' || !isUsernameAvailable}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Mendaftarkan...
                </>
              ) : (
                'Daftar'
              )}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Sudah punya akun?{' '}
              <Link href="/login" className="font-medium text-primary hover:underline">
                Login di sini
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
