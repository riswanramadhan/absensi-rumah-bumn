import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { isWeekendDate } from '@/utils/attendance-rules';

// Auto-mark absent users who didn't check in today
// This endpoint should be called by a cron job daily (e.g., at 23:59 WITA)
// Secured by CRON_SECRET environment variable
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Use service role for admin-level access
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ error: 'Missing Supabase config' }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Get today's date in WITA (UTC+8)
    const now = new Date();
    const wita = new Date(now.getTime() + (8 * 60 * 60 * 1000));
    const today = wita.toISOString().split('T')[0];

    // Skip weekends
    if (isWeekendDate(today)) {
      return NextResponse.json({
        success: true,
        message: 'Skipped - weekend',
        date: today,
      });
    }

    // Skip active holidays
    const { data: holiday } = await supabase
      .from('holidays')
      .select('date,note,active')
      .eq('date', today)
      .eq('active', true)
      .maybeSingle();

    if (holiday) {
      return NextResponse.json({
        success: true,
        message: holiday.note ? `Skipped - holiday: ${holiday.note}` : 'Skipped - holiday',
        date: today,
      });
    }

    // 1. Get all active users (peserta_magang & administrator_sistem only)
    //    Exclude pimpinan_sistem as they don't need attendance
    const { data: activeUsers, error: usersError } = await supabase
      .from('profiles')
      .select('id, full_name, role')
      .in('role', ['peserta_magang', 'administrator_sistem']);

    if (usersError) {
      return NextResponse.json({ error: usersError.message }, { status: 500 });
    }

    if (!activeUsers || activeUsers.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No active users found',
        date: today,
      });
    }

    // 2. Get all users who already have attendance records for today
    const { data: existingAttendances } = await supabase
      .from('attendances')
      .select('user_id')
      .eq('date', today);

    const attendedUserIds = new Set(
      (existingAttendances || []).map((a: { user_id: string }) => a.user_id)
    );

    // 3. Get users with approved leave for today
    const { data: approvedLeaves } = await supabase
      .from('leave_requests')
      .select('user_id')
      .eq('status', 'approved')
      .eq('affects_attendance', true)
      .lte('start_date', today)
      .gte('end_date', today);

    const leaveUserIds = new Set(
      (approvedLeaves || []).map((l: { user_id: string }) => l.user_id)
    );

    // 4. Filter users who need to be marked absent
    const absentUsers = activeUsers.filter(
      (user: { id: string }) =>
        !attendedUserIds.has(user.id) && !leaveUserIds.has(user.id)
    );

    if (absentUsers.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'All users accounted for',
        date: today,
        stats: {
          total_users: activeUsers.length,
          attended: attendedUserIds.size,
          on_leave: leaveUserIds.size,
          marked_absent: 0,
        },
      });
    }

    // 5. Insert tanpa_keterangan records for absent users
    const absentRecords = absentUsers.map((user: { id: string }) => ({
      user_id: user.id,
      date: today,
      status: 'tanpa_keterangan',
      auto_marked: true,
      marked_at: new Date().toISOString(),
    }));

    const { error: insertError } = await supabase
      .from('attendances')
      .upsert(absentRecords, { onConflict: 'user_id,date' });

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      date: today,
      stats: {
        total_users: activeUsers.length,
        attended: attendedUserIds.size,
        on_leave: leaveUserIds.size,
        marked_absent: absentUsers.length,
        absent_names: absentUsers.map((u: { full_name: string }) => u.full_name),
      },
    });
  } catch (error) {
    console.error('Auto absent marking error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
