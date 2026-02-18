import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const BUCKET_NAME = 'profile-avatars';

async function ensureBucketExists(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: buckets } = await supabase.storage.listBuckets();
  const exists = buckets?.some((b) => b.id === BUCKET_NAME);
  if (!exists) {
    const { error } = await supabase.storage.createBucket(BUCKET_NAME, {
      public: true,
      fileSizeLimit: 2 * 1024 * 1024, // 2MB
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    });
    if (error && !error.message?.includes('already exists')) {
      console.error('Failed to create bucket:', error);
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Ensure storage bucket exists
    await ensureBucketExists(supabase);

    const formData = await request.formData();
    const removeFlag = formData.get('remove');

    // Handle avatar removal
    if (removeFlag === 'true') {
      await supabase.storage
        .from('profile-avatars')
        .remove([`${user.id}/avatar.jpg`, `${user.id}/avatar.png`, `${user.id}/avatar.webp`]);

      await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('id', user.id);

      return NextResponse.json({ avatarUrl: null });
    }

    const file = formData.get('avatar') as File;

    if (!file) {
      return NextResponse.json({ error: 'File avatar wajib disertakan' }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Format file harus JPG, PNG, atau WebP' }, { status: 400 });
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ukuran file maksimal 2MB' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const fileName = `${user.id}/avatar.${ext}`;

    // Delete old avatar if exists
    await supabase.storage
      .from('profile-avatars')
      .remove([`${user.id}/avatar.jpg`, `${user.id}/avatar.png`, `${user.id}/avatar.webp`]);

    // Upload new avatar
    const { error: uploadError } = await supabase.storage
      .from('profile-avatars')
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      const hint = uploadError.message?.includes('not found') || uploadError.message?.includes('Bucket')
        ? ' — Jalankan migration SQL di Supabase SQL Editor untuk membuat bucket profile-avatars.'
        : '';
      return NextResponse.json({ error: 'Gagal upload avatar: ' + uploadError.message + hint }, { status: 500 });
    }

    const { data: { publicUrl } } = supabase.storage
      .from('profile-avatars')
      .getPublicUrl(fileName);

    // Add cache-buster to URL
    const avatarUrl = `${publicUrl}?t=${Date.now()}`;

    // Update profile with new avatar URL
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar_url: avatarUrl })
      .eq('id', user.id);

    if (updateError) {
      return NextResponse.json({ error: 'Gagal update profil: ' + updateError.message }, { status: 500 });
    }

    return NextResponse.json({ avatarUrl });
  } catch (error) {
    console.error('Avatar upload error:', error);
    return NextResponse.json({ error: 'Gagal memproses avatar' }, { status: 500 });
  }
}
