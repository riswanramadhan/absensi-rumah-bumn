import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

/**
 * Weekly Cleanup Cron Job
 * Runs every Sunday at 23:59 WITA (15:59 UTC)
 * Deletes: attendance records, leave requests, associated photos
 * Keeps: user profiles, auth data
 * 
 * Security: Protected by CRON_SECRET bearer token
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    // 1. Verify cron secret
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Check for dry-run mode (for testing)
    const url = new URL(request.url);
    const dryRun = url.searchParams.get('dry_run') === 'true';

    // 3. Setup admin client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ error: 'Missing Supabase config' }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 4. Get current stats before deletion
    const { count: attendanceCount } = await supabase
      .from('attendances')
      .select('*', { count: 'exact', head: true });

    const { count: leaveCount } = await supabase
      .from('leave_requests')
      .select('*', { count: 'exact', head: true });

    const stats = {
      attendances_before: attendanceCount || 0,
      leaves_before: leaveCount || 0,
      photos_deleted: 0,
      attachments_deleted: 0,
      attendances_deleted: 0,
      leaves_deleted: 0,
    };

    if (dryRun) {
      return NextResponse.json({
        success: true,
        dry_run: true,
        message: 'Dry run completed - no data deleted',
        would_delete: stats,
        timestamp: new Date().toISOString(),
      });
    }

    // 5. Delete attendance photos from Storage
    const { data: attendances } = await supabase
      .from('attendances')
      .select('check_in_photo_url, check_out_photo_url');

    if (attendances) {
      const photoUrls = attendances
        .flatMap(a => [a.check_in_photo_url, a.check_out_photo_url])
        .filter(Boolean) as string[];

      for (const url of photoUrls) {
        try {
          const match = url.match(/storage\/v1\/object\/public\/([^/]+)\/(.+)/);
          if (match) {
            const [, bucket, path] = match;
            await supabase.storage.from(bucket).remove([path]);
            stats.photos_deleted++;
          }
        } catch (e) {
          console.warn(`[weekly-cleanup] Failed to delete photo: ${url}`, e);
        }
      }
    }

    // 6. Delete leave request attachments from Storage
    const { data: leaves } = await supabase
      .from('leave_requests')
      .select('attachment_url');

    if (leaves) {
      for (const leave of leaves) {
        if (leave.attachment_url) {
          try {
            const match = leave.attachment_url.match(/storage\/v1\/object\/public\/([^/]+)\/(.+)/);
            if (match) {
              const [, bucket, path] = match;
              await supabase.storage.from(bucket).remove([path]);
              stats.attachments_deleted++;
            }
          } catch (e) {
            console.warn('[weekly-cleanup] Failed to delete attachment:', e);
          }
        }
      }
    }

    // 7. Delete all attendance records
    const { error: attendanceError, count: deletedAttendances } = await supabase
      .from('attendances')
      .delete({ count: 'exact' })
      .gte('id', '00000000-0000-0000-0000-000000000000'); // Match all rows

    if (attendanceError) {
      console.error('[weekly-cleanup] Failed to delete attendances:', attendanceError);
      // Log failure but continue
    } else {
      stats.attendances_deleted = deletedAttendances || 0;
    }

    // 8. Delete all leave requests
    const { error: leaveError, count: deletedLeaves } = await supabase
      .from('leave_requests')
      .delete({ count: 'exact' })
      .gte('id', '00000000-0000-0000-0000-000000000000'); // Match all rows

    if (leaveError) {
      console.error('[weekly-cleanup] Failed to delete leaves:', leaveError);
    } else {
      stats.leaves_deleted = deletedLeaves || 0;
    }

    // 9. Log the cleanup result
    const duration = Date.now() - startTime;
    const logEntry = {
      deleted_at: new Date().toISOString(),
      records_deleted: stats,
      status: (attendanceError || leaveError) ? 'partial' : 'success',
      error_message: [
        attendanceError && `Attendance: ${attendanceError.message}`,
        leaveError && `Leave: ${leaveError.message}`,
      ].filter(Boolean).join('; ') || null,
    };

    // Try to log (non-critical if deletion_logs table doesn't exist)
    try {
      await supabase.from('deletion_logs').insert(logEntry);
    } catch {
      console.log('[weekly-cleanup] Could not write to deletion_logs (table may not exist)');
    }

    console.log(`[weekly-cleanup] Completed in ${duration}ms:`, stats);

    return NextResponse.json({
      success: true,
      message: 'Weekly cleanup completed',
      stats,
      duration_ms: duration,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[weekly-cleanup] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}

// GET handler for health check / status
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({
    status: 'ready',
    endpoint: '/api/cron/weekly-cleanup',
    schedule: 'Every Sunday at 23:59 WITA (15:59 UTC)',
    description: 'Deletes all attendance records, leave requests, and associated photos. Keeps user profiles.',
  });
}
