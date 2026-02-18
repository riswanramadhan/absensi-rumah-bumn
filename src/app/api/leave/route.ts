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
      .in('status', ['pending_verifikasi', 'hold', 'verified'])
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

    // Get user profile for notification message
    const { data: userProfile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single();

    // Insert leave request
    const { data: newLeave, error } = await supabase.from('leave_requests').insert({
      user_id: user.id,
      type: leaveType,
      start_date: startDate,
      end_date: endDate,
      reason,
      attachment_url: attachmentUrl,
      status: 'pending_verifikasi',
    }).select('id').single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Create notifications for admin & pimpinan
    const { data: admins } = await supabase
      .from('profiles')
      .select('id')
      .in('role', ['administrator_sistem', 'pimpinan_sistem']);

    if (admins && admins.length > 0) {
      const notifications = admins.map((admin) => ({
        user_id: admin.id,
        type: 'leave_submitted' as const,
        title: `Pengajuan ${leaveType === 'sakit' ? 'Sakit' : 'Izin'} Baru`,
        message: `${userProfile?.full_name || 'User'} mengajukan ${leaveType} untuk tanggal ${startDate} s/d ${endDate}`,
        reference_id: newLeave?.id || null,
      }));
      await supabase.from('notifications').insert(notifications);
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
      .select(`
        *,
        profiles!leave_requests_user_id_fkey(id, full_name, division, position),
        hold_by_profile:profiles!leave_requests_hold_by_fkey(id, full_name),
        verified_by_profile:profiles!leave_requests_verified_by_fkey(id, full_name),
        approved_by_profile:profiles!leave_requests_approved_by_fkey(id, full_name),
        rejected_by_profile:profiles!leave_requests_rejected_by_fkey(id, full_name)
      `)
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

// Review leave request - multi-step approval
// administrator_sistem: verify or hold (pending_verifikasi → verified/hold)
// pimpinan_sistem: approve or reject (verified → approved/rejected)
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
      .select('role, full_name')
      .eq('id', user.id)
      .single();

    if (!profile || !['administrator_sistem', 'pimpinan_sistem'].includes(profile.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { id, action, admin_notes, hold_note, rejection_reason } = body;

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

    // STEP 2: Administrator Sistem actions (verify or hold)
    if (profile.role === 'administrator_sistem') {
      if (action === 'verify') {
        if (leaveReq.status !== 'pending_verifikasi') {
          return NextResponse.json({ error: 'Hanya pengajuan pending_verifikasi yang bisa diverifikasi' }, { status: 400 });
        }

        const { error } = await supabase
          .from('leave_requests')
          .update({
            status: 'verified',
            verified_by: user.id,
            verified_at: new Date().toISOString(),
            admin_notes: admin_notes || null,
          })
          .eq('id', id);

        if (error) return NextResponse.json({ error: error.message }, { status: 500 });

        // Notify pimpinan that a request has been verified and needs approval
        const { data: pimpinans } = await supabase
          .from('profiles')
          .select('id')
          .eq('role', 'pimpinan_sistem');
        if (pimpinans && pimpinans.length > 0) {
          await supabase.from('notifications').insert(
            pimpinans.map((p) => ({
              user_id: p.id,
              type: 'leave_verified' as const,
              title: 'Pengajuan Siap Disetujui',
              message: `Pengajuan ${leaveReq.type} telah diverifikasi dan menunggu approval Anda`,
              reference_id: id,
            }))
          );
        }

        return NextResponse.json({ success: true });
      }

      if (action === 'hold') {
        if (leaveReq.status !== 'pending_verifikasi') {
          return NextResponse.json({ error: 'Hanya pengajuan pending_verifikasi yang bisa di-hold' }, { status: 400 });
        }

        if (!hold_note) {
          return NextResponse.json({ error: 'Catatan alasan hold wajib diisi' }, { status: 400 });
        }

        const { error } = await supabase
          .from('leave_requests')
          .update({
            status: 'hold',
            hold_note: hold_note,
            hold_by: user.id,
            hold_at: new Date().toISOString(),
            admin_notes: admin_notes || null,
          })
          .eq('id', id);

        if (error) return NextResponse.json({ error: error.message }, { status: 500 });

        // Notify user that their request is on hold
        await supabase.from('notifications').insert({
          user_id: leaveReq.user_id,
          type: 'leave_hold' as const,
          title: 'Pengajuan Di-hold',
          message: `Pengajuan ${leaveReq.type} kamu di-hold. Cek catatan dan edit jika perlu.`,
          reference_id: id,
        });

        return NextResponse.json({ success: true });
      }

      return NextResponse.json({ error: 'Administrator hanya bisa verify atau hold' }, { status: 400 });
    }

    // STEP 3: Pimpinan Sistem actions (approve or reject)
    if (profile.role === 'pimpinan_sistem') {
      if (action === 'approve') {
        if (leaveReq.status !== 'verified') {
          return NextResponse.json({ error: 'Hanya pengajuan yang sudah diverifikasi yang bisa di-approve' }, { status: 400 });
        }

        const { error } = await supabase
          .from('leave_requests')
          .update({
            status: 'approved',
            approved_by: user.id,
            approved_at: new Date().toISOString(),
            reviewed_by: user.id,
            reviewed_at: new Date().toISOString(),
            admin_notes: admin_notes || null,
          })
          .eq('id', id);

        if (error) return NextResponse.json({ error: error.message }, { status: 500 });

        // Create attendance records for approved leave days
        const start = new Date(leaveReq.start_date);
        const end = new Date(leaveReq.end_date);

        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          const dateStr = d.toISOString().split('T')[0];
          await supabase.from('attendances').upsert(
            { user_id: leaveReq.user_id, date: dateStr, status: leaveReq.type },
            { onConflict: 'user_id,date' }
          );
        }

        // Notify user that their leave is approved
        await supabase.from('notifications').insert({
          user_id: leaveReq.user_id,
          type: 'leave_approved' as const,
          title: `${leaveReq.type === 'sakit' ? 'Sakit' : 'Izin'} Disetujui`,
          message: `Pengajuan ${leaveReq.type} kamu telah disetujui! ${leaveReq.start_date} s/d ${leaveReq.end_date}`,
          reference_id: id,
        });

        return NextResponse.json({ success: true });
      }

      if (action === 'reject') {
        if (leaveReq.status !== 'verified') {
          return NextResponse.json({ error: 'Hanya pengajuan yang sudah diverifikasi yang bisa di-reject' }, { status: 400 });
        }

        if (!rejection_reason) {
          return NextResponse.json({ error: 'Alasan penolakan wajib diisi' }, { status: 400 });
        }

        const { error } = await supabase
          .from('leave_requests')
          .update({
            status: 'rejected',
            rejected_by: user.id,
            rejected_at: new Date().toISOString(),
            rejection_reason: rejection_reason,
            reviewed_by: user.id,
            reviewed_at: new Date().toISOString(),
            admin_notes: admin_notes || null,
          })
          .eq('id', id);

        if (error) return NextResponse.json({ error: error.message }, { status: 500 });

        // Notify user that their leave is rejected
        await supabase.from('notifications').insert({
          user_id: leaveReq.user_id,
          type: 'leave_rejected' as const,
          title: `${leaveReq.type === 'sakit' ? 'Sakit' : 'Izin'} Ditolak`,
          message: `Pengajuan ${leaveReq.type} kamu ditolak. Alasan: ${rejection_reason}`,
          reference_id: id,
        });

        return NextResponse.json({ success: true });
      }

      return NextResponse.json({ error: 'Pimpinan hanya bisa approve atau reject' }, { status: 400 });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Review leave request error:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan' }, { status: 500 });
  }
}
