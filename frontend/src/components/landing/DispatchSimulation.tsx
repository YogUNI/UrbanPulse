import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Truck, Navigation, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';

const ROUTE_COORDS: [number, number][] = [
  [-6.2088, 106.8456], // Pos Dishub/PU
  [-6.2045, 106.8390],
  [-6.1982, 106.8315],
  [-6.1915, 106.8270],
  [-6.1865, 106.8225],
  [-6.1820, 106.8180], // Target: Lokasi Laporan
];

const TARGET_POINT: [number, number] = [-6.1820, 106.8180];

interface DispatchSimulationProps {
  active: boolean;
  onDispatchComplete?: () => void;
}

export function DispatchSimulation({ active, onDispatchComplete }: DispatchSimulationProps) {
  const [progress, setProgress] = useState(0);
  const [etaSeconds, setEtaSeconds] = useState(900); // 15 mins
  const [status, setStatus] = useState<'menuju_lokasi' | 'tiba_di_lokasi'>('menuju_lokasi');
  const completionTriggered = useRef(false);

  // Restart / Reset
  const resetDispatch = () => {
    setProgress(0);
    setEtaSeconds(900);
    setStatus('menuju_lokasi');
    completionTriggered.current = false;
  };

  useEffect(() => {
    if (!active) return;
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setStatus('tiba_di_lokasi');
          if (!completionTriggered.current) {
            completionTriggered.current = true;
            onDispatchComplete?.();
          }
          return 100;
        }
        return prev + 1.5;
      });

      setEtaSeconds(prev => Math.max(0, prev - 14));
    }, 120);

    return () => clearInterval(interval);
  }, [active, onDispatchComplete]);

  // Compute interpolated car position
  const carPosition = useMemo(() => {
    const totalSegments = ROUTE_COORDS.length - 1;
    const progressPerSegment = 100 / totalSegments;
    const currentSegmentIndex = Math.min(
      Math.floor(progress / progressPerSegment),
      totalSegments - 1
    );
    const segmentProgress =
      (progress - currentSegmentIndex * progressPerSegment) / progressPerSegment;

    const p1 = ROUTE_COORDS[currentSegmentIndex];
    const p2 = ROUTE_COORDS[currentSegmentIndex + 1];

    const lat = p1[0] + (p2[0] - p1[0]) * segmentProgress;
    const lng = p1[1] + (p2[1] - p1[1]) * segmentProgress;
    return [lat, lng] as [number, number];
  }, [progress]);

  const officerIcon = useMemo(
    () =>
      L.divIcon({
        className: '',
        html: `
          <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
            <div style="position:absolute;inset:0;background:rgba(167,139,250,0.3);border-radius:50%;animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></div>
            <div style="width:24px;height:24px;background:#7c3aed;border:2.5px solid #c4b5fd;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 0 16px rgba(124,58,237,0.8);">
              <span style="font-size:12px;">🚜</span>
            </div>
          </div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    []
  );

  const targetIcon = useMemo(
    () =>
      L.divIcon({
        className: '',
        html: `
          <div style="width:22px;height:22px;background:#ef4444;border:3px solid #fecaca;border-radius:50%;box-shadow:0 0 16px rgba(239,68,68,0.9);display:flex;align-items:center;justify-content:center;">
            <div style="width:6px;height:6px;background:white;border-radius:50%;"></div>
          </div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      }),
    []
  );

  const formatEta = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins}m ${s < 10 ? '0' : ''}${s}s`;
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-800/90 bg-slate-950/80 shadow-2xl">
      {/* Simulation Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900/90 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="w-2.5 h-2.5 rounded-full bg-violet-400 animate-pulse" />
          <span className="text-xs font-mono font-bold text-white">
            Unit Patroli Lapangan #TR-08
          </span>
          <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30 hidden sm:inline">
            Dinas Sumber Daya Air &amp; Bina Marga
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={resetDispatch}
            className="flex items-center gap-1 text-[10px] font-mono text-slate-400 hover:text-white px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 transition cursor-pointer"
          >
            <RotateCcw size={11} /> Ulangi Rute
          </button>
        </div>
      </div>

      {/* Map View */}
      <div className="h-72 md:h-80 relative" style={{ zIndex: 0 }}>
        <MapContainer
          center={[-6.195, 106.832]}
          zoom={14}
          style={{ height: '100%', width: '100%', background: '#020617' }}
          attributionControl={false}
          zoomControl={false}
        >
          <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />

          {/* Full Planned Route */}
          <Polyline
            positions={ROUTE_COORDS}
            pathOptions={{ color: '#475569', weight: 4, opacity: 0.4, dashArray: '4 4' }}
          />

          {/* Traveled Route */}
          <Polyline
            positions={[...ROUTE_COORDS.slice(0, Math.floor((progress / 100) * ROUTE_COORDS.length)), carPosition]}
            pathOptions={{ color: '#a78bfa', weight: 4, opacity: 0.9 }}
          />

          {/* Moving Vehicle */}
          <Marker position={carPosition} icon={officerIcon}>
            <Popup>
              <div className="text-xs font-mono p-1">
                <strong>Petugas #TR-08</strong>
                <div>Kecepatan: 38 km/jam</div>
              </div>
            </Popup>
          </Marker>

          {/* Target Incident */}
          <Marker position={TARGET_POINT} icon={targetIcon}>
            <Popup>
              <div className="text-xs font-mono p-1">
                <strong className="text-rose-600">Lokasi Tiket #7291</strong>
                <div>Jalan Ambles / Drainase Rusak</div>
              </div>
            </Popup>
          </Marker>
        </MapContainer>

        {/* Floating Telemetry Box over map */}
        <div className="absolute top-3 left-3 z-[800] bg-slate-950/85 backdrop-blur-md rounded-xl p-3 border border-slate-800/80 max-w-[210px] pointer-events-none">
          <div className="text-[9px] font-mono text-slate-400 uppercase tracking-wider mb-1">
            Status Perjalanan
          </div>
          <div className="text-xs font-bold text-white flex items-center gap-1.5">
            {status === 'menuju_lokasi' ? (
              <>
                <Navigation size={12} className="text-violet-400 animate-spin" />
                <span>Meluncur ke Titik</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={12} className="text-emerald-400" />
                <span className="text-emerald-300">Tiba di Titik Kerja</span>
              </>
            )}
          </div>
          <div className="mt-2 text-[10px] font-mono text-slate-300 flex justify-between">
            <span>Estimasi Tiba:</span>
            <strong className="text-violet-400">{formatEta(etaSeconds)}</strong>
          </div>
          <div className="text-[9px] font-mono text-slate-400 flex justify-between mt-0.5">
            <span>Jarak Tempuh:</span>
            <span>{(progress * 0.038).toFixed(1)} / 3.8 km</span>
          </div>
        </div>

        {/* Completion Toast Notification */}
        {status === 'tiba_di_lokasi' && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-[900]">
            <div className="bg-emerald-500/95 backdrop-blur text-white text-xs font-bold px-5 py-2.5 rounded-full shadow-2xl shadow-emerald-500/50 flex items-center gap-2 animate-bounce">
              <CheckCircle2 size={15} />
              Petugas Tiba! Mulai Perbaikan Lapangan
            </div>
          </div>
        )}
      </div>

      {/* Progress Track & Details */}
      <div className="px-4 py-3 bg-slate-900/60 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center justify-between text-[10px] font-mono mb-1.5 text-slate-400">
            <span>Progres Rute GPS</span>
            <span className="font-bold text-white">{Math.round(progress)}%</span>
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-600 to-indigo-400 rounded-full transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400 self-end sm:self-auto">
          <span className="flex items-center gap-1 text-slate-300">
            <Truck size={12} className="text-violet-400" /> Mobil Derek / Tim Reaksi Cepat
          </span>
        </div>
      </div>
    </div>
  );
}
