import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SidebarTelemetry, LogEntry } from '../components/landing/SidebarTelemetry';
import { PressureGauge } from '../components/landing/PressureGauge';
import { DbscanGlobe } from '../components/landing/DbscanGlobe';
import { DispatchSimulation } from '../components/landing/DispatchSimulation';
import { TerminalCTA } from '../components/landing/TerminalCTA';
import { DeduplicationSimulator } from '../components/DeduplicationSimulator';
import {
  Activity, Map, ShieldCheck, Zap,
  Navigation, AlertTriangle, ChevronRight,
  Database, Cpu, Clock, Layers, ArrowRight
} from 'lucide-react';

interface LandingPageProps {
  onEnterApp: () => void;
  onLogin: () => void;
}

const LOG_TEMPLATES: Omit<LogEntry, 'id' | 'time'>[] = [
  { type: 'warn', msg: '[INCOMING] Jalan Ambles · Jl. Panjang, Kebon Jeruk' },
  { type: 'ai',   msg: '[DBSCAN] Hotspot klaster #1 terdeteksi: 14 laporan baru' },
  { type: 'ok',   msg: '[POSTGIS] 3 laporan disatukan (Buffer ST_DWithin 41.2m)' },
  { type: 'info', msg: '[DISPATCH] Unit TR-08 ditugaskan ke Jl. Kebon Jeruk' },
  { type: 'warn', msg: '[INCOMING] Genangan Air 40cm · Ciledug Raya, Tangerang' },
  { type: 'ok',   msg: '[SELESAI] Tiket #7190 divalidasi dengan foto pengerjaan' },
  { type: 'ai',   msg: '[PREDICT] Probabilitas banjir meningkat: Curah hujan 78mm' },
  { type: 'info', msg: '[SYNC] Database sinkronisasi 2,847 titik spasial aktif' },
  { type: 'warn', msg: '[INCOMING] Lampu Penerangan Padam · Tol Jagorawi KM 12' },
  { type: 'ok',   msg: '[POSTGIS] Deduplikasi otomatis: 2 laporan serupa digabung' },
];

function getCurrentTimeStr(): string {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, '0')}:${d
    .getMinutes()
    .toString()
    .padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
}

