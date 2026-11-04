import React, { useState, useRef, useCallback, useEffect } from 'react';
import { ShieldCheck, Clock, MapPin, CheckCircle2, Play, Pause, RotateCcw, AlertTriangle } from 'lucide-react';

export function CitizenBeforeAfter() {
  const [sliderPos, setSliderPos] = useState(50); // percentage 0 to 100
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  // Auto sweep demo animation (loops continuously)
  useEffect(() => {
    if (!isAutoPlaying) return;
    let direction = 1;
    const interval = setInterval(() => {
      if (isDragging.current) return;
      setSliderPos(prev => {
        if (prev >= 85) direction = -1;
        if (prev <= 15) direction = 1;
        return prev + direction * 0.55;
      });
    }, 20);
    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = Math.max(0, Math.min((x / rect.width) * 100, 100));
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
    <div className="w-full max-w-6xl mx-auto space-y-4 select-none">
      {/* Top Meta Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-400">Kasus Riil #7291:</span>
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <MapPin size={13} className="text-sky-400" /> Jl. Kebon Jeruk Raya, Jakarta Barat
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAutoPlaying(!isAutoPlaying)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-sky-400 text-xs font-mono text-sky-400 transition cursor-pointer"
          >
            {isAutoPlaying ? <Pause size={12} /> : <Play size={12} />}
            <span>{isAutoPlaying ? 'Jeda Otomatis' : 'Putar Otomatis'}</span>
          </button>

          <button
            type="button"
            onClick={() => { setSliderPos(50); }}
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
        className="relative w-full h-[450px] sm:h-[500px] lg:h-[540px] rounded-3xl overflow-hidden border border-slate-700/80 shadow-[0_20px_60px_rgba(0,0,0,0.8)] cursor-ew-resize bg-[#020617]"
      >
        {/* ═══════════════════════════════════════════════════════
            LAYER 1 (BASE / RIGHT): SESUDAH / AFTER (SOLID OPAQUE)
        ═══════════════════════════════════════════════════════ */}
        <div className="absolute inset-0 w-full h-full bg-[#030712] pointer-events-none">
          {/* Smooth Paved Asphalt Texture */}
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900/90 via-[#030712] to-emerald-950/60" />
          <div className="absolute inset-0 opacity-25 bg-[radial-gradient(#10b981_1.5px,transparent_1.5px)] [background-size:24px_24px]" />

          {/* Road Markings Lines (Crisp clean white markings) */}
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-around opacity-60">
            <div className="w-24 h-2.5 bg-white rounded-full shadow-[0_0_12px_rgba(255,255,255,0.8)]" />
            <div className="w-24 h-2.5 bg-white rounded-full shadow-[0_0_12px_rgba(255,255,255,0.8)]" />
            <div className="w-24 h-2.5 bg-white rounded-full shadow-[0_0_12px_rgba(255,255,255,0.8)]" />
          </div>

          {/* After Center Card (Anchored to the Right half) */}
          <div className="absolute top-1/2 -translate-y-1/2 right-6 sm:right-12 max-w-xs sm:max-w-sm w-full bg-[#0a0f1d] border border-emerald-500/40 p-5 sm:p-6 rounded-2xl shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded border border-emerald-500/30">
                STATUS: SELESAI DIPERBAIKI
              </span>
              <span className="text-[10px] font-mono text-slate-400">18 Jam Pengerjaan</span>
            </div>

            <h4 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <CheckCircle2 size={20} className="text-emerald-400 flex-shrink-0" />
              Aspal Baru &amp; Marka Rapi
            </h4>

            <p className="text-xs text-slate-300 leading-relaxed">
              Dikerjakan langsung oleh <strong>Dinas Bina Marga DKI</strong>. Pengendara kembali aman tanpa resiko terperosok.
            </p>

            <div className="pt-2 border-t border-slate-800 text-[10px] font-mono text-emerald-300 flex items-center justify-between">
              <span>Bukti Foto Terverifikasi</span>
              <strong>100% TUNTAS ✓</strong>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════
            LAYER 2 (TOP / LEFT): SEBELUM / BEFORE
            (100% SOLID OPAQUE, clipped by clipPath!)
        ═══════════════════════════════════════════════════════ */}
        <div
          className="absolute inset-0 w-full h-full bg-[#030712] pointer-events-none"
          style={{
            clipPath: `polygon(0 0, ${sliderPos}% 0, ${sliderPos}% 100%, 0 100%)`,
          }}
        >
          {/* Damaged Road Asphalt Texture */}
          <div className="absolute inset-0 bg-gradient-to-br from-rose-950/70 via-[#030712] to-slate-950" />
          <div className="absolute inset-0 opacity-25 bg-[radial-gradient(#ef4444_1.5px,transparent_1.5px)] [background-size:24px_24px]" />

          {/* Damaged Pothole Hazard Zone Graphic */}
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-around opacity-40">
            <div className="w-20 h-10 border-2 border-dashed border-rose-500/80 rounded-lg flex items-center justify-center text-[9px] font-mono text-rose-400 font-bold">
              AMBLES 45CM
            </div>
            <div className="w-28 h-12 border-2 border-dashed border-rose-500/80 rounded-lg flex items-center justify-center text-[9px] font-mono text-rose-400 font-bold">
              RAWAN KECELAKAAN
            </div>
            <div className="w-20 h-10 border-2 border-dashed border-rose-500/80 rounded-lg flex items-center justify-center text-[9px] font-mono text-rose-400 font-bold">
              BAHAYA HUJAN
            </div>
          </div>

          {/* Before Center Card (Anchored to the Left half) */}
          <div className="absolute top-1/2 -translate-y-1/2 left-6 sm:left-12 max-w-xs sm:max-w-sm w-full bg-[#130b11] border border-rose-500/40 p-5 sm:p-6 rounded-2xl shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold text-rose-400 bg-rose-950/80 px-2.5 py-1 rounded border border-rose-500/30">
                STATUS: DILAPORKAN WARGA
              </span>
              <span className="text-[10px] font-mono text-amber-400">14 Suara Digabung</span>
            </div>

            <h4 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <AlertTriangle size={20} className="text-rose-400 flex-shrink-0" />
              Lubang Ambles 45cm
            </h4>

            <p className="text-xs text-slate-300 leading-relaxed">
              Membahayakan pengendara motor saat hujan. 14 warga sekitar melapor di titik yang sama dalam radius 35m.
            </p>

            <div className="pt-2 border-t border-slate-800 text-[10px] font-mono text-rose-300 flex items-center justify-between">
              <span>PostGIS 50m Buffer</span>
              <strong>PRIORITAS KRITIS ⚠️</strong>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════
            FIXED CORNER BADGES (STRICTLY SEPARATED, NEVER OVERLAPPING!)
        ═══════════════════════════════════════════════════════ */}
        {/* Top-Left: SEBELUM Indicator */}
        <div className="absolute top-4 left-4 z-20 pointer-events-none">
          <div className="px-3 py-1 rounded-full bg-slate-950/90 border border-rose-500/60 text-rose-300 text-xs font-bold flex items-center gap-1.5 shadow-xl backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            <span>KONDISI SEBELUMNYA</span>
          </div>
        </div>

        {/* Top-Right: SESUDAH Indicator */}
        <div className="absolute top-4 right-4 z-20 pointer-events-none">
          <div className="px-3 py-1 rounded-full bg-slate-950/90 border border-emerald-500/60 text-emerald-300 text-xs font-bold flex items-center gap-1.5 shadow-xl backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>HASIL PERBAIKAN DINAS</span>
          </div>
        </div>

        {/* Bottom-Left: Geolocation indicator */}
        <div className="absolute bottom-4 left-4 z-20 pointer-events-none hidden sm:block">
          <div className="text-[10px] font-mono text-slate-400 bg-slate-950/80 px-2.5 py-1 rounded-lg border border-slate-800 backdrop-blur-md">
            Koordinat: -6.1820, 106.8180 (GPS Presisi)
          </div>
        </div>

        {/* Bottom-Right: Official Verification indicator */}
        <div className="absolute bottom-4 right-4 z-20 pointer-events-none hidden sm:block">
          <div className="text-[10px] font-mono text-emerald-400 bg-slate-950/80 px-2.5 py-1 rounded-lg border border-emerald-500/30 backdrop-blur-md flex items-center gap-1">
            <ShieldCheck size={12} /> Tervalidasi Publik 100%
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
          {/* Glowing central handle */}
          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-11 h-11 rounded-full bg-white text-slate-900 shadow-[0_0_24px_rgba(56,189,248,0.95)] border-2 border-sky-400 flex items-center justify-center font-black text-xs">
            <span className="tracking-tighter">‹ | ›</span>
          </div>
        </div>

        {/* Floating Center Guide Tip */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none bg-slate-950/90 backdrop-blur-md px-3.5 py-1 rounded-full border border-slate-800 text-[10px] font-mono text-slate-300 shadow-xl">
          Geser ke kiri atau kanan
        </div>
      </div>
    </div>
  );
}
