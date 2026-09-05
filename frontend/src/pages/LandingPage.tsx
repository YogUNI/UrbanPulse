import React, { useEffect, useRef, useState } from 'react';
import { LandingHeroGlobe } from '../components/LandingHeroGlobe';
import { DeduplicationSimulator } from '../components/DeduplicationSimulator';
import {
  Map, Brain, Truck, Camera, ShieldCheck,
  Zap, Globe, Lock, ArrowRight,
  ExternalLink, Activity, ChevronDown,
} from 'lucide-react';

/* ─── Types ──────────────────────────────────────────────── */
interface LandingPageProps {
  onEnterApp: () => void;
  onLogin: () => void;
}

/* ─── Helpers ─────────────────────────────────────────────── */
function useCountUp(target: number, duration = 1800, active = false) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    let start: number | null = null;
    const step = (ts: number) => {
      if (!start) start = ts;
      const prog = Math.min((ts - start) / duration, 1);
      setValue(Math.floor(prog * target));
      if (prog < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [active, target, duration]);
  return value;
}

function useInView(threshold = 0.2) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { threshold });
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

/* ─── Bento Card ─────────────────────────────────────────── */
interface BentoCardProps {
  icon: React.ReactNode;
  title: string;
  desc: string;
  tag: string;
  accent: string;
  large?: boolean;
}
function BentoCard({ icon, title, desc, tag, accent, large }: BentoCardProps) {
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setMouse({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={onMove}
      className={`group relative overflow-hidden rounded-2xl border border-slate-700/50 bg-slate-900/60 p-6 transition-all duration-300 hover:border-sky-500/40 hover:-translate-y-0.5 ${large ? 'md:col-span-2' : ''}`}
      style={{ backdropFilter: 'blur(12px)' }}
    >
      {/* Cursor spotlight */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: `radial-gradient(320px circle at ${mouse.x}px ${mouse.y}px, ${accent}14, transparent 70%)`,
        }}
      />
      <div className={`mb-4 w-11 h-11 rounded-xl flex items-center justify-center ${accent.replace('#', 'bg-[#')}1a]`}
        style={{ background: `${accent}1a` }}>
        <span style={{ color: accent }}>{icon}</span>
      </div>
      <div className="text-[10px] font-mono font-bold tracking-widest mb-2" style={{ color: accent }}>{tag}</div>
      <h3 className="text-base font-bold text-white mb-2">{title}</h3>
      <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
    </div>
  );
}

/* ─── Step Card ───────────────────────────────────────────── */
interface StepProps { num: number; icon: React.ReactNode; title: string; desc: string; active: boolean; }
function Step({ num, icon, title, desc, active }: StepProps) {
  return (
    <div className={`flex flex-col gap-3 p-6 rounded-2xl border transition-all duration-500 ${active ? 'border-sky-500/50 bg-sky-500/5 scale-[1.02]' : 'border-slate-700/40 bg-slate-900/40'}`}>
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-black transition-all duration-500 ${active ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/30' : 'bg-slate-800 text-slate-500'}`}>
          {num}
        </div>
        <span className={`transition-colors duration-500 ${active ? 'text-sky-400' : 'text-slate-500'}`}>{icon}</span>
      </div>
      <h4 className="font-bold text-white text-sm">{title}</h4>
      <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
    </div>
  );
}

/* ─── Stat Counter ────────────────────────────────────────── */
interface StatProps { value: number; suffix: string; prefix?: string; label: string; color: string; active: boolean; }
function Stat({ value, suffix, prefix = '', label, color, active }: StatProps) {
  const count = useCountUp(value, 1600, active);
  return (
    <div className="flex flex-col items-center gap-2 p-6">
      <div className="text-5xl md:text-6xl font-black tabular-nums" style={{ color }}>
        {prefix}{count}{suffix}
      </div>
      <div className="text-xs font-mono text-slate-400 text-center">{label}</div>
    </div>
  );
}

/* ─── Terminal Line ───────────────────────────────────────── */
interface TermLineProps { line: string; delay: number; active: boolean; }
function TermLine({ line, delay, active }: TermLineProps) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => setShow(true), delay);
    return () => clearTimeout(t);
  }, [active, delay]);
  if (!show) return null;
  const cls = line.startsWith('--') ? 'text-slate-600' : line.startsWith('#') ? 'text-emerald-400' : line.startsWith('SELECT') || line.startsWith('FROM') || line.startsWith('WHERE') || line.startsWith('CLUSTER') ? 'text-amber-300' : line.startsWith('$') ? 'text-sky-400' : 'text-slate-300';
  return <div className={`font-mono text-xs leading-6 ${cls}`}>{line}</div>;
}

