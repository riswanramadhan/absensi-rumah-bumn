import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';

export async function DELETE(request: NextRequest) {
  try {
    // 1. Verify the requesting user is authorized (pimpinan_sistem)
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if requesting user is pimpinan_sistem
    const { data: requesterProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (requesterProfile?.role !== 'pimpinan_sistem') {
      return NextResponse.json({ error: 'Hanya Pimpinan Sistem yang bisa menghapus pengguna' }, { status: 403 });
    }

    const body = await request.json();
    const { userId } = body;

    if (!userId || typeof userId !== 'string') {
      return NextResponse.json({ error: 'User ID wajib diisi' }, { status: 400 });
    }

    // Prevent self-deletion
    if (userId === user.id) {
      return NextResponse.json({ error: 'Tidak bisa menghapus akun sendiri' }, { status: 400 });
    }

    // 2. Setup admin client with Service Role Key
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    const supabaseAdmin = createAdminClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 3. Get user profile info before deletion (for logging)
    const { data: targetProfile } = await supabaseAdmin
      .from('profiles')
      .select('full_name, username, avatar_url')
      .eq('id', userId)
      .single();

    if (!targetProfile) {
      return NextResponse.json({ error: 'Pengguna tidak ditemukan' }, { status: 404 });
    }

    // 4. Delete storage files (attendance photos)
    const { data: attendances } = await supabaseAdmin
      .from('attendances')
      .select('check_in_photo_url, check_out_photo_url')
      .eq('user_id', userId);

    if (attendances) {
      const photoUrls = attendances
        .flatMap(a => [a.check_in_photo_url, a.check_out_photo_url])
        .filter(Boolean) as string[];

      for (const url of photoUrls) {
        try {
          // Extract storage path from URL
          const match = url.match(/storage\/v1\/object\/public\/([^/]+)\/(.+)/);
          if (match) {
            const [, bucket, path] = match;
            await supabaseAdmin.storage.from(bucket).remove([path]);
          }
        } catch (e) {
          console.warn(`[delete-user] Failed to delete photo: ${url}`, e);
        }
      }
    }

    // 5. Delete avatar from storage
    if (targetProfile.avatar_url) {
      try {
        const match = targetProfile.avatar_url.match(/storage\/v1\/object\/public\/([^/]+)\/(.+)/);
        if (match) {
          const [, bucket, path] = match;
          await supabaseAdmin.storage.from(bucket).remove([path]);
        }
      } catch (e) {
        console.warn('[delete-user] Failed to delete avatar:', e);
      }
    }

    // 6. Delete leave request attachments
    const { data: leaves } = await supabaseAdmin
      .from('leave_requests')
      .select('attachment_url')
      .eq('user_id', userId);

    if (leaves) {
      for (const leave of leaves) {
        if (leave.attachment_url) {
          try {
            const match = leave.attachment_url.match(/storage\/v1\/object\/public\/([^/]+)\/(.+)/);
            if (match) {
              const [, bucket, path] = match;
              await supabaseAdmin.storage.from(bucket).remove([path]);
            }
          } catch (e) {
            console.warn('[delete-user] Failed to delete attachment:', e);
          }
        }
      }
    }

    // 7. Delete attendance records
    const { error: attendanceError } = await supabaseAdmin
      .from('attendances')
      .delete()
      .eq('user_id', userId);

    if (attendanceError) {
      console.error('[delete-user] Failed to delete attendances:', attendanceError);
    }

    // 8. Delete leave requests
    const { error: leaveError } = await supabaseAdmin
      .from('leave_requests')
      .delete()
      .eq('user_id', userId);

    if (leaveError) {
      console.error('[delete-user] Failed to delete leaves:', leaveError);
    }

    // 9. Delete profile
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .delete()
      .eq('id', userId);

    if (profileError) {
      console.error('[delete-user] Failed to delete profile:', profileError);
      return NextResponse.json(
        { error: 'Gagal menghapus profil: ' + profileError.message },
        { status: 500 }
      );
    }

    // 10. Delete from Supabase Auth (CRITICAL - prevents future login)
    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId);

    if (authError) {
      console.error('[delete-user] Failed to delete auth user:', authError);
      return NextResponse.json(
        { error: 'Profil dihapus tapi gagal menghapus akun auth: ' + authError.message },
        { status: 500 }
      );
    }

    console.log(`[delete-user] Successfully deleted user: ${targetProfile.full_name} (${targetProfile.username})`);

    return NextResponse.json({
      success: true,
      message: `Pengguna ${targetProfile.full_name} berhasil dihapus sepenuhnya`,
    });
  } catch (error) {
    console.error('[delete-user] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan server' },
      { status: 500 }
    );
  }
}
