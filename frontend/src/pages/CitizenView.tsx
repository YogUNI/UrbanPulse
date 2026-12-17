import React, { useState, useEffect, useCallback } from 'react';
import { InteractiveMap } from '../components/InteractiveMap';
import { CreateReportModal } from '../components/CreateReportModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { ReportDiscussionModal } from '../components/ReportDiscussionModal';
import { Report, Category } from '../types';
import {
  PlusCircle, MapPin, ListFilter, Sparkles, History,
  ChevronLeft, ChevronRight, FileText, User2,
  Trash2, Pencil, ThumbsUp, X, MessageSquare,
  LogIn, UserPlus, ShieldAlert,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

// ─── Status helpers ─────────────────────────────────────────────────────────
const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  under_review: 'Dalam Tinjauan',
  verified: 'Terverifikasi',
  in_progress: 'Dikerjakan',
  resolved: 'Selesai',
  rejected: 'Ditolak',
};

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-rose-500/15 text-rose-300 border border-rose-500/30',
  under_review: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
  verified: 'bg-sky-500/15 text-sky-300 border border-sky-500/30',
  in_progress: 'bg-purple-500/15 text-purple-300 border border-purple-500/30',
  resolved: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  rejected: 'bg-slate-800 text-slate-400 border border-slate-700',
};

// ─── Props ──────────────────────────────────────────────────────────────────
interface CitizenViewProps {
  reports: Report[];
  categories: Category[];
  onRefresh: () => void;
  onRequireLogin?: (tab?: 'login' | 'register') => void;
}

interface EditData {
  title: string;
  description: string;
  category_id: string;
}

