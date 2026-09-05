import React, { useEffect, useRef, useState } from 'react';
import GlobeLib from 'globe.gl';

export interface HotspotCity {
  lat: number;
  lng: number;
  label: string;
  intensity: number;
  reports: number;
  clusterId: number;
}

export const INDONESIA_HOTSPOTS: HotspotCity[] = [
  { lat: -6.2088, lng: 106.8456, label: 'DKI Jakarta', intensity: 0.95, reports: 412, clusterId: 1 },
  { lat: -6.3012, lng: 106.6894, label: 'Tangerang', intensity: 0.88, reports: 334, clusterId: 1 },
  { lat: -6.2383, lng: 106.9756, label: 'Bekasi', intensity: 0.81, reports: 289, clusterId: 1 },
  { lat: -6.5971, lng: 106.8060, label: 'Bogor', intensity: 0.72, reports: 194, clusterId: 1 },
  { lat: -6.4025, lng: 106.7942, label: 'Depok', intensity: 0.69, reports: 182, clusterId: 1 },
  { lat: -6.9175, lng: 107.6191, label: 'Bandung', intensity: 0.76, reports: 245, clusterId: 2 },
  { lat: -7.2575, lng: 112.7521, label: 'Surabaya', intensity: 0.85, reports: 312, clusterId: 3 },
  { lat: -6.9667, lng: 110.4167, label: 'Semarang', intensity: 0.64, reports: 156, clusterId: 4 },
  { lat: -7.7956, lng: 110.3695, label: 'Yogyakarta', intensity: 0.58, reports: 139, clusterId: 5 },
  { lat: -8.6705, lng: 115.2126, label: 'Denpasar Bali', intensity: 0.52, reports: 118, clusterId: 6 },
  { lat: 3.5952, lng: 98.6722, label: 'Medan', intensity: 0.83, reports: 278, clusterId: 7 },
  { lat: -0.9471, lng: 100.4172, label: 'Padang', intensity: 0.44, reports: 94, clusterId: 8 },
  { lat: -2.9761, lng: 104.7754, label: 'Palembang', intensity: 0.61, reports: 147, clusterId: 9 },
  { lat: -5.1477, lng: 119.4327, label: 'Makassar', intensity: 0.68, reports: 189, clusterId: 10 },
  { lat: -0.5022, lng: 117.1536, label: 'Samarinda (IKN)', intensity: 0.49, reports: 112, clusterId: 11 },
  { lat: 1.4748, lng: 124.8421, label: 'Manado', intensity: 0.39, reports: 78, clusterId: 12 },
  { lat: -2.5489, lng: 140.7172, label: 'Jayapura', intensity: 0.32, reports: 56, clusterId: 13 },
];

interface DbscanGlobeProps {
  active: boolean;
  onIgniteComplete?: () => void;
}

