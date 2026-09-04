import React from 'react';
import { Target, ShieldCheck, Cpu, Globe, HeartPulse, Building2, Scale } from 'lucide-react';
import { AppLogo } from './AppLogo';

export const AboutModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white max-w-2xl w-full rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <AppLogo size="md" className="shadow-md" />
            <div>
              <h2 className="text-xl font-black text-slate-800 tracking-tight">Tentang UrbanPulse</h2>
              <p className="text-xs text-slate-400">Urban Problem Mapping Web GIS</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Latar Belakang & Konsep */}
        <div className="space-y-2 text-xs text-slate-600 leading-relaxed">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Globe size={16} className="text-blue-600" /> Konsep & Latar Belakang
          </h3>
          <p>
            UrbanPulse adalah sistem informasi geografis (GIS) berbasis web yang memungkinkan warga melaporkan permasalahan perkotaan (jalan rusak, banjir, sampah liar, lampu mati, dll.) lengkap dengan titik koordinat presisi. Laporan divalidasi secara komunitas sebelum masuk ke antrean admin untuk diverifikasi, ditugaskan ke petugas lapangan, dan dianalisis polanya secara spasial via modul Python.
          </p>
        </div>

        {/* Prinsip Desain Kunci */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="p-3.5 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-1">
            <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
              <ShieldCheck size={16} className="text-blue-600" /> Dua Lapis Verifikasi
            </div>
            <p className="text-[11px] text-blue-800/80">
              Validasi komunitas (threshold 5 konfirmasi) menaikkan status ke <code>under_review</code>. Keputusan final tetap ada di tangan Admin (tidak pernah auto-verified).
            </p>
          </div>

          <div className="p-3.5 bg-purple-50/50 rounded-2xl border border-purple-100 space-y-1">
            <div className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
              <Cpu size={16} className="text-purple-600" /> Deduplikasi Spasial 50m
            </div>
            <p className="text-[11px] text-purple-800/80">
              Laporan dalam radius 50m dengan kategori sama digabungkan otomatis via PostGIS <code>ST_DWithin</code> sebagai konfirmasi tambahan warga.
            </p>
          </div>
        </div>

        {/* Relevansi SDGs (PROJECT.md Bagian 11) */}
        <div className="space-y-3 pt-2">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Target size={16} className="text-emerald-600" /> Relevansi Sustainable Development Goals (SDGs)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <strong className="text-slate-800 block">SDG 11 — Kota Berkelanjutan</strong>
              <span className="text-slate-500 text-[11px]">Meningkatkan pengelolaan lingkungan perkotaan lewat pemantauan berbasis lokasi.</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <strong className="text-slate-800 block">SDG 9 — Industri & Infrastruktur</strong>
              <span className="text-slate-500 text-[11px]">Mempercepat pemeliharaan infrastruktur publik via pelaporan real-time dan scoring prioritas.</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <strong className="text-slate-800 block">SDG 16 — Kelembagaan Tangguh</strong>
              <span className="text-slate-500 text-[11px]">Mendorong transparansi penanganan lewat audit trail lengkap di setiap transisi status.</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <strong className="text-slate-800 block">SDG 3 — Kehidupan Sehat</strong>
              <span className="text-slate-500 text-[11px]">Penanganan cepat banjir & jalan rusak memitigasi risiko kecelakaan dan penyakit warga.</span>
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
