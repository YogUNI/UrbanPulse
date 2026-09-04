import React, { useState, useEffect } from 'react';
import { Report, Category } from '../types';
import { Shield, BarChart3, CheckCircle, XCircle, Zap, UserPlus, Layers } from 'lucide-react';
import api from '../services/api';

interface AdminViewProps {
  reports: Report[];
  categories: Category[];
  onRefresh: () => void;
}

export const AdminView: React.FC<AdminViewProps> = ({ reports, categories, onRefresh }) => {
  const [officers, setOfficers] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [selectedOfficer, setSelectedOfficer] = useState<{ [reportId: string]: string }>({});

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const [usersRes, summaryRes] = await Promise.all([
          api.get('/users?role=officer'),
          api.get('/analytics/summary'),
        ]);
        if (usersRes.data.success) setOfficers(usersRes.data.data);
        if (summaryRes.data.success) setSummary(summaryRes.data.data);
      } catch (err) {
        console.error('Failed to load admin metadata', err);
      }
    };
    fetchAdminData();
  }, [reports]);

  const handleApprove = async (id: string) => {
    try {
      const assignedOfficerId = selectedOfficer[id] || null;
      const res = await api.patch(`/reports/${id}/verify`, {
        priority_score: 5.0,
        assigned_officer_id: assignedOfficerId,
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
    if (!confirm('Darurat: Setujui langsung melewati validasi komunitas?')) return;
    try {
      const res = await api.patch(`/reports/${id}/override-verify`, {
        priority_score: 9.0,
        notes: 'Emergency Override oleh Admin',
      });
      if (res.data.success) {
        alert('Emergency Override Berhasil!');
        onRefresh();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal melakukan override');
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Masukkan alasan penolakan:');
    if (!reason) return;
    try {
      const res = await api.patch(`/reports/${id}/reject`, { reason });
      if (res.data.success) {
        alert('Laporan ditolak.');
        onRefresh();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal menolak');
    }
  };

  const pendingDecision = reports.filter((r) => r.status === 'under_review' || r.status === 'pending');

  return (
    <div className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto space-y-6">
      {/* Stat Cards (PROJECT.md section 9.2) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase text-slate-400">Total Laporan</div>
          <div className="text-2xl font-black text-slate-800 mt-1">{reports.length}</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase text-amber-500">Menunggu Verifikasi</div>
          <div className="text-2xl font-black text-amber-600 mt-1">{pendingDecision.length}</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase text-purple-500">Dalam Pengerjaan</div>
          <div className="text-2xl font-black text-purple-600 mt-1">
            {reports.filter((r) => r.status === 'in_progress').length}
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase text-emerald-500">Selesai Ditangani</div>
          <div className="text-2xl font-black text-emerald-600 mt-1">
            {reports.filter((r) => r.status === 'resolved').length}
          </div>
        </div>
      </div>

      {/* Main Table: Menunggu Keputusan Admin */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-800">Antrean Verifikasi & Penugasan Petugas</h3>
            <p className="text-xs text-slate-400">Verifikasi laporan dan tugaskan ke officer yang bertugas</p>
          </div>
          <span className="px-3 py-1 bg-amber-50 text-amber-700 text-xs font-bold rounded-full border border-amber-200">
            {pendingDecision.length} Laporan Menunggu
          </span>
        </div>

        {pendingDecision.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            Semua laporan telah diverifikasi!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-[10px] font-bold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="p-3">Status</th>
                  <th className="p-3">Kategori</th>
                  <th className="p-3">Judul & Masalah</th>
                  <th className="p-3 text-center">Konfirmasi Warga</th>
                  <th className="p-3">Tugaskan Petugas</th>
                  <th className="p-3 text-right">Aksi Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingDecision.map((report) => (
                  <tr key={report.id} className="hover:bg-slate-50/60 transition">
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
                      <div className="text-slate-400 text-[11px] line-clamp-1">{report.description}</div>
                    </td>
                    <td className="p-3 text-center font-bold text-slate-700">
                      👍 {report.confirmation_count}
                    </td>
                    <td className="p-3">
                      <select
                        value={selectedOfficer[report.id] || ''}
                        onChange={(e) =>
                          setSelectedOfficer({ ...selectedOfficer, [report.id]: e.target.value })
                        }
                        className="text-xs p-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                      >
                        <option value="">-- Pilih Officer --</option>
                        {officers.map((off) => (
                          <option key={off.id} value={off.id}>
                            {off.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleApprove(report.id)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle size={13} /> Setujui
                        </button>
                        <button
                          onClick={() => handleOverride(report.id)}
                          className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                          title="Override Darurat"
                        >
                          <Zap size={13} /> Override
                        </button>
                        <button
                          onClick={() => handleReject(report.id)}
                          className="px-2.5 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer"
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
    </div>
  );
};
