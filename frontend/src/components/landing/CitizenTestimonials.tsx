import React, { useEffect, useState } from 'react';
import { Star, MapPin, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { Testimonial } from '../../types';

const FALLBACK_TESTIMONIALS: Testimonial[] = [
  {
    id: 'default-1',
    name: 'Budi Santoso',
    city: 'Jakarta Barat',
    role: 'Warga Kebon Jeruk',
    report_type: 'Jalan Rusak Berlubang',
    comment:
      'Lubang jalan depan gang yang bahaya banget pas malam hari akhirnya diaspal mulus setelah warga sekitar kompak lapor di UrbanPulse. Keren banget bisa liat bukti foto after-nya!',
    rating: 5,
    resolved_time: '18 Jam',
    is_active: true,
  },
  {
    id: 'default-2',
    name: 'Siti Rahmawati',
    city: 'Bandung',
    role: 'Warga Dago',
    report_type: 'Lampu Penerangan Padam',
    comment:
      'Lampu jalan padam hampir sebulan langsung menyala kembali dalam kurun 24 jam setelah tiket diverifikasi. Notifikasinya sangat jelas dari petugas berangkat sampai selesai.',
    rating: 5,
    resolved_time: '14 Jam',
    is_active: true,
  },
  {
    id: 'default-3',
    name: 'Kevin Wijaya',
    city: 'Surabaya',
    role: 'Warga Gubeng',
    report_type: 'Saluran Air / Drainase',
    comment:
      'Gak perlu kenal orang dinas atau bikin surat berbelit-belit. Cukup jepret foto dari kamera HP, lokasinya otomatis pas dan petugas dinas PU langsung meluncur.',
    rating: 5,
    resolved_time: '22 Jam',
    is_active: true,
  },
  {
    id: 'default-4',
    name: 'Rina Andriani',
    city: 'Medan',
    role: 'Warga Medan Kota',
    report_type: 'Tumpukan Sampah Liar',
    comment:
      'Suka sekali dengan transparansi sistemnya. Kita warga merasa dihargai karena setiap laporan dipantau publik dan gak hilang di tengah jalan.',
    rating: 5,
    resolved_time: '12 Jam',
    is_active: true,
  },
];

export function CitizenTestimonials() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>(FALLBACK_TESTIMONIALS);

  useEffect(() => {
    let active = true;
    const fetchTestimonials = async () => {
      try {
        const res = await api.get('/testimonials');
        if (active && res.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
          setTestimonials(res.data.data);
        }
      } catch {
        // Keep fallback testimonials if backend is unreachable
      }
    };
    fetchTestimonials();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="grid md:grid-cols-2 gap-6">
      {testimonials.map((t) => (
        <div
          key={t.id}
          className="relative p-6 sm:p-7 rounded-3xl bg-slate-900/40 border border-slate-800/80 hover:border-sky-500/40 transition-all duration-300 backdrop-blur-md flex flex-col justify-between group hover:-translate-y-1 shadow-xl"
        >
          <div>
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-sky-500/20 to-cyan-400/20 border border-sky-400/30 flex items-center justify-center font-bold text-sky-300 text-sm">
                  {t.name?.[0] || 'W'}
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
                {Array.from({ length: Math.min(5, Math.max(1, t.rating || 5)) }).map((_, i) => (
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
              Kasus: {t.report_type}
            </span>
            <span className="text-emerald-400">Tuntas dlm {t.resolved_time}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