export function DbscanGlobe({ active, onIgniteComplete }: DbscanGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const globeInstanceRef = useRef<any>(null);
  const [phase, setPhase] = useState<'dormant' | 'gathering' | 'ignited'>('dormant');
  const [selectedHotspot, setSelectedHotspot] = useState<HotspotCity | null>(null);
  const callbackFiredRef = useRef(false);

  // Trigger phase sequence when active
  useEffect(() => {
    if (!active) return;
    if (phase === 'dormant') {
      const t1 = setTimeout(() => setPhase('gathering'), 300);
      const t2 = setTimeout(() => {
        setPhase('ignited');
        if (!callbackFiredRef.current) {
          callbackFiredRef.current = true;
          onIgniteComplete?.();
        }
      }, 1400);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [active, phase, onIgniteComplete]);

  // Init globe.gl
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const GlobeConstructor = GlobeLib as any;
    const globe = GlobeConstructor()(el)
      .globeImageUrl('//unpkg.com/three-globe/example/img/earth-night.jpg')
      .bumpImageUrl('//unpkg.com/three-globe/example/img/earth-topology.png')
      .backgroundImageUrl('')
      .atmosphereColor('#38bdf8')
      .atmosphereAltitude(0.18)
      .width(el.clientWidth)
      .height(el.clientHeight);

    globe.controls().autoRotate = true;
    globe.controls().autoRotateSpeed = 0.6;
    globe.controls().enableZoom = true;
    globe.controls().minDistance = 140;
    globe.controls().maxDistance = 420;

    // Focus on Nusantara archipelago
    globe.pointOfView({ lat: -1.5, lng: 118, altitude: 1.85 }, 0);
    globeInstanceRef.current = globe;

    const ro = new ResizeObserver(() => {
      globe.width(el.clientWidth).height(el.clientHeight);
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      try {
        globe._destructor?.();
      } catch {
        // cleanup safe
      }
      el.innerHTML = '';
    };
  }, []);

  // Update Globe data when phase changes
  useEffect(() => {
    const globe = globeInstanceRef.current;
    if (!globe) return;

    if (phase === 'dormant') {
      globe.pointsData([]).ringsData([]).arcsData([]);
      return;
    }

    // Points
    const points = INDONESIA_HOTSPOTS.map(c => {
      const isIgnited = phase === 'ignited';
      return {
        ...c,
        alt: isIgnited ? 0.02 + c.intensity * 0.08 : 0.01,
        radius: isIgnited ? 0.4 + c.intensity * 0.9 : 0.25,
        color: !isIgnited
          ? '#94a3b8'
          : c.intensity > 0.8
          ? '#ef4444'
          : c.intensity > 0.65
          ? '#f97316'
          : c.intensity > 0.5
          ? '#f59e0b'
          : '#38bdf8',
      };
    });

    globe
      .pointsData(points)
      .pointAltitude('alt')
      .pointRadius('radius')
      .pointColor('color')
      .onPointClick((point: HotspotCity) => {
        setSelectedHotspot(point);
        globe.pointOfView({ lat: point.lat, lng: point.lng, altitude: 1.2 }, 800);
      });

    // Rings on Ignited
    if (phase === 'ignited') {
      const rings = INDONESIA_HOTSPOTS.filter(c => c.intensity > 0.5).map(c => ({
        lat: c.lat,
        lng: c.lng,
        maxR: 1.2 + c.intensity * 1.8,
        propagationSpeed: 1.8,
        repeatPeriod: 600 + (1 - c.intensity) * 700,
        color: () =>
          c.intensity > 0.8
            ? '#ef4444'
            : c.intensity > 0.65
            ? '#f97316'
            : '#38bdf8',
      }));

      globe
        .ringsData(rings)
        .ringColor('color')
        .ringMaxRadius('maxR')
        .ringPropagationSpeed('propagationSpeed')
        .ringRepeatPeriod('repeatPeriod');

      // Cluster Mesh Arcs
      const arcs = [
        { startLat: -6.2088, startLng: 106.8456, endLat: -6.3012, endLng: 106.6894, color: '#f87171' },
        { startLat: -6.2088, startLng: 106.8456, endLat: -6.2383, endLng: 106.9756, color: '#f87171' },
        { startLat: -6.2088, startLng: 106.8456, endLat: -6.9175, endLng: 107.6191, color: '#fb923c' },
        { startLat: -6.9175, startLng: 107.6191, endLat: -7.2575, endLng: 112.7521, color: '#facc15' },
        { startLat: -7.2575, startLng: 112.7521, endLat: -8.6705, endLng: 115.2126, color: '#38bdf8' },
        { startLat: -6.2088, startLng: 106.8456, endLat: 3.5952, endLng: 98.6722, color: '#f87171' },
        { startLat: -6.2088, startLng: 106.8456, endLat: -5.1477, endLng: 119.4327, color: '#38bdf8' },
        { startLat: -5.1477, startLng: 119.4327, endLat: -0.5022, endLng: 117.1536, color: '#22d3ee' },
      ];

      globe
        .arcsData(arcs)
        .arcColor('color')
        .arcAltitude(0.25)
        .arcStroke(0.6)
        .arcDashLength(0.4)
        .arcDashGap(0.2)
        .arcDashAnimateTime(1800);
    }
  }, [phase]);

  return (
    <div className="relative w-full h-full min-h-[480px] lg:min-h-[580px] rounded-2xl overflow-hidden border border-slate-800/80 bg-slate-950/60 shadow-2xl">
      {/* Three.js Globe Container */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top HUD Overlay */}
      <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between pointer-events-none">
        <div className="bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800/80 text-[10px] font-mono flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              phase === 'ignited'
                ? 'bg-rose-500 animate-ping'
                : phase === 'gathering'
                ? 'bg-amber-400 animate-pulse'
                : 'bg-slate-600'
            }`}
          />
          <span className="text-slate-300 font-bold">
            {phase === 'ignited'
              ? 'DBSCAN CLUSTERING: AKTIF (13 KLASTER DETEKSI)'
              : phase === 'gathering'
              ? 'MEMINDAI DENSITY MATRIX...'
              : 'STANDBY: SIAPKAN ANALISIS KLASTER'}
          </span>
        </div>

        <div className="bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800/80 text-[9px] font-mono text-slate-400 hidden sm:block">
          eps=0.0005 · min_samples=3 · metric=haversine
        </div>
      </div>

      {/* Hotspot detail card if clicked */}
      {selectedHotspot && (
        <div className="absolute bottom-4 left-4 z-20 bg-slate-900/90 backdrop-blur-xl border border-sky-500/40 rounded-xl p-3.5 shadow-xl max-w-xs animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] font-mono font-bold text-sky-400 uppercase">
              Klaster #{selectedHotspot.clusterId}
            </span>
            <button
              onClick={() => setSelectedHotspot(null)}
              className="text-[10px] text-slate-400 hover:text-white cursor-pointer px-1"
            >
              ✕
            </button>
          </div>
          <div className="text-sm font-black text-white">{selectedHotspot.label}</div>
          <div className="text-[10px] font-mono text-amber-300 mt-0.5">
            {selectedHotspot.reports} Laporan Terkumpul
          </div>
          <div className="text-[9px] text-slate-400 mt-1 leading-relaxed">
            Kepadatan laporan melebihi ambang batas wilayah. Tiket prioritas tinggi telah otomatis
            diteruskan ke dinas teknis setempat.
          </div>
        </div>
      )}

      {/* Bottom Status Legend */}
      <div className="absolute bottom-4 right-4 z-10 pointer-events-none hidden md:flex items-center gap-3 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-800/80 text-[9px] font-mono text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-500" /> Kritis (&gt;300)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-orange-500" /> Tinggi (150-300)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-400" /> Sedang (100-150)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-sky-400" /> Terpantau
        </span>
      </div>
    </div>
  );
}
