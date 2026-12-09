-- Skema Tabel Supabase untuk Pest Control Dashboard
-- Jalankan query ini di SQL Editor dashboard Supabase Anda.

-- ==========================================
-- 1. Tabel Inspeksi Hama
-- ==========================================
create table if not exists public.inspections (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  location text not null,
  target_pest text not null,
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  status text not null check (status in ('pending', 'in_progress', 'completed')),
  technician_name text not null,
  treatment_type text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.inspections enable row level security;

drop policy if exists "Authenticated users can read inspections" on public.inspections;
create policy "Authenticated users can read inspections"
  on public.inspections for select to authenticated using (true);

drop policy if exists "Authenticated users can insert inspections" on public.inspections;
create policy "Authenticated users can insert inspections"
  on public.inspections for insert to authenticated with check (true);

-- ==========================================
-- 2. Tabel Artikel (Content SEO & AI Generator)
-- ==========================================
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text default 'Residential - Edukasi & Perlindungan Hama Rumah Tinggal',
  keywords text[] default '{}',
  content text not null,
  images text[] default '{}',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  scheduled_at timestamp with time zone,
  is_popular boolean default false,
  is_top boolean default false,
  is_trending boolean default false,
  views integer default 0,
  cta_clicks integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.articles enable row level security;

drop policy if exists "Authenticated users can read articles" on public.articles;
create policy "Authenticated users can read articles"
  on public.articles for select to authenticated using (true);

drop policy if exists "Authenticated users can insert articles" on public.articles;
create policy "Authenticated users can insert articles"
  on public.articles for insert to authenticated with check (true);

drop policy if exists "Authenticated users can update articles" on public.articles;
create policy "Authenticated users can update articles"
  on public.articles for update to authenticated using (true);

drop policy if exists "Authenticated users can delete articles" on public.articles;
create policy "Authenticated users can delete articles"
  on public.articles for delete to authenticated using (true);

-- Grant izin akses tabel ke role authenticated
grant usage on schema public to anon, authenticated;
grant select, insert on table public.inspections to authenticated;
grant select, insert, update, delete on table public.articles to authenticated;

-- Tambahkan kolom scheduled_at jika tabel articles sudah ada sebelumnya
alter table public.articles add column if not exists scheduled_at timestamp with time zone;

-- Tambahkan kolom category jika tabel articles sudah ada sebelumnya
alter table public.articles add column if not exists category text default 'Residential - Edukasi & Perlindungan Hama Rumah Tinggal';

-- Tambahkan kolom is_popular, is_top, dan is_trending jika tabel articles sudah ada sebelumnya
alter table public.articles add column if not exists is_popular boolean default false;
alter table public.articles add column if not exists is_top boolean default false;
alter table public.articles add column if not exists is_trending boolean default false;

-- ==========================================
-- 3. Auto-Publish Artikel Terjadwal (pg_cron - Opsional)
-- Aktifkan extension pg_cron di Dashboard Supabase -> Database -> Extensions,
-- lalu jalankan query di bawah ini agar status otomatis berubah ke 'published' tiap menit:
-- ==========================================
-- select cron.schedule(
--   'auto-publish-scheduled-articles',
--   '* * * * *',
--   $$update public.articles set status = 'published' where status = 'scheduled' and scheduled_at <= now();$$
-- );
