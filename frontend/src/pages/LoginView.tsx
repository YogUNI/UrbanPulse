import React, { useState, useRef, useEffect, useMemo } from 'react';
import { LogIn, UserPlus, Eye, EyeOff, MapPin, TrendingUp, Shield, ArrowLeft, Sparkles, Lock } from 'lucide-react';
import { AppLogo } from '../components/AppLogo';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';


// ─── 3D Globe (Canvas) ────────────────────────────────────────────────────────
const GlobeCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let angle = 0;
    let rafId: number;

    const hotspots: { lat: number; lon: number; color: [number, number, number] }[] = [
      { lat: 0.17, lon: 0.5,  color: [239, 68, 68]   },
      { lat: 0.32, lon: 1.9,  color: [249, 115, 22]  },
      { lat: -0.12, lon: 3.3, color: [234, 179, 8]   },
      { lat: 0.52, lon: 5.1,  color: [239, 68, 68]   },
      { lat: -0.38, lon: 2.2, color: [249, 115, 22]  },
      { lat: 0.08, lon: 4.4,  color: [234, 179, 8]   },
      { lat: 0.42, lon: 0.95, color: [239, 68, 68]   },
      { lat: -0.22, lon: 1.05,color: [249, 115, 22]  },
      { lat: 0.58, lon: 3.75, color: [239, 68, 68]   },
      { lat: -0.05, lon: 2.7, color: [96, 165, 250]  },
      { lat: 0.28, lon: 0.2,  color: [167, 139, 250] },
    ];

    const draw = () => {
      const W = canvas.width;
      const H = canvas.height;
      const cx = W / 2;
      const cy = H / 2;
      const R = 138;
      const t = Date.now();

      ctx.clearRect(0, 0, W, H);

      // 1. Outer atmosphere glow
      const atmo = ctx.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 1.75);
      atmo.addColorStop(0, 'rgba(59,130,246,0.22)');
      atmo.addColorStop(0.35, 'rgba(139,92,246,0.10)');
      atmo.addColorStop(0.7, 'rgba(6,182,212,0.04)');
      atmo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = atmo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.75, 0, Math.PI * 2);
      ctx.fill();

      // 2. Globe sphere fill (dark interior)
      const fill = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.38, R * 0.05, cx, cy, R);
      fill.addColorStop(0, 'rgba(17,27,54,0.95)');
      fill.addColorStop(0.65, 'rgba(8,15,36,0.98)');
      fill.addColorStop(1, 'rgba(2,6,18,1)');
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // 3. Clip all interior drawing to globe circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R - 0.8, 0, Math.PI * 2);
      ctx.clip();

      // 4. Longitude lines (meridians) — these rotate with `angle`
      for (let i = 0; i < 12; i++) {
        const lon = angle + (i * Math.PI / 6);
        const cosL = Math.cos(lon);
        const scaleX = Math.abs(cosL) * R;
        const alpha = 0.06 + 0.24 * Math.abs(cosL);
        ctx.beginPath();
        ctx.ellipse(cx, cy, scaleX, R, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(96,165,250,${alpha.toFixed(2)})`;
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }

      // 5. Latitude rings (parallels) — static
      for (let i = 1; i <= 7; i++) {
        const lat = (i / 8) * Math.PI - Math.PI / 2;
        const yPos = Math.sin(lat) * R;
        const rLat = Math.cos(lat) * R;
        if (rLat < 5) continue;
        const isEquator = i === 4;
        ctx.beginPath();
        ctx.ellipse(cx, cy + yPos, rLat, Math.max(2, rLat * 0.085), 0, 0, Math.PI * 2);
        ctx.strokeStyle = isEquator ? 'rgba(96,165,250,0.4)' : 'rgba(147,197,253,0.11)';
        ctx.lineWidth = isEquator ? 1.2 : 0.65;
        ctx.stroke();
      }

      // 6. Pulsing hotspot dots
      hotspots.forEach((spot, idx) => {
        const lon = (spot.lon + angle * 1.5) % (Math.PI * 2);
        const cosL = Math.cos(lon);
        if (cosL <= 0.04) return; // backface culling

        const x = cx + Math.cos(spot.lat) * Math.sin(lon) * R;
        const y2 = cy - Math.sin(spot.lat) * R;
        const pulse = (Math.sin(t / 700 + idx * 1.7) + 1) / 2;
        const a = cosL * (0.65 + 0.35 * pulse);
        const [r, g, b] = spot.color;

        // Outer glow
        const grd = ctx.createRadialGradient(x, y2, 0, x, y2, 12);
        grd.addColorStop(0, `rgba(${r},${g},${b},${(a * 0.8).toFixed(2)})`);
        grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(x, y2, 12 * (0.5 + 0.5 * pulse), 0, Math.PI * 2);
        ctx.fill();

        // Core dot
        ctx.beginPath();
        ctx.arc(x, y2, 2.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${(a * 0.92).toFixed(2)})`;
        ctx.fill();
      });

      ctx.restore(); // end clipping

      // 7. Globe border with blue glow
      ctx.shadowColor = 'rgba(59,130,246,0.65)';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(96,165,250,0.65)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // 8. Specular highlight (top-left sheen)
      const spec = ctx.createRadialGradient(cx - R * 0.38, cy - R * 0.4, 0, cx - R * 0.38, cy - R * 0.4, R * 0.68);
      spec.addColorStop(0, 'rgba(255,255,255,0.09)');
      spec.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = spec;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      angle += 0.004;
      rafId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, []);

  return <canvas ref={canvasRef} width={340} height={340} />;
};

