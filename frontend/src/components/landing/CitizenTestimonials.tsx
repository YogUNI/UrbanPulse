import React from 'react';
import { Star, MapPin, CheckCircle2, Quote } from 'lucide-react';

const TESTIMONIALS = [
  {
    name: 'Budi Santoso',
    city: 'Jakarta Barat',
    role: 'Warga Kebon Jeruk',
    reportType: 'Jalan Rusak Berlubang',
    comment:
      'Lubang jalan depan gang yang bahaya banget pas malam hari akhirnya diaspal mulus setelah warga sekitar kompak lapor di UrbanPulse. Keren banget bisa liat bukti foto after-nya!',
    rating: 5,
    resolvedTime: '18 Jam',
  },
  {
    name: 'Siti Rahmawati',
    city: 'Bandung',
    role: 'Warga Dago',
    reportType: 'Lampu Penerangan Padam',
    comment:
      'Lampu jalan padam hampir sebulan langsung menyala kembali dalam kurun 24 jam setelah tiket diverifikasi. Notifikasinya sangat jelas dari petugas berangkat sampai selesai.',
    rating: 5,
    resolvedTime: '14 Jam',
  },
  {
    name: 'Kevin Wijaya',
    city: 'Surabaya',
    role: 'Warga Gubeng',
    reportType: 'Saluran Air / Drainase',
    comment:
      'Gak perlu kenal orang dinas atau bikin surat berbelit-belit. Cukup jepret foto dari kamera HP, lokasinya otomatis pas dan petugas dinas PU langsung meluncur.',
    rating: 5,
    resolvedTime: '22 Jam',
  },
  {
    name: 'Rina Andriani',
    city: 'Medan',
    role: 'Warga Medan Kota',
    reportType: 'Tumpukan Sampah Liar',
    comment:
      'Suka sekali dengan transparansi sistemnya. Kita warga merasa dihargai karena setiap laporan dipantau publik dan gak hilang di tengah jalan.',
    rating: 5,
    resolvedTime: '12 Jam',
  },
];

export function CitizenTestimonials() {
  return (
    <div className="grid md:grid-cols-2 gap-6">
      {TESTIMONIALS.map((t, idx) => (
        <div
          key={idx}
          className="relative p-6 sm:p-7 rounded-3xl bg-slate-900/40 border border-slate-800/80 hover:border-sky-500/40 transition-all duration-300 backdrop-blur-md flex flex-col justify-between group hover:-translate-y-1 shadow-xl"
        >
          <div>
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-sky-500/20 to-cyan-400/20 border border-sky-400/30 flex items-center justify-center font-bold text-sky-300 text-sm">
                  {t.name[0]}
                </div>
                <div>
                  <div className="text-sm font-black text-white flex items-center gap-1.5">
                    {t.name}
                    <CheckCircle2 size={13} className="text-emerald-400" />
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1">
                    <MapPin size={11} className="text-sky-400" />
                    {t.city} · {t.role}
                  </div>
                </div>
              </div>

              {/* Star Rating */}
              <div className="flex text-amber-400 gap-0.5">
                {Array.from({ length: t.rating }).map((_, i) => (
                  <Star key={i} size={14} fill="currentColor" />
                ))}
              </div>
            </div>

            {/* Comment */}
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed italic mb-5">
              "{t.comment}"
            </p>
          </div>

          {/* Footer Card Info */}
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 border-t border-slate-800/80 pt-3">
            <span className="text-sky-400 font-bold bg-sky-950/60 px-2 py-0.5 rounded border border-sky-500/20">
              Kasus: {t.reportType}
            </span>
            <span className="text-emerald-400">Tuntas dlm {t.resolvedTime}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
