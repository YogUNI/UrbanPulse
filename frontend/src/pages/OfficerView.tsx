import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Report } from '../types';
import {
  HardHat, PlayCircle, CheckCircle2, Clock, Camera,
  MapPin, X, Search, Map as MapIcon, Globe as GlobeIcon,
  Navigation, MessageSquare, Layers, ExternalLink, Sparkles
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { BeforeAfterGallery } from '../components/BeforeAfterGallery';
import { InteractiveMap } from '../components/InteractiveMap';
import { GlobeMap } from '../components/GlobeMap';
import { ReportDiscussionModal } from '../components/ReportDiscussionModal';

type FilterTab = 'active' | 'verified' | 'in_progress' | 'done';
type MapMode = '2d' | '3d';
type MapScope = 'assigned' | 'all';
type MobilePane = 'tasks' | 'map';

interface OfficerViewProps {
  reports: Report[];
  onRefresh: () => void;
}

const STATUS_INFO: Record<string, { badge: string; label: string }> = {
  verified: {
    badge: 'bg-sky-500/15 text-sky-300 border border-sky-500/30',
    label: 'Siap Dikerjakan',
  },
  in_progress: {
    badge: 'bg-purple-500/15 text-purple-300 border border-purple-500/30',
    label: 'Sedang Dikerjakan',
  },
  resolved: {
    badge: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
    label: 'Selesai',
  },
};

export const OfficerView: React.FC<OfficerViewProps> = ({ reports, onRefresh }) => {
  const { showToast } = useToast();

  const [assignedReports, setAssignedReports] = useState<Report[]>([]);
  const [fetching, setFetching] = useState(true);
  const [filterTab, setFilterTab] = useState<FilterTab>('active');
  const [searchQuery, setSearchQuery] = useState('');

  // Map & 3D Globe State
  const [mapMode, setMapMode] = useState<MapMode>('2d');
  const [mapScope, setMapScope] = useState<MapScope>('assigned');
  const [mobilePane, setMobilePane] = useState<MobilePane>('tasks');
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null);
  const [targetLocation, setTargetLocation] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Discussion Modal
  const [discussionReport, setDiscussionReport] = useState<Report | null>(null);

  // Resolve Modal State
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoPreviewError, setPhotoPreviewError] = useState(false);
  const [resolving, setResolving] = useState(false);

  // ── Fetch assigned reports ─────────────────────────────────────────────────
  const fetchAssigned = useCallback(async () => {
    setFetching(true);
    try {
      const res = await api.get('/reports/assigned');
      if (res.data.success) setAssignedReports(res.data.data);
    } catch {
      showToast('Gagal memuat daftar tugas lapangan Anda', 'error');
    } finally {
      setFetching(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchAssigned();
  }, [fetchAssigned]);

  // ── Actions ────────────────────────────────────────────────────────────────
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

  const handleFocusOnMap = (task: Report) => {
    setFocusedTaskId(task.id);
    const coords = task.location?.coordinates;
    if (Array.isArray(coords) && coords.length >= 2) {
      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        setTargetLocation({
          lat,
          lng,
          zoom: 17,
        });
        setMobilePane('map');
        return;
      }
    }
    showToast('Koordinat lokasi tugas tidak tersedia.', 'warning');
  };

  // ── Computed Lists ─────────────────────────────────────────────────────────
  const verifiedTasks = useMemo(
    () => assignedReports.filter((r) => r.status === 'verified'),
    [assignedReports]
  );
  const inProgressTasks = useMemo(
    () => assignedReports.filter((r) => r.status === 'in_progress'),
    [assignedReports]
  );
  const activeTasks = useMemo(
    () => assignedReports.filter((r) => r.status === 'verified' || r.status === 'in_progress'),
    [assignedReports]
  );
  const doneTasks = useMemo(
    () => assignedReports.filter((r) => r.status === 'resolved'),
    [assignedReports]
  );

  const displayedTasks = useMemo(() => {
    const base =
      filterTab === 'active'
        ? activeTasks
        : filterTab === 'verified'
        ? verifiedTasks
        : filterTab === 'in_progress'
        ? inProgressTasks
        : doneTasks;

    if (!searchQuery.trim()) return base;
    const q = searchQuery.toLowerCase();
    return base.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        (t.category_name || '').toLowerCase().includes(q)
    );
  }, [filterTab, activeTasks, verifiedTasks, inProgressTasks, doneTasks, searchQuery]);

  const mapReports = useMemo(() => {
    if (mapScope === 'all' && reports.length > 0) return reports;
    return assignedReports;
  }, [mapScope, reports, assignedReports]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#020617] text-white">
      {/* Mobile Pane Switcher */}
      <div className="lg:hidden flex items-center gap-2 p-3 bg-slate-950/90 border-b border-slate-800/80 flex-shrink-0">
        <button
          onClick={() => setMobilePane('tasks')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
            mobilePane === 'tasks'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              : 'bg-slate-900 text-slate-400 border border-slate-800'
          }`}
        >
          <HardHat size={14} /> Daftar Tugas ({activeTasks.length})
        </button>
        <button
          onClick={() => setMobilePane('map')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
            mobilePane === 'map'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              : 'bg-slate-900 text-slate-400 border border-slate-800'
          }`}
        >
          <GlobeIcon size={14} /> Peta &amp; Satelit 3D
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* ─── LEFT PANEL: Task Command Queue ─────────────────────────────── */}
        <section
          className={`${
            mobilePane === 'tasks' ? 'flex' : 'hidden'
          } lg:flex flex-col w-full lg:w-[460px] xl:w-[500px] border-r border-slate-800/90 bg-slate-950/40 flex-shrink-0 overflow-hidden`}
        >
          {/* Search & Filter Header */}
          <div className="p-4 border-b border-slate-800/80 space-y-3 bg-slate-950/60 flex-shrink-0">
            <div className="relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tugas, kategori, atau lokasi..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60 transition"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {[
                { id: 'active' as FilterTab, label: 'Semua Aktif', count: activeTasks.length },
                { id: 'verified' as FilterTab, label: 'Siap', count: verifiedTasks.length },
                { id: 'in_progress' as FilterTab, label: 'Dikerjakan', count: inProgressTasks.length },
                { id: 'done' as FilterTab, label: 'Selesai', count: doneTasks.length },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                    filterTab === tab.id
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                      : 'bg-slate-900/70 text-slate-400 border border-slate-800/80 hover:text-slate-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
                      filterTab === tab.id ? 'bg-cyan-500/30 text-cyan-200' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Task Cards List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {fetching ? (
              <div className="flex flex-col items-center justify-center h-60 gap-3 text-slate-400">
                <HardHat size={34} className="animate-pulse text-cyan-500/50" />
                <span className="text-xs font-mono">Memuat tugas lapangan...</span>
              </div>
            ) : displayedTasks.length === 0 ? (
              <div className="p-10 text-center bg-slate-900/50 rounded-2xl border border-slate-800/80 mt-4">
                <HardHat size={40} className="mx-auto mb-3 text-slate-600" />
                <p className="text-slate-300 text-sm font-bold">
                  {filterTab === 'done'
                    ? 'Belum ada tugas yang diselesaikan.'
                    : 'Tidak ada tugas aktif yang sesuai.'}
                </p>
                <p className="text-slate-500 text-xs mt-1">
                  Admin Command Center akan mendisposisikan laporan ke akun Anda.
                </p>
              </div>
            ) : (
              displayedTasks.map((task) => {
                const statusInfo = STATUS_INFO[task.status] || STATUS_INFO.verified;
                const coords = task.location?.coordinates;
                const [lng, lat] = coords || [0, 0];
                const isFocused = focusedTaskId === task.id;

                return (
                  <div
                    key={task.id}
                    className={`p-4 rounded-2xl border backdrop-blur-sm transition space-y-3 ${
                      isFocused
                        ? 'bg-slate-900/95 border-cyan-500/60 shadow-lg shadow-cyan-500/10'
                        : 'bg-slate-900/60 border-slate-800/90 hover:border-slate-700'
                    }`}
                  >
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${statusInfo.badge}`}>
                            {statusInfo.label}
                          </span>
                          <span className="text-[10px] text-slate-400 font-semibold px-2 py-0.5 rounded-md bg-slate-800/80 border border-slate-700/60">
                            {task.category_name || 'Umum'}
                          </span>
                        </div>
                        <h3 className="font-bold text-white text-sm leading-snug">{task.title}</h3>
                      </div>

                      <div className="text-right flex-shrink-0 bg-slate-950/70 px-2.5 py-1.5 rounded-xl border border-slate-800">
                        <div className="text-[9px] text-slate-400 font-mono uppercase">Prioritas</div>
                        <div className="text-sm font-black text-cyan-400 font-mono">
                          {task.priority_score.toFixed(1)}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{task.description}</p>

                    {/* Photo Documentation */}
                    {task.photo_urls && task.photo_urls.length > 0 && (
                      <div className="rounded-xl overflow-hidden bg-slate-950/60 p-1.5 border border-slate-800/80">
                        <BeforeAfterGallery photoUrls={task.photo_urls} title={task.title} />
                      </div>
                    )}

                    {/* Meta Info */}
                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
                      {coords ? (
                        <span className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                          <MapPin size={12} className="text-cyan-400" />
                          {lat.toFixed(5)}, {lng.toFixed(5)}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500">Tanpa koordinat</span>
                      )}

                      <span className="flex items-center gap-1 text-[10px] text-slate-500">
                        <Clock size={11} />
                        {new Date(task.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    {/* Utility Actions Row */}
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleFocusOnMap(task)}
                        className="py-1.5 px-2 bg-slate-800/80 hover:bg-cyan-500/20 text-slate-200 hover:text-cyan-300 border border-slate-700/80 hover:border-cyan-500/40 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer"
                      >
                        <Navigation size={12} /> Peta
                      </button>

                      <button
                        type="button"
                        onClick={() => setDiscussionReport(task)}
                        className="py-1.5 px-2 bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer"
                      >
                        <MessageSquare size={12} /> Diskusi
                      </button>

                      {coords ? (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-1.5 px-2 bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition"
                        >
                          <ExternalLink size={12} /> Rute
                        </a>
                      ) : (
                        <span />
                      )}
                    </div>

                    {/* Primary Workflow Action */}
                    {task.status === 'verified' && (
                      <button
                        onClick={() => handleStartWork(task.id)}
                        className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-purple-500/20 transition"
                      >
                        <PlayCircle size={15} /> Mulai Kerjakan Tugas
                      </button>
                    )}

                    {task.status === 'in_progress' && (
                      <button
                        onClick={() => setSelectedReport(task)}
                        className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/20 transition"
                      >
                        <CheckCircle2 size={15} /> Tandai Selesai &amp; Upload Bukti
                      </button>
                    )}

                    {task.status === 'resolved' && (
                      <div className="w-full py-2 bg-emerald-500/10 text-emerald-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border border-emerald-500/25">
                        <CheckCircle2 size={14} /> Tugas Telah Diselesaikan
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* ─── RIGHT PANEL: Interactive GIS Map & 3D Satellite Globe ──────── */}
        <section
          className={`${
            mobilePane === 'map' ? 'flex' : 'hidden'
          } lg:flex flex-1 flex-col relative overflow-hidden bg-slate-950`}
        >
          {/* Floating Map & Satellite Controls */}
          <div className="absolute top-4 left-4 right-4 z-[500] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            {/* 2D Map vs 3D Satellite Switcher */}
            <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-950/90 backdrop-blur-xl border border-slate-800 shadow-2xl pointer-events-auto">
              <button
                type="button"
                onClick={() => setMapMode('2d')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  mapMode === '2d'
                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <MapIcon size={14} /> Peta GIS 2D
              </button>
              <button
                type="button"
                onClick={() => setMapMode('3d')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  mapMode === '3d'
                    ? 'bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow-md shadow-cyan-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <GlobeIcon size={14} /> Satelit 3D
              </button>
            </div>

            {/* Scope Filter: Assigned vs All City Reports */}
            <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-950/90 backdrop-blur-xl border border-slate-800 shadow-2xl pointer-events-auto">
              <button
                type="button"
                onClick={() => setMapScope('assigned')}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  mapScope === 'assigned'
                    ? 'bg-slate-800 text-cyan-300 border border-cyan-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <HardHat size={12} /> Tugas Saya ({assignedReports.length})
              </button>
              <button
                type="button"
                onClick={() => setMapScope('all')}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  mapScope === 'all'
                    ? 'bg-slate-800 text-sky-300 border border-sky-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers size={12} /> Semua Kota ({reports.length})
              </button>
            </div>
          </div>

          {/* Map / 3D Globe Canvas — only mounted when panel has visible dimensions */}
          <div className="flex-1 w-full h-full min-h-[320px] relative">
            <div className="absolute inset-0 z-10">
              {(isDesktop || mobilePane === 'map') && (
                mapMode === '2d' ? (
                  <InteractiveMap
                    reports={mapReports}
                    targetLocation={targetLocation}
                    onSelectReport={(rep) => setFocusedTaskId(rep.id)}
                    onRefreshReports={() => {
                      fetchAssigned();
                      onRefresh();
                    }}
                    onOpenDiscussion={(rep) => setDiscussionReport(rep)}
                    onSwitchTo3D={(coord) => {
                      if (coord && Number.isFinite(coord.lat) && Number.isFinite(coord.lng)) {
                        setTargetLocation({ ...coord, zoom: 15 });
                      }
                      setMapMode('3d');
                    }}
                  />
                ) : (
                  <GlobeMap
                    reports={mapReports}
                    targetCenter={targetLocation}
                    onSelectReport={(rep) => setFocusedTaskId(rep.id)}
                    onRefreshReports={() => {
                      fetchAssigned();
                      onRefresh();
                    }}
                    onOpenDiscussion={(rep) => setDiscussionReport(rep)}
                    onSwitchTo2D={(target) => {
                      if (target && Number.isFinite(target.lat) && Number.isFinite(target.lng)) {
                        setTargetLocation(target);
                      }
                      setMapMode('2d');
                    }}
                  />
                )
              )}
            </div>
          </div>
        </section>
      </div>

      {/* ─── Resolve Task Modal (Dark Obsidian Theme) ─────────────────────── */}
      {selectedReport && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="bg-slate-900 border border-slate-800 max-w-md w-full rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col text-white">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 bg-emerald-500/10 flex items-center justify-between flex-shrink-0">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase text-emerald-400 mb-1">
                  <Sparkles size={12} /> Penyelesaian Lapangan
                </div>
                <h3 className="text-base font-bold text-white">Tandai Tugas Selesai</h3>
                <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{selectedReport.title}</p>
              </div>
              <button
                onClick={closeResolveModal}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleResolve} className="p-5 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Catatan Penanganan Lapangan <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Aspal berlubang telah ditambal menggunakan hotmix dan dipadatkan..."
                  className="w-full text-sm p-3 rounded-xl border border-slate-700 bg-slate-950/80 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-400 resize-none transition"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  URL Foto Bukti Penyelesaian <span className="text-rose-400">*</span>
                </label>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => {
                    setPhotoUrl(e.target.value);
                    setPhotoPreviewError(false);
                  }}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950/80 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-400 transition"
                  required
                />

                {photoUrl && !photoPreviewError && (
                  <div className="mt-2.5 rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
                    <img
                      src={photoUrl}
                      alt="Preview foto bukti"
                      className="w-full h-36 object-cover"
                      onError={() => setPhotoPreviewError(true)}
                    />
                    <div className="px-3 py-1.5 bg-emerald-500/15 text-emerald-300 text-[10px] font-bold flex items-center gap-1.5">
                      <Camera size={12} /> Preview foto bukti siap dikirim
                    </div>
                  </div>
                )}

                {photoPreviewError && (
                  <p className="text-[11px] text-rose-400 mt-1.5">
                    ⚠ URL foto tidak valid atau tidak dapat dimuat.
                  </p>
                )}

                <p className="text-[10px] text-slate-500 mt-1.5">
                  * Foto bukti merupakan syarat sah penutupan laporan di sistem.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={closeResolveModal}
                  className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl cursor-pointer transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resolving}
                  className="px-5 py-2 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 rounded-xl cursor-pointer shadow-lg shadow-emerald-500/20 transition"
                >
                  {resolving ? 'Menyimpan...' : 'Kirim Bukti & Selesaikan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Discussion Modal ──────────────────────────────────────────────── */}
      <ReportDiscussionModal
        report={discussionReport}
        isOpen={Boolean(discussionReport)}
        onClose={() => setDiscussionReport(null)}
      />
    </div>
  );
};
