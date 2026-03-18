import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  calculateDurationMinutes,
  getTemporaryLeaveValidationError,
  parseTimeToMinutes,
  shouldAffectAttendance,
  type LeaveRequestMode,
} from '@/utils/leave-utils';

function isDateRangeOverlapping(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA <= endB && endA >= startB;
}

// Edit a held leave request
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Fetch the leave request
    const { data: leaveReq, error: fetchError } = await supabase
      .from('leave_requests')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !leaveReq) {
      return NextResponse.json({ error: 'Pengajuan tidak ditemukan' }, { status: 404 });
    }

    // Only the owner can edit
    if (leaveReq.user_id !== user.id) {
      return NextResponse.json({ error: 'Kamu hanya bisa edit pengajuan milikmu sendiri' }, { status: 403 });
    }

    // Only held requests can be edited
    if (leaveReq.status !== 'hold') {
      return NextResponse.json(
        { error: 'Hanya pengajuan yang di-hold yang bisa diedit' },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const requestMode = (leaveReq.request_mode || 'date_range') as LeaveRequestMode;
    const startDateInput = formData.get('start_date') as string | null;
    const endDateInput = formData.get('end_date') as string | null;
    const startTimeInput = formData.get('start_time') as string | null;
    const endTimeInput = formData.get('end_time') as string | null;
    const reasonInput = formData.get('reason') as string | null;
    const attachment = formData.get('attachment') as File | null;

    const nextStartDate = startDateInput || leaveReq.start_date;
    let nextEndDate = endDateInput || leaveReq.end_date;
    let nextStartTime = leaveReq.start_time as string | null;
    let nextEndTime = leaveReq.end_time as string | null;
    let nextDurationMinutes = leaveReq.duration_minutes as number | null;
    let nextAffectsAttendance = leaveReq.affects_attendance !== false;
    let nextReason = leaveReq.reason;

    if (reasonInput !== null) {
      const trimmedReason = reasonInput.trim();
      if (!trimmedReason) {
        return NextResponse.json({ error: 'Alasan wajib diisi' }, { status: 400 });
      }
      nextReason = trimmedReason;
    }

    if (requestMode === 'partial_day') {
      if (startTimeInput !== null) nextStartTime = startTimeInput ? startTimeInput.slice(0, 5) : null;
      if (endTimeInput !== null) nextEndTime = endTimeInput ? endTimeInput.slice(0, 5) : null;

      nextEndDate = nextStartDate;

      if (!nextStartTime || !nextEndTime) {
        return NextResponse.json({ error: 'Jam mulai dan jam selesai wajib diisi untuk izin sementara.' }, { status: 400 });
      }

      const timeValidationError = getTemporaryLeaveValidationError(nextStartTime, nextEndTime);
      if (timeValidationError) {
        return NextResponse.json({ error: timeValidationError }, { status: 400 });
      }

      const duration = calculateDurationMinutes(nextStartTime, nextEndTime);
      if (!duration) {
        return NextResponse.json({ error: 'Durasi izin sementara tidak valid.' }, { status: 400 });
      }

      nextDurationMinutes = duration;
      nextAffectsAttendance = shouldAffectAttendance(duration);
    } else {
      if (new Date(nextEndDate) < new Date(nextStartDate)) {
        return NextResponse.json({ error: 'Tanggal selesai harus setelah tanggal mulai.' }, { status: 400 });
      }

      nextStartTime = null;
      nextEndTime = null;
      nextDurationMinutes = null;
      nextAffectsAttendance = true;
    }

    const hasDataChange =
      nextStartDate !== leaveReq.start_date ||
      nextEndDate !== leaveReq.end_date ||
      nextStartTime !== (leaveReq.start_time || null) ||
      nextEndTime !== (leaveReq.end_time || null) ||
      nextDurationMinutes !== (leaveReq.duration_minutes ?? null) ||
      nextAffectsAttendance !== (leaveReq.affects_attendance !== false) ||
      nextReason !== leaveReq.reason;

    const { data: otherActiveRequests, error: activeRequestError } = await supabase
      .from('leave_requests')
      .select('id, start_date, end_date, request_mode, start_time, end_time')
      .eq('user_id', user.id)
      .neq('id', id)
      .in('status', ['pending_verifikasi', 'hold', 'verified']);

    if (activeRequestError) {
      return NextResponse.json({ error: activeRequestError.message }, { status: 500 });
    }

    const nextStartMinutes = parseTimeToMinutes(nextStartTime);
    const nextEndMinutes = parseTimeToMinutes(nextEndTime);
    const hasConflict = (otherActiveRequests || []).some((otherReq) => {
      if (!isDateRangeOverlapping(otherReq.start_date, otherReq.end_date, nextStartDate, nextEndDate)) {
        return false;
      }

      const otherMode = (otherReq.request_mode || 'date_range') as LeaveRequestMode;
      if (requestMode === 'partial_day' && otherMode === 'partial_day') {
        const otherStartMinutes = parseTimeToMinutes(otherReq.start_time);
        const otherEndMinutes = parseTimeToMinutes(otherReq.end_time);

        if (
          otherStartMinutes === null ||
          otherEndMinutes === null ||
          nextStartMinutes === null ||
          nextEndMinutes === null
        ) {
          return true;
        }

        return nextStartMinutes < otherEndMinutes && nextEndMinutes > otherStartMinutes;
      }

      return true;
    });

    if (hasConflict) {
      return NextResponse.json({ error: 'Perubahan pengajuan bentrok dengan pengajuan aktif lainnya.' }, { status: 400 });
    }

    if (!hasDataChange && !attachment) {
      return NextResponse.json({ error: 'Tidak ada perubahan yang disimpan' }, { status: 400 });
    }

    // Build edit history entry
    const editEntry = {
      edited_at: new Date().toISOString(),
      previous: {
        request_mode: requestMode,
        start_date: leaveReq.start_date,
        end_date: leaveReq.end_date,
        start_time: leaveReq.start_time,
        end_time: leaveReq.end_time,
        duration_minutes: leaveReq.duration_minutes,
        affects_attendance: leaveReq.affects_attendance,
        reason: leaveReq.reason,
        attachment_url: leaveReq.attachment_url,
      },
      changes: {} as Record<string, unknown>,
    };

    // Build update object
    const updateData: Record<string, unknown> = {
      status: 'pending_verifikasi', // Reset to pending after edit
      is_edited: true,
      edited_at: new Date().toISOString(),
      // Clear hold data
      hold_note: null,
      hold_by: null,
      hold_at: null,
    };

    if (nextStartDate !== leaveReq.start_date) {
      updateData.start_date = nextStartDate;
      editEntry.changes.start_date = nextStartDate;
    }

    if (nextEndDate !== leaveReq.end_date) {
      updateData.end_date = nextEndDate;
      editEntry.changes.end_date = nextEndDate;
    }

    if (nextStartTime !== (leaveReq.start_time || null)) {
      updateData.start_time = nextStartTime;
      editEntry.changes.start_time = nextStartTime;
    }

    if (nextEndTime !== (leaveReq.end_time || null)) {
      updateData.end_time = nextEndTime;
      editEntry.changes.end_time = nextEndTime;
    }

    if (nextDurationMinutes !== (leaveReq.duration_minutes ?? null)) {
      updateData.duration_minutes = nextDurationMinutes;
      editEntry.changes.duration_minutes = nextDurationMinutes;
    }

    if (nextAffectsAttendance !== (leaveReq.affects_attendance !== false)) {
      updateData.affects_attendance = nextAffectsAttendance;
      editEntry.changes.affects_attendance = nextAffectsAttendance;
    }

    if (nextReason !== leaveReq.reason) {
      updateData.reason = nextReason;
      editEntry.changes.reason = nextReason;
    }

    // Handle new attachment upload
    if (attachment && attachment.size > 0) {
      if (attachment.size > 2 * 1024 * 1024) {
        return NextResponse.json({ error: 'File attachment maksimal 2MB' }, { status: 400 });
      }

      const fileName = `${user.id}/${Date.now()}_${attachment.name}`;
      const buffer = Buffer.from(await attachment.arrayBuffer());

      const { error: uploadError } = await supabase.storage
        .from('leave-attachments')
        .upload(fileName, buffer, { contentType: attachment.type });

      if (uploadError) {
        return NextResponse.json({ error: 'Gagal upload attachment' }, { status: 500 });
      }

      const { data: { publicUrl } } = supabase.storage
        .from('leave-attachments')
        .getPublicUrl(fileName);

      updateData.attachment_url = publicUrl;
      editEntry.changes.attachment_url = publicUrl;
    }

    // Append to edit history
    const existingHistory = Array.isArray(leaveReq.edit_history) ? leaveReq.edit_history : [];
    updateData.edit_history = [...existingHistory, editEntry];

    // Perform the update
    const { error: updateError } = await supabase
      .from('leave_requests')
      .update(updateData)
      .eq('id', id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Edit leave request error:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan saat mengedit pengajuan' }, { status: 500 });
  }
}
