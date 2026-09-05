import React from 'react';
import { Target, ShieldCheck, Cpu, Globe, HeartPulse, Building2, Scale } from 'lucide-react';
import { AppLogo } from './AppLogo';

export const AboutModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 text-white max-w-2xl w-full rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <AppLogo size="md" glow className="shadow-md" />
            <div>
              <h2 className="text-xl font-black text-white tracking-tight">Tentang UrbanPulse</h2>
              <p className="text-xs text-slate-400">Urban Problem Mapping Web GIS</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 cursor-pointer transition"
          >
            ✕
          </button>
        </div>

        {/* Latar Belakang & Konsep */}
        <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Globe size={16} className="text-sky-400" /> Konsep &amp; Latar Belakang
          </h3>
          <p>
            UrbanPulse adalah sistem informasi geografis (GIS) berbasis web yang memungkinkan warga melaporkan permasalahan perkotaan (jalan rusak, banjir, sampah liar, lampu mati, dll.) lengkap dengan titik koordinat presisi. Laporan divalidasi secara komunitas sebelum masuk ke antrean admin untuk diverifikasi, ditugaskan ke petugas lapangan, dan dianalisis polanya secara spasial via modul Python.
          </p>
        </div>

        {/* Prinsip Desain Kunci */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="p-3.5 bg-sky-500/10 rounded-2xl border border-sky-500/20 space-y-1">
            <div className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
              <ShieldCheck size={16} className="text-sky-400" /> Dua Lapis Verifikasi
            </div>
            <p className="text-[11px] text-slate-300/90 leading-relaxed">
              Validasi komunitas (threshold 5 konfirmasi) menaikkan status ke <code className="text-sky-300 font-mono">under_review</code>. Keputusan final tetap ada di tangan Admin (tidak pernah auto-verified).
            </p>
          </div>

          <div className="p-3.5 bg-purple-500/10 rounded-2xl border border-purple-500/20 space-y-1">
            <div className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
              <Cpu size={16} className="text-purple-400" /> Deduplikasi Spasial 50m
            </div>
            <p className="text-[11px] text-slate-300/90 leading-relaxed">
              Laporan dalam radius 50m dengan kategori sama digabungkan otomatis via PostGIS <code className="text-purple-300 font-mono">ST_DWithin</code> sebagai konfirmasi tambahan warga.
            </p>
          </div>
        </div>

        {/* Relevansi SDGs (PROJECT.md Bagian 11) */}
        <div className="space-y-3 pt-2">
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Target size={16} className="text-emerald-400" /> Relevansi Sustainable Development Goals (SDGs)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
              <strong className="text-slate-200 block">SDG 11 — Kota Berkelanjutan</strong>
              <span className="text-slate-400 text-[11px]">Meningkatkan pengelolaan lingkungan perkotaan lewat pemantauan berbasis lokasi.</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
              <strong className="text-slate-200 block">SDG 9 — Industri &amp; Infrastruktur</strong>
              <span className="text-slate-400 text-[11px]">Mempercepat pemeliharaan infrastruktur publik via pelaporan real-time dan scoring prioritas.</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
              <strong className="text-slate-200 block">SDG 16 — Kelembagaan Tangguh</strong>
              <span className="text-slate-400 text-[11px]">Mendorong transparansi penanganan lewat audit trail lengkap di setiap transisi status.</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
              <strong className="text-slate-200 block">SDG 3 — Kehidupan Sehat</strong>
              <span className="text-slate-400 text-[11px]">Penanganan cepat banjir &amp; jalan rusak memitigasi risiko kecelakaan dan penyakit warga.</span>
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-lg shadow-sky-500/20"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
