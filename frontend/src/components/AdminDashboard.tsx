import React, { useState } from 'react';
import { Report } from '../types';
import { CheckCircle, XCircle, Zap, UserCheck, Eye } from 'lucide-react';
import api from '../services/api';

interface AdminDashboardProps {
  reports: Report[];
  onRefresh: () => void;
  onSelectReport: (report: Report) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  reports,
  onRefresh,
  onSelectReport,
}) => {
  const [rejectReason, setRejectReason] = useState('');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  // Filter laporan yang butuh review admin: under_review atau pending
  const pendingReviewReports = reports.filter(
    (r) => r.status === 'under_review' || r.status === 'pending'
  );

  const handleApprove = async (id: string) => {
    try {
      const res = await api.patch(`/reports/${id}/verify`, {
        priority_score: 5.0,
      });
      if (res.data.success) {
        alert('Laporan berhasil disetujui (verified)!');
        onRefresh();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal memverifikasi');
    }
  };

  const handleOverride = async (id: string) => {
    if (!confirm('Apakah yakin ingin melewati validasi komunitas untuk kasus darurat ini?')) return;
    try {
      const res = await api.patch(`/reports/${id}/override-verify`, {
        priority_score: 9.0,
        notes: 'Darurat: diverifikasi langsung oleh Admin',
      });
      if (res.data.success) {
        alert('Emergency Override berhasil diterapkan!');
        onRefresh();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal melakukan override');
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Masukkan alasan penolakan laporan:');
    if (!reason) return;
    try {
      const res = await api.patch(`/reports/${id}/reject`, { reason });
      if (res.data.success) {
        alert('Laporan berhasil ditolak (rejected).');
        onRefresh();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal menolak laporan');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Antrean Verifikasi Admin</h2>
          <p className="text-xs text-slate-500">
            Dua lapis verifikasi: keputusan akhir ada di tangan admin (PROJECT.md)
          </p>
        </div>
        <div className="flex gap-2">
          <span className="px-3 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full">
            {pendingReviewReports.length} Laporan Butuh Keputusan
          </span>
        </div>
      </div>

      {pendingReviewReports.length === 0 ? (
        <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-slate-400 text-sm">
          Semua laporan telah ditinjau! Tidak ada laporan antrean saat ini.
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl shadow-xs border border-slate-200">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-[10px] font-bold text-slate-500">
              <tr>
                <th className="p-3">Status</th>
                <th className="p-3">Kategori</th>
                <th className="p-3">Judul & Detail</th>
                <th className="p-3 text-center">Konfirmasi Warga</th>
                <th className="p-3 text-center">Prioritas</th>
                <th className="p-3 text-right">Aksi Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pendingReviewReports.map((report) => (
                <tr key={report.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                        report.status === 'under_review'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {report.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-3 font-semibold text-slate-800">{report.category_name}</td>
                  <td className="p-3 max-w-xs">
                    <div className="font-bold text-slate-800 line-clamp-1">{report.title}</div>
                    <div className="text-slate-500 text-[11px] line-clamp-1">{report.description}</div>
                  </td>
                  <td className="p-3 text-center font-bold text-slate-700">
                    👍 {report.confirmation_count}
                  </td>
                  <td className="p-3 text-center font-bold text-blue-600">
                    {report.priority_score.toFixed(1)}
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => onSelectReport(report)}
                        className="p-1.5 text-slate-600 hover:bg-slate-200 rounded-lg"
                        title="Lihat di Peta"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        onClick={() => handleApprove(report.id)}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold flex items-center gap-1 shadow-xs"
                      >
                        <CheckCircle size={13} /> Setujui
                      </button>
                      <button
                        onClick={() => handleOverride(report.id)}
                        className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold flex items-center gap-1 shadow-xs"
                        title="Bypass verifikasi komunitas untuk kasus gawat darurat"
                      >
                        <Zap size={13} /> Override
                      </button>
                      <button
                        onClick={() => handleReject(report.id)}
                        className="px-2.5 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded-lg font-bold flex items-center gap-1 shadow-xs"
                      >
                        <XCircle size={13} /> Tolak
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
