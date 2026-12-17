import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Report } from '../types';
import {
  HardHat, PlayCircle, CheckCircle2, Clock, Camera,
  MapPin, X, Search, Map as MapIcon,
  Navigation, MessageSquare, Layers, ExternalLink, Sparkles,
  ChevronLeft, ChevronRight, Route as RouteIcon, Loader2
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { BeforeAfterGallery } from '../components/BeforeAfterGallery';
import { InteractiveMap } from '../components/InteractiveMap';
import { ReportDiscussionModal } from '../components/ReportDiscussionModal';

type FilterTab = 'active' | 'verified' | 'in_progress' | 'done';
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

  // Map State
  const [mapScope, setMapScope] = useState<MapScope>('assigned');
  const [mobilePane, setMobilePane] = useState<MobilePane>('tasks');
  const [sidebarOpen, setSidebarOpen] = useState(true);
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

  // TSP Route Optimizer State
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeResult, setRouteResult] = useState<any>(null);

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

  const handleOptimizeRoute = async () => {
    const validStops = activeTasks
      .filter((t) => Array.isArray(t.location?.coordinates) && t.location.coordinates.length >= 2)
      .map((t) => ({
        id: t.id,
        title: t.title,
        lat: Number(t.location!.coordinates[1]),
        lng: Number(t.location!.coordinates[0]),
        category: t.category_name || 'Umum',
      }))
      .filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng));

    if (validStops.length === 0) {
      showToast('Tidak ada tugas aktif dengan koordinat valid untuk dioptimasi rutenya.', 'info');
      return;
    }

    setRouteLoading(true);
    const runOptimization = async (startLat: number, startLng: number, startName: string) => {
      try {
        const res = await api.post('/analytics/ai/optimize-route', {
          start_location: { lat: startLat, lng: startLng, name: startName },
          stops: validStops,
        });
        if (res.data.success) {
          setRouteResult(res.data.data);
          showToast(
            `Rute optimal siap! Total jarak ${res.data.data.total_distance_km} km (${res.data.data.total_stops} titik).`,
            'success'
          );
        }
      } catch (err: any) {
        showToast(err.response?.data?.error || 'Gagal menghitung rute optimal', 'error');
      } finally {
        setRouteLoading(false);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => runOptimization(pos.coords.latitude, pos.coords.longitude, 'Lokasi GPS Anda'),
        () => runOptimization(-6.2088, 106.8456, 'Posko Pusat Jakarta'),
        { timeout: 4000 }
      );
    } else {
      runOptimization(-6.2088, 106.8456, 'Posko Pusat Jakarta');
    }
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
          <MapIcon size={14} /> Peta Lapangan
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-row overflow-hidden">
        {/* ─── LEFT PANEL: Compact Collapsible Sidebar (Matched to CitizenView) ─ */}
        <section
          className={`${
            mobilePane === 'tasks' ? 'flex' : 'hidden'
          } lg:flex flex-col bg-slate-950/90 backdrop-blur-xl border-r border-slate-800/90 z-10 shadow-2xl text-white transition-all duration-300 ease-in-out overflow-hidden flex-shrink-0 ${
            isDesktop ? (sidebarOpen ? 'w-80 xl:w-96' : 'w-0 border-r-0') : 'w-full'
          }`}
        >
          <div className={`${isDesktop ? 'w-80 xl:w-96' : 'w-full'} flex flex-col h-full`}>
            {/* Compact Header + Search + Tabs */}
            <div className="p-4 border-b border-slate-800/80 space-y-3 flex-shrink-0 bg-slate-950/40">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
                  <HardHat size={15} className="text-cyan-400" /> Tugas Lapangan
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleOptimizeRoute}
                    disabled={routeLoading || activeTasks.length === 0}
                    className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40 transition"
                    title="Hitung urutan rute terdekat antar tugas aktif (TSP AI)"
                  >
                    {routeLoading ? <Loader2 size={11} className="animate-spin" /> : <RouteIcon size={11} />}
                    <span>Rute AI</span>
                  </button>
                  <span className="text-[11px] font-bold px-2 py-0.5 bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 rounded-full">
                    {displayedTasks.length}
                  </span>
                </div>
              </div>

              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari tugas atau lokasi..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60 transition"
                />
              </div>

              <div className="flex bg-slate-900/90 p-1 rounded-xl text-[11px] font-bold border border-slate-800 gap-1">
                {[
                  { id: 'active' as FilterTab, label: 'Aktif', count: activeTasks.length },
                  { id: 'verified' as FilterTab, label: 'Siap', count: verifiedTasks.length },
                  { id: 'in_progress' as FilterTab, label: 'Proses', count: inProgressTasks.length },
                  { id: 'done' as FilterTab, label: 'Selesai', count: doneTasks.length },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setFilterTab(tab.id)}
                    className={`flex-1 py-1.5 px-1.5 rounded-lg flex items-center justify-center gap-1 transition cursor-pointer whitespace-nowrap ${
                      filterTab === tab.id
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shadow-xs'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="text-[10px] opacity-80 font-mono">{tab.count}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Task Cards List */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {/* Optimized Route Itinerary Drawer */}
            {routeResult && (
              <div className="p-3.5 rounded-2xl bg-cyan-950/35 border border-cyan-500/35 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                    <RouteIcon size={14} /> Rute Optimal Lapangan (AI)
                  </div>
                  <button
                    type="button"
                    onClick={() => setRouteResult(null)}
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                    title="Tutup Rute"
                  >
                    <X size={13} />
                  </button>
                </div>

                <div className="flex items-center gap-3 text-[10px] font-mono text-slate-300 bg-slate-950/70 px-2.5 py-1.5 rounded-xl border border-slate-800">
                  <span>Jarak: <strong className="text-cyan-300">{routeResult.total_distance_km} km</strong></span>
                  <span>Estimasi: <strong className="text-emerald-300">{routeResult.total_estimated_duration_minutes} mnt</strong></span>
                </div>

                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {routeResult.ordered_itinerary?.map((step: any) => (
                    <button
                      key={`${step.step}-${step.id}`}
                      type="button"
                      onClick={() => {
                        if (step.location?.lat && step.location?.lng) {
                          setTargetLocation({ lat: step.location.lat, lng: step.location.lng, zoom: 17 });
                          setMobilePane('map');
                        }
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 flex items-center justify-between gap-2 text-[11px] cursor-pointer transition"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono font-bold text-[10px] flex items-center justify-center flex-shrink-0">
                          {step.step}
                        </span>
                        <span className="text-slate-200 font-semibold truncate">{step.title}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 flex-shrink-0">
                        {step.step === 1 ? 'Start' : `+${step.leg_distance_km} km`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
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
          </div>
        </section>

        {/* ─── RIGHT PANEL: Dedicated Map Header + Interactive GIS Map ────── */}
        <section
          className={`${
            mobilePane === 'map' ? 'flex' : 'hidden'
          } lg:flex flex-1 min-w-0 flex-col overflow-hidden bg-slate-950 relative`}
        >
          {/* Dedicated Non-Overlapping Map Control Bar (Foto 3 - Preserved) */}
          <div className="px-4 py-2.5 bg-slate-950/90 border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
              <MapIcon size={15} className="text-cyan-400" />
              <span>Peta Operasi Lapangan</span>
              <span className="hidden sm:inline text-[10px] font-mono text-slate-500">
                · Gunakan kontrol kanan peta untuk mode Satelit / Hotspot
              </span>
            </div>

            {/* Scope Filter: Assigned vs All City Reports */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
              <button
                type="button"
                onClick={() => setMapScope('assigned')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  mapScope === 'assigned'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                <HardHat size={12} /> Tugas Saya ({assignedReports.length})
              </button>
              <button
                type="button"
                onClick={() => setMapScope('all')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  mapScope === 'all'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                <Layers size={12} /> Semua Kota ({reports.length})
              </button>
            </div>
          </div>

          {/* Map Canvas with Sidebar Toggle */}
          <div className="flex-1 w-full min-h-[320px] relative">
            {/* Desktop Collapsible Sidebar Toggle (Matched to CitizenView) */}
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="hidden lg:flex absolute left-2 top-1/2 -translate-y-1/2 z-[450] w-7 h-14 bg-slate-900/90 border border-slate-700/80 text-slate-300 hover:text-white rounded-r-xl shadow-xl items-center justify-center cursor-pointer hover:bg-slate-800 transition backdrop-blur-md"
              title={sidebarOpen ? 'Sembunyikan sidebar' : 'Tampilkan sidebar'}
            >
              {sidebarOpen ? (
                <ChevronLeft size={14} className="text-slate-300" />
              ) : (
                <ChevronRight size={14} className="text-slate-300" />
              )}
            </button>

            <div className="absolute inset-0 z-10">
              {(isDesktop || mobilePane === 'map') && (
                <InteractiveMap
                  reports={mapReports}
                  targetLocation={targetLocation}
                  routePath={routeResult?.ordered_itinerary?.map((s: any) => s.location).filter(Boolean)}
                  onSelectReport={(rep) => setFocusedTaskId(rep.id)}
                  onRefreshReports={() => {
                    fetchAssigned();
                    onRefresh();
                  }}
                  onOpenDiscussion={(rep) => setDiscussionReport(rep)}
                />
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