// ─── Twinkling Particles ──────────────────────────────────────────────────────
const Particles: React.FC = () => {
  const items = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        size: Math.random() * 2.5 + 0.6,
        opacity: Math.random() * 0.28 + 0.05,
        delay: `${-Math.random() * 8}s`,
        duration: `${Math.random() * 4 + 3}s`,
        colorIdx: i % 3,
      })),
    []
  );

  const colors = ['rgba(96,165,250,0.9)', 'rgba(167,139,250,0.9)', 'rgba(6,182,212,0.9)'];

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {items.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            background: colors[p.colorIdx],
            opacity: p.opacity,
            animationName: 'twinkleParticle',
            animationDelay: p.delay,
            animationDuration: p.duration,
            animationTimingFunction: 'ease-in-out',
            animationIterationCount: 'infinite',
            animationDirection: 'alternate',
          }}
        />
      ))}
    </div>
  );
};

// ─── Reusable Input ───────────────────────────────────────────────────────────
interface InputProps {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  required?: boolean;
  suffix?: React.ReactNode;
}
const Input: React.FC<InputProps> = ({ label, type, value, onChange, placeholder, required, suffix }) => (
  <div>
    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-300 mb-1">
      {label}
    </label>
    <div className="relative group">
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-2xl border border-slate-700/80 bg-slate-900/60 focus:bg-slate-900/90 focus:border-sky-400 focus:ring-2 focus:ring-sky-500/20 focus:outline-none transition-all duration-200 placeholder:text-slate-500 text-white font-medium shadow-inner"
        style={{ paddingRight: suffix ? '2.5rem' : undefined }}
      />
      {suffix && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 group-hover:text-slate-200 transition-colors">
          {suffix}
        </div>
      )}
    </div>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────
