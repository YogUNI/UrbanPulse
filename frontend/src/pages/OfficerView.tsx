import React, { useState, useEffect, useCallback } from 'react';
import { Report } from '../types';
import {
  HardHat, PlayCircle, CheckCircle, Clock, Camera,
  MapPin, Filter, X,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

type FilterTab = 'active' | 'done';

interface OfficerViewProps {
  reports: Report[]; // kept for interface compatibility, not used
  onRefresh: () => void;
}

const STATUS_INFO: Record<string, { bg: string; label: string }> = {
  verified:    { bg: 'bg-blue-600',    label: 'Siap Dikerjakan' },
  in_progress: { bg: 'bg-purple-600',  label: 'Sedang Dikerjakan' },
  resolved:    { bg: 'bg-emerald-600', label: 'Selesai' },
};

export const OfficerView: React.FC<OfficerViewProps> = ({ onRefresh }) => {
  const { showToast } = useToast();

  const [assignedReports, setAssignedReports] = useState<Report[]>([]);
  const [fetching, setFetching] = useState(true);
  const [filterTab, setFilterTab] = useState<FilterTab>('active');

  // Resolve modal state
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoPreviewError, setPhotoPreviewError] = useState(false);
  const [resolving, setResolving] = useState(false);

  // ── Fetch assigned reports ───────────────────────────────────────────────
  const fetchAssigned = useCallback(async () => {
    setFetching(true);
    try {
      const res = await api.get('/reports/assigned');
      if (res.data.success) setAssignedReports(res.data.data);
    } catch {
      showToast('Gagal memuat tugas lapangan Anda', 'error');
    } finally {
      setFetching(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchAssigned();
  }, [fetchAssigned]);

  // ── Actions ──────────────────────────────────────────────────────────────
  const handleStartWork = async (id: string) => {
    try {
      const res = await api.patch(`/reports/${id}/status`, { status: 'in_progress' });
      if (res.data.success) {
        showToast('Tugas dimulai! Status berubah menjadi "Sedang Dikerjakan".', 'success');
        fetchAssigned();
        onRefresh();
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal memulai penanganan', 'error');
    }
  };

  const closeResolveModal = () => {
    setSelectedReport(null);
    setNotes('');
    setPhotoUrl('');
    setPhotoPreviewError(false);
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;
    if (!notes.trim() || !photoUrl.trim()) {
      showToast('Catatan penanganan dan foto bukti wajib diisi!', 'warning');
      return;
    }
    setResolving(true);
    try {
      const res = await api.patch(`/reports/${selectedReport.id}/status`, {
        status: 'resolved',
        notes: notes.trim(),
        photo_urls: [photoUrl.trim()],
      });
      if (res.data.success) {
        showToast('Tugas berhasil diselesaikan! Bukti foto tersimpan di sistem.', 'success');
        closeResolveModal();
        fetchAssigned();
        onRefresh();
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal menyelesaikan tugas', 'error');
    } finally {
      setResolving(false);
    }
  };

  // ── Computed ─────────────────────────────────────────────────────────────
  const activeTasks = assignedReports.filter(
    (r) => r.status === 'verified' || r.status === 'in_progress'
  );
  const doneTasks = assignedReports.filter((r) => r.status === 'resolved');
  const displayedTasks = filterTab === 'active' ? activeTasks : doneTasks;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 flex flex-col overflow-hidden">

      {/* ── Header ── */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <HardHat size={22} className="text-purple-600" />
            Portal Petugas Lapangan
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Alur penanganan: Verified → Sedang Dikerjakan → Selesai (dengan bukti foto)
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-center">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tugas Aktif</div>
            <div className="text-2xl font-black text-purple-600">{activeTasks.length}</div>
          </div>
          <div className="text-center">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Selesai</div>
            <div className="text-2xl font-black text-emerald-600">{doneTasks.length}</div>
          </div>
        </div>
      </div>

      {/* ── Filter Tabs ── */}
      <div className="bg-white border-b border-slate-200 px-6 flex items-center gap-0.5 flex-shrink-0">
        <button
          onClick={() => setFilterTab('active')}
          className={`flex items-center gap-2 px-4 py-3.5 text-sm font-bold border-b-2 transition cursor-pointer ${
            filterTab === 'active'
              ? 'border-purple-500 text-purple-600'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          <Filter size={14} />
          Tugas Aktif
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
            filterTab === 'active' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600'
          }`}>
            {activeTasks.length}
          </span>
        </button>
        <button
          onClick={() => setFilterTab('done')}
          className={`flex items-center gap-2 px-4 py-3.5 text-sm font-bold border-b-2 transition cursor-pointer ${
            filterTab === 'done'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          <CheckCircle size={14} />
          Selesai Dikerjakan
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
            filterTab === 'done' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
          }`}>
            {doneTasks.length}
          </span>
        </button>
      </div>

      {/* ── Task Grid ── */}
      <div className="flex-1 overflow-y-auto p-6">
        {fetching ? (
          <div className="flex flex-col items-center justify-center h-52 gap-3 text-slate-400">
            <HardHat size={36} className="animate-pulse text-slate-200" />
            <span className="text-sm">Memuat tugas lapangan...</span>
          </div>
        ) : displayedTasks.length === 0 ? (
          <div className="max-w-md mx-auto mt-8 p-12 text-center bg-white rounded-2xl border border-slate-200">
            <HardHat size={48} className="mx-auto mb-3 text-slate-200" />
            <p className="text-slate-500 text-sm font-medium">
              {filterTab === 'active'
                ? 'Tidak ada tugas aktif yang di-assign ke Anda.'
                : 'Belum ada tugas yang berhasil diselesaikan.'}
            </p>
            <p className="text-slate-300 text-xs mt-1">
              {filterTab === 'active'
                ? 'Admin akan menugaskan laporan yang perlu ditangani.'
                : 'Tugas yang selesai akan muncul di sini.'}
            </p>
          </div>
        ) : (
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayedTasks.map((task) => {
              const statusInfo = STATUS_INFO[task.status] || STATUS_INFO['verified'];
              const coords = task.location?.coordinates;
              const [lng, lat] = coords || [0, 0];

              return (
                <div
                  key={task.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-3 hover:border-purple-200 hover:shadow-md transition"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full text-white ${statusInfo.bg}`}>
                          {statusInfo.label}
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold">{task.category_name}</span>
                      </div>
                      <h3 className="font-bold text-slate-800 text-base leading-tight">{task.title}</h3>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">Prioritas</div>
                      <div className="text-lg font-black text-purple-600">{task.priority_score.toFixed(1)}</div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2">{task.description}</p>

                  {/* Reporter photo */}
                  {task.photo_urls && task.photo_urls.length > 0 && (
                    <div className="rounded-xl overflow-hidden border border-slate-100">
                      <img
                        src={task.photo_urls[0]}
                        alt="Foto laporan"
                        className="w-full h-32 object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                      <div className="px-3 py-1.5 bg-slate-50 text-[10px] text-slate-500 font-semibold">
                        📷 Foto laporan dari warga
                      </div>
                    </div>
                  )}

                  {/* Location info */}
                  {coords && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <MapPin size={12} className="text-slate-300" />
                      <span className="font-mono">{lat.toFixed(5)}, {lng.toFixed(5)}</span>
                    </div>
                  )}

                  {/* Timestamps */}
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400 pb-1 border-b border-slate-100">
                    <Clock size={11} />
                    Dibuat: {new Date(task.created_at).toLocaleDateString('id-ID', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })}
                  </div>

                  {/* Action Buttons */}
                  {task.status === 'verified' && (
                    <button
                      onClick={() => handleStartWork(task.id)}
                      className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-sm transition"
                    >
                      <PlayCircle size={16} /> Mulai Kerjakan
                    </button>
                  )}
                  {task.status === 'in_progress' && (
                    <button
                      onClick={() => setSelectedReport(task)}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-sm transition"
                    >
                      <CheckCircle size={16} /> Tandai Selesai & Upload Bukti
                    </button>
                  )}
                  {task.status === 'resolved' && (
                    <div className="w-full py-2.5 bg-emerald-50 text-emerald-700 rounded-xl text-sm font-bold flex items-center justify-center gap-2 border border-emerald-200">
                      <CheckCircle size={16} /> Tugas Telah Diselesaikan
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Resolve Modal ── */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white max-w-md w-full rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 bg-emerald-50/50 flex items-center justify-between flex-shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-800">Tandai Tugas Selesai</h3>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                  {selectedReport.title}
                </p>
              </div>
              <button onClick={closeResolveModal} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer">
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleResolve} className="p-5 space-y-4 overflow-y-auto">
              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Catatan Penanganan Lapangan <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Aspal berlubang telah ditambal menggunakan campuran hotmix dan dipadatkan menggunakan alat pemadat..."
                  className="w-full text-sm p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none transition"
                  required
                />
              </div>

              {/* Photo URL */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  URL Foto Bukti Penyelesaian <span className="text-rose-500">*</span>
                </label>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => {
                    setPhotoUrl(e.target.value);
                    setPhotoPreviewError(false);
                  }}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  required
                />

                {/* Photo Preview */}
                {photoUrl && !photoPreviewError && (
                  <div className="mt-2 rounded-xl overflow-hidden border border-slate-200">
                    <img
                      src={photoUrl}
                      alt="Preview foto bukti"
                      className="w-full h-36 object-cover"
                      onError={() => setPhotoPreviewError(true)}
                    />
                    <div className="px-3 py-1.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold flex items-center gap-1">
                      <Camera size={11} /> Preview foto bukti
                    </div>
                  </div>
                )}
                {photoPreviewError && (
                  <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                    ⚠ URL foto tidak valid atau tidak dapat dimuat.
                  </p>
                )}
                <p className="text-[10px] text-slate-400 mt-1">
                  * Foto bukti merupakan syarat sah penutupan laporan di sistem
                </p>
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeResolveModal}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resolving}
                  className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 rounded-xl cursor-pointer shadow-md transition"
                >
                  {resolving ? 'Menyimpan...' : 'Kirim Bukti & Selesaikan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
