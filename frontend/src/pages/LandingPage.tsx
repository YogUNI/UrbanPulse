import React, { useState, useEffect, useRef } from 'react';
import { AppLogo } from '../components/AppLogo';
import { CyberParticlesCanvas } from '../components/landing/CyberParticlesCanvas';
import { CinematicHeroGlobe } from '../components/landing/CinematicHeroGlobe';
import { CitizenBeforeAfter } from '../components/landing/CitizenBeforeAfter';
import { InteractiveReportDemo } from '../components/landing/InteractiveReportDemo';
import { CitizenTestimonials } from '../components/landing/CitizenTestimonials';
import { DeduplicationSimulator } from '../components/DeduplicationSimulator';
import { LiveTicketTracker } from '../components/landing/LiveTicketTracker';
import { LiveImpactStats } from '../components/landing/LiveImpactStats';
import { DevTeamSection } from '../components/landing/DevTeamSection';
import {
  MapPin, Camera, CheckCircle2, Shield,
  ArrowRight, LogIn, UserPlus, Sparkles,
  ChevronDown, HelpCircle, Eye, Activity
} from 'lucide-react';

interface LandingPageProps {
  onEnterApp: () => void;
  onLogin: (tab?: 'login' | 'register') => void;
  onRegister: () => void;
}

const NAV_LINKS = [
  { id: 'alur', label: 'Cara Lapor' },
  { id: 'lacak-tiket', label: 'Lacak Tiket' },
  { id: 'simulator-lapor', label: 'Simulasi Lapor' },
  { id: 'komparasi', label: 'Hasil Nyata' },
  { id: 'simulasi-dedup', label: 'Teknologi 50m' },
  { id: 'testimoni', label: 'Suara Warga' },
  { id: 'tim', label: 'Pengembang' },
  { id: 'faq', label: 'FAQ' },
];

const CITIZEN_STEPS = [
  {
    step: '01',
    icon: Camera,
    title: 'Jepret Foto di Lokasi',
    desc: 'Temukan jalan berlubang, lampu padam, atau sampah liar? Cukup buka kamera HP dan ambil foto buktinya langsung di lokasi kejadian.',
    tag: 'Tanpa Formulir Ribet',
    gradient: 'from-sky-500 to-cyan-400',
  },
  {
    step: '02',
    icon: MapPin,
    title: 'GPS Terkunci & Dedup AI',
    desc: 'Koordinat presisi terisi otomatis. Jika tetangga sudah melapor di radius 50m, suaramu digabung melipatgandakan bobot prioritas penanganan.',
    tag: 'PostGIS 50m Buffer',
    gradient: 'from-cyan-400 to-emerald-400',
  },
  {
    step: '03',
    icon: CheckCircle2,
    title: 'Dinas Turun & Pantau Tuntas',
    desc: 'Laporan langsung meluncur ke tim dinas terkait. Pantau linimasa perbaikan secara terbuka dan verifikasi foto hasil pengerjaannya.',
    tag: '100% Akuntabel',
    gradient: 'from-emerald-400 to-teal-500',
  },
];

const CITIZEN_FAQS = [
  {
    q: 'Apakah layanan UrbanPulse gratis untuk seluruh warga?',
    a: 'Ya, 100% gratis selamanya! UrbanPulse adalah sarana partisipasi publik untuk mewujudkan fasilitas kota yang lebih aman, nyaman, dan bersih bagi seluruh masyarakat.',
  },
  {
    q: 'Bagaimana jika saya tidak tahu koordinat atau nama jalan persisnya?',
    a: 'Tidak perlu khawatir! Cukup izinkan akses lokasi di peramban ponselmu atau ketuk langsung titik lokasi di peta. Sistem PostGIS otomatis mencatat alamat dan koordinat GPS secara presisi.',
  },
  {
    q: 'Berapa lama laporan saya akan ditindaklanjuti oleh dinas?',
    a: 'Laporan diverifikasi dalam kurun waktu kurang dari 2 jam. Untuk kategori prioritas tinggi (jalan amblas, genangan banjir), penugasan tim reaksi cepat rata-rata beroperasi di bawah 24 jam.',
  },
  {
    q: 'Apakah saya bisa melihat peta kota tanpa perlu membuat akun?',
    a: 'Tentu saja! Klik tombol "Jelajahi Peta Tanpa Login" di bagian atas untuk langsung melihat sebaran laporan di sekitar lingkungan RT/RW Anda secara bebas.',
  },
  {
    q: 'Apakah identitas dan data pribadi saya aman saat melapor?',
    a: 'Sangat aman. UrbanPulse menerapkan enkripsi standar industri dan hanya menampilkan deskripsi insiden serta foto perbaikan kepada publik tanpa membagikan data kontak pribadimu.',
  },
];

