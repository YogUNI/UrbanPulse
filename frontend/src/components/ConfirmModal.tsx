import React from 'react';
import { AlertTriangle, Zap, ShieldAlert, CheckCircle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmVariant?: 'danger' | 'warning' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

const variantConfig = {
  danger: {
    iconBg: 'bg-rose-500/15 border-rose-500/30 text-rose-400',
    btnClass: 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30',
    Icon: AlertTriangle,
  },
  warning: {
    iconBg: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
    btnClass: 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black shadow-amber-500/25',
    Icon: Zap,
  },
  primary: {
    iconBg: 'bg-sky-500/15 border-sky-500/30 text-sky-400',
    btnClass: 'bg-sky-600 hover:bg-sky-500 shadow-sky-600/30 text-white',
    Icon: CheckCircle,
  },
};

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Konfirmasi',
  confirmVariant = 'danger',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  const config = variantConfig[confirmVariant];
  const { Icon } = config;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 max-w-md w-full rounded-3xl shadow-2xl overflow-hidden text-white relative">
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center flex-shrink-0 ${config.iconBg}`}>
              <Icon size={24} />
            </div>
            <button
              onClick={onCancel}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{message}</p>
          </div>

          <div className="flex gap-2.5 pt-3">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition shadow-lg flex items-center justify-center gap-1.5 cursor-pointer ${config.btnClass}`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
