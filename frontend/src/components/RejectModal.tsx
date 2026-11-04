import React, { useState } from 'react';
import { XCircle, X } from 'lucide-react';

interface RejectModalProps {
  isOpen: boolean;
  reportTitle: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

export const RejectModal: React.FC<RejectModalProps> = ({
  isOpen,
  reportTitle,
  onConfirm,
  onCancel,
}) => {
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onConfirm(reason.trim());
    setReason('');
  };

  const handleCancel = () => {
    setReason('');
    onCancel();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 max-w-md w-full rounded-3xl shadow-2xl overflow-hidden text-white relative">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center flex-shrink-0 text-rose-400 shadow-[0_0_12px_rgba(244,63,94,0.25)]">
              <XCircle size={20} />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Tolak Laporan Warga</h3>
              <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{reportTitle}</p>
            </div>
          </div>
          <button
            onClick={handleCancel}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-mono font-bold text-slate-300 uppercase tracking-wider mb-2">
              Alasan Penolakan <span className="text-rose-400">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Lokasi tidak jelas / foto blur / bukan kewenangan dinas kota / laporan fiktif..."
              className="w-full text-xs p-3.5 rounded-2xl border border-slate-700 bg-slate-950 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition resize-none leading-relaxed"
            />
            <p className="text-[11px] text-slate-400 mt-1.5">
              Alasan ini akan dikirimkan secara terbuka ke pembuat laporan demi transparansi.
            </p>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleCancel}
              className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!reason.trim()}
              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-lg shadow-rose-600/30 flex items-center justify-center gap-1.5"
            >
              <XCircle size={14} />
              Konfirmasi Tolak
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
