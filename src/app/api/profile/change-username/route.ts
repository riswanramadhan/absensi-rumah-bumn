import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { buildAuthEmail } from '@/lib/auth-email';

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

    // Update auth email using Service Role Key (bypasses email confirmation)
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      // ROLLBACK - can't update auth email without service role key
      console.error('[change-username] SUPABASE_SERVICE_ROLE_KEY is not set! Rolling back profile change.');
      await supabase
        .from('profiles')
        .update({ username: currentProfile?.username })
        .eq('id', user.id);

      return NextResponse.json(
        { error: 'Konfigurasi server tidak lengkap (Service Role Key). Hubungi administrator.' },
        { status: 500 }
      );
    }

    const supabaseAdmin = createAdminClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const newEmail = buildAuthEmail(trimmed);
    console.log(`[change-username] Updating user ${user.id} auth email to: ${newEmail}`);
    console.log(`[change-username] Using SUPABASE_URL: ${supabaseUrl}`);
    console.log(`[change-username] Service Role Key length: ${serviceRoleKey.length}`);

    // First verify the admin client works by getting the user
    const { data: existingAuthUser, error: getUserError } = await supabaseAdmin.auth.admin.getUserById(user.id);
    if (getUserError || !existingAuthUser) {
      console.error('[change-username] Failed to get auth user with admin client:', getUserError);
      await supabase
        .from('profiles')
        .update({ username: currentProfile?.username })
        .eq('id', user.id);

      return NextResponse.json(
        { error: 'Service Role Key tidak valid atau tidak punya akses admin. Periksa SUPABASE_SERVICE_ROLE_KEY.' },
        { status: 500 }
      );
    }

    console.log(`[change-username] Current auth email: ${existingAuthUser.user?.email}`);

    const { data: updatedUser, error: authError } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
      email: newEmail,
      user_metadata: { username: trimmed },
      email_confirm: true,
    });

    if (authError) {
      // Rollback profile change
      await supabase
        .from('profiles')
        .update({ username: currentProfile?.username })
        .eq('id', user.id);

      console.error('[change-username] Auth update error:', authError);
      return NextResponse.json(
        { error: 'Gagal mengubah email auth: ' + authError.message },
        { status: 500 }
      );
    }

    // Verify the update actually worked
    const { data: verifyUser } = await supabaseAdmin.auth.admin.getUserById(user.id);
    const actualEmail = verifyUser?.user?.email;
    console.log(`[change-username] After update - expected: ${newEmail}, actual: ${actualEmail}`);

    if (actualEmail !== newEmail) {
      console.error(`[change-username] Email mismatch! Expected ${newEmail} but got ${actualEmail}`);
      // Rollback profile
      await supabase
        .from('profiles')
        .update({ username: currentProfile?.username })
        .eq('id', user.id);

      return NextResponse.json(
        { error: `Email auth tidak berubah. Expected: ${newEmail}, Actual: ${actualEmail}. Kemungkinan Supabase butuh konfirmasi email dimatikan.` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Username berhasil diubah',
      newUsername: trimmed,
      newAuthEmail: newEmail,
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
