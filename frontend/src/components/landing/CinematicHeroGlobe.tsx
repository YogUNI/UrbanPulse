import React, { useEffect, useRef, useState, useCallback } from 'react';
import GlobeLib from 'globe.gl';
import * as THREE from 'three';
import { ZoomIn, Sun, Moon } from 'lucide-react';

export interface FocusCity {
  id: string;
  name: string;
  lat: number;
  lng: number;
  altitude: number;
  tag: string;
  activeReports: number;
}

export const INDO_CITIES: FocusCity[] = [
  { id: 'all', name: 'Nusantara (Overview)', lat: -1.5, lng: 118.0, altitude: 2.15, tag: 'Seluruh Indonesia', activeReports: 2847 },
  { id: 'jkt', name: 'DKI Jakarta', lat: -6.2088, lng: 106.8456, altitude: 0.9, tag: 'Prioritas Tinggi', activeReports: 412 },
  { id: 'sby', name: 'Surabaya', lat: -7.2575, lng: 112.7521, altitude: 0.9, tag: 'Pantauan Siaga', activeReports: 287 },
  { id: 'bdg', name: 'Bandung', lat: -6.9175, lng: 107.6191, altitude: 0.9, tag: 'Drainase & Jalan', activeReports: 245 },
  { id: 'mdn', name: 'Medan', lat: 3.5952, lng: 98.6722, altitude: 0.9, tag: 'Penerangan Jalan', activeReports: 278 },
  { id: 'mks', name: 'Makassar', lat: -5.1477, lng: 119.4327, altitude: 0.9, tag: 'Jalur Logistik', activeReports: 189 },
  { id: 'ikn', name: 'Nusantara (IKN)', lat: -0.9700, lng: 116.7000, altitude: 0.9, tag: 'Smart City Pilot', activeReports: 82 },
];

const CITY_ARCS = [
  { startLat: -6.2088, startLng: 106.8456, endLat: -7.2575, endLng: 112.7521, color: '#38bdf8' },
  { startLat: -7.2575, startLng: 112.7521, endLat: -8.6705, endLng: 115.2126, color: '#22d3ee' },
  { startLat: -6.2088, startLng: 106.8456, endLat: 3.5952, endLng: 98.6722, color: '#0ea5e9' },
  { startLat: -6.2088, startLng: 106.8456, endLat: -5.1477, endLng: 119.4327, color: '#06b6d4' },
  { startLat: -5.1477, startLng: 119.4327, endLat: -0.9700, endLng: 116.7000, color: '#38bdf8' },
  { startLat: -6.2088, startLng: 106.8456, endLat: -0.9700, endLng: 116.7000, color: '#a78bfa' },
  { startLat: -5.1477, startLng: 119.4327, endLat: -2.5489, endLng: 140.7172, color: '#22d3ee' },
];

const CITY_RINGS = [
  { lat: -6.2088, lng: 106.8456, maxR: 2.8, propagationSpeed: 2.2, repeatPeriod: 650 },
  { lat: -7.2575, lng: 112.7521, maxR: 2.2, propagationSpeed: 2.0, repeatPeriod: 800 },
  { lat: -6.9175, lng: 107.6191, maxR: 2.0, propagationSpeed: 1.8, repeatPeriod: 900 },
  { lat: 3.5952, lng: 98.6722, maxR: 2.0, propagationSpeed: 1.8, repeatPeriod: 1000 },
  { lat: -5.1477, lng: 119.4327, maxR: 1.8, propagationSpeed: 1.6, repeatPeriod: 1100 },
  { lat: -0.9700, lng: 116.7000, maxR: 2.4, propagationSpeed: 2.4, repeatPeriod: 700 },
];