// ─── Component ──────────────────────────────────────────────────────────────
export const CitizenView: React.FC<CitizenViewProps> = ({ reports, categories, onRefresh, onRequireLogin }) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  // Auth gate modal for guest/public mode
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<'create_report' | 'my_reports'>('create_report');

  // Map / report creation
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCoord, setSelectedCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [mapTargetLocation, setMapTargetLocation] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);
  const [pickerMode, setPickerMode] = useState(false);

  // Sidebar
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<'all' | 'mine'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('');

  // Laporan Saya
  const [myReports, setMyReports] = useState<Report[]>([]);
  const [myReportsLoading, setMyReportsLoading] = useState(false);

  // Audit trail
  const [historyData, setHistoryData] = useState<any[] | null>(null);
  const [historyTitle, setHistoryTitle] = useState('');

  // Delete
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; reportId: string; title: string }>({
    open: false, reportId: '', title: '',
  });

  // Edit
  const [editModal, setEditModal] = useState<{ open: boolean; report: Report | null }>({
    open: false, report: null,
  });
  const [editData, setEditData] = useState<EditData>({ title: '', description: '', category_id: '' });
  const [editLoading, setEditLoading] = useState(false);

  // Discussion Modal
  const [discussionReport, setDiscussionReport] = useState<Report | null>(null);
  const [isDiscussionOpen, setIsDiscussionOpen] = useState(false);

  // ─── Fetch My Reports ───────────────────────────────────────────────────
  const fetchMyReports = useCallback(async () => {
    setMyReportsLoading(true);
    try {
      const res = await api.get('/reports/mine');
      if (res.data.success) setMyReports(res.data.data);
    } catch {
      showToast('Gagal memuat laporan Anda', 'error');
    } finally {
      setMyReportsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (sidebarTab === 'mine') fetchMyReports();
  }, [sidebarTab, fetchMyReports]);

  // ─── Picker mode ────────────────────────────────────────────────────────
  const handleStartReport = () => {
    if (!user) {
      showToast('Anda belum login. Silakan login atau buat akun terlebih dahulu untuk membuat laporan.', 'error');
      setAuthModalReason('create_report');
      setShowAuthModal(true);
      return;
    }
    setPickerMode(true);
  };

  const handleCoordSelect = (coord: { lat: number; lng: number }) => {
    if (!user) {
      showToast('Anda belum login. Silakan login atau buat akun terlebih dahulu untuk membuat laporan.', 'error');
      setPickerMode(false);
      setAuthModalReason('create_report');
      setShowAuthModal(true);
      return;
    }
    setSelectedCoord(coord);
    setPickerMode(false);
    setIsModalOpen(true);
  };

  // ─── Audit Trail ────────────────────────────────────────────────────────
  const viewAuditTrail = async (report: Report) => {
    try {
      const res = await api.get(`/reports/${report.id}/history`);
      if (res.data.success) {
        setHistoryData(res.data.data);
        setHistoryTitle(report.title);
      }
    } catch {
      showToast('Gagal mengambil riwayat status laporan', 'error');
    }
  };

  // ─── Delete ─────────────────────────────────────────────────────────────
  const handleDeleteConfirm = async () => {
    try {
      const res = await api.delete(`/reports/${deleteModal.reportId}`);
      if (res.data.success) {
        showToast('Laporan berhasil dihapus.', 'success');
        setDeleteModal({ open: false, reportId: '', title: '' });
        fetchMyReports();
        onRefresh();
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal menghapus laporan', 'error');
    }
  };

  // ─── Edit ───────────────────────────────────────────────────────────────
  const openEdit = (report: Report) => {
    setEditData({ title: report.title, description: report.description, category_id: report.category_id });
    setEditModal({ open: true, report });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal.report) return;
    setEditLoading(true);
    try {
      const res = await api.patch(`/reports/${editModal.report.id}`, editData);
      if (res.data.success) {
        showToast('Laporan berhasil diperbarui!', 'success');
        setEditModal({ open: false, report: null });
        fetchMyReports();
        onRefresh();
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal memperbarui laporan', 'error');
    } finally {
      setEditLoading(false);
    }
  };

  // ─── Filtered list ───────────────────────────────────────────────────────
  const filteredReports = categoryFilter
    ? reports.filter((r) => r.category_id === categoryFilter)
    : reports;

  // ─── Report Card Renderer ────────────────────────────────────────────────
  const renderCard = (report: Report, showActions: boolean) => {
    return (
      <div
        key={report.id}
        onClick={() => {
          if (report.location?.coordinates) {
            const [lng, lat] = report.location.coordinates;
            // Kirim koordinat tujuan sekali saja untuk animasi terbang
            setMapTargetLocation({ lat, lng, zoom: 17 });
            showToast(`🎯 Menuju lokasi: ${report.title}`, 'info');
          }
        }}
        className="p-3.5 rounded-2xl border border-slate-800/90 bg-slate-900/60 hover:bg-slate-900/95 hover:border-sky-500/40 transition-all duration-200 space-y-2.5 group backdrop-blur-md shadow-md hover:shadow-sky-500/10 cursor-pointer"
      >
        {/* Top: Category badge + Status badge */}
        <div className="flex items-center justify-between gap-1 flex-wrap">
          <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-slate-800/80 text-slate-300 border border-slate-700/60">
            {report.category_name}
          </span>
          <span className={`text-[9px] font-bold uppercase px-2.5 py-0.5 rounded-full ${STATUS_BADGE[report.status] || 'bg-slate-800 text-slate-400'}`}>
            {STATUS_LABEL[report.status] || report.status}
          </span>
        </div>

        {/* Title + Description */}
        <h4 className="text-xs font-bold text-white group-hover:text-sky-300 transition-colors line-clamp-1">{report.title}</h4>
        <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{report.description}</p>

        {/* Footer */}
        <div
          className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[10px]"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="flex items-center gap-1 text-sky-400 font-bold">
            <ThumbsUp size={11} /> {report.confirmation_count}
          </span>
          <div className="flex items-center gap-1">
            {/* Edit/Delete: only for pending reports in "mine" tab */}
            {showActions && report.status === 'pending' && (
              <>
                <button
                  onClick={() => openEdit(report)}
                  className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-amber-950/40 rounded-lg cursor-pointer transition"
                  title="Edit Laporan"
                >
                  <Pencil size={13} />
                </button>
                <button
                  onClick={() => setDeleteModal({ open: true, reportId: report.id, title: report.title })}
                  className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg cursor-pointer transition"
                  title="Hapus Laporan"
                >
                  <Trash2 size={13} />
                </button>
              </>
            )}
            <button
              onClick={() => {
                setDiscussionReport(report);
                setIsDiscussionOpen(true);
              }}
              className="flex items-center gap-1 text-slate-400 hover:text-sky-300 font-bold hover:underline cursor-pointer px-1 py-1"
              title="Diskusi Komunitas"
            >
              <MessageSquare size={12} /> Diskusi
            </button>
            <button
              onClick={() => viewAuditTrail(report)}
              className="flex items-center gap-1 text-sky-400 hover:text-sky-300 font-bold hover:underline cursor-pointer px-1 py-1"
            >
              <History size={12} /> Riwayat
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ─── Render ──────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 flex flex-row h-[calc(100vh-4rem)] overflow-hidden">
      {/* ── Collapsible Sidebar ── */}
      <div
        className={`
          bg-slate-950/90 backdrop-blur-xl border-r border-slate-800/90 flex flex-col z-10 shadow-2xl text-white
          transition-all duration-300 ease-in-out overflow-hidden flex-shrink-0
          ${sidebarOpen ? 'w-80 xl:w-96' : 'w-0'}
        `}
      >
        {/* Inner wrapper keeps fixed width so content doesn't squish during animation */}
        <div className="w-80 xl:w-96 flex flex-col h-full">

          {/* Header */}
          <div className="p-4 border-b border-slate-800/80 space-y-3 flex-shrink-0 bg-slate-950/40">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
                <MapPin size={15} className="text-sky-400" /> Laporan Masalah
              </h2>
              <span className="text-[11px] font-bold px-2 py-0.5 bg-sky-500/15 text-sky-300 border border-sky-500/30 rounded-full shadow-[0_0_8px_rgba(56,189,248,0.2)]">
                {sidebarTab === 'all' ? filteredReports.length : myReports.length}
              </span>
            </div>

            {/* Tabs */}
            <div className="flex bg-slate-900/90 p-1 rounded-xl text-xs font-bold border border-slate-800">
              <button
                onClick={() => setSidebarTab('all')}
                className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  sidebarTab === 'all'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <MapPin size={12} /> Semua
              </button>
              <button
                onClick={() => {
                  if (!user) {
                    showToast('Silakan login terlebih dahulu untuk melihat laporan Anda.', 'info');
                    setAuthModalReason('my_reports');
                    setShowAuthModal(true);
                    return;
                  }
                  setSidebarTab('mine');
                }}
                className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  sidebarTab === 'mine'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <User2 size={12} /> Laporan Saya
              </button>
            </div>

            {/* Category filter — only on "Semua" tab */}
            {sidebarTab === 'all' && (
              <div className="flex items-center gap-2 bg-slate-900/80 px-2.5 py-1.5 rounded-xl border border-slate-800 text-xs">
                <ListFilter size={13} className="text-slate-400 flex-shrink-0" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-transparent w-full text-xs font-semibold text-slate-200 focus:outline-none cursor-pointer [&>option]:bg-slate-900 [&>option]:text-white"
                >
                  <option value="">Semua Kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {sidebarTab === 'all' ? (
              filteredReports.length === 0 ? (
                <div className="text-center text-slate-500 text-xs pt-10 space-y-2">
                  <MapPin size={32} className="mx-auto text-slate-600" />
                  <p>Belum ada laporan</p>
                </div>
              ) : (
                filteredReports.map((r) => renderCard(r, false))
              )
            ) : myReportsLoading ? (
              <div className="text-center text-slate-400 text-xs pt-10">
                Memuat laporan Anda...
              </div>
            ) : myReports.length === 0 ? (
              <div className="text-center text-slate-500 text-xs pt-10 space-y-2">
                <FileText size={32} className="mx-auto text-slate-600" />
                <p>Anda belum pernah membuat laporan.</p>
                <p className="text-sky-400 hover:text-sky-300 font-semibold cursor-pointer" onClick={handleStartReport}>
                  Buat laporan pertama Anda →
                </p>
              </div>
            ) : (
              myReports.map((r) => renderCard(r, true))
            )}
          </div>
        </div>
      </div>

      {/* ── Map Area ── */}
      <div className="flex-1 min-w-0 h-full relative overflow-hidden">
        {/* Sidebar Toggle */}
        <button
          onClick={() => setSidebarOpen((v) => !v)}
          className="absolute left-2 top-1/2 -translate-y-1/2 z-[450] w-7 h-14 bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:text-white rounded-r-xl shadow-xl flex items-center justify-center cursor-pointer hover:bg-slate-800 transition backdrop-blur-md"
          title={sidebarOpen ? 'Sembunyikan sidebar' : 'Tampilkan sidebar'}
        >
          {sidebarOpen
            ? <ChevronLeft size={14} className="text-slate-300" />
            : <ChevronRight size={14} className="text-slate-300" />}
        </button>

        {/* Picker Mode Banner */}
        {pickerMode && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[450] pointer-events-auto max-w-[90vw]">
            <div className="bg-amber-500 text-white text-xs font-bold px-5 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 whitespace-nowrap">
              <Sparkles size={16} />
              Klik titik masalah di peta untuk menandai lokasi...
              <button
                onClick={() => setPickerMode(false)}
                className="ml-2 text-white/80 hover:text-white cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* 2D Satellite / Street Map */}
        <div className="absolute inset-0 z-10">
          <InteractiveMap
            reports={filteredReports}
            targetLocation={mapTargetLocation}
            pickerMode={pickerMode}
            selectedCoord={selectedCoord}
            onCoordSelect={handleCoordSelect}
            onRefreshReports={onRefresh}
            hasBottomRightFab={true}
            onOpenDiscussion={(rep) => {
              setDiscussionReport(rep);
              setIsDiscussionOpen(true);
            }}
          />
        </div>

        {/* FAB */}
        <div className="absolute bottom-6 right-6 z-[400]">
          <button
            onClick={handleStartReport}
            className="px-5 py-3.5 bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 hover:from-sky-400 hover:to-cyan-400 text-white rounded-2xl shadow-xl shadow-sky-500/30 hover:shadow-sky-400/50 font-black text-sm flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <PlusCircle size={20} />
            <span>Buat Laporan</span>
          </button>
        </div>
      </div>

      {/* ── Audit Trail Modal ── */}
      {historyData && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <div className="bg-slate-900 border border-slate-800 text-white max-w-md w-full rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">Linimasa Audit Trail</h3>
                <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{historyTitle}</p>
              </div>
              <button
                onClick={() => setHistoryData(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {historyData.map((h: any) => (
                <div key={h.id} className="relative pl-6 pb-2 border-l-2 border-sky-500/40 last:border-l-0 text-xs">
                  <div className="absolute -left-1.5 top-0 w-3 h-3 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
                  <div className="font-bold text-sky-300 uppercase text-[10px] tracking-wider">
                    {STATUS_LABEL[h.status] || h.status.replace('_', ' ')}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">{h.notes || 'Status diperbarui'}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {new Date(h.changed_at).toLocaleString('id-ID')} · Oleh:{' '}
                    {h.changer_name || 'Sistem (Otomatis)'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Modal ── */}
      {editModal.open && editModal.report && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
          <div className="bg-slate-900 border border-slate-800 text-white max-w-md w-full rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
              <div>
                <h3 className="font-bold text-white">Edit Laporan</h3>
                <p className="text-xs text-slate-400 mt-0.5">Hanya laporan berstatus <em>pending</em> yang bisa diedit</p>
              </div>
              <button onClick={() => setEditModal({ open: false, report: null })} className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">Kategori</label>
                <select
                  value={editData.category_id}
                  onChange={(e) => setEditData({ ...editData, category_id: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white focus:outline-none focus:border-sky-400"
                  required
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">Judul Laporan</label>
                <input
                  type="text"
                  value={editData.title}
                  onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">Deskripsi</label>
                <textarea
                  rows={3}
                  value={editData.description}
                  onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 resize-none"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditModal({ open: false, report: null })} className="px-4 py-2 text-sm font-semibold text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl cursor-pointer transition">
                  Batal
                </button>
                <button type="submit" disabled={editLoading} className="px-5 py-2 text-sm font-bold text-white bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-50 rounded-xl cursor-pointer shadow-lg shadow-sky-500/30 transition">
                  {editLoading ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Confirm Modal ── */}
      <ConfirmModal
        isOpen={deleteModal.open}
        title="Hapus Laporan?"
        message={`Laporan "${deleteModal.title}" akan dihapus secara permanen. Tindakan ini tidak bisa dibatalkan.`}
        confirmLabel="Ya, Hapus Laporan"
        confirmVariant="danger"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal({ open: false, reportId: '', title: '' })}
      />

      {/* ── Create Report Modal ── */}
      <CreateReportModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        categories={categories}
        selectedCoord={selectedCoord}
        onReportCreated={() => {
          onRefresh();
          if (sidebarTab === 'mine') fetchMyReports();
        }}
      />

      {/* ── Community Discussion Modal ── */}
      <ReportDiscussionModal
        report={discussionReport}
        isOpen={isDiscussionOpen}
        onClose={() => {
          setIsDiscussionOpen(false);
          setDiscussionReport(null);
        }}
      />

      {/* ── Guest Auth Required Modal ── */}
      {showAuthModal && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 border border-slate-800 text-white max-w-md w-full rounded-3xl p-6 sm:p-7 shadow-2xl relative space-y-5">
            {/* Ambient Top Glow */}
            <div className="absolute -top-16 -right-16 w-36 h-36 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-400">
                <ShieldAlert size={24} />
              </div>
              <button
                onClick={() => setShowAuthModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-black text-white tracking-tight">
                {authModalReason === 'create_report' ? 'Login untuk Membuat Laporan' : 'Login untuk Melihat Laporan Anda'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {authModalReason === 'create_report'
                  ? 'Anda sedang berada dalam Mode Publik (Jelajahi Peta). Untuk menjaga keaslian dan akuntabilitas tindak lanjut dinas, silakan masuk atau daftar akun warga terlebih dahulu.'
                  : 'Riwayat laporan tersimpan aman di akun Anda. Silakan masuk untuk melihat tiket dan memantau status pengerjaan dinas.'}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowAuthModal(false);
                  if (onRequireLogin) onRequireLogin('login');
                }}
                className="w-full py-3 px-4 bg-gradient-to-r from-sky-500 via-cyan-500 to-blue-600 hover:from-sky-400 hover:to-cyan-400 text-white font-black text-xs sm:text-sm rounded-xl transition shadow-lg shadow-sky-500/25 cursor-pointer flex items-center justify-center gap-2"
              >
                <LogIn size={15} />
                <span>Masuk ke Akun Anda</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowAuthModal(false);
                  if (onRequireLogin) onRequireLogin('register');
                }}
                className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-slate-500 text-slate-200 hover:text-white font-bold text-xs sm:text-sm rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
              >
                <UserPlus size={15} className="text-sky-400" />
                <span>Daftar Akun Warga Baru</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className="w-full py-2 text-center text-xs font-semibold text-slate-400 hover:text-slate-200 transition cursor-pointer"
              >
                Tetap Jelajahi Peta (Mode Tamu)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
