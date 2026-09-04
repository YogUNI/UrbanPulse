import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, X, Shield, HardHat, User, Loader2 } from 'lucide-react';
import api from '../services/api';
import { Report, ReportComment } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface ReportDiscussionModalProps {
  report: Report | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ReportDiscussionModal: React.FC<ReportDiscussionModalProps> = ({
  report,
  isOpen,
  onClose,
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [comments, setComments] = useState<ReportComment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchComments = async (reportId: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/reports/${reportId}/comments`);
      if (res.data.success) {
        setComments(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && report) {
      fetchComments(report.id);
    } else {
      setComments([]);
      setNewComment('');
    }
  }, [isOpen, report]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  if (!isOpen || !report) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    if (!user) {
      showToast('Silakan login terlebih dahulu untuk mengirim komentar', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post(`/reports/${report.id}/comments`, {
        message: newComment.trim(),
      });
      if (res.data.success) {
        setComments((prev) => [...prev, res.data.data]);
        setNewComment('');
        showToast('Komentar Anda terkirim!', 'success');
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal mengirim komentar', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return (
          <span className="flex items-center gap-1 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200">
            <Shield size={10} /> Admin
          </span>
        );
      case 'officer':
        return (
          <span className="flex items-center gap-1 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md bg-purple-100 text-purple-800 border border-purple-200">
            <HardHat size={10} /> Petugas
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100">
            <User size={10} /> Warga
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white max-w-lg w-full rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col h-[600px] max-h-[92vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50/60 to-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <MessageSquare size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm sm:text-base leading-tight">
                Diskusi Komunitas
              </h3>
              <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{report.title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Comments Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-slate-50/50">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 gap-2 text-xs">
              <Loader2 size={24} className="animate-spin text-blue-600" />
              <span>Memuat diskusi warga...</span>
            </div>
          ) : comments.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center text-slate-300 gap-2 p-6">
              <MessageSquare size={36} className="text-slate-200" />
              <p className="text-xs font-semibold text-slate-500">Belum ada diskusi di laporan ini</p>
              <p className="text-[11px] text-slate-400">
                Jadilah yang pertama memberikan update situasi atau info penting di lokasi ini!
              </p>
            </div>
          ) : (
            comments.map((c) => {
              const isMe = user?.id === c.user_id;

              return (
                <div
                  key={c.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} space-y-1`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 px-1">
                    <span className="font-bold text-slate-700">{c.user_name}</span>
                    {getRoleBadge(c.user_role)}
                    <span className="text-[10px]">·</span>
                    <span className="text-[10px]">
                      {new Date(c.created_at).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs shadow-2xs leading-relaxed break-words ${
                      isMe
                        ? 'bg-blue-600 text-white rounded-tr-xs'
                        : 'bg-white border border-slate-200/80 text-slate-800 rounded-tl-xs'
                    }`}
                  >
                    {c.message}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSend} className="p-3 sm:p-4 border-t border-slate-100 bg-white">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Tulis update situasi terkini atau tanggapan..."
              className="flex-1 text-xs sm:text-sm px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white transition"
              disabled={submitting}
            />
            <button
              type="submit"
              disabled={!newComment.trim() || submitting}
              className="p-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 text-white rounded-2xl cursor-pointer transition shadow-md flex items-center justify-center flex-shrink-0"
              title="Kirim Komentar"
            >
              {submitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
            </button>
          </div>
          <div className="flex items-center justify-between mt-1.5 px-1 text-[10px] text-slate-400">
            <span>Diskusi terbuka untuk warga & petugas dinas</span>
            <span>Tekan Enter untuk kirim</span>
          </div>
        </form>
      </div>
    </div>
  );
};