/* ── Smooth Scroll Reveal Section Component ────────────────── */
function RevealSection({
  children,
  className = '',
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.08 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id={id}
      ref={ref}
      className={`transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] [will-change:opacity,transform] transform ${
        isVisible
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 translate-y-8 scale-[0.98]'
      } ${className}`}
    >
      {children}
    </section>
  );
}

export function LandingPage({ onEnterApp, onLogin, onRegister }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeSection, setActiveSection] = useState<string>('hero');
  const progressBarRef = useRef<HTMLDivElement>(null);

  const toggleFaq = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  // 120 FPS Scroll Progress Bar (Direct DOM update without triggering React re-renders)
  useEffect(() => {
    let ticking = false;

    const updateScrollProgress = () => {
      const winScroll = document.documentElement.scrollTop || document.body.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const scrolled = height > 0 ? (winScroll / height) * 100 : 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${scrolled}%`;
      }
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateScrollProgress);
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    updateScrollProgress();

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // 120 FPS Active Section Tracker via Browser Native IntersectionObserver (Zero layout thrashing)
  useEffect(() => {
    const sectionIds = ['hero', ...NAV_LINKS.map((l) => l.id)];
    const observedElements: HTMLElement[] = [];

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-20% 0px -55% 0px',
        threshold: 0,
      }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        observer.observe(el);
        observedElements.push(el);
      }
    });

    return () => {
      observedElements.forEach((el) => observer.unobserve(el));
      observer.disconnect();
    };
  }, []);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white selection:bg-sky-500/30 selection:text-sky-200 overflow-x-hidden font-sans relative">
      {/* ── Background Cyber Particles Canvas ── */}
      <CyberParticlesCanvas />

      {/* ══════════════════════════════════════════════════════════════
          TOP NAVIGATION BAR (With Active Indicator & Progress Bar)
      ══════════════════════════════════════════════════════════════ */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-slate-950/85 backdrop-blur-xl border-b border-slate-800/80 shadow-lg shadow-black/50 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Official Logo & Branding */}
          <div
            onClick={() => scrollTo('hero')}
            className="flex items-center gap-3 cursor-pointer select-none group"
          >
            <AppLogo size="md" glow className="shadow-lg shadow-sky-500/20 group-hover:scale-105 transition-transform" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-base tracking-tight text-white group-hover:text-sky-300 transition-colors">
                  UrbanPulse
                </span>
                <span className="hidden sm:inline-block text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  PORTAL WARGA
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden sm:block">
                Sistem Pelaporan &amp; Perbaikan Kota Cerdas
              </p>
            </div>
          </div>

          {/* Nav Links with Dynamic Active Section Pill */}
          <nav className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-slate-300 bg-slate-900/60 p-1.5 rounded-full border border-slate-800/80 backdrop-blur-md">
            {NAV_LINKS.map(link => {
              const isActive = activeSection === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => scrollTo(link.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs transition-all duration-300 cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-sky-500/25 text-sky-300 border border-sky-400/50 shadow-[0_0_14px_rgba(56,189,248,0.35)] font-bold scale-[1.02]'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#38bdf8] animate-pulse" />
                  )}
                  <span>{link.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Real Authentication & Onboarding Buttons */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onLogin('login')}
              className="px-4 py-2 text-xs font-bold text-slate-200 hover:text-white rounded-xl border border-slate-700/90 hover:border-slate-500 transition cursor-pointer flex items-center gap-1.5 bg-slate-900/60"
            >
              <LogIn size={13} className="text-sky-400" />
              <span>Masuk</span>
            </button>

            <button
              type="button"
              onClick={onRegister}
              className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 hover:from-sky-400 hover:to-cyan-400 rounded-xl transition shadow-lg shadow-sky-500/30 hover:shadow-sky-400/50 hover:scale-[1.02] cursor-pointer flex items-center gap-1.5"
            >
              <UserPlus size={13} />
              <span>Daftar Akun</span>
            </button>
          </div>
        </div>

        {/* ── Scroll Progress Bar ── */}
        <div
          ref={progressBarRef}
          className="absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-400 shadow-[0_0_10px_rgba(56,189,248,0.8)] will-change-[width] pointer-events-none"
          style={{ width: '0%' }}
        />
      </header>

      {/* ══════════════════════════════════════════════════════════════
          HERO SECTION: 3D EARTH COMMAND
      ══════════════════════════════════════════════════════════════ */}
      <section
        id="hero"
        className="relative min-h-screen flex flex-col justify-center items-center pt-24 pb-16 px-4 sm:px-6 overflow-hidden"
      >
        {/* Layer 1: Cosmic Nebula Glow Accents (Hardware-accelerated CSS radial-gradients without GPU filter-blur) */}
        <div
          className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(14, 165, 233, 0.15) 0%, rgba(14, 165, 233, 0) 70%)',
          }}
        />
        <div
          className="absolute top-10 right-10 w-[450px] h-[450px] pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(6, 182, 212, 0.12) 0%, rgba(6, 182, 212, 0) 70%)',
          }}
        />

        {/* Layer 2: 3D Interactive Three.js Earth Globe (100% Brightness & Vibrant Blue Marble) */}
        <div className="absolute inset-0 z-0 flex items-center justify-center pointer-events-auto">
          <CinematicHeroGlobe />
        </div>

        {/* Layer 3: Soft Bottom Blend Gradient (Earth remains completely bright and visible!) */}
        <div className="absolute bottom-0 inset-x-0 h-40 bg-gradient-to-t from-[#020617] via-[#020617]/60 to-transparent z-10 pointer-events-none" />

        {/* Layer 4: Cinematic Typography & CTAs with High-Legibility Shadows */}
        <div className="relative z-20 max-w-4xl mx-auto text-center flex flex-col items-center gap-6 mt-12 select-none">
          {/* Eyebrow Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-950/80 border border-sky-400/40 text-sky-300 text-xs font-semibold shadow-xl shadow-black/60 backdrop-blur-md">
            <Sparkles size={14} className="text-cyan-400" />
            <span>Gerakan Gotong Royong Digital Warga Indonesia</span>
          </div>

          {/* Main Title */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.08] text-white drop-shadow-[0_4px_30px_rgba(0,0,0,0.95)]">
            Temukan Masalah di Jalan?
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-400">
              Foto. Laporkan. Selesai.
            </span>
          </h1>

          <p className="max-w-2xl text-slate-200 text-sm sm:text-base md:text-lg leading-relaxed font-medium drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] bg-slate-950/40 px-4 py-2 rounded-2xl border border-slate-800/40 backdrop-blur-sm">
            Bukan sekadar formulir aduan biasa. UrbanPulse menghubungkan suaramu langsung ke dinas terkait
            dengan akurasi GPS presisi, navigasi peta interaktif cepat, dan pemantauan perbaikan transparan hingga tuntas.
          </p>

          {/* Main Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={onRegister}
              className="px-7 py-3.5 bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 hover:from-sky-400 hover:to-cyan-400 text-white font-black text-sm rounded-2xl transition-all shadow-xl shadow-sky-500/30 hover:scale-[1.03] cursor-pointer flex items-center gap-2"
            >
              <UserPlus size={16} />
              Daftar Akun Warga (Gratis)
              <ArrowRight size={15} />
            </button>

            <button
              type="button"
              onClick={onEnterApp}
              className="px-7 py-3.5 bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white font-bold text-sm rounded-2xl border border-slate-700/80 hover:border-slate-500 transition-all backdrop-blur-md cursor-pointer flex items-center gap-2"
            >
              <Eye size={16} className="text-sky-400" />
              Jelajahi Peta Tanpa Login
            </button>
          </div>

          {/* Floating After Effects Style Live Info Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-3xl mt-6 pt-4 border-t border-slate-800/60">
            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur-md text-left">
              <div className="text-[10px] font-mono text-emerald-400 font-bold mb-1 flex items-center gap-1.5">
                <CheckCircle2 size={12} /> STATUS: DIVERIFIKASI
              </div>
              <div className="text-xs font-bold text-white">Jalan Rusak Teraspal</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Jl. Kebon Jeruk, Jakarta Barat</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur-md text-left">
              <div className="text-[10px] font-mono text-sky-400 font-bold mb-1 flex items-center gap-1.5">
                <MapPin size={12} /> BUFFER 50 METER
              </div>
              <div className="text-xs font-bold text-white">Deduplikasi Otomatis</div>
              <div className="text-[11px] text-slate-400 mt-0.5">14 suara disatukan jadi 1 tiket</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur-md text-left">
              <div className="text-[10px] font-mono text-amber-400 font-bold mb-1 flex items-center gap-1.5">
                <Shield size={12} /> AKUNTABILITAS
              </div>
              <div className="text-xs font-bold text-white">Foto Bukti Terbuka</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Warga bisa melihat hasil kerja dinas</div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          LIVE IMPACT COUNTERS BANNER
      ══════════════════════════════════════════════════════════════ */}
      <div className="border-y border-slate-900 bg-slate-950/80 relative z-20">
        <LiveImpactStats />
      </div>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 2: 3 LANGKAH MUDAH BAGI WARGA
      ══════════════════════════════════════════════════════════════ */}
      <RevealSection id="alur" className="py-24 px-4 sm:px-6 bg-slate-950/60 border-t border-slate-900">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <div className="text-xs font-mono font-bold text-sky-400 uppercase tracking-widest mb-2">
              SEKILAS ALUR PELAPORAN
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight">
              Semudah Memotret,<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-cyan-300">
                Secepat Itu Kota Membaik.
              </span>
            </h2>
            <p className="text-slate-400 text-sm mt-4">
              Tidak perlu lagi bingung harus menghubungi dinas mana. Ikuti 3 langkah praktis ini langsung dari HP Anda.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {CITIZEN_STEPS.map((s, idx) => {
              const Icon = s.icon;
              return (
                <div
                  key={idx}
                  className="relative p-7 rounded-3xl bg-slate-900/40 border border-slate-800 hover:border-sky-500/40 transition-all duration-300 group hover:-translate-y-1 shadow-xl"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Icon size={24} className="text-sky-400" />
                    </div>
                    <span className="text-3xl font-black text-slate-700 font-mono">{s.step}</span>
                  </div>

                  <div className="text-[10px] font-mono font-bold text-sky-400 uppercase tracking-wider mb-2">
                    {s.tag}
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">{s.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </RevealSection>

      {/* ══════════════════════════════════════════════════════════════
          SECTION: LIVE TICKET TRACKER (Cek Status Tanpa Login)
      ══════════════════════════════════════════════════════════════ */}
      <RevealSection id="lacak-tiket" className="py-24 px-4 sm:px-6 border-t border-slate-900">
        <LiveTicketTracker />
      </RevealSection>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 3: INTERACTIVE REPORT PHONE DEMO
      ══════════════════════════════════════════════════════════════ */}
      <RevealSection id="simulator-lapor" className="py-24 px-4 sm:px-6 border-t border-slate-900">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest mb-2">
              SIMULATOR INTERAKTIF
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight mb-5">
              Coba Langsung di Sini.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-sky-300">
                Rasakan Praktisnya Melapor.
              </span>
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed mb-6">
              Tanpa perlu mengunduh aplikasi tambahan, peramban ponselmu langsung bertransformasi
              menjadi instrumen lapor cerdas. Klik tombol simulasi di samping untuk mencoba menjepret foto
              dan menerbitkan tiket dalam 3 langkah instan!
            </p>

            <div className="space-y-3">
              {[
                { title: 'Kamera Langsung Aktif', desc: 'Foto tidak bisa dipalsukan karena terikat tanda waktu (timestamp).' },
                { title: 'Deteksi Otomatis RT/RW', desc: 'Sistem mengenali wilayah dinas terkait tanpa perlu warga memilih manual.' },
                { title: 'Notifikasi Tiket ke Email & Web', desc: 'Pantau perkembangan pengerjaan dari mana saja secara berkala.' },
              ].map((item, i) => (
                <div key={i} className="flex gap-3 items-start">
                  <div className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-bold font-mono mt-0.5 flex-shrink-0">
                    ✓
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-200">{item.title}</div>
                    <div className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <InteractiveReportDemo />
          </div>
        </div>
      </RevealSection>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 4: SEBELUM & SESUDAH (Interactive Before/After Slider)
      ══════════════════════════════════════════════════════════════ */}
      <RevealSection id="komparasi" className="py-24 px-4 sm:px-6 bg-slate-950/60 border-t border-slate-900">
        <div className="max-w-5xl mx-auto text-center mb-12">
          <div className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-widest mb-2">
            BUKTI AKUNTABILITAS PUBLIK
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight mb-4">
            Bukan Sekadar Janji.<br />
            <span className="text-emerald-400">Lihat Hasil Perbaikan Nyata.</span>
          </h2>
          <p className="text-slate-400 text-sm max-w-xl mx-auto">
            Setiap pengerjaan oleh petugas lapangan wajib mengunggah foto komparasi sebelum dan sesudah. Warga dapat menggeser slider di bawah untuk memverifikasi hasilnya tanpa saling tumpang tindih.
          </p>
        </div>

        <CitizenBeforeAfter />
      </RevealSection>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 5: SIMULASI POSTGIS 50M DEDUPLIKASI
      ══════════════════════════════════════════════════════════════ */}
      <RevealSection id="simulasi-dedup" className="py-24 px-4 sm:px-6 border-t border-slate-900">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <div className="text-xs font-mono font-bold text-sky-400 uppercase tracking-widest mb-2">
              KENAPA LAPORANMU TIDAK AKAN JADI SPAM?
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
              Deduplikasi Cerdas 50 Meter
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
              Jika 10 orang melaporkan lubang yang sama di jalan mereka, sistem PostGIS UrbanPulse otomatis
              menggabungkannya dalam radius 50m. Suara kalian tidak terpecah, tapi justru memperkuat prioritas penanganan dinas!
            </p>
          </div>

          <DeduplicationSimulator />
        </div>
      </RevealSection>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 6: TESTIMONI & SUARA WARGA
      ══════════════════════════════════════════════════════════════ */}
      <RevealSection id="testimoni" className="py-24 px-4 sm:px-6 bg-slate-950/60 border-t border-slate-900">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <div className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest mb-2">
              SUARA MASYARAKAT
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight mb-4">
              Pengalaman Nyata Warga
            </h2>
            <p className="text-slate-400 text-sm">
              Ribuan warga telah merasakan transparansi dan kecepatan perbaikan fasilitas publik bersama UrbanPulse.
            </p>
          </div>

          <CitizenTestimonials />
        </div>
      </RevealSection>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 7: TIM PENGEMBANG RESMI URBANPULSE
      ══════════════════════════════════════════════════════════════ */}
      <RevealSection id="tim" className="py-24 px-4 sm:px-6 bg-slate-950/60 border-t border-slate-900">
        <DevTeamSection />
      </RevealSection>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 8: TANYA JAWAB WARGA (FAQ)
      ══════════════════════════════════════════════════════════════ */}
      <RevealSection id="faq" className="py-24 px-4 sm:px-6 border-t border-slate-900">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-14">
            <div className="text-xs font-mono font-bold text-sky-400 uppercase tracking-widest mb-2">
              TANYA JAWAB POPULER
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-3">
              Ada Pertanyaan? Kami Punya Jawabannya.
            </h2>
            <p className="text-slate-400 text-sm">
              Semua hal yang perlu Anda ketahui sebelum mulai menggunakan UrbanPulse.
            </p>
          </div>

          <div className="space-y-3">
            {CITIZEN_FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-800 bg-slate-900/50 overflow-hidden transition"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm text-slate-200 hover:text-white cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <HelpCircle size={16} className="text-sky-400 flex-shrink-0" />
                      {faq.q}
                    </span>
                    <ChevronDown
                      size={16}
                      className={`text-slate-400 transition-transform duration-300 flex-shrink-0 ${
                        isOpen ? 'rotate-180 text-sky-400' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs text-slate-400 leading-relaxed border-t border-slate-800/60">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </RevealSection>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 8: CITIZEN ACTION & COMMUNITY STATS CARD
      ══════════════════════════════════════════════════════════════ */}
      <RevealSection className="py-20 px-4 sm:px-6 relative overflow-hidden border-t border-slate-900 bg-slate-950/90">
        <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_100%,rgba(14,165,233,0.15),transparent_70%)] pointer-events-none" />

        <div className="relative z-10 max-w-5xl mx-auto">
          {/* Futuristic Glassmorphic Banner Card */}
          <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-slate-800 shadow-2xl backdrop-blur-xl relative overflow-hidden">
            {/* Ambient Background Glows */}
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Column: Heading & Value Proposition */}
              <div className="lg:col-span-7 space-y-4 text-left">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-bold">
                  <Sparkles size={13} className="text-cyan-400" />
                  <span>Komunitas Peduli Kota</span>
                </div>
                
                <h2 className="text-2xl sm:text-4xl font-black text-white leading-tight tracking-tight">
                  Satu Laporan Anda,
                  <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-400">
                    Menyelamatkan Ratusan Pengguna Jalan.
                  </span>
                </h2>
                
                <p className="text-slate-400 text-sm leading-relaxed max-w-xl">
                  Laporan Anda tidak berhenti di tumpukan dokumen. Teknologi deduplikasi 50m dan integrasi langsung ke dinas memastikan perbaikan diprioritaskan secara transparan.
                </p>

                {/* Quick Trust Highlights */}
                <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-semibold text-slate-300">
                  <div className="flex items-center gap-1.5 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-800">
                    <CheckCircle2 size={14} className="text-emerald-400" /> 100% Gratis & Terbuka
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-800">
                    <Shield size={14} className="text-sky-400" /> Data Aman & Terverifikasi
                  </div>
                </div>
              </div>

              {/* Right Column: Interactive Action Hub Card */}
              <div className="lg:col-span-5 flex flex-col gap-3.5 bg-slate-950/60 p-6 rounded-2xl border border-slate-800/80">
                <div className="flex items-center gap-3 pb-3 border-b border-slate-800/80">
                  <AppLogo size="md" glow />
                  <div>
                    <h4 className="text-sm font-bold text-white">Mulai Partisipasi Sekarang</h4>
                    <p className="text-[11px] text-slate-400">Pilih akses sesuai kebutuhan Anda</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onRegister}
                  className="w-full py-3.5 px-5 bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 hover:from-sky-400 hover:to-cyan-400 text-white font-black text-sm rounded-xl transition-all shadow-lg shadow-sky-500/25 hover:scale-[1.02] cursor-pointer flex items-center justify-center gap-2"
                >
                  <UserPlus size={16} />
                  <span>Daftar Akun Warga Baru</span>
                  <ArrowRight size={15} />
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onLogin('login')}
                    className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white font-bold text-xs rounded-xl border border-slate-800 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <LogIn size={14} className="text-sky-400" />
                    <span>Masuk Portal</span>
                  </button>

                  <button
                    type="button"
                    onClick={onEnterApp}
                    className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white font-bold text-xs rounded-xl border border-slate-800 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Eye size={14} className="text-cyan-400" />
                    <span>Peta Publik</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* ══════════════════════════════════════════════════════════════
          FOOTER
      ══════════════════════════════════════════════════════════════ */}
      <footer className="border-t border-slate-900 py-8 px-4 sm:px-6 bg-slate-950">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <AppLogo size="sm" />
            <span className="font-bold text-slate-400">UrbanPulse</span>
            <span>— Platform Pelaporan &amp; Perbaikan Kota Partisipatif</span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="https://github.com/YogUNI/UrbanPulse"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-300 transition"
            >
              GitHub Repository ★
            </a>
            <span>·</span>
            <span className="text-emerald-400 font-mono">120 FPS WebGL Engine Verified</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