/* ─── Landing Page ────────────────────────────────────────── */
export function LandingPage({ onEnterApp, onLogin }: LandingPageProps) {
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const { ref: statsRef, visible: statsVisible } = useInView();
  const { ref: termRef, visible: termVisible } = useInView();

  // Scrollytelling step switcher
  const step0Ref = useRef<HTMLDivElement>(null);
  const step1Ref = useRef<HTMLDivElement>(null);
  const step2Ref = useRef<HTMLDivElement>(null);
  const step3Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = () => setHeaderScrolled(window.scrollY > 60);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  // Step intersection
  useEffect(() => {
    const refs = [step0Ref, step1Ref, step2Ref, step3Ref];
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const idx = refs.findIndex(r => r.current === e.target);
          if (idx >= 0) setActiveStep(idx);
        }
      });
    }, { threshold: 0.5 });
    refs.forEach(r => r.current && obs.observe(r.current));
    return () => obs.disconnect();
  }, []);

  const termLines = [
    '# UrbanPulse — PostGIS Spatial Deduplication Engine',
    '--',
    'SELECT',
    '  r1.id AS primary_report,',
    '  array_agg(r2.id) AS merged_reports,',
    '  ST_AsGeoJSON(r1.location) AS location',
    'FROM reports r1',
    'JOIN reports r2',
    '  ON ST_DWithin(r1.location::geography,',
    '                r2.location::geography, 50)',
    '  AND r1.id <> r2.id',
    'WHERE r1.status = \'aktif\'',
    'GROUP BY r1.id;',
    '--',
    '# DBSCAN Hotspot Clustering (Python / Scikit-Learn)',
    '--',
    'CLUSTER_RESULT = DBSCAN(',
    '  eps=0.0005, min_samples=3,',
    '  algorithm="ball_tree",',
    '  metric="haversine"',
    ').fit(coords_rad)',
    '--',
    '$ vite build  →  0 errors, 0 warnings',
    '$ npm run dev →  ready in 312ms  ⚡',
  ];

  const bentoItems: BentoCardProps[] = [
    { icon: <Globe size={22} />, title: 'Dual-Engine Map 3D/2D', desc: 'Transisi seamless antara globe 3D luar angkasa dan satelit 2D presisi tinggi. GPU compositor CrossFade 120 FPS tanpa frame drop.', tag: 'GLOBE.GL · THREE.JS', accent: '#38bdf8', large: true },
    { icon: <Brain size={22} />, title: 'AI Spasial DBSCAN', desc: 'Klasterisasi otomatis titik rawan menggunakan machine learning Python Scikit-Learn dengan metrik Haversine.', tag: 'PYTHON · ML', accent: '#a78bfa' },
    { icon: <Truck size={22} />, title: 'Dispatch Petugas Lapangan', desc: 'Manajemen rute GPS real-time dan penugasan instan ke dinas terkait berdasarkan kategori laporan.', tag: 'GIS · ROUTING', accent: '#f59e0b' },
    { icon: <Camera size={22} />, title: 'Bukti Before & After', desc: 'Slider foto perbandingan kondisi sebelum dan sesudah perbaikan diumumkan secara transparan kepada publik.', tag: 'MEDIA · PROOF', accent: '#34d399' },
    { icon: <ShieldCheck size={22} />, title: 'Audit Trail Anti-Manipulasi', desc: 'Linimasa status transparan dan terenkripsi dari laporan terbit hingga penyelesaian. Setiap perubahan tercatat permanen.', tag: 'SECURITY · LOGS', accent: '#f87171' },
  ];

  const steps = [
    { icon: <Camera size={18} />, title: 'Tangkap & Tandai', desc: 'Warga memotret masalah infrastruktur dan menandai titik presisi GPS langsung dari peta interaktif.' },
    { icon: <Zap size={18} />, title: 'Deduplikasi PostGIS', desc: 'Sistem otomatis menyatukan suara warga sekitar dalam radius 50 meter menggunakan ST_DWithin PostGIS.' },
    { icon: <Truck size={18} />, title: 'Aksi Cepat Petugas', desc: 'Petugas menerima tiket terverifikasi dan meluncur ke lokasi dengan rute GPS yang dioptimasi.' },
    { icon: <ShieldCheck size={18} />, title: 'Validasi Transparan', desc: 'Komparasi foto sebelum-sesudah diumumkan ke publik. Audit trail permanen memastikan akuntabilitas.' },
  ];

  return (
    <div className="min-h-screen bg-[#020617] text-white overflow-x-hidden">
      {/* ═══════════════════════════════ HEADER ═════════════════════════════ */}
      <header className={`fixed top-0 left-0 right-0 z-[999] transition-all duration-300 ${headerScrolled ? 'bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/60 shadow-lg shadow-black/40' : 'bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-sky-500/30">
              <Activity size={16} className="text-white" />
            </div>
            <span className="font-black text-base tracking-tight text-white">UrbanPulse</span>
            <span className="hidden sm:flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
              System Operational
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-xs text-slate-400">
            <a href="#fitur" className="hover:text-white transition">Fitur</a>
            <a href="#simulasi" className="hover:text-white transition">Simulasi GIS</a>
            <a href="#alur" className="hover:text-white transition">Alur Kerja</a>
            <a href="#dampak" className="hover:text-white transition">Dampak</a>
            <a href="#stack" className="hover:text-white transition">Arsitektur</a>
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={onLogin} className="px-4 py-2 text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer">
              Masuk Portal
            </button>
            <button onClick={onEnterApp} className="px-4 py-2 text-xs font-bold bg-sky-500 hover:bg-sky-400 text-white rounded-xl transition shadow-lg shadow-sky-500/20 cursor-pointer">
              Eksplorasi Peta
            </button>
          </div>
        </div>
      </header>

      {/* ═══════════════════════════════ HERO ═══════════════════════════════ */}
      <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden">
        {/* Layer 1: Star field background */}
        <div className="absolute inset-0 z-0"
          style={{ background: 'radial-gradient(ellipse at 50% 50%, #0c1a2e 0%, #020617 70%)' }}>
          {/* Ambient orbs */}
          <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-[0.06]"
            style={{ background: 'radial-gradient(circle, #38bdf8, transparent)' }} />
          <div className="absolute bottom-1/3 right-1/4 w-64 h-64 rounded-full opacity-[0.04]"
            style={{ background: 'radial-gradient(circle, #818cf8, transparent)' }} />
        </div>

        {/* Layer 2: Globe (subject plane) */}
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <div className="w-full h-full max-w-4xl mx-auto opacity-90" style={{ transform: 'translateY(6%)' }}>
            <LandingHeroGlobe />
          </div>
        </div>

        {/* Layer 3: Central scrim for text readability */}
        <div className="absolute inset-0 z-20 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 60% 70% at 50% 50%, transparent 20%, #020617 90%)' }} />

        {/* Layer 4: Typography + HUD badges */}
        <div className="relative z-30 max-w-4xl mx-auto px-6 text-center flex flex-col items-center gap-6 pt-24">
          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-sky-500/30 bg-sky-500/5 text-sky-400 text-xs font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse inline-block" />
            Smart City · Tata Kelola Kota Digital
          </div>

          {/* Headline */}
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-black leading-[1.05] tracking-tight">
            <span className="text-white">Masa Depan</span>
            <br />
            <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-400 bg-clip-text text-transparent">
              Kota Cerdas
            </span>
            <br />
            <span className="text-slate-300 text-3xl md:text-4xl lg:text-5xl font-bold">
              dimulai dari warganya.
            </span>
          </h1>

          <p className="max-w-2xl text-base text-slate-400 leading-relaxed">
            Platform pelaporan infrastruktur berbasis kecerdasan spasial PostGIS, globe 3D immersif,
            dan klustering AI DBSCAN yang mengubah setiap suara warga menjadi tindakan nyata.
          </p>

          {/* CTA buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button onClick={onEnterApp}
              className="flex items-center gap-2 px-6 py-3 bg-sky-500 hover:bg-sky-400 text-white text-sm font-bold rounded-2xl transition-all shadow-2xl shadow-sky-500/30 hover:shadow-sky-400/40 hover:scale-[1.03] cursor-pointer">
              <Map size={16} />
              Jelajahi Peta Kota
              <ArrowRight size={14} />
            </button>
            <a href="#fitur"
              className="flex items-center gap-2 px-6 py-3 border border-slate-600 hover:border-slate-400 text-slate-300 hover:text-white text-sm font-bold rounded-2xl transition-all cursor-pointer">
              Pelajari Fitur
              <ChevronDown size={14} />
            </a>
          </div>

          {/* Telemetry HUD badges */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            {[
              { label: '50m PostGIS Buffer', color: '#38bdf8' },
              { label: 'DBSCAN AI Clustering', color: '#a78bfa' },
              { label: '120 FPS WebGL', color: '#34d399' },
              { label: 'Zero-Lag Reporting', color: '#f59e0b' },
            ].map(b => (
              <div key={b.label}
                className="px-3 py-1 rounded-full text-[10px] font-mono font-bold border"
                style={{ borderColor: `${b.color}40`, color: b.color, background: `${b.color}08` }}>
                {b.label}
              </div>
            ))}
          </div>
        </div>

        {/* Scroll nudge — subtle, no icon */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 text-[10px] font-mono text-slate-600 tracking-widest">
          SCROLL
        </div>
      </section>

      {/* ══════════════════════ GIS SANDBOX ══════════════════════════════════ */}
      <section id="simulasi" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="mb-10 text-center">
            <div className="text-[10px] font-mono text-sky-400 tracking-widest mb-3">LIVE DEMO · INTERACTIVE GIS</div>
            <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
              Lihat Sendiri Bagaimana<br />
              <span className="text-sky-400">PostGIS 50m Deduplication</span> Bekerja
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto text-sm leading-relaxed">
              Klik dua titik di peta. Jika dalam radius 50 meter, sistem otomatis menggabungkan
              keduanya menjadi satu tiket — persis seperti yang terjadi di backend UrbanPulse.
            </p>
          </div>
          <DeduplicationSimulator />
        </div>
      </section>

      {/* ══════════════════════ BENTO GRID ═══════════════════════════════════ */}
      <section id="fitur" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="mb-12 text-center">
            <div className="text-[10px] font-mono text-violet-400 tracking-widest mb-3">FITUR UTAMA</div>
            <h2 className="text-3xl md:text-4xl font-black text-white">
              Infrastruktur GIS Kelas Dunia,<br />
              <span className="text-violet-400">dalam satu platform.</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {bentoItems.map((item) => (
              <BentoCard key={item.title} {...item} />
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════ CITIZEN JOURNEY ══════════════════════════════ */}
      <section id="alur" className="py-24 px-6 bg-slate-950/50">
        <div className="max-w-5xl mx-auto">
          <div className="mb-12 text-center">
            <div className="text-[10px] font-mono text-emerald-400 tracking-widest mb-3">ALUR KERJA</div>
            <h2 className="text-3xl md:text-4xl font-black text-white">
              Dari Foto Warga<br />
              <span className="text-emerald-400">ke Perbaikan Nyata.</span>
            </h2>
            <p className="text-slate-400 mt-4 text-sm">4 langkah. Transparan. Terverifikasi.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {steps.map((s, i) => (
              <div key={i} ref={[step0Ref, step1Ref, step2Ref, step3Ref][i]}>
                <Step num={i + 1} icon={s.icon} title={s.title} desc={s.desc} active={activeStep === i} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════ STATS ════════════════════════════════════════ */}
      <section id="dampak" className="py-24 px-6" ref={statsRef}>
        <div className="max-w-5xl mx-auto">
          <div className="mb-12 text-center">
            <div className="text-[10px] font-mono text-amber-400 tracking-widest mb-3">DAMPAK KOTA</div>
            <h2 className="text-3xl md:text-4xl font-black text-white">
              Angka yang<br />
              <span className="text-amber-400">Berbicara Sendiri.</span>
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-0 divide-x divide-y divide-slate-800 border border-slate-800 rounded-2xl overflow-hidden bg-slate-900/40">
            <Stat value={50}  suffix="m"  label="Akurasi Spasial PostGIS"   color="#38bdf8" active={statsVisible} />
            <Stat value={120} suffix=" FPS" label="Performa WebGL Globe"    color="#34d399" active={statsVisible} />
            <Stat value={24}  suffix="h" prefix="<" label="Rata-rata Respons Perbaikan" color="#f59e0b" active={statsVisible} />
            <Stat value={100} suffix="%" label="Audit Trail Transparan"     color="#a78bfa" active={statsVisible} />
          </div>
        </div>
      </section>

      {/* ══════════════════════ TERMINAL / TECH STACK ════════════════════════ */}
      <section id="stack" className="py-24 px-6 bg-slate-950/50" ref={termRef}>
        <div className="max-w-5xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="text-[10px] font-mono text-sky-400 tracking-widest mb-3">ARSITEKTUR</div>
            <h2 className="text-3xl md:text-4xl font-black text-white mb-6">
              Dibangun oleh<br />
              <span className="text-sky-400">Engineer, untuk Kota.</span>
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed mb-8">
              Stack modern yang dipilih karena performa dan akurasi spasial — bukan sekadar tren.
              Setiap query PostGIS, setiap render Three.js, dan setiap alert real-time
              dirancang untuk skala kota besar.
            </p>
            <div className="flex flex-wrap gap-2">
              {['React 19', 'TypeScript', 'Vite', 'Tailwind CSS', 'Three.js', 'Globe.gl', 'Leaflet', 'PostGIS', 'PostgreSQL', 'Node.js', 'Express', 'Python', 'Scikit-Learn', 'Supabase'].map(t => (
                <span key={t} className="px-3 py-1 text-[10px] font-mono rounded-lg bg-slate-800 text-slate-300 border border-slate-700/60">
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* macOS-style terminal */}
          <div className="rounded-2xl overflow-hidden border border-slate-700/50 bg-slate-950 shadow-2xl shadow-black/60">
            <div className="flex items-center gap-2 px-4 py-3 bg-slate-900 border-b border-slate-800">
              <div className="w-3 h-3 rounded-full bg-rose-500" />
              <div className="w-3 h-3 rounded-full bg-amber-400" />
              <div className="w-3 h-3 rounded-full bg-emerald-400" />
              <span className="ml-3 text-[10px] font-mono text-slate-500">urbanpulse — sql + python</span>
            </div>
            <div className="p-5 min-h-[320px] overflow-y-auto">
              {termLines.map((line, i) => (
                <TermLine key={i} line={line} delay={i * 80} active={termVisible} />
              ))}
              {termVisible && (
                <div className="flex items-center gap-1 mt-1">
                  <span className="font-mono text-xs text-sky-400">$</span>
                  <span className="w-2 h-4 bg-sky-400 animate-pulse inline-block ml-1" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════ CTA FOOTER ═══════════════════════════════════ */}
      <section className="py-32 px-6 relative overflow-hidden">
        <div className="absolute inset-0 z-0"
          style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 100%, #0c2a4a 0%, #020617 60%)' }} />
        <div className="relative z-10 max-w-3xl mx-auto text-center flex flex-col items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-400 flex items-center justify-center shadow-2xl shadow-sky-500/40">
            <Globe size={28} className="text-white" />
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-white leading-tight">
            Wujudkan Kota yang<br />
            <span className="bg-gradient-to-r from-sky-400 to-cyan-300 bg-clip-text text-transparent">
              Lebih Aman & Responsif.
            </span>
          </h2>
          <p className="text-slate-400 text-base leading-relaxed max-w-lg">
            Bergabunglah dan buktikan bahwa teknologi spasial bisa membuat tata kota
            lebih transparan, akuntabel, dan berpihak pada warga.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button onClick={onEnterApp}
              className="flex items-center gap-2 px-8 py-4 bg-sky-500 hover:bg-sky-400 text-white text-sm font-black rounded-2xl transition-all shadow-2xl shadow-sky-500/40 hover:scale-[1.03] cursor-pointer">
              <Map size={18} />
              Buka Peta Kota Sekarang
              <ArrowRight size={16} />
            </button>
            <button onClick={onLogin}
              className="flex items-center gap-2 px-8 py-4 border border-slate-600 hover:border-slate-400 text-slate-300 hover:text-white text-sm font-bold rounded-2xl transition-all cursor-pointer">
              <Lock size={16} />
              Masuk Portal Resmi
            </button>
          </div>
          <a href="https://github.com/YogUNI/UrbanPulse"
            target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 text-xs text-slate-500 hover:text-slate-300 transition mt-2">
            <ExternalLink size={14} />
            github.com/YogUNI/UrbanPulse ★
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/60 py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-[10px] font-mono text-slate-600">
          <span>© 2025 UrbanPulse — Smart City Civic Reporting Platform</span>
          <span>React 19 · Three.js · PostGIS · DBSCAN · Supabase</span>
        </div>
      </footer>
    </div>
  );
}
