import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { calculateDistance } from '@/utils/gps-validator';
import { OFFICE_CONFIG, TESTING_MODE } from '@/lib/constants';

const OFFICE_LATITUDE = OFFICE_CONFIG.latitude;
const OFFICE_LONGITUDE = OFFICE_CONFIG.longitude;
const OFFICE_RADIUS = OFFICE_CONFIG.radius;

// Get today's date in WITA (UTC+8) timezone
function getTodayWITA(): string {
  const now = new Date();
  // WITA is UTC+8
  const wita = new Date(now.getTime() + (8 * 60 * 60 * 1000));
  return wita.toISOString().split('T')[0];
}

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
        console.warn(`[TESTING MODE] Check-in: user is ${Math.round(distance)}m from office (radius: ${OFFICE_RADIUS}m) — allowing anyway`);
      } else {
        return NextResponse.json({
          error: `Anda berada ${Math.round(distance)}m dari kantor. Maksimal ${OFFICE_RADIUS}m.`,
        }, { status: 400 });
      }
    }

    // Check if already checked in today (use WITA timezone)
    const today = getTodayWITA();
    const { data: existingAttendance } = await supabase
      .from('attendances')
      .select('id,check_in_time')
      .eq('user_id', user.id)
      .eq('date', today)
      .single();

    if (existingAttendance?.check_in_time) {
      return NextResponse.json({ error: 'Anda sudah melakukan absensi masuk hari ini.' }, { status: 400 });
    }

    // Photo already has watermark from client-side canvas, upload directly
    const buffer = Buffer.from(await file.arrayBuffer());

    // Upload photo
    const fileName = `${user.id}/checkin_${Date.now()}.jpg`;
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

    // Insert or update attendance record
    if (existingAttendance) {
      const { error } = await supabase
        .from('attendances')
        .update({
          check_in_time: now.toISOString(),
          check_in_latitude: latitude,
          check_in_longitude: longitude,
          check_in_photo: publicUrl,
        })
        .eq('id', existingAttendance.id);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    } else {
      const { error } = await supabase
        .from('attendances')
        .insert({
          user_id: user.id,
          date: today,
          check_in_time: now.toISOString(),
          check_in_latitude: latitude,
          check_in_longitude: longitude,
          check_in_photo: publicUrl,
          status: 'hadir',
        });

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, photoUrl: publicUrl });
  } catch (error) {
    console.error('Check-in error:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan saat proses check-in' }, { status: 500 });
  }
}
