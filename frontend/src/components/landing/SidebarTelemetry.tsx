import React, { useEffect, useRef } from 'react';
import { Activity, CheckCircle2, AlertTriangle, ShieldCheck, MapPin, Radio } from 'lucide-react';

export interface LogEntry {
  id: number;
  time: string;
  type: 'info' | 'warn' | 'ok' | 'ai';
  msg: string;
}

interface SidebarTelemetryProps {
  logs: LogEntry[];
  gaugeValue: number;
  activeSection: number;
  onNavigateSection: (idx: number) => void;
}

const WAYPOINTS = [
  { id: 0, label: '01. Telemetri Aktif', sub: 'Monitoring Pusat' },
  { id: 1, label: '02. Anomali Duplikat', sub: 'Masalah Masif' },
  { id: 2, label: '03. Mesin PostGIS', sub: 'Buffer 50 Meter' },
  { id: 3, label: '04. AI DBSCAN', sub: 'Klaster Hotspot 3D' },
  { id: 4, label: '05. Dispatch Petugas', sub: 'Navigasi GPS' },
  { id: 5, label: '06. Terminal Command', sub: 'Akses Publik' },
];

export function SidebarTelemetry({
  logs,
  gaugeValue,
  activeSection,
  onNavigateSection,
}: SidebarTelemetryProps) {
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 z-[100] border-r border-slate-800/80 flex flex-col bg-slate-950/90 backdrop-blur-2xl hidden lg:flex select-none">
        {/* Top Logo & Status */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800/80 bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-sky-500/20">
              <Activity size={16} className="text-white" />
            </div>
            <div>
              <div className="text-sm font-black text-white tracking-tight flex items-center gap-1.5">
                UrbanPulse
                <span className="text-[8px] font-mono font-normal px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-400 border border-sky-500/30">
                  v2.4
                </span>
              </div>
              <div className="text-[9px] font-mono text-emerald-400 flex items-center gap-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE SURVEILLANCE
              </div>
            </div>
          </div>
          <Radio size={14} className="text-slate-500 animate-pulse" />
        </div>

        {/* Waypoints Navigator */}
        <div className="p-3.5 border-b border-slate-800/60">
          <div className="text-[9px] font-mono uppercase tracking-widest text-slate-500 px-2 mb-2 font-semibold">
            Urutan Tahapan (Waypoints)
          </div>
          <nav className="space-y-1">
            {WAYPOINTS.map(w => {
              const isCurrent = activeSection === w.id;
              const isPassed = activeSection > w.id;
              return (
                <button
                  key={w.id}
                  onClick={() => onNavigateSection(w.id)}
                  className={`w-full text-left flex items-center justify-between px-2.5 py-2 rounded-xl text-[11px] font-mono transition-all duration-300 cursor-pointer ${
                    isCurrent
                      ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30 font-bold shadow-sm shadow-sky-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span
                      className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                        isCurrent
                          ? 'bg-sky-400 scale-125 shadow-sm shadow-sky-400 animate-pulse'
                          : isPassed
                          ? 'bg-emerald-400'
                          : 'bg-slate-700'
                      }`}
                    />
                    <div className="truncate">
                      <div className="leading-tight">{w.label}</div>
                      <div className="text-[8.5px] text-slate-500 font-normal leading-tight">{w.sub}</div>
                    </div>
                  </div>
                  {isPassed && <CheckCircle2 size={11} className="text-emerald-400 flex-shrink-0" />}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Live Metrics HUD */}
        <div className="p-3.5 border-b border-slate-800/60 bg-slate-950/40">
          <div className="text-[9px] font-mono uppercase tracking-widest text-slate-500 px-2 mb-2 font-semibold">
            Status Telemetri Spasial
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800/80">
              <div className="text-[9px] text-slate-400 font-mono">Laporan Aktif</div>
              <div className="text-sm font-black font-mono text-amber-400 mt-0.5">2,847</div>
            </div>
            <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800/80">
              <div className="text-[9px] text-slate-400 font-mono">Klaster AI</div>
              <div className="text-sm font-black font-mono text-violet-400 mt-0.5">14 Area</div>
            </div>
            <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800/80">
              <div className="text-[9px] text-slate-400 font-mono">Petugas Lapangan</div>
              <div className="text-sm font-black font-mono text-emerald-400 mt-0.5">8 Unit</div>
            </div>
            <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800/80">
              <div className="text-[9px] text-slate-400 font-mono">Avg Selesai</div>
              <div className="text-sm font-black font-mono text-sky-400 mt-0.5">&lt; 24 Jam</div>
            </div>
          </div>
        </div>

        {/* Streaming Live Logs Feed */}
        <div className="flex-1 flex flex-col min-h-0 p-3.5">
          <div className="flex items-center justify-between px-2 mb-2">
            <span className="text-[9px] font-mono uppercase tracking-widest text-slate-500 font-semibold">
              Live Feed Incident
            </span>
            <span className="text-[8px] font-mono text-slate-600">ST_DWithin</span>
          </div>

          <div
            ref={logContainerRef}
            className="flex-1 overflow-y-auto space-y-1.5 pr-1 font-mono text-[9.5px] leading-relaxed select-text scrollbar-thin scrollbar-thumb-slate-800"
          >
            {logs.map(log => (
              <div
                key={log.id}
                className={`p-1.5 rounded border transition-all ${
                  log.type === 'warn'
                    ? 'bg-amber-950/20 border-amber-800/30 text-amber-300'
                    : log.type === 'ok'
                    ? 'bg-emerald-950/20 border-emerald-800/30 text-emerald-300'
                    : log.type === 'ai'
                    ? 'bg-violet-950/20 border-violet-800/30 text-violet-300'
                    : 'bg-slate-900/40 border-slate-800/40 text-slate-400'
                }`}
              >
                <span className="text-[8px] opacity-60 mr-1.5">{log.time}</span>
                {log.msg}
              </div>
            ))}
            <div className="flex items-center gap-1 text-[9px] text-sky-400 pt-1">
              <span>sys.feed ›</span>
              <span className="w-1.5 h-3 bg-sky-400 animate-pulse" />
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-900/30 text-[9px] font-mono text-slate-500 flex items-center justify-between">
          <span>PostgreSQL 16 · PostGIS 3.4</span>
          <span className="text-emerald-400">120 FPS READY</span>
        </div>
      </aside>

      {/* Mobile Top HUD */}
      <header className="fixed top-0 left-0 right-0 h-14 z-[100] lg:hidden bg-slate-950/95 backdrop-blur-xl border-b border-slate-800/80 flex items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-sky-500 flex items-center justify-center">
            <Activity size={14} className="text-white" />
          </div>
          <span className="text-xs font-black text-white tracking-tight">UrbanPulse</span>
          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            LIVE
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-mono text-slate-400">BEBAN:</span>
            <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${gaugeValue}%`,
                  background: gaugeValue < 60 ? '#38bdf8' : gaugeValue < 85 ? '#f59e0b' : '#ef4444',
                }}
              />
            </div>
            <span className="text-[9px] font-mono font-bold text-white">{Math.round(gaugeValue)}%</span>
          </div>
        </div>
      </header>
    </>
  );
}
