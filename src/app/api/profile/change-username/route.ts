import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { buildAuthEmail, PRIMARY_AUTH_EMAIL_DOMAIN } from '@/lib/auth-email';

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { newUsername } = body;

    if (!newUsername || typeof newUsername !== 'string') {
      return NextResponse.json(
        { error: 'Username baru wajib diisi' },
        { status: 400 }
      );
    }

    const trimmed = newUsername.trim().toLowerCase();

    // Validation
    if (trimmed.length < 3) {
      return NextResponse.json(
        { error: 'Username minimal 3 karakter' },
        { status: 400 }
      );
    }

    if (trimmed.length > 20) {
      return NextResponse.json(
        { error: 'Username maksimal 20 karakter' },
        { status: 400 }
      );
    }

    if (!/^[a-z0-9_]+$/.test(trimmed)) {
      return NextResponse.json(
        { error: 'Username hanya boleh huruf kecil, angka, dan underscore' },
        { status: 400 }
      );
    }

    // Check current username
    const { data: currentProfile } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', user.id)
      .single();

    if (currentProfile?.username === trimmed) {
      return NextResponse.json(
        { error: 'Username baru sama dengan yang sekarang' },
        { status: 400 }
      );
    }

    // Check uniqueness (case insensitive)
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .ilike('username', trimmed)
      .neq('id', user.id)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'Username sudah dipakai oleh pengguna lain' },
        { status: 409 }
      );
    }

    // Update username in profiles
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ username: trimmed })
      .eq('id', user.id);

    if (profileError) {
      return NextResponse.json(
        { error: 'Gagal mengubah username: ' + profileError.message },
        { status: 500 }
      );
    }

    // Update email in auth using configured domain
    const newEmail = buildAuthEmail(trimmed);
    console.log(`[change-username] Updating user ${user.id} to new email: ${newEmail}`);

    const { error: authError } = await supabase.auth.updateUser({
      email: newEmail,
      data: { username: trimmed },
    });

    if (authError) {
      // Rollback profile change
      await supabase
        .from('profiles')
        .update({ username: currentProfile?.username })
        .eq('id', user.id);

      const hint = authError.message.includes('invalid')
        ? ` Pastikan domain email valid (NEXT_PUBLIC_AUTH_EMAIL_DOMAIN=${PRIMARY_AUTH_EMAIL_DOMAIN}).`
        : '';

      return NextResponse.json(
        { error: 'Gagal mengubah username di authentication: ' + authError.message + hint },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Username berhasil diubah',
      newUsername: trimmed,
    });
  } catch {
    return NextResponse.json(
      { error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}

// Check username availability
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { username } = body;

    if (!username) {
      return NextResponse.json({ available: false });
    }

    const trimmed = username.trim().toLowerCase();

    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .ilike('username', trimmed)
      .neq('id', user.id)
      .single();

    return NextResponse.json({ available: !existing });
  } catch {
    return NextResponse.json({ available: false });
  }
}
