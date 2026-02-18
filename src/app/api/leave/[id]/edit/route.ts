import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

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
    const startDate = formData.get('start_date') as string | null;
    const endDate = formData.get('end_date') as string | null;
    const reason = formData.get('reason') as string | null;
    const attachment = formData.get('attachment') as File | null;

    // At least one field must be changed
    if (!startDate && !endDate && !reason && !attachment) {
      return NextResponse.json(
        { error: 'Minimal satu field harus diubah' },
        { status: 400 }
      );
    }

    // Build edit history entry
    const editEntry = {
      edited_at: new Date().toISOString(),
      previous: {
        start_date: leaveReq.start_date,
        end_date: leaveReq.end_date,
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

    if (startDate && startDate !== leaveReq.start_date) {
      updateData.start_date = startDate;
      editEntry.changes.start_date = startDate;
    }

    if (endDate && endDate !== leaveReq.end_date) {
      updateData.end_date = endDate;
      editEntry.changes.end_date = endDate;
    }

    if (reason && reason !== leaveReq.reason) {
      updateData.reason = reason;
      editEntry.changes.reason = reason;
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
