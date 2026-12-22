import { NextResponse } from 'next/server';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { createR2Client, extractR2KeyFromUrl, getR2Config } from '@/lib/r2';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const urlParam = searchParams.get('url') || '';
    const keyParam = searchParams.get('key') || '';

    const config = getR2Config();
    if (!config.isConfigured) {
      return NextResponse.json({ error: 'R2 belum dikonfigurasi' }, { status: 500 });
    }

    const key = keyParam || extractR2KeyFromUrl(urlParam, config.publicUrl);
    if (!key || !key.startsWith('articles/')) {
      return NextResponse.json({ error: 'Key gambar tidak valid' }, { status: 400 });
    }

    const r2 = createR2Client();
    const object = await r2.send(
      new GetObjectCommand({
        Bucket: config.bucketName,
        Key: key,
      })
    );

    if (!object.Body) {
      return NextResponse.json({ error: 'Gambar tidak ditemukan' }, { status: 404 });
    }

    const bytes = await object.Body.transformToByteArray();
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        'Content-Type': object.ContentType || 'image/jpeg',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal memuat gambar dari R2';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

