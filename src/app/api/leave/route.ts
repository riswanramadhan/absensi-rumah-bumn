import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Submit leave request
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const leaveType = formData.get('type') as string;
    const startDate = formData.get('start_date') as string;
    const endDate = formData.get('end_date') as string;
    const reason = formData.get('reason') as string;
    const attachment = formData.get('attachment') as File | null;

    if (!leaveType || !startDate || !endDate || !reason) {
      return NextResponse.json({ error: 'Semua field wajib diisi' }, { status: 400 });
    }

    // Prevent duplicate submission for same date range
    const { data: existing } = await supabase
      .from('leave_requests')
      .select('id')
      .eq('user_id', user.id)
      .eq('start_date', startDate)
      .eq('end_date', endDate)
      .in('status', ['pending', 'delivered'])
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ error: 'Anda sudah memiliki pengajuan izin untuk tanggal tersebut yang masih dalam proses.' }, { status: 400 });
    }

    let attachmentUrl: string | null = null;

    // Upload attachment if provided
    if (attachment && attachment.size > 0) {
      if (attachment.size > 2 * 1024 * 1024) {
        return NextResponse.json({ error: 'File attachment maksimal 2MB' }, { status: 400 });
      }

      const fileName = `${user.id}/${Date.now()}_${attachment.name}`;
      const buffer = Buffer.from(await attachment.arrayBuffer());

      const { error: uploadError } = await supabase.storage
        .from('leave-attachments')
        .upload(fileName, buffer, {
          contentType: attachment.type,
        });

      if (uploadError) {
        return NextResponse.json({ error: 'Gagal upload attachment' }, { status: 500 });
      }

      const { data: { publicUrl } } = supabase.storage
        .from('leave-attachments')
        .getPublicUrl(fileName);

      attachmentUrl = publicUrl;
    }

    // Insert leave request
    const { error } = await supabase.from('leave_requests').insert({
      user_id: user.id,
      type: leaveType,
      start_date: startDate,
      end_date: endDate,
      reason,
      attachment_url: attachmentUrl,
      status: 'pending',
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Leave request error:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan' }, { status: 500 });
  }
}

// Get leave requests
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const all = searchParams.get('all'); // For admin

    let query = supabase
      .from('leave_requests')
      .select('*, profiles!leave_requests_user_id_fkey(full_name, division, position)')
      .order('created_at', { ascending: false });

    if (!all) {
      query = query.eq('user_id', user.id);
    }

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Get leave requests error:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan' }, { status: 500 });
  }
}

// Review leave request (admin deliver / superadmin approve/reject)
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check role
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || !['admin', 'superadmin'].includes(profile.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { id, action, admin_notes } = body;

    if (!id || !action) {
      return NextResponse.json({ error: 'Missing id or action' }, { status: 400 });
    }

    // Fetch current leave request
    const { data: leaveReq } = await supabase
      .from('leave_requests')
      .select('*')
      .eq('id', id)
      .single();

    if (!leaveReq) {
      return NextResponse.json({ error: 'Pengajuan tidak ditemukan' }, { status: 404 });
    }

    // Admin action: deliver to superadmin
    if (action === 'deliver') {
      if (profile.role !== 'admin') {
        return NextResponse.json({ error: 'Hanya admin yang bisa mengirim ke superadmin' }, { status: 403 });
      }
      if (leaveReq.status !== 'pending') {
        return NextResponse.json({ error: 'Hanya pengajuan pending yang bisa dikirim' }, { status: 400 });
      }

      const { error } = await supabase
        .from('leave_requests')
        .update({
          status: 'delivered',
          delivered_by: user.id,
          delivered_at: new Date().toISOString(),
          admin_notes: admin_notes || null,
        })
        .eq('id', id);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true });
    }

    // Superadmin action: approve or reject
    if (action === 'approve' || action === 'reject') {
      if (profile.role !== 'superadmin') {
        return NextResponse.json({ error: 'Hanya superadmin yang bisa menyetujui/menolak' }, { status: 403 });
      }
      if (leaveReq.status !== 'delivered') {
        return NextResponse.json({ error: 'Pengajuan harus sudah dikirim oleh admin terlebih dahulu' }, { status: 400 });
      }

      const newStatus = action === 'approve' ? 'approved' : 'rejected';

      const { error } = await supabase
        .from('leave_requests')
        .update({
          status: newStatus,
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          admin_notes: admin_notes || leaveReq.admin_notes || null,
        })
        .eq('id', id);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      // If approved, create attendance records for leave days
      if (newStatus === 'approved') {
        const start = new Date(leaveReq.start_date);
        const end = new Date(leaveReq.end_date);
        const attendanceRecords = [];

        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          const dateStr = d.toISOString().split('T')[0];
          attendanceRecords.push({
            user_id: leaveReq.user_id,
            date: dateStr,
            status: leaveReq.type,
          });
        }

        // Insert attendance records (ignore conflicts)
        for (const record of attendanceRecords) {
          await supabase.from('attendances').upsert(record, { onConflict: 'user_id,date' });
        }
      }

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Review leave request error:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan' }, { status: 500 });
  }
}
