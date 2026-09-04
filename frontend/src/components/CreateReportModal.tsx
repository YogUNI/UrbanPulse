import React, { useState, useEffect } from 'react';
import { Category } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { reverseGeocode } from '../services/geocoding';
import { MapPin, X, AlertCircle, Camera, Loader2, Sparkles } from 'lucide-react';
import api from '../services/api';

interface CreateReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  selectedCoord: { lat: number; lng: number } | null;
  onReportCreated: () => void;
}

export const CreateReportModal: React.FC<CreateReportModalProps> = ({
  isOpen,
  onClose,
  categories,
  selectedCoord,
  onReportCreated,
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [addressName, setAddressName] = useState('');
  const [resolvingAddress, setResolvingAddress] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Auto Reverse Geocode ketika titik koordinat terpilih
  useEffect(() => {
    if (isOpen && selectedCoord) {
      setResolvingAddress(true);
      reverseGeocode(selectedCoord.lat, selectedCoord.lng)
        .then((addr) => {
          setAddressName(addr.displayName);
        })
        .catch(() => {
          setAddressName(`${selectedCoord.lat.toFixed(5)}, ${selectedCoord.lng.toFixed(5)}`);
        })
        .finally(() => {
          setResolvingAddress(false);
        });
    } else {
      setAddressName('');
    }
  }, [isOpen, selectedCoord]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCoord) {
      setErrorMsg('Silakan tentukan titik lokasi masalah pada peta terlebih dahulu.');
      return;
    }
    if (!categoryId) {
      setErrorMsg('Pilih kategori permasalahan.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      // Sisipkan informasi alamat terdeteksi ke deskripsi jika belum ditulis
      let finalDescription = description.trim();
      if (addressName && !finalDescription.toLowerCase().includes(addressName.toLowerCase())) {
        finalDescription = `[Lokasi: ${addressName}]\n\n${finalDescription}`;
      }

      const payload = {
        title: title.trim(),
        description: finalDescription,
        category_id: categoryId,
        latitude: selectedCoord.lat,
        longitude: selectedCoord.lng,
        photo_urls: photoUrl.trim() ? [photoUrl.trim()] : [],
      };

      const res = await api.post('/reports', payload);
      if (res.data.success) {
        if (res.data.data.merged_into_report_id) {
          showToast(
            `⚡ PostGIS Deduplikasi 50m: Laporan serupa terdeteksi di sekitar titik ini. Laporan Anda otomatis digabung sebagai konfirmasi warga!`,
            'warning'
          );
        } else {
          showToast('✅ Laporan Anda berhasil diterbitkan dengan status pending!', 'success');
        }
        setTitle('');
        setDescription('');
        setPhotoUrl('');
        setAddressName('');
        onReportCreated();
        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || 'Gagal mengirim laporan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-950/80 p-4 animate-in fade-in duration-150"
      style={{ isolation: 'isolate' }}
    >
      <div
        className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        style={{
          contain: 'content',
          transform: 'translateZ(0)',
          willChange: 'transform',
          backfaceVisibility: 'hidden',
        }}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50/70 to-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25">
              <MapPin size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">Lapor Masalah Kota</h3>
              <p className="text-xs text-slate-400">Titik koordinat & nama jalan presisi via PostGIS</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {!user && (
            <div className="p-3 bg-amber-50 text-amber-800 text-xs rounded-2xl border border-amber-200 flex items-center gap-2">
              <AlertCircle size={16} className="text-amber-600 flex-shrink-0" />
              <span>Perhatian: Anda belum login. Silakan login terlebih dahulu untuk mengirim laporan.</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 font-medium">
              {errorMsg}
            </div>
          )}

          {/* Coordinate & Reverse Geocoded Address Box */}
          <div className="p-3.5 bg-blue-50/60 rounded-2xl border border-blue-100 space-y-2 text-xs">
            <div className="flex items-center justify-between text-blue-900 font-semibold">
              <div className="flex items-center gap-1.5">
                <MapPin size={14} className="text-blue-600" />
                <span>Titik Masalah Terpilih:</span>
              </div>
              {selectedCoord ? (
                <span className="font-mono text-[11px] bg-white text-blue-700 px-2 py-0.5 rounded-lg border border-blue-100 shadow-2xs">
                  {selectedCoord.lat.toFixed(5)}, {selectedCoord.lng.toFixed(5)}
                </span>
              ) : (
                <span className="text-red-500 font-bold">Belum ada titik terpilih</span>
              )}
            </div>

            {/* Live Address Display */}
            <div className="pt-1.5 border-t border-blue-100/60 flex items-start gap-2">
              <Sparkles size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Estimasi Alamat Jalan (Otomatis):
                </div>
                {resolvingAddress ? (
                  <div className="flex items-center gap-1.5 text-slate-500 text-[11px] mt-0.5">
                    <Loader2 size={12} className="animate-spin text-blue-600" />
                    <span>Mendeteksi nama jalan...</span>
                  </div>
                ) : (
                  <p className="text-slate-800 font-semibold text-xs mt-0.5 leading-snug">
                    {addressName || 'Alamat tidak terdeteksi'}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Kategori */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Kategori Permasalahan <span className="text-red-500">*</span>
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full text-sm px-3.5 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white cursor-pointer"
              required
            >
              <option value="">-- Pilih Jenis Masalah --</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Prioritas: {c.priority_weight})
                </option>
              ))}
            </select>
          </div>

          {/* Judul Laporan */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Judul Laporan Singkat <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Lubang Menganga Sedalam 20cm"
              className="w-full text-sm px-3.5 py-2.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          {/* Deskripsi */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Deskripsi Masalah & Dampak <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kondisi detail, bahaya bagi pengendara/warga, atau waktu kejadian..."
              className="w-full text-sm p-3.5 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              required
            />
          </div>

          {/* URL Foto Bukti */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Foto Bukti Kondisi Lapangan (URL)
            </label>
            <div className="relative">
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full text-sm px-3.5 py-2.5 pl-10 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Camera size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>
            {photoUrl && (
              <div className="mt-2 rounded-2xl overflow-hidden border border-slate-200 max-h-36">
                <img
                  src={photoUrl}
                  alt="Preview foto laporan"
                  className="w-full h-36 object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            )}
            <p className="text-[11px] text-slate-400 mt-1">
              * Foto membantu petugas dan admin mempercepat validasi di lapangan
            </p>
          </div>

          {/* Tombol Aksi */}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading || !user}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white rounded-xl text-sm font-bold shadow-md cursor-pointer transition flex items-center gap-2"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? 'Mengirim Laporan...' : 'Kirim Laporan Warga'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
