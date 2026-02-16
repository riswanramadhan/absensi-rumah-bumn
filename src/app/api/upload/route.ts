import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { createClient } from '@/lib/supabase/server';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('photo') as File;
    const latitude = formData.get('latitude') as string;
    const longitude = formData.get('longitude') as string;
    const userName = formData.get('userName') as string;
    const userPosition = formData.get('userPosition') as string;

    if (!file) {
      return NextResponse.json({ error: 'Foto wajib disertakan' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Create watermark
    const now = new Date();
    const dateStr = format(now, "EEEE, dd MMMM yyyy", { locale: idLocale });
    const timeStr = format(now, "HH:mm:ss") + ' WIB';
    const locationStr = `${parseFloat(latitude).toFixed(4)}, ${parseFloat(longitude).toFixed(4)}`;

    // Escape special XML characters
    const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const watermarkSvg = `
      <svg width="500" height="180" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="rgba(0,0,0,0.65)" rx="12"/>
        <text x="20" y="30" fill="#ffffff" font-size="16" font-weight="700" font-family="Arial, sans-serif">${escapeXml(dateStr)}</text>
        <text x="20" y="55" fill="#e5e7eb" font-size="14" font-family="Arial, sans-serif">${escapeXml(timeStr)}</text>
        <text x="20" y="80" fill="#e5e7eb" font-size="14" font-family="Arial, sans-serif">Lokasi: ${escapeXml(locationStr)}</text>
        <text x="20" y="105" fill="#e5e7eb" font-size="14" font-family="Arial, sans-serif">${escapeXml(userName)}</text>
        <text x="20" y="130" fill="#e5e7eb" font-size="14" font-family="Arial, sans-serif">${escapeXml(userPosition)}</text>
        <text x="20" y="160" fill="#10b981" font-size="13" font-weight="600" font-family="Arial, sans-serif">Verified at Rumah BUMN Makassar</text>
      </svg>
    `;

    const watermarkBuffer = Buffer.from(watermarkSvg);

    // Process image: resize, compress, watermark
    const processedImage = await sharp(buffer)
      .resize(1920, null, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .composite([{
        input: watermarkBuffer,
        gravity: 'southeast',
      }])
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();

    // Upload to Supabase Storage
    const fileName = `${user.id}/${Date.now()}.jpg`;
    const { error: uploadError } = await supabase.storage
      .from('attendance-photos')
      .upload(fileName, processedImage, {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json({ error: 'Gagal upload foto: ' + uploadError.message }, { status: 500 });
    }

    const { data: { publicUrl } } = supabase.storage
      .from('attendance-photos')
      .getPublicUrl(fileName);

    return NextResponse.json({ photoUrl: publicUrl });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Gagal memproses foto' }, { status: 500 });
  }
}
