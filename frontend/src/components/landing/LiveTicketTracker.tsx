import React, { useState } from 'react';
import { Search, CheckCircle2, Clock, MapPin, ShieldCheck, AlertCircle } from 'lucide-react';

interface MockTicket {
  id: string;
  category: string;
  location: string;
  title: string;
  status: 'in_progress' | 'resolved' | 'verified';
  statusLabel: string;
  statusColor: string;
  submittedAt: string;
  timeline: {
    title: string;
    desc: string;
    time: string;
    completed: boolean;
  }[];
}

const SAMPLE_TICKETS: Record<string, MockTicket> = {
  'UP-8821': {
    id: 'UP-8821',
    category: 'Jalan Rusak / Berlubang',
    location: 'Jl. Daan Mogot KM 12, Jakarta Barat',
    title: 'Lubang Aspal Sedalam 15cm Membahayakan Pemotor',
    status: 'resolved',
    statusLabel: 'Selesai Dikerjakan',
    statusColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    submittedAt: '18 September 2026, 08:30 WIB',
    timeline: [
      { title: 'Laporan Diterima', desc: 'GPS & foto diverifikasi sistem PostGIS otomatis (Radius 50m).', time: '08:30 WIB', completed: true },
      { title: 'Ditinjau & Disetujui Admin', desc: 'Tiket diteruskan ke Dinas Bina Marga & Pekerjaan Umum.', time: '09:15 WIB', completed: true },
      { title: 'Petugas Lapangan Meluncur', desc: 'Unit Reaksi Cepat membawa material aspal cold-mix.', time: '11:00 WIB', completed: true },
      { title: 'Pengaspalan Tuntas', desc: 'Foto before-after diunggah dan diverifikasi terbuka.', time: '14:20 WIB', completed: true },
    ],
  },
  'UP-4109': {
    id: 'UP-4109',
    category: 'Lampu Penerangan Padam',
    location: 'Jl. Ir. H. Juanda (Dago), Bandung',
    title: '3 Titik Lampu Jalan Padam Sepanjang 100m',
    status: 'in_progress',
    statusLabel: 'Sedang Dikerjakan',
    statusColor: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
    submittedAt: '18 September 2026, 14:10 WIB',
    timeline: [
      { title: 'Laporan Diterima', desc: 'Tercatat dengan 8 konfirmasi warga sekitar.', time: '14:10 WIB', completed: true },
      { title: 'Ditinjau Admin Kota', desc: 'Disetujui untuk penggantian ballast dan bohlam LED 120W.', time: '15:00 WIB', completed: true },
      { title: 'Tim Dishub Beroperasi', desc: 'Mobil tangga hidrolik sedang melakukan perbaikan jaringan.', time: '16:45 WIB', completed: true },
      { title: 'Verifikasi Akhir', desc: 'Menunggu uji nyala saat malam hari.', time: 'Estimasi 19:00 WIB', completed: false },
    ],
  },
};

export function LiveTicketTracker() {
  const [searchQuery, setSearchQuery] = useState('UP-8821');
  const [activeTicket, setActiveTicket] = useState<MockTicket | null>(SAMPLE_TICKETS['UP-8821']);
  const [notFound, setNotFound] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = searchQuery.trim().toUpperCase();
    if (SAMPLE_TICKETS[cleanId]) {
      setActiveTicket(SAMPLE_TICKETS[cleanId]);
      setNotFound(false);
    } else {
      setActiveTicket(null);
      setNotFound(true);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto rounded-3xl bg-slate-900/50 border border-slate-800 p-6 sm:p-8 backdrop-blur-xl shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-80 h-80 bg-sky-500/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="text-center max-w-xl mx-auto mb-8">
        <div className="text-[10px] font-mono font-bold text-sky-400 uppercase tracking-widest mb-1.5 flex items-center justify-center gap-1.5">
          <ShieldCheck size={14} />
          <span>TRANSPARANSI PUBLIK REAL-TIME</span>
        </div>
        <h3 className="text-2xl sm:text-3xl font-black text-white">
          Cek Progres Laporan Anda
        </h3>
        <p className="text-slate-400 text-xs sm:text-sm mt-2">
          Pantau status penanganan fasilitas publik langsung dengan nomor tiket tanpa harus login.
        </p>
      </div>

      <form onSubmit={handleSearch} className="max-w-md mx-auto mb-8">
        <div className="relative flex items-center">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Masukkan Kode Tiket (Cth: UP-8821, UP-4109)..."
            className="w-full text-xs sm:text-sm px-4 py-3.5 pl-11 rounded-2xl bg-slate-950 border border-slate-700/80 text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-500/20 font-mono transition"
          />
          <Search size={16} className="absolute left-4 text-slate-400 pointer-events-none" />
          <button
            type="submit"
            className="absolute right-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs rounded-xl cursor-pointer transition shadow-md shadow-sky-500/25 flex items-center gap-1"
          >
            Lacak
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 mt-2.5 text-[11px] text-slate-400">
          <span>Contoh Tiket:</span>
          {Object.keys(SAMPLE_TICKETS).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setSearchQuery(code);
                setActiveTicket(SAMPLE_TICKETS[code]);
                setNotFound(false);
              }}
              className="font-mono text-sky-400 hover:text-sky-300 underline cursor-pointer"
            >
              #{code}
            </button>
          ))}
        </div>
      </form>

      {notFound && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-center gap-2 max-w-md mx-auto animate-in fade-in">
          <AlertCircle size={16} />
          <span>Tiket <strong>{searchQuery}</strong> tidak ditemukan di database simulasi. Coba pilih contoh di atas.</span>
        </div>
      )}

      {activeTicket && (
        <div className="bg-slate-950/70 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-xl animate-in zoom-in-95 duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono font-bold text-xs text-sky-400 bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 rounded-lg">
                  #{activeTicket.id}
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  {activeTicket.category}
                </span>
              </div>
              <h4 className="text-base font-bold text-white leading-snug">
                {activeTicket.title}
              </h4>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-1">
                <MapPin size={13} className="text-sky-400" />
                {activeTicket.location}
              </p>
            </div>

            <div className="flex sm:flex-col items-end justify-between sm:justify-center">
              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${activeTicket.statusColor} flex items-center gap-1.5`}>
                <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
                {activeTicket.statusLabel}
              </span>
              <span className="text-[10px] text-slate-500 font-mono mt-1">
                {activeTicket.submittedAt}
              </span>
            </div>
          </div>

          <div className="pt-6">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-4">
              Linimasa Penanganan Terbuka:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 relative">
              {activeTicket.timeline.map((step, idx) => (
                <div key={idx} className="relative flex flex-col items-start bg-slate-900/50 p-4 rounded-2xl border border-slate-800/80">
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold ${
                      step.completed
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}>
                      {step.completed ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-400">{step.time}</span>
                  </div>
                  <div className="text-xs font-bold text-slate-200 mb-1">{step.title}</div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">{step.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
