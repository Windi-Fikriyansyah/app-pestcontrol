import { NextResponse } from 'next/server';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { createClient } from '@/lib/supabase/server';
import { createR2Client, getR2Config } from '@/lib/r2';

export async function POST(request: Request) {
  try {
    // Pastikan user terautentikasi
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const config = getR2Config();
    if (!config.isConfigured) {
      return NextResponse.json(
        {
          error:
            'Konfigurasi Cloudflare R2 belum lengkap di .env.local (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME).',
        },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'File gambar tidak ditemukan.' }, { status: 400 });
    }

    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'File harus berupa gambar.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const safeName = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9-_]/g, '-')
      .slice(0, 40);
    const key = `articles/${Date.now()}-${safeName || 'image'}.${ext}`;

    const r2 = createR2Client();
    await r2.send(
      new PutObjectCommand({
        Bucket: config.bucketName,
        Key: key,
        Body: buffer,
        ContentType: file.type,
      })
    );

    // Gunakan endpoint proxy internal agar tidak bergantung pada R2_PUBLIC_URL / domain publik Cloudflare
    const url = `/api/r2/image?key=${encodeURIComponent(key)}`;
    return NextResponse.json({ url, key });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal mengunggah gambar ke Cloudflare R2';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
