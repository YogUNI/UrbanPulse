import React, { useState, useEffect, useCallback } from 'react';
import { InteractiveMap } from '../components/InteractiveMap';
import { GlobeMap } from '../components/GlobeMap';
import { CreateReportModal } from '../components/CreateReportModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { ReportDiscussionModal } from '../components/ReportDiscussionModal';
import { Report, Category } from '../types';
import {
  PlusCircle, MapPin, ListFilter, Sparkles, History,
  ChevronLeft, ChevronRight, FileText, User2,
  Trash2, Pencil, ThumbsUp, X, MessageSquare,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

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
  pending: 'bg-red-100 text-red-700',
  under_review: 'bg-amber-100 text-amber-700',
  verified: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-purple-100 text-purple-700',
  resolved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-slate-100 text-slate-500',
};

// ─── Props ──────────────────────────────────────────────────────────────────
interface CitizenViewProps {
  reports: Report[];
  categories: Category[];
  onRefresh: () => void;
}

interface EditData {
  title: string;
  description: string;
  category_id: string;
}

// ─── Component ──────────────────────────────────────────────────────────────
export const CitizenView: React.FC<CitizenViewProps> = ({ reports, categories, onRefresh }) => {
  const { showToast } = useToast();

  // Map / report creation
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCoord, setSelectedCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [pickerMode, setPickerMode] = useState(false);
  const [mapMode, setMapMode] = useState<'3d' | '2d'>('3d');
  const [transitionTarget, setTransitionTarget] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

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
  const handleStartReport = () => setPickerMode(true);

  const handleCoordSelect = (coord: { lat: number; lng: number }) => {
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
  const renderCard = (report: Report, showActions: boolean) => (
    <div
      key={report.id}
      className="p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/20 transition space-y-2 group"
    >
      {/* Top: Category badge + Status badge */}
      <div className="flex items-center justify-between gap-1 flex-wrap">
        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
          {report.category_name}
        </span>
        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${STATUS_BADGE[report.status] || 'bg-slate-100 text-slate-500'}`}>
          {STATUS_LABEL[report.status] || report.status}
        </span>
      </div>

      {/* Title + Description */}
      <h4 className="text-xs font-bold text-slate-800 line-clamp-1">{report.title}</h4>
      <p className="text-[11px] text-slate-500 line-clamp-2">{report.description}</p>

      {/* Footer */}
      <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px]">
        <span className="flex items-center gap-1 text-blue-600 font-bold">
          <ThumbsUp size={11} /> {report.confirmation_count}
        </span>
        <div className="flex items-center gap-0.5">
          {/* Edit/Delete: only for pending reports in "mine" tab */}
          {showActions && report.status === 'pending' && (
            <>
              <button
                onClick={() => openEdit(report)}
                className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer transition"
                title="Edit Laporan"
              >
                <Pencil size={13} />
              </button>
              <button
                onClick={() => setDeleteModal({ open: true, reportId: report.id, title: report.title })}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition"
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
            className="flex items-center gap-0.5 text-slate-500 hover:text-blue-600 font-bold hover:underline cursor-pointer px-1 py-1"
            title="Diskusi Komunitas"
          >
            <MessageSquare size={12} /> Diskusi
          </button>
          <button
            onClick={() => viewAuditTrail(report)}
            className="flex items-center gap-0.5 text-blue-600 font-bold hover:underline cursor-pointer px-1 py-1"
          >
            <History size={12} /> Riwayat
          </button>
        </div>
      </div>
    </div>
  );

  // ─── Render ──────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 flex flex-row h-[calc(100vh-4rem)] overflow-hidden">
      {/* ── Collapsible Sidebar ── */}
      <div
        className={`
          bg-white border-r border-slate-200 flex flex-col z-10 shadow-sm
          transition-all duration-300 ease-in-out overflow-hidden flex-shrink-0
          ${sidebarOpen ? 'w-80 xl:w-96' : 'w-0'}
        `}
      >
        {/* Inner wrapper keeps fixed width so content doesn't squish during animation */}
        <div className="w-80 xl:w-96 flex flex-col h-full">

          {/* Header */}
          <div className="p-4 border-b border-slate-100 space-y-3 flex-shrink-0">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                <MapPin size={15} className="text-blue-600" /> Laporan Masalah
              </h2>
              <span className="text-[11px] font-bold px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full">
                {sidebarTab === 'all' ? filteredReports.length : myReports.length}
              </span>
            </div>

            {/* Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                onClick={() => setSidebarTab('all')}
                className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  sidebarTab === 'all' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <MapPin size={12} /> Semua
              </button>
              <button
                onClick={() => setSidebarTab('mine')}
                className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  sidebarTab === 'mine' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <User2 size={12} /> Laporan Saya
              </button>
            </div>

            {/* Category filter — only on "Semua" tab */}
            {sidebarTab === 'all' && (
              <div className="flex items-center gap-2 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs">
                <ListFilter size={13} className="text-slate-400 flex-shrink-0" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-transparent w-full text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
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
                <div className="text-center text-slate-300 text-xs pt-10 space-y-2">
                  <MapPin size={32} className="mx-auto" />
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
              <div className="text-center text-slate-300 text-xs pt-10 space-y-2">
                <FileText size={32} className="mx-auto" />
                <p>Anda belum pernah membuat laporan.</p>
                <p className="text-blue-500 font-semibold cursor-pointer" onClick={handleStartReport}>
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
          className="absolute left-2 top-1/2 -translate-y-1/2 z-[450] w-7 h-14 bg-white border border-slate-200 rounded-r-xl shadow-md flex items-center justify-center cursor-pointer hover:bg-slate-50 transition"
          title={sidebarOpen ? 'Sembunyikan sidebar' : 'Tampilkan sidebar'}
        >
          {sidebarOpen
            ? <ChevronLeft size={14} className="text-slate-500" />
            : <ChevronRight size={14} className="text-slate-500" />}
        </button>

        {/* Picker Mode Banner */}
        {pickerMode && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[450]">
            <div className="bg-amber-500 text-white text-xs font-bold px-5 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 animate-pulse">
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

        {/* Atmospheric Dive & Lift Transition Overlay (Zero-blur for maximum 120 FPS GPU composite) */}
        {isTransitioning && (
          <div className="absolute inset-0 z-[480] pointer-events-none bg-radial from-blue-400/20 via-blue-900/40 to-slate-950/70 animate-in fade-in duration-500"></div>
        )}

        {/* 2D Satellite / Street Map (Pre-mounted in background for instant 120 FPS transition) */}
        <div
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            mapMode === '2d'
              ? 'opacity-100 z-10 pointer-events-auto'
              : 'opacity-0 z-0 pointer-events-none'
          }`}
          style={{ willChange: 'opacity' }}
        >
          <InteractiveMap
            reports={filteredReports}
            pickerMode={pickerMode}
            selectedCoord={selectedCoord}
            onCoordSelect={handleCoordSelect}
            onRefreshReports={onRefresh}
            onOpenDiscussion={(rep) => {
              setDiscussionReport(rep);
              setIsDiscussionOpen(true);
            }}
            onSwitchTo3D={(targetCoord) => {
              if (targetCoord) setTransitionTarget(targetCoord);
              setIsTransitioning(true);
              setMapMode('3d');
              setTimeout(() => setIsTransitioning(false), 700);
            }}
            initialCenter={transitionTarget}
          />
        </div>

        {/* 3D WebGL Satellite Globe (Pre-mounted to eliminate WebGL shader recompilation & context loss) */}
        <div
          className={`absolute inset-0 transition-all duration-700 ease-in-out ${
            mapMode === '3d'
              ? 'opacity-100 scale-100 z-20 pointer-events-auto'
              : 'opacity-0 scale-105 z-0 pointer-events-none'
          }`}
          style={{ willChange: 'opacity, transform' }}
        >
          <GlobeMap
            reports={filteredReports}
            pickerMode={pickerMode}
            selectedCoord={selectedCoord}
            targetCenter={transitionTarget}
            onCoordSelect={handleCoordSelect}
            onRefreshReports={onRefresh}
            onOpenDiscussion={(rep) => {
              setDiscussionReport(rep);
              setIsDiscussionOpen(true);
            }}
            onSwitchTo2D={(target) => {
              if (target) setTransitionTarget(target);
              setIsTransitioning(true);
              setMapMode('2d');
              setTimeout(() => setIsTransitioning(false), 700);
            }}
          />
        </div>

        {/* FAB */}
        <div className="absolute bottom-6 right-6 z-[400]">
          <button
            onClick={handleStartReport}
            className="px-5 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-xl hover:shadow-2xl font-black text-sm flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <PlusCircle size={20} />
            <span>Buat Laporan</span>
          </button>
        </div>
      </div>

      {/* ── Audit Trail Modal ── */}
      {historyData && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Linimasa Audit Trail</h3>
                <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{historyTitle}</p>
              </div>
              <button
                onClick={() => setHistoryData(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {historyData.map((h: any) => (
                <div key={h.id} className="relative pl-6 pb-2 border-l-2 border-blue-200 last:border-l-0 text-xs">
                  <div className="absolute -left-1.5 top-0 w-3 h-3 rounded-full bg-blue-600" />
                  <div className="font-bold text-slate-800 uppercase text-[10px] tracking-wider">
                    {STATUS_LABEL[h.status] || h.status.replace('_', ' ')}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{h.notes || 'Status diperbarui'}</div>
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
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white max-w-md w-full rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="font-bold text-slate-800">Edit Laporan</h3>
                <p className="text-xs text-slate-400 mt-0.5">Hanya laporan berstatus <em>pending</em> yang bisa diedit</p>
              </div>
              <button onClick={() => setEditModal({ open: false, report: null })} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Kategori</label>
                <select
                  value={editData.category_id}
                  onChange={(e) => setEditData({ ...editData, category_id: e.target.value })}
                  className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  required
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Judul Laporan</label>
                <input
                  type="text"
                  value={editData.title}
                  onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                  className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Deskripsi</label>
                <textarea
                  rows={3}
                  value={editData.description}
                  onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                  className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditModal({ open: false, report: null })} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer">
                  Batal
                </button>
                <button type="submit" disabled={editLoading} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 rounded-xl cursor-pointer shadow-md transition">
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
    </div>
  );
};
