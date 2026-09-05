import React, { useState, useRef, useCallback } from 'react';
import { ShieldCheck, Clock, MapPin, CheckCircle2 } from 'lucide-react';

export function CitizenBeforeAfter() {
  const [sliderPos, setSliderPos] = useState(50); // percentage 0 to 100
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.max(5, Math.min((x / rect.width) * 100, 95));
    setSliderPos(percent);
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
    <div
      ref={containerRef}
      onMouseMove={onMouseMove}
      onTouchMove={onTouchMove}
      onMouseUp={onMouseUp}
      onTouchEnd={onTouchEnd}
      onMouseLeave={onMouseUp}
      className="relative w-full max-w-4xl mx-auto h-[380px] sm:h-[460px] rounded-3xl overflow-hidden select-none border border-slate-700/80 shadow-2xl cursor-ew-resize bg-slate-950"
    >
      {/* ── AFTER Image & Card (Background layer) ── */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950/40 flex items-center justify-center overflow-hidden">
        {/* Decorative Grid */}
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px]" />

        {/* Visual representation of repaired street */}
        <div className="relative z-10 w-full h-full flex flex-col justify-between p-6 sm:p-10">
          <div className="flex items-center justify-between">
            <div className="px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 size={14} className="text-emerald-400" />
              HASIL PERBAIKAN SELESAI
            </div>
            <div className="text-[11px] font-mono text-emerald-400/80 hidden sm:block">
              Tiket #7291 · Selesai dalam 18 Jam
            </div>
          </div>

          <div className="my-auto text-center space-y-3 max-w-md mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/20">
              <ShieldCheck size={32} />
            </div>
            <h4 className="text-xl sm:text-2xl font-black text-white">
              Jalan Aspal Mulus &amp; Marka Baru
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Dikerjakan oleh <strong>Dinas Bina Marga &amp; Tata Ruang</strong> setelah menerima 14 laporan warga yang disatukan secara otomatis.
            </p>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 border-t border-emerald-500/20 pt-3">
            <span className="flex items-center gap-1.5 text-slate-300">
              <MapPin size={13} className="text-emerald-400" /> Jl. Kebon Jeruk Raya No. 42
            </span>
            <span className="font-mono text-emerald-400 text-[10px]">VERIFIKASI PUBLIK 100%</span>
          </div>
        </div>
      </div>

      {/* ── BEFORE Layer (Clipped by slider percentage) ── */}
      <div
        className="absolute inset-y-0 left-0 overflow-hidden bg-gradient-to-br from-slate-950 via-rose-950/40 to-slate-900 border-r border-sky-400"
        style={{ width: `${sliderPos}%` }}
      >
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#ef4444_1px,transparent_1px)] [background-size:24px_24px]" />

        <div className="relative z-10 w-full h-full flex flex-col justify-between p-6 sm:p-10 min-w-[320px] sm:min-w-[460px]">
          <div className="flex items-center justify-between">
            <div className="px-3.5 py-1.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2">
              <Clock size={14} className="text-rose-400" />
              KONDISI SEBELUMNYA (DILAPORKAN)
            </div>
          </div>

          <div className="my-auto text-left space-y-3 max-w-md">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shadow-xl shadow-rose-500/20">
              <span className="text-2xl">⚠️</span>
            </div>
            <h4 className="text-xl sm:text-2xl font-black text-white">
              Lubang Ambles 45cm &amp; Rawan Kecelakaan
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Dilaporkan oleh <strong>14 warga sekitar</strong> secara bersamaan dalam radius 35 meter. Sistem otomatis menaikkan ke status <em>Prioritas Kritis</em>.
            </p>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 border-t border-rose-500/20 pt-3">
            <span className="flex items-center gap-1.5 text-slate-300">
              <MapPin size={13} className="text-rose-400" /> Posisi GPS Akurat PostGIS
            </span>
          </div>
        </div>
      </div>

      {/* ── Draggable Split Handle ── */}
      <div
        onMouseDown={onMouseDown}
        onTouchStart={onTouchStart}
        className="absolute top-0 bottom-0 w-1 bg-gradient-to-b from-sky-400 via-white to-cyan-400 cursor-ew-resize z-30"
        style={{ left: `${sliderPos}%` }}
      >
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-white text-slate-900 shadow-[0_0_24px_rgba(56,189,248,0.8)] border-2 border-sky-400 flex items-center justify-center font-bold text-xs">
          <span>‹ ›</span>
        </div>
      </div>

      {/* Instruction Badge */}
      <div className="absolute bottom-4 right-4 z-20 pointer-events-none bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-800 text-[10px] font-mono text-slate-400 hidden sm:block">
        Geser ke kiri / kanan untuk perbandingan
      </div>
    </div>
  );
}
