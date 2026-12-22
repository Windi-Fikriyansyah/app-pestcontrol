'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Article, ArticleStats } from '@/types/article';
import {
  Sparkles,
  Plus,
  Trash2,
  Edit3,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  Clock,
  Send,
  Eye,
  MousePointerClick,
  TrendingUp,
  X,
  FileText,
  RefreshCw,
  Bold,
  Italic,
  Underline,
  Link as LinkIcon,
  List,
  AlertCircle,
  MessageSquare,
  Search,
} from 'lucide-react';

function formatMarkdownToHtml(text: string): string {
  if (!text) return '';
  const hasHtmlTags = /<(strong|b|em|i|u|p|br|h[1-6]|ul|ol|li|div)\b/i.test(text);

  let html = text
    // Convert markdown headings (###, ##, #) to bold lines
    .replace(/^#{1,6}\s+(.+)$/gm, '<strong>$1</strong>')
    // Convert **bold** to <strong>bold</strong>
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    // Convert *italic* to <em>italic</em>
    .replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');

  if (!hasHtmlTags) {
    html = html.replace(/\n/g, '<br />');
  }
  return html;
}

const ARTICLE_CATEGORIES = [
  {
    value: 'Residential - Edukasi & Perlindungan Hama Rumah Tinggal',
    label: 'Residential',
    description: 'Edukasi & Perlindungan Hama Rumah Tinggal',
  },
  {
    value: 'Komersial & Industri - Edukasi Hama Gedung, Restoran & Pabrik',
    label: 'Komersial & Industri',
    description: 'Edukasi Hama Gedung, Restoran & Pabrik',
  },
] as const;

export default function ArticleManager() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDbConnected, setIsDbConnected] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states matching user flow
  const [category, setCategory] = useState<string>(ARTICLE_CATEGORIES[0].value);
  const [isPopular, setIsPopular] = useState<boolean>(false);
  const [isTop, setIsTop] = useState<boolean>(false);
  const [isTrending, setIsTrending] = useState<boolean>(false);
  const [keywords, setKeywords] = useState<string[]>(['Rayap', 'Hotel', 'Furniture']);
  const [newKeywordInput, setNewKeywordInput] = useState('');
  const [titleOptions, setTitleOptions] = useState<string[]>([]);
  const [selectedTitle, setSelectedTitle] = useState<string>('');
  const [articleContent, setArticleContent] = useState('');
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [originalImages, setOriginalImages] = useState<string[]>([]);
  const [articleStatus, setArticleStatus] = useState<'draft' | 'scheduled' | 'published'>('draft');

  // Loading states
  const [isGeneratingTitles, setIsGeneratingTitles] = useState(false);
  const [isGeneratingArticle, setIsGeneratingArticle] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  // Schedule modal states
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduledDateTime, setScheduledDateTime] = useState('');

  // Table search state
  const [searchQuery, setSearchQuery] = useState('');

  function toLocalDatetimeInput(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  const fileInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  function setEditorHtml(html: string) {
    setArticleContent(html);
    if (editorRef.current) {
      editorRef.current.innerHTML = html;
    }
  }

  function execFormat(command: string, value?: string) {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
    setArticleContent(editorRef.current.innerHTML);
  }

  const isConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  // Load articles from Supabase
  useEffect(() => {
    async function loadArticles() {
      setLoading(true);
      if (!isConfigured) {
        setApiNotice('Konfigurasi Supabase belum diisi di .env.local. Silakan isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.');
        setArticles([]);
        setIsDbConnected(false);
        setLoading(false);
        return;
      }

      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('articles')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          console.warn('Gagal load articles dari Supabase:', error.message);
          setApiNotice(`Koneksi tabel 'articles' Supabase gagal: ${error.message}. Pastikan tabel & policy RLS di supabase_schema.sql sudah dijalankan.`);
          setArticles([]);
          setIsDbConnected(false);
        } else {
          const loaded = (data as Article[]) || [];
          const now = new Date();
          const dueIds = loaded
            .filter(
              (a) =>
                a.status === 'scheduled' &&
                a.scheduled_at &&
                new Date(a.scheduled_at) <= now
            )
            .map((a) => a.id);

          if (dueIds.length > 0) {
            await supabase
              .from('articles')
              .update({ status: 'published' })
              .in('id', dueIds);
            setArticles(
              loaded.map((a) =>
                dueIds.includes(a.id) ? { ...a, status: 'published' } : a
              )
            );
          } else {
            setArticles(loaded);
          }
          setIsDbConnected(true);
        }
      } catch (err) {
        console.warn('Gagal load articles dari Supabase:', err);
        setApiNotice('Gagal terhubung ke database Supabase.');
        setArticles([]);
        setIsDbConnected(false);
      } finally {
        setLoading(false);
      }
    }

    loadArticles();
  }, [isConfigured]);

  // Auto-publish artikel terjadwal tiap 30 detik saat dashboard terbuka
  useEffect(() => {
    if (!isConfigured) return;

    const interval = setInterval(async () => {
      const now = new Date();
      const dueIds = articles
        .filter(
          (a) =>
            a.status === 'scheduled' &&
            a.scheduled_at &&
            new Date(a.scheduled_at) <= now
        )
        .map((a) => a.id);

      if (dueIds.length === 0) return;

      const supabase = createClient();
      const { error } = await supabase
        .from('articles')
        .update({ status: 'published' })
        .in('id', dueIds);

      if (!error) {
        setArticles((prev) =>
          prev.map((a) =>
            dueIds.includes(a.id) ? { ...a, status: 'published' } : a
          )
        );
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [articles, isConfigured]);

  // Keyword Management
  function handleAddKeyword() {
    const trimmed = newKeywordInput.trim();
    if (trimmed && !keywords.includes(trimmed)) {
      const updated = [...keywords, trimmed];
      setKeywords(updated);
      setNewKeywordInput('');
    }
  }

  function handleRemoveKeyword(indexToRemove: number) {
    setKeywords(keywords.filter((_, idx) => idx !== indexToRemove));
  }

  // AI Step 2: Generate 3 Title Ideas via OpenAI
  async function handleGenerateTitles() {
    setIsGeneratingTitles(true);
    setApiNotice(null);
    try {
      const res = await fetch('/api/generate-article', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_titles',
          keywords,
          category,
        }),
      });
      const data = await res.json();
      if (data.titles && data.titles.length > 0) {
        setTitleOptions(data.titles);
        setSelectedTitle(data.titles[0]);
      }
      if (data.warning) {
        setApiNotice(data.warning);
      }
    } catch (err) {
      console.error('Error generate titles:', err);
    } finally {
      setIsGeneratingTitles(false);
    }
  }

  // AI Step 3: Generate Full Article via OpenAI
  async function handleGenerateArticle() {
    setIsGeneratingArticle(true);
    setApiNotice(null);
    try {
      const res = await fetch('/api/generate-article', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_article',
          title: selectedTitle,
          keywords,
          category,
        }),
      });
      const data = await res.json();
      if (data.content) {
        setEditorHtml(formatMarkdownToHtml(data.content));
        if (data.isSimulated && data.message) {
          setApiNotice(data.message);
        }
      } else if (data.error) {
        setApiNotice(data.error);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menghasilkan artikel';
      setApiNotice(msg);
    } finally {
      setIsGeneratingArticle(false);
    }
  }

  async function deleteImagesFromR2(urls: string[]) {
    if (!urls || urls.length === 0) return;
    try {
      await fetch('/api/r2/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls }),
      });
    } catch (err) {
      console.warn('Gagal menghapus gambar di Cloudflare R2:', err);
    }
  }

  // Manual Image Upload -> Cloudflare R2
  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (uploadedImages.length >= 3) {
      alert('Maksimal 3 gambar yang dapat diunggah.');
      e.target.value = '';
      return;
    }

    const file = files[0];
    e.target.value = '';
    setIsUploadingImage(true);
    setApiNotice(null);

    try {
      const form = new FormData();
      form.append('file', file);

      const res = await fetch('/api/r2/upload', {
        method: 'POST',
        body: form,
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengunggah gambar ke Cloudflare R2');
      }

      if (data.url) {
        setUploadedImages((prev) => [...prev, data.url].slice(0, 3));
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunggah gambar';
      alert(msg);
    } finally {
      setIsUploadingImage(false);
    }
  }

  async function handleRemoveImage(indexToRemove: number) {
    const targetUrl = uploadedImages[indexToRemove];
    setUploadedImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));

    // Jika gambar baru diunggah di sesi ini (belum disimpan ke DB), langsung hapus dari R2
    if (targetUrl && !originalImages.includes(targetUrl)) {
      await deleteImagesFromR2([targetUrl]);
    }
  }

  function handleOpenScheduleModal() {
    if (!selectedTitle || !articleContent) {
      alert('Judul dan isi artikel harus terisi sebelum dijadwalkan.');
      return;
    }

    const editingArticle = editingId
      ? articles.find((a) => a.id === editingId)
      : null;

    if (editingArticle?.scheduled_at) {
      setScheduledDateTime(toLocalDatetimeInput(new Date(editingArticle.scheduled_at)));
    } else {
      const defaultDate = new Date(Date.now() + 3600 * 1000);
      setScheduledDateTime(toLocalDatetimeInput(defaultDate));
    }
    setShowScheduleModal(true);
  }

  // Save (Create or Update) Article to Supabase
  async function handleSaveArticle(
    statusToSave: 'draft' | 'scheduled' | 'published',
    customScheduledAt?: string | null
  ) {
    if (!selectedTitle || !articleContent) {
      alert('Judul dan isi artikel harus terisi sebelum disimpan.');
      return;
    }

    if (statusToSave === 'scheduled' && !customScheduledAt) {
      alert('Silakan pilih tanggal dan jam publish terlebih dahulu.');
      return;
    }

    setIsSaving(true);
    const articlePayload = {
      title: selectedTitle,
      category,
      keywords,
      content: articleContent,
      images: uploadedImages,
      status: statusToSave,
      scheduled_at: statusToSave === 'scheduled' ? customScheduledAt : null,
      is_popular: isPopular,
      is_top: isTop,
      is_trending: isTrending,
    };

    if (isConfigured) {
      try {
        const supabase = createClient();
        if (editingId) {
          // Update existing
          const { error } = await supabase
            .from('articles')
            .update(articlePayload)
            .eq('id', editingId);

          if (error) throw error;

          // Hapus gambar lama di Cloudflare R2 yang tidak lagi dipakai
          const removedOldImages = originalImages.filter(
            (oldUrl) => !uploadedImages.includes(oldUrl)
          );
          if (removedOldImages.length > 0) {
            await deleteImagesFromR2(removedOldImages);
          }

          setArticles((prev) =>
            prev.map((item) => (item.id === editingId ? { ...item, ...articlePayload } : item))
          );
          setIsDbConnected(true);
          alert('Artikel berhasil diperbarui di database!');
        } else {
          // Insert new
          const { data, error } = await supabase
            .from('articles')
            .insert([
              {
                ...articlePayload,
                views: 0,
                cta_clicks: 0,
              },
            ])
            .select();

          if (error) throw error;
          if (data && data.length > 0) {
            setArticles((prev) => [data[0] as Article, ...prev]);
          }
          setIsDbConnected(true);
          alert('Artikel baru berhasil dibuat dan disimpan di database!');
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan artikel';
        alert('Database Error: ' + msg);
        setIsSaving(false);
        return;
      }
    } else {
      alert('Konfigurasi Supabase di .env.local belum diisi. Data tidak dapat disimpan ke database.');
      setIsSaving(false);
      return;
    }

    // Reset form after save
    setEditingId(null);
    setCategory(ARTICLE_CATEGORIES[0].value);
    setIsPopular(false);
    setIsTop(false);
    setIsTrending(false);
    setSelectedTitle('');
    setTitleOptions([]);
    setEditorHtml('');
    setUploadedImages([]);
    setOriginalImages([]);
    setIsSaving(false);
  }

  // Edit action from DataTable
  function handleEditClick(article: Article) {
    setEditingId(article.id);
    setCategory(article.category || ARTICLE_CATEGORIES[0].value);
    setIsPopular(Boolean(article.is_popular));
    setIsTop(Boolean(article.is_top));
    setIsTrending(Boolean(article.is_trending));
    setSelectedTitle(article.title);
    setKeywords(article.keywords || ['Rayap']);
    setEditorHtml(formatMarkdownToHtml(article.content));
    const imgs = article.images || [];
    setUploadedImages(imgs);
    setOriginalImages(imgs);
    setArticleStatus(article.status);

    // Scroll to form smoothly
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Delete action from DataTable
  async function handleDeleteClick(id: string) {
    if (!confirm('Apakah Anda yakin ingin menghapus artikel ini?')) return;

    if (!isConfigured) {
      alert('Konfigurasi Supabase di .env.local belum diisi.');
      return;
    }

    const targetArticle = articles.find((item) => item.id === id);

    try {
      const supabase = createClient();
      const { error } = await supabase.from('articles').delete().eq('id', id);
      if (error) throw error;

      // Hapus semua gambar artikel dari Cloudflare R2
      if (targetArticle?.images && targetArticle.images.length > 0) {
        await deleteImagesFromR2(targetArticle.images);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menghapus dari database';
      alert('Database Error: ' + msg);
      return;
    }

    setArticles((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setEditorHtml('');
      setUploadedImages([]);
      setOriginalImages([]);
    }
  }

  // Calculate statistics
  const totalViews = articles.reduce((acc, curr) => acc + (curr.views || 0), 0);
  const totalCta = articles.reduce((acc, curr) => acc + (curr.cta_clicks || 0), 0);
  const conversionRate = totalViews > 0 ? ((totalCta / totalViews) * 100).toFixed(1) + '%' : '0.0%';

  // Filtered articles for DataTable search
  const filteredArticles = articles.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      (item.category || '').toLowerCase().includes(q) ||
      item.status.toLowerCase().includes(q) ||
      (item.keywords || []).some((k) => k.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans">
      {/* VECOS Top Subheader */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-3">
          <div className="px-2.5 py-1 bg-red-600 text-white font-mono font-bold text-xs rounded tracking-wider uppercase">
            VECOS
          </div>
          <h1 className="text-base font-semibold text-slate-900 tracking-tight">
            Article Dashboard & AI Generator
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {editingId ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Mode Edit: {editingId}
              </span>
              <button
                onClick={async () => {
                  const unsavedNewImages = uploadedImages.filter(
                    (url) => !originalImages.includes(url)
                  );
                  if (unsavedNewImages.length > 0) {
                    await deleteImagesFromR2(unsavedNewImages);
                  }
                  setEditingId(null);
                  setCategory(ARTICLE_CATEGORIES[0].value);
                  setIsPopular(false);
                  setIsTop(false);
                  setIsTrending(false);
                  setSelectedTitle('');
                  setTitleOptions([]);
                  setEditorHtml('');
                  setUploadedImages([]);
                  setOriginalImages([]);
                }}
                className="text-xs text-slate-600 hover:text-slate-900 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 cursor-pointer"
              >
                Batal Edit
              </button>
            </div>
          ) : (
            <span className="text-[11px] font-mono text-slate-500">
              INTEGRATED OPENAI API • V3
            </span>
          )}
        </div>
      </div>

      {/* Notice Banner */}
      {apiNotice && (
        <div className="p-3.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">{apiNotice}</div>
        </div>
      )}

      {/* ======================================================= */}
      {/* KATEGORI ARTIKEL */}
      {/* ======================================================= */}
      <div className="p-4 rounded-lg bg-white border border-slate-200 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-800 uppercase tracking-wide">
            Kategori Artikel
          </label>
          <span className="text-[11px] text-slate-500 font-mono">Target Segmen</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ARTICLE_CATEGORIES.map((cat) => (
            <label
              key={cat.value}
              className={`flex items-start gap-3 p-3 rounded border transition-colors cursor-pointer text-xs ${category === cat.value
                ? 'bg-red-50/70 border-red-400 text-slate-900 shadow-xs'
                : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
            >
              <input
                type="radio"
                name="article_category"
                value={cat.value}
                checked={category === cat.value}
                onChange={() => setCategory(cat.value)}
                className="mt-0.5 accent-red-600 cursor-pointer"
              />
              <div>
                <div className="font-semibold text-slate-900">{cat.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{cat.description}</div>
              </div>
            </label>
          ))}
        </div>

        {/* Checklist: Artikel Populer & Top Artikel */}
        <div className="pt-2.5 border-t border-slate-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-700 uppercase tracking-wide">
              Penempatan Artikel Unggulan
            </span>
            <span className="text-[10px] text-slate-400 font-mono">Opsional</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label
              className={`flex items-center gap-3 p-3 rounded border transition-colors cursor-pointer text-xs ${isPopular
                ? 'bg-amber-50/70 border-amber-400 text-slate-900 shadow-xs'
                : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
            >
              <input
                type="checkbox"
                checked={isPopular}
                onChange={(e) => setIsPopular(e.target.checked)}
                className="w-4 h-4 rounded accent-amber-600 cursor-pointer"
              />
              <div>
                <div className="font-semibold text-slate-900">Artikel Populer</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Tampilkan di daftar Artikel Populer
                </div>
              </div>
            </label>

            <label
              className={`flex items-center gap-3 p-3 rounded border transition-colors cursor-pointer text-xs ${isTop
                ? 'bg-emerald-50/70 border-emerald-400 text-slate-900 shadow-xs'
                : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
            >
              <input
                type="checkbox"
                checked={isTop}
                onChange={(e) => setIsTop(e.target.checked)}
                className="w-4 h-4 rounded accent-emerald-600 cursor-pointer"
              />
              <div>
                <div className="font-semibold text-slate-900">Top Artikel</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Tampilkan sebagai Top Artikel utama
                </div>
              </div>
            </label>

            <label
              className={`flex items-center gap-3 p-3 rounded border transition-colors cursor-pointer text-xs ${
                isTrending
                  ? 'bg-sky-50/70 border-sky-400 text-slate-900 shadow-xs'
                  : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              }`}
            >
              <input
                type="checkbox"
                checked={isTrending}
                onChange={(e) => setIsTrending(e.target.checked)}
                className="w-4 h-4 rounded accent-sky-600 cursor-pointer"
              />
              <div>
                <div className="font-semibold text-slate-900">Now Trending</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Tampilkan di daftar Now Trending
                </div>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* ======================================================= */}
      {/* STEP 1: MASUKAN KATA KUNCI */}
      {/* ======================================================= */}
      <div className="p-4 rounded-lg bg-white border border-slate-200 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-800 uppercase tracking-wide">
            Langkah 1: Masukan Kata Kunci
          </label>
          <span className="text-[11px] text-slate-500 font-mono">Kata Kunci Utama</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-md">
          {keywords.map((kw, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-sky-100 text-sky-800 border border-sky-200 text-xs font-medium"
            >
              <span>{kw}</span>
              <button
                type="button"
                onClick={() => handleRemoveKeyword(idx)}
                className="hover:text-red-600 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}

          <div className="flex items-center gap-1 min-w-[140px] flex-1">
            <input
              type="text"
              placeholder="Ketik kata kunci lalu enter..."
              value={newKeywordInput}
              onChange={(e) => setNewKeywordInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddKeyword();
                }
              }}
              className="w-full text-xs bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddKeyword}
              className="p-1 rounded bg-white hover:bg-slate-200 border border-slate-200 text-slate-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ======================================================= */}
      {/* STEP 2: PILIH IDE JUDUL (3 OPSI) */}
      {/* ======================================================= */}
      <div className="p-4 rounded-lg bg-white border border-slate-200 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-800 uppercase tracking-wide">
            Langkah 2: Pilih Ide Judul (3 Opsi)
          </label>
          <button
            type="button"
            onClick={handleGenerateTitles}
            disabled={isGeneratingTitles || keywords.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-mono cursor-pointer disabled:opacity-50 transition-colors"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isGeneratingTitles ? 'animate-spin text-amber-600' : 'text-amber-600'}`} />
            <span>{isGeneratingTitles ? 'Meracik 3 ide judul...' : 'Dapatkan 3 Ide Judul (AI)'}</span>
          </button>
        </div>

        {titleOptions.length === 0 ? (
          <div className="py-7 px-4 rounded-md border border-dashed border-slate-300 bg-slate-50 text-center space-y-2">
            <Sparkles className="w-5 h-5 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-700 font-medium">Belum ada opsi ide judul</p>
            <p className="text-[11px] text-slate-500 max-w-md mx-auto leading-relaxed">
              Masukkan kata kunci di <span className="text-slate-700 font-medium">Langkah 1</span> di atas, kemudian klik tombol{' '}
              <span className="text-amber-700 font-mono font-medium">&quot;Dapatkan 3 Ide Judul (AI)&quot;</span> untuk menghasilkan 3 alternatif judul artikel.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {titleOptions.map((title, idx) => (
              <label
                key={idx}
                className={`flex items-start gap-3 p-3 rounded border transition-colors cursor-pointer text-xs ${selectedTitle === title
                  ? 'bg-red-50/70 border-red-400 text-slate-900 shadow-xs'
                  : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                  }`}
              >
                <input
                  type="radio"
                  name="title_choice"
                  value={title}
                  checked={selectedTitle === title}
                  onChange={() => setSelectedTitle(title)}
                  className="mt-0.5 accent-red-600 cursor-pointer"
                />
                <span className="leading-relaxed font-medium">
                  <span className="font-mono text-slate-400 mr-1.5">Option {idx + 1}:</span>
                  {title}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* ======================================================= */}
      {/* STEP 3: EKSEKUSI "BUAT ARTIKEL" */}
      {/* ======================================================= */}
      <div className="p-4 rounded-lg bg-white border border-slate-200 space-y-2 shadow-xs">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
            Langkah 3: Eksekusi
          </label>
          {selectedTitle ? (
            <span className="text-[11px] font-mono text-emerald-700 truncate max-w-md">
              Judul terpilih: {selectedTitle}
            </span>
          ) : (
            <span className="text-[11px] font-mono text-slate-400">
              Pilih salah satu judul di Langkah 2
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleGenerateArticle}
          disabled={isGeneratingArticle || !selectedTitle}
          title={!selectedTitle ? 'Silakan pilih judul di Langkah 2 terlebih dahulu' : 'Eksekusi pembuatan artikel'}
          className="w-full py-3 px-4 rounded bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isGeneratingArticle ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>OpenAI sedang menyusun isi artikel...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Buat Artikel</span>
            </>
          )}
        </button>
      </div>

      {/* ======================================================= */}
      {/* UNGGAH GAMBAR SESUAI HEADLINE (MAKS. 3) */}
      {/* ======================================================= */}
      <div className="p-4 rounded-lg bg-white border border-slate-200 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-800 uppercase tracking-wide">
            Unggah Gambar Sesuai Headline (Maks. 3)
          </label>
          <span className="text-[11px] text-slate-500 font-mono">
            {uploadedImages.length} / 3 Foto
          </span>
        </div>

        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImageUpload}
          accept="image/*"
          className="hidden"
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Thumbnails of uploaded images */}
          {uploadedImages.map((imgUrl, idx) => (
            <div
              key={idx}
              className="relative aspect-video rounded-md overflow-hidden border border-slate-200 group bg-slate-100"
            >
              <img
                src={imgUrl}
                alt={`Headline image ${idx + 1}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (target.dataset.fallbackApplied) return;
                  target.dataset.fallbackApplied = 'true';
                  target.src = `/api/r2/image?url=${encodeURIComponent(imgUrl)}`;
                }}
              />
              <button
                type="button"
                onClick={() => handleRemoveImage(idx)}
                className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded bg-red-600 hover:bg-red-700 text-white text-[10px] font-mono flex items-center gap-1 cursor-pointer shadow"
              >
                <span>Hapus</span>
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
          ))}

          {/* Upload Button */}
          {uploadedImages.length < 3 && (
            <button
              type="button"
              disabled={isUploadingImage}
              onClick={() => fileInputRef.current?.click()}
              className="aspect-video rounded-md border border-dashed border-slate-300 hover:border-slate-500 bg-slate-50 hover:bg-slate-100 flex flex-col items-center justify-center gap-1.5 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUploadingImage ? (
                <>
                  <div className="w-5 h-5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-mono text-emerald-700">Mengunggah ke R2...</span>
                </>
              ) : (
                <>
                  <Plus className="w-5 h-5 text-slate-400" />
                  <span className="text-xs font-medium">Unggah Foto</span>
                </>
              )}
            </button>
          )}

          {/* Rekomendasi Gambar button */}
          <button
            type="button"
            onClick={() => {
              if (uploadedImages.length < 3) {
                setUploadedImages((prev) => [
                  ...prev,
                  'https://images.unsplash.com/photo-1584634731339-252c581abfc5?w=500&auto=format&fit=crop&q=60',
                ].slice(0, 3));
              }
            }}
            className="aspect-video rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer text-center px-2"
          >
            <ImageIcon className="w-4 h-4" />
            <span className="text-xs">Rekomendasi Gambar</span>
          </button>
        </div>
      </div>

      {/* ======================================================= */}
      {/* EDITOR ISI ARTIKEL & AKSI DRAFT / JADWALKAN / PUBLISH */}
      {/* ======================================================= */}
      <div className="rounded-lg bg-white border border-slate-200 overflow-hidden shadow-xs">
        {/* Editor Toolbar */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-slate-600">
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => execFormat('bold')}
              title="Bold"
              className="p-1 hover:text-slate-900 hover:bg-slate-200 rounded cursor-pointer transition-colors"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => execFormat('italic')}
              title="Italic"
              className="p-1 hover:text-slate-900 hover:bg-slate-200 rounded cursor-pointer transition-colors"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => execFormat('underline')}
              title="Underline"
              className="p-1 hover:text-slate-900 hover:bg-slate-200 rounded cursor-pointer transition-colors"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={() => {
                const url = prompt('Masukkan URL link:');
                if (url) execFormat('createLink', url);
              }}
              title="Link"
              className="p-1 hover:text-slate-900 hover:bg-slate-200 rounded cursor-pointer transition-colors"
            >
              <LinkIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => execFormat('insertUnorderedList')}
              title="List"
              className="p-1 hover:text-slate-900 hover:bg-slate-200 rounded cursor-pointer transition-colors"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            {articleContent.replace(/<[^>]*>/g, '').length} Karakter
          </span>
        </div>

        {/* Rich Text Editor Area */}
        <div className="p-4 relative bg-white">
          {!articleContent && (
            <div className="pointer-events-none absolute top-4 left-4 right-4 text-xs sm:text-sm text-slate-400 leading-relaxed">
              Isi artikel akan otomatis muncul di sini setelah Anda mengklik &apos;Buat Artikel&apos; di atas. Anda juga dapat mengeditnya secara bebas...
            </div>
          )}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={(e) => setArticleContent(e.currentTarget.innerHTML)}
            className="w-full min-h-[240px] max-h-[500px] overflow-y-auto bg-transparent text-slate-900 text-xs sm:text-sm leading-relaxed focus:outline-none font-sans [&_strong]:font-bold [&_strong]:text-slate-950 [&_ul]:list-disc [&_ul]:pl-5"
          />

          {/* WhatsApp Floating Indicator */}
          <div className="absolute right-6 bottom-4 p-2 rounded-full bg-emerald-600 text-white shadow-md flex items-center justify-center hover:scale-105 transition-transform cursor-pointer" title="Preview Tombol CTA WhatsApp">
            <MessageSquare className="w-4 h-4" />
          </div>
        </div>

        {/* Action Buttons: Draft, Jadwalkan, Publish */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 text-xs font-medium">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSaveArticle('draft')}
            className="px-4 py-2 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 cursor-pointer transition-colors disabled:opacity-50"
          >
            Draft
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleOpenScheduleModal}
            className="px-4 py-2 rounded bg-sky-600 hover:bg-sky-700 text-white cursor-pointer transition-colors disabled:opacity-50"
          >
            Jadwalkan
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSaveArticle('published')}
            className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer transition-colors disabled:opacity-50"
          >
            {isSaving ? 'Menyimpan...' : 'Publish'}
          </button>
        </div>
      </div>

      {/* ======================================================= */}
      {/* LAPORAN STATISTIK & KLIK CTA */}
      {/* ======================================================= */}
      <div className="p-5 rounded-lg bg-white border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-800 uppercase tracking-wide">
            Laporan Statistik & Klik CTA
          </h2>
          <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              Pengunjung Artikel
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Klik CTA
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="p-3 rounded bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-mono text-slate-500 uppercase">Total Pembaca</span>
            <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 mt-1">
              {totalViews.toLocaleString('id-ID')}
            </div>
          </div>

          <div className="p-3 rounded bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-mono text-slate-500 uppercase">Klik CTA (WhatsApp)</span>
            <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-600 mt-1">
              {totalCta.toLocaleString('id-ID')}
            </div>
          </div>

          <div className="p-3 rounded bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-mono text-slate-500 uppercase">Rasio Konversi</span>
            <div className="text-xl sm:text-2xl font-bold font-mono text-sky-600 mt-1">
              {conversionRate}
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================= */}
      {/* DATATABLE ARTIKEL (CRUD) */}
      {/* ======================================================= */}
      <div className="rounded-lg bg-white border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-red-600" />
            <h3 className="text-xs font-semibold text-slate-800 uppercase tracking-wider font-mono">
              Database Artikel & Konten SEO
            </h3>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Cari judul, kategori, kata kunci..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Hapus pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <span className="text-[11px] font-mono text-slate-500 shrink-0">
              {searchQuery.trim()
                ? `${filteredArticles.length} / ${articles.length} Rekaman`
                : `${articles.length} Rekaman`}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-mono text-[11px] uppercase">
              <tr>
                <th className="py-3 px-4">Judul Artikel</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">View</th>
                <th className="py-3 px-4 text-right">Klik CTA</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 font-mono">
                    Memuat data artikel dari Supabase...
                  </td>
                </tr>
              ) : filteredArticles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 font-mono">
                    {searchQuery.trim()
                      ? `Tidak ada artikel yang cocok dengan pencarian "${searchQuery}".`
                      : 'Belum ada artikel. Silakan buat artikel pertama menggunakan wizard di atas.'}
                  </td>
                </tr>
              ) : (
                filteredArticles.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    {/* Title & keywords */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900 line-clamp-1">{item.title}</div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {item.category && (
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-red-50 text-red-700 border border-red-200">
                            {item.category.split(' - ')[0]}
                          </span>
                        )}
                        {item.is_top && (
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            TOP ARTIKEL
                          </span>
                        )}
                        {item.is_popular && (
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200">
                            POPULER
                          </span>
                        )}
                        {item.is_trending && (
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-sky-50 text-sky-700 border border-sky-200">
                            NOW TRENDING
                          </span>
                        )}
                        {item.keywords?.map((k, i) => (
                          <span
                            key={i}
                            className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200"
                          >
                            #{k}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono uppercase ${item.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : item.status === 'scheduled'
                            ? 'bg-sky-50 text-sky-700 border border-sky-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                      >
                        {item.status}
                      </span>
                      {item.status === 'scheduled' && item.scheduled_at && (
                        <div className="text-[10px] font-mono text-slate-500 mt-1">
                          {new Date(item.scheduled_at).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      )}
                    </td>

                    {/* Views */}
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700">
                      {(item.views || 0).toLocaleString('id-ID')}
                    </td>

                    {/* CTA Clicks */}
                    <td className="py-3.5 px-4 text-right font-mono text-emerald-600">
                      {(item.cta_clicks || 0).toLocaleString('id-ID')}
                    </td>

                    {/* Actions: Edit & Hapus */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEditClick(item)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-mono transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3 text-sky-600" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(item.id)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 text-xs font-mono border border-red-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3 text-red-600" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================= */}
      {/* MODAL: JADWALKAN PUBLISH ARTIKEL */}
      {/* ======================================================= */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-md rounded-lg shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-sky-600" />
                <h2 className="text-sm font-semibold text-slate-900">Jadwalkan Publish Artikel</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!scheduledDateTime) return;
                const isoTime = new Date(scheduledDateTime).toISOString();
                setShowScheduleModal(false);
                await handleSaveArticle('scheduled', isoTime);
              }}
              className="p-5 space-y-4 text-xs"
            >
              <div>
                <p className="text-slate-600 mb-2 leading-relaxed">
                  Pilih tanggal dan jam kapan artikel ini akan otomatis berstatus{' '}
                  <span className="text-emerald-700 font-mono font-medium">published</span>:
                </p>
                <label className="block text-slate-600 font-mono text-[11px] uppercase mb-1.5">
                  Tanggal & Jam Publish
                </label>
                <input
                  type="datetime-local"
                  required
                  value={scheduledDateTime}
                  onChange={(e) => setScheduledDateTime(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-sky-600 font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !scheduledDateTime}
                  className="px-4 py-1.5 rounded bg-sky-600 hover:bg-sky-700 text-white font-medium font-mono text-xs cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? 'Menyimpan...' : 'Simpan Jadwal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

