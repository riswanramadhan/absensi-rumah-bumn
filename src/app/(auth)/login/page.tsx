"use client"

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import Image from 'next/image';
import { SuccessPopup } from '@/components/shared/SuccessPopup';
import { generateGenZMessage } from '@/utils/gen-z-messages';
import { getAuthEmailCandidates } from '@/lib/auth-email';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [welcomeName, setWelcomeName] = useState('');
  const router = useRouter();
  const { toast } = useToast();
  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      toast({ title: 'Error', description: 'Username dan password wajib diisi', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const trimmedUsername = username.trim().toLowerCase();
      const emailCandidates = getAuthEmailCandidates(trimmedUsername);
      let lastError: Error | null = null;
      let loginSuccess = false;

      // Always clear stale local session before trying credentials.
      await supabase.auth.signOut({ scope: 'local' });

      // Try login with email candidates derived from entered username
      for (const email of emailCandidates) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (!error && data.user) {
          loginSuccess = true;
          lastError = null;
          break;
        }

        lastError = error;
      }

      // If direct email login failed, try to find the actual auth email
      // This handles the case where username was changed in profiles but
      // the auth email didn't update (e.g., missing service role key)
      if (!loginSuccess) {
        try {
          const res = await fetch('/api/auth/resolve-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: trimmedUsername }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data.email && !emailCandidates.includes(data.email)) {
              const { data: loginData, error } = await supabase.auth.signInWithPassword({
                email: data.email,
                password,
              });
              if (!error && loginData.user) {
                loginSuccess = true;
                lastError = null;
              }
            }
          }
        } catch {
          // Silently fail - fallback lookup is best-effort
        }
      }

      if (!loginSuccess || lastError) {
        await supabase.auth.signOut({ scope: 'local' });
        toast({
          title: 'Login Gagal',
          description: 'Username atau password salah. Silakan coba lagi.',
          variant: 'destructive',
        });
        return;
      }

      setWelcomeName(trimmedUsername);
      setShowSuccess(true);
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 2000);
    } catch {
      await supabase.auth.signOut({ scope: 'local' });
      toast({
        title: 'Error',
        description: 'Terjadi kesalahan. Silakan coba lagi.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden p-4"
      style={{
        backgroundImage: "url('/background_login.png')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <div className="absolute inset-0 bg-black/25 backdrop-blur-[1px]" aria-hidden="true" />
      <SuccessPopup
        open={showSuccess}
        onClose={() => setShowSuccess(false)}
        title={`Welcome back, ${welcomeName}!`}
        message={generateGenZMessage('welcome')}
        icon="party"
        theme="blue"
        autoClose={true}
        autoCloseDelay={2000}
        showConfetti={true}
      />
      <Card className="relative z-10 w-full max-w-md bg-background/95 shadow-xl sm:max-w-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-md border">
            <Image src="/logo-rumah-bumn.png" alt="Rumah BUMN" width={40} height={40} className="h-10 w-10 object-contain" />
          </div>
          <CardTitle className="text-2xl font-bold text-primary">
            Rumah BUMN Makassar
          </CardTitle>
          <CardDescription>
            Sistem Absensi Digital - Silakan login untuk melanjutkan
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                placeholder="Masukkan username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                className="min-h-[48px] text-base"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="min-h-[48px] text-base"
                  required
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
          </CardContent>

          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full min-h-[48px] text-base" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Memproses...
                </>
              ) : (
                'Masuk'
              )}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Belum punya akun?{' '}
              <Link href="/register" className="font-medium text-primary hover:underline">
                Daftar di sini
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
