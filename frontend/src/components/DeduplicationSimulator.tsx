import React, { useState, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Circle, useMapEvents, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default icon URLs without TS PNG imports
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DEDUP_RADIUS_M = 50;

const primaryIcon = L.divIcon({
  className: '',
  html: `<div style="width:16px;height:16px;border-radius:50%;background:#38bdf8;border:2px solid #0ea5e9;box-shadow:0 0 12px #38bdf8aa;"></div>`,
  iconSize: [16, 16], iconAnchor: [8, 8],
});
const secondaryIcon = L.divIcon({
  className: '',
  html: `<div style="width:16px;height:16px;border-radius:50%;background:#f59e0b;border:2px solid #d97706;box-shadow:0 0 12px #f59e0baa;"></div>`,
  iconSize: [16, 16], iconAnchor: [8, 8],
});
const mergedIcon = L.divIcon({
  className: '',
  html: `<div style="width:20px;height:20px;border-radius:50%;background:#22c55e;border:2px solid #16a34a;box-shadow:0 0 20px #22c55ecc;"></div>`,
  iconSize: [20, 20], iconAnchor: [10, 10],
});

interface LatLng { lat: number; lng: number; }

function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const chord = sinDLat * sinDLat + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * sinDLng * sinDLng;
  return R * 2 * Math.atan2(Math.sqrt(chord), Math.sqrt(1 - chord));
}

function ClickHandler({ onMapClick }: { onMapClick: (latlng: LatLng) => void }) {
  useMapEvents({ click: (e) => onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

type SimState = 'idle' | 'first_placed' | 'merged' | 'separate';

export function DeduplicationSimulator() {
  const [state, setState] = useState<SimState>('idle');
  const [pinA, setPinA] = useState<LatLng | null>(null);
  const [pinB, setPinB] = useState<LatLng | null>(null);
  const [mergedPoint, setMergedPoint] = useState<LatLng | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const mergeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMapClick = useCallback((latlng: LatLng) => {
    if (state === 'idle' || state === 'merged' || state === 'separate') {
      setPinA(latlng); setPinB(null); setMergedPoint(null); setDistance(null);
      setState('first_placed');
    } else if (state === 'first_placed' && pinA) {
      const dist = haversineMeters(pinA, latlng);
      setDistance(dist);
      if (dist <= DEDUP_RADIUS_M) {
        const mid = { lat: (pinA.lat + latlng.lat) / 2, lng: (pinA.lng + latlng.lng) / 2 };
        setPinB(latlng);
        setState('merged');
        if (mergeTimerRef.current) clearTimeout(mergeTimerRef.current);
        mergeTimerRef.current = setTimeout(() => setMergedPoint(mid), 400);
      } else {
        setPinB(latlng);
        setState('separate');
      }
    }
  }, [state, pinA]);

  const reset = () => {
    setPinA(null); setPinB(null); setMergedPoint(null);
    setDistance(null); setState('idle');
    if (mergeTimerRef.current) clearTimeout(mergeTimerRef.current);
  };

  const statusConfig: Record<SimState, { text: string; color: string; dot: string }> = {
    idle:         { text: 'Klik peta untuk menempatkan laporan pertama', color: 'text-sky-400', dot: 'bg-sky-400' },
    first_placed: { text: 'Laporan ① tertera — klik lagi untuk laporan kedua', color: 'text-amber-400', dot: 'bg-amber-400' },
    merged:       { text: `✅ Tergabung! Jarak ${distance?.toFixed(1) ?? 0}m ≤ 50m → 1 tiket PostGIS`, color: 'text-emerald-400', dot: 'bg-emerald-400' },
    separate:     { text: `⚠ Terpisah — jarak ${distance?.toFixed(1) ?? 0}m > 50m → 2 tiket berbeda`, color: 'text-rose-400', dot: 'bg-rose-400' },
  };
  const { text, color, dot } = statusConfig[state];

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-sky-500/20 bg-slate-900/80">
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-800/80 border-b border-slate-700/50">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${dot} animate-pulse`} />
          <span className={`text-xs font-mono ${color}`}>{text}</span>
        </div>
        <button onClick={reset} className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 transition cursor-pointer">
          Reset
        </button>
      </div>
      <div className="h-64 md:h-80 relative" style={{ zIndex: 0 }}>
        <MapContainer center={[-6.2088, 106.8456]} zoom={16} style={{ height: '100%', width: '100%' }} zoomControl attributionControl={false}>
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <ClickHandler onMapClick={handleMapClick} />
          {pinA && state !== 'merged' && (
            <>
              <Marker position={[pinA.lat, pinA.lng]} icon={primaryIcon}>
                <Popup><span className="text-xs font-mono">Laporan ① (Asli)</span></Popup>
              </Marker>
              <Circle center={[pinA.lat, pinA.lng]} radius={DEDUP_RADIUS_M}
                pathOptions={{ color: '#38bdf8', fillColor: '#38bdf8', fillOpacity: 0.12, weight: 1.5, dashArray: '4 4' }} />
            </>
          )}
          {pinB && state === 'separate' && (
            <>
              <Marker position={[pinB.lat, pinB.lng]} icon={secondaryIcon}>
                <Popup><span className="text-xs font-mono">Laporan ② (Terpisah)</span></Popup>
              </Marker>
              <Circle center={[pinB.lat, pinB.lng]} radius={DEDUP_RADIUS_M}
                pathOptions={{ color: '#f59e0b', fillColor: '#f59e0b', fillOpacity: 0.10, weight: 1.5, dashArray: '4 4' }} />
            </>
          )}
          {mergedPoint && state === 'merged' && (
            <Marker position={[mergedPoint.lat, mergedPoint.lng]} icon={mergedIcon}>
              <Popup><span className="text-xs font-mono text-emerald-600 font-bold">✅ Laporan Tergabung (PostGIS)</span></Popup>
            </Marker>
          )}
        </MapContainer>
        {state === 'merged' && mergedPoint && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center" style={{ zIndex: 900 }}>
            <div className="bg-emerald-500/90 backdrop-blur text-white text-sm font-bold px-5 py-2.5 rounded-full shadow-lg shadow-emerald-500/40 animate-bounce">
              Laporan Tergabung! 🎯
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4 px-4 py-2.5 bg-slate-900/60 text-[10px] font-mono text-slate-400 border-t border-slate-700/40">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" /> Laporan ① + Buffer 50m</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> Laporan ②</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> Tiket Gabungan</span>
        <span className="ml-auto text-slate-500 hidden md:inline">PostGIS ST_DWithin(geom_a, geom_b, 50)</span>
      </div>
    </div>
  );
}
