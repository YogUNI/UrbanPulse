import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';
import { OfficerView } from './pages/OfficerView';
import { AppLogo } from './components/AppLogo';
import { NotificationBell } from './components/NotificationBell';
import { Report } from './types';
import {
  HardHat, LogIn, LogOut, RefreshCw, KeyRound, Mail,
  AlertTriangle, Activity, CheckCircle2, Clock, Sparkles, Compass
} from 'lucide-react';
import api from './services/api';

export function OfficerApp() {
  const { user, setAuthData, logout, loading } = useAuth();
  const { showToast } = useToast();

  const [reports, setReports] = useState<Report[]>([]);
  const [assignedReports, setAssignedReports] = useState<Report[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setRefreshing(true);
    try {
      const [reportsRes, assignedRes] = await Promise.all([
        api.get('/reports'),
        api.get('/reports/assigned'),
      ]);
      if (reportsRes.data.success) setReports(reportsRes.data.data);
      if (assignedRes.data.success) setAssignedReports(assignedRes.data.data);
    } catch (err) {
      console.error('Officer fetch data failed', err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (user && user.role === 'officer') {
      fetchData();
    }
  }, [user, fetchData]);

  const handleOfficerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (res.data.success) {
        const { accessToken, user: loggedUser } = res.data.data;
        if (loggedUser.role !== 'officer') {
          showToast('Akses ditolak: Akun ini bukan Petugas Lapangan (Officer).', 'error');
          return;
        }
        setAuthData(accessToken, loggedUser);
        showToast('Selamat datang di UrbanPulse Officer Field Command', 'success');
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal masuk. Periksa email dan password officer.', 'error');
    } finally {
      setLoginLoading(false);
    }
  };

  const fillDemoOfficer = () => {
    setLoginEmail('officer@urbanpulse.id');
    setLoginPassword('Password123!');
  };

  // ─── Loading Screen ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#020617] text-white">
        <AppLogo size="xl" glow className="animate-pulse mb-4" />
        <p className="text-xs font-mono text-cyan-400">Memuat Sesi Officer UrbanPulse...</p>
      </div>
    );
  }

  // ─── Login Screen for Unauthenticated or Non-Officer Users ───────────────────
  if (!user || user.role !== 'officer') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#020617] text-white p-4 relative overflow-hidden font-sans">
        {/* Background Ambient Glows */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-md relative z-10 space-y-6">
          {/* Header Branding */}
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <AppLogo size="lg" glow className="shadow-2xl shadow-cyan-500/20" />
            </div>
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-bold mb-2">
                <HardHat size={13} />
                <span>OFFICER FIELD COMMAND</span>
              </div>
              <h1 className="text-2xl font-black tracking-tight text-white">
                Portal Petugas Lapangan
              </h1>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Pantau tugas penanganan kota, navigasi peta GIS &amp; satelit 3D, serta unggah bukti penyelesaian lapangan.
              </p>
            </div>
          </div>

          {/* Non-Officer Warning */}
          {user && user.role !== 'officer' && (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle size={15} className="text-rose-400" />
                <span>Akses Dibatasi</span>
              </div>
              <p>
                Anda saat ini masuk sebagai <strong>{user.email}</strong> dengan peran <strong>{user.role}</strong>. Panel ini khusus untuk akun <strong>Petugas Lapangan (Officer)</strong>.
              </p>
              <button
                type="button"
                onClick={logout}
                className="w-full py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl transition cursor-pointer"
              >
                Keluar &amp; Ganti Akun Officer
              </button>
            </div>
          )}

          {/* Login Form Card */}
          {(!user || user.role === 'officer') && (
            <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/80 border border-slate-800 backdrop-blur-xl shadow-2xl space-y-5">
              <form onSubmit={handleOfficerLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Email Petugas (Officer)
                  </label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="officer@urbanpulse.id"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950/80 text-white placeholder:text-slate-600 text-sm focus:outline-none focus:border-cyan-400 transition"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Kata Sandi Officer
                  </label>
                  <div className="relative">
                    <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-700 bg-slate-950/80 text-white placeholder:text-slate-600 text-sm focus:outline-none focus:border-cyan-400 transition"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-3 bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 disabled:opacity-50 text-slate-950 font-black text-sm rounded-xl transition shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn size={16} />
                  <span>{loginLoading ? 'Memverifikasi Kredensial...' : 'Masuk ke Field Command'}</span>
                </button>
              </form>

              {/* Quick Fill Button */}
              <div className="pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={fillDemoOfficer}
                  className="w-full py-2 bg-slate-800/60 hover:bg-slate-800 text-cyan-300 hover:text-cyan-200 border border-slate-700/60 rounded-xl text-xs font-mono font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles size={13} />
                  <span>Isi Otomatis Kredensial Officer Demo</span>
                </button>
              </div>
            </div>
          )}

          <div className="text-center text-[11px] text-slate-500">
            UrbanPulse Field Operations · Port 3002 · GIS &amp; 3D Satellite Ready
          </div>
        </div>
      </div>
    );
  }

  // ─── Calculations for Live Status Counters ──────────────────────────────────
  const readyCount = assignedReports.filter((r) => r.status === 'verified').length;
  const inProgressCount = assignedReports.filter((r) => r.status === 'in_progress').length;
  const resolvedCount = assignedReports.filter((r) => r.status === 'resolved').length;

  // ─── Main Officer Field Command UI ──────────────────────────────────────────
  return (
    <div className="flex flex-col h-screen bg-[#020617] text-white overflow-hidden font-sans">
      {/* Top Field Command Bar */}
      <header className="h-16 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/90 px-4 sm:px-6 flex items-center justify-between z-20 shadow-xl shadow-black/60 flex-shrink-0">
        <div className="flex items-center gap-3 sm:gap-4">
          <AppLogo size="md" glow className="shadow-lg shadow-cyan-500/20" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black tracking-tight text-white">UrbanPulse</h1>
              <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-[0_0_12px_rgba(6,182,212,0.25)] flex items-center gap-1">
                <HardHat size={11} /> OFFICER FIELD COMMAND
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:block">
              Operasional Lapangan, Peta GIS &amp; Pantauan Satelit 3D
            </p>
          </div>
        </div>

        {/* Live System Metrics Badges */}
        <div className="hidden xl:flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300">PostGIS GPS:</span>
            <strong className="text-emerald-400">ONLINE</strong>
          </div>

          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-mono">
            <Compass size={12} className="text-cyan-400" />
            <span className="text-slate-300">Satelit 3D:</span>
            <strong className="text-cyan-400">READY</strong>
          </div>
        </div>

        {/* Live Status Counters & Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden md:flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/30 text-[11px] font-bold text-sky-300 flex items-center gap-1.5" title="Tugas Siap Dikerjakan">
              <Clock size={12} /> Siap: {readyCount}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-500/30 text-[11px] font-bold text-purple-300 flex items-center gap-1.5" title="Sedang Anda Kerjakan">
              <Activity size={12} /> Dikerjakan: {inProgressCount}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300 flex items-center gap-1.5" title="Tugas Selesai">
              <CheckCircle2 size={12} /> Selesai: {resolvedCount}
            </span>
          </div>

          <button
            onClick={fetchData}
            disabled={refreshing}
            className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-xl transition cursor-pointer"
            title="Muat Ulang Data Terbaru"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin text-cyan-400' : ''} />
          </button>

          <NotificationBell />

          <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-slate-800">
            <div className="flex items-center gap-2 text-left">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-300 font-black text-xs shadow-sm">
                {user.name?.charAt(0)?.toUpperCase() || 'O'}
              </div>
              <div className="hidden sm:block">
                <div className="text-xs font-bold text-white flex items-center gap-1">
                  {user.name}
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-mono">OFC</span>
                </div>
                <div className="text-[10px] text-slate-400">{user.email}</div>
              </div>
            </div>

            <button
              onClick={logout}
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded-xl transition cursor-pointer border border-transparent hover:border-rose-900/50 ml-1"
              title="Keluar dari Officer Field Command"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Officer View Container */}
      <main className="flex-1 overflow-hidden flex flex-col">
        <OfficerView reports={reports} onRefresh={fetchData} />
      </main>
    </div>
  );
}

export default OfficerApp;
