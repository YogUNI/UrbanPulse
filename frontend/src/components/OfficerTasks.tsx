import React, { useState } from 'react';
import { Report } from '../types';
import { PlayCircle, CheckCircle, Camera, AlertTriangle } from 'lucide-react';
import api from '../services/api';

interface OfficerTasksProps {
  reports: Report[];
  onRefresh: () => void;
  onSelectReport: (report: Report) => void;
}

export const OfficerTasks: React.FC<OfficerTasksProps> = ({
  reports,
  onRefresh,
  onSelectReport,
}) => {
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [loading, setLoading] = useState(false);

  // Filter laporan yang relevan untuk penanganan lapangan: verified atau in_progress
  const officerReports = reports.filter(
    (r) => r.status === 'verified' || r.status === 'in_progress'
  );

  const handleStartWork = async (id: string) => {
    try {
      const res = await api.patch(`/reports/${id}/status`, {
        status: 'in_progress',
      });
      if (res.data.success) {
        alert('Tugas dimulai! Status diubah menjadi in_progress.');
        onRefresh();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal memulai pekerjaan');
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
        alert('Tugas telah berhasil diselesaikan (resolved) dengan bukti foto!');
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
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Tugas Penanganan Lapangan (Officer)</h2>
        <p className="text-xs text-slate-500">
          Alur kerja penanganan: Verified → In Progress → Resolved (wajib foto bukti)
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {officerReports.map((report) => (
          <div
            key={report.id}
            className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs space-y-3 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full text-white ${
                    report.status === 'verified' ? 'bg-blue-600' : 'bg-purple-600'
                  }`}
                >
                  {report.status.replace('_', ' ')}
                </span>
                <span className="text-xs font-semibold text-slate-500">{report.category_name}</span>
              </div>
              <h4 className="font-bold text-slate-800 text-sm">{report.title}</h4>
              <p className="text-xs text-slate-600 mt-1 line-clamp-2">{report.description}</p>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <button
                onClick={() => onSelectReport(report)}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                Lihat di Peta
              </button>

              <div className="flex gap-2">
                {report.status === 'verified' && (
                  <button
                    onClick={() => handleStartWork(report.id)}
                    className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <PlayCircle size={14} /> Mulai Kerjakan
                  </button>
                )}

                {report.status === 'in_progress' && (
                  <button
                    onClick={() => setSelectedReport(report)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <CheckCircle size={14} /> Tandai Selesai
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Upload Bukti Selesai */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-800">
              Bukti Penyelesaian Lapangan (Resolved)
            </h3>
            <p className="text-xs text-slate-500">
              Target: <span className="font-bold text-slate-700">{selectedReport.title}</span>
            </p>

            <form onSubmit={handleResolve} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Pekerjaan (Wajib)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Misal: Jalan amblas sudah dicor ulang dan dipasangi rambu pengeringan..."
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  URL Foto Bukti Selesai (Wajib)
                </label>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  {loading ? 'Menyimpan...' : 'Kirim Bukti Selesai'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