export function LandingPage({ onEnterApp, onLogin }: LandingPageProps) {
  const [activeSection, setActiveSection] = useState(0);
  const [gaugeValue, setGaugeValue] = useState(12);
  const [logs, setLogs] = useState<LogEntry[]>([
    { id: 1, time: getCurrentTimeStr(), type: 'info', msg: '[SYS] UrbanPulse Node Spasial diinisialisasi' },
    { id: 2, time: getCurrentTimeStr(), type: 'ok',   msg: '[OK] Koneksi database PostgreSQL/PostGIS tersambung' },
    { id: 3, time: getCurrentTimeStr(), type: 'ai',   msg: '[AI] Mesin DBSCAN siap memindai anomali spasial' },
  ]);

  const actRefs = [
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
  ];

  // Increment gauge tension with cap
  const addGauge = useCallback((amount: number) => {
    setGaugeValue(prev => Math.min(100, prev + amount));
  }, []);

  // Periodic streaming logs
  useEffect(() => {
    let count = 4;
    const interval = setInterval(() => {
      const template = LOG_TEMPLATES[count % LOG_TEMPLATES.length];
      setLogs(prev => [
        ...prev.slice(-25),
        {
          id: count++,
          time: getCurrentTimeStr(),
          type: template.type,
          msg: template.msg,
        },
      ]);
    }, 2400);

    return () => clearInterval(interval);
  }, []);

  // Track active section on scroll
  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + window.innerHeight * 0.35;
      actRefs.forEach((ref, index) => {
        if (ref.current) {
          const top = ref.current.offsetTop;
          const height = ref.current.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            setActiveSection(index);
            // Gradually increment gauge as user scrolls deeper
            setGaugeValue(prev => Math.max(prev, (index / 5) * 85 + 10));
          }
        }
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navigateToSection = (idx: number) => {
    const target = actRefs[idx]?.current;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white selection:bg-sky-500/30 selection:text-sky-200">
      {/* ── 1. Live Surface Sidebar (Desktop) & TopBar (Mobile) ── */}
      <SidebarTelemetry
        logs={logs}
        gaugeValue={gaugeValue}
        activeSection={activeSection}
        onNavigateSection={navigateToSection}
      />

      {/* ── 2. Signature Move: The City Pressure Gauge ── */}
      <PressureGauge value={gaugeValue} />

      {/* ── 3. Main Stream Canvas (Offset for Sidebar on Large Screens) ── */}
      <main className="lg:ml-64 pt-14 lg:pt-0">

        {/* ═══ ACT 0: Telemetri Pusat / System Operational ═══ */}
        <div
          ref={actRefs[0]}
          className="min-h-screen flex flex-col justify-center px-6 lg:px-12 py-16 border-b border-slate-900 relative overflow-hidden"
        >
          {/* Subtle Ambient Background Gradient */}
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-sky-600/10 rounded-full blur-3xl pointer-events-none -mr-32 -mt-32" />

          <div className="max-w-5xl mx-auto w-full relative z-10">
            {/* Live Operational Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-300 mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>SISTEM PENGAWASAN SPASIAL AKTIF</span>
              <span className="text-slate-600">·</span>
              <span className="text-sky-400">120 FPS WEBGL</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl md:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight mb-6">
              Infrastruktur Kota Cerdas<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-500">
                Yang Mampu Mendiagnosis Dirinya Sendiri.
              </span>
            </h1>

            <p className="text-slate-400 text-sm md:text-base max-w-2xl leading-relaxed mb-8">
              Bukan sekadar formulir laporan biasa. UrbanPulse adalah sistem saraf digital perkotaan
              yang menggabungkan akurasi spasial <strong>PostGIS 50m</strong>, visualisasi <strong>Globe 3D 120 FPS</strong>,
              dan klasterisasi AI <strong>DBSCAN</strong> untuk mengatasi keluhan warga tanpa jeda birokrasi.
            </p>

            {/* Quick Metrics HUD */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
              {[
                { label: 'Akurasi Buffer', val: '50 Meter', sub: 'PostGIS ST_DWithin', color: 'text-sky-400' },
                { label: 'Render WebGL', val: '120 FPS', sub: 'Three.js Hardware Dual-Mount', color: 'text-emerald-400' },
                { label: 'Klaster Hotspot', val: '14 Area', sub: 'AI Python DBSCAN Machine Learning', color: 'text-violet-400' },
                { label: 'Respon Rata-rata', val: '< 24 Jam', sub: 'Verifikasi hingga Selesai', color: 'text-amber-400' },
              ].map(stat => (
                <div key={stat.label} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur">
                  <div className={`text-xl md:text-2xl font-black font-mono ${stat.color}`}>{stat.val}</div>
                  <div className="text-xs font-bold text-slate-200 mt-0.5">{stat.label}</div>
                  <div className="text-[9px] font-mono text-slate-500 mt-1">{stat.sub}</div>
                </div>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={onEnterApp}
                className="px-6 py-3.5 bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold rounded-xl transition shadow-xl shadow-sky-500/25 flex items-center gap-2 cursor-pointer"
              >
                <Map size={15} />
                Eksplorasi Peta Publik
                <ArrowRight size={14} />
              </button>
              <button
                onClick={() => navigateToSection(1)}
                className="px-6 py-3.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-bold rounded-xl border border-slate-800 transition flex items-center gap-2 cursor-pointer"
              >
                Uji Interaktif Sistem
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* ═══ ACT 1: Anomali Duplikat (The Problem) ═══ */}
        <div
          ref={actRefs[1]}
          className="min-h-screen flex flex-col justify-center px-6 lg:px-12 py-20 border-b border-slate-900 bg-slate-950/40"
        >
          <div className="max-w-5xl mx-auto w-full">
            <div className="max-w-2xl mb-8">
              <div className="text-[10px] font-mono text-amber-400 uppercase tracking-widest font-bold mb-2">
                02 · TANTANGAN TATA KOTA
              </div>
              <h2 className="text-2xl md:text-4xl font-black text-white leading-tight mb-4">
                Satu Lubang Jalan.<br />
                <span className="text-amber-400">Puluhan Laporan Terpisah Masuk.</span>
              </h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                Di kota berpenduduk jutaan, masalah infrastruktur yang sama sering dilaporkan oleh
                banyak warga secara independen. Sistem tradisional menciptakan puluhan tiket duplikat yang
                membebani petugas dan mengaburkan skala prioritas.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-rose-950/20 border border-rose-900/40">
                <AlertTriangle size={24} className="text-rose-400 mb-3" />
                <h3 className="text-sm font-bold text-white mb-1.5">Kelebihan Beban Manual</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Admin harus memeriksa ratusan foto dan titik manual setiap hari hanya untuk menyaring laporan ganda.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-amber-950/20 border border-amber-900/40">
                <Clock size={24} className="text-amber-400 mb-3" />
                <h3 className="text-sm font-bold text-white mb-1.5">Penanganan Terhambat</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Tiga tim dinas berbeda bisa dikirim ke koordinat yang sama karena tidak ada konsolidasi spasial.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-sky-950/20 border border-sky-900/40">
                <Database size={24} className="text-sky-400 mb-3" />
                <h3 className="text-sm font-bold text-white mb-1.5">Solusi PostGIS Otomatis</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  UrbanPulse secara matematis mendeteksi jarak euclidean di bawah 50 meter dan menggabungkan suara warga jadi 1 tiket bernilai tinggi.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ═══ ACT 2: Simulator Deduplikasi PostGIS 50m ═══ */}
        <div
          ref={actRefs[2]}
          className="min-h-screen flex flex-col justify-center px-6 lg:px-12 py-20 border-b border-slate-900"
        >
          <div className="max-w-5xl mx-auto w-full">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
              <div>
                <div className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest font-bold mb-2">
                  03 · LIVE GIS PLAYGROUND
                </div>
                <h2 className="text-2xl md:text-4xl font-black text-white leading-tight">
                  Uji Sendiri Logika<br />
                  <span className="text-emerald-400">PostGIS 50m Deduplication</span>
                </h2>
              </div>
              <p className="text-slate-400 text-xs md:text-sm max-w-md leading-relaxed">
                Klik peta di bawah untuk menaruh titik laporan pertama. Klik lagi titik kedua: jika berjarak ≤ 50 meter,
                keduanya otomatis melebur menjadi satu tiket terpadu!
              </p>
            </div>

            {/* Interactive Deduplication Simulator */}
            <div className="mb-6">
              <DeduplicationSimulator />
            </div>

            {/* Technical Proof Code Box */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 font-mono text-xs text-slate-300">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">
                // Query Produksi Riil: backend/src/controllers/reportController.js
              </div>
              <code className="text-sky-300 block overflow-x-auto leading-relaxed">
                SELECT id FROM reports WHERE ST_DWithin(location::geography, ST_MakePoint($1, $2)::geography, 50) AND status = 'aktif';
              </code>
            </div>
          </div>
        </div>

        {/* ═══ ACT 3 (THE PEAK): AI DBSCAN Clustering 3D ═══ */}
        <div
          ref={actRefs[3]}
          className="min-h-screen flex flex-col justify-center px-6 lg:px-12 py-20 border-b border-slate-900 bg-slate-950/60"
        >
          <div className="max-w-5xl mx-auto w-full">
            <div className="text-center max-w-2xl mx-auto mb-8">
              <div className="text-[10px] font-mono text-violet-400 uppercase tracking-widest font-bold mb-2">
                04 · EMOTIONAL PEAK · KECERDASAN SPASIAL 3D
              </div>
              <h2 className="text-3xl md:text-5xl font-black text-white leading-tight mb-4">
                Kota Bernapas.<br />
                <span className="text-violet-400">AI DBSCAN Memetakan Polanya.</span>
              </h2>
              <p className="text-slate-400 text-xs md:text-sm leading-relaxed">
                Ketika ratusan laporan bersatu, machine learning algoritma DBSCAN (Density-Based Spatial Clustering)
                menganalisis densitas titik untuk mengenali krisis infrastruktur skala regional secara instan.
              </p>
            </div>

            {/* 3D Interactive Hotspot Globe */}
            <DbscanGlobe
              active={activeSection >= 3}
              onIgniteComplete={() => addGauge(25)}
            />
          </div>
        </div>

        {/* ═══ ACT 4: Dispatch Lapangan & Rute GPS ═══ */}
        <div
          ref={actRefs[4]}
          className="min-h-screen flex flex-col justify-center px-6 lg:px-12 py-20 border-b border-slate-900"
        >
          <div className="max-w-5xl mx-auto w-full">
            <div className="grid lg:grid-cols-2 gap-10 items-center">
              <div>
                <div className="text-[10px] font-mono text-violet-400 uppercase tracking-widest font-bold mb-2">
                  05 · DISPATCH PETUGAS LAPANGAN
                </div>
                <h2 className="text-2xl md:text-4xl font-black text-white leading-tight mb-4">
                  Penugasan Instan.<br />
                  <span className="text-violet-400">Rute Optimal GPS Terhitung.</span>
                </h2>
                <p className="text-slate-400 text-sm leading-relaxed mb-6">
                  Setiap tiket prioritas langsung diteruskan ke petugas dinas terdekat. Petugas menerima rute
                  tercepat, riwayat laporan terduplikasi, dan foto pembanding before-after langsung di aplikasi lapangan.
                </p>

                <div className="space-y-3">
                  {[
                    { title: 'Otomasi Tiket', desc: 'Tidak ada dokumen fisik atau rapat verifikasi berhari-hari.' },
                    { title: 'Pelacakan Status Terbuka', desc: 'Warga bisa memantau status: Ditugaskan › Dikerjakan › Selesai.' },
                    { title: 'Foto Komparasi Publik', desc: 'Validasi akuntabilitas dengan bukti foto before & after pekerjaan.' },
                  ].map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-start">
                      <div className="w-5 h-5 rounded-full bg-violet-500/20 text-violet-400 flex items-center justify-center text-xs font-bold font-mono mt-0.5 flex-shrink-0">
                        {idx + 1}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-200">{item.title}</div>
                        <div className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Real-time Field Officer Dispatch Simulation */}
              <div>
                <DispatchSimulation
                  active={activeSection >= 4}
                  onDispatchComplete={() => addGauge(15)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ═══ ACT 5: Resolution · Terminal CLI & Public CTA ═══ */}
        <div
          ref={actRefs[5]}
          className="min-h-screen flex flex-col justify-center px-6 lg:px-12 py-20 bg-slate-950/80"
        >
          <div className="max-w-4xl mx-auto w-full">
            <div className="text-center max-w-xl mx-auto mb-10">
              <div className="text-[10px] font-mono text-sky-400 uppercase tracking-widest font-bold mb-2">
                06 · RESOLUSI TATA KOTA DIGITAL
              </div>
              <h2 className="text-3xl md:text-4xl font-black text-white leading-tight mb-3">
                Sistem Siap Digunakan.<br />
                <span className="text-sky-400">Jadilah Bagian dari Perubahan.</span>
              </h2>
              <p className="text-slate-400 text-xs md:text-sm leading-relaxed">
                Ketikkan perintah atau koordinat langsung pada terminal interaktif di bawah,
                atau masuk ke portal publik UrbanPulse untuk mulai menjelajahi peta kota.
              </p>
            </div>

            {/* Interactive Terminal CTA */}
            <TerminalCTA
              active={activeSection >= 5}
              onEnterApp={onEnterApp}
              onLogin={onLogin}
            />

            {/* Footer Credits */}
            <div className="mt-12 pt-8 border-t border-slate-800/80 text-center text-xs font-mono text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                © 2026 UrbanPulse · Civic Geographic Information System
              </div>
              <div className="flex gap-4">
                <a
                  href="https://github.com/YogUNI/UrbanPulse"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-slate-300 transition"
                >
                  GitHub Repository ★
                </a>
                <span>·</span>
                <span className="text-emerald-400">120 FPS Performance Verified</span>
              </div>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}
