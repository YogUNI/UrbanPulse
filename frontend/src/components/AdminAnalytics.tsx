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
import { TrendingUp, PieChart as PieIcon, Clock, Activity } from 'lucide-react';
import api from '../services/api';

const STATUS_COLORS: Record<string, string> = {
  pending: '#ef4444',
  under_review: '#f59e0b',
  verified: '#3b82f6',
  in_progress: '#8b5cf6',
  resolved: '#10b981',
  rejected: '#6b7280',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  under_review: 'Dalam Tinjauan',
  verified: 'Terverifikasi',
  in_progress: 'Dikerjakan',
  resolved: 'Selesai',
  rejected: 'Ditolak',
};

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#f97316', '#ec4899'];

export const AdminAnalytics: React.FC = () => {
  const [summary, setSummary] = useState<any>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [summaryRes, trendsRes, regionsRes] = await Promise.all([
          api.get('/analytics/summary'),
          api.get('/analytics/trends'),
          api.get('/analytics/regions'),
        ]);
        if (summaryRes.data.success) setSummary(summaryRes.data.data);
        if (trendsRes.data.success) setTrends(trendsRes.data.data);
        if (regionsRes.data.success) setRegions(regionsRes.data.data);
      } catch (err) {
        console.error('Failed to load analytics', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3 text-slate-400">
        <Activity size={32} className="animate-pulse text-slate-300" />
        <span className="text-sm">Memuat data analitik...</span>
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold uppercase text-slate-400 tracking-wider">Total Laporan</div>
          <div className="text-3xl font-black text-slate-800 mt-2">{summary?.total_reports ?? 0}</div>
          <div className="text-[11px] text-slate-400 mt-1">Seluruh waktu</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-emerald-200 shadow-xs bg-emerald-50/30">
          <div className="text-xs font-bold uppercase text-emerald-600 tracking-wider">Selesai Bulan Ini</div>
          <div className="text-3xl font-black text-emerald-600 mt-2">{summary?.resolved_this_month ?? 0}</div>
          <div className="text-[11px] text-emerald-400 mt-1">Laporan terselesaikan</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-amber-200 shadow-xs bg-amber-50/30">
          <div className="text-xs font-bold uppercase text-amber-600 tracking-wider">Antrian Review</div>
          <div className="text-3xl font-black text-amber-600 mt-2">
            {statusData.find((s: any) => s.status === 'under_review')?.count ?? 0}
          </div>
          <div className="text-[11px] text-amber-400 mt-1">Menunggu keputusan</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-purple-200 shadow-xs bg-purple-50/30">
          <div className="text-xs font-bold uppercase text-purple-600 tracking-wider">Sedang Dikerjakan</div>
          <div className="text-3xl font-black text-purple-600 mt-2">
            {statusData.find((s: any) => s.status === 'in_progress')?.count ?? 0}
          </div>
          <div className="text-[11px] text-purple-400 mt-1">Di lapangan</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Trend Bar Chart */}
        <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 mb-5">
            <TrendingUp size={18} className="text-blue-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-800">Tren Laporan Bulanan</h4>
              <p className="text-[11px] text-slate-400">12 bulan terakhir</p>
            </div>
          </div>
          {formattedTrends.length === 0 ? (
            <div className="flex items-center justify-center h-52 text-slate-300 text-sm flex-col gap-2">
              <TrendingUp size={32} />
              <span>Belum ada data tren</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={formattedTrends} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
                  labelStyle={{ fontWeight: 700, color: '#1e293b' }}
                />
                <Bar dataKey="count" name="Laporan" fill="#3b82f6" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Category Donut Chart */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 mb-5">
            <PieIcon size={18} className="text-purple-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-800">Distribusi Kategori</h4>
              <p className="text-[11px] text-slate-400">Per jenis masalah</p>
            </div>
          </div>
          {categoryData.length === 0 ? (
            <div className="flex items-center justify-center h-52 text-slate-300 text-sm flex-col gap-2">
              <PieIcon size={32} />
              <span>Belum ada data</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="count"
                  nameKey="category_name"
                  cx="50%"
                  cy="45%"
                  outerRadius={78}
                  innerRadius={42}
                  paddingAngle={3}
                >
                  {categoryData.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ fontSize: 11, borderRadius: 8 }}
                  formatter={(value: any, name: any) => [value + ' laporan', name]}
                />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Status Distribution */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <h4 className="text-sm font-bold text-slate-800 mb-4">Distribusi Status Laporan</h4>
          {statusData.length === 0 ? (
            <p className="text-slate-400 text-xs text-center py-6">Belum ada data</p>
          ) : (
            <div className="space-y-3">
              {statusData.map((s: any) => {
                const pct = totalStatusCount > 0 ? Math.round((s.count / totalStatusCount) * 100) : 0;
                const color = STATUS_COLORS[s.status] || '#9ca3af';
                return (
                  <div key={s.status} className="flex items-center gap-3">
                    <div
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-xs font-semibold text-slate-600 w-32 flex-shrink-0">
                      {STATUS_LABELS[s.status] || s.status}
                    </span>
                    <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-2 rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                    <span className="text-xs font-bold text-slate-700 w-16 text-right flex-shrink-0">
                      {s.count}{' '}
                      <span className="font-normal text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Response Time by Category */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={18} className="text-amber-600" />
            <div>
              <h4 className="text-sm font-bold text-slate-800">Waktu Penanganan per Kategori</h4>
              <p className="text-[11px] text-slate-400">Rata-rata jam penyelesaian</p>
            </div>
          </div>
          {regions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-slate-300 text-sm gap-2">
              <Clock size={28} />
              <span>Belum ada laporan diselesaikan</span>
            </div>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {regions.map((r: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <div>
                    <span className="font-bold text-slate-700">{r.dominant_category}</span>
                    <div className="text-[10px] text-slate-400 mt-0.5">{r.total_reports} laporan</div>
                  </div>
                  <span className="font-black text-amber-600 text-sm">
                    {r.avg_hours_resolved != null ? `${r.avg_hours_resolved}j` : '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
