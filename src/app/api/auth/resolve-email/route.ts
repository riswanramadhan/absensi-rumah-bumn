import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// This endpoint resolves the actual auth email for a given username.
// It handles the case where a username was changed in profiles
// but the auth email wasn't updated (e.g., due to Supabase settings).
// It uses service role to look up the auth.users table.

export async function POST(request: NextRequest) {
  try {
    const { username } = await request.json();

    if (!username || typeof username !== 'string') {
      return NextResponse.json({ error: 'Username is required' }, { status: 400 });
    }

    const trimmedUsername = username.trim().toLowerCase();

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    // Step 1: Find the user_id from profiles table by username
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('username', trimmedUsername)
      .single();

    if (profileError || !profile) {
      // Don't reveal whether user exists or not
      return NextResponse.json({ email: null });
    }

    // Step 2: Get the actual auth email for this user
    const { data: authUser, error: authError } = await supabaseAdmin
      .auth.admin.getUserById(profile.id);

    if (authError || !authUser?.user?.email) {
      return NextResponse.json({ email: null });
    }

    // Return the actual auth email
    return NextResponse.json({ email: authUser.user.email });
  } catch (error) {
    console.error('resolve-email error:', error);
    return NextResponse.json({ email: null });
  }
}
