import React, { useState, useEffect, useRef } from 'react';
import { Terminal as TerminalIcon, ArrowRight, Lock, MapPin, Send, Check } from 'lucide-react';

interface TerminalCTAProps {
  onEnterApp: () => void;
  onLogin: () => void;
  active: boolean;
}

const TERMINAL_OUTPUTS = [
  { text: '$ urbanpulse-agent --listen 0.0.0.0:5000 --postgis-spatial-engine', delay: 100, color: 'text-sky-400' },
  { text: '[INIT] Menghubungkan cluster PostGIS pada supabase://db.urbanpulse...', delay: 600, color: 'text-slate-400' },
  { text: '[OK] Ekstensi Spasial terverifikasi: PostGIS 3.4.2 + GDAL 3.8.3', delay: 1100, color: 'text-emerald-400' },
  { text: '[AI] DBSCAN Engine siap: 13 klaster hotspot terpantau di 17 provinsi', delay: 1600, color: 'text-violet-400' },
  { text: '[SYNC] Buffer ST_DWithin 50m aktif — siap memproses pelaporan warga', delay: 2100, color: 'text-amber-300' },
  { text: '====================================================================', delay: 2400, color: 'text-slate-700' },
  { text: 'Sistem siap menerima koordinat baru. Ketik alamat/koordinat di bawah:', delay: 2700, color: 'text-slate-300' },
];

export function TerminalCTA({ onEnterApp, onLogin, active }: TerminalCTAProps) {
  const [lines, setLines] = useState<{ text: string; color: string }[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const terminalScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    setLines([]);
    TERMINAL_OUTPUTS.forEach(item => {
      const timer = setTimeout(() => {
        setLines(prev => [...prev, { text: item.text, color: item.color }]);
      }, item.delay);
      return () => clearTimeout(timer);
    });
  }, [active]);

  useEffect(() => {
    if (terminalScrollRef.current) {
      terminalScrollRef.current.scrollTop = terminalScrollRef.current.scrollHeight;
    }
  }, [lines, submittedMessage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputValue.trim();
    if (!clean) return;

    setLines(prev => [
      ...prev,
      { text: `› LAPOR_LOKASI: "${clean}"`, color: 'text-sky-300' },
      { text: `[PROSES] Menghitung geocoding & PostGIS buffer 50m...`, color: 'text-amber-400' },
      { text: `[SUKSES] Tiket berhasil diteruskan ke antrean verifikasi publik!`, color: 'text-emerald-400' },
    ]);
    setInputValue('');
    setSubmittedMessage(clean);

    setTimeout(() => {
      onEnterApp();
    }, 1200);
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-700/80 bg-slate-950 shadow-2xl">
      {/* Terminal Titlebar */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-rose-500/80" />
          <div className="w-3 h-3 rounded-full bg-amber-500/80" />
          <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
          <span className="ml-2 text-xs font-mono text-slate-400 flex items-center gap-1.5">
            <TerminalIcon size={13} className="text-slate-500" />
            urbanpulse-cli — zsh (spatial-node)
          </span>
        </div>
        <span className="text-[10px] font-mono text-slate-500">120 FPS WebGL Engine</span>
      </div>

      {/* Terminal Screen Body */}
      <div
        ref={terminalScrollRef}
        className="p-5 h-64 overflow-y-auto font-mono text-xs leading-relaxed space-y-1.5 select-text bg-slate-950/90"
      >
        {lines.map((line, idx) => (
          <div key={idx} className={line.color}>
            {line.text}
          </div>
        ))}

        {submittedMessage && (
          <div className="p-2.5 rounded bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 text-xs font-mono animate-in fade-in">
            ✓ Lokasi <strong>"{submittedMessage}"</strong> tercatat. Membuka portal peta sekarang...
          </div>
        )}

        <div className="flex items-center gap-1 text-sky-400">
          <span>›</span>
          <span className="w-2 h-4 bg-sky-400 animate-pulse" />
        </div>
      </div>

      {/* Live Input Field (Per Live Surface Grammar 2.3) */}
      <div className="p-4 bg-slate-900/60 border-t border-slate-800">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-500 font-mono text-xs">
              ›
            </div>
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              placeholder="Ketik nama jalan atau koordinat (contoh: Jl. MH Thamrin / -6.2088, 106.8456)..."
              className="w-full bg-slate-950 border border-slate-700/80 focus:border-sky-500 rounded-xl pl-7 pr-3 py-2.5 text-xs font-mono text-white placeholder-slate-600 outline-none transition"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold font-mono rounded-xl transition flex items-center gap-1.5 cursor-pointer flex-shrink-0"
          >
            <Send size={12} /> Kirim Titik
          </button>
        </form>

        {/* Action Shortcuts */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/60">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={onEnterApp}
              className="px-4 py-2 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-sky-500/20 flex items-center gap-2 cursor-pointer"
            >
              <MapPin size={13} />
              Jelajahi Peta Publik Tanpa Login
              <ArrowRight size={13} />
            </button>
            <button
              onClick={onLogin}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
            >
              <Lock size={13} />
              Masuk Portal Petugas / Admin
            </button>
          </div>
          <div className="text-[10px] font-mono text-slate-500">
            Open Source Civic Tech · PostGIS 3.4
          </div>
        </div>
      </div>
    </div>
  );
}
