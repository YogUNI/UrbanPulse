import React, { useEffect, useRef, useState, useMemo } from 'react';
import Globe, { GlobeInstance } from 'globe.gl';
import * as THREE from 'three';
import { Report, ReportStatus, HotspotCluster } from '../types';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  Navigation,
  Loader2,
  MessageSquare,
  Flame,
  X,
  Plus,
  Minus,
  RotateCw,
  ThumbsUp,
  Activity,
  MapPin,
  TrendingUp,
  Map as MapIcon,
  Globe as GlobeIcon
} from 'lucide-react';
import { BeforeAfterGallery } from './BeforeAfterGallery';

// ─── Status Palette ──────────────────────────────────────────────────────────
export const getStatusColor = (status: ReportStatus): string => {
  switch (status) {
    case 'pending':      return '#ef4444';
    case 'under_review': return '#f59e0b';
    case 'verified':     return '#3b82f6';
    case 'in_progress':  return '#8b5cf6';
    case 'resolved':     return '#10b981';
    case 'rejected':     return '#6b7280';
    default:             return '#9ca3af';
  }
};

export const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  under_review: 'Dalam Tinjauan',
  verified: 'Terverifikasi',
  in_progress: 'Dikerjakan',
  resolved: 'Selesai',
  rejected: 'Ditolak',
};

