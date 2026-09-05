import React, { useState, useRef, useEffect, useMemo } from 'react';
import { LogIn, UserPlus, Eye, EyeOff, MapPin, TrendingUp, Shield, ArrowLeft } from 'lucide-react';
import { AppLogo } from '../components/AppLogo';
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
    <label className="block text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
      {label}
    </label>
    <div className="relative">
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full text-sm px-4 py-3 rounded-2xl border-2 border-slate-100 bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none transition-all placeholder:text-slate-300 text-slate-800 font-semibold"
        style={{ paddingRight: suffix ? '2.75rem' : undefined }}
      />
      {suffix && (
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2">{suffix}</div>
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
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        localStorage.setItem('urbanpulse_token', res.data.data.accessToken);
        window.location.reload();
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
        name: regName, email: regEmail, password: regPassword, role: 'citizen',
      });
      const res = await api.post('/auth/login', { email: regEmail, password: regPassword });
      if (res.data.success) {
        localStorage.setItem('urbanpulse_token', res.data.data.accessToken);
        window.location.reload();
      }
    } catch (err: any) {
      setRegError(err.response?.data?.error || 'Gagal mendaftar. Email mungkin sudah digunakan.');
    } finally {
      setRegLoading(false);
    }
  };

  const EyeToggle: React.FC<{ show: boolean; toggle: () => void }> = ({ show, toggle }) => (
    <button type="button" onClick={toggle} className="text-slate-300 hover:text-slate-500 cursor-pointer transition">
      {show ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );

  const ErrorBox: React.FC<{ msg: string }> = ({ msg }) => (
    <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-100 rounded-2xl">
      <span className="w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-black flex items-center justify-center flex-shrink-0 mt-0.5">!</span>
      <p className="text-xs text-red-600 font-semibold leading-relaxed">{msg}</p>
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

          {/* ── Form Card ── */}
          <div
            className="rounded-3xl overflow-hidden"
            style={{
              background: 'rgba(255,255,255,0.98)',
              boxShadow: '0 30px 90px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.08)',
              backdropFilter: 'blur(24px)',
            }}
          >
            {/* Tab bar */}
            <div className="flex border-b-2 border-slate-100">
              {([
                { id: 'login' as const, label: 'Masuk',  Icon: LogIn    },
                { id: 'register' as const, label: 'Daftar', Icon: UserPlus },
              ] as const).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => switchTab(id)}
                  className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-black tracking-wide transition-all cursor-pointer border-b-[3px] -mb-[2px] ${
                    tab === id
                      ? 'text-blue-600 border-blue-500 bg-blue-50/40'
                      : 'text-slate-400 border-transparent hover:text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon size={15} />
                  {label}
                </button>
              ))}
            </div>

            {/* Form body */}
            <div className="p-8 space-y-5">

              {/* ═══ LOGIN ═══ */}
              {tab === 'login' && (
                <form onSubmit={handleLogin} className="space-y-5">
                  <div>
                    <h2 className="text-[1.6rem] font-black text-slate-900 leading-tight">
                      Selamat Datang 👋
                    </h2>
                    <p className="text-slate-400 text-sm mt-1 font-medium">
                      Masuk ke akun UrbanPulse Anda
                    </p>
                  </div>

                  {loginError && <ErrorBox msg={loginError} />}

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

                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="w-full py-3.5 rounded-2xl font-black text-sm text-white flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-60 hover:-translate-y-[2px] active:translate-y-0"
                    style={{
                      background: 'linear-gradient(135deg, #1d4ed8 0%, #7c3aed 100%)',
                      boxShadow: '0 8px 28px rgba(37,99,235,0.38)',
                    }}
                  >
                    <LogIn size={16} />
                    {loginLoading ? 'Memproses...' : 'Masuk Sekarang'}
                  </button>

                  <p className="text-center text-xs text-slate-400 font-medium">
                    Belum punya akun?{' '}
                    <button
                      type="button"
                      onClick={() => switchTab('register')}
                      className="font-black text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                    >
                      Daftar gratis →
                    </button>
                  </p>
                </form>
              )}

              {/* ═══ REGISTER ═══ */}
              {tab === 'register' && (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div>
                    <h2 className="text-[1.6rem] font-black text-slate-900 leading-tight">
                      Bergabung Sekarang ✨
                    </h2>
                    <p className="text-slate-400 text-sm mt-1 font-medium">
                      Daftarkan akun warga UrbanPulse
                    </p>
                  </div>

                  {regError && <ErrorBox msg={regError} />}

                  <Input label="Nama Lengkap" type="text" value={regName} onChange={setRegName} placeholder="Ahmad Fauzi" required />

                  <Input label="Alamat Email" type="email" value={regEmail} onChange={setRegEmail} placeholder="nama@email.com" required />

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
                    label="Konfirmasi Password"
                    type="password"
                    value={regConfirm}
                    onChange={setRegConfirm}
                    placeholder="Ulangi password"
                    required
                  />

                  <button
                    type="submit"
                    disabled={regLoading}
                    className="w-full py-3.5 rounded-2xl font-black text-sm text-white flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-60 hover:-translate-y-[2px] active:translate-y-0"
                    style={{
                      background: 'linear-gradient(135deg, #7c3aed 0%, #1d4ed8 100%)',
                      boxShadow: '0 8px 28px rgba(124,58,237,0.38)',
                    }}
                  >
                    <UserPlus size={16} />
                    {regLoading ? 'Mendaftarkan...' : 'Buat Akun Sekarang'}
                  </button>

                  <p className="text-center text-xs text-slate-400 font-medium">
                    Sudah punya akun?{' '}
                    <button
                      type="button"
                      onClick={() => switchTab('login')}
                      className="font-black text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                    >
                      Masuk di sini →
                    </button>
                  </p>
                </form>
              )}
            </div>

            {/* Footer inside card */}
            <div className="px-8 pb-6 border-t border-slate-50 pt-4 text-center">
              <p className="text-[11px] text-slate-300 font-medium">
                Urban Problem Mapping &copy; 2026{' '}
                <span className="text-slate-200">·</span>{' '}
                PostGIS &amp; Express Engine
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
