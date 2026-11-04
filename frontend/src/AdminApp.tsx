import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';
import { AdminView } from './pages/AdminView';
import { AppLogo } from './components/AppLogo';
import { NotificationBell } from './components/NotificationBell';
import { Report, Category } from './types';
import {
  Shield, LogIn, LogOut, RefreshCw, KeyRound, Mail,
  AlertTriangle, Database, Activity, User, CheckCircle2,
  Clock, ArrowRight, Sparkles
} from 'lucide-react';
import api from './services/api';

export function AdminApp() {
  const { user, setAuthData, logout, loading } = useAuth();
  const { showToast } = useToast();

  const [reports, setReports] = useState<Report[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setRefreshing(true);
    try {
      const [reportsRes, categoriesRes] = await Promise.all([
        api.get('/reports'),
        api.get('/categories'),
      ]);
      if (reportsRes.data.success) setReports(reportsRes.data.data);
      if (categoriesRes.data.success) setCategories(categoriesRes.data.data);
    } catch (err) {
      console.error('Admin fetch data failed', err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchData();
    }
  }, [user, fetchData]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (res.data.success) {
        const { accessToken, user: loggedUser } = res.data.data;
        if (loggedUser.role !== 'admin') {
          showToast('Akses ditolak: Akun ini bukan Administrator.', 'error');
          return;
        }
        setAuthData(accessToken, loggedUser);
        showToast('Selamat datang di UrbanPulse Admin Command Center', 'success');
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal masuk. Periksa email dan password admin.', 'error');
    } finally {
      setLoginLoading(false);
    }
  };

  const fillDemoAdmin = () => {
    setLoginEmail('admin@urbanpulse.id');
    setLoginPassword('AdminPass123!');
  };

  // ─── Loading Screen ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#020617] text-white">
        <AppLogo size="xl" glow className="animate-pulse mb-4" />
        <p className="text-xs font-mono text-amber-400">Memuat Sesi Admin UrbanPulse...</p>
      </div>
    );
  }

  // ─── Login Screen for Unauthenticated or Non-Admin Users ────────────────────
  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#020617] text-white p-4 relative overflow-hidden font-sans">
        {/* Background Ambient Glows */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-md relative z-10 space-y-6">
          {/* Header Branding */}
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <AppLogo size="lg" glow className="shadow-2xl shadow-amber-500/20" />
            </div>
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-bold mb-2">
                <Shield size={13} />
                <span>ADMIN COMMAND CENTER</span>
              </div>
              <h1 className="text-2xl font-black tracking-tight text-white">
                UrbanPulse Control Panel
              </h1>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Pusat verifikasi aduan warga, penugasan petugas dinas, dan pengawasan analitik spasial kota.
              </p>
            </div>
          </div>

          {/* Non-Admin Warning if logged in as citizen */}
          {user && user.role !== 'admin' && (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle size={15} className="text-rose-400" />
                <span>Akses Dibatasi</span>
              </div>
              <p>
                Anda saat ini masuk sebagai <strong>{user.email}</strong> dengan peran <strong>{user.role}</strong>. Panel ini membutuhkan hak akses <strong>Administrator</strong>.
              </p>
              <button
                type="button"
                onClick={logout}
                className="w-full py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl transition cursor-pointer"
              >
                Keluar &amp; Ganti Akun Admin
              </button>
            </div>
          )}

          {/* Login Form Card */}
          {(!user || user.role === 'admin') && (
            <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/80 border border-slate-800 backdrop-blur-xl shadow-2xl space-y-5">
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Email Administrator
                  </label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="admin@urbanpulse.id"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950/80 text-white placeholder:text-slate-600 text-sm focus:outline-none focus:border-amber-400 transition"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Kata Sandi Admin
                  </label>
                  <div className="relative">
                    <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950/80 text-white placeholder:text-slate-600 text-sm focus:outline-none focus:border-amber-400 transition"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-3 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-400 disabled:opacity-50 text-slate-950 font-black text-sm rounded-xl transition shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn size={16} />
                  <span>{loginLoading ? 'Memverifikasi Kredensial...' : 'Masuk ke Command Center'}</span>
                </button>
              </form>

              {/* Quick Fill Button */}
              <div className="pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={fillDemoAdmin}
                  className="w-full py-2 bg-slate-800/60 hover:bg-slate-800 text-amber-300 hover:text-amber-200 border border-slate-700/60 rounded-xl text-xs font-mono font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles size={13} />
                  <span>Isi Otomatis Kredensial Admin Demo</span>
                </button>
              </div>
            </div>
          )}

          <div className="text-center text-[11px] text-slate-500">
            UrbanPulse Security Protocol · Akses Terenkripsi SSL/TLS
          </div>
        </div>
      </div>
    );
  }

  // ─── Calculations for Live Status Counters ──────────────────────────────────
  const pendingCount = reports.filter((r) => r.status === 'pending').length;
  const inProgressCount = reports.filter((r) => r.status === 'in_progress').length;
  const resolvedCount = reports.filter((r) => r.status === 'resolved').length;

  // ─── Main Admin Command Center UI ──────────────────────────────────────────
  return (
    <div className="flex flex-col h-screen bg-[#020617] text-white overflow-hidden font-sans">
      {/* Top Command Center Bar */}
      <header className="h-16 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/90 px-6 flex items-center justify-between z-20 shadow-xl shadow-black/60 flex-shrink-0">
        <div className="flex items-center gap-4">
          <AppLogo size="md" glow className="shadow-lg shadow-amber-500/20" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black tracking-tight text-white">UrbanPulse</h1>
              <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.25)] flex items-center gap-1">
                <Shield size={11} /> ADMIN COMMAND CENTER
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              Pusat Verifikasi Laporan Kota, Disposisi Lapangan &amp; Analitik DBSCAN
            </p>
          </div>
        </div>

        {/* Live System Metrics Badges */}
        <div className="hidden xl:flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300">PostGIS Spasial:</span>
            <strong className="text-emerald-400">ONLINE</strong>
          </div>

          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-mono">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span className="text-slate-300">AI Clustering:</span>
            <strong className="text-cyan-400">READY</strong>
          </div>
        </div>

        {/* Live Status Counters & Profile */}
        <div className="flex items-center gap-3">
          {/* Quick Stats Pills */}
          <div className="hidden md:flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[11px] font-bold text-amber-300 flex items-center gap-1.5" title="Laporan Menunggu Verifikasi">
              <Clock size={12} /> Pending: {pendingCount}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-500/30 text-[11px] font-bold text-purple-300 flex items-center gap-1.5" title="Laporan Sedang Dikerjakan Petugas">
              <Activity size={12} /> Dikerjakan: {inProgressCount}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300 flex items-center gap-1.5" title="Laporan Berhasil Diselesaikan">
              <CheckCircle2 size={12} /> Selesai: {resolvedCount}
            </span>
          </div>

          {/* Refresh Button */}
          <button
            onClick={fetchData}
            disabled={refreshing}
            className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-xl transition cursor-pointer"
            title="Muat Ulang Data Terbaru"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin text-amber-400' : ''} />
          </button>

          {/* In-app Notification Bell */}
          <NotificationBell />

          {/* Profile & Logout */}
          <div className="flex items-center gap-2 pl-3 border-l border-slate-800">
            <div className="flex items-center gap-2 text-left">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-black text-xs shadow-sm">
                {user.name?.charAt(0)?.toUpperCase() || 'A'}
              </div>
              <div className="hidden sm:block">
                <div className="text-xs font-bold text-white flex items-center gap-1">
                  {user.name}
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono">ADM</span>
                </div>
                <div className="text-[10px] text-slate-400">{user.email}</div>
              </div>
            </div>

            <button
              onClick={logout}
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded-xl transition cursor-pointer border border-transparent hover:border-rose-900/50 ml-1"
              title="Keluar dari Admin Command Center"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin View Container */}
      <main className="flex-1 overflow-hidden flex flex-col">
        <AdminView reports={reports} categories={categories} onRefresh={fetchData} />
      </main>
    </div>
  );
}

export default AdminApp;
