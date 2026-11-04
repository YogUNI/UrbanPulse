import React, { useState, useEffect } from 'react';
import { Report, Category } from '../types';
import {
  Shield, BarChart3, Users, Tag, CheckCircle, Zap, XCircle,
  Plus, Pencil, UserCog, Ban, UserCheck, User, Lock, KeyRound, Save,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { ConfirmModal } from '../components/ConfirmModal';
import { RejectModal } from '../components/RejectModal';
import { AdminAnalytics } from '../components/AdminAnalytics';

type AdminTab = 'verify' | 'analytics' | 'users' | 'categories' | 'profile';


interface AdminViewProps {
  reports: Report[];
  categories: Category[];
  onRefresh: () => void;
}

export const AdminView: React.FC<AdminViewProps> = ({ reports, categories, onRefresh }) => {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('verify');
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

  // ── Fetch admin data ──────────────────────────────────────────────────────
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
  }, [activeTab]);

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleApprove = async (id: string) => {
    try {
      const res = await api.patch(`/reports/${id}/verify`, {
        priority_score: 5.0,
        assigned_officer_id: selectedOfficer[id] || null,
      });
      if (res.data.success) {
        showToast('Laporan berhasil diverifikasi!', 'success');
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
        showToast('Emergency Override berhasil! Laporan langsung diverifikasi.', 'warning');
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

  // ── Computed ──────────────────────────────────────────────────────────────
  const pendingDecision = reports.filter(
    (r) => r.status === 'under_review' || r.status === 'pending'
  );

  const tabs: { id: AdminTab; label: string; Icon: React.ElementType; count?: number }[] = [
    { id: 'verify',     label: 'Verifikasi',    Icon: Shield,    count: pendingDecision.length },
    { id: 'analytics',  label: 'Analitik',      Icon: BarChart3  },
    { id: 'users',      label: 'Kelola User',   Icon: Users,     count: allUsers.length || undefined },
    { id: 'categories', label: 'Kategori',      Icon: Tag,       count: categories.length },
    { id: 'profile',    label: 'Profil Admin',  Icon: User       },
  ];


  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 flex flex-col overflow-hidden">

      {/* ── Tab Navigation Bar ── */}
      <div className="bg-white border-b border-slate-200 px-6 flex items-center gap-0.5 flex-shrink-0">
        {tabs.map(({ id, label, Icon, count }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-3.5 text-sm font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-amber-500 text-amber-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
              }`}
            >
              <Icon size={15} />
              {label}
              {count !== undefined && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  active ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                }`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Tab Content ── */}
      <div className="flex-1 overflow-y-auto p-6">

        {/* ════════ VERIFIKASI TAB ════════ */}
        {activeTab === 'verify' && (
          <div className="max-w-7xl mx-auto space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Laporan',    value: reports.length, color: 'text-slate-800', border: 'border-slate-200' },
                { label: 'Antrian Verifikasi', value: pendingDecision.length, color: 'text-amber-600', border: 'border-amber-200' },
                { label: 'Sedang Dikerjakan', value: reports.filter(r => r.status === 'in_progress').length, color: 'text-purple-600', border: 'border-purple-200' },
                { label: 'Selesai Ditangani', value: reports.filter(r => r.status === 'resolved').length, color: 'text-emerald-600', border: 'border-emerald-200' },
              ].map(({ label, value, color, border }) => (
                <div key={label} className={`bg-white p-5 rounded-2xl border shadow-xs ${border}`}>
                  <div className="text-xs font-bold uppercase text-slate-400 tracking-wider">{label}</div>
                  <div className={`text-3xl font-black mt-2 ${color}`}>{value}</div>
                </div>
              ))}
            </div>

            {/* Verification Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-800">Antrean Verifikasi & Penugasan</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Verifikasi laporan dan tugaskan ke officer yang bertugas</p>
                </div>
                <span className="px-3 py-1 bg-amber-50 text-amber-700 text-xs font-bold rounded-full border border-amber-200">
                  {pendingDecision.length} Menunggu
                </span>
              </div>

              {pendingDecision.length === 0 ? (
                <div className="p-14 text-center">
                  <Shield size={44} className="mx-auto mb-3 text-slate-200" />
                  <p className="text-slate-400 text-sm font-medium">Semua laporan telah diproses.</p>
                  <p className="text-slate-300 text-xs mt-1">Tidak ada antrian saat ini.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 uppercase text-[10px] font-bold text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="p-3 pl-5">Status</th>
                        <th className="p-3">Kategori</th>
                        <th className="p-3">Judul & Deskripsi</th>
                        <th className="p-3 text-center">Konfirmasi</th>
                        <th className="p-3">Tugaskan Officer</th>
                        <th className="p-3 pr-5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pendingDecision.map((report) => (
                        <tr key={report.id} className="hover:bg-slate-50/70 transition">
                          <td className="p-3 pl-5">
                            <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                              report.status === 'under_review'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-700'
                            }`}>
                              {report.status === 'under_review' ? 'Dalam Tinjauan' : 'Pending'}
                            </span>
                          </td>
                          <td className="p-3 font-semibold text-slate-700 whitespace-nowrap">
                            {report.category_name}
                          </td>
                          <td className="p-3 max-w-xs">
                            <div className="font-bold text-slate-800 line-clamp-1">{report.title}</div>
                            <div className="text-slate-400 text-[11px] line-clamp-1 mt-0.5">{report.description}</div>
                            {report.photo_urls && report.photo_urls.length > 0 && (
                              <a
                                href={report.photo_urls[0]}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-500 hover:underline text-[10px] flex items-center gap-0.5 mt-0.5"
                              >
                                📷 Lihat Foto
                              </a>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            <span className="font-bold text-slate-700">👍 {report.confirmation_count}</span>
                          </td>
                          <td className="p-3">
                            <select
                              value={selectedOfficer[report.id] || ''}
                              onChange={(e) =>
                                setSelectedOfficer({ ...selectedOfficer, [report.id]: e.target.value })
                              }
                              className="text-xs p-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer max-w-[150px]"
                            >
                              <option value="">— Pilih Officer —</option>
                              {officers.map((off) => (
                                <option key={off.id} value={off.id}>{off.name}</option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3 pr-5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleApprove(report.id)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer transition text-[11px]"
                              >
                                <CheckCircle size={12} /> Setujui
                              </button>
                              <button
                                onClick={() => setOverrideModal({ open: true, reportId: report.id, title: report.title })}
                                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer transition text-[11px]"
                                title="Override Darurat — bypass validasi komunitas"
                              >
                                <Zap size={12} /> Override
                              </button>
                              <button
                                onClick={() => setRejectModal({ open: true, reportId: report.id, title: report.title })}
                                className="px-2.5 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer transition text-[11px]"
                              >
                                <XCircle size={12} /> Tolak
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
        )}

        {/* ════════ ANALITIK TAB ════════ */}
        {activeTab === 'analytics' && (
          <div className="max-w-7xl mx-auto">
            <div className="mb-5">
              <h3 className="text-lg font-bold text-slate-800">Dashboard Analitik Spasial</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Visualisasi data tren, distribusi, dan kinerja penanganan laporan
              </p>
            </div>
            <AdminAnalytics />
          </div>
        )}

        {/* ════════ PENGGUNA TAB ════════ */}
        {activeTab === 'users' && (
          <div className="max-w-5xl mx-auto">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <UserCog size={20} className="text-amber-600" /> Manajemen & Moderasi Pengguna
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Kelola role akun, pantau status keaktifan, dan lakukan penonaktifan (Ban) jika terjadi pelanggaran laporan fiktif/spam.
                </p>
              </div>
              <span className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-full border border-slate-200">
                Total: {allUsers.length} Pengguna
              </span>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {usersLoading ? (
                <div className="p-12 text-center text-slate-400 text-sm">Memuat data pengguna...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 uppercase text-[10px] font-bold text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="p-4">Pengguna</th>
                        <th className="p-4">Email</th>
                        <th className="p-4">Role Saat Ini</th>
                        <th className="p-4">Status Akun</th>
                        <th className="p-4">Ubah Role</th>
                        <th className="p-4 text-center">Moderasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {allUsers.map((u: any) => (
                        <tr key={u.id} className={`hover:bg-slate-50/60 transition ${u.is_banned ? 'bg-rose-50/40' : ''}`}>
                          <td className="p-4">
                            <div className="font-semibold text-slate-800">{u.name}</div>
                            {u.id === currentUser?.id && (
                              <span className="text-[10px] text-amber-600 font-bold">(Akun Anda)</span>
                            )}
                          </td>
                          <td className="p-4 text-slate-500 font-mono text-[11px]">{u.email}</td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                              u.role === 'admin'
                                ? 'bg-amber-100 text-amber-800'
                                : u.role === 'officer'
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="p-4">
                            {u.is_banned ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-rose-100 text-rose-700 border border-rose-200">
                                <Ban size={11} /> Dibanned
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-emerald-100 text-emerald-700 border border-emerald-200">
                                <CheckCircle size={11} /> Aktif
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            <select
                              defaultValue={u.role}
                              disabled={u.id === currentUser?.id}
                              onChange={(e) => handleChangeRole(u.id, e.target.value)}
                              className="text-xs p-1.5 rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <option value="citizen">Citizen</option>
                              <option value="officer">Officer</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                          <td className="p-4 text-center">
                            {u.id !== currentUser?.id ? (
                              <button
                                onClick={() => setBanModal({ open: true, user: u })}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 mx-auto ${
                                  u.is_banned
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                                }`}
                                title={u.is_banned ? 'Pulihkan Akun User' : 'Ban Akun User'}
                              >
                                {u.is_banned ? (
                                  <>
                                    <UserCheck size={13} /> Pulihkan
                                  </>
                                ) : (
                                  <>
                                    <Ban size={13} /> Ban User
                                  </>
                                )}
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">-</span>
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
          <div className="max-w-3xl mx-auto space-y-5">
            <div>
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Tag size={20} className="text-amber-600" /> Manajemen Kategori
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Tambah atau edit kategori masalah & bobot prioritasnya</p>
            </div>

            {/* Form Tambah / Edit */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
              <h4 className="text-sm font-bold text-slate-800">
                {editingCat ? `✏️ Edit: ${editingCat.name}` : '➕ Tambah Kategori Baru'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Nama Kategori
                  </label>
                  <input
                    type="text"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Contoh: Banjir, Jalan Rusak, Sampah Liar..."
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Bobot (1–10)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={catWeight}
                    onChange={(e) => setCatWeight(Number(e.target.value))}
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleSaveCategory}
                  disabled={!catName.trim() || catLoading}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-300 disabled:cursor-not-allowed text-white text-sm font-bold rounded-xl cursor-pointer transition flex items-center gap-1.5 shadow-md"
                >
                  <Plus size={16} />
                  {catLoading ? 'Menyimpan...' : editingCat ? 'Simpan Perubahan' : 'Tambah Kategori'}
                </button>
                {editingCat && (
                  <button
                    onClick={() => { setEditingCat(null); setCatName(''); setCatWeight(5); }}
                    className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer transition"
                  >
                    Batal Edit
                  </button>
                )}
              </div>
            </div>

            {/* Daftar Kategori */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h4 className="font-bold text-slate-800 text-sm">Daftar Kategori</h4>
                <span className="text-xs font-bold text-slate-400">{categories.length} kategori</span>
              </div>
              <div className="divide-y divide-slate-100">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-4 flex items-center justify-between hover:bg-slate-50/60 transition"
                  >
                    <div>
                      <div className="font-semibold text-slate-800 text-sm">{cat.name}</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Bobot Prioritas: <strong className="text-slate-600">{cat.priority_weight}</strong>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setEditingCat(cat);
                        setCatName(cat.name);
                        setCatWeight(cat.priority_weight);
                      }}
                      className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-xl cursor-pointer transition"
                      title="Edit kategori"
                    >
                      <Pencil size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ════════ PROFIL ADMIN TAB ════════ */}
        {activeTab === 'profile' && (

          <div className="max-w-2xl mx-auto space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <User size={20} className="text-amber-600" /> Profil & Pengaturan Akun Admin
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Perbarui identitas diri, email kedinasan, dan kata sandi akses administrator
              </p>
            </div>

            <form onSubmit={handleUpdateProfile} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
              {/* Header Avatar Ringkas */}
              <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
                {currentUser?.avatar_url ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.name}
                    className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-500 shadow-md shadow-amber-500/20"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white font-black text-xl shadow-md shadow-amber-500/20">
                    {currentUser?.name?.charAt(0)?.toUpperCase() || 'A'}
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-slate-800 text-base">{currentUser?.name}</h4>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-slate-500">{currentUser?.email}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-200">
                      Super Administrator
                    </span>
                  </div>
                </div>
              </div>


              {/* Data Diri */}
              <div className="space-y-4">
                <h5 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Informasi Dasar</h5>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Nama Lengkap Admin
                  </label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Nama Lengkap Administrator"
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Alamat Email Kedinasan
                  </label>
                  <input
                    type="email"
                    required
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    placeholder="admin@urbanpulse.id"
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                  />
                </div>
              </div>

              {/* Ganti Password */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div>
                  <h5 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                    <Lock size={14} className="text-slate-400" /> Ubah Kata Sandi (Opsional)
                  </h5>
                  <p className="text-[11px] text-slate-400 mt-0.5">Kosongkan jika Anda tidak ingin mengganti kata sandi.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Kata Sandi Saat Ini
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Masukkan password saat ini"
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Kata Sandi Baru
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Password baru"
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Ulangi Kata Sandi Baru
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Konfirmasi password baru"
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={profileLoading}
                  className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-300 text-white text-sm font-bold rounded-xl cursor-pointer transition flex items-center gap-2 shadow-md shadow-amber-600/20"
                >
                  <Save size={16} />
                  {profileLoading ? 'Menyimpan...' : 'Perbarui Data Admin'}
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
    </div>
  );
};

