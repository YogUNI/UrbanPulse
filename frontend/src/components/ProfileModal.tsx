import React, { useState, useEffect, useRef } from 'react';
import { User, Lock, Save, X, Shield, Mail, Camera, Trash2, CheckCircle2, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AvatarCropModal } from './AvatarCropModal';
import api from '../services/api';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose }) => {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Form states
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatar_url || null);

  // Password states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassCurrent, setShowPassCurrent] = useState(false);
  const [showPassNew, setShowPassNew] = useState(false);

  // Avatar Crop Modal state
  const [rawImageForCrop, setRawImageForCrop] = useState<string | null>(null);
  const [isCropOpen, setIsCropOpen] = useState(false);

  // Confirmation Modal state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && isOpen) {
      setName(user.name || '');
      setEmail(user.email || '');
      setAvatarUrl(user.avatar_url || null);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPassCurrent(false);
      setShowPassNew(false);
      setRawImageForCrop(null);
      setIsCropOpen(false);
      setShowConfirmModal(false);
    }
  }, [user, isOpen]);

  if (!isOpen) return null;

  // Handle pilih file foto dari komputer/HP
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('File harus berupa gambar (JPEG, PNG, WebP)', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran foto maksimal 5MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setRawImageForCrop(reader.result as string);
      setIsCropOpen(true);
      // Reset input agar bisa pilih foto yang sama lagi jika perlu
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  // Setelah user menyesuaikan posisi & zoom pada AvatarCropModal
  const handleCropConfirm = (croppedBase64: string) => {
    setAvatarUrl(croppedBase64);
    setIsCropOpen(false);
    setRawImageForCrop(null);
    showToast('Foto profil disesuaikan. Klik "Simpan Perubahan" untuk menerapkan.', 'info');
  };

  // Validasi sebelum konfirmasi
  const handleValidateForm = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim()) {
      showToast('Nama dan Email wajib diisi', 'error');
      return;
    }

    if (newPassword) {
      if (!currentPassword) {
        showToast('Kata sandi saat ini wajib diisi untuk mengubah kata sandi', 'error');
        return;
      }
      if (newPassword.length < 6) {
        showToast('Kata sandi baru minimal 6 karakter', 'error');
        return;
      }
      if (newPassword !== confirmPassword) {
        showToast('Konfirmasi kata sandi baru tidak cocok', 'error');
        return;
      }
    }

    // Tampilkan modal konfirmasi sebelum eksekusi ke database
    setShowConfirmModal(true);
  };

  // Eksekusi penyimpanan ke backend & database
  const handleFinalSubmit = async () => {
    setLoading(true);
    try {
      const res = await api.patch('/users/profile/update', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        avatar_url: avatarUrl,
        current_password: currentPassword || undefined,
        new_password: newPassword || undefined,
      });

      if (res.data.success) {
        showToast('Profil dan foto berhasil diperbarui!', 'success');
        updateUser({
          name: res.data.data.name,
          email: res.data.data.email,
          avatar_url: res.data.data.avatar_url,
        });
        setShowConfirmModal(false);
        onClose();
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal memperbarui profil', 'error');
      setShowConfirmModal(false);
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 text-white max-w-lg w-full rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-sky-400 shadow-md shadow-sky-500/20"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-400 to-cyan-600 flex items-center justify-center text-white font-black text-lg shadow-md shadow-sky-500/20">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 p-1 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-lg shadow-md transition cursor-pointer"
                title="Ganti Foto Profil"
              >
                <Camera size={12} />
              </button>
            </div>
            <div>
              <h2 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
                Profil Saya
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                  {user?.role}
                </span>
              </h2>
              <p className="text-xs text-slate-400">Pengaturan identitas, foto profil, dan kata sandi akun</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 cursor-pointer transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png, image/jpeg, image/webp"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Form Body */}
        <form onSubmit={handleValidateForm} className="space-y-5 text-left">
          {/* Avatar Control Card */}
          <div className="p-3.5 bg-slate-950/60 rounded-2xl border border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Preview avatar"
                  className="w-14 h-14 rounded-full object-cover border-2 border-sky-400/80 shadow-md"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 font-bold border border-slate-700">
                  <User size={22} />
                </div>
              )}
              <div>
                <div className="text-xs font-bold text-slate-200">Foto Profil Akun</div>
                <div className="text-[11px] text-slate-400">Format JPG, PNG, atau WebP. Maks 5MB.</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
              >
                <Camera size={13} /> {avatarUrl ? 'Ubah' : 'Pilih Foto'}
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl(null)}
                  className="p-1.5 text-rose-400 hover:bg-rose-950/40 rounded-xl transition cursor-pointer border border-transparent hover:border-rose-900/50"
                  title="Hapus Foto Profil"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>

          {/* Info Identitas */}
          <div className="space-y-3.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <User size={13} className="text-sky-400" /> Informasi Akun
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama Anda"
                className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Alamat Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@domain.com"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition pl-9"
                />
                <Mail size={15} className="absolute left-3 top-3 text-slate-500" />
              </div>
            </div>
          </div>

          {/* Keamanan & Password */}
          <div className="space-y-3.5 pt-3 border-t border-slate-800">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Lock size={13} className="text-sky-400" /> Ubah Kata Sandi (Opsional)
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">Kosongkan jika Anda tidak bermaksud mengubah kata sandi.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Kata Sandi Saat Ini
              </label>
              <div className="relative">
                <input
                  type={showPassCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Masukkan kata sandi saat ini"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassCurrent(!showPassCurrent)}
                  className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 transition"
                >
                  {showPassCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Kata Sandi Baru
                </label>
                <div className="relative">
                  <input
                    type={showPassNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassNew(!showPassNew)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 transition"
                  >
                    {showPassNew ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Ulangi Kata Sandi Baru
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 disabled:opacity-50 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-sky-500/20 flex items-center gap-1.5 cursor-pointer transition"
            >
              <Save size={15} />
              {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>

      {/* ── Modal Crop & Zoom Avatar ── */}
      {rawImageForCrop && (
        <AvatarCropModal
          isOpen={isCropOpen}
          imageSrc={rawImageForCrop}
          onConfirm={handleCropConfirm}
          onCancel={() => {
            setIsCropOpen(false);
            setRawImageForCrop(null);
          }}
        />
      )}

      {/* ── Modal Konfirmasi Simpan Perubahan (Production Grade) ── */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 text-white max-w-sm w-full rounded-3xl p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>

            <div>
              <h4 className="text-base font-bold text-white">Konfirmasi Perubahan Profil</h4>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Apakah Anda yakin ingin memperbarui data profil Anda?
                {newPassword && (
                  <span className="block mt-1 text-amber-300 font-medium">
                    ⚠️ Kata sandi akun Anda akan diganti dengan yang baru.
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Periksa Kembali
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleFinalSubmit}
                className="flex-1 px-4 py-2.5 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-black text-xs rounded-xl transition cursor-pointer shadow-lg shadow-sky-500/20"
              >
                {loading ? 'Menyimpan...' : 'Ya, Terapkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


