import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { TrendingUp, PieChart as PieIcon, Clock, Activity, CheckCircle2, AlertCircle, Wrench, Flame, Sparkles, ShieldAlert, Cpu, Loader2, MapPin } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const STATUS_COLORS: Record<string, string> = {
  pending: '#f43f5e',
  under_review: '#f59e0b',
  verified: '#38bdf8',
  in_progress: '#a855f7',
  resolved: '#10b981',
  rejected: '#64748b',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  under_review: 'Dalam Tinjauan',
  verified: 'Terverifikasi',
  in_progress: 'Dikerjakan',
  resolved: 'Selesai',
  rejected: 'Ditolak',
};

const PIE_COLORS = ['#38bdf8', '#10b981', '#f59e0b', '#a855f7', '#f43f5e', '#06b6d4', '#fb923c', '#ec4899'];

export const AdminAnalytics: React.FC = () => {
  const { showToast } = useToast();
  const [summary, setSummary] = useState<any>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // AI Spatial & Hotspot Engine State
  const [aiStatus, setAiStatus] = useState<string>('checking');
  const [epsKm, setEpsKm] = useState<number>(1.0);
  const [minSamples, setMinSamples] = useState<number>(5);
  const [groupBy, setGroupBy] = useState<'spatial' | 'region'>('spatial');
  const [clusteringLoading, setClusteringLoading] = useState(false);
  const [hotspotResult, setHotspotResult] = useState<any>(null);

  // Risk Predictor State
  const [riskLat, setRiskLat] = useState<string>('-6.2088');
  const [riskLng, setRiskLng] = useState<string>('106.8456');
  const [riskWeight, setRiskWeight] = useState<number>(4);
  const [riskLoading, setRiskLoading] = useState(false);
  const [riskResult, setRiskResult] = useState<any>(null);

  const loadHotspots = async () => {
    try {
      const res = await api.get('/analytics/hotspots');
      if (res.data.success && res.data.data?.length > 0) {
        setHotspotResult({
          ...res.data.data[0].value_json,
          computed_at: res.data.data[0].computed_at,
        });
      }
    } catch {
      // Ignore if empty
    }
  };

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [summaryRes, trendsRes, regionsRes, healthRes] = await Promise.all([
          api.get('/analytics/summary'),
          api.get('/analytics/trends'),
          api.get('/analytics/regions'),
          api.get('/analytics/ai/health').catch(() => ({ data: { success: false, data: { status: 'fallback_only' } } })),
        ]);
        if (summaryRes.data.success) setSummary(summaryRes.data.data);
        if (trendsRes.data.success) setTrends(trendsRes.data.data);
        if (regionsRes.data.success) setRegions(regionsRes.data.data);
        setAiStatus(healthRes.data?.data?.status === 'online' ? 'online' : 'fallback_only');
        await loadHotspots();
      } catch (err) {
        console.error('Failed to load analytics', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const handleRunClustering = async () => {
    setClusteringLoading(true);
    try {
      const res = await api.post('/analytics/ai/cluster', {
        eps_km: epsKm,
        min_samples: minSamples,
        group_by: groupBy,
        save_to_db: true,
      });
      if (res.data.success) {
        setHotspotResult({ ...res.data.data, computed_at: new Date().toISOString() });
        const count = res.data.data?.total_clusters ?? res.data.data?.hotspots?.length ?? 0;
        showToast(
          count > 0
            ? `Berhasil! ${count} Zona Hotspot DBSCAN terbentuk dan tersimpan ke database.`
            : 'Analisis selesai, belum ada klaster hotspot terbentuk dengan parameter ini.',
          count > 0 ? 'success' : 'info'
        );
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal menjalankan clustering hotspot', 'error');
    } finally {
      setClusteringLoading(false);
    }
  };

  const handlePredictRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    const latNum = Number(riskLat);
    const lngNum = Number(riskLng);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      showToast('Masukkan koordinat latitude dan longitude yang valid.', 'warning');
      return;
    }
    setRiskLoading(true);
    try {
      const res = await api.post('/analytics/ai/predict-risk', {
        latitude: latNum,
        longitude: lngNum,
        category_weight: riskWeight,
      });
      if (res.data.success) {
        setRiskResult(res.data.data);
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal memprediksi risiko spasial', 'error');
    } finally {
      setRiskLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-72 gap-3 text-slate-400">
        <Activity size={32} className="animate-spin text-amber-400" />
        <span className="text-xs font-mono text-slate-400">Memuat analitik spasial & tren kota...</span>
      </div>
    );
  }

  const statusData: any[] = summary?.by_status || [];
  const categoryData: any[] = summary?.by_category || [];
  const totalStatusCount = statusData.reduce((acc: number, s: any) => acc + s.count, 0);

  const formattedTrends = trends.map((t: any) => ({
    ...t,
    label: t.month ? t.month.replace('-', '/') : t.month,
  }));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Laporan */}
        <div className="bg-slate-900/60 border border-slate-800/80 hover:border-slate-700/80 rounded-2xl p-5 shadow-lg backdrop-blur-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono font-bold uppercase text-slate-400 tracking-wider">Total Laporan</span>
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-400">
              <Activity size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-white tracking-tight">{summary?.total_reports ?? 0}</div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
            <span className="text-sky-400 font-semibold">Semua Waktu</span> · Database PostGIS
          </div>
        </div>

        {/* Selesai Bulan Ini */}
        <div className="bg-slate-900/60 border border-emerald-500/30 hover:border-emerald-500/50 rounded-2xl p-5 shadow-lg backdrop-blur-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono font-bold uppercase text-emerald-400 tracking-wider">Selesai Bulan Ini</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-400 tracking-tight">{summary?.resolved_this_month ?? 0}</div>
          <div className="text-[11px] text-emerald-400/80 mt-1 font-mono">100% tervalidasi foto after</div>
        </div>

        {/* Antrian Review */}
        <div className="bg-slate-900/60 border border-amber-500/30 hover:border-amber-500/50 rounded-2xl p-5 shadow-lg backdrop-blur-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono font-bold uppercase text-amber-400 tracking-wider">Antrian Review</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.2)]">
              <AlertCircle size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-400 tracking-tight">
            {statusData.find((s: any) => s.status === 'under_review')?.count ?? 0}
          </div>
          <div className="text-[11px] text-amber-400/80 mt-1 font-mono">Menunggu keputusan admin</div>
        </div>

        {/* Sedang Dikerjakan */}
        <div className="bg-slate-900/60 border border-purple-500/30 hover:border-purple-500/50 rounded-2xl p-5 shadow-lg backdrop-blur-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono font-bold uppercase text-purple-400 tracking-wider">Di Lapangan</span>
            <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.2)]">
              <Wrench size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-purple-400 tracking-tight">
            {statusData.find((s: any) => s.status === 'in_progress')?.count ?? 0}
          </div>
          <div className="text-[11px] text-purple-400/80 mt-1 font-mono">Dinas sedang bekerja</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Trend Bar Chart */}
        <div className="lg:col-span-3 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
                <TrendingUp size={16} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Tren Laporan Bulanan</h4>
                <p className="text-[11px] text-slate-400">12 bulan terakhir pemantauan kota</p>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              HISTORICAL DATA
            </span>
          </div>

          {formattedTrends.length === 0 ? (
            <div className="flex items-center justify-center h-56 text-slate-500 text-xs flex-col gap-2 font-mono">
              <TrendingUp size={28} className="opacity-40" />
              <span>Belum ada data tren yang terekam</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={formattedTrends} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} stroke="#334155" />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} stroke="#334155" allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    color: '#f8fafc',
                    fontSize: 11,
                    borderRadius: 12,
                    boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
                  }}
                  itemStyle={{ color: '#38bdf8' }}
                  labelStyle={{ fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}
                />
                <Bar dataKey="count" name="Laporan" fill="#38bdf8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Category Pie Chart */}
        <div className="lg:col-span-2 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <PieIcon size={16} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Distribusi Kategori</h4>
                <p className="text-[11px] text-slate-400">Berdasarkan jenis fasilitas publik</p>
              </div>
            </div>
          </div>

          {categoryData.length === 0 ? (
            <div className="flex items-center justify-center h-56 text-slate-500 text-xs flex-col gap-2 font-mono">
              <PieIcon size={28} className="opacity-40" />
              <span>Belum ada data kategori</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="count"
                  nameKey="category_name"
                  cx="50%"
                  cy="45%"
                  outerRadius={78}
                  innerRadius={44}
                  paddingAngle={3}
                >
                  {categoryData.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} stroke="#0f172a" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    color: '#f8fafc',
                    fontSize: 11,
                    borderRadius: 12,
                    boxShadow: '0 10px 30px rgba(0,0,0,0.6)',
                  }}
                  formatter={(value: any, name: any) => [`${value} Laporan`, name]}
                />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Status Distribution Breakdown */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-bold text-white">Distribusi Status Siklus Hidup Aduan</h4>
            <span className="text-[10px] font-mono text-slate-400">{totalStatusCount} Tiket</span>
          </div>

          {statusData.length === 0 ? (
            <p className="text-slate-500 text-xs text-center py-6 font-mono">Belum ada riwayat status</p>
          ) : (
            <div className="space-y-3.5">
              {statusData.map((s: any) => {
                const pct = totalStatusCount > 0 ? Math.round((s.count / totalStatusCount) * 100) : 0;
                const color = STATUS_COLORS[s.status] || '#64748b';
                return (
                  <div key={s.status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                        <span className="text-slate-300 font-medium">{STATUS_LABELS[s.status] || s.status}</span>
                      </div>
                      <span className="font-mono text-slate-400">
                        <strong className="text-white">{s.count}</strong> ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden border border-slate-800/60">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Response Time by Category */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Clock size={16} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Kecepatan Respons per Kategori</h4>
              <p className="text-[11px] text-slate-400">Rata-rata waktu penyelesaian oleh dinas teknis</p>
            </div>
          </div>

          {regions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-44 text-slate-500 text-xs gap-2 font-mono">
              <Clock size={28} className="opacity-40" />
              <span>Belum ada laporan diselesaikan</span>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {regions.map((r: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 transition text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-200">{r.dominant_category}</span>
                    <div className="text-[10px] text-slate-400 mt-0.5">{r.total_reports} laporan tercatat</div>
                  </div>
                  <span className="font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2.5 py-1 rounded-lg">
                    {r.avg_hours_resolved != null ? `${r.avg_hours_resolved} jam` : '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── AI Spatial Engine: DBSCAN Hotspot Generator & Risk Predictor ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. DBSCAN Hotspot Clustering Generator */}
        <div className="bg-slate-900/60 border border-rose-500/25 rounded-2xl p-5 shadow-xl backdrop-blur-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                <Flame size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Generator Zona Hotspot (DBSCAN)</h4>
                <p className="text-[11px] text-slate-400">Hitung klaster rawan masalah kota &amp; simpan ke peta publik</p>
              </div>
            </div>
            <span
              className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border flex items-center gap-1.5 ${
                aiStatus === 'online'
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
              }`}
            >
              <Cpu size={11} />
              {aiStatus === 'online' ? 'Python AI: ONLINE' : 'Local PostGIS Engine'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-end">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Pengelompokan</label>
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value as 'spatial' | 'region')}
                className="w-full text-xs px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-rose-400"
              >
                <option value="spatial">Radius (1 km)</option>
                <option value="region">Kelurahan / Kec.</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Radius Maks.</label>
              <select
                value={epsKm}
                onChange={(e) => setEpsKm(Number(e.target.value))}
                disabled={groupBy === 'region'}
                className="w-full text-xs px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-rose-400 disabled:opacity-50"
              >
                <option value={0.5}>0.5 km (Ketat)</option>
                <option value={1.0}>1.0 km (Maks)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Min. Laporan</label>
              <select
                value={minSamples}
                onChange={(e) => setMinSamples(Number(e.target.value))}
                className="w-full text-xs px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-rose-400"
              >
                <option value={5}>5 Laporan</option>
                <option value={7}>7 Laporan</option>
                <option value={10}>10 Laporan</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleRunClustering}
              disabled={clusteringLoading}
              className="py-2 px-3 bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-lg shadow-rose-500/20 flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              {clusteringLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              <span>{clusteringLoading ? 'Menghitung...' : 'Hitung Hotspot'}</span>
            </button>
          </div>

          {/* Hotspot Results List */}
          {hotspotResult?.hotspots?.length > 0 ? (
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1 pt-1">
              {hotspotResult.hotspots.map((hs: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-rose-400">Hotspot #{(hs.cluster_id ?? idx) + 1}</span>
                      {hs.area_name && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 font-semibold">
                          {hs.area_name}
                        </span>
                      )}
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 font-bold">
                        {hs.urgency_level}
                      </span>
                    </div>
                    <div className="text-slate-200 font-semibold truncate mt-0.5">{hs.dominant_category}</div>
                    {hs.category_distribution && Object.keys(hs.category_distribution).length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {Object.entries(hs.category_distribution)
                          .sort((a: any, b: any) => Number(b[1]) - Number(a[1]))
                          .map(([cat, count]: any) => (
                            <span
                              key={cat}
                              className="text-[10px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-slate-300"
                            >
                              {cat}: <strong className="text-white">{count}</strong>
                            </span>
                          ))}
                      </div>
                    )}
                    <div className="text-[10px] font-mono text-slate-500 flex items-center gap-1 mt-1">
                      <MapPin size={10} /> {hs.center?.lat}, {hs.center?.lng}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-black text-white text-sm">{hs.report_count} <span className="text-[10px] font-normal text-slate-400">lpr</span></div>
                    <div className="text-[10px] text-amber-400 font-mono">👍 {hs.total_confirmations}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-center text-xs text-slate-400">
              Belum ada data klaster hotspot tersimpan. Klik <strong className="text-rose-400">Hitung Hotspot</strong> untuk membentuk zona rawan pada peta.
            </div>
          )}
        </div>

        {/* 2. Spatial Risk Predictor (Random Forest) */}
        <div className="bg-slate-900/60 border border-cyan-500/25 rounded-2xl p-5 shadow-xl backdrop-blur-md space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <ShieldAlert size={18} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Prediksi Risiko Wilayah (AI)</h4>
              <p className="text-[11px] text-slate-400">Evaluasi tingkat kerawanan koordinat berdasarkan kepadatan laporan</p>
            </div>
          </div>

          <form onSubmit={handlePredictRisk} className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-end">
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Latitude</label>
              <input
                type="text"
                value={riskLat}
                onChange={(e) => setRiskLat(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Longitude</label>
              <input
                type="text"
                value={riskLng}
                onChange={(e) => setRiskLng(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">Bobot (1-5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={riskWeight}
                onChange={(e) => setRiskWeight(Number(e.target.value))}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-cyan-400"
              />
            </div>
            <button
              type="submit"
              disabled={riskLoading}
              className="py-2 px-3 bg-gradient-to-r from-cyan-500 to-sky-600 hover:from-cyan-400 hover:to-sky-500 disabled:opacity-50 text-slate-950 text-xs font-black rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              {riskLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              <span>Analisis</span>
            </button>
          </form>

          {riskResult ? (
            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase text-slate-400">Skor Risiko Spasial</span>
                  <div className="text-2xl font-black text-white flex items-center gap-2">
                    {riskResult.risk_percentage}%
                    <span
                      className="text-xs px-2.5 py-0.5 rounded-full font-bold"
                      style={{
                        backgroundColor: `${riskResult.color}22`,
                        color: riskResult.color,
                        border: `1px solid ${riskResult.color}55`,
                      }}
                    >
                      {riskResult.risk_level}
                    </span>
                  </div>
                </div>
                <div className="text-right font-mono text-[10px] text-slate-400">
                  <div>Radius 500m: <strong className="text-white">{riskResult.metrics?.density_radius_500m ?? 0}</strong> laporan</div>
                  <div>Radius 1km: <strong className="text-white">{riskResult.metrics?.density_radius_1km ?? 0}</strong> laporan</div>
                </div>
              </div>
              <p className="text-[11px] text-slate-300 bg-slate-900/90 p-2.5 rounded-lg border border-slate-800">
                {riskResult.recommendation}
              </p>
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-center text-xs text-slate-400">
              Masukkan koordinat lalu klik <strong className="text-cyan-400">Analisis</strong> untuk memprediksi risiko kegagalan infrastruktur di titik tersebut.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