interface LoginViewProps {
  initialTab?: 'login' | 'register';
  onBack?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ initialTab = 'login', onBack }) => {
  const { setAuthData } = useAuth();
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  const switchTab = (t: 'login' | 'register') => {
    setTab(t);
    setLoginError(null);
    setRegError(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await api.post('/auth/login', { email: email.trim(), password });
      if (res.data.success) {
        const { accessToken, user } = res.data.data;
        setAuthData(accessToken, user);
      }
    } catch (err: any) {
      setLoginError(err.response?.data?.error || 'Email atau password salah.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    if (regPassword !== regConfirm) {
      setRegError('Password dan konfirmasi tidak cocok.');
      return;
    }
    if (regPassword.length < 8) {
      setRegError('Password minimal 8 karakter.');
      return;
    }
    setRegLoading(true);
    try {
      await api.post('/auth/register', {
        name: regName.trim(), email: regEmail.trim(), password: regPassword, role: 'citizen',
      });
      const res = await api.post('/auth/login', { email: regEmail.trim(), password: regPassword });
      if (res.data.success) {
        const { accessToken, user } = res.data.data;
        setAuthData(accessToken, user);
      }
    } catch (err: any) {
      setRegError(err.response?.data?.error || 'Gagal mendaftar. Email mungkin sudah digunakan.');
    } finally {
      setRegLoading(false);
    }
  };


  const EyeToggle: React.FC<{ show: boolean; toggle: () => void }> = ({ show, toggle }) => (
    <button type="button" onClick={toggle} className="text-slate-400 hover:text-sky-300 cursor-pointer transition p-1 rounded-lg hover:bg-slate-800/60">
      {show ? <EyeOff size={15} /> : <Eye size={15} />}
    </button>
  );

  const ErrorBox: React.FC<{ msg: string }> = ({ msg }) => (
    <div className="flex items-start gap-2.5 p-3 bg-rose-950/50 border border-rose-500/40 rounded-2xl backdrop-blur-md">
      <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center flex-shrink-0 mt-0.5 shadow-[0_0_10px_#f43f5e]">!</span>
      <p className="text-xs text-rose-300 font-semibold leading-relaxed">{msg}</p>
    </div>
  );

  return (
    <div
      className="min-h-screen flex overflow-hidden"
      style={{ background: '#020c1b' }}
    >
      {/* ════════════════════════════════════════
          LEFT PANEL — Globe & Branding
      ════════════════════════════════════════ */}
      <div className="hidden lg:flex lg:w-[58%] relative flex-col items-center justify-center p-10 overflow-hidden">

        {/* Aurora background gradients */}
        <div className="absolute inset-0 pointer-events-none" style={{
          background: `
            radial-gradient(ellipse 80% 55% at 28% 42%, rgba(37,99,235,0.14) 0%, transparent 68%),
            radial-gradient(ellipse 55% 70% at 72% 65%, rgba(124,58,237,0.09) 0%, transparent 68%),
            radial-gradient(ellipse 35% 45% at 15% 80%, rgba(6,182,212,0.07) 0%, transparent 60%)
          `,
        }} />

        {/* Dot grid */}
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: `
            linear-gradient(rgba(59,130,246,0.055) 1px, transparent 1px),
            linear-gradient(90deg, rgba(59,130,246,0.055) 1px, transparent 1px)
          `,
          backgroundSize: '44px 44px',
        }} />

        {/* Twinkling particles */}
        <Particles />

        {/* Main content */}
        <div className="relative z-10 flex flex-col items-center text-center gap-8 max-w-md">

          {/* Logo + Wordmark */}
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-3">
              <AppLogo size="xl" glow className="shadow-2xl" />
              <div className="text-left">
                <h1 className="text-4xl font-black text-white tracking-tight leading-none">UrbanPulse</h1>
                <p
                  className="text-xs font-bold mt-1 tracking-widest uppercase"
                  style={{ background: 'linear-gradient(90deg, #60a5fa, #a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
                >
                  GIS · Laporan · Perkotaan
                </p>
              </div>
            </div>
          </div>

          {/* Globe + orbit decoration */}
          <div className="relative flex items-center justify-center">
            {/* Outer orbit ring with travelling dot */}
            <div
              className="absolute animate-orbit"
              style={{
                width: 400,
                height: 400,
                borderRadius: '50%',
                border: '1px solid rgba(59,130,246,0.14)',
              }}
            >
              {/* Glowing dot on orbit */}
              <div
                className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full"
                style={{
                  background: 'radial-gradient(circle, rgba(96,165,250,1) 20%, rgba(96,165,250,0) 70%)',
                  boxShadow: '0 0 12px 3px rgba(96,165,250,0.6)',
                }}
              />
            </div>

            {/* Middle pulsing ring */}
            <div
              className="absolute animate-pulse-ping"
              style={{
                width: 360,
                height: 360,
                borderRadius: '50%',
                border: '1px solid rgba(96,165,250,0.2)',
              }}
            />

            {/* Canvas Globe */}
            <GlobeCanvas />
          </div>

          {/* Metric pills */}
          <div className="flex items-center gap-3">
            {[
              { Icon: MapPin,     value: '2.8K+',   label: 'Laporan',     c: '#f87171' },
              { Icon: TrendingUp, value: '94%',      label: 'Diselesaikan', c: '#34d399' },
              { Icon: Shield,     value: '3-Layer',  label: 'Verifikasi',  c: '#a78bfa' },
            ].map(({ Icon, value, label, c }) => (
              <div
                key={label}
                className="flex flex-col items-center px-4 py-3 rounded-2xl gap-1"
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.07)',
                  backdropFilter: 'blur(8px)',
                }}
              >
                <Icon size={15} style={{ color: c }} />
                <span className="text-base font-black" style={{ color: c }}>{value}</span>
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">{label}</span>
              </div>
            ))}
          </div>

          {/* Tagline */}
          <p className="text-slate-500 text-xs font-medium leading-relaxed max-w-xs">
            Sistem informasi geografis untuk mendeteksi, memetakan, dan menyelesaikan masalah infrastruktur perkotaan secara kolaboratif.
          </p>
        </div>
      </div>

      {/* ════════════════════════════════════════
          RIGHT PANEL — Form
      ════════════════════════════════════════ */}
      <div className="flex-1 flex items-center justify-center p-5 relative">
        {/* Mobile-only aurora + particles */}
        <div className="absolute inset-0 lg:hidden pointer-events-none" style={{
          background: 'radial-gradient(ellipse 100% 50% at 50% 10%, rgba(37,99,235,0.12) 0%, transparent 70%)',
        }} />
        <div className="lg:hidden absolute inset-0 pointer-events-none">
          <Particles />
        </div>

        <div className="relative z-10 w-full max-w-[420px]">
          {onBack && (
            <button
              onClick={onBack}
              className="mb-4 flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white transition cursor-pointer px-3 py-1.5 rounded-full bg-slate-900/60 border border-slate-800 backdrop-blur w-fit"
            >
              <ArrowLeft size={14} className="text-sky-400" />
              Kembali ke Beranda
            </button>
          )}

          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <AppLogo size="lg" glow className="mx-auto mb-2 shadow-xl" />
            <h1 className="text-2xl font-black text-white">UrbanPulse</h1>
          </div>

          {/* ── 3D Flip Card Container ── */}
          <div
            className="relative w-full max-w-[440px]"
            style={{ perspective: '1400px' }}
          >
            {/* Ambient Background 3D Glow */}
            <div className="absolute -inset-2 bg-gradient-to-r from-sky-500/20 via-cyan-500/20 to-blue-600/20 rounded-[36px] blur-2xl opacity-70 pointer-events-none -z-10" />

            {/* The 3D Rotating Flipper */}
            <div
              className="relative w-full transition-transform duration-700 ease-[cubic-bezier(0.34,1.35,0.64,1)]"
              style={{
                transformStyle: 'preserve-3d',
                WebkitTransformStyle: 'preserve-3d',
                transform: tab === 'register' ? 'rotateY(180deg)' : 'rotateY(0deg)',
              }}
            >
              {/* ════════════════════════════════════════
                  FRONT FACE: LOGIN (0 DEG)
              ════════════════════════════════════════ */}
              <div
                className={`w-full min-h-[580px] rounded-3xl overflow-hidden flex flex-col justify-between relative transition-opacity duration-300 select-none ${
                  tab === 'register' ? 'pointer-events-none' : 'pointer-events-auto'
                }`}
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  background: 'rgba(10, 18, 36, 0.78)',
                  backdropFilter: 'blur(30px)',
                  WebkitBackdropFilter: 'blur(30px)',
                  border: '1px solid rgba(56, 189, 248, 0.28)',
                  boxShadow:
                    '0 30px 90px -15px rgba(0, 0, 0, 0.95), 0 0 50px -10px rgba(56, 189, 248, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
                }}
              >
                {/* Top Glass Specular Highlight */}
                <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-white/[0.08] via-transparent to-transparent pointer-events-none" />

                <div>
                  {/* Tab Bar */}
                  <div className="flex border-b border-slate-800/90 relative z-10 bg-slate-950/40">
                    <button
                      type="button"
                      onClick={() => switchTab('login')}
                      className="flex-1 flex items-center justify-center gap-2 py-3.5 text-xs sm:text-sm font-bold tracking-wide transition-all cursor-pointer text-sky-300 border-b-2 border-sky-400 bg-sky-500/15 shadow-[inset_0_-2px_10px_rgba(56,189,248,0.25)]"
                    >
                      <LogIn size={15} className="text-sky-400" />
                      <span>Masuk</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab('register')}
                      className="flex-1 flex items-center justify-center gap-2 py-3.5 text-xs sm:text-sm font-bold tracking-wide transition-all cursor-pointer text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border-b-2 border-transparent"
                    >
                      <UserPlus size={15} />
                      <span>Daftar</span>
                    </button>
                  </div>

                  {/* Form Body */}
                  <div className="p-6 sm:p-7 space-y-4 relative z-10">
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/10 border border-sky-500/30 text-[10px] font-mono text-sky-400 mb-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                        PORTAL AKSES WARGA
                      </div>
                      <h2 className="text-2xl font-black text-white leading-tight">
                        Selamat Datang 👋
                      </h2>
                      <p className="text-slate-400 text-xs mt-1">
                        Masuk ke akun UrbanPulse untuk kelola laporan &amp; pantau kota.
                      </p>
                    </div>

                    {loginError && <ErrorBox msg={loginError} />}

                    <form onSubmit={handleLogin} className="space-y-3.5">
                      <Input
                        label="Alamat Email"
                        type="email"
                        value={email}
                        onChange={setEmail}
                        placeholder="nama@email.com"
                        required
                      />

                      <Input
                        label="Password"
                        type={showPass ? 'text' : 'password'}
                        value={password}
                        onChange={setPassword}
                        placeholder="••••••••"
                        required
                        suffix={<EyeToggle show={showPass} toggle={() => setShowPass((v) => !v)} />}
                      />

                      {/* Security Pill Info */}
                      <div className="p-2.5 rounded-xl bg-slate-900/50 border border-slate-800/80 flex items-center gap-2 text-[11px] text-slate-400">
                        <Shield size={14} className="text-sky-400 flex-shrink-0" />
                        <span>Koneksi aman terenkripsi &amp; verifikasi spasial 3-layer.</span>
                      </div>

                      <button
                        type="submit"
                        disabled={loginLoading}
                        className="w-full py-3 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2 cursor-pointer transition-all duration-300 disabled:opacity-60 bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 hover:from-sky-400 hover:to-cyan-400 shadow-lg shadow-sky-500/30 hover:shadow-sky-400/50 hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <LogIn size={16} />
                        {loginLoading ? 'Memproses...' : 'Masuk Sekarang'}
                      </button>

                      <p className="text-center text-xs text-slate-400 font-medium pt-1">
                        Belum punya akun?{' '}
                        <button
                          type="button"
                          onClick={() => switchTab('register')}
                          className="font-bold text-sky-400 hover:text-sky-300 hover:underline cursor-pointer ml-1 inline-flex items-center gap-1 group"
                        >
                          <span>Daftar gratis</span>
                          <span className="group-hover:translate-x-1 transition-transform">→</span>
                        </button>
                      </p>
                    </form>
                  </div>
                </div>

                {/* Footer inside card */}
                <div className="px-6 pb-4 pt-3 border-t border-slate-800/80 text-center relative z-10">
                  <p className="text-[11px] text-slate-500 font-medium flex items-center justify-center gap-2">
                    <span>Urban Problem Mapping &copy; 2026</span>
                    <span className="w-1 h-1 rounded-full bg-slate-600" />
                    <span className="text-sky-400/80 font-mono text-[10px]">PostGIS &amp; Express Engine</span>
                  </p>
                </div>
              </div>

              {/* ════════════════════════════════════════
                  BACK FACE: REGISTER (180 DEG)
              ════════════════════════════════════════ */}
              <div
                className={`absolute inset-0 w-full min-h-[580px] rounded-3xl overflow-hidden flex flex-col justify-between transition-opacity duration-300 select-none ${
                  tab === 'login' ? 'pointer-events-none' : 'pointer-events-auto'
                }`}
                style={{
                  transform: 'rotateY(180deg)',
                  WebkitTransform: 'rotateY(180deg)',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  background: 'rgba(10, 18, 36, 0.78)',
                  backdropFilter: 'blur(30px)',
                  WebkitBackdropFilter: 'blur(30px)',
                  border: '1px solid rgba(34, 211, 238, 0.28)',
                  boxShadow:
                    '0 30px 90px -15px rgba(0, 0, 0, 0.95), 0 0 50px -10px rgba(34, 211, 238, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
                }}
              >
                {/* Top Glass Specular Highlight */}
                <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-white/[0.08] via-transparent to-transparent pointer-events-none" />

                <div>
                  {/* Tab Bar */}
                  <div className="flex border-b border-slate-800/90 relative z-10 bg-slate-950/40">
                    <button
                      type="button"
                      onClick={() => switchTab('login')}
                      className="flex-1 flex items-center justify-center gap-2 py-3.5 text-xs sm:text-sm font-bold tracking-wide transition-all cursor-pointer text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border-b-2 border-transparent"
                    >
                      <LogIn size={15} />
                      <span>Masuk</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab('register')}
                      className="flex-1 flex items-center justify-center gap-2 py-3.5 text-xs sm:text-sm font-bold tracking-wide transition-all cursor-pointer text-cyan-300 border-b-2 border-cyan-400 bg-cyan-500/15 shadow-[inset_0_-2px_10px_rgba(34,211,238,0.25)]"
                    >
                      <UserPlus size={15} className="text-cyan-400" />
                      <span>Daftar</span>
                    </button>
                  </div>

                  {/* Form Body */}
                  <div className="p-6 sm:p-7 space-y-3 relative z-10">
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-[10px] font-mono text-cyan-400 mb-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                        REGISTRASI PARTISIPASI
                      </div>
                      <h2 className="text-2xl font-black text-white leading-tight">
                        Bergabung Sekarang ✨
                      </h2>
                      <p className="text-slate-400 text-xs mt-0.5">
                        Daftarkan akun warga untuk melapor fasilitas rusak secara presisi.
                      </p>
                    </div>

                    {regError && <ErrorBox msg={regError} />}

                    <form onSubmit={handleRegister} className="space-y-2.5">
                      <Input
                        label="Nama Lengkap"
                        type="text"
                        value={regName}
                        onChange={setRegName}
                        placeholder="Ahmad Fauzi"
                        required
                      />

                      <Input
                        label="Alamat Email"
                        type="email"
                        value={regEmail}
                        onChange={setRegEmail}
                        placeholder="nama@email.com"
                        required
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <Input
                          label="Password"
                          type={showRegPass ? 'text' : 'password'}
                          value={regPassword}
                          onChange={setRegPassword}
                          placeholder="Min. 8 karakter"
                          required
                          suffix={<EyeToggle show={showRegPass} toggle={() => setShowRegPass((v) => !v)} />}
                        />

                        <Input
                          label="Konfirmasi"
                          type="password"
                          value={regConfirm}
                          onChange={setRegConfirm}
                          placeholder="Ulangi password"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={regLoading}
                        className="w-full py-3 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2 cursor-pointer transition-all duration-300 disabled:opacity-60 bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-600 hover:from-cyan-400 hover:to-sky-400 shadow-lg shadow-cyan-500/30 hover:shadow-cyan-400/50 hover:scale-[1.02] active:scale-[0.98] mt-1"
                      >
                        <UserPlus size={16} />
                        {regLoading ? 'Mendaftarkan...' : 'Buat Akun Sekarang'}
                      </button>

                      <p className="text-center text-xs text-slate-400 font-medium">
                        Sudah punya akun?{' '}
                        <button
                          type="button"
                          onClick={() => switchTab('login')}
                          className="font-bold text-sky-400 hover:text-sky-300 hover:underline cursor-pointer ml-1 inline-flex items-center gap-1 group"
                        >
                          <span>Masuk di sini</span>
                          <span className="group-hover:translate-x-1 transition-transform">→</span>
                        </button>
                      </p>
                    </form>
                  </div>
                </div>

                {/* Footer inside card */}
                <div className="px-6 pb-4 pt-3 border-t border-slate-800/80 text-center relative z-10">
                  <p className="text-[11px] text-slate-500 font-medium flex items-center justify-center gap-2">
                    <span>Urban Problem Mapping &copy; 2026</span>
                    <span className="w-1 h-1 rounded-full bg-slate-600" />
                    <span className="text-sky-400/80 font-mono text-[10px]">PostGIS &amp; Express Engine</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
