import React from 'react';
import { Users, Sparkles, Clock, CheckCircle2, ShieldAlert, Cpu } from 'lucide-react';

const STATS = [
  {
    icon: CheckCircle2,
    value: '98.4%',
    label: 'Tingkat Kepuasan Publik',
    desc: 'Berdasarkan verifikasi foto after perbaikan',
    color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  },
  {
    icon: Clock,
    value: '< 2 Jam',
    label: 'Waktu Respon Cepat',
    desc: 'Diverifikasi & ditugaskan langsung ke dinas PU',
    color: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
  },
  {
    icon: Cpu,
    value: '50 Meter',
    label: 'Radius Buffer PostGIS',
    desc: 'Deduplikasi otomatis anti-spam & anti-duplikasi',
    color: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  },
  {
    icon: Users,
    value: '100% Bebas Pungli',
    label: 'Transparansi Penuh',
    desc: 'Audit trail terbuka dapat dipantau seluruh warga',
    color: 'text-purple-400 border-purple-500/30 bg-purple-500/10',
  },
];

export function LiveImpactStats() {
  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {STATS.map((s, idx) => {
          const Icon = s.icon;
          return (
            <div
              key={idx}
              className="p-6 rounded-3xl bg-slate-900/40 border border-slate-800/80 backdrop-blur-md hover:border-slate-700 transition duration-300 group hover:-translate-y-1 shadow-lg shadow-black/40 relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center ${s.color}`}>
                  <Icon size={20} />
                </div>
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">LIVE DATA</span>
              </div>
              <div className="text-3xl font-black text-white tracking-tight group-hover:text-sky-300 transition-colors">
                {s.value}
              </div>
              <div className="text-xs font-bold text-slate-200 mt-1">
                {s.label}
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                {s.desc}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
