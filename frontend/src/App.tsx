import React, { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import { LoginView } from './pages/LoginView';
import { LandingPage } from './pages/LandingPage';
import { CitizenView } from './pages/CitizenView';
import { OfficerView } from './pages/OfficerView';
import { AboutModal } from './components/AboutModal';
import { ProfileModal } from './components/ProfileModal';
import { AppLogo } from './components/AppLogo';
import { NotificationBell } from './components/NotificationBell';
import { Report, Category } from './types';
import { LogOut, RefreshCw, Info, ArrowLeft, User, LogIn, UserPlus, Shield, ArrowRight } from 'lucide-react';

import api from './services/api';

export function App() {
  const { user, logout, loading } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  // Landing / login routing for unauthenticated visitors

  const [showLogin, setShowLogin] = useState(false);
  const [loginTab, setLoginTab] = useState<'login' | 'register'>('login');
  const [showPublicMap, setShowPublicMap] = useState(false);

  const fetchData = async () => {
    setRefreshing(true);
    try {
      const [reportsRes, categoriesRes] = await Promise.all([
        api.get('/reports'),
        api.get('/categories'),
      ]);
      if (reportsRes.data.success) setReports(reportsRes.data.data);
      if (categoriesRes.data.success) setCategories(categoriesRes.data.data);
    } catch (err) {
      console.error('Fetch data failed', err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user || showPublicMap) {
      fetchData();
    }
  }, [user, showPublicMap]);


  if (!user && !loading) {
    // Show login if user clicked "Masuk Portal" or "Daftar Akun Warga"
    if (showLogin) {
      return (
        <LoginView
          initialTab={loginTab}
          onBack={() => setShowLogin(false)}
        />
      );
    }
    // Show public citizen map if user clicked "Eksplorasi Peta"
    if (showPublicMap) {
      return (
        <div className="flex flex-col h-screen bg-[#020617] text-white">
          <header className="h-12 bg-slate-950/90 border-b border-slate-800 px-4 flex items-center justify-between gap-3 z-20">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowPublicMap(false)}
                className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition cursor-pointer"
              >
                <ArrowLeft size={14} /> Kembali ke Beranda
              </button>
              <span className="text-[10px] font-mono text-sky-400 border border-sky-500/30 px-2.5 py-0.5 rounded-full bg-sky-500/10">
                Mode Publik — Peta Partisipasi Warga
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setShowPublicMap(false);
                  setLoginTab('login');
                  setShowLogin(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 text-xs text-slate-200 hover:text-white font-bold transition cursor-pointer flex items-center gap-1.5"
              >
                <LogIn size={13} className="text-sky-400" />
                <span>Masuk</span>
              </button>
              <button
                onClick={() => {
                  setShowPublicMap(false);
                  setLoginTab('register');
                  setShowLogin(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 text-xs text-white font-bold transition shadow-sm hover:scale-[1.02] cursor-pointer flex items-center gap-1.5"
              >
                <UserPlus size={13} />
                <span>Daftar Akun</span>
              </button>
            </div>
          </header>
          <main className="flex-1 overflow-hidden">
            <CitizenView
              reports={reports}
              categories={categories}
              onRefresh={fetchData}
              onRequireLogin={(tab) => {
                setShowPublicMap(false);
                setLoginTab(tab || 'login');
                setShowLogin(true);
              }}
            />
          </main>
        </div>
      );
    }
    // Default: show citizen-first landing page
    return (
      <LandingPage
        onEnterApp={() => setShowPublicMap(true)}
        onLogin={(tab?: 'login' | 'register') => {
          setLoginTab(tab || 'login');
          setShowLogin(true);
        }}
        onRegister={() => {
          setLoginTab('register');
          setShowLogin(true);
        }}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white text-xs font-mono">
        Memuat sesi UrbanPulse...
      </div>
    );
  }


  return (
    <div className="flex flex-col h-screen bg-[#020617] text-white">
      {/* Header */}
      <header className="h-16 bg-slate-950/85 backdrop-blur-xl border-b border-slate-800/80 px-6 flex items-center justify-between z-20 shadow-lg shadow-black/50">
        <div className="flex items-center gap-3">
          <AppLogo size="md" glow className="shadow-md" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black tracking-tight text-white">UrbanPulse</h1>
              <span
                className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                  user?.role === 'admin'
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]'
                    : user?.role === 'officer'
                    ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30 shadow-[0_0_10px_rgba(168,85,247,0.2)]'
                    : 'bg-sky-500/15 text-sky-300 border border-sky-500/30 shadow-[0_0_10px_rgba(56,189,248,0.2)]'
                }`}
              >
                {user?.role} Portal
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              {user?.role === 'citizen' && 'Peta GIS & Pelaporan Partisipatif'}
              {user?.role === 'admin' && 'Panel Pengawasan, Verifikasi & Penugasan'}
              {user?.role === 'officer' && 'Manajemen Penanganan Lapangan'}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          {/* Tombol About Modal */}
          <button
            onClick={() => setIsAboutOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-800 hover:border-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
          >
            <Info size={14} className="text-sky-400" /> Tentang Sistem
          </button>

          {/* In-App Notifications Bell */}
          <NotificationBell />

          <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
            <button
              onClick={() => setIsProfileOpen(true)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-900 border border-transparent hover:border-slate-800 transition cursor-pointer text-left group"
              title="Klik untuk melihat / mengubah Profil Saya"
            >
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  className="w-8 h-8 rounded-xl object-cover border border-sky-400/40 group-hover:border-sky-400 transition shadow-sm"
                />
              ) : (
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400/20 to-cyan-500/20 border border-sky-400/30 flex items-center justify-center text-sky-300 font-black text-xs group-hover:border-sky-400 transition">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
              )}
              <div className="hidden md:block">
                <div className="text-xs font-bold text-slate-200 group-hover:text-white transition flex items-center gap-1">
                  {user?.name}
                  <User size={12} className="text-slate-500 group-hover:text-sky-400 transition" />
                </div>
                <div className="text-[10px] text-slate-400">{user?.email}</div>
              </div>
            </button>

            <button
              onClick={logout}
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded-xl transition cursor-pointer border border-transparent hover:border-rose-900/50"
              title="Keluar"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Main View */}
      <main className="flex-1 overflow-hidden flex flex-col">
        {user?.role === 'citizen' && (
          <CitizenView reports={reports} categories={categories} onRefresh={fetchData} />
        )}
        {user?.role === 'admin' && (
          <div className="flex-1 flex items-center justify-center p-6 bg-[#020617]">
            <div className="max-w-md w-full bg-slate-900/90 border border-cyan-500/30 rounded-2xl p-8 text-center shadow-2xl backdrop-blur-xl">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/20">
                <Shield size={32} />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Pusat Komando Admin Terpisah</h2>
              <p className="text-sm text-slate-300 mb-6 leading-relaxed">
                Portal Admin sekarang beroperasi secara terdedikasi di port <span className="text-cyan-400 font-mono font-semibold">3001</span> agar manajemen kota lebih cepat, mandiri, dan tidak bertabrakan dengan warga.
              </p>
              <a
                href="http://localhost:3001"
                className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-sm shadow-lg shadow-cyan-500/25 transition-all hover:scale-[1.02]"
              >
                Buka Admin Command Center (Port 3001)
                <ArrowRight size={16} />
              </a>
            </div>
          </div>
        )}
        {user?.role === 'officer' && (
          <OfficerView reports={reports} onRefresh={fetchData} />
        )}
      </main>

      <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
      <ProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />

    </div>
  );
}

export default App;
