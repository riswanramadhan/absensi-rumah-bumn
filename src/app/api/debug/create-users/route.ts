import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { buildAuthEmail } from '@/lib/auth-email';

// This endpoint creates test users using Supabase Admin API
// ONLY USE IN DEVELOPMENT - DELETE THIS FILE IN PRODUCTION!

export async function POST() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: 'Missing SUPABASE_SERVICE_ROLE_KEY in .env.local' },
        { status: 500 }
      );
    }

    // Create admin client with service role key
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const results: { user: string; status: string; error?: string }[] = [];

    // Define test users
    const testUsers = [
      {
        email: buildAuthEmail('peserta1'),
        password: 'password123',
        username: 'peserta1',
        full_name: 'Peserta Magang Test',
        role: 'peserta_magang',
      },
      {
        email: buildAuthEmail('admin1'),
        password: 'password123',
        username: 'admin1',
        full_name: 'Admin Sistem Test',
        role: 'administrator_sistem',
      },
      {
        email: buildAuthEmail('pimpinan1'),
        password: 'password123',
        username: 'pimpinan1',
        full_name: 'Pimpinan Sistem Test',
        role: 'pimpinan_sistem',
      },
    ];

    for (const user of testUsers) {
      // First, try to delete existing user with same email
      const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
      const existingUser = existingUsers?.users?.find((u) => u.email === user.email);
      
      if (existingUser) {
        // Delete existing profile first
        await supabaseAdmin.from('profiles').delete().eq('id', existingUser.id);
        // Then delete auth user
        await supabaseAdmin.auth.admin.deleteUser(existingUser.id);
      }

      // Create new user via Admin API
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true, // Auto-confirm email
      });

      if (authError) {
        results.push({ user: user.username, status: 'failed', error: authError.message });
        continue;
      }

      if (!authData.user) {
        results.push({ user: user.username, status: 'failed', error: 'No user returned' });
        continue;
      }

      // Create profile
      const { error: profileError } = await supabaseAdmin.from('profiles').insert({
        id: authData.user.id,
        username: user.username,
        full_name: user.full_name,
        role: user.role,
        division: 'General',
        position: 'Staff',
      });

      if (profileError) {
        results.push({ user: user.username, status: 'partial', error: 'Profile failed: ' + profileError.message });
        continue;
      }

      results.push({ user: user.username, status: 'success' });
    }

    return NextResponse.json({
      message: 'User creation completed',
      results,
      loginInfo: {
        peserta: { username: 'peserta1', password: 'password123' },
        admin: { username: 'admin1', password: 'password123' },
        pimpinan: { username: 'pimpinan1', password: 'password123' },
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
