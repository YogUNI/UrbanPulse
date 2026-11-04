import React, { useState } from 'react';
import { XCircle } from 'lucide-react';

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
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white max-w-md w-full rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 p-5 border-b border-slate-100 bg-rose-50/50">
          <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center flex-shrink-0">
            <XCircle size={20} className="text-rose-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800">Tolak Laporan</h3>
            <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{reportTitle}</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Alasan Penolakan <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Laporan tidak memiliki detail lokasi yang cukup, foto tidak relevan, atau sudah ada laporan serupa yang sedang ditangani..."
              className="w-full text-sm p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 resize-none transition"
              required
              autoFocus
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Alasan ini akan dicatat di audit trail dan dikirim ke pelapor.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!reason.trim()}
              className="px-5 py-2 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 disabled:cursor-not-allowed rounded-xl cursor-pointer shadow-md transition"
            >
              Tolak Laporan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
