import React, { useState, useRef, useCallback, useEffect } from 'react';
import { ShieldCheck, Clock, MapPin, CheckCircle2, Play, Pause, RotateCcw } from 'lucide-react';

export function CitizenBeforeAfter() {
  const [sliderPos, setSliderPos] = useState(50); // percentage 0 to 100
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  // Auto sweep demo animation
  useEffect(() => {
    if (!isAutoPlaying) return;
    let direction = 1;
    const interval = setInterval(() => {
      setSliderPos(prev => {
        if (prev >= 88) direction = -1;
        if (prev <= 12) direction = 1;
        return prev + direction * 0.8;
      });
    }, 24);
    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.max(0, Math.min((x / rect.width) * 100, 100));
    setSliderPos(percent);
    setIsAutoPlaying(false);
  }, []);

  const onMouseDown = () => { isDragging.current = true; };
  const onTouchStart = () => { isDragging.current = true; };

  const onMouseMove = (e: React.MouseEvent) => {
    if (isDragging.current) handleMove(e.clientX);
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (isDragging.current && e.touches[0]) handleMove(e.touches[0].clientX);
  };

  const onMouseUp = () => { isDragging.current = false; };
  const onTouchEnd = () => { isDragging.current = false; };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4 select-none">
      {/* Interactive Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-400">Kasus Riil #7291:</span>
          <span className="text-xs font-bold text-white">Jl. Kebon Jeruk Raya, Jakarta Barat</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAutoPlaying(!isAutoPlaying)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-sky-400 text-xs font-mono text-sky-400 transition cursor-pointer"
          >
            {isAutoPlaying ? <Pause size={12} /> : <Play size={12} />}
            <span>{isAutoPlaying ? 'Jeda Otomatis' : 'Putar Otomatis'}</span>
          </button>

          <button
            onClick={() => { setSliderPos(50); setIsAutoPlaying(false); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-600 text-xs font-mono text-slate-400 hover:text-white transition cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>Reset (50%)</span>
          </button>
        </div>
      </div>

      {/* Main Split Slider Canvas */}
      <div
        ref={containerRef}
        onMouseMove={onMouseMove}
        onTouchMove={onTouchMove}
        onMouseUp={onMouseUp}
        onTouchEnd={onTouchEnd}
        onMouseLeave={onMouseUp}
        onClick={e => handleMove(e.clientX)}
        className="relative w-full h-[400px] sm:h-[480px] rounded-3xl overflow-hidden border border-slate-700/80 shadow-[0_20px_60px_rgba(0,0,0,0.8)] cursor-ew-resize bg-slate-950"
      >
        {/* ═══════════════════════════════════════════════════════
            LAYER A (RIGHT): SESUDAH / AFTER (Full width base)
        ═══════════════════════════════════════════════════════ */}
        <div className="absolute inset-0 w-full h-full bg-slate-950 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
          {/* Visual Road Representation (Smooth Paved Road with Crisp Markings) */}
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950/50" />
          {/* Subtle Road Asphalt Texture */}
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#10b981_1.5px,transparent_1.5px)] [background-size:20px_20px]" />
          {/* Road Markings Lines */}
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-around opacity-40">
            <div className="w-20 h-2 bg-white rounded-full shadow-[0_0_10px_white]" />
            <div className="w-20 h-2 bg-white rounded-full shadow-[0_0_10px_white]" />
            <div className="w-20 h-2 bg-white rounded-full shadow-[0_0_10px_white]" />
          </div>

          {/* After Content Header */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center gap-2 backdrop-blur-md shadow-lg shadow-emerald-500/20">
              <CheckCircle2 size={15} className="text-emerald-400" />
              SESUDAH: PERBAIKAN TUNTAS
            </div>
            <div className="text-xs font-mono text-emerald-400 font-bold bg-slate-900/80 px-3 py-1 rounded-lg border border-emerald-500/30">
              Selesai dalam 18 Jam
            </div>
          </div>

          {/* After Center Card */}
          <div className="relative z-10 text-right max-w-sm ml-auto space-y-3 bg-slate-950/75 backdrop-blur-xl p-6 rounded-2xl border border-emerald-500/30 shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center ml-auto">
              <ShieldCheck size={26} />
            </div>
            <h4 className="text-xl sm:text-2xl font-black text-white leading-tight">
              Aspal Baru &amp; Marka Rapi
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Dikerjakan oleh <strong>Dinas Bina Marga DKI</strong>. Laporan ditutup otomatis dengan bukti foto terverifikasi bagi warga.
            </p>
            <div className="inline-block text-[10px] font-mono text-emerald-300 bg-emerald-950/60 px-2.5 py-1 rounded border border-emerald-500/30 font-bold">
              ✓ TERVALIDASI WARGA 100%
            </div>
          </div>

          {/* After Footer */}
          <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/80 pt-3">
            <span className="font-mono text-emerald-400 text-[11px]">Tiket Resmi #7291-SLS</span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <MapPin size={13} className="text-emerald-400" /> Bebas Hambatan
            </span>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════
            LAYER B (LEFT): SEBELUM / BEFORE
            (Clipped cleanly using clip-path, NEVER squeezing text!)
        ═══════════════════════════════════════════════════════ */}
        <div
          className="absolute inset-0 w-full h-full bg-slate-950 flex flex-col justify-between p-6 sm:p-10 pointer-events-none"
          style={{
            clipPath: `polygon(0 0, ${sliderPos}% 0, ${sliderPos}% 100%, 0 100%)`,
          }}
        >
          {/* Visual Road Representation (Damaged Road with Pothole Danger Zone) */}
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-rose-950/40 to-slate-900" />
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#ef4444_1.5px,transparent_1.5px)] [background-size:20px_20px]" />

          {/* Hazard Pattern Strips */}
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-around opacity-30">
            <div className="w-16 h-8 border-2 border-dashed border-rose-500 rounded-lg" />
            <div className="w-24 h-12 border-2 border-dashed border-rose-500 rounded-lg flex items-center justify-center text-xs font-mono text-rose-500 font-bold">
              LUBANG 45CM
            </div>
            <div className="w-16 h-8 border-2 border-dashed border-rose-500 rounded-lg" />
          </div>

          {/* Before Content Header */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="px-3.5 py-1.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-bold flex items-center gap-2 backdrop-blur-md shadow-lg shadow-rose-500/20">
              <Clock size={15} className="text-rose-400" />
              SEBELUM: DILAPORKAN WARGA
            </div>
            <div className="text-xs font-mono text-rose-400 font-bold bg-slate-900/80 px-3 py-1 rounded-lg border border-rose-500/30">
              14 Laporan Serentak
            </div>
          </div>

          {/* Before Center Card */}
          <div className="relative z-10 text-left max-w-sm space-y-3 bg-slate-950/75 backdrop-blur-xl p-6 rounded-2xl border border-rose-500/30 shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <span className="text-xl">⚠️</span>
            </div>
            <h4 className="text-xl sm:text-2xl font-black text-white leading-tight">
              Lubang Ambles 45cm
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Membahayakan pengendara motor saat hujan. Dilaporkan oleh <strong>14 warga sekitar</strong> melalui UrbanPulse.
            </p>
            <div className="inline-block text-[10px] font-mono text-rose-300 bg-rose-950/60 px-2.5 py-1 rounded border border-rose-500/30 font-bold">
              PRIORITAS KRITIS (BUFFER 50M)
            </div>
          </div>

          {/* Before Footer */}
          <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/80 pt-3">
            <span className="flex items-center gap-1.5 text-slate-300">
              <MapPin size={13} className="text-rose-400" /> GPS Terkunci Otomatis
            </span>
            <span className="font-mono text-rose-400 text-[11px]">Kategori: Jalan Rusak</span>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════
            DIVIDER LINE & DRAGGABLE HANDLE
        ═══════════════════════════════════════════════════════ */}
        <div
          onMouseDown={onMouseDown}
          onTouchStart={onTouchStart}
          className="absolute top-0 bottom-0 w-1 bg-gradient-to-b from-sky-400 via-white to-cyan-400 cursor-ew-resize z-30"
          style={{ left: `${sliderPos}%` }}
        >
          {/* Outer glow ring */}
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-11 h-11 rounded-full bg-white text-slate-900 shadow-[0_0_28px_rgba(56,189,248,0.95)] border-2 border-sky-400 flex items-center justify-center font-black text-xs">
            <span className="tracking-tighter">‹ | ›</span>
          </div>
        </div>

        {/* Floating Instruction Guide */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none bg-slate-950/85 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-slate-800 text-[10.5px] font-mono text-slate-300 shadow-xl">
          Geser garis tengah untuk melihat perbandingan
        </div>
      </div>
    </div>
  );
}
