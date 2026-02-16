import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { createClient } from '@/lib/supabase/server';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { calculateDistance } from '@/utils/gps-validator';

const OFFICE_LATITUDE = parseFloat(process.env.NEXT_PUBLIC_OFFICE_LATITUDE || '-5.135399');
const OFFICE_LONGITUDE = parseFloat(process.env.NEXT_PUBLIC_OFFICE_LONGITUDE || '119.423790');
const OFFICE_RADIUS = parseInt(process.env.NEXT_PUBLIC_OFFICE_RADIUS || '50');

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('photo') as File;
    const latitude = parseFloat(formData.get('latitude') as string);
    const longitude = parseFloat(formData.get('longitude') as string);
    const userName = formData.get('userName') as string;
    const userPosition = formData.get('userPosition') as string;

    // Server-side GPS validation
    const distance = calculateDistance(latitude, longitude, OFFICE_LATITUDE, OFFICE_LONGITUDE);
    if (distance > OFFICE_RADIUS) {
      return NextResponse.json({
        error: `Anda berada ${Math.round(distance)}m dari kantor. Maksimal ${OFFICE_RADIUS}m.`,
      }, { status: 400 });
    }

    // Check if already checked in today
    const today = format(new Date(), 'yyyy-MM-dd');
    const { data: existingAttendance } = await supabase
      .from('attendances')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', today)
      .single();

    if (existingAttendance?.check_in_time) {
      return NextResponse.json({ error: 'Anda sudah melakukan absensi masuk hari ini.' }, { status: 400 });
    }

    // Process photo with watermark
    const buffer = Buffer.from(await file.arrayBuffer());
    const now = new Date();
    const dateStr = format(now, "EEEE, dd MMMM yyyy", { locale: idLocale });
    const timeStr = format(now, "HH:mm:ss") + ' WIB';
    const locationStr = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

    const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const watermarkSvg = `<svg width="500" height="180" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="rgba(0,0,0,0.65)" rx="12"/>
      <text x="20" y="30" fill="#fff" font-size="16" font-weight="700" font-family="Arial">${escapeXml(dateStr)}</text>
      <text x="20" y="55" fill="#e5e7eb" font-size="14" font-family="Arial">${escapeXml(timeStr)}</text>
      <text x="20" y="80" fill="#e5e7eb" font-size="14" font-family="Arial">Lokasi: ${escapeXml(locationStr)}</text>
      <text x="20" y="105" fill="#e5e7eb" font-size="14" font-family="Arial">${escapeXml(userName)}</text>
      <text x="20" y="130" fill="#e5e7eb" font-size="14" font-family="Arial">${escapeXml(userPosition)}</text>
      <text x="20" y="160" fill="#10b981" font-size="13" font-weight="600" font-family="Arial">Verified at Rumah BUMN Makassar</text>
    </svg>`;

    const processedImage = await sharp(buffer)
      .resize(1920, null, { fit: 'inside', withoutEnlargement: true })
      .composite([{ input: Buffer.from(watermarkSvg), gravity: 'southeast' }])
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();

    // Upload photo
    const fileName = `${user.id}/checkin_${Date.now()}.jpg`;
    const { error: uploadError } = await supabase.storage
      .from('attendance-photos')
      .upload(fileName, processedImage, { contentType: 'image/jpeg' });

    if (uploadError) {
      return NextResponse.json({ error: 'Gagal upload foto' }, { status: 500 });
    }

    const { data: { publicUrl } } = supabase.storage
      .from('attendance-photos')
      .getPublicUrl(fileName);

    // Insert or update attendance record
    if (existingAttendance) {
      const { error } = await supabase
        .from('attendances')
        .update({
          check_in_time: now.toISOString(),
          check_in_latitude: latitude,
          check_in_longitude: longitude,
          check_in_photo_url: publicUrl,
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
          check_in_photo_url: publicUrl,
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
