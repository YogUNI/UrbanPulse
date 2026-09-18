import React from 'react';
import { ExternalLink, Code2, Database, Globe, Layers, ShieldCheck, Heart } from 'lucide-react';

const TEAM = [
  {
    name: 'Yoga Gusti Rachmadi',
    role: 'Lead Architect & Fullstack GIS Engineer',
    desc: 'Pengembang arsitektur PostGIS, Spatial Deduplication, WebGL 120 FPS & Fullstack Integration.',
    avatarColor: 'from-sky-500 to-blue-600',
    github: 'https://github.com/YogUNI',
  },
  {
    name: 'Faiz Muhammad Ridho',
    role: 'Backend & Database Systems',
    desc: 'Optimasi query PostgreSQL/Supabase, REST API endpoints, autentikasi JWT & Role Access.',
    avatarColor: 'from-cyan-400 to-teal-500',
    github: 'https://github.com/YogUNI/UrbanPulse',
  },
  {
    name: 'Mahardika Putra',
    role: 'Frontend UI/UX & Interaction Design',
    desc: 'Desain visual cyber glassmorphism, responsive interface, interactive modal & animations.',
    avatarColor: 'from-purple-500 to-indigo-600',
    github: 'https://github.com/YogUNI/UrbanPulse',
  },
  {
    name: 'Ridho Putra Aulia',
    role: 'QA Engineer & Spatial Analytics',
    desc: 'Pengujian DBSCAN clustering, validasi deduplikasi 50m, geocoding & audit workflow.',
    avatarColor: 'from-emerald-400 to-green-600',
    github: 'https://github.com/YogUNI/UrbanPulse',
  },
];

export function DevTeamSection() {
  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6">
      <div className="text-center max-w-2xl mx-auto mb-14">
        <div className="text-xs font-mono font-bold text-sky-400 uppercase tracking-widest mb-2 flex items-center justify-center gap-1.5">
          <Code2 size={14} />
          <span>TIM PENGEMBANG RESMI</span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight mb-4">
          Dibuat Oleh Warga,<br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-400">
            Untuk Seluruh Kota di Indonesia.
          </span>
        </h2>
        <p className="text-slate-400 text-sm">
          UrbanPulse dibangun secara kolaboratif dengan standar industri perangkat lunak modern untuk menciptakan sarana partisipasi publik yang transparan dan akuntabel.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {TEAM.map((member, idx) => (
          <div
            key={idx}
            className="p-6 rounded-3xl bg-slate-900/40 border border-slate-800/80 hover:border-sky-500/40 transition duration-300 backdrop-blur-md flex flex-col justify-between group hover:-translate-y-1.5 shadow-xl"
          >
            <div>
              <div className="flex items-center justify-between mb-5">
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${member.avatarColor} flex items-center justify-center text-white font-black text-lg shadow-lg group-hover:scale-105 transition-transform`}>
                  {member.name.charAt(0)}
                </div>
                <a
                  href={member.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-600 transition"
                  title="Lihat Profil GitHub"
                >
                  <ExternalLink size={16} />
                </a>
              </div>

              <h4 className="text-base font-bold text-white group-hover:text-sky-300 transition-colors">
                {member.name}
              </h4>
              <div className="text-[11px] font-mono text-sky-400 font-semibold mb-2">
                {member.role}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {member.desc}
              </p>
            </div>

            <div className="pt-5 mt-4 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-500 font-mono">
              <span>UrbanPulse Core Team</span>
              <span className="text-emerald-400">Verified</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
