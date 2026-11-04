import React from 'react';
import { Shield, ArrowRight, ExternalLink } from 'lucide-react';
import { Report, Category } from '../types';

interface AdminViewProps {
  reports?: Report[];
  categories?: Category[];
  onRefresh?: () => void;
}

export function AdminView({ reports: _reports, categories: _categories, onRefresh: _onRefresh }: AdminViewProps) {
  const adminUrl = 'http://localhost:3001';

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-[#020617] text-white">
      <div className="max-w-md w-full bg-slate-900/90 border border-cyan-500/30 rounded-3xl p-8 text-center shadow-2xl backdrop-blur-xl space-y-6">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/25">
          <Shield size={32} />
        </div>

        <div className="space-y-2">
          <span className="text-[10px] font-mono font-bold px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
            PORTAL ADMIN TERPISAH
          </span>
          <h2 className="text-xl font-black text-white">Admin Command Center</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Dashboard administrasi dan analitik spasial sekarang beroperasi secara mandiri di{' '}
            <span className="text-cyan-400 font-mono font-bold">http://localhost:3001</span> agar tidak mengganggu kecepatan portal warga.
          </p>
        </div>

        <a
          href={adminUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-sm shadow-xl shadow-cyan-500/25 transition-all hover:scale-[1.02] cursor-pointer"
        >
          <span>Buka Admin Command Center</span>
          <ArrowRight size={16} />
        </a>

        <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
          <ExternalLink size={12} className="text-cyan-400" />
          <span>Jalankan via: <code className="text-slate-300 font-mono bg-slate-950 px-1.5 py-0.5 rounded">npm --prefix admin run dev</code></span>
        </div>
      </div>
    </div>
  );
}

export default AdminView;