// ─── Procedural Texture Generators (Zero-latency fallback & aesthetic) ──────
function createProceduralTexture(theme: 'pearl' | 'cyber'): string {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const isPearl = theme === 'pearl';

  // Base background
  if (isPearl) {
    // Elegant off-white / light pearl gradient
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.5, '#eef2f6');
    grad.addColorStop(1, '#f1f5f9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    // Cyber deep navy
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#040814');
    grad.addColorStop(0.5, '#0a1128');
    grad.addColorStop(1, '#050a18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Graticule: Longitude lines (every 15 degrees)
  ctx.lineWidth = isPearl ? 1 : 0.8;
  ctx.strokeStyle = isPearl ? 'rgba(148, 163, 184, 0.22)' : 'rgba(56, 189, 248, 0.16)';
  for (let x = 0; x <= canvas.width; x += canvas.width / 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  // Graticule: Latitude lines (every 15 degrees)
  for (let y = 0; y <= canvas.height; y += canvas.height / 12) {
    const isEquator = Math.abs(y - canvas.height / 2) < 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.strokeStyle = isEquator
      ? (isPearl ? 'rgba(99, 102, 241, 0.5)' : 'rgba(96, 165, 250, 0.55)')
      : (isPearl ? 'rgba(148, 163, 184, 0.18)' : 'rgba(56, 189, 248, 0.12)');
    ctx.lineWidth = isEquator ? 2 : 1;
    ctx.stroke();
  }

  // Subtle dot matrix grid across globe
  ctx.fillStyle = isPearl ? 'rgba(100, 116, 139, 0.18)' : 'rgba(56, 189, 248, 0.22)';
  const stepX = canvas.width / 96;
  const stepY = canvas.height / 48;
  for (let x = 0; x < canvas.width; x += stepX) {
    for (let y = 0; y < canvas.height; y += stepY) {
      ctx.beginPath();
      ctx.arc(x, y, isPearl ? 1.2 : 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return canvas.toDataURL('image/png');
}

// ─── Component Props ────────────────────────────────────────────────────────
export interface GlobeMapProps {
  reports: Report[];
  onSelectReport?: (report: Report) => void;
  pickerMode?: boolean;
  selectedCoord?: { lat: number; lng: number } | null;
  onCoordSelect?: (coord: { lat: number; lng: number }) => void;
  onRefreshReports?: () => void;
  onOpenDiscussion?: (report: Report) => void;
  onSwitchTo2D?: () => void;
}

export const GlobeMap: React.FC<GlobeMapProps> = ({
  reports,
  onSelectReport,
  pickerMode = false,
  selectedCoord,
  onCoordSelect,
  onRefreshReports,
  onOpenDiscussion,
  onSwitchTo2D,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeInstance | null>(null);
  const { showToast } = useToast();

  // Settings / Visual states
  const [theme, setTheme] = useState<'pearl' | 'cyber'>('pearl');
  const [autoRotate, setAutoRotate] = useState(true);
  const [showArcs, setShowArcs] = useState(true);
  const [showHotspots, setShowHotspots] = useState(false);
  const [loadingHotspots, setLoadingHotspots] = useState(false);
  const [hotspots, setHotspots] = useState<HotspotCluster[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [activeReport, setActiveReport] = useState<Report | null>(null);
  const [statsExpanded, setStatsExpanded] = useState(true);

  // Default coordinate: Jakarta / Indonesia center
  const DEFAULT_LAT = -6.2088;
  const DEFAULT_LNG = 106.8456;

  // ─── Fetch DBSCAN Hotspots ────────────────────────────────────────────────
  useEffect(() => {
    if (showHotspots && hotspots.length === 0) {
      setLoadingHotspots(true);
      api.get('/analytics/hotspots')
        .then((res) => {
          if (res.data.success && res.data.data?.length > 0) {
            const latest = res.data.data[0];
            const parsed = latest.value_json?.hotspots || [];
            setHotspots(parsed);
            if (parsed.length > 0) {
              showToast(`🔥 ${parsed.length} Zona Hotspot Rawan (DBSCAN) dimuat pada 3D Globe!`, 'info');
            } else {
              showToast('Belum ada zona hotspot konsentrasi tinggi terdeteksi.', 'info');
            }
          } else {
            showToast('Data clustering hotspot belum tersedia di database.', 'info');
          }
        })
        .catch(() => {
          showToast('Gagal memuat layer hotspot spasial', 'error');
        })
        .finally(() => {
          setLoadingHotspots(false);
        });
    }
  }, [showHotspots, hotspots.length, showToast]);

  // ─── Calculate Dynamic Arcs ───────────────────────────────────────────────
  const arcsData = useMemo(() => {
    if (!showArcs || reports.length < 2) return [];

    const arcs: any[] = [];
    const validReports = reports.filter((r) => r.location?.coordinates);

    // 1. Connect user location to nearest 3 reports if user location exists
    if (userLocation && validReports.length > 0) {
      validReports.slice(0, 3).forEach((r) => {
        const [lng, lat] = r.location.coordinates;
        arcs.push({
          startLat: userLocation.lat,
          startLng: userLocation.lng,
          endLat: lat,
          endLng: lng,
          color: theme === 'pearl' ? ['#6366f1', '#a855f7'] : ['#06b6d4', '#3b82f6'],
          name: `Koneksi GPS ke: ${r.title}`,
        });
      });
    }

    // 2. Interconnect nearby reports or reports with same category
    for (let i = 0; i < Math.min(validReports.length, 8); i++) {
      const nextIdx = (i + 1) % validReports.length;
      const [lng1, lat1] = validReports[i].location.coordinates;
      const [lng2, lat2] = validReports[nextIdx].location.coordinates;

      arcs.push({
        startLat: lat1,
        startLng: lng1,
        endLat: lat2,
        endLng: lng2,
        color:
          theme === 'pearl'
            ? ['rgba(99, 102, 241, 0.7)', 'rgba(168, 85, 247, 0.7)']
            : ['rgba(56, 189, 248, 0.8)', 'rgba(139, 92, 246, 0.8)'],
        name: `${validReports[i].title} ⇄ ${validReports[nextIdx].title}`,
      });
    }

    return arcs;
  }, [showArcs, reports, userLocation, theme]);

  // ─── Calculate Hotspot Rings Data (DBSCAN) ────────────────────────────────
  const ringsData = useMemo(() => {
    if (!showHotspots || hotspots.length === 0) return [];
    return hotspots.map((hs) => ({
      lat: hs.center.lat,
      lng: hs.center.lng,
      maxRadius: Math.min(6, 2.5 + hs.report_count * 0.8),
      propagationSpeed: 1.8,
      repeatPeriod: 900,
      color: () => (t: number) => `rgba(239, 68, 68, ${Math.max(0, 1 - t)})`,
      label: `Hotspot #${hs.cluster_id + 1} (${hs.report_count} Laporan)`,
    }));
  }, [showHotspots, hotspots]);

  // ─── Format HTML Markers for 3D Globe ─────────────────────────────────────
  const htmlMarkersData = useMemo(() => {
    const data: any[] = [];

    // 1. Report markers
    reports.forEach((r) => {
      if (!r.location?.coordinates) return;
      const [lng, lat] = r.location.coordinates;
      data.push({
        type: 'report',
        id: r.id,
        lat,
        lng,
        altitude: 0.015,
        report: r,
      });
    });

    // 2. User GPS marker
    if (userLocation) {
      data.push({
        type: 'user',
        id: 'user-gps',
        lat: userLocation.lat,
        lng: userLocation.lng,
        altitude: 0.02,
      });
    }

    // 3. Selected coordinate marker (when picking)
    if (selectedCoord) {
      data.push({
        type: 'picker',
        id: 'picked-coord',
        lat: selectedCoord.lat,
        lng: selectedCoord.lng,
        altitude: 0.025,
      });
    }

    return data;
  }, [reports, userLocation, selectedCoord]);

  // ─── Initialize Globe.gl ──────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const textureUrl = createProceduralTexture(theme);

    // Construct Globe instance
    const globe = new (Globe as any)(containerRef.current)
      .width(width)
      .height(height)
      .globeImageUrl(textureUrl)
      .bumpImageUrl('https://unpkg.com/three-globe/example/img/earth-topology.png')
      .backgroundColor(theme === 'pearl' ? '#f8fafc' : '#040814')
      .showAtmosphere(true)
      .atmosphereColor(theme === 'pearl' ? '#818cf8' : '#38bdf8')
      .atmosphereAltitude(theme === 'pearl' ? 0.18 : 0.25);

    globeRef.current = globe;

    // Controls setup
    const controls = globe.controls();
    if (controls) {
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 0.5;
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.minDistance = 140;
      controls.maxDistance = 600;
    }

    // Set initial Camera position focused on Indonesia
    globe.pointOfView({ lat: DEFAULT_LAT, lng: DEFAULT_LNG, altitude: 2.2 }, 0);

    // Globe Click Handler (for location picker)
    globe.onGlobeClick(({ lat, lng }: { lat: number; lng: number }) => {
      if (pickerMode && onCoordSelect) {
        onCoordSelect({ lat, lng });
        showToast('📍 Titik koordinat dipilih pada 3D Globe!', 'success');
      }
    });

    // Custom Lighting in Scene
    const scene = globe.scene();
    if (scene) {
      const ambientLight = new THREE.AmbientLight(theme === 'pearl' ? 0xffffff : 0x38bdf8, theme === 'pearl' ? 1.4 : 0.6);
      scene.add(ambientLight);

      const dirLight = new THREE.DirectionalLight(0xffffff, theme === 'pearl' ? 1.8 : 1.2);
      dirLight.position.set(100, 200, 150);
      scene.add(dirLight);
    }

    // Resize listener
    const handleResize = () => {
      if (containerRef.current && globeRef.current) {
        globeRef.current.width(containerRef.current.clientWidth);
        globeRef.current.height(containerRef.current.clientHeight);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (globeRef.current) {
        try {
          globeRef.current._destructor();
        } catch {
          // ignore
        }
      }
    };
  }, [theme]);

  // ─── Update Visual Layers on State Changes ────────────────────────────────
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    // 1. Controls auto-rotate
    const controls = globe.controls();
    if (controls) {
      controls.autoRotate = autoRotate;
    }

    // 2. Arcs Layer
    globe
      .arcsData(arcsData)
      .arcStartLat((d: any) => d.startLat)
      .arcStartLng((d: any) => d.startLng)
      .arcEndLat((d: any) => d.endLat)
      .arcEndLng((d: any) => d.endLng)
      .arcColor((d: any) => d.color)
      .arcAltitude(0.22)
      .arcStroke(1.4)
      .arcDashLength(0.45)
      .arcDashGap(0.2)
      .arcDashAnimateTime(1800);

    // 3. Rings Layer (Hotspots)
    globe
      .ringsData(ringsData)
      .ringLat((d: any) => d.lat)
      .ringLng((d: any) => d.lng)
      .ringColor((d: any) => d.color)
      .ringMaxRadius((d: any) => d.maxRadius)
      .ringPropagationSpeed((d: any) => d.propagationSpeed)
      .ringRepeatPeriod((d: any) => d.repeatPeriod);

    // 4. HTML Elements Data (Pills / Hex Markers)
    globe
      .htmlElementsData(htmlMarkersData)
      .htmlLat((d: any) => d.lat)
      .htmlLng((d: any) => d.lng)
      .htmlAltitude((d: any) => d.altitude)
      .htmlElement((d: any) => {
        const el = document.createElement('div');

        if (d.type === 'report') {
          const report: Report = d.report;
          const color = getStatusColor(report.status);
          const isSelected = activeReport?.id === report.id;

          el.className = 'globe-marker-container pointer-events-auto cursor-pointer group';
          el.innerHTML = `
            <div style="
              transform: translate(-50%, -100%);
              transition: transform 0.2s ease;
              display: flex;
              flex-direction: column;
              align-items: center;
            ">
              <!-- Holographic / Glass Pill Badge -->
              <div style="
                background: ${theme === 'pearl' ? 'rgba(255, 255, 255, 0.95)' : 'rgba(15, 23, 42, 0.92)'};
                border: 2px solid ${isSelected ? '#3b82f6' : color};
                box-shadow: 0 4px 14px ${color}55, 0 1px 3px rgba(0,0,0,0.1);
                border-radius: 9999px;
                padding: 4px 10px;
                display: flex;
                align-items: center;
                gap: 6px;
                backdrop-filter: blur(8px);
              ">
                <div style="
                  width: 8px; height: 8px;
                  border-radius: 50%;
                  background-color: ${color};
                  box-shadow: 0 0 8px ${color};
                "></div>
                <span style="
                  font-size: 11px;
                  font-weight: 800;
                  color: ${theme === 'pearl' ? '#1e293b' : '#f8fafc'};
                  max-width: 110px;
                  overflow: hidden;
                  text-overflow: ellipsis;
                  white-space: nowrap;
                ">${report.title}</span>
              </div>

              <!-- Marker Stalk pointing to coordinate -->
              <div style="
                width: 2px;
                height: 10px;
                background: linear-gradient(to bottom, ${color}, transparent);
              "></div>
              <div style="
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background-color: ${color};
                box-shadow: 0 0 6px ${color};
              "></div>
            </div>
          `;

          el.onclick = (e) => {
            e.stopPropagation();
            setActiveReport(report);
            if (onSelectReport) onSelectReport(report);
            // Smooth zoom to report
            globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: 0.9 }, 1200);
          };
        } else if (d.type === 'user') {
          el.className = 'globe-user-pin pointer-events-none';
          el.innerHTML = `
            <div style="
              transform: translate(-50%, -50%);
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <div style="
                position: absolute;
                width: 28px;
                height: 28px;
                border-radius: 50%;
                background: rgba(2, 132, 199, 0.3);
                animation: pulse 1.8s infinite;
              "></div>
              <div style="
                width: 14px;
                height: 14px;
                border-radius: 50%;
                background: #0284c7;
                border: 2.5px solid #ffffff;
                box-shadow: 0 0 12px #0284c7;
              "></div>
            </div>
          `;
        } else if (d.type === 'picker') {
          el.className = 'globe-picker-pin pointer-events-none';
          el.innerHTML = `
            <div style="
              transform: translate(-50%, -100%);
              display: flex;
              flex-direction: column;
              align-items: center;
            ">
              <div style="
                background: #2563eb;
                color: #ffffff;
                padding: 4px 8px;
                border-radius: 8px;
                font-size: 10px;
                font-weight: 800;
                box-shadow: 0 4px 12px rgba(37,99,235,0.6);
                border: 1.5px solid #ffffff;
                white-space: nowrap;
              ">
                📍 Titik Laporan
              </div>
              <div style="
                width: 2px;
                height: 12px;
                background: #2563eb;
              "></div>
              <div style="
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: #2563eb;
                border: 2px solid #fff;
              "></div>
            </div>
          `;
        }

        return el;
      });
  }, [arcsData, ringsData, htmlMarkersData, autoRotate, activeReport, theme, pickerMode, onSelectReport, onCoordSelect]);

  // ─── Camera Controls ──────────────────────────────────────────────────────
  const handleZoomIn = () => {
    if (!globeRef.current) return;
    const pov = globeRef.current.pointOfView();
    globeRef.current.pointOfView({ altitude: Math.max(0.4, pov.altitude * 0.7) }, 400);
  };

  const handleZoomOut = () => {
    if (!globeRef.current) return;
    const pov = globeRef.current.pointOfView();
    globeRef.current.pointOfView({ altitude: Math.min(4.0, pov.altitude * 1.4) }, 400);
  };

  const handleResetView = () => {
    if (!globeRef.current) return;
    globeRef.current.pointOfView({ lat: DEFAULT_LAT, lng: DEFAULT_LNG, altitude: 2.2 }, 1200);
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      showToast('Browser Anda tidak mendukung deteksi lokasi (GPS)', 'error');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setUserLocation({ lat: latitude, lng: longitude, accuracy });
        setLocating(false);
        showToast('📍 Lokasi GPS Anda berhasil ditemukan!', 'success');

        if (globeRef.current) {
          globeRef.current.pointOfView({ lat: latitude, lng: longitude, altitude: 0.8 }, 1500);
        }

        if (pickerMode && onCoordSelect) {
          onCoordSelect({ lat: latitude, lng: longitude });
        }
      },
      (err) => {
        setLocating(false);
        showToast('Gagal mengakses sinyal GPS perangkat Anda.', 'warning');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleConfirm = async (reportId: string) => {
    try {
      const res = await api.post(`/reports/${reportId}/confirm`);
      if (res.data.success) {
        showToast('Terima kasih! Suara konfirmasi Anda telah tercatat.', 'success');
        if (onRefreshReports) onRefreshReports();
        // Update active report in-memory
        if (activeReport && activeReport.id === reportId) {
          setActiveReport({
            ...activeReport,
            confirmation_count: (activeReport.confirmation_count || 0) + 1,
          });
        }
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal memberikan konfirmasi', 'error');
    }
  };

  // Calculate quick stats
  const totalReports = reports.length;
  const resolvedReports = reports.filter((r) => r.status === 'resolved').length;
  const inProgressReports = reports.filter((r) => r.status === 'in_progress' || r.status === 'verified').length;
  const resolutionRate = totalReports > 0 ? Math.round((resolvedReports / totalReports) * 100) : 0;

  return (
    <div className={`relative w-full h-full overflow-hidden select-none ${theme === 'pearl' ? 'bg-slate-50' : 'bg-slate-950'}`}>
      {/* 3D WebGL Canvas Container */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* ── Top Left: Futuristic Glassmorphism Statistics Card (Matches Screenshot) ── */}
      <div className="absolute top-4 left-4 z-20 pointer-events-auto max-w-[280px] sm:max-w-xs transition-all duration-300">
        <div
          className={`rounded-3xl p-4 shadow-2xl backdrop-blur-xl border transition-all duration-300 ${
            theme === 'pearl'
              ? 'bg-white/85 border-slate-200/90 text-slate-800'
              : 'bg-slate-900/85 border-slate-800/90 text-white'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/50 dark:border-slate-700/50">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md">
                <GlobeIcon size={16} />
              </div>
              <div>
                <h3 className="text-xs font-black tracking-wider uppercase">UrbanPulse 3D</h3>
                <span className="text-[10px] text-slate-400 font-medium">Monitoring Spasial Kota</span>
              </div>
            </div>
            <button
              onClick={() => setStatsExpanded((v) => !v)}
              className="text-xs text-slate-400 hover:text-blue-500 cursor-pointer p-1"
            >
              {statsExpanded ? 'Tutup' : 'Buka'}
            </button>
          </div>

          {/* Stats Body */}
          {statsExpanded && (
            <div className="pt-3 space-y-3">
              <div>
                <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                  Total Laporan Terpetakan
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl sm:text-3xl font-black tracking-tight text-blue-600 dark:text-blue-400">
                    {totalReports.toLocaleString()}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-600 bg-emerald-100/70 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full flex items-center gap-0.5">
                    <TrendingUp size={11} /> {resolutionRate}% Tuntas
                  </span>
                </div>
              </div>

              {/* Status breakdown pill bars */}
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-[11px] font-medium">
                  <span className="text-slate-500">Selesai Ditangani</span>
                  <span className="font-bold text-emerald-600">{resolvedReports}</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${resolutionRate}%` }}
                  />
                </div>

                <div className="flex justify-between text-[11px] font-medium pt-1">
                  <span className="text-slate-500">Sedang Dikerjakan</span>
                  <span className="font-bold text-purple-600">{inProgressReports}</span>
                </div>
              </div>

              {/* Theme & Mode Quick Badges */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/50 dark:border-slate-800 text-[10px]">
                <span className="text-slate-400 font-medium">Tema Visual:</span>
                <button
                  onClick={() => setTheme(theme === 'pearl' ? 'cyber' : 'pearl')}
                  className="px-2.5 py-1 rounded-lg font-bold bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 hover:bg-blue-100 cursor-pointer transition"
                >
                  {theme === 'pearl' ? '⚪ Pearl White' : '🌌 Cyber Navy'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Top Right: Futuristic Floating Dock Controls (Matches Screenshot) ── */}
      <div className="absolute top-4 right-4 z-20 flex flex-col items-end gap-2.5 pointer-events-auto">
        {/* Switch to 2D Street Map */}
        {onSwitchTo2D && (
          <button
            onClick={onSwitchTo2D}
            className={`px-3.5 py-2 rounded-2xl shadow-xl border font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0 backdrop-blur-xl ${
              theme === 'pearl'
                ? 'bg-white/90 text-slate-800 border-slate-200 hover:bg-white'
                : 'bg-slate-900/90 text-white border-slate-800 hover:bg-slate-900'
            }`}
            title="Beralih ke Peta Jalan 2D (Leaflet)"
          >
            <MapIcon size={15} className="text-blue-600" />
            <span>Peta 2D Detail</span>
          </button>
        )}

        {/* Hotspot Layer Toggle (DBSCAN) */}
        <button
          onClick={() => setShowHotspots((v) => !v)}
          disabled={loadingHotspots}
          className={`px-3.5 py-2 rounded-2xl shadow-xl border font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0 backdrop-blur-xl ${
            showHotspots
              ? 'bg-red-600 text-white border-red-700 shadow-red-500/30 ring-2 ring-red-400'
              : theme === 'pearl'
              ? 'bg-white/90 text-slate-700 hover:text-red-600 border-slate-200 hover:bg-white'
              : 'bg-slate-900/90 text-slate-200 hover:text-red-400 border-slate-800 hover:bg-slate-900'
          }`}
          title="Layer Klaster Hotspot Spasial (DBSCAN)"
        >
          {loadingHotspots ? (
            <Loader2 size={15} className="animate-spin text-red-500" />
          ) : (
            <Flame size={15} className={showHotspots ? 'text-white' : 'text-red-500'} />
          )}
          <span>{showHotspots ? 'Hotspot: ON' : 'Zona Hotspot'}</span>
        </button>

        {/* Arcs Toggle (Curved 3D Beziers from screenshot) */}
        <button
          onClick={() => setShowArcs((v) => !v)}
          className={`px-3.5 py-2 rounded-2xl shadow-xl border font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0 backdrop-blur-xl ${
            showArcs
              ? 'bg-indigo-600 text-white border-indigo-700 shadow-indigo-500/30'
              : theme === 'pearl'
              ? 'bg-white/90 text-slate-700 hover:text-indigo-600 border-slate-200'
              : 'bg-slate-900/90 text-slate-200 hover:text-indigo-400 border-slate-800'
          }`}
          title="Tampilkan Koneksi Arcs 3D Antar Laporan"
        >
          <Activity size={15} className={showArcs ? 'text-white' : 'text-indigo-500'} />
          <span>{showArcs ? 'Arcs: ON' : 'Koneksi Arcs'}</span>
        </button>

        {/* GPS Locate Me */}
        <button
          onClick={handleLocateMe}
          disabled={locating}
          className={`px-3.5 py-2 rounded-2xl shadow-xl border font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0 backdrop-blur-xl ${
            theme === 'pearl'
              ? 'bg-white/90 text-slate-800 hover:text-blue-600 border-slate-200 hover:bg-white'
              : 'bg-slate-900/90 text-white hover:text-blue-400 border-slate-800 hover:bg-slate-900'
          }`}
          title="Arahkan Globe ke Posisi GPS Saya"
        >
          {locating ? (
            <Loader2 size={15} className="animate-spin text-blue-600" />
          ) : (
            <Navigation size={15} className="text-blue-600" />
          )}
          <span>Lokasi Saya</span>
        </button>

        {/* Vertical Zoom & Control Dock */}
        <div
          className={`flex flex-col rounded-2xl shadow-2xl border backdrop-blur-xl overflow-hidden mt-1 ${
            theme === 'pearl'
              ? 'bg-white/90 border-slate-200 text-slate-700'
              : 'bg-slate-900/90 border-slate-800 text-white'
          }`}
        >
          <button
            onClick={handleZoomIn}
            className="p-2.5 hover:bg-blue-500 hover:text-white transition cursor-pointer border-b border-slate-200/50 dark:border-slate-800"
            title="Perbesar (Zoom In)"
          >
            <Plus size={16} />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-2.5 hover:bg-blue-500 hover:text-white transition cursor-pointer border-b border-slate-200/50 dark:border-slate-800"
            title="Perkecil (Zoom Out)"
          >
            <Minus size={16} />
          </button>
          <button
            onClick={() => setAutoRotate((v) => !v)}
            className={`p-2.5 transition cursor-pointer border-b border-slate-200/50 dark:border-slate-800 ${
              autoRotate ? 'text-blue-600 bg-blue-50 dark:bg-blue-950/60' : 'hover:bg-blue-500 hover:text-white'
            }`}
            title="Putar Globe Otomatis (Auto-Rotate)"
          >
            <RotateCw size={16} className={autoRotate ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={handleResetView}
            className="p-2.5 hover:bg-blue-500 hover:text-white transition cursor-pointer"
            title="Reset Posisi (Indonesia)"
          >
            <MapPin size={16} />
          </button>
        </div>
      </div>

      {/* ── Bottom Floating Card: Selected Report 3D Inspector ── */}
      {activeReport && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-lg pointer-events-auto animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div
            className={`rounded-3xl p-4 shadow-2xl backdrop-blur-2xl border transition-all ${
              theme === 'pearl'
                ? 'bg-white/95 border-slate-200 text-slate-800'
                : 'bg-slate-900/95 border-slate-800 text-white'
            }`}
          >
            {/* Header: Status badge, Category, Close button */}
            <div className="flex items-center justify-between gap-2 pb-2">
              <div className="flex items-center gap-2">
                <span
                  className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full text-white shadow-xs"
                  style={{ backgroundColor: getStatusColor(activeReport.status) }}
                >
                  {STATUS_LABEL[activeReport.status] || activeReport.status}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {activeReport.category_name}
                </span>
              </div>
              <button
                onClick={() => setActiveReport(null)}
                className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer transition"
              >
                <X size={15} />
              </button>
            </div>

            {/* Title & Description */}
            <div className="mt-1">
              <h4 className="font-black text-base leading-snug mb-1">
                {activeReport.title}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {activeReport.description}
              </p>
              {activeReport.location?.coordinates && (
                <div className="flex items-center gap-1 mt-1.5 text-[11px] text-slate-400">
                  <MapPin size={12} className="text-blue-500 flex-shrink-0" />
                  <span className="font-mono">
                    {activeReport.location.coordinates[1].toFixed(5)}, {activeReport.location.coordinates[0].toFixed(5)}
                  </span>
                </div>
              )}
            </div>

            {/* Photo preview with Before vs After comparison */}
            {activeReport.photo_urls && activeReport.photo_urls.length > 0 && (
              <div className="mt-3">
                <BeforeAfterGallery photoUrls={activeReport.photo_urls} title={activeReport.title} />
              </div>
            )}

            {/* Actions: Confirm / Upvote + Open Discussion */}
            <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-slate-800 mt-3 pt-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <ThumbsUp size={14} className="text-blue-500" />
                <span>{activeReport.confirmation_count || 0} warga mendukung</span>
              </div>

              <div className="flex items-center gap-2">
                {onOpenDiscussion && (
                  <button
                    onClick={() => onOpenDiscussion(activeReport)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold cursor-pointer transition flex items-center gap-1.5"
                  >
                    <MessageSquare size={13} className="text-blue-500" />
                    <span>Diskusi</span>
                  </button>
                )}

                {(activeReport.status === 'pending' || activeReport.status === 'under_review') && (
                  <button
                    onClick={() => handleConfirm(activeReport.id)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-md flex items-center gap-1"
                  >
                    <ThumbsUp size={12} />
                    <span>+ Konfirmasi</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Bottom Left: Status Color Legend ── */}
      <div className="hidden sm:block absolute bottom-5 left-4 z-20 pointer-events-auto">
        <div
          className={`rounded-2xl px-3.5 py-2.5 shadow-lg border backdrop-blur-xl space-y-1.5 ${
            theme === 'pearl'
              ? 'bg-white/90 border-slate-200/80 text-slate-800'
              : 'bg-slate-900/90 border-slate-800/80 text-white'
          }`}
        >
          <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1">
            Status Pin 3D
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {[
              { label: 'Pending', color: '#ef4444' },
              { label: 'Tinjauan', color: '#f59e0b' },
              { label: 'Terverifikasi', color: '#3b82f6' },
              { label: 'Dikerjakan', color: '#8b5cf6' },
              { label: 'Selesai', color: '#10b981' },
              { label: 'Ditolak', color: '#6b7280' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-1.5">
                <div
                  className="w-2.5 h-2.5 rounded-full border border-white shadow-xs flex-shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
