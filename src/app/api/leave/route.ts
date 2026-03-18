import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  calculateDurationMinutes,
  formatDurationMinutes,
  getTemporaryLeaveValidationError,
  parseTimeToMinutes,
  shouldAffectAttendance,
  type LeaveRequestMode,
} from '@/utils/leave-utils';

const ACTIVE_LEAVE_STATUSES = ['pending_verifikasi', 'hold', 'verified'] as const;

type ExistingLeaveRequestRow = {
  id: string;
  start_date: string;
  end_date: string;
  request_mode: LeaveRequestMode | null;
  start_time: string | null;
  end_time: string | null;
};

function isDateRangeOverlapping(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA <= endB && endA >= startB;
}

function formatLeavePeriod(params: {
  requestMode: LeaveRequestMode;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
}): string {
  const { requestMode, startDate, endDate, startTime, endTime } = params;

  if (requestMode === 'partial_day') {
    return `tanggal ${startDate}, pukul ${(startTime || '').slice(0, 5)} - ${(endTime || '').slice(0, 5)}`;
  }

  return `tanggal ${startDate} s/d ${endDate}`;
}

function parseNumericFormValue(value: FormDataEntryValue | null): number | null {
  if (typeof value !== 'string') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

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
    const requestModeInput = formData.get('request_mode') as string | null;
    const requestMode: LeaveRequestMode = requestModeInput === 'partial_day' ? 'partial_day' : 'date_range';
    const reasonRaw = formData.get('reason') as string;
    const attachment = formData.get('attachment') as File | null;
    const proofLatitude = parseNumericFormValue(formData.get('proof_latitude'));
    const proofLongitude = parseNumericFormValue(formData.get('proof_longitude'));
    const proofAccuracy = parseNumericFormValue(formData.get('proof_accuracy'));
    const proofCapturedAtInput = formData.get('proof_captured_at');
    const proofCapturedAt =
      typeof proofCapturedAtInput === 'string' && proofCapturedAtInput
        ? proofCapturedAtInput
        : new Date().toISOString();
    const reason = reasonRaw?.trim();

    if (!leaveType || !reason) {
      return NextResponse.json({ error: 'Semua field wajib diisi' }, { status: 400 });
    }

    if (!['izin', 'sakit'].includes(leaveType)) {
      return NextResponse.json({ error: 'Tipe pengajuan tidak valid.' }, { status: 400 });
    }

    const isIzin = leaveType === 'izin';

    if (isIzin) {
      if (!attachment || attachment.size <= 0) {
        return NextResponse.json({ error: 'Foto bukti izin wajib dilampirkan.' }, { status: 400 });
      }

      if (!attachment.type.startsWith('image/')) {
        return NextResponse.json({ error: 'Lampiran untuk izin harus berupa foto.' }, { status: 400 });
      }

      if (proofLatitude === null || proofLongitude === null) {
        return NextResponse.json({ error: 'Lokasi bukti izin tidak valid. Silakan ambil ulang foto dari kamera.' }, { status: 400 });
      }

      if (proofLatitude < -90 || proofLatitude > 90 || proofLongitude < -180 || proofLongitude > 180) {
        return NextResponse.json({ error: 'Koordinat lokasi bukti izin tidak valid.' }, { status: 400 });
      }
    }

    let startDate = (formData.get('start_date') as string | null) || '';
    let endDate = (formData.get('end_date') as string | null) || '';
    let startTime: string | null = null;
    let endTime: string | null = null;
    let durationMinutes: number | null = null;
    let affectsAttendance = true;

    if (requestMode === 'partial_day') {
      if (leaveType !== 'izin') {
        return NextResponse.json({ error: 'Izin sementara hanya berlaku untuk tipe izin.' }, { status: 400 });
      }

      const startTimeInput = (formData.get('start_time') as string | null) || '';
      const endTimeInput = (formData.get('end_time') as string | null) || '';
      const partialDateInput = (formData.get('start_date') as string | null) || '';

      if (!partialDateInput) {
        return NextResponse.json({ error: 'Tanggal izin sementara wajib diisi.' }, { status: 400 });
      }

      if (!startTimeInput || !endTimeInput) {
        return NextResponse.json({ error: 'Jam mulai dan jam selesai wajib diisi untuk izin sementara.' }, { status: 400 });
      }

      const timeValidationError = getTemporaryLeaveValidationError(startTimeInput, endTimeInput);
      if (timeValidationError) {
        return NextResponse.json({ error: timeValidationError }, { status: 400 });
      }

      durationMinutes = calculateDurationMinutes(startTimeInput, endTimeInput);
      if (!durationMinutes) {
        return NextResponse.json({ error: 'Durasi izin sementara tidak valid.' }, { status: 400 });
      }

      startDate = partialDateInput;
      endDate = partialDateInput;
      startTime = startTimeInput.slice(0, 5);
      endTime = endTimeInput.slice(0, 5);
      affectsAttendance = shouldAffectAttendance(durationMinutes);
    } else {
      if (!startDate || !endDate) {
        return NextResponse.json({ error: 'Tanggal mulai dan tanggal selesai wajib diisi.' }, { status: 400 });
      }

      if (new Date(endDate) < new Date(startDate)) {
        return NextResponse.json({ error: 'Tanggal selesai harus setelah tanggal mulai.' }, { status: 400 });
      }
    }

    // Prevent duplicate and overlapping submission for active requests
    const { data: existingRequests, error: existingError } = await supabase
      .from('leave_requests')
      .select('id, start_date, end_date, request_mode, start_time, end_time')
      .eq('user_id', user.id)
      .in('status', ACTIVE_LEAVE_STATUSES);

    if (existingError) {
      return NextResponse.json({ error: existingError.message }, { status: 500 });
    }

    const newStartMinutes = parseTimeToMinutes(startTime);
    const newEndMinutes = parseTimeToMinutes(endTime);

    const hasConflict = (existingRequests as ExistingLeaveRequestRow[] | null)?.some((existingReq) => {
      if (!isDateRangeOverlapping(existingReq.start_date, existingReq.end_date, startDate, endDate)) {
        return false;
      }

      const existingMode = (existingReq.request_mode || 'date_range') as LeaveRequestMode;

      // For two temporary requests on the same day, only reject if time range overlaps.
      if (requestMode === 'partial_day' && existingMode === 'partial_day') {
        const existingStartMinutes = parseTimeToMinutes(existingReq.start_time);
        const existingEndMinutes = parseTimeToMinutes(existingReq.end_time);

        if (
          existingStartMinutes === null ||
          existingEndMinutes === null ||
          newStartMinutes === null ||
          newEndMinutes === null
        ) {
          return true;
        }

        return newStartMinutes < existingEndMinutes && newEndMinutes > existingStartMinutes;
      }

      return true;
    }) || false;

    if (hasConflict) {
      const conflictError = requestMode === 'partial_day'
        ? 'Sudah ada pengajuan izin aktif yang bentrok pada tanggal/jam tersebut.'
        : 'Anda sudah memiliki pengajuan izin aktif pada rentang tanggal tersebut.';
      return NextResponse.json({ error: conflictError }, { status: 400 });
    }

    let attachmentUrl: string | null = null;

    // Upload attachment if provided
    if (attachment && attachment.size > 0) {
      if (attachment.size > 2 * 1024 * 1024) {
        return NextResponse.json({ error: 'File attachment maksimal 2MB' }, { status: 400 });
      }

      if (isIzin && !attachment.type.startsWith('image/')) {
        return NextResponse.json({ error: 'Foto bukti izin harus berupa file gambar.' }, { status: 400 });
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

    const leavePeriodLabel = formatLeavePeriod({
      requestMode,
      startDate,
      endDate,
      startTime,
      endTime,
    });

    // Insert leave request
    const { data: newLeave, error } = await supabase.from('leave_requests').insert({
      user_id: user.id,
      type: leaveType,
      request_mode: requestMode,
      start_date: startDate,
      end_date: endDate,
      start_time: startTime,
      end_time: endTime,
      duration_minutes: durationMinutes,
      affects_attendance: affectsAttendance,
      proof_latitude: isIzin ? proofLatitude : null,
      proof_longitude: isIzin ? proofLongitude : null,
      proof_accuracy: isIzin ? proofAccuracy : null,
      proof_captured_at: isIzin ? proofCapturedAt : null,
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
        message: `${userProfile?.full_name || 'User'} mengajukan ${leaveType} untuk ${leavePeriodLabel}`,
        reference_id: newLeave?.id || null,
      }));
      await supabase.from('notifications').insert(notifications);
    }

    return NextResponse.json({
      success: true,
      request_mode: requestMode,
      duration_minutes: durationMinutes,
      affects_attendance: affectsAttendance,
    });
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

        const requestMode = (leaveReq.request_mode || 'date_range') as LeaveRequestMode;
        const affectsAttendance = leaveReq.affects_attendance !== false;
        const leavePeriodLabel = formatLeavePeriod({
          requestMode,
          startDate: leaveReq.start_date,
          endDate: leaveReq.end_date,
          startTime: leaveReq.start_time,
          endTime: leaveReq.end_time,
        });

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

        // Only leaves that affect attendance should block check-in/check-out.
        if (affectsAttendance) {
          const start = new Date(leaveReq.start_date);
          const end = new Date(leaveReq.end_date);

          for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            const dateStr = d.toISOString().split('T')[0];
            await supabase.from('attendances').upsert(
              {
                user_id: leaveReq.user_id,
                date: dateStr,
                status: leaveReq.type,
                check_in_time: null,
                check_in_latitude: null,
                check_in_longitude: null,
                check_in_photo: null,
                check_out_time: null,
                check_out_latitude: null,
                check_out_longitude: null,
                check_out_photo: null,
                auto_marked: false,
                marked_at: null,
              },
              { onConflict: 'user_id,date' }
            );
          }
        }

        const temporarySummary = requestMode === 'partial_day' && leaveReq.duration_minutes
          ? ` Durasi izin: ${formatDurationMinutes(leaveReq.duration_minutes)}.`
          : '';
        const attendanceSummary = affectsAttendance
          ? ' Kehadiran hari tersebut dihitung izin.'
          : ' Kehadiran tetap dihitung hadir selama check-in/check-out dilakukan.';

        // Notify user that their leave is approved
        await supabase.from('notifications').insert({
          user_id: leaveReq.user_id,
          type: 'leave_approved' as const,
          title: `${leaveReq.type === 'sakit' ? 'Sakit' : 'Izin'} Disetujui`,
          message: `Pengajuan ${leaveReq.type} kamu disetujui untuk ${leavePeriodLabel}.${temporarySummary}${attendanceSummary}`,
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
