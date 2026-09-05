import React, { useState } from 'react';
import { Camera, MapPin, CheckCircle2, AlertTriangle, Send, Sparkles, RefreshCw } from 'lucide-react';

const CATEGORIES = [
  { id: 'jalan',  label: 'Jalan Rusak', icon: '🚧', color: 'border-amber-500/40 bg-amber-500/10 text-amber-300' },
  { id: 'banjir', label: 'Banjir / Genangan', icon: '🌊', color: 'border-sky-500/40 bg-sky-500/10 text-sky-300' },
  { id: 'lampu',  label: 'Lampu Padam', icon: '💡', color: 'border-yellow-500/40 bg-yellow-500/10 text-yellow-300' },
  { id: 'sampah', label: 'Sampah Menumpuk', icon: '🗑️', color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' },
];

export function InteractiveReportDemo() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [selectedCat, setSelectedCat] = useState('jalan');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const reset = () => {
    setStep(1);
    setHasPhoto(false);
    setSelectedCat('jalan');
    setIsSubmitting(false);
    setIsSuccess(false);
  };

  const handleSimulateSubmit = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
      setStep(3);
    }, 1100);
  };

  return (
    <div className="w-full max-w-lg mx-auto bg-slate-950 rounded-[40px] p-5 sm:p-7 border-4 border-slate-800 shadow-[0_25px_80px_rgba(0,0,0,0.9)] relative select-none">
      {/* Phone Camera Notch */}
      <div className="w-36 h-4 bg-slate-900 rounded-full mx-auto mb-5 border border-slate-800 flex items-center justify-center">
        <div className="w-2 h-2 rounded-full bg-slate-800 mr-2" />
        <div className="w-1.5 h-1.5 rounded-full bg-blue-900" />
      </div>

      {/* Screen Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <div>
          <div className="text-xs font-black text-white flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            SIMULATOR PELAPORAN
          </div>
          <div className="text-[10px] text-slate-400">Coba rasakan mudahnya lapor masalah</div>
        </div>
        <button
          onClick={reset}
          className="text-[10px] font-mono text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-900 border border-slate-800 flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw size={10} /> Reset
        </button>
      </div>

      {/* Screen Body */}
      {!isSuccess ? (
        <div className="space-y-4">
          {/* Step 1: Ambil Foto */}
          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1.5">
              1. Foto Kondisi Lapangan
            </label>
            {!hasPhoto ? (
              <button
                onClick={() => setHasPhoto(true)}
                className="w-full h-32 rounded-2xl border-2 border-dashed border-sky-500/40 bg-sky-500/5 hover:bg-sky-500/10 transition-colors flex flex-col items-center justify-center gap-2 text-sky-400 cursor-pointer"
              >
                <Camera size={26} />
                <span className="text-xs font-bold font-mono">Klik untuk Simulasi Jepret Foto</span>
              </button>
            ) : (
              <div className="relative w-full h-32 rounded-2xl overflow-hidden border border-emerald-500/40 bg-slate-900 flex items-center justify-center">
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-transparent z-10" />
                <div className="text-center z-20">
                  <div className="text-3xl mb-1">📸</div>
                  <div className="text-xs font-bold text-emerald-400">Foto Berhasil Ditangkap!</div>
                  <div className="text-[10px] text-slate-400">Pothole_JKT_42.jpg · 2.4 MB</div>
                </div>
                <button
                  onClick={() => setHasPhoto(false)}
                  className="absolute top-2 right-2 z-30 text-[10px] font-mono text-slate-400 hover:text-white bg-slate-950/80 px-2 py-0.5 rounded cursor-pointer"
                >
                  Ganti
                </button>
              </div>
            )}
          </div>

          {/* Step 2: Pilih Kategori */}
          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1.5">
              2. Kategori Masalah
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map(c => {
                const isSelected = selectedCat === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCat(c.id)}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                      isSelected ? c.color + ' ring-2 ring-sky-400/50' : 'border-slate-800 bg-slate-900/50 text-slate-400'
                    }`}
                  >
                    <span className="text-base">{c.icon}</span>
                    <span className="text-xs font-bold truncate">{c.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Lokasi GPS Otomatis */}
          <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin size={16} className="text-sky-400" />
              <div>
                <div className="text-xs font-bold text-white">Lokasi GPS Terkunci</div>
                <div className="text-[10px] text-slate-400">Jl. Kebon Jeruk Raya, Jakarta Barat</div>
              </div>
            </div>
            <span className="text-[9px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30">
              Akurasi 3m ✓
            </span>
          </div>

          {/* Submit Button */}
          <button
            disabled={!hasPhoto || isSubmitting}
            onClick={handleSimulateSubmit}
            className={`w-full py-3 rounded-xl font-bold text-xs font-mono transition-all flex items-center justify-center gap-2 cursor-pointer ${
              hasPhoto
                ? 'bg-gradient-to-r from-sky-500 to-cyan-400 text-white shadow-lg shadow-sky-500/30 hover:scale-[1.01]'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <RefreshCw size={14} className="animate-spin" /> Mengirim ke PostGIS Engine...
              </span>
            ) : (
              <>
                <Send size={14} /> Kirim Laporan Sekarang
              </>
            )}
          </button>
        </div>
      ) : (
        /* Success Screen */
        <div className="py-8 text-center space-y-4 animate-in fade-in zoom-in-95">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 text-emerald-400 flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/40">
            <CheckCircle2 size={36} />
          </div>

          <div>
            <div className="text-xs font-mono text-emerald-400 font-bold uppercase tracking-wider mb-1">
              TIKET BERHASIL DITERBITKAN!
            </div>
            <h4 className="text-lg font-black text-white">Laporan #8492 Terverifikasi</h4>
            <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1 leading-relaxed">
              Teknologi PostGIS 50m mendeteksi laporanmu sah. Notifikasi telah diteruskan ke Dinas Bina Marga!
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-left text-xs font-mono text-slate-300 space-y-1">
            <div className="flex justify-between"><span>Status:</span> <strong className="text-emerald-400">Dalam Antrean Tim Reaksi Cepat</strong></div>
            <div className="flex justify-between"><span>Estimasi Respons:</span> <strong className="text-sky-400">&lt; 2 Jam</strong></div>
            <div className="flex justify-between"><span>Notifikasi:</span> <strong>Aktif via Portal</strong></div>
          </div>

          <button
            onClick={reset}
            className="text-xs font-bold text-sky-400 hover:text-sky-300 transition cursor-pointer underline underline-offset-4"
          >
            Uji Coba Lapor Lagi
          </button>
        </div>
      )}
    </div>
  );
}
