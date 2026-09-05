import React, { useState } from 'react';
import { AppLogo } from '../components/AppLogo';
import { CyberParticlesCanvas } from '../components/landing/CyberParticlesCanvas';
import { CinematicHeroGlobe } from '../components/landing/CinematicHeroGlobe';
import { CitizenBeforeAfter } from '../components/landing/CitizenBeforeAfter';
import { InteractiveReportDemo } from '../components/landing/InteractiveReportDemo';
import { CitizenTestimonials } from '../components/landing/CitizenTestimonials';
import { DeduplicationSimulator } from '../components/DeduplicationSimulator';
import {
  MapPin, Camera, CheckCircle2, Shield,
  ArrowRight, LogIn, UserPlus, Sparkles,
  ChevronDown, HelpCircle, Eye, Activity,
  Layers, Smartphone, BellRing, Heart,
  ShieldAlert, RefreshCw, Zap, Award
} from 'lucide-react';

interface LandingPageProps {
  onEnterApp: () => void;
  onLogin: (tab?: 'login' | 'register') => void;
  onRegister: () => void;
}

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

export function LandingPage({ onEnterApp, onLogin, onRegister }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleFaq = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white selection:bg-sky-500/30 selection:text-sky-200 overflow-x-hidden font-sans relative">
      {/* ── Background Cyber Particles Canvas ── */}
      <CyberParticlesCanvas />

      {/* ══════════════════════════════════════════════════════════════
          TOP NAVIGATION BAR (Official AppLogo + Glassmorphism)
      ══════════════════════════════════════════════════════════════ */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/80 shadow-lg shadow-black/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Official Logo & Branding */}
          <div className="flex items-center gap-3">
            <AppLogo size="md" glow className="shadow-lg shadow-sky-500/20" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-base tracking-tight text-white">UrbanPulse</span>
                <span className="hidden sm:inline-block text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  PORTAL WARGA
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden sm:block">
                Sistem Pelaporan &amp; Perbaikan Kota Cerdas
              </p>
            </div>
          </div>

          {/* Quick Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-slate-300">
            <a href="#alur" className="hover:text-sky-400 transition">Cara Lapor</a>
            <a href="#simulator-lapor" className="hover:text-sky-400 transition">Simulasi Lapor</a>
            <a href="#komparasi" className="hover:text-sky-400 transition">Hasil Nyata</a>
            <a href="#simulasi-dedup" className="hover:text-sky-400 transition">Teknologi 50m</a>
            <a href="#testimoni" className="hover:text-sky-400 transition">Suara Warga</a>
            <a href="#faq" className="hover:text-sky-400 transition">Tanya Jawab</a>
          </nav>

          {/* Real Authentication & Onboarding Buttons */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => onLogin('login')}
              className="px-4 py-2 text-xs font-bold text-slate-200 hover:text-white rounded-xl border border-slate-700/90 hover:border-slate-500 transition cursor-pointer flex items-center gap-1.5 bg-slate-900/60"
            >
              <LogIn size={13} className="text-sky-400" />
              <span>Masuk</span>
            </button>

            <button
              onClick={onRegister}
              className="px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 hover:from-sky-400 hover:to-cyan-400 rounded-xl transition shadow-lg shadow-sky-500/30 hover:shadow-sky-400/50 hover:scale-[1.02] cursor-pointer flex items-center gap-1.5"
            >
              <UserPlus size={13} />
              <span>Daftar Akun</span>
            </button>
          </div>
        </div>
      </header>

      {/* ══════════════════════════════════════════════════════════════
          HERO SECTION: 3D EARTH COMMAND (With Close-Up Camera Transitions)
      ══════════════════════════════════════════════════════════════ */}
      <section className="relative min-h-screen flex flex-col justify-center items-center pt-24 pb-16 px-4 sm:px-6 overflow-hidden">
        {/* Layer 1: Cosmic Nebula Glow Accents */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-sky-500/15 rounded-full blur-[160px] pointer-events-none" />
        <div className="absolute top-10 right-10 w-[400px] h-[400px] bg-cyan-400/10 rounded-full blur-[120px] pointer-events-none" />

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
            dengan akurasi GPS presisi, visualisasi peta 3D 120 FPS, dan pemantauan perbaikan transparan hingga tuntas.
          </p>

          {/* Main Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <button
              onClick={onRegister}
              className="px-7 py-3.5 bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 hover:from-sky-400 hover:to-cyan-400 text-white font-black text-sm rounded-2xl transition-all shadow-xl shadow-sky-500/30 hover:scale-[1.03] cursor-pointer flex items-center gap-2"
            >
              <UserPlus size={16} />
              Daftar Akun Warga (Gratis)
              <ArrowRight size={15} />
            </button>

            <button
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
          SECTION 2: 3 LANGKAH MUDAH BAGI WARGA
      ══════════════════════════════════════════════════════════════ */}
      <section id="alur" className="py-24 px-4 sm:px-6 bg-slate-950/60 border-t border-slate-900">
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
      </section>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 3: INTERACTIVE REPORT PHONE DEMO
      ══════════════════════════════════════════════════════════════ */}
      <section id="simulator-lapor" className="py-24 px-4 sm:px-6 border-t border-slate-900">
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
      </section>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 4: SEBELUM & SESUDAH (Interactive Before/After Slider)
      ══════════════════════════════════════════════════════════════ */}
      <section id="komparasi" className="py-24 px-4 sm:px-6 bg-slate-950/60 border-t border-slate-900">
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
      </section>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 5: SIMULASI POSTGIS 50M DEDUPLIKASI
      ══════════════════════════════════════════════════════════════ */}
      <section id="simulasi-dedup" className="py-24 px-4 sm:px-6 border-t border-slate-900">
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
      </section>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 6: TESTIMONI & SUARA WARGA
      ══════════════════════════════════════════════════════════════ */}
      <section id="testimoni" className="py-24 px-4 sm:px-6 bg-slate-950/60 border-t border-slate-900">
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
      </section>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 7: TANYA JAWAB WARGA (FAQ)
      ══════════════════════════════════════════════════════════════ */}
      <section id="faq" className="py-24 px-4 sm:px-6 border-t border-slate-900">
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
      </section>

      {/* ══════════════════════════════════════════════════════════════
          SECTION 8: GRAND FINALE CITIZEN CALL TO ACTION
      ══════════════════════════════════════════════════════════════ */}
      <section className="py-28 px-4 sm:px-6 relative overflow-hidden text-center border-t border-slate-900 bg-slate-950/80">
        <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_100%,rgba(14,165,233,0.18),transparent_70%)] pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto space-y-6">
          {/* Official Logo in CTA */}
          <div className="flex justify-center">
            <AppLogo size="xl" glow className="shadow-2xl shadow-sky-500/30" />
          </div>

          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white leading-tight">
            Suaramu, Kotamu.
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-400">
              Wujudkan Kota yang Nyaman Bersama.
            </span>
          </h2>

          <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            Daftar akun warga gratis sekarang dan jadilah bagian dari perubahan nyata tata kelola kota digital yang transparan, modern, dan responsif.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-4">
            <button
              onClick={onRegister}
              className="px-8 py-4 bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 hover:from-sky-400 hover:to-cyan-400 text-white font-black text-sm rounded-2xl transition-all shadow-2xl shadow-sky-500/30 hover:scale-[1.03] cursor-pointer flex items-center gap-2"
            >
              <UserPlus size={16} />
              Daftar Akun Warga Sekarang
              <ArrowRight size={16} />
            </button>

            <button
              onClick={() => onLogin('login')}
              className="px-8 py-4 bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white font-bold text-sm rounded-2xl border border-slate-700 transition cursor-pointer flex items-center gap-2"
            >
              <LogIn size={16} className="text-sky-400" />
              Masuk ke Akun Anda
            </button>
          </div>
        </div>
      </section>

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
