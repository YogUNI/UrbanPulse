import React from 'react';
import { Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';

interface BeforeAfterGalleryProps {
  photoUrls?: string[];
  title?: string;
}

export const BeforeAfterGallery: React.FC<BeforeAfterGalleryProps> = ({
  photoUrls = [],
}) => {
  if (!photoUrls || photoUrls.length === 0) return null;

  // Jika hanya ada 1 foto
  if (photoUrls.length === 1) {
    return (
      <div className="rounded-2xl overflow-hidden border border-slate-100 shadow-2xs">
        <img
          src={photoUrls[0]}
          alt="Dokumentasi Laporan"
          className="w-full h-36 sm:h-40 object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
        <div className="px-3 py-1.5 bg-slate-50 text-[10px] text-slate-500 font-semibold flex items-center gap-1.5">
          <span>📷 Foto Laporan Kondisi Masalah</span>
        </div>
      </div>
    );
  }

  // Jika ada >= 2 foto (Foto awal pelapor & foto penyelesaian petugas dinas)
  const beforePhoto = photoUrls[0];
  const afterPhoto = photoUrls[photoUrls.length - 1];

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-bold text-slate-700 flex items-center gap-1">
          <Sparkles size={12} className="text-emerald-500" /> Komparasi Bukti Penanganan
        </span>
        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          Selesai Dikerjakan
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {/* BEFORE CARD */}
        <div className="group relative rounded-2xl overflow-hidden border-2 border-red-100 shadow-2xs bg-slate-50">
          <div className="absolute top-2 left-2 z-10 bg-red-600/90 backdrop-blur-xs text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md shadow-sm">
            Sebelum
          </div>
          <img
            src={beforePhoto}
            alt="Kondisi Sebelum Penanganan"
            className="w-full h-28 sm:h-32 object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
          <div className="p-1.5 bg-white text-[9px] text-slate-500 font-semibold text-center border-t border-slate-100">
            Kondisi Awal Laporan
          </div>
        </div>

        {/* AFTER CARD */}
        <div className="group relative rounded-2xl overflow-hidden border-2 border-emerald-100 shadow-2xs bg-slate-50">
          <div className="absolute top-2 left-2 z-10 bg-emerald-600/90 backdrop-blur-xs text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md shadow-sm flex items-center gap-0.5">
            <CheckCircle2 size={10} /> Sesudah
          </div>
          <img
            src={afterPhoto}
            alt="Kondisi Sesudah Perbaikan"
            className="w-full h-28 sm:h-32 object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
          <div className="p-1.5 bg-white text-[9px] text-emerald-700 font-bold text-center border-t border-slate-100 flex items-center justify-center gap-1">
            <span>Hasil Kerja Petugas</span>
          </div>
        </div>
      </div>
    </div>
  );
};
