import React, { useEffect, useRef, useState, useCallback } from 'react';
import GlobeLib from 'globe.gl';
import { MapPin, ZoomIn, Globe as GlobeIcon, Sparkles } from 'lucide-react';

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
  { id: 'all',      name: 'Nusantara (Overview)', lat: -2.0,   lng: 118.0,   altitude: 2.1, tag: 'Seluruh Indonesia', activeReports: 2847 },
  { id: 'jkt',      name: 'DKI Jakarta',          lat: -6.2088, lng: 106.8456, altitude: 0.95, tag: 'Prioritas Tinggi',  activeReports: 412 },
  { id: 'sby',      name: 'Surabaya',             lat: -7.2575, lng: 112.7521, altitude: 0.95, tag: 'Pantauan Siaga',    activeReports: 287 },
  { id: 'bdg',      name: 'Bandung',              lat: -6.9175, lng: 107.6191, altitude: 0.95, tag: 'Drainase & Jalan',  activeReports: 245 },
  { id: 'mdn',      name: 'Medan',                lat:  3.5952, lng:  98.6722, altitude: 0.95, tag: 'Penerangan Jalan',  activeReports: 278 },
  { id: 'mks',      name: 'Makassar',             lat: -5.1477, lng: 119.4327, altitude: 0.95, tag: 'Jalur Logistik',    activeReports: 189 },
  { id: 'ikn',      name: 'Nusantara (IKN)',      lat: -0.9700, lng: 116.7000, altitude: 0.95, tag: 'Smart City Pilot',   activeReports: 82 },
];

const CITY_ARCS = [
  { startLat: -6.2088, startLng: 106.8456, endLat: -7.2575, endLng: 112.7521, color: '#38bdf8' },
  { startLat: -7.2575, startLng: 112.7521, endLat: -8.6705, endLng: 115.2126, color: '#22d3ee' },
  { startLat: -6.2088, startLng: 106.8456, endLat:  3.5952, endLng:  98.6722, color: '#0ea5e9' },
  { startLat: -6.2088, startLng: 106.8456, endLat: -5.1477, endLng: 119.4327, color: '#06b6d4' },
  { startLat: -5.1477, startLng: 119.4327, endLat: -0.9700, endLng: 116.7000, color: '#38bdf8' },
  { startLat: -6.2088, startLng: 106.8456, endLat: -0.9700, endLng: 116.7000, color: '#a78bfa' },
  { startLat: -5.1477, startLng: 119.4327, endLat: -2.5489, endLng: 140.7172, color: '#22d3ee' },
];

const CITY_RINGS = [
  { lat: -6.2088, lng: 106.8456, maxR: 2.5, propagationSpeed: 2.2, repeatPeriod: 650 },
  { lat: -7.2575, lng: 112.7521, maxR: 2.0, propagationSpeed: 2.0, repeatPeriod: 800 },
  { lat: -6.9175, lng: 107.6191, maxR: 1.8, propagationSpeed: 1.8, repeatPeriod: 900 },
  { lat:  3.5952, lng:  98.6722, maxR: 1.8, propagationSpeed: 1.8, repeatPeriod: 1000 },
  { lat: -5.1477, lng: 119.4327, maxR: 1.7, propagationSpeed: 1.6, repeatPeriod: 1100 },
  { lat: -0.9700, lng: 116.7000, maxR: 2.2, propagationSpeed: 2.4, repeatPeriod: 700 },
];

