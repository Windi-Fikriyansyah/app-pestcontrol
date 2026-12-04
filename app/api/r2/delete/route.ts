import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { deleteR2ImagesByUrls } from '@/lib/r2';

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

    const body = await request.json();
    const urls: string[] = Array.isArray(body?.urls) ? body.urls : [];

    if (urls.length === 0) {
      return NextResponse.json({ deleted: 0 });
    }

    const deleted = await deleteR2ImagesByUrls(urls);
    return NextResponse.json({ deleted });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Gagal menghapus gambar dari Cloudflare R2';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
