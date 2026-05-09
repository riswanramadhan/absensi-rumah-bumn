import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { calculateDistance } from '@/utils/gps-validator';
import { OFFICE_CONFIG, TESTING_MODE } from '@/lib/constants';
import { getTodayDateString } from '@/utils/date-formatter';
import { getAttendanceBlockReason } from '@/utils/attendance-rules';

const OFFICE_LATITUDE = OFFICE_CONFIG.latitude;
const OFFICE_LONGITUDE = OFFICE_CONFIG.longitude;
const OFFICE_RADIUS = OFFICE_CONFIG.radius;

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Pimpinan cannot do attendance (monitoring only)
    const { data: userProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userProfile?.role === 'pimpinan_sistem') {
      return NextResponse.json({ error: 'Pimpinan Sistem tidak perlu melakukan absensi' }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get('photo') as File;
    const latitude = parseFloat(formData.get('latitude') as string);
    const longitude = parseFloat(formData.get('longitude') as string);

    if (!file) {
      return NextResponse.json({ error: 'Foto wajib disertakan' }, { status: 400 });
    }

    // Server-side GPS validation
    const distance = calculateDistance(latitude, longitude, OFFICE_LATITUDE, OFFICE_LONGITUDE);
    if (distance > OFFICE_RADIUS) {
      if (TESTING_MODE) {
        console.warn(`[TESTING MODE] Check-out: user is ${Math.round(distance)}m from office (radius: ${OFFICE_RADIUS}m) — allowing anyway`);
      } else {
        return NextResponse.json({
          error: `Anda berada ${Math.round(distance)}m dari kantor. Maksimal ${OFFICE_RADIUS}m.`,
        }, { status: 400 });
      }
    }

    // Check approved leaves that affect attendance on the same day.
    const today = getTodayDateString();
    const { data: holiday } = await supabase
      .from('holidays')
      .select('date,note,active')
      .eq('date', today)
      .eq('active', true)
      .maybeSingle();

    const blockedReason = getAttendanceBlockReason({ date: today, holiday });
    if (blockedReason) {
      return NextResponse.json({ error: blockedReason }, { status: 400 });
    }

    const { data: blockingLeaves } = await supabase
      .from('leave_requests')
      .select('type, request_mode, start_time, end_time')
      .eq('user_id', user.id)
      .eq('status', 'approved')
      .eq('affects_attendance', true)
      .lte('start_date', today)
      .gte('end_date', today)
      .order('created_at', { ascending: false })
      .limit(1);

    const blockingLeave = blockingLeaves?.[0];
    if (blockingLeave) {
      const leaveTimeLabel =
        blockingLeave.request_mode === 'partial_day'
          ? ` pada ${(blockingLeave.start_time || '').slice(0, 5)}-${(blockingLeave.end_time || '').slice(0, 5)}`
          : '';

      return NextResponse.json({
        error: `Absensi keluar tidak tersedia karena Anda memiliki izin ${blockingLeave.type}${leaveTimeLabel} yang disetujui untuk hari ini.`,
      }, { status: 400 });
    }

    // Check if checked in today.
    const { data: existingAttendance } = await supabase
      .from('attendances')
      .select('id,check_in_time,check_out_time,status')
      .eq('user_id', user.id)
      .eq('date', today)
      .single();

    if (existingAttendance?.status && ['izin', 'sakit', 'tanpa_keterangan'].includes(existingAttendance.status)) {
      return NextResponse.json({ error: `Status absensi hari ini adalah ${existingAttendance.status}. Check-out tidak dapat dilakukan.` }, { status: 400 });
    }

    if (!existingAttendance || !existingAttendance.check_in_time) {
      return NextResponse.json({ error: 'Anda belum melakukan absensi masuk hari ini.' }, { status: 400 });
    }

    if (existingAttendance.check_out_time) {
      return NextResponse.json({ error: 'Anda sudah melakukan absensi keluar hari ini.' }, { status: 400 });
    }

    // Photo already has watermark from client-side canvas, upload directly
    const buffer = Buffer.from(await file.arrayBuffer());

    // Upload photo
    const fileName = `${user.id}/checkout_${Date.now()}.jpg`;
    const { error: uploadError } = await supabase.storage
      .from('attendance-photos')
      .upload(fileName, buffer, { contentType: 'image/jpeg' });

    if (uploadError) {
      return NextResponse.json({ error: 'Gagal upload foto' }, { status: 500 });
    }

    const { data: { publicUrl } } = supabase.storage
      .from('attendance-photos')
      .getPublicUrl(fileName);

    const now = new Date();

    // Update attendance record
    const { error } = await supabase
      .from('attendances')
      .update({
        check_out_time: now.toISOString(),
        check_out_latitude: latitude,
        check_out_longitude: longitude,
        check_out_photo: publicUrl,
      })
      .eq('id', existingAttendance.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, photoUrl: publicUrl });
  } catch (error) {
    console.error('Check-out error:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan saat proses check-out' }, { status: 500 });
  }
}
