import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { action, keywords, title, category } = await request.json();
    const apiKey = process.env.OPENAI_API_KEY;
    const categoryContext = category ? ` dengan fokus kategori "${category}"` : '';

    // Action 1: Generate 3 Title Ideas from Keywords
    if (action === 'generate_titles') {
      const keywordList = Array.isArray(keywords) ? keywords.join(', ') : (keywords || 'Pengendalian Hama');

      if (!apiKey || apiKey.trim() === '' || apiKey === 'your-openai-api-key-here') {
        // Fallback title options based on keywords
        return NextResponse.json({
          titles: [
            `7 Tanda Tersembunyi ${keywordList} Mulai Menjadi Masalah Serius (Edukasi)`,
            `Berapa Estimasi Biaya Penanganan Profesional untuk ${keywordList}? (Transaksional)`,
            `Panduan Tuntas Mengatasi & Mencegah Masalah ${keywordList} Hingga ke Akarnya (Panduan Praktis)`,
          ],
        });
      }

      // Call OpenAI API
      const prompt = `Berikan 3 ide judul artikel SEO berbahasa Indonesia tentang pest control / biosecurity${categoryContext} berdasarkan kata kunci berikut: "${keywordList}".
Format output HARUS JSON persis seperti ini:
{
  "titles": [
    "Judul 1 (Edukasi)",
    "Judul 2 (Transaksional)",
    "Judul 3 (Panduan Praktis)"
  ]
}
Hanya kembalikan JSON murni tanpa markdown wrapper atau teks lainnya.`;

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: 'Kamu adalah pakar content creator & copywriter SEO untuk industri pengendalian hama (pest control) profesional.',
            },
            { role: 'user', content: prompt },
          ],
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('OpenAI API Error (titles):', errorData);
        // Fallback gracefully
        return NextResponse.json({
          titles: [
            `7 Tanda Tersembunyi ${keywordList} Mulai Menjadi Masalah Serius (Edukasi)`,
            `Berapa Estimasi Biaya Penanganan Profesional untuk ${keywordList}? (Transaksional)`,
            `Panduan Tuntas Mengatasi & Mencegah Masalah ${keywordList} Hingga ke Akarnya (Panduan Praktis)`,
          ],
          warning: 'OpenAI API key belum aktif atau kuota habis, menggunakan opsi otomatis.',
        });
      }

      const data = await response.json();
      const contentStr = data.choices?.[0]?.message?.content || '{}';
      try {
        const parsed = JSON.parse(contentStr.replace(/```json|```/g, '').trim());
        return NextResponse.json({ titles: parsed.titles || [] });
      } catch {
        return NextResponse.json({
          titles: [
            `7 Tanda Tersembunyi ${keywordList} Mulai Menjadi Masalah Serius (Edukasi)`,
            `Berapa Estimasi Biaya Penanganan Profesional untuk ${keywordList}? (Transaksional)`,
            `Panduan Tuntas Mengatasi & Mencegah Masalah ${keywordList} Hingga ke Akarnya (Panduan Praktis)`,
          ],
        });
      }
    }

    // Action 2: Generate Full Article Content
    if (action === 'generate_article') {
      const selectedTitle = title || 'Panduan Pengendalian Hama Profesional';
      const keywordList = Array.isArray(keywords) ? keywords.join(', ') : (keywords || '');

      if (!apiKey || apiKey.trim() === '' || apiKey === 'your-openai-api-key-here') {
        // Fallback high-quality article content
        const fallbackContent = `${selectedTitle}

Serangan hama di area hunian maupun komersial seringkali terjadi tanpa disadari hingga kerusakan struktural telah mencapai tahap kritis. Keberadaan ${keywordList || 'hama'} dapat mengancam integritas material bangunan, higienitas sanitasi, serta kenyamanan penghuni.

1. Identifikasi Dini & Tanda Kerusakan Awal
Langkah awal yang paling krusial adalah mengenali jejak aktivitas hama. Keberadaan serbuk kayu halus (frass), terowongan tanah (mud tubes) di balik dinding, atau suara gemerisik lembut di waktu malam mengindikasikan adanya koloni aktif yang sedang berkembang pesat di dalam struktur.

2. Faktor Pemicu Kelembaban & Sumber Nutrisi
Hama berkembang biak di area dengan sirkulasi udara minim dan tingkat kelembaban tinggi. Kebocoran pipa tersembunyi, ventilasi atap yang buruk, serta kontak langsung antara tanah basah dengan kayu fondasi merupakan gerbang utama masuknya hama ke dalam properti.

3. Penanganan Terpadu (Integrated Pest Management)
Pemberantasan yang efektif tidak cukup hanya mengandalkan penyemprotan aerosol permukaan. Diperlukan metode injeksi penghalang kimiawi (chemical soil barrier), pengumpanan terarah (targeted baiting matrix), dan isolasi sarang utama guna memutus siklus reproduksi koloni.

Konsultasikan inspeksi komprehensif bersama tim teknisi bersertifikasi untuk memastikan properti Anda terlindungi secara menyeluruh dengan garansi pemantauan berkala.`;

        return NextResponse.json({
          content: fallbackContent,
          isSimulated: true,
          message: 'Artikel dibuat dengan template profesional. Masukkan OPENAI_API_KEY di .env.local untuk menggunakan generator AI langsung dari akun OpenAI Anda.',
        });
      }

      // Call OpenAI API for Full Article
      const prompt = `Tulis sebuah artikel blog edukatif dan berbobot SEO tentang pengendalian hama${categoryContext} dengan judul: "${selectedTitle}".
Kata kunci yang relevan: "${keywordList}".

Format penulisan artikel:
- Judul di baris pertama
- Paragraf pengantar yang tajam, faktual, dan tidak klise (hindari basa-basi generik AI)
- Poin-poin bernomor (1., 2., 3., dst.) dengan subjudul tebal dan penjelasan teknis praktis
- Rekomendasi solusi tindakan dan penanganan profesional (Integrated Pest Management)
- Panjang artikel sekitar 350-500 kata dalam Bahasa Indonesia yang baik dan profesional.

Tulis langsung isi artikel lengkap tanpa metadata atau format markdown JSON.`;

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: 'Kamu adalah jurnalis dan copywriter profesional spesialis industri pest control, biosafety, dan sanitasi properti.',
            },
            { role: 'user', content: prompt },
          ],
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('OpenAI API Error (article):', errorText);
        return NextResponse.json(
          {
            error: 'Gagal memanggil OpenAI API. Silakan periksa kembali OPENAI_API_KEY Anda.',
            details: errorText,
          },
          { status: 500 }
        );
      }

      const data = await response.json();
      const generatedArticle = data.choices?.[0]?.message?.content || '';

      return NextResponse.json({
        content: generatedArticle,
        isSimulated: false,
      });
    }

    return NextResponse.json({ error: 'Aksi tidak dikenal' }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan server';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

