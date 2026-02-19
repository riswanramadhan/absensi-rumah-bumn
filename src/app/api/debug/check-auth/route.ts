import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';

/**
 * Debug endpoint to check auth email status for a user.
 * GET /api/debug/check-auth?userId=xxx
 * Only accessible by pimpinan_sistem
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if requester is admin/pimpinan
    const { data: requesterProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!requesterProfile || !['pimpinan_sistem', 'administrator_sistem'].includes(requesterProfile.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const url = new URL(request.url);
    const targetUserId = url.searchParams.get('userId') || user.id;

    // Get profile data
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, username, full_name, role')
      .eq('id', targetUserId)
      .single();

    // Get auth data using service role
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({
        error: 'SUPABASE_SERVICE_ROLE_KEY not configured',
        profile,
        env_check: {
          NEXT_PUBLIC_SUPABASE_URL: !!supabaseUrl,
          SUPABASE_SERVICE_ROLE_KEY: !!serviceRoleKey,
          SUPABASE_SERVICE_ROLE_KEY_LENGTH: serviceRoleKey?.length || 0,
        }
      }, { status: 500 });
    }

    const supabaseAdmin = createAdminClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.getUserById(targetUserId);

    if (authError) {
      return NextResponse.json({
        error: 'Failed to get auth user',
        authError: authError.message,
        profile,
        hint: 'Service Role Key mungkin salah atau tidak punya akses admin',
      }, { status: 500 });
    }

    return NextResponse.json({
      profile: {
        id: profile?.id,
        username: profile?.username,
        full_name: profile?.full_name,
        role: profile?.role,
      },
      auth: {
        id: authUser?.user?.id,
        email: authUser?.user?.email,
        email_confirmed_at: authUser?.user?.email_confirmed_at,
        user_metadata: authUser?.user?.user_metadata,
        created_at: authUser?.user?.created_at,
        updated_at: authUser?.user?.updated_at,
      },
      expected_email: profile?.username ? `${profile.username}@${process.env.NEXT_PUBLIC_AUTH_EMAIL_DOMAIN || 'absensi.dev'}` : null,
      email_matches: authUser?.user?.email === (profile?.username ? `${profile.username}@${process.env.NEXT_PUBLIC_AUTH_EMAIL_DOMAIN || 'absensi.dev'}` : null),
    });
  } catch (error) {
    return NextResponse.json({
      error: 'Unexpected error',
      details: error instanceof Error ? error.message : String(error),
    }, { status: 500 });
  }
}
