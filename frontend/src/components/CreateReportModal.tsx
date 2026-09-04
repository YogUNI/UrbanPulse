import React, { useState } from 'react';
import { Category } from '../types';
import { useAuth } from '../context/AuthContext';
import { MapPin, X, AlertCircle } from 'lucide-react';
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
  const { user, loginAs } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      // Auto login jika belum login
      await loginAs('citizen');
    }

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
      const payload = {
        title,
        description,
        category_id: categoryId,
        latitude: selectedCoord.lat,
        longitude: selectedCoord.lng,
        photo_urls: photoUrl ? [photoUrl] : [],
      };

      const res = await api.post('/reports', payload);
      if (res.data.success) {
        if (res.data.data.merged_into_report_id) {
          alert(`⚡ PostGIS Deduplication Alert:\n${res.data.data.message}`);
        } else {
          alert('✅ Laporan Anda berhasil diterbitkan dengan status pending!');
        }
        setTitle('');
        setDescription('');
        setPhotoUrl('');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="text-lg font-bold text-slate-800">Lapor Masalah Kota</h3>
            <p className="text-xs text-slate-500">Sampaikan aspirasi dengan titik geografis yang akurat</p>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer">
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {!user && (
            <div className="p-3 bg-amber-50 text-amber-800 text-xs rounded-xl border border-amber-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle size={16} className="text-amber-600" />
                <span>Belum login. Masuk sebagai warga untuk mengirim laporan?</span>
              </div>
              <button
                type="button"
                onClick={() => loginAs('citizen')}
                className="px-2.5 py-1 bg-amber-600 text-white rounded-lg font-bold hover:bg-amber-700 cursor-pointer"
              >
                Masuk Warga
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 text-red-700 text-xs rounded-lg border border-red-200">
              {errorMsg}
            </div>
          )}

          {/* Coordinate Indicator */}
          <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 flex items-center justify-between text-xs text-blue-900">
            <div className="flex items-center gap-2">
              <MapPin size={16} className="text-blue-600" />
              <span>Titik Lokasi:</span>
            </div>
            {selectedCoord ? (
              <span className="font-mono font-semibold bg-white px-2 py-0.5 rounded shadow-xs">
                {selectedCoord.lat.toFixed(5)}, {selectedCoord.lng.toFixed(5)}
              </span>
            ) : (
              <span className="text-red-500 font-semibold">Klik peta untuk pilih titik</span>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Kategori Masalah
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              required
            >
              <option value="">-- Pilih Jenis Masalah --</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Bobot: {c.priority_weight})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Judul Laporan
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Aspal Amblas di Pertigaan"
              className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Deskripsi Masalah
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kondisi dan dampaknya bagi warga sekitar..."
              className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Tautan Foto Lapangan (URL)
            </label>
            <input
              type="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              *Foto mempermudah verifikasi admin & petugas lapangan (PROJECT.md)
            </p>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading || !selectedCoord}
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer"
            >
              {loading ? 'Menyimpan...' : 'Kirim Laporan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