export function CinematicHeroGlobe() {
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const globeRef = useRef<any>(null);
  const [activeCity, setActiveCity] = useState<FocusCity>(INDO_CITIES[0]);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const mouseRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number>(0);

  // Focus and trigger camera close up
  const flyToCity = useCallback((city: FocusCity) => {
    setActiveCity(city);
    const globe = globeRef.current;
    if (!globe) return;

    setIsTransitioning(true);
    globe.controls().autoRotate = city.id === 'all';

    globe.pointOfView(
      { lat: city.lat, lng: city.lng, altitude: city.altitude },
      1400
    );

    setTimeout(() => {
      setIsTransitioning(false);
    }, 1400);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const GlobeConstructor = GlobeLib as any;
    const globe = GlobeConstructor()(el)
      .globeImageUrl('/textures/earth-night.jpg')
      .bumpImageUrl('/textures/earth-topology.png')
      .backgroundImageUrl('')
      .atmosphereColor('#38bdf8')
      .atmosphereAltitude(0.22)
      // Arcs
      .arcsData(CITY_ARCS)
      .arcColor('color')
      .arcAltitude(0.24)
      .arcStroke(0.6)
      .arcDashLength(0.4)
      .arcDashGap(0.25)
      .arcDashAnimateTime(1800)
      // Rings
      .ringsData(CITY_RINGS)
      .ringColor(() => '#38bdf8')
      .ringMaxRadius('maxR')
      .ringPropagationSpeed('propagationSpeed')
      .ringRepeatPeriod('repeatPeriod')
      .width(el.clientWidth)
      .height(el.clientHeight);

    globe.controls().autoRotate = true;
    globe.controls().autoRotateSpeed = 0.45;
    globe.controls().enableZoom = false;
    globe.controls().enablePan = false;

    // Initial overview
    globe.pointOfView({ lat: -2.0, lng: 118.0, altitude: 2.1 }, 0);
    globeRef.current = globe;

    // Subtle mouse tilt
    const onMouseMove = (e: MouseEvent) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      mouseRef.current = {
        x: (e.clientX - cx) / cx,
        y: (e.clientY - cy) / cy,
      };
    };
    window.addEventListener('mousemove', onMouseMove);

    let lastX = 0;
    let lastY = 0;
    const animateParallax = () => {
      lastX += (mouseRef.current.x * 4 - lastX) * 0.04;
      lastY += (mouseRef.current.y * 3 - lastY) * 0.04;
      const scene = globe.scene();
      if (scene) {
        scene.rotation.x = lastY * 0.025;
        scene.rotation.y = lastX * 0.025;
      }
      rafRef.current = requestAnimationFrame(animateParallax);
    };
    rafRef.current = requestAnimationFrame(animateParallax);

    const ro = new ResizeObserver(() => {
      globe.width(el.clientWidth).height(el.clientHeight);
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('mousemove', onMouseMove);
      ro.disconnect();
      try {
        globe._destructor?.();
      } catch {
        // cleanup safe
      }
      el.innerHTML = '';
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[520px] sm:min-h-[620px] flex items-center justify-center">
      {/* 3D WebGL Canvas */}
      <div ref={containerRef} className="w-full h-full absolute inset-0" />

      {/* Floating Close-Up Controller Pills */}
      <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="bg-slate-950/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-sky-500/30 text-[11px] font-mono flex items-center gap-2 pointer-events-auto shadow-lg shadow-sky-500/10">
          <span className={`w-2 h-2 rounded-full ${isTransitioning ? 'bg-amber-400 animate-ping' : 'bg-emerald-400 animate-pulse'}`} />
          <span className="text-white font-bold">{activeCity.name}</span>
          <span className="text-slate-500">|</span>
          <span className="text-sky-300 font-bold">{activeCity.activeReports} Laporan Aktif</span>
        </div>

        {/* City Close-Up Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto bg-slate-950/75 backdrop-blur-md p-1.5 rounded-2xl border border-slate-800">
          <span className="text-[10px] font-mono text-slate-400 px-2 flex items-center gap-1">
            <ZoomIn size={12} className="text-sky-400" /> Close-Up:
          </span>
          {INDO_CITIES.map(c => {
            const isSelected = activeCity.id === c.id;
            return (
              <button
                key={c.id}
                onClick={() => flyToCity(c)}
                className={`px-2.5 py-1 rounded-xl text-[10px] font-bold font-mono transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-sky-500 text-white shadow-md shadow-sky-500/30 scale-105'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {c.name.replace(' (Overview)', '').replace('DKI ', '')}
              </button>
            );
          })}
        </div>
      </div>

      {/* Focal Target Reticle overlay during close-up */}
      {activeCity.id !== 'all' && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
          <div className="relative w-48 h-48 rounded-full border border-sky-400/25 animate-pulse flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_12px_#38bdf8]" />
            <div className="absolute -top-6 text-[10px] font-mono text-sky-400 bg-slate-950/80 px-2 py-0.5 rounded border border-sky-400/30">
              TARGET KOTA: {activeCity.name.toUpperCase()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
