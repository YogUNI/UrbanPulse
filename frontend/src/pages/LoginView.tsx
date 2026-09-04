import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { Shield, HardHat, User, LogIn, KeyRound } from 'lucide-react';
import api from '../services/api';

export const LoginView: React.FC = () => {
  const { loginAs, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<'quick' | 'form'>('quick');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        localStorage.setItem('urbanpulse_token', res.data.data.accessToken);
        window.location.reload();
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Email atau password salah');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Glow Ambient background */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 border border-slate-100 z-10 space-y-6">
        {/* Logo & Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-blue-600 text-white font-black text-2xl rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-blue-500/30">
            UP
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">UrbanPulse Portal</h2>
          <p className="text-xs text-slate-500 font-medium">
            Sistem Informasi Geografis Pelaporan Masalah Perkotaan
          </p>
        </div>

        {/* Mode Selector */}
        <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold text-slate-600">
          <button
            onClick={() => setActiveTab('quick')}
            className={`flex-1 py-2 rounded-lg transition cursor-pointer ${
              activeTab === 'quick' ? 'bg-white text-blue-600 shadow-xs' : 'hover:text-slate-900'
            }`}
          >
            🚀 Masuk Instan (Demo Role)
          </button>
          <button
            onClick={() => setActiveTab('form')}
            className={`flex-1 py-2 rounded-lg transition cursor-pointer ${
              activeTab === 'form' ? 'bg-white text-blue-600 shadow-xs' : 'hover:text-slate-900'
            }`}
          >
            🔑 Login Manual
          </button>
        </div>

        {activeTab === 'quick' ? (
          <div className="space-y-3">
            <p className="text-xs text-slate-400 text-center font-medium">
              Pilih portal sesuai hak akses dan peran kamu:
            </p>

            {/* Citizen Option */}
            <button
              onClick={() => loginAs('citizen')}
              disabled={loading}
              className="w-full p-3.5 rounded-2xl border-2 border-slate-100 hover:border-blue-500 bg-slate-50/50 hover:bg-blue-50/30 transition flex items-center justify-between group cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <User size={20} />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-800 group-hover:text-blue-600">
                    Portal Warga (Citizen)
                  </div>
                  <div className="text-[11px] text-slate-400">Peta interaktif, lapor masalah, upvote</div>
                </div>
              </div>
              <span className="text-xs font-bold text-blue-600">Masuk &rarr;</span>
            </button>

            {/* Admin Option */}
            <button
              onClick={() => loginAs('admin')}
              disabled={loading}
              className="w-full p-3.5 rounded-2xl border-2 border-slate-100 hover:border-amber-500 bg-slate-50/50 hover:bg-amber-50/30 transition flex items-center justify-between group cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
                  <Shield size={20} />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-800 group-hover:text-amber-600">
                    Dashboard Admin
                  </div>
                  <div className="text-[11px] text-slate-400">Verifikasi, reject, assign & analitik</div>
                </div>
              </div>
              <span className="text-xs font-bold text-amber-600">Masuk &rarr;</span>
            </button>

            {/* Officer Option */}
            <button
              onClick={() => loginAs('officer')}
              disabled={loading}
              className="w-full p-3.5 rounded-2xl border-2 border-slate-100 hover:border-purple-500 bg-slate-50/50 hover:bg-purple-50/30 transition flex items-center justify-between group cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center font-bold">
                  <HardHat size={20} />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-800 group-hover:text-purple-600">
                    Petugas Lapangan (Officer)
                  </div>
                  <div className="text-[11px] text-slate-400">Tugas assigned & upload bukti resolved</div>
                </div>
              </div>
              <span className="text-xs font-bold text-purple-600">Masuk &rarr;</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleCustomLogin} className="space-y-4">
            {errorMsg && (
              <div className="p-3 bg-red-50 text-red-600 text-xs rounded-xl border border-red-200">
                {errorMsg}
              </div>
            )}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@urbanpulse.id"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2"
            >
              <LogIn size={16} /> Masuk ke Akun
            </button>
          </form>
        )}

        <div className="text-center border-t border-slate-100 pt-4">
          <p className="text-[11px] text-slate-400">
            Urban Problem Mapping &copy; 2026 • PostGIS & Express Engine
          </p>
        </div>
      </div>
    </div>
  );
};
