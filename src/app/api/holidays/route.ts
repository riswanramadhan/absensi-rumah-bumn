import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

async function requireManagerRole() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (!profile || !['administrator_sistem', 'pimpinan_sistem'].includes(profile.role)) {
    return { supabase, error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  return { supabase, userId: user.id, error: null };
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const date = request.nextUrl.searchParams.get('date');
  const start = request.nextUrl.searchParams.get('start');
  const end = request.nextUrl.searchParams.get('end');

  if (date) {
    const { data, error } = await supabase
      .from('holidays')
      .select('id,date,note,active,created_by,created_at')
      .eq('date', date)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ holiday: data ?? null });
  }

  if (start && end) {
    const { data, error } = await supabase
      .from('holidays')
      .select('id,date,note,active,created_by,created_at')
      .gte('date', start)
      .lte('date', end)
      .order('date', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ holidays: data ?? [] });
  }

  return NextResponse.json({ error: 'Tanggal wajib diisi' }, { status: 400 });
}

export async function POST(request: NextRequest) {
  const access = await requireManagerRole();
  if (access.error) return access.error;

  const { date, note, active } = await request.json();
  if (!date) {
    return NextResponse.json({ error: 'Tanggal wajib diisi' }, { status: 400 });
  }

  const { data, error } = await access.supabase
    .from('holidays')
    .upsert({
      date,
      note: typeof note === 'string' ? note.trim() || null : null,
      active: active !== false,
      created_by: access.userId!,
    }, { onConflict: 'date' })
    .select('id,date,note,active,created_by,created_at')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ holiday: data });
}

export async function DELETE(request: NextRequest) {
  const access = await requireManagerRole();
  if (access.error) return access.error;

  const { date } = await request.json();
  if (!date) {
    return NextResponse.json({ error: 'Tanggal wajib diisi' }, { status: 400 });
  }

  const { error } = await access.supabase
    .from('holidays')
    .delete()
    .eq('date', date);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
