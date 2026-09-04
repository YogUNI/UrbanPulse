import React, { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import { LoginView } from './pages/LoginView';
import { CitizenView } from './pages/CitizenView';
import { AdminView } from './pages/AdminView';
import { OfficerView } from './pages/OfficerView';
import { AboutModal } from './components/AboutModal';
import { AppLogo } from './components/AppLogo';
import { Report, Category } from './types';
import { LogOut, RefreshCw, Info } from 'lucide-react';
import api from './services/api';

export function App() {
  const { user, logout, loading, loginAs } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);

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
    if (user) {
      fetchData();
    }
  }, [user]);

  if (!user && !loading) {
    return <LoginView />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white text-xs font-mono">
        Memuat sesi UrbanPulse...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between z-20 shadow-xs">
        <div className="flex items-center gap-3">
          <AppLogo size="md" className="shadow-md" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black tracking-tight text-slate-800">UrbanPulse</h1>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                  user?.role === 'admin'
                    ? 'bg-amber-100 text-amber-800 border border-amber-200'
                    : user?.role === 'officer'
                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                    : 'bg-blue-100 text-blue-800 border border-blue-200'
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
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
          >
            <Info size={14} className="text-blue-600" /> Tentang Sistem
          </button>

          <button
            onClick={fetchData}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            title="Segarkan Data"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          </button>

          {/* Quick Role Switcher */}
          <div className="hidden sm:flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => loginAs('citizen')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                user?.role === 'citizen' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500'
              }`}
            >
              Warga
            </button>
            <button
              onClick={() => loginAs('admin')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                user?.role === 'admin' ? 'bg-white text-amber-600 shadow-xs' : 'text-slate-500'
              }`}
            >
              Admin
            </button>
            <button
              onClick={() => loginAs('officer')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                user?.role === 'officer' ? 'bg-white text-purple-600 shadow-xs' : 'text-slate-500'
              }`}
            >
              Officer
            </button>
          </div>

          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="text-right hidden md:block">
              <div className="text-xs font-bold text-slate-800">{user?.name}</div>
              <div className="text-[10px] text-slate-400">{user?.email}</div>
            </div>
            <button
              onClick={logout}
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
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
          <AdminView reports={reports} categories={categories} onRefresh={fetchData} />
        )}
        {user?.role === 'officer' && (
          <OfficerView reports={reports} onRefresh={fetchData} />
        )}
      </main>

      <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
    </div>
  );
}

export default App;
