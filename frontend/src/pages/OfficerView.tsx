import React, { useState } from 'react';
import { Report } from '../types';
import { HardHat, PlayCircle, CheckCircle, Camera, Clock, AlertCircle } from 'lucide-react';
import api from '../services/api';

interface OfficerViewProps {
  reports: Report[];
  onRefresh: () => void;
}

export const OfficerView: React.FC<OfficerViewProps> = ({ reports, onRefresh }) => {
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [loading, setLoading] = useState(false);

  // Filter tugas petugas lapangan: verified atau in_progress
  const myTasks = reports.filter(
    (r) => r.status === 'verified' || r.status === 'in_progress'
  );

  const handleStartWork = async (id: string) => {
    try {
      const res = await api.patch(`/reports/${id}/status`, {
        status: 'in_progress',
      });
      if (res.data.success) {
        alert('Tugas dimulai! Status telah diubah menjadi in_progress.');
        onRefresh();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal memulai penanganan');
    }
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;
    if (!notes || !photoUrl) {
      alert('Sesuai PROJECT.md: Catatan penanganan dan foto bukti wajib disertakan!');
      return;
    }

    setLoading(true);
    try {
      const res = await api.patch(`/reports/${selectedReport.id}/status`, {
        status: 'resolved',
        notes,
        photo_urls: [photoUrl],
      });
      if (res.data.success) {
        alert('Tugas telah berhasil diselesaikan (resolved)! Bukti foto tersimpan.');
        setSelectedReport(null);
        setNotes('');
        setPhotoUrl('');
        onRefresh();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal menyelesaikan tugas');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <HardHat className="text-purple-600" /> Daftar Tugas Lapangan Petugas
          </h2>
          <p className="text-xs text-slate-500">
            Penanganan masalah: Verified &rarr; In Progress &rarr; Selesai (Resolved dengan bukti foto)
          </p>
        </div>
        <span className="px-3 py-1 bg-purple-100 text-purple-800 text-xs font-bold rounded-full">
          {myTasks.length} Tugas Aktif
        </span>
      </div>

      {myTasks.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-sm">
          Tidak ada tugas lapangan yang aktif saat ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myTasks.map((task) => (
            <div
              key={task.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full text-white ${
                      task.status === 'verified' ? 'bg-blue-600' : 'bg-purple-600'
                    }`}
                  >
                    {task.status.replace('_', ' ')}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">{task.category_name}</span>
                </div>
                <h3 className="font-bold text-slate-800 text-base">{task.title}</h3>
                <p className="text-xs text-slate-600 line-clamp-3">{task.description}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Clock size={14} /> Prioritas: <strong className="text-slate-700">{task.priority_score.toFixed(1)}</strong>
                </span>

                {task.status === 'verified' && (
                  <button
                    onClick={() => handleStartWork(task.id)}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition"
                  >
                    <PlayCircle size={15} /> Mulai Kerjakan
                  </button>
                )}

                {task.status === 'in_progress' && (
                  <button
                    onClick={() => setSelectedReport(task)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition"
                  >
                    <CheckCircle size={15} /> Tandai Selesai
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Upload Bukti Selesai */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 shadow-2xl space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-800">Tandai Tugas Selesai (Resolved)</h3>
              <p className="text-xs text-slate-500">
                Laporan: <span className="font-bold text-slate-700">{selectedReport.title}</span>
              </p>
            </div>

            <form onSubmit={handleResolve} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Penanganan Lapangan (Wajib)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Aspal berlubang telah ditambal dengan hotmix dan dipadatkan..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tautan Foto Bukti Penyelesaian (Wajib)
                </label>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  *Foto bukti merupakan syarat sah penutupan laporan di sistem
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer shadow-md"
                >
                  {loading ? 'Menyimpan...' : 'Kirim Bukti & Selesaikan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