export function CinematicHeroGlobe() {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const globeRef = useRef<any>(null);
  const [activeCity, setActiveCity] = useState<FocusCity>(INDO_CITIES[0]);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isDayMode, setIsDayMode] = useState(true);

  // Camera close up to specific city
  const flyToCity = useCallback((city: FocusCity) => {
    setActiveCity(city);
    const globe = globeRef.current;
    if (!globe) return;

    setIsTransitioning(true);
    try {
      if (globe.controls?.()) {
        globe.controls().autoRotate = city.id === 'all';
      }
      if (typeof globe.pointOfView === 'function') {
        globe.pointOfView(
          { lat: city.lat, lng: city.lng, altitude: city.altitude },
          1200
        );
      }
    } catch (e) {
      console.warn('flyToCity error:', e);
    }

    setTimeout(() => {
      setIsTransitioning(false);
    }, 1200);
  }, []);

  // Toggle Day / Night texture
  const toggleLightingMode = () => {
    const next = !isDayMode;
    setIsDayMode(next);
    const globe = globeRef.current;
    if (!globe) return;
    try {
      if (typeof globe.globeImageUrl === 'function') {
        globe.globeImageUrl(next ? '/textures/earth-blue-marble.jpg' : '/textures/earth-night.jpg');
      }
    } catch (e) {
      console.warn('toggleLightingMode error:', e);
    }
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let globe: any;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const GlobeConstructor = (typeof GlobeLib === 'function' ? GlobeLib : (GlobeLib as any)?.default || GlobeLib);
      try {
        globe = GlobeConstructor()(el);
      } catch {
        globe = new (GlobeConstructor as any)(el);
      }

      globe
        .globeImageUrl('/textures/earth-blue-marble.jpg')
        .bumpImageUrl('/textures/earth-topology.png')
        .backgroundImageUrl('/textures/night-sky.png')
        .atmosphereColor('#38bdf8')
        .atmosphereAltitude(0.28)
        .arcsData(CITY_ARCS)
        .arcColor('color')
        .arcAltitude(0.25)
        .arcStroke(0.6)
        .arcDashLength(0.4)
        .arcDashGap(0.25)
        .arcDashAnimateTime(1800)
        .ringsData(CITY_RINGS)
        .ringColor(() => '#38bdf8')
        .ringMaxRadius('maxR')
        .ringPropagationSpeed('propagationSpeed')
        .ringRepeatPeriod('repeatPeriod')
        .width(el.clientWidth || 600)
        .height(el.clientHeight || 600);

      const renderer = globe.renderer?.();
      if (renderer) {
        renderer.powerPreference = 'high-performance';
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
      }

      const scene = globe.scene?.();
      if (scene) {
        const ambientLight = new THREE.AmbientLight(0xffffff, 1.4);
        scene.add(ambientLight);

        const sunLight = new THREE.DirectionalLight(0xffffff, 1.8);
        sunLight.position.set(160, 100, 160);
        scene.add(sunLight);
      }

      if (globe.controls?.()) {
        globe.controls().autoRotate = true;
        globe.controls().autoRotateSpeed = 0.5;
        globe.controls().enableZoom = false;
        globe.controls().enablePan = false;
      }

      if (typeof globe.pointOfView === 'function') {
        globe.pointOfView({ lat: -1.5, lng: 118.0, altitude: 2.15 }, 0);
      }
      globeRef.current = globe;
    } catch (err) {
      console.warn('CinematicHeroGlobe WebGL init error, continuing cleanly:', err);
      return;
    }

    const ro = new ResizeObserver(() => {
      if (globeRef.current && el) {
        try {
          globeRef.current.width(el.clientWidth).height(el.clientHeight);
        } catch {
          // ignore resize errors
        }
      }
    });
    ro.observe(el);

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!globeRef.current) return;
        const g = globeRef.current;
        try {
          if (entry.isIntersecting) {
            if (typeof g.resumeAnimation === 'function') g.resumeAnimation();
            if (g.controls?.()) g.controls().autoRotate = true;
          } else {
            if (typeof g.pauseAnimation === 'function') g.pauseAnimation();
            if (g.controls?.()) g.controls().autoRotate = false;
          }
        } catch {
          // ignore
        }
      },
      { threshold: 0.05 }
    );
    io.observe(el);

    return () => {
      ro.disconnect();
      io.disconnect();
      try {
        globe?._destructor?.();
      } catch {
        // cleanup safe
      }
      if (el) el.innerHTML = '';
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[560px] sm:min-h-[640px] flex items-center justify-center select-none">
      {/* 3D WebGL Canvas */}
      <div
        ref={containerRef}
        className="w-full h-full absolute inset-0"
        style={{ willChange: 'transform', transform: 'translateZ(0)' }}
      />

      {/* Floating HUD Controller Pills */}
      <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        {/* Active City & Day/Night Mode */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="bg-slate-950/85 px-3.5 py-1.5 rounded-full border border-sky-500/40 text-[11px] font-mono flex items-center gap-2 shadow-lg shadow-black/60">
            <span className={`w-2 h-2 rounded-full ${isTransitioning ? 'bg-amber-400 animate-ping' : 'bg-emerald-400 animate-pulse'}`} />
            <span className="text-white font-bold">{activeCity.name}</span>
            <span className="text-slate-500">|</span>
            <span className="text-sky-300 font-bold">{activeCity.activeReports} Laporan Aktif</span>
          </div>

          <button
            type="button"
            onClick={toggleLightingMode}
            className="bg-slate-950/85 px-3 py-1.5 rounded-full border border-slate-700 hover:border-sky-400 text-[11px] font-mono text-slate-300 hover:text-white flex items-center gap-1.5 transition cursor-pointer shadow-lg"
          >
            {isDayMode ? (
              <>
                <Sun size={12} className="text-amber-400" />
                <span>Siang (Terang)</span>
              </>
            ) : (
              <>
                <Moon size={12} className="text-indigo-400" />
                <span>Malam (Lampu)</span>
              </>
            )}
          </button>
        </div>

        {/* City Close-Up Selector Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800 shadow-xl">
          <span className="text-[10px] font-mono text-slate-400 px-2 flex items-center gap-1">
            <ZoomIn size={12} className="text-sky-400" /> Zoom Kota:
          </span>
          {INDO_CITIES.map(c => {
            const isSelected = activeCity.id === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => flyToCity(c)}
                className={`px-2.5 py-1 rounded-xl text-[10px] font-bold font-mono transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-sky-500 text-white shadow-md shadow-sky-500/40 scale-105'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {c.name.replace(' (Overview)', '').replace('DKI ', '')}
              </button>
            );
          })}
        </div>
      </div>

      {/* Target Reticle Overlay During Zoom */}
      {activeCity.id !== 'all' && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
          <div className="relative w-44 h-44 rounded-full border border-sky-400/40 animate-pulse flex items-center justify-center shadow-[0_0_30px_rgba(56,189,248,0.2)]">
            <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_14px_#38bdf8]" />
            <div className="absolute -top-7 text-[10px] font-mono text-sky-400 bg-slate-950/90 px-2.5 py-0.5 rounded border border-sky-400/40 shadow-lg">
              FOKUS KOTA: {activeCity.name.toUpperCase()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default CinematicHeroGlobe;
