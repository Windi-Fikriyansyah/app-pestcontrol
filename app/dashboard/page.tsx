'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { PestInspection, DashboardStats } from '@/types/pest';
import ArticleManager from '@/components/ArticleManager';
import ChangePasswordForm from '@/components/ChangePasswordForm';
import {
  ShieldAlert,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Bug,
  MapPin,
  User,
  Database,
  Code2,
  X,
  FileSpreadsheet,
  LayoutDashboard,
  CalendarDays,
  FlaskConical,
  BookOpen,
  Menu,
  ChevronRight,
  ShieldCheck,
  Newspaper,
  Sparkles,
  KeyRound,
} from 'lucide-react';

type ActiveMenu = 'overview' | 'articles' | 'password' | 'treatments' | 'critical' | 'chemicals' | 'sop' | 'database';

export default function DashboardPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [inspections, setInspections] = useState<PestInspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDbConnected, setIsDbConnected] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed'>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [showSqlGuide, setShowSqlGuide] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Sidebar States
  const [activeMenu, setActiveMenu] = useState<ActiveMenu>('articles');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    client_name: '',
    location: '',
    target_pest: '',
    severity: 'medium' as PestInspection['severity'],
    status: 'pending' as PestInspection['status'],
    technician_name: '',
    treatment_type: '',
  });

  const isConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  // Load User & Inspections
  const fetchData = useCallback(async () => {
    setIsRefreshing(true);

    if (!isConfigured) {
      setUserEmail(null);
      setInspections([]);
      setIsDbConnected(false);
      setLoading(false);
      setIsRefreshing(false);
      return;
    }

    try {
      const supabase = createClient();

      // Check User Auth
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.push('/login');
        return;
      }
      setUserEmail(user.email || 'Authenticated Operator');

      // Fetch from Supabase Database
      const { data, error } = await supabase
        .from('inspections')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Gagal memuat tabel inspections dari Supabase:', error.message);
        setIsDbConnected(false);
        setInspections([]);
      } else if (data && data.length > 0) {
        setIsDbConnected(true);
        setInspections(data as PestInspection[]);
      } else {
        setIsDbConnected(true);
        setInspections([]);
      }
    } catch (err) {
      console.error('Database connection error:', err);
      setIsDbConnected(false);
      setInspections([]);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [isConfigured, router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle Logout
  async function handleLogout() {
    if (isConfigured) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    router.push('/login');
    router.refresh();
  }

  // Handle Create New Inspection
  async function handleCreateInspection(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    if (isConfigured && isDbConnected) {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('inspections')
          .insert([formData])
          .select();

        if (error) {
          alert('Gagal menyimpan ke database Supabase: ' + error.message);
        } else if (data && data.length > 0) {
          setInspections((prev) => [data[0] as PestInspection, ...prev]);
          setShowModal(false);
          resetForm();
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Terjadi kegagalan';
        alert('Error: ' + message);
      }
    } else {
      const newRecord: PestInspection = {
        id: 'local-' + Date.now(),
        ...formData,
        created_at: new Date().toISOString(),
      };
      setInspections((prev) => [newRecord, ...prev]);
      setShowModal(false);
      resetForm();
    }
    setSubmitting(false);
  }

  function resetForm() {
    setFormData({
      client_name: '',
      location: '',
      target_pest: '',
      severity: 'medium',
      status: 'pending',
      technician_name: '',
      treatment_type: '',
    });
  }

  // Handle Menu Navigation Action
  function handleSelectMenu(menu: ActiveMenu) {
    setActiveMenu(menu);
    setIsSidebarOpen(false);

    if (menu === 'overview') {
      setStatusFilter('all');
      setSeverityFilter('all');
    } else if (menu === 'treatments') {
      setStatusFilter('in_progress');
      setSeverityFilter('all');
    } else if (menu === 'critical') {
      setSeverityFilter('critical');
      setStatusFilter('all');
    } else if (menu === 'database') {
      setShowSqlGuide(true);
    }
  }

  // Calculate Metrics
  const stats: DashboardStats = {
    totalInspections: inspections.length,
    activeTreatments: inspections.filter((i) => i.status === 'in_progress').length,
    criticalAlerts: inspections.filter((i) => i.severity === 'critical').length,
    completedJobs: inspections.filter((i) => i.status === 'completed').length,
  };

  // Filtered Inspections
  const filteredData = inspections.filter((item) => {
    const matchesSearch =
      item.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.target_pest.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.technician_name.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesSeverity = severityFilter === 'all' || item.severity === severityFilter;

    return matchesSearch && matchesStatus && matchesSeverity;
  });

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans selection:bg-emerald-100 selection:text-emerald-900 overflow-hidden">
      {/* Mobile Sidebar Backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* ======================================================== */}
      {/* SIDEBAR NAVIGATION */}
      {/* ======================================================== */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ease-in-out md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        {/* Top: Brand & System Header */}
        <div>
          <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-xs tracking-tight text-slate-900 uppercase">PESTCONTROL</span>
                  <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    v2.4
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 font-mono tracking-wider">
                  BIOSECURITY CONSOLE
                </p>
              </div>
            </div>

            {/* Mobile Close Button */}
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="md:hidden text-slate-500 hover:text-slate-900 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Section */}
          <div className="p-3 space-y-6 overflow-y-auto">
            {/* Group 1: Content & SEO Generator */}
            <div>
              <div className="px-3 mb-2 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Pemasaran & Konten
              </div>
              <nav className="space-y-1">
                <button
                  onClick={() => handleSelectMenu('articles')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs transition-colors cursor-pointer ${activeMenu === 'articles'
                    ? 'bg-red-50 text-red-700 font-medium border-l-2 border-red-600 pl-2.5'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Newspaper className="w-4 h-4 shrink-0" />
                    <span>Artikel & SEO</span>
                  </div>
                  <span className="flex items-center gap-1 text-[9px] font-mono px-1.5 py-0.5 rounded bg-red-100 text-red-700 border border-red-200">
                    <Sparkles className="w-2.5 h-2.5" />
                    AI
                  </span>
                </button>
              </nav>
            </div>

            {/* Group 2: Pengaturan Akun */}
            <div>
              <div className="px-3 mb-2 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Pengaturan Akun
              </div>
              <nav className="space-y-1">
                <button
                  onClick={() => handleSelectMenu('password')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs transition-colors cursor-pointer ${activeMenu === 'password'
                    ? 'bg-emerald-50 text-emerald-700 font-medium border-l-2 border-emerald-600 pl-2.5'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                >
                  <div className="flex items-center gap-2.5">
                    <KeyRound className="w-4 h-4 shrink-0" />
                    <span>Ubah Password</span>
                  </div>
                </button>
              </nav>
            </div>
          </div>
        </div>

        {/* Bottom: Operator Capsule & Logout */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/70">
          {/* User Info Capsule */}
          <div className="p-2.5 rounded bg-white border border-slate-200 mb-2">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 font-mono text-xs">
                <User className="w-3.5 h-3.5" />
              </div>
              <div className="overflow-hidden">
                <div className="text-[11px] font-medium text-slate-800 truncate font-mono">
                  {userEmail || 'Operator'}
                </div>
                <div className="text-[10px] text-emerald-600 font-mono flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  CONNECTED
                </div>
              </div>
            </div>
          </div>

          {/* Sign Out Button */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 text-slate-600 hover:text-red-700 text-xs font-mono transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* ======================================================== */}
      {/* MAIN VIEW AREA */}
      {/* ======================================================== */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 border-b border-slate-200 bg-white px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            {/* Mobile Sidebar Hamburger Toggle */}
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden p-1.5 rounded bg-slate-50 border border-slate-200 text-slate-600 hover:text-slate-900"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Breadcrumb / Section Title */}
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-slate-400 uppercase">PESTGUARD</span>
              <ChevronRight className="w-3 h-3 text-slate-400" />
              <span className="text-slate-800 uppercase font-semibold">
                {activeMenu === 'overview' && 'Semua Kasus & Laporan'}
                {activeMenu === 'articles' && 'VECOS Article Dashboard & AI Generator'}
                {activeMenu === 'password' && 'Pengaturan Keamanan & Ubah Password'}
                {activeMenu === 'treatments' && 'Jadwal Treatment Lapangan'}
                {activeMenu === 'critical' && 'Ancaman Hama Kritis'}
                {activeMenu === 'chemicals' && 'Logistik & Inventaris Formula'}
                {activeMenu === 'sop' && 'Standar Operasional Prosedur'}
                {activeMenu === 'database' && 'Koneksi Supabase Database'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* DB Status Badge */}


            {/* Quick Action: New Inspection */}
            {activeMenu !== 'articles' && activeMenu !== 'password' && (
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs font-mono transition-colors cursor-pointer shadow-sm active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Input Kasus</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Main Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* RENDER VIEW: ARTICLES & AI GENERATOR / CHANGE PASSWORD */}
          {activeMenu === 'articles' ? (
            <ArticleManager />
          ) : activeMenu === 'password' ? (
            <ChangePasswordForm userEmail={userEmail} />
          ) : (
            <>
              {/* Banner: Env missing or Table Setup helper */}
              {!isConfigured && (
                <div className="p-4 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Database className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-amber-900">Konfigurasi .env.local Terdeteksi Kosong: </span>
                      <span className="text-amber-800">
                        Dashboard saat ini menggunakan pratinjau data lokal. Begitu Anda mengisi{' '}
                        <code className="text-amber-900 bg-amber-100 px-1 rounded font-mono">NEXT_PUBLIC_SUPABASE_URL</code> dan key di{' '}
                        <code className="text-amber-900 bg-amber-100 px-1 rounded font-mono">.env.local</code>, dashboard otomatis menyinkronkan data langsung dengan tabel Supabase Anda.
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowSqlGuide(!showSqlGuide)}
                    className="shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 font-mono text-[11px] border border-amber-300 transition-colors cursor-pointer"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>{showSqlGuide ? 'Tutup Schema SQL' : 'Lihat Schema SQL Supabase'}</span>
                  </button>
                </div>
              )}

              {/* Collapsible SQL Helper */}
              {showSqlGuide && (
                <div className="p-4 rounded-lg border border-slate-200 bg-white text-xs font-mono">
                  <div className="flex items-center justify-between mb-2 text-slate-700">
                    <span className="font-semibold text-emerald-700">Query SQL untuk Supabase SQL Editor:</span>
                    <span className="text-[11px] text-slate-500">File tersedia di supabase_schema.sql</span>
                  </div>
                  <pre className="p-3 bg-slate-50 rounded border border-slate-200 text-slate-800 overflow-x-auto text-[11px] leading-relaxed">
                    {`create table public.inspections (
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

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  keywords text[] default '{}',
  content text not null,
  images text[] default '{}',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  views integer default 0,
  cta_clicks integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);`}
                  </pre>
                </div>
              )}

              {/* Special view for Chemicals & Inventory */}
              {activeMenu === 'chemicals' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-white border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                      <span className="text-xs font-mono uppercase">Bifenthrin 0.05%</span>
                      <FlaskConical className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="text-2xl font-bold font-mono text-slate-900">42.5 L</div>
                    <div className="text-[11px] text-slate-500 mt-1">Stok aman untuk Soil Injection</div>
                  </div>
                  <div className="p-4 rounded-lg bg-white border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                      <span className="text-xs font-mono uppercase">Imidacloprid Gel</span>
                      <FlaskConical className="w-4 h-4 text-amber-600" />
                    </div>
                    <div className="text-2xl font-bold font-mono text-amber-600">18 Tubes</div>
                    <div className="text-[11px] text-slate-500 mt-1">Khusus baiting kecoa & semut</div>
                  </div>
                  <div className="p-4 rounded-lg bg-white border border-slate-200 shadow-xs">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                      <span className="text-xs font-mono uppercase">Gas Fosfin Tablet</span>
                      <FlaskConical className="w-4 h-4 text-red-600" />
                    </div>
                    <div className="text-2xl font-bold font-mono text-red-600">8 Canisters</div>
                    <div className="text-[11px] text-slate-500 mt-1">Perlakuan fumigasi gudang beras & kapas</div>
                  </div>
                </div>
              )}

              {/* Special view for SOP */}
              {activeMenu === 'sop' && (
                <div className="p-5 rounded-lg bg-white border border-slate-200 space-y-3 shadow-xs">
                  <div className="flex items-center gap-2 text-emerald-700 font-mono text-xs font-semibold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>STANDAR OPERASIONAL PROSEDUR PENGENDALIAN HAMA</span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-700 font-sans list-disc pl-5">
                    <li>Selalu gunakan PPE (Respirator ABEK1, Kacamata Goggles, Sarung Tangan Nitril) saat aplikasi kimia.</li>
                    <li>Lakukan perimeter inspection sebelum melakukan penyemprotan residual.</li>
                    <li>Pastikan area pengolahan makanan tertutup rapat sebelum aplikasi insektisida.</li>
                    <li>Verifikasi baiting stations terkunci tamper-proof guna mencegah konsumsi non-target.</li>
                  </ul>
                </div>
              )}

              {/* KPI Metric Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-lg bg-white border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-mono uppercase tracking-wider">Total Kasus</span>
                    <FileSpreadsheet className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="text-2xl font-bold font-mono tracking-tight text-slate-900">
                    {stats.totalInspections}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Laporan terdaftar di sistem</div>
                </div>

                <div className="p-4 rounded-lg bg-white border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-mono uppercase tracking-wider">Treatment Aktif</span>
                    <Clock className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="text-2xl font-bold font-mono tracking-tight text-amber-600">
                    {stats.activeTreatments}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Dalam proses penanganan</div>
                </div>

                <div className="p-4 rounded-lg bg-white border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-mono uppercase tracking-wider">Ancaman Kritis</span>
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                  </div>
                  <div className="text-2xl font-bold font-mono tracking-tight text-red-600">
                    {stats.criticalAlerts}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Tingkat bahaya tinggi & darurat</div>
                </div>

                <div className="p-4 rounded-lg bg-white border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between text-slate-500 mb-2">
                    <span className="text-xs font-mono uppercase tracking-wider">Selesai / Steril</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-bold font-mono tracking-tight text-emerald-600">
                    {stats.completedJobs}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">Treatment tuntas & terverifikasi</div>
                </div>
              </div>

              {/* Filter, Search & Actions Section */}
              <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-white p-3 rounded-lg border border-slate-200 shadow-xs">
                <div className="flex flex-1 items-center gap-2">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Cari klien, hama, lokasi, atau teknisi..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
                    />
                  </div>

                  {/* Status Filter */}
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded text-slate-700 focus:outline-none focus:border-slate-500 font-mono"
                  >
                    <option value="all">Semua Status</option>
                    <option value="pending">Menunggu</option>
                    <option value="in_progress">Dalam Proses</option>
                    <option value="completed">Selesai</option>
                  </select>

                  {/* Severity Filter */}
                  <select
                    value={severityFilter}
                    onChange={(e) => setSeverityFilter(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded text-slate-700 focus:outline-none focus:border-slate-500 font-mono"
                  >
                    <option value="all">Semua Tingkat</option>
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={fetchData}
                    disabled={isRefreshing}
                    title="Refresh data dari Supabase"
                    className="p-1.5 rounded bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-600' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Data Table */}
              <div className="rounded-lg border border-slate-200 bg-white overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-mono uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="py-3 px-4">Klien & Lokasi</th>
                        <th className="py-3 px-4">Spesies Target</th>
                        <th className="py-3 px-4">Tingkat Bahaya</th>
                        <th className="py-3 px-4">Metode Treatment</th>
                        <th className="py-3 px-4">Teknisi</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Waktu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {loading ? (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-slate-500 font-mono">
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                              <span>Menghubungkan ke database Supabase...</span>
                            </div>
                          </td>
                        </tr>
                      ) : filteredData.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-slate-500 font-mono">
                            Tidak ada data inspeksi yang sesuai kriteria pencarian.
                          </td>
                        </tr>
                      ) : (
                        filteredData.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                            {/* Client & Location */}
                            <td className="py-3.5 px-4">
                              <div className="font-medium text-slate-900">{item.client_name}</div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate max-w-[200px]">{item.location}</span>
                              </div>
                            </td>

                            {/* Target Pest */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5 text-slate-700">
                                <Bug className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{item.target_pest}</span>
                              </div>
                            </td>

                            {/* Severity */}
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-medium border ${item.severity === 'critical'
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : item.severity === 'high'
                                    ? 'bg-orange-50 text-orange-700 border-orange-200'
                                    : item.severity === 'medium'
                                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  }`}
                              >
                                {item.severity.toUpperCase()}
                              </span>
                            </td>

                            {/* Treatment Type */}
                            <td className="py-3.5 px-4 font-mono text-slate-600 text-[11px]">
                              {item.treatment_type}
                            </td>

                            {/* Technician */}
                            <td className="py-3.5 px-4">
                              <div className="text-slate-700">{item.technician_name}</div>
                            </td>

                            {/* Status */}
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${item.status === 'completed'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : item.status === 'in_progress'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-slate-100 text-slate-600'
                                  }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${item.status === 'completed'
                                    ? 'bg-emerald-500'
                                    : item.status === 'in_progress'
                                      ? 'bg-amber-500 animate-pulse'
                                      : 'bg-slate-400'
                                    }`}
                                />
                                {item.status === 'completed'
                                  ? 'Selesai'
                                  : item.status === 'in_progress'
                                    ? 'Proses'
                                    : 'Menunggu'}
                              </span>
                            </td>

                            {/* Date */}
                            <td className="py-3.5 px-4 text-right font-mono text-[11px] text-slate-500">
                              {new Date(item.created_at).toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span>Menampilkan {filteredData.length} dari {inspections.length} total rekaman</span>
                  <span>DATABASE: {isDbConnected ? 'ONLINE (SUPABASE POSTGRES)' : 'LOCAL EMULATION'}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODAL: INPUT KASUS BARU (INSPEKSI) */}
      {/* ======================================================== */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 w-full max-w-lg rounded-lg shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bug className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-semibold text-slate-900">Input Laporan Inspeksi Baru</h2>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInspection} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-600 font-mono text-[11px] uppercase mb-1">
                  Nama Klien / Perusahaan
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: PT Boga Sejahtera Abadi"
                  value={formData.client_name}
                  onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-mono text-[11px] uppercase mb-1">
                  Lokasi / Area Spesifik
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Gedung B, Ruang Server Lt. 2"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-mono text-[11px] uppercase mb-1">
                    Spesies Hama Target
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Rayap / Tikus / Kecoa"
                    value={formData.target_pest}
                    onChange={(e) => setFormData({ ...formData, target_pest: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-mono text-[11px] uppercase mb-1">
                    Tingkat Bahaya (Severity)
                  </label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData({ ...formData, severity: e.target.value as any })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-900 font-mono"
                  >
                    <option value="low">Low (Rendah)</option>
                    <option value="medium">Medium (Sedang)</option>
                    <option value="high">High (Tinggi)</option>
                    <option value="critical">Critical (Kritis)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-mono text-[11px] uppercase mb-1">
                    Nama Teknisi Bertugas
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Rian Santoso"
                    value={formData.technician_name}
                    onChange={(e) => setFormData({ ...formData, technician_name: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-mono text-[11px] uppercase mb-1">
                    Status Pekerjaan
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-900 font-mono"
                  >
                    <option value="pending">Pending (Menunggu)</option>
                    <option value="in_progress">In Progress (Proses)</option>
                    <option value="completed">Completed (Selesai)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-mono text-[11px] uppercase mb-1">
                  Metode & Kimia Treatment
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Residual Spraying (Bifenthrin 0.05%)"
                  value={formData.treatment_type}
                  onChange={(e) => setFormData({ ...formData, treatment_type: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-medium font-mono text-xs cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan ke Supabase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
