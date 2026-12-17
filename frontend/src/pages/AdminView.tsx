import React, { useState, useEffect } from 'react';
import { Report, Category, Testimonial } from '../types';
import {
  Shield, BarChart3, Users, Tag, CheckCircle, Zap, XCircle,
  Plus, Pencil, UserCog, Ban, UserCheck, User, Lock, Save,
  Clock, Activity, CheckCircle2, AlertCircle, Wrench, ExternalLink,
  ChevronRight, Camera, Sparkles, MessageSquareQuote, Star, Trash2,
  Eye, EyeOff, MapPin
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { ConfirmModal } from '../components/ConfirmModal';
import { RejectModal } from '../components/RejectModal';
import { AdminAnalytics } from '../components/AdminAnalytics';

type AdminTab = 'verify' | 'analytics' | 'users' | 'categories' | 'testimonials' | 'profile';

interface AdminViewProps {
  reports: Report[];
  categories: Category[];
  onRefresh: () => void;
}

export const AdminView: React.FC<AdminViewProps> = ({ reports, categories, onRefresh }) => {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('verify');
  const [monitoringFilter, setMonitoringFilter] = useState<'all' | 'in_progress' | 'resolved' | 'rejected'>('all');
  const [officers, setOfficers] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [selectedOfficer, setSelectedOfficer] = useState<Record<string, string>>({});

  // Modal states
  const [rejectModal, setRejectModal] = useState<{ open: boolean; reportId: string; title: string }>({
    open: false, reportId: '', title: '',
  });
  const [overrideModal, setOverrideModal] = useState<{ open: boolean; reportId: string; title: string }>({
    open: false, reportId: '', title: '',
  });
  const [banModal, setBanModal] = useState<{ open: boolean; user: any | null }>({
    open: false, user: null,
  });
  const [photoModal, setPhotoModal] = useState<{ url: string; title: string } | null>(null);
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [aiReportModal, setAiReportModal] = useState<{ report: Report; analysis: any } | null>(null);

  const handleAnalyzeReport = async (report: Report) => {
    setAiLoadingId(report.id);
    try {
      const res = await api.post('/analytics/ai/classify-report', {
        title: report.title,
        description: report.description,
        confirmation_count: report.confirmation_count,
        category_name: report.category_name,
      });
      if (res.data.success) {
        setAiReportModal({ report, analysis: res.data.data });
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal menjalankan analisis AI laporan', 'error');
    } finally {
      setAiLoadingId(null);
    }
  };

  // Admin Profile form state
  const { user: currentUser, updateUser } = useAuth();
  const [profileName, setProfileName] = useState(currentUser?.name || '');
  const [profileEmail, setProfileEmail] = useState(currentUser?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  // Sync profile form when user changes
  useEffect(() => {
    if (currentUser) {
      setProfileName(currentUser.name || '');
      setProfileEmail(currentUser.email || '');
    }
  }, [currentUser]);

  // Category management
  const [catName, setCatName] = useState('');
  const [catWeight, setCatWeight] = useState<number>(5);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catLoading, setCatLoading] = useState(false);

  // Testimonials (Suara Warga) management
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [testimonialsLoading, setTestimonialsLoading] = useState(false);
  const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null);
  const [testiName, setTestiName] = useState('');
  const [testiCity, setTestiCity] = useState('');
  const [testiRole, setTestiRole] = useState('');
  const [testiReportType, setTestiReportType] = useState('');
  const [testiComment, setTestiComment] = useState('');
  const [testiRating, setTestiRating] = useState<number>(5);
  const [testiResolvedTime, setTestiResolvedTime] = useState('');
  const [testiActive, setTestiActive] = useState<boolean>(true);
  const [testiSaving, setTestiSaving] = useState(false);
  const [deleteTestiModal, setDeleteTestiModal] = useState<{ open: boolean; item: Testimonial | null }>({
    open: false,
    item: null,
  });

  // ── Fetch admin data ──────────────────────────────────────────────────────
  const fetchTestimonials = async () => {
    setTestimonialsLoading(true);
    try {
      const res = await api.get('/testimonials/all');
      if (res.data.success) setTestimonials(res.data.data);
    } catch (err: any) {
      // Fallback ke endpoint publik jika sesi admin kedaluwarsa / endpoint /all belum aktif
      try {
        const pubRes = await api.get('/testimonials');
        if (pubRes.data.success) {
          setTestimonials(pubRes.data.data);
          if (err?.response?.status === 401) {
            showToast('Sesi admin kedaluwarsa. Menampilkan data publik — silakan login ulang untuk mengedit.', 'warning');
          }
          return;
        }
      } catch {
        // abaikan jika fallback juga gagal
      }
      const msg = err?.response?.data?.error || err?.message || 'Gagal memuat daftar Suara Warga';
      showToast(msg, 'error');
    } finally {
      setTestimonialsLoading(false);
    }
  };

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const officersRes = await api.get('/users?role=officer');
        if (officersRes.data.success) setOfficers(officersRes.data.data);
      } catch {
        console.error('Failed to load officers');
      }
    };
    fetchAdminData();
    fetchTestimonials();
  }, []);

  const fetchAllUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await api.get('/users');
      if (res.data.success) setAllUsers(res.data.data);
    } catch {
      showToast('Gagal memuat daftar pengguna', 'error');
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'users') fetchAllUsers();
    if (activeTab === 'testimonials') fetchTestimonials();
  }, [activeTab]);

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleApprove = async (id: string) => {
    try {
      const res = await api.patch(`/reports/${id}/verify`, {
        priority_score: 5.0,
        assigned_officer_id: selectedOfficer[id] || null,
      });
      if (res.data.success) {
        showToast('Laporan berhasil diverifikasi dan ditugaskan!', 'success');
        onRefresh();
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal memverifikasi', 'error');
    }
  };

  const handleOverrideConfirm = async () => {
    try {
      const res = await api.patch(`/reports/${overrideModal.reportId}/override-verify`, {
        priority_score: 9.0,
        notes: 'Emergency Override oleh Admin',
      });
      if (res.data.success) {
        showToast('Emergency Override berhasil! Laporan langsung berprioritas tinggi.', 'warning');
        setOverrideModal({ open: false, reportId: '', title: '' });
        onRefresh();
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal override', 'error');
    }
  };

  const handleRejectConfirm = async (reason: string) => {
    try {
      const res = await api.patch(`/reports/${rejectModal.reportId}/reject`, { reason });
      if (res.data.success) {
        showToast('Laporan berhasil ditolak.', 'info');
        setRejectModal({ open: false, reportId: '', title: '' });
        onRefresh();
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal menolak laporan', 'error');
    }
  };

  const handleChangeRole = async (userId: string, newRole: string) => {
    try {
      await api.patch(`/users/${userId}/role`, { role: newRole });
      showToast(`Role pengguna berhasil diubah ke "${newRole}"`, 'success');
      fetchAllUsers();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal mengubah role', 'error');
    }
  };

  const handleToggleBanUser = async (userToBan: any) => {
    const nextStatus = !userToBan.is_banned;
    try {
      const res = await api.patch(`/users/${userToBan.id}/ban`, { is_banned: nextStatus });
      if (res.data.success) {
        showToast(
          nextStatus
            ? `Akun ${userToBan.name} berhasil dinonaktifkan (Banned).`
            : `Akun ${userToBan.name} berhasil diaktifkan kembali.`,
          nextStatus ? 'warning' : 'success'
        );
        setBanModal({ open: false, user: null });
        fetchAllUsers();
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal mengubah status ban pengguna', 'error');
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim() || !profileEmail.trim()) {
      showToast('Nama dan Email wajib diisi', 'error');
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      showToast('Konfirmasi password baru tidak cocok', 'error');
      return;
    }

    if (newPassword && !currentPassword) {
      showToast('Password saat ini wajib diisi untuk mengubah password', 'error');
      return;
    }

    setProfileLoading(true);
    try {
      const res = await api.patch('/users/profile/update', {
        name: profileName,
        email: profileEmail,
        current_password: currentPassword || undefined,
        new_password: newPassword || undefined,
      });

      if (res.data.success) {
        showToast('Profil Admin berhasil diperbarui!', 'success');
        updateUser({
          name: res.data.data.name,
          email: res.data.data.email,
        });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal memperbarui profil', 'error');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSaveCategory = async () => {
    if (!catName.trim()) return;
    setCatLoading(true);
    try {
      if (editingCat) {
        await api.patch(`/categories/${editingCat.id}`, {
          name: catName,
          priority_weight: catWeight,
        });
        showToast('Kategori berhasil diperbarui!', 'success');
      } else {
        await api.post('/categories', { name: catName, priority_weight: catWeight });
        showToast('Kategori baru berhasil ditambahkan!', 'success');
      }
      setCatName('');
      setCatWeight(5);
      setEditingCat(null);
      onRefresh();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal menyimpan kategori', 'error');
    } finally {
      setCatLoading(false);
    }
  };

  const resetTestimonialForm = () => {
    setEditingTestimonial(null);
    setTestiName('');
    setTestiCity('');
    setTestiRole('');
    setTestiReportType('');
    setTestiComment('');
    setTestiRating(5);
    setTestiResolvedTime('');
    setTestiActive(true);
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testiName.trim() || !testiCity.trim() || !testiRole.trim() || !testiReportType.trim() || !testiComment.trim() || !testiResolvedTime.trim()) {
      showToast('Semua kolom Suara Warga wajib diisi', 'error');
      return;
    }

    setTestiSaving(true);
    try {
      const payload = {
        name: testiName.trim(),
        city: testiCity.trim(),
        role: testiRole.trim(),
        report_type: testiReportType.trim(),
        comment: testiComment.trim(),
        rating: testiRating,
        resolved_time: testiResolvedTime.trim(),
        is_active: testiActive,
      };

      if (editingTestimonial) {
        await api.patch(`/testimonials/${editingTestimonial.id}`, payload);
        showToast('Suara Warga berhasil diperbarui & langsung tersinkron ke Landing Page!', 'success');
      } else {
        await api.post('/testimonials', payload);
        showToast('Suara Warga baru berhasil ditambahkan & tampil di Landing Page!', 'success');
      }
      resetTestimonialForm();
      await fetchTestimonials();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal menyimpan Suara Warga', 'error');
    } finally {
      setTestiSaving(false);
    }
  };

  const handleToggleTestimonial = async (item: Testimonial) => {
    try {
      await api.patch(`/testimonials/${item.id}`, { is_active: !item.is_active });
      showToast(
        !item.is_active ? 'Suara Warga ditampilkan di Landing Page.' : 'Suara Warga disembunyikan dari Landing Page.',
        'info'
      );
      await fetchTestimonials();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal mengubah status tampil', 'error');
    }
  };

  const handleDeleteTestimonial = async (item: Testimonial) => {
    try {
      await api.delete(`/testimonials/${item.id}`);
      showToast('Suara Warga berhasil dihapus.', 'info');
      setDeleteTestiModal({ open: false, item: null });
      if (editingTestimonial?.id === item.id) resetTestimonialForm();
      await fetchTestimonials();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal menghapus Suara Warga', 'error');
    }
  };

  // ── Computed ──────────────────────────────────────────────────────────────
  const pendingDecision = reports.filter(
    (r) => r.status === 'under_review' || r.status === 'pending'
  );

  const tabs: { id: AdminTab; label: string; Icon: React.ElementType; count?: number }[] = [
    { id: 'verify',       label: 'Monitoring & Verifikasi', Icon: Shield,             count: pendingDecision.length },
    { id: 'analytics',    label: 'Analitik Spasial',       Icon: BarChart3           },
    { id: 'users',        label: 'Kelola Pengguna',        Icon: Users,              count: allUsers.length || undefined },
    { id: 'categories',   label: 'Kategori Fasilitas',     Icon: Tag,                count: categories.length },
    { id: 'testimonials', label: 'Suara Warga',            Icon: MessageSquareQuote, count: testimonials.length || undefined },
    { id: 'profile',      label: 'Profil Admin',           Icon: User                },
  ];

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#020617] text-white">

      {/* ── Sleek Integrated Sub-Navigation Bar ── */}
      <div className="bg-slate-950/80 border-b border-slate-800/80 px-6 py-2.5 flex items-center justify-between gap-3 flex-shrink-0 backdrop-blur-xl z-10 shadow-lg shadow-black/40">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-1">
          {tabs.map(({ id, label, Icon, count }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.2)] scale-[1.02]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
                }`}
              >
                <Icon size={14} className={active ? 'text-amber-400' : 'text-slate-400'} />
                <span>{label}</span>
                {count !== undefined && (
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                    active
                      ? 'bg-amber-500/30 text-amber-200 border border-amber-400/30'
                      : 'bg-slate-800 text-slate-400 border border-slate-700/60'
                  }`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="hidden md:flex items-center gap-2 text-[11px] font-mono text-slate-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Sistem Verifikasi Multi-Role Aktif</span>
        </div>
      </div>

      {/* ── Tab Content Container ── */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* ════════ VERIFIKASI TAB ════════ */}
        {activeTab === 'verify' && (
          <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
            {/* Executive KPI Command Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: 'TOTAL LAPORAN',
                  value: reports.length,
                  desc: 'Seluruh riwayat kota',
                  color: 'text-sky-400',
                  border: 'border-sky-500/20 hover:border-sky-500/40',
                  bgIcon: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
                  Icon: Activity,
                },
                {
                  label: 'ANTRIAN VERIFIKASI',
                  value: pendingDecision.length,
                  desc: 'Menunggu keputusan admin',
                  color: 'text-amber-400',
                  border: 'border-amber-500/30 hover:border-amber-500/50',
                  bgIcon: 'bg-amber-500/15 text-amber-400 border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.25)]',
                  Icon: AlertCircle,
                },
                {
                  label: 'SEDANG DIKERJAKAN',
                  value: reports.filter((r) => r.status === 'in_progress').length,
                  desc: 'Tim dinas di lapangan',
                  color: 'text-purple-400',
                  border: 'border-purple-500/25 hover:border-purple-500/45',
                  bgIcon: 'bg-purple-500/15 text-purple-400 border-purple-500/30 shadow-[0_0_12px_rgba(168,85,247,0.25)]',
                  Icon: Wrench,
                },
                {
                  label: 'SELESAI DITANGANI',
                  value: reports.filter((r) => r.status === 'resolved').length,
                  desc: 'Tervalidasi foto perbaikan',
                  color: 'text-emerald-400',
                  border: 'border-emerald-500/25 hover:border-emerald-500/45',
                  bgIcon: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.25)]',
                  Icon: CheckCircle2,
                },
              ].map(({ label, value, desc, color, border, bgIcon, Icon }) => (
                <div
                  key={label}
                  className={`bg-slate-900/60 border ${border} rounded-2xl p-5 shadow-xl backdrop-blur-md transition-all group`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-mono font-bold uppercase text-slate-400 tracking-wider">
                      {label}
                    </span>
                    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${bgIcon}`}>
                      <Icon size={18} />
                    </div>
                  </div>
                  <div className={`text-3xl font-black tracking-tight ${color}`}>{value}</div>
                  <div className="text-[11px] text-slate-400 mt-1">{desc}</div>
                </div>
              ))}
            </div>

            {/* Verification & Assignment Table */}
            <div className="bg-slate-900/60 rounded-3xl border border-slate-800/80 shadow-2xl backdrop-blur-xl overflow-hidden">
              <div className="p-6 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-4 bg-slate-950/40">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                    <h3 className="text-base font-black text-white">Antrean Verifikasi &amp; Disposisi Laporan</h3>
                  </div>
                  <p className="text-xs text-slate-400">
                    Verifikasi bukti foto dari warga, tentukan prioritas, dan disposisikan langsung ke petugas dinas terkait.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 bg-amber-500/15 text-amber-300 text-xs font-mono font-bold rounded-full border border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]">
                    {pendingDecision.length} Menunggu Tindakan
                  </span>
                </div>
              </div>

              {pendingDecision.length === 0 ? (
                <div className="p-16 text-center space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-3xl bg-slate-800/40 border border-slate-700/60 flex items-center justify-center text-slate-500">
                    <Shield size={32} />
                  </div>
                  <h4 className="text-base font-bold text-white">Antrean Bersih &amp; Terkendali</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Seluruh aduan masyarakat telah diverifikasi dan didisposisikan kepada petugas lapangan.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/90 uppercase text-[10px] font-mono font-bold text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="p-4 pl-6">Status</th>
                        <th className="p-4">Kategori Masalah</th>
                        <th className="p-4">Detail Laporan &amp; Bukti</th>
                        <th className="p-4 text-left whitespace-nowrap">Konfirmasi Warga</th>
                        <th className="p-4 whitespace-nowrap">Disposisi Petugas Lapangan</th>
                        <th className="p-4 pr-6 text-left whitespace-nowrap">Keputusan Admin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {pendingDecision.map((report) => (
                        <tr key={report.id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="p-4 pl-6">
                            <span
                              className={`px-2.5 py-1 rounded-full font-mono font-bold uppercase text-[9px] inline-flex items-center gap-1.5 ${
                                report.status === 'under_review'
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-[0_0_8px_rgba(245,158,11,0.2)]'
                                  : 'bg-rose-500/15 text-rose-300 border border-rose-500/30 shadow-[0_0_8px_rgba(244,63,94,0.2)]'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  report.status === 'under_review' ? 'bg-amber-400' : 'bg-rose-400'
                                }`}
                              />
                              {report.status === 'under_review' ? 'Dalam Tinjauan' : 'Pending'}
                            </span>
                          </td>

                          <td className="p-4 font-semibold text-slate-200 whitespace-nowrap">
                            <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700/60 text-slate-200 text-xs">
                              {report.category_name}
                            </span>
                          </td>

                          <td className="p-4 max-w-sm">
                            <div className="font-bold text-white text-sm line-clamp-1">{report.title}</div>
                            <div className="text-slate-400 text-xs line-clamp-1 mt-0.5">{report.description}</div>
                            {report.location?.coordinates && (
                              <div className="text-[11px] font-mono text-slate-500 line-clamp-1 mt-0.5">
                                📍 {report.location.coordinates[1].toFixed(4)}, {report.location.coordinates[0].toFixed(4)}
                              </div>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              {report.photo_urls && report.photo_urls.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPhotoModal({
                                      url: report.photo_urls![0],
                                      title: `Foto Bukti — ${report.title}`,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/25 text-[11px] font-mono transition cursor-pointer"
                                >
                                  <Camera size={11} />
                                  <span>Lihat Foto Bukti</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleAnalyzeReport(report)}
                                disabled={aiLoadingId === report.id}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/25 text-[11px] font-mono transition cursor-pointer disabled:opacity-50"
                                title="Cek skor kredibilitas, deteksi spam & urgensi dengan AI"
                              >
                                <Sparkles size={11} />
                                <span>{aiLoadingId === report.id ? 'Menganalisis...' : 'Cek AI'}</span>
                              </button>
                            </div>
                          </td>

                          <td className="p-4 text-left whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-amber-300 font-mono font-bold text-xs">
                              👍 {report.confirmation_count}
                            </span>
                          </td>

                          <td className="p-4">
                            <select
                              value={selectedOfficer[report.id] || ''}
                              onChange={(e) =>
                                setSelectedOfficer({ ...selectedOfficer, [report.id]: e.target.value })
                              }
                              className="text-xs px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-slate-200 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 cursor-pointer w-full min-w-[170px]"
                            >
                              <option value="" className="text-slate-500">— Pilih Petugas Dinas —</option>
                              {officers.map((off) => (
                                <option key={off.id} value={off.id} className="text-white bg-slate-900">
                                  {off.name} (Officer)
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="p-4 pr-6 text-left">
                            <div className="flex items-center justify-start gap-1.5">
                              <button
                                onClick={() => handleApprove(report.id)}
                                className="px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 rounded-xl font-bold flex items-center gap-1.5 text-xs transition cursor-pointer shadow-sm hover:scale-[1.02]"
                                title="Verifikasi laporan dan teruskan ke petugas"
                              >
                                <CheckCircle size={13} className="text-emerald-400" />
                                <span>Setujui</span>
                              </button>

                              <button
                                onClick={() =>
                                  setOverrideModal({ open: true, reportId: report.id, title: report.title })
                                }
                                className="px-3 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 rounded-xl font-bold flex items-center gap-1.5 text-xs transition cursor-pointer shadow-sm hover:scale-[1.02]"
                                title="Emergency Override — bypass validasi komunitas untuk kasus darurat"
                              >
                                <Zap size={13} className="text-amber-400" />
                                <span>Override</span>
                              </button>

                              <button
                                onClick={() =>
                                  setRejectModal({ open: true, reportId: report.id, title: report.title })
                                }
                                className="px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 rounded-xl font-bold flex items-center gap-1.5 text-xs transition cursor-pointer shadow-sm hover:scale-[1.02]"
                                title="Tolak laporan fiktif atau di luar wewenang"
                              >
                                <XCircle size={13} className="text-rose-400" />
                                <span>Tolak</span>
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

            {/* Monitoring & Riwayat Penanganan Laporan (Semua, Dikerjakan, Selesai, Ditolak) */}
            {(() => {
              const inProgressList = reports.filter((r) => r.status === 'in_progress');
              const resolvedList = reports.filter((r) => r.status === 'resolved');
              const rejectedList = reports.filter((r) => r.status === 'rejected');
              const allHandled = reports.filter(
                (r) => r.status !== 'pending' && r.status !== 'under_review'
              );

              const monitoredList =
                monitoringFilter === 'in_progress'
                  ? inProgressList
                  : monitoringFilter === 'resolved'
                  ? resolvedList
                  : monitoringFilter === 'rejected'
                  ? rejectedList
                  : allHandled;

              const getOfficerName = (officerId?: string | null) => {
                if (!officerId) return 'Belum ditugaskan';
                const found = officers.find((o) => o.id === officerId);
                return found ? found.name : 'Petugas Dinas';
              };

              const STATUS_BADGE: Record<string, { cls: string; dot: string; label: string }> = {
                verified: {
                  cls: 'bg-sky-500/15 text-sky-300 border border-sky-500/30',
                  dot: 'bg-sky-400',
                  label: 'Terverifikasi (Siap)',
                },
                in_progress: {
                  cls: 'bg-purple-500/15 text-purple-300 border border-purple-500/30',
                  dot: 'bg-purple-400 animate-pulse',
                  label: 'Sedang Dikerjakan',
                },
                resolved: {
                  cls: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
                  dot: 'bg-emerald-400',
                  label: 'Selesai',
                },
                rejected: {
                  cls: 'bg-slate-700/40 text-slate-300 border border-slate-600/50',
                  dot: 'bg-slate-400',
                  label: 'Ditolak',
                },
              };

              return (
                <div className="bg-slate-900/60 rounded-3xl border border-slate-800/80 shadow-2xl backdrop-blur-xl overflow-hidden">
                  <div className="p-6 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-4 bg-slate-950/40">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                        <h3 className="text-base font-black text-white">
                          Monitoring Tugas &amp; Riwayat Penanganan
                        </h3>
                      </div>
                      <p className="text-xs text-slate-400">
                        Pantau laporan yang sudah diverifikasi, sedang dikerjakan petugas, hingga selesai dengan bukti foto.
                      </p>
                    </div>

                    <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/80 border border-slate-800 flex-wrap">
                      {[
                        { id: 'all' as const, label: 'Semua', count: allHandled.length },
                        { id: 'in_progress' as const, label: 'Dikerjakan', count: inProgressList.length },
                        { id: 'resolved' as const, label: 'Selesai', count: resolvedList.length },
                        { id: 'rejected' as const, label: 'Ditolak', count: rejectedList.length },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setMonitoringFilter(tab.id)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                            monitoringFilter === tab.id
                              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                              : 'text-slate-400 hover:text-white border border-transparent'
                          }`}
                        >
                          <span>{tab.label}</span>
                          <span className="text-[10px] font-mono opacity-80">{tab.count}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {monitoredList.length === 0 ? (
                    <div className="p-12 text-center text-xs text-slate-400">
                      Belum ada laporan pada kategori ini.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-950/90 uppercase text-[10px] font-mono font-bold text-slate-400 border-b border-slate-800">
                          <tr>
                            <th className="p-4 pl-6">Status</th>
                            <th className="p-4">Kategori</th>
                            <th className="p-4">Detail Laporan &amp; Bukti</th>
                            <th className="p-4">Petugas Ditugaskan</th>
                            <th className="p-4 pr-6 text-right">Waktu</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60">
                          {monitoredList.map((report) => {
                            const badge = STATUS_BADGE[report.status] || STATUS_BADGE.verified;
                            return (
                              <tr key={report.id} className="hover:bg-slate-800/40 transition-colors">
                                <td className="p-4 pl-6 whitespace-nowrap">
                                  <span
                                    className={`px-2.5 py-1 rounded-full font-mono font-bold uppercase text-[9px] inline-flex items-center gap-1.5 ${badge.cls}`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                                    {badge.label}
                                  </span>
                                </td>

                                <td className="p-4 whitespace-nowrap">
                                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700/60 text-slate-200 text-xs">
                                    {report.category_name}
                                  </span>
                                </td>

                                <td className="p-4 max-w-sm">
                                  <div className="font-bold text-white text-sm line-clamp-1">{report.title}</div>
                                  <div className="text-slate-400 text-xs line-clamp-1 mt-0.5">{report.description}</div>
                                  {report.photo_urls && report.photo_urls.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                                      {report.photo_urls.map((url, idx) => (
                                        <button
                                          key={idx}
                                          type="button"
                                          onClick={() =>
                                            setPhotoModal({
                                              url,
                                              title: `${idx === 0 ? 'Foto Awal' : `Foto Selesai #${idx}`} — ${report.title}`,
                                            })
                                          }
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/25 text-[11px] font-mono transition cursor-pointer"
                                        >
                                          <Camera size={11} />
                                          <span>{idx === 0 ? 'Foto Awal' : `Foto Selesai #${idx}`}</span>
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </td>

                                <td className="p-4 whitespace-nowrap">
                                  <span className="px-2.5 py-1 rounded-lg bg-slate-950/70 border border-slate-800 text-slate-200 text-xs font-semibold">
                                    {getOfficerName(report.assigned_officer_id)}
                                  </span>
                                </td>

                                <td className="p-4 pr-6 text-right whitespace-nowrap text-[11px] font-mono text-slate-400">
                                  {report.resolved_at
                                    ? `Selesai: ${new Date(report.resolved_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`
                                    : report.verified_at
                                    ? `Verif: ${new Date(report.verified_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`
                                    : new Date(report.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* ════════ ANALITIK TAB ════════ */}
        {activeTab === 'analytics' && (
          <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <BarChart3 size={20} className="text-sky-400" />
                  Dashboard Analitik Spasial Kota
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Visualisasi metrik GIS, sebaran DBSCAN, tren bulanan, dan evaluasi respons pengerjaan dinas.
                </p>
              </div>
            </div>
            <AdminAnalytics />
          </div>
        )}

        {/* ════════ PENGGUNA TAB ════════ */}
        {activeTab === 'users' && (
          <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <UserCog size={20} className="text-amber-400" />
                  Manajemen &amp; Moderasi Pengguna
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Atur hak akses peran (Citizen, Officer, Admin) dan terapkan sanksi pemblokiran jika terindikasi spam.
                </p>
              </div>
              <span className="px-3 py-1 bg-slate-900 border border-slate-700 text-slate-300 text-xs font-mono font-bold rounded-xl">
                Total: {allUsers.length} Akun Terdaftar
              </span>
            </div>

            <div className="bg-slate-900/60 rounded-3xl border border-slate-800/80 shadow-2xl backdrop-blur-xl overflow-hidden">
              {usersLoading ? (
                <div className="p-16 text-center text-slate-400 text-xs font-mono flex items-center justify-center gap-2">
                  <Activity size={18} className="animate-spin text-amber-400" />
                  <span>Memuat basis data pengguna...</span>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/90 uppercase text-[10px] font-mono font-bold text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="p-4 pl-6">Pengguna</th>
                        <th className="p-4">Email</th>
                        <th className="p-4">Peran (Role)</th>
                        <th className="p-4">Status Akun</th>
                        <th className="p-4">Ubah Hak Akses</th>
                        <th className="p-4 pr-6 text-center">Tindakan Moderasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {allUsers.map((u: any) => (
                        <tr
                          key={u.id}
                          className={`hover:bg-slate-800/40 transition-colors ${
                            u.is_banned ? 'bg-rose-950/20' : ''
                          }`}
                        >
                          <td className="p-4 pl-6">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-200">
                                {u.name?.charAt(0)?.toUpperCase() || 'U'}
                              </div>
                              <div>
                                <div className="font-semibold text-white">{u.name}</div>
                                {u.id === currentUser?.id && (
                                  <span className="text-[10px] font-mono text-amber-400 font-bold">
                                    ★ Akun Anda
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="p-4 font-mono text-slate-400 text-xs">{u.email}</td>

                          <td className="p-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-mono font-bold uppercase text-[9px] ${
                                u.role === 'admin'
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                  : u.role === 'officer'
                                  ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                                  : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>

                          <td className="p-4">
                            {u.is_banned ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono font-bold text-[10px] bg-rose-500/15 text-rose-300 border border-rose-500/30">
                                <Ban size={10} /> DIBANNED
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono font-bold text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                <CheckCircle size={10} /> AKTIF
                              </span>
                            )}
                          </td>

                          <td className="p-4">
                            <select
                              defaultValue={u.role}
                              disabled={u.id === currentUser?.id}
                              onChange={(e) => handleChangeRole(u.id, e.target.value)}
                              className="text-xs px-2.5 py-1.5 rounded-xl border border-slate-700 bg-slate-950 text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <option value="citizen">Citizen</option>
                              <option value="officer">Officer</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>

                          <td className="p-4 pr-6 text-center">
                            {u.id !== currentUser?.id ? (
                              <button
                                onClick={() => setBanModal({ open: true, user: u })}
                                className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                                  u.is_banned
                                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25'
                                    : 'bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25'
                                }`}
                                title={u.is_banned ? 'Pulihkan Akun User' : 'Ban Akun User'}
                              >
                                {u.is_banned ? (
                                  <>
                                    <UserCheck size={12} /> Pulihkan
                                  </>
                                ) : (
                                  <>
                                    <Ban size={12} /> Sanksi Ban
                                  </>
                                )}
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-500 italic font-mono">-</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ════════ KATEGORI TAB ════════ */}
        {activeTab === 'categories' && (
          <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Tag size={20} className="text-amber-400" />
                Manajemen Kategori &amp; Bobot Prioritas
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Konfigurasikan jenis laporan fasilitas kota dan bobot prioritasnya untuk kalkulasi algoritma respon cepat.
              </p>
            </div>

            {/* Form Tambah / Edit */}
            <div className="bg-slate-900/60 rounded-3xl border border-slate-800/80 shadow-2xl p-6 space-y-4 backdrop-blur-xl">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                {editingCat ? (
                  <>
                    <Pencil size={15} className="text-amber-400" />
                    <span>Edit Kategori: <strong className="text-amber-300">{editingCat.name}</strong></span>
                  </>
                ) : (
                  <>
                    <Plus size={15} className="text-cyan-400" />
                    <span>Tambah Kategori Baru</span>
                  </>
                )}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Nama Kategori Fasilitas
                  </label>
                  <input
                    type="text"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Contoh: Pohon Tumbang, Jalan Berlubang, Drainase Mampet..."
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Bobot Prioritas (1–10)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={catWeight}
                    onChange={(e) => setCatWeight(Number(e.target.value))}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white focus:outline-none focus:border-amber-500 transition font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleSaveCategory}
                  disabled={!catName.trim() || catLoading}
                  className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-40 text-slate-950 text-xs font-black rounded-xl cursor-pointer transition flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
                >
                  <Plus size={14} />
                  <span>{catLoading ? 'Menyimpan...' : editingCat ? 'Simpan Perubahan' : 'Tambah Kategori'}</span>
                </button>

                {editingCat && (
                  <button
                    onClick={() => {
                      setEditingCat(null);
                      setCatName('');
                      setCatWeight(5);
                    }}
                    className="px-4 py-2.5 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl cursor-pointer transition"
                  >
                    Batal Edit
                  </button>
                )}
              </div>
            </div>

            {/* Daftar Kategori */}
            <div className="bg-slate-900/60 rounded-3xl border border-slate-800/80 shadow-2xl backdrop-blur-xl overflow-hidden">
              <div className="p-5 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/40">
                <h4 className="font-bold text-white text-sm">Daftar Kategori Terdaftar</h4>
                <span className="text-xs font-mono font-bold text-slate-400">{categories.length} Kategori</span>
              </div>

              <div className="divide-y divide-slate-800/60">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-4 flex items-center justify-between hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 text-xs font-bold font-mono">
                        {cat.priority_weight}
                      </div>
                      <div>
                        <div className="font-semibold text-white text-sm">{cat.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Bobot Respons: <strong className="text-amber-400 font-mono">{cat.priority_weight} / 10</strong>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setEditingCat(cat);
                        setCatName(cat.name);
                        setCatWeight(cat.priority_weight);
                      }}
                      className="p-2 text-slate-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-xl cursor-pointer transition"
                      title="Edit kategori"
                    >
                      <Pencil size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ════════ SUARA WARGA TAB ════════ */}
        {activeTab === 'testimonials' && (
          <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <MessageSquareQuote size={20} className="text-amber-400" />
                  Manajemen Suara Warga (Landing Page)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tambah, sunting, atau atur testimoni pengalaman nyata warga yang tampil di bagian &quot;Suara Warga&quot; halaman utama Citizen.
                </p>
              </div>
              <span className="px-3 py-1 bg-slate-900 border border-slate-700 text-slate-300 text-xs font-mono font-bold rounded-xl">
                {testimonials.filter((t) => t.is_active).length} Aktif / {testimonials.length} Total
              </span>
            </div>

            {/* Form Tambah / Edit Suara Warga */}
            <form
              onSubmit={handleSaveTestimonial}
              className="bg-slate-900/60 rounded-3xl border border-slate-800/80 shadow-2xl p-6 space-y-4 backdrop-blur-xl"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  {editingTestimonial ? (
                    <>
                      <Pencil size={15} className="text-amber-400" />
                      <span>
                        Edit Suara Warga: <strong className="text-amber-300">{editingTestimonial.name}</strong>
                      </span>
                    </>
                  ) : (
                    <>
                      <Plus size={15} className="text-cyan-400" />
                      <span>Tambah Suara Warga Baru</span>
                    </>
                  )}
                </h4>
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={testiActive}
                    onChange={(e) => setTestiActive(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-950 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Tampilkan di Landing Page</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Nama Warga
                  </label>
                  <input
                    type="text"
                    required
                    value={testiName}
                    onChange={(e) => setTestiName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Kota
                  </label>
                  <input
                    type="text"
                    required
                    value={testiCity}
                    onChange={(e) => setTestiCity(e.target.value)}
                    placeholder="Contoh: Jakarta Barat"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Wilayah / Peran
                  </label>
                  <input
                    type="text"
                    required
                    value={testiRole}
                    onChange={(e) => setTestiRole(e.target.value)}
                    placeholder="Contoh: Warga Kebon Jeruk"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Jenis Kasus
                  </label>
                  <input
                    type="text"
                    required
                    value={testiReportType}
                    onChange={(e) => setTestiReportType(e.target.value)}
                    placeholder="Contoh: Jalan Rusak Berlubang"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Waktu Tuntas
                  </label>
                  <input
                    type="text"
                    required
                    value={testiResolvedTime}
                    onChange={(e) => setTestiResolvedTime(e.target.value)}
                    placeholder="Contoh: 18 Jam"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Rating (1–5)
                  </label>
                  <select
                    value={testiRating}
                    onChange={(e) => setTestiRating(Number(e.target.value))}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {'★'.repeat(r)} ({r} Bintang)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                  Komentar / Pengalaman Warga
                </label>
                <textarea
                  required
                  rows={3}
                  value={testiComment}
                  onChange={(e) => setTestiComment(e.target.value)}
                  placeholder="Tuliskan kutipan pengalaman warga setelah masalah lingkungannya ditangani..."
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition resize-none leading-relaxed"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={testiSaving}
                  className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-40 text-slate-950 text-xs font-black rounded-xl cursor-pointer transition flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
                >
                  <Plus size={14} />
                  <span>{testiSaving ? 'Menyimpan...' : editingTestimonial ? 'Simpan Perubahan' : 'Publikasikan Suara Warga'}</span>
                </button>
                {editingTestimonial && (
                  <button
                    type="button"
                    onClick={resetTestimonialForm}
                    className="px-4 py-2.5 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl cursor-pointer transition"
                  >
                    Batal Edit
                  </button>
                )}
              </div>
            </form>

            {/* Daftar Suara Warga */}
            <div className="bg-slate-900/60 rounded-3xl border border-slate-800/80 shadow-2xl backdrop-blur-xl overflow-hidden">
              <div className="p-5 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/40">
                <h4 className="font-bold text-white text-sm">Daftar Suara Warga Terdaftar</h4>
                <span className="text-xs font-mono font-bold text-slate-400">{testimonials.length} Entri</span>
              </div>

              {testimonialsLoading ? (
                <div className="p-12 text-center text-slate-400 text-xs font-mono flex items-center justify-center gap-2">
                  <Activity size={16} className="animate-spin text-amber-400" />
                  <span>Memuat Suara Warga...</span>
                </div>
              ) : testimonials.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs">
                  Belum ada data Suara Warga. Tambahkan lewat formulir di atas.
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4 p-5">
                  {testimonials.map((t) => (
                    <div
                      key={t.id}
                      className={`p-5 rounded-2xl border transition flex flex-col justify-between gap-4 ${
                        t.is_active
                          ? 'bg-slate-950/70 border-slate-800 hover:border-sky-500/40'
                          : 'bg-slate-950/30 border-slate-800/50 opacity-65'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center font-bold text-sky-300 text-xs">
                              {t.name?.[0] || 'W'}
                            </div>
                            <div>
                              <div className="text-sm font-bold text-white flex items-center gap-1.5">
                                <span>{t.name}</span>
                                {!t.is_active && (
                                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                                    TERSEMBUNYI
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                                <MapPin size={10} className="text-sky-400" />
                                {t.city} · {t.role}
                              </div>
                            </div>
                          </div>

                          <div className="flex text-amber-400 gap-0.5">
                            {Array.from({ length: Math.min(5, Math.max(1, t.rating || 5)) }).map((_, i) => (
                              <Star key={i} size={12} fill="currentColor" />
                            ))}
                          </div>
                        </div>

                        <p className="text-xs text-slate-300 italic leading-relaxed">
                          &quot;{t.comment}&quot;
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[10px] font-mono">
                          <span className="px-2 py-0.5 rounded bg-sky-950/60 text-sky-400 border border-sky-500/20">
                            {t.report_type}
                          </span>
                          <span className="text-emerald-400">Tuntas {t.resolved_time}</span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleTestimonial(t)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-sky-500/10 transition cursor-pointer"
                            title={t.is_active ? 'Sembunyikan dari Landing Page' : 'Tampilkan di Landing Page'}
                          >
                            {t.is_active ? <Eye size={14} /> : <EyeOff size={14} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTestimonial(t);
                              setTestiName(t.name);
                              setTestiCity(t.city);
                              setTestiRole(t.role);
                              setTestiReportType(t.report_type);
                              setTestiComment(t.comment);
                              setTestiRating(t.rating);
                              setTestiResolvedTime(t.resolved_time);
                              setTestiActive(t.is_active);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-amber-500/10 transition cursor-pointer"
                            title="Edit Suara Warga"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTestiModal({ open: true, item: t })}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                            title="Hapus Suara Warga"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ════════ PROFIL ADMIN TAB ════════ */}
        {activeTab === 'profile' && (
          <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-300">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <User size={20} className="text-amber-400" />
                Profil &amp; Keamanan Administrator
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Kelola identitas akun admin, email kedinasan, dan pembaruan kata sandi.
              </p>
            </div>

            <form
              onSubmit={handleUpdateProfile}
              className="bg-slate-900/60 rounded-3xl border border-slate-800/80 shadow-2xl p-6 space-y-6 backdrop-blur-xl"
            >
              {/* Header Avatar Ringkas */}
              <div className="flex items-center gap-4 pb-5 border-b border-slate-800/80">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-slate-950 font-black text-xl shadow-lg shadow-amber-500/25">
                  {currentUser?.name?.charAt(0)?.toUpperCase() || 'A'}
                </div>
                <div>
                  <h4 className="font-bold text-white text-base">{currentUser?.name}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-mono text-slate-400">{currentUser?.email}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      Super Administrator
                    </span>
                  </div>
                </div>
              </div>

              {/* Data Diri */}
              <div className="space-y-4">
                <h5 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider">
                  Informasi Dasar
                </h5>
                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Nama Lengkap Admin
                  </label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Nama Lengkap Administrator"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Email Kedinasan
                  </label>
                  <input
                    type="email"
                    required
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    placeholder="admin@urbanpulse.id"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition font-mono"
                  />
                </div>
              </div>

              {/* Ganti Password */}
              <div className="space-y-4 pt-4 border-t border-slate-800/80">
                <div>
                  <h5 className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                    <Lock size={13} className="text-amber-400" />
                    <span>Ubah Kata Sandi Akses (Opsional)</span>
                  </h5>
                  <p className="text-[11px] text-slate-400 mt-0.5">Kosongkan jika tidak ingin mengganti kata sandi.</p>
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                    Kata Sandi Saat Ini
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Masukkan password saat ini"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Kata Sandi Baru
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Password baru"
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Ulangi Kata Sandi Baru
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Konfirmasi password baru"
                      className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={profileLoading}
                  className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-40 text-slate-950 text-xs font-black rounded-xl cursor-pointer transition flex items-center gap-2 shadow-lg shadow-amber-500/25"
                >
                  <Save size={15} />
                  <span>{profileLoading ? 'Memperbarui...' : 'Simpan Pembaruan Profil'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

      </div>

      {/* ── Modals ── */}
      <RejectModal
        isOpen={rejectModal.open}
        reportTitle={rejectModal.title}
        onConfirm={handleRejectConfirm}
        onCancel={() => setRejectModal({ open: false, reportId: '', title: '' })}
      />

      <ConfirmModal
        isOpen={overrideModal.open}
        title="Emergency Override?"
        message={`Anda akan mem-bypass validasi komunitas untuk laporan "${overrideModal.title}". Laporan akan langsung diverifikasi dengan prioritas darurat (9.0). Tindakan ini akan tercatat di audit trail.`}
        confirmLabel="Ya, Override Sekarang"
        confirmVariant="warning"
        onConfirm={handleOverrideConfirm}
        onCancel={() => setOverrideModal({ open: false, reportId: '', title: '' })}
      />

      <ConfirmModal
        isOpen={banModal.open}
        title={banModal.user?.is_banned ? 'Pulihkan Akun Pengguna?' : 'Nonaktifkan (Ban) Akun Pengguna?'}
        message={
          banModal.user?.is_banned
            ? `Apakah Anda yakin ingin memulihkan akun "${banModal.user?.name}" (${banModal.user?.email})? Pengguna ini akan dapat login dan membuat laporan kembali.`
            : `Apakah Anda yakin ingin menonaktifkan (Ban) akun "${banModal.user?.name}" (${banModal.user?.email})? Pengguna ini tidak akan bisa login ke sistem UrbanPulse dan akan menerima notifikasi status sanksi.`
        }
        confirmLabel={banModal.user?.is_banned ? 'Ya, Pulihkan Akun' : 'Ya, Nonaktifkan (Ban)'}
        confirmVariant={banModal.user?.is_banned ? 'primary' : 'danger'}
        onConfirm={() => banModal.user && handleToggleBanUser(banModal.user)}
        onCancel={() => setBanModal({ open: false, user: null })}
      />

      <ConfirmModal
        isOpen={deleteTestiModal.open}
        title="Hapus Suara Warga?"
        message={`Apakah Anda yakin ingin menghapus testimoni dari "${deleteTestiModal.item?.name}"? Testimoni ini tidak akan tampil lagi di halaman utama Citizen.`}
        confirmLabel="Ya, Hapus"
        confirmVariant="danger"
        onConfirm={() => deleteTestiModal.item && handleDeleteTestimonial(deleteTestiModal.item)}
        onCancel={() => setDeleteTestiModal({ open: false, item: null })}
      />

      {/* Photo Preview Lightbox Modal */}
      {photoModal && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => setPhotoModal(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-slate-200 truncate">{photoModal.title}</span>
              <button
                type="button"
                onClick={() => setPhotoModal(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                title="Tutup"
              >
                <XCircle size={18} />
              </button>
            </div>
            <div className="p-3 bg-slate-950/80 flex items-center justify-center">
              <img
                src={photoModal.url}
                alt={photoModal.title}
                className="max-h-[75vh] w-auto rounded-2xl object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* AI Classification Modal */}
      {aiReportModal && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => setAiReportModal(null)}
        >
          <div
            className="bg-slate-900 border border-purple-500/30 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-800 bg-purple-500/10 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-purple-300 font-bold">
                  <Sparkles size={12} /> Klasifikasi AI &amp; Anti-Spam
                </div>
                <h4 className="text-sm font-bold text-white mt-0.5 line-clamp-1">
                  {aiReportModal.report.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setAiReportModal(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <XCircle size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Tingkat Urgensi</div>
                  <div
                    className="text-lg font-black mt-1"
                    style={{ color: aiReportModal.analysis.priority_color || '#f59e0b' }}
                  >
                    {aiReportModal.analysis.urgency_level}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Skor Kredibilitas</div>
                  <div className="text-lg font-black text-cyan-400 mt-1">
                    {Math.round((aiReportModal.analysis.credibility_score ?? 0) * 100)}%
                  </div>
                </div>
              </div>

              <div
                className={`p-3 rounded-2xl border ${
                  aiReportModal.analysis.is_potential_spam
                    ? 'bg-rose-500/15 border-rose-500/30 text-rose-200'
                    : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
                }`}
              >
                <div className="font-bold">
                  {aiReportModal.analysis.is_potential_spam
                    ? '⚠️ Terindikasi Potensi Spam / Laporan Tidak Lengkap'
                    : '✅ Laporan Terlihat Valid & Relevan'}
                </div>
                {aiReportModal.analysis.spam_reasons?.length > 0 && (
                  <ul className="list-disc pl-4 mt-1 text-[11px]">
                    {aiReportModal.analysis.spam_reasons.map((r: string, i: number) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                )}
              </div>

              {(aiReportModal.analysis.detected_critical_keywords?.length > 0 ||
                aiReportModal.analysis.detected_infra_keywords?.length > 0) && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Kata Kunci Terdeteksi</div>
                  <div className="flex flex-wrap gap-1.5">
                    {aiReportModal.analysis.detected_critical_keywords?.map((kw: string) => (
                      <span key={kw} className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-mono">
                        ! {kw}
                      </span>
                    ))}
                    {aiReportModal.analysis.detected_infra_keywords?.map((kw: string) => (
                      <span key={kw} className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[10px] font-mono">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-slate-300">
                <span className="text-[10px] font-mono text-slate-400 block mb-1 uppercase">Rekomendasi AI</span>
                {aiReportModal.analysis.recommended_action}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default AdminView;
