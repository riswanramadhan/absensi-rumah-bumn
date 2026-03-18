import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const USERNAME_MIN_LENGTH = 3;
const USERNAME_MAX_LENGTH = 20;
const USERNAME_PATTERN = /^[a-z0-9_]+$/;

function validateUsername(username: string): string | null {
  if (!username) return 'Username wajib diisi';
  if (username.length < USERNAME_MIN_LENGTH) return `Username minimal ${USERNAME_MIN_LENGTH} karakter`;
  if (username.length > USERNAME_MAX_LENGTH) return `Username maksimal ${USERNAME_MAX_LENGTH} karakter`;
  if (!USERNAME_PATTERN.test(username)) return 'Username hanya boleh huruf kecil, angka, dan underscore';
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const usernameInput = typeof body?.username === 'string' ? body.username : '';
    const normalizedUsername = usernameInput.trim().toLowerCase();

    const formatError = validateUsername(normalizedUsername);
    if (formatError) {
      return NextResponse.json({
        available: false,
        code: 'invalid',
        reason: formatError,
      });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const clientKey = serviceRoleKey || anonKey;

    if (!supabaseUrl || !clientKey) {
      return NextResponse.json(
        { error: 'Konfigurasi server belum lengkap untuk pengecekan username.' },
        { status: 500 },
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, clientKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: existingProfile, error } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('username', normalizedUsername)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const available = !existingProfile;

    return NextResponse.json({
      available,
      code: available ? 'available' : 'taken',
      normalizedUsername,
      reason: available ? null : 'Username sudah dipakai oleh pengguna lain',
    });
  } catch {
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat mengecek username.' },
      { status: 500 },
    );
  }
}
