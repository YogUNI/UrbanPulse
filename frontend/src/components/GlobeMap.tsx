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
  Globe as GlobeIcon,
  Search,
  Compass,
  Sparkles,
  Layers,
  ExternalLink,
  Eye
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

// ─── Curated Cities & Regional Hubs across Indonesia & World ─────────────────
interface LocationPreset {
  name: string;
  region: string;
  lat: number;
  lng: number;
  isIndo?: boolean;
}

const LOCATION_PRESETS: LocationPreset[] = [
  // Jawa & Bali
  { name: 'DKI Jakarta', region: 'Ibu Kota Negara', lat: -6.2088, lng: 106.8456, isIndo: true },
  { name: 'Bandung', region: 'Jawa Barat', lat: -6.9175, lng: 107.6191, isIndo: true },
  { name: 'Surabaya', region: 'Jawa Timur', lat: -7.2575, lng: 112.7521, isIndo: true },
  { name: 'Semarang', region: 'Jawa Tengah', lat: -6.9667, lng: 110.4167, isIndo: true },
  { name: 'Yogyakarta', region: 'D.I. Yogyakarta', lat: -7.7956, lng: 110.3695, isIndo: true },
  { name: 'Denpasar (Bali)', region: 'Bali', lat: -8.6705, lng: 115.2126, isIndo: true },
  { name: 'Malang', region: 'Jawa Timur', lat: -7.9666, lng: 112.6326, isIndo: true },
  { name: 'Surakarta (Solo)', region: 'Jawa Tengah', lat: -7.5755, lng: 110.8243, isIndo: true },
  { name: 'Serang', region: 'Banten', lat: -6.1104, lng: 106.1640, isIndo: true },

  // Kalimantan & IKN
  { name: 'IKN Nusantara', region: 'Kalimantan Timur', lat: -0.9723, lng: 116.7088, isIndo: true },
  { name: 'Balikpapan', region: 'Kalimantan Timur', lat: -1.2379, lng: 116.8529, isIndo: true },
  { name: 'Samarinda', region: 'Kalimantan Timur', lat: -0.5022, lng: 117.1536, isIndo: true },
  { name: 'Banjarmasin', region: 'Kalimantan Selatan', lat: -3.3194, lng: 114.5908, isIndo: true },
  { name: 'Pontianak', region: 'Kalimantan Barat', lat: -0.0263, lng: 109.3425, isIndo: true },

  // Sumatera
  { name: 'Medan', region: 'Sumatera Utara', lat: 3.5952, lng: 98.6722, isIndo: true },
  { name: 'Palembang', region: 'Sumatera Selatan', lat: -2.9761, lng: 104.7754, isIndo: true },
  { name: 'Banda Aceh', region: 'Aceh', lat: 5.5483, lng: 95.3238, isIndo: true },
  { name: 'Padang', region: 'Sumatera Barat', lat: -0.9471, lng: 100.4172, isIndo: true },
  { name: 'Pekanbaru', region: 'Riau', lat: 0.5071, lng: 101.4478, isIndo: true },
  { name: 'Batam', region: 'Kepulauan Riau', lat: 1.1301, lng: 104.0529, isIndo: true },
  { name: 'Bandar Lampung', region: 'Lampung', lat: -5.4500, lng: 105.2667, isIndo: true },

  // Sulawesi, Maluku, Papua, Nusa Tenggara
  { name: 'Makassar', region: 'Sulawesi Selatan', lat: -5.1477, lng: 119.4327, isIndo: true },
  { name: 'Manado', region: 'Sulawesi Utara', lat: 1.4748, lng: 124.8428, isIndo: true },
  { name: 'Jayapura', region: 'Papua', lat: -2.5916, lng: 140.6690, isIndo: true },
  { name: 'Ambon', region: 'Maluku', lat: -3.6547, lng: 128.1906, isIndo: true },
  { name: 'Mataram (Lombok)', region: 'Nusa Tenggara Barat', lat: -8.5833, lng: 116.1167, isIndo: true },
  { name: 'Kupang', region: 'Nusa Tenggara Timur', lat: -10.1772, lng: 123.6070, isIndo: true },

  // Global Hubs
  { name: 'Singapura', region: 'Asia Tenggara', lat: 1.3521, lng: 103.8198 },
  { name: 'Kuala Lumpur', region: 'Malaysia', lat: 3.1390, lng: 101.6869 },
  { name: 'Tokyo', region: 'Jepang', lat: 35.6762, lng: 139.6503 },
  { name: 'Mekkah', region: 'Arab Saudi', lat: 21.3891, lng: 39.8579 },
  { name: 'Sydney', region: 'Australia', lat: -33.8688, lng: 151.2093 },
  { name: 'London', region: 'Inggris', lat: 51.5074, lng: -0.1278 },
  { name: 'New York', region: 'Amerika Serikat', lat: 40.7128, lng: -74.0060 },
];

export type GlobeVisualMode = 'satellite' | 'night' | 'borders';

export interface GlobeMapProps {
  reports: Report[];
  onSelectReport?: (report: Report) => void;
  pickerMode?: boolean;
  selectedCoord?: { lat: number; lng: number } | null;
  targetCenter?: { lat: number; lng: number; zoom?: number } | null;
  onCoordSelect?: (coord: { lat: number; lng: number }) => void;
  onRefreshReports?: () => void;
  onOpenDiscussion?: (report: Report) => void;
  onSwitchTo2D?: (target?: { lat: number; lng: number; zoom?: number }) => void;
}

export const GlobeMap: React.FC<GlobeMapProps> = ({
  reports,
  onSelectReport,
  pickerMode = false,
  selectedCoord,
  targetCenter,
  onCoordSelect,
  onRefreshReports,
  onOpenDiscussion,
  onSwitchTo2D,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeInstance | null>(null);
  const { showToast } = useToast();

  // Settings & Visual states
  const [visualMode, setVisualMode] = useState<GlobeVisualMode>('satellite');
  const [autoRotate, setAutoRotate] = useState(true);
  const [showArcs, setShowArcs] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showHotspots, setShowHotspots] = useState(false);
  const [loadingHotspots, setLoadingHotspots] = useState(false);
  const [hotspots, setHotspots] = useState<HotspotCluster[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [activeReport, setActiveReport] = useState<Report | null>(null);
  const [statsExpanded, setStatsExpanded] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Cinematic Space-to-Street Atmospheric Dive Transition State
  const [isDiving, setIsDiving] = useState(false);
  const [diveLabel, setDiveLabel] = useState('Lokasi');

  // Trigger smooth continuous dive from 3D Globe space down to 2D satellite street view
  const triggerCinematicDive = (lat: number, lng: number, label: string = 'Lokasi Terpilih', zoom: number = 17) => {
    if (!onSwitchTo2D) return;
    setDiveLabel(label);
    setIsDiving(true);

    if (globeRef.current) {
      const controls = globeRef.current.controls();
      if (controls) controls.autoRotate = false;
      // Step 1: Smooth steep 3D camera plunge towards coordinates
      globeRef.current.pointOfView({ lat, lng, altitude: 0.15 }, 1100);
    }

    // Step 2: At peak descent, smoothly transition to 2D high-res Satellite Street Map
    setTimeout(() => {
      onSwitchTo2D({ lat, lng, zoom });
      setTimeout(() => {
        setIsDiving(false);
      }, 400);
    }, 950);
  };

  // Default coordinate: Jakarta, Indonesia
  const DEFAULT_LAT = -6.2088;
  const DEFAULT_LNG = 106.8456;

  // Camera auto-focus when transitioning from 2D or receiving targetCenter
  useEffect(() => {
    if (targetCenter && globeRef.current) {
      const controls = globeRef.current.controls();
      if (controls) controls.autoRotate = false;
      globeRef.current.pointOfView(
        { lat: targetCenter.lat, lng: targetCenter.lng, altitude: 1.25 },
        900
      );
    }
  }, [targetCenter]);

  // Camera auto-focus when coordinate is selected (e.g. location picker or pin)
  useEffect(() => {
    if (selectedCoord && globeRef.current) {
      globeRef.current.pointOfView(
        { lat: selectedCoord.lat, lng: selectedCoord.lng, altitude: 0.85 },
        900
      );
    }
  }, [selectedCoord]);

  // Pause auto-rotation when user enters picker mode
  useEffect(() => {
    if (pickerMode) {
      setAutoRotate(false);
      if (globeRef.current) {
        const controls = globeRef.current.controls();
        if (controls) controls.autoRotate = false;
      }
    }
  }, [pickerMode]);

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

  // ─── Dynamic 3D Arcs (Curved Traveling Light Beams) ───────────────────────
  const arcsData = useMemo(() => {
    if (!showArcs || reports.length < 2) return [];

    const arcs: any[] = [];
    const validReports = reports.filter((r) => r.location?.coordinates);

    // 1. Connect user location to nearest reports
    if (userLocation && validReports.length > 0) {
      validReports.slice(0, 3).forEach((r) => {
        const [lng, lat] = r.location.coordinates;
        arcs.push({
          startLat: userLocation.lat,
          startLng: userLocation.lng,
          endLat: lat,
          endLng: lng,
          color: ['#06b6d4', '#3b82f6'],
          name: `GPS Warga ➔ ${r.title}`,
        });
      });
    }

    // 2. Interconnect nearby reports across cities
    for (let i = 0; i < Math.min(validReports.length, 8); i++) {
      const nextIdx = (i + 1) % validReports.length;
      const [lng1, lat1] = validReports[i].location.coordinates;
      const [lng2, lat2] = validReports[nextIdx].location.coordinates;

      arcs.push({
        startLat: lat1,
        startLng: lng1,
        endLat: lat2,
        endLng: lng2,
        color: ['rgba(56, 189, 248, 0.85)', 'rgba(139, 92, 246, 0.85)'],
        name: `${validReports[i].title} ⇄ ${validReports[nextIdx].title}`,
      });
    }

    return arcs;
  }, [showArcs, reports, userLocation]);

  // ─── Hotspot Radar Rings (DBSCAN) ─────────────────────────────────────────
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

  // ─── HTML Markers (Holographic / Glassmorphic Pins) ────────────────────────
  const htmlMarkersData = useMemo(() => {
    const data: any[] = [];

    // 1. Report Markers
    reports.forEach((r) => {
      if (!r.location?.coordinates) return;
      const [lng, lat] = r.location.coordinates;
      data.push({
        type: 'report',
        id: r.id,
        lat,
        lng,
        altitude: 0.016,
        report: r,
      });
    });

    // 2. User GPS Marker
    if (userLocation) {
      data.push({
        type: 'user',
        id: 'user-gps',
        lat: userLocation.lat,
        lng: userLocation.lng,
        altitude: 0.02,
      });
    }

    // 3. Coordinate Picker Marker
    if (selectedCoord) {
      data.push({
        type: 'picker',
        id: 'picked-coord',
        lat: selectedCoord.lat,
        lng: selectedCoord.lng,
        altitude: 0.024,
      });
    }

    return data;
  }, [reports, userLocation, selectedCoord]);

  // ─── 3D WebGL Markers (Depth-tested physically on the sphere) ───────────────
  const pointsData = useMemo(() => {
    const pts: any[] = [];
    reports.forEach((r) => {
      if (!r.location?.coordinates) return;
      const [lng, lat] = r.location.coordinates;
      pts.push({
        id: r.id,
        lat,
        lng,
        color: getStatusColor(r.status),
        radius: 0.65,
        altitude: 0.014,
        report: r,
      });
    });
    if (selectedCoord) {
      pts.push({
        id: 'picked-coord-pt',
        lat: selectedCoord.lat,
        lng: selectedCoord.lng,
        color: '#2563eb',
        radius: 0.8,
        altitude: 0.02,
      });
    }
    return pts;
  }, [reports, selectedCoord]);

  // ─── Initialize Globe Instance (Optimized 60 FPS Engine) ──────────────────
  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    const globeImg =
      visualMode === 'night'
        ? '/textures/earth-night.jpg'
        : '/textures/earth-blue-marble.jpg';

    // Construct 120 FPS high-performance Globe instance
    const globe = new (Globe as any)(containerRef.current, {
      rendererConfig: {
        antialias: false,
        powerPreference: 'high-performance',
        precision: 'mediump',
      },
    })
      .width(width)
      .height(height)
      .globeImageUrl(globeImg)
      .backgroundImageUrl('/textures/night-sky.png')
      .backgroundColor('#020617')
      .showAtmosphere(true)
      .atmosphereColor('#38bdf8')
      .atmosphereAltitude(0.18);

    // Clamp pixel ratio to 1.5 for ultra-high framerate (up to 120 FPS)
    const renderer = globe.renderer();
    if (renderer) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    }

    globeRef.current = globe;

    // Real-time horizon occlusion culling for HTML markers
    const updateOcclusion = () => {
      if (!globeRef.current || !containerRef.current) return;
      const cam = globeRef.current.camera();
      if (!cam) return;
      const camPos = cam.position;
      const R = 100;
      const R2 = R * R * 0.96;

      const markers = containerRef.current.querySelectorAll<HTMLElement>('.globe-occluded-marker');
      markers.forEach((el) => {
        const lat = parseFloat(el.getAttribute('data-lat') || '0');
        const lng = parseFloat(el.getAttribute('data-lng') || '0');
        const phi = (90 - lat) * (Math.PI / 180);
        const theta = (90 - lng) * (Math.PI / 180);
        const px = R * Math.sin(phi) * Math.cos(theta);
        const py = R * Math.cos(phi);
        const pz = R * Math.sin(phi) * Math.sin(theta);

        const dot = px * camPos.x + py * camPos.y + pz * camPos.z;
        if (dot <= R2) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        } else {
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';
        }
      });
    };

    // Controls setup
    const controls = globe.controls();
    if (controls) {
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 0.5;
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 130;
      controls.maxDistance = 650;
      controls.addEventListener('change', updateOcclusion);
    }

    // Camera initial position focused on Indonesia
    globe.pointOfView({ lat: DEFAULT_LAT, lng: DEFAULT_LNG, altitude: 2.0 }, 0);

    // Globe Click Handler (for location picker)
    globe.onGlobeClick(({ lat, lng }: { lat: number; lng: number }) => {
      if (pickerMode && onCoordSelect) {
        onCoordSelect({ lat, lng });
        showToast('📍 Titik koordinat dipilih pada 3D Globe!', 'success');
      }
    });

    // Three.js Lighting
    const scene = globe.scene();
    if (scene) {
      const ambientLight = new THREE.AmbientLight(0xffffff, visualMode === 'night' ? 1.0 : 1.4);
      scene.add(ambientLight);

      const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
      dirLight.position.set(150, 200, 150);
      scene.add(dirLight);
    }

    // ResizeObserver: Dynamically adjust canvas width & height when sidebar toggles
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newW, height: newH } = entry.contentRect;
        if (newW > 0 && newH > 0 && globeRef.current) {
          globeRef.current.width(newW);
          globeRef.current.height(newH);
        }
      }
    });

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
      if (globeRef.current) {
        try {
          globeRef.current._destructor();
        } catch {
          // ignore
        }
      }
    };
  }, [visualMode]);

  // ─── Update Dynamic Layers without Recreating Scene ───────────────────────
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    // Auto-rotate
    const controls = globe.controls();
    if (controls) {
      controls.autoRotate = autoRotate;
    }

    // City & Country Labels Layer
    if (showLabels) {
      globe
        .labelsData(LOCATION_PRESETS)
        .labelLat((d: any) => d.lat)
        .labelLng((d: any) => d.lng)
        .labelText((d: any) => d.name)
        .labelSize((d: any) => (d.isIndo ? 1.3 : 1.1))
        .labelDotRadius((d: any) => (d.isIndo ? 0.45 : 0.35))
        .labelColor((d: any) => (d.isIndo ? '#38bdf8' : '#cbd5e1'))
        .labelResolution(2)
        .onLabelClick((d: any) => {
          globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: 0.8 }, 1200);
          showToast(`📍 Meluncur ke: ${d.name} (${d.region})`, 'info');
        });
    } else {
      globe.labelsData([]);
    }

    // 3D Arcs Layer
    globe
      .arcsData(arcsData)
      .arcStartLat((d: any) => d.startLat)
      .arcStartLng((d: any) => d.startLng)
      .arcEndLat((d: any) => d.endLat)
      .arcEndLng((d: any) => d.endLng)
      .arcColor((d: any) => d.color)
      .arcAltitude(0.24)
      .arcStroke(1.5)
      .arcDashLength(0.4)
      .arcDashGap(0.2)
      .arcDashAnimateTime(1800);

    // DBSCAN Radar Rings Layer
    globe
      .ringsData(ringsData)
      .ringLat((d: any) => d.lat)
      .ringLng((d: any) => d.lng)
      .ringColor((d: any) => d.color)
      .ringMaxRadius((d: any) => d.maxRadius)
      .ringPropagationSpeed((d: any) => d.propagationSpeed)
      .ringRepeatPeriod((d: any) => d.repeatPeriod);

    // 3D Hardware Depth-Tested Points (Anchored directly on the globe geometry)
    globe
      .pointsData(pointsData)
      .pointLat((d: any) => d.lat)
      .pointLng((d: any) => d.lng)
      .pointColor((d: any) => d.color)
      .pointRadius((d: any) => d.radius)
      .pointAltitude((d: any) => d.altitude)
      .onPointClick((d: any) => {
        if (d.report) {
          setActiveReport(d.report);
          if (onSelectReport) onSelectReport(d.report);
          globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: 0.75 }, 1000);
        }
      });

    // HTML Markers Data (Reports, GPS, Picker) with Horizon Occlusion Culling
    globe
      .htmlElementsData(htmlMarkersData)
      .htmlLat((d: any) => d.lat)
      .htmlLng((d: any) => d.lng)
      .htmlAltitude((d: any) => d.altitude)
      .htmlElement((d: any) => {
        const el = document.createElement('div');
        el.setAttribute('data-lat', String(d.lat));
        el.setAttribute('data-lng', String(d.lng));

        if (d.type === 'report') {
          const report: Report = d.report;
          const color = getStatusColor(report.status);
          const isSelected = activeReport?.id === report.id;

          el.className = 'globe-marker-container globe-occluded-marker pointer-events-auto cursor-pointer group transition-opacity duration-150';
          el.innerHTML = `
            <div style="
              transform: translate(-50%, -100%);
              transition: transform 0.2s ease;
              display: flex;
              flex-direction: column;
              align-items: center;
            ">
              <div style="
                background: rgba(15, 23, 42, 0.94);
                border: 2px solid ${isSelected ? '#38bdf8' : color};
                box-shadow: 0 4px 16px ${color}66, 0 0 8px rgba(0,0,0,0.5);
                border-radius: 9999px;
                padding: 4px 10px;
                display: flex;
                align-items: center;
                gap: 6px;
                backdrop-filter: blur(10px);
              ">
                <div style="
                  width: 8px; height: 8px;
                  border-radius: 50%;
                  background-color: ${color};
                  box-shadow: 0 0 10px ${color};
                "></div>
                <span style="
                  font-size: 11px;
                  font-weight: 800;
                  color: #ffffff;
                  max-width: 120px;
                  overflow: hidden;
                  text-overflow: ellipsis;
                  white-space: nowrap;
                ">${report.title}</span>
              </div>
              <div style="
                width: 2px;
                height: 12px;
                background: linear-gradient(to bottom, ${color}, transparent);
              "></div>
              <div style="
                width: 7px;
                height: 7px;
                border-radius: 50%;
                background-color: ${color};
                box-shadow: 0 0 8px ${color};
                border: 1.5px solid #fff;
              "></div>
            </div>
          `;

          el.onclick = (e) => {
            e.stopPropagation();
            setActiveReport(report);
            if (onSelectReport) onSelectReport(report);
            globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: 0.75 }, 1200);
          };
        } else if (d.type === 'user') {
          el.className = 'globe-user-pin globe-occluded-marker pointer-events-none transition-opacity duration-150';
          el.innerHTML = `
            <div style="
              transform: translate(-50%, -50%);
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <div style="
                position: absolute;
                width: 32px;
                height: 32px;
                border-radius: 50%;
                background: rgba(56, 189, 248, 0.35);
                animation: pulse 1.8s infinite;
              "></div>
              <div style="
                width: 15px;
                height: 15px;
                border-radius: 50%;
                background: #0284c7;
                border: 2.5px solid #ffffff;
                box-shadow: 0 0 14px #38bdf8;
              "></div>
            </div>
          `;
        } else if (d.type === 'picker') {
          el.className = 'globe-picker-pin globe-occluded-marker pointer-events-none transition-opacity duration-150';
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
                padding: 4px 9px;
                border-radius: 8px;
                font-size: 10px;
                font-weight: 800;
                box-shadow: 0 4px 14px rgba(37,99,235,0.7);
                border: 1.5px solid #ffffff;
                white-space: nowrap;
              ">
                📍 Titik Laporan Terpilih
              </div>
              <div style="
                width: 2px;
                height: 14px;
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
  }, [showLabels, arcsData, ringsData, pointsData, htmlMarkersData, autoRotate, activeReport, pickerMode, onSelectReport, onCoordSelect]);

  // ─── Camera Controls & Hyper-Zoom Dives ──────────────────────────────────
  const handleZoomIn = () => {
    if (!globeRef.current) return;
    const pov = globeRef.current.pointOfView();
    // If zoomed in close (altitude <= 0.45), trigger smooth cinematic plunge to 2D satellite!
    if (pov.altitude <= 0.45 && onSwitchTo2D) {
      showToast('🛰️ Menerobos atmosfer ke Satelit Google Earth (Detail Jalan)...', 'info');
      triggerCinematicDive(pov.lat, pov.lng, 'Detail Satelit', 17);
      return;
    }
    globeRef.current.pointOfView({ altitude: Math.max(0.35, pov.altitude * 0.7) }, 400);
  };

  const handleZoomOut = () => {
    if (!globeRef.current) return;
    const pov = globeRef.current.pointOfView();
    globeRef.current.pointOfView({ altitude: Math.min(4.5, pov.altitude * 1.4) }, 400);
  };

  const handleFocusIndonesia = () => {
    if (!globeRef.current) return;
    globeRef.current.pointOfView({ lat: DEFAULT_LAT, lng: DEFAULT_LNG, altitude: 2.0 }, 1400);
    showToast('🇮🇩 Fokus wilayah Nusantara / Indonesia', 'info');
  };

  const handleFocusGlobal = () => {
    if (!globeRef.current) return;
    globeRef.current.pointOfView({ lat: 20, lng: 0, altitude: 3.8 }, 1500);
    showToast('🌍 Tampilan Global Seluruh Dunia', 'info');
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
        showToast('📍 Lokasi GPS terdeteksi! Meluncur ke detail jalan...', 'success');

        if (pickerMode && onCoordSelect) {
          onCoordSelect({ lat: latitude, lng: longitude });
        }

        // Trigger cinematic hyper-zoom dive straight to 2D satellite street level!
        triggerCinematicDive(latitude, longitude, 'Posisi GPS Anda', 17);
      },
      (err) => {
        setLocating(false);
        showToast('Gagal mengakses sinyal GPS perangkat Anda.', 'warning');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleDockSwitchTo2D = () => {
    const pov = globeRef.current ? globeRef.current.pointOfView() : { lat: DEFAULT_LAT, lng: DEFAULT_LNG };
    triggerCinematicDive(pov.lat, pov.lng, 'Satelit Google Earth', 16);
  };

  const handleConfirm = async (reportId: string) => {
    try {
      const res = await api.post(`/reports/${reportId}/confirm`);
      if (res.data.success) {
        showToast('Terima kasih! Suara konfirmasi Anda telah tercatat.', 'success');
        if (onRefreshReports) onRefreshReports();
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

  // Search / Jump to Location
  const handleJumpToLocation = (loc: LocationPreset) => {
    if (!globeRef.current) return;
    globeRef.current.pointOfView({ lat: loc.lat, lng: loc.lng, altitude: 0.75 }, 1300);
    showToast(`📍 Meluncur ke: ${loc.name} (${loc.region})`, 'info');
    setIsSearchOpen(false);
    setSearchQuery('');
  };

  const filteredLocations = useMemo(() => {
    if (!searchQuery.trim()) return LOCATION_PRESETS;
    return LOCATION_PRESETS.filter(
      (l) =>
        l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.region.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  // Statistics
  const totalReports = reports.length;
  const resolvedReports = reports.filter((r) => r.status === 'resolved').length;
  const inProgressReports = reports.filter((r) => r.status === 'in_progress' || r.status === 'verified').length;
  const resolutionRate = totalReports > 0 ? Math.round((resolvedReports / totalReports) * 100) : 0;

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#020617]">
      {/* 3D WebGL Canvas Container */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* ── Top Left: Glassmorphic Statistics & Navigation Card ── */}
      <div className="absolute top-4 left-4 z-20 pointer-events-auto max-w-[300px] transition-all duration-300">
        <div className="rounded-3xl p-4 shadow-2xl backdrop-blur-2xl border bg-slate-900/90 border-slate-800 text-white">
          {/* Header */}
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                <GlobeIcon size={17} />
              </div>
              <div>
                <h3 className="text-xs font-black tracking-wider uppercase flex items-center gap-1.5">
                  <span>UrbanPulse 3D</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                </h3>
                <span className="text-[10px] text-slate-400 font-medium">Bumi & GIS Kota Global</span>
              </div>
            </div>
            <button
              onClick={() => setStatsExpanded((v) => !v)}
              className="text-xs text-slate-400 hover:text-blue-400 cursor-pointer p-1"
            >
              {statsExpanded ? 'Tutup' : 'Buka'}
            </button>
          </div>

          {/* Body */}
          {statsExpanded && (
            <div className="pt-3 space-y-3">
              {/* Quick Search & Jump to Location */}
              <div className="relative">
                <div className="flex items-center gap-2 bg-slate-800/80 rounded-xl px-3 py-1.5 border border-slate-700/80 focus-within:border-blue-500 transition">
                  <Search size={14} className="text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setIsSearchOpen(true);
                    }}
                    onFocus={() => setIsSearchOpen(true)}
                    placeholder="Lompat ke kota / alamat..."
                    className="w-full bg-transparent text-xs text-white placeholder-slate-400 outline-hidden font-medium"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setIsSearchOpen(false);
                      }}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                {/* Search Dropdown Results */}
                {isSearchOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-40 max-h-48 overflow-y-auto">
                    {filteredLocations.map((loc) => (
                      <button
                        key={loc.name}
                        onClick={() => handleJumpToLocation(loc)}
                        className="w-full px-3.5 py-2 text-left text-xs font-semibold hover:bg-blue-600/30 flex items-center justify-between border-b border-slate-800/50 cursor-pointer transition text-slate-200 hover:text-white"
                      >
                        <span className="flex items-center gap-2">
                          <MapPin size={13} className={loc.isIndo ? 'text-blue-400' : 'text-slate-400'} />
                          <span>{loc.name}</span>
                        </span>
                        <span className="text-[9px] text-slate-400 font-mono">
                          {loc.region}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Statistics */}
              <div>
                <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                  Laporan Terpetakan
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-black tracking-tight text-blue-400">
                    {totalReports.toLocaleString()}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-400 bg-emerald-950/70 border border-emerald-800/50 px-2 py-0.5 rounded-full flex items-center gap-0.5">
                    <TrendingUp size={11} /> {resolutionRate}% Tuntas
                  </span>
                </div>
              </div>

              {/* Progress bars */}
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-[11px] font-medium text-slate-300">
                  <span>Selesai Ditangani</span>
                  <span className="font-bold text-emerald-400">{resolvedReports}</span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500 shadow-xs shadow-emerald-400"
                    style={{ width: `${resolutionRate}%` }}
                  />
                </div>

                <div className="flex justify-between text-[11px] font-medium text-slate-300 pt-1">
                  <span>Sedang Dikerjakan</span>
                  <span className="font-bold text-purple-400">{inProgressReports}</span>
                </div>
              </div>

              {/* Visual Texture Switcher & Mode Toggles */}
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  Permukaan Bumi:
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  <button
                    onClick={() => setVisualMode('satellite')}
                    className={`px-2.5 py-1.5 rounded-xl font-bold cursor-pointer transition border flex items-center justify-center gap-1.5 ${
                      visualMode === 'satellite'
                        ? 'bg-blue-600 text-white border-blue-400 shadow-md shadow-blue-600/30'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <span>🌍 Siang</span>
                    {visualMode === 'satellite' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>}
                  </button>

                  <button
                    onClick={() => setVisualMode('night')}
                    className={`px-2.5 py-1.5 rounded-xl font-bold cursor-pointer transition border flex items-center justify-center gap-1.5 ${
                      visualMode === 'night'
                        ? 'bg-blue-600 text-white border-blue-400 shadow-md shadow-blue-600/30'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <span>🌃 Malam</span>
                    {visualMode === 'night' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>}
                  </button>
                </div>

                {/* Layer & Feature Mode Toggles */}
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider pt-1">
                  Kontrol Fitur & Mode:
                </div>
                <div className="space-y-1.5 text-[11px]">
                  {/* Auto Rotate Toggle */}
                  <button
                    onClick={() => setAutoRotate((v) => !v)}
                    className={`w-full px-2.5 py-1.5 rounded-xl font-semibold border flex items-center justify-between cursor-pointer transition ${
                      autoRotate
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60'
                        : 'bg-slate-800/80 text-slate-400 border-slate-700/70 hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <RotateCw size={13} className={autoRotate ? 'animate-spin text-emerald-400' : 'text-slate-400'} />
                      <span>Rotasi Otomatis</span>
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-bold">
                      <span className={`w-2 h-2 rounded-full ${autoRotate ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`}></span>
                      <span>{autoRotate ? 'AKTIF' : 'MATI'}</span>
                    </span>
                  </button>

                  {/* Hotspot Toggle */}
                  <button
                    onClick={() => setShowHotspots((v) => !v)}
                    disabled={loadingHotspots}
                    className={`w-full px-2.5 py-1.5 rounded-xl font-semibold border flex items-center justify-between cursor-pointer transition ${
                      showHotspots
                        ? 'bg-red-950/60 text-red-300 border-red-700/60'
                        : 'bg-slate-800/80 text-slate-400 border-slate-700/70 hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {loadingHotspots ? (
                        <Loader2 size={13} className="animate-spin text-red-400" />
                      ) : (
                        <Flame size={13} className={showHotspots ? 'text-red-400' : 'text-slate-400'} />
                      )}
                      <span>Zona Hotspot DBSCAN</span>
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-bold">
                      <span className={`w-2 h-2 rounded-full ${showHotspots ? 'bg-red-400 animate-pulse' : 'bg-slate-600'}`}></span>
                      <span>{showHotspots ? 'ON' : 'OFF'}</span>
                    </span>
                  </button>

                  {/* Arcs Toggle */}
                  <button
                    onClick={() => setShowArcs((v) => !v)}
                    className={`w-full px-2.5 py-1.5 rounded-xl font-semibold border flex items-center justify-between cursor-pointer transition ${
                      showArcs
                        ? 'bg-indigo-950/60 text-indigo-300 border-indigo-700/60'
                        : 'bg-slate-800/80 text-slate-400 border-slate-700/70 hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Activity size={13} className={showArcs ? 'text-indigo-400' : 'text-slate-400'} />
                      <span>Koneksi Arcs 3D</span>
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-bold">
                      <span className={`w-2 h-2 rounded-full ${showArcs ? 'bg-indigo-400 animate-pulse' : 'bg-slate-600'}`}></span>
                      <span>{showArcs ? 'ON' : 'OFF'}</span>
                    </span>
                  </button>

                  {/* Labels Toggle */}
                  <button
                    onClick={() => setShowLabels((v) => !v)}
                    className={`w-full px-2.5 py-1.5 rounded-xl font-semibold border flex items-center justify-between cursor-pointer transition ${
                      showLabels
                        ? 'bg-sky-950/60 text-sky-300 border-sky-700/60'
                        : 'bg-slate-800/80 text-slate-400 border-slate-700/70 hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Compass size={13} className={showLabels ? 'text-sky-400' : 'text-slate-400'} />
                      <span>Label Kota & Alamat</span>
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-bold">
                      <span className={`w-2 h-2 rounded-full ${showLabels ? 'bg-sky-400 animate-pulse' : 'bg-slate-600'}`}></span>
                      <span>{showLabels ? 'ON' : 'OFF'}</span>
                    </span>
                  </button>

                  {/* Quick Dive to 2D Satellite Street View */}
                  {onSwitchTo2D && (
                    <button
                      onClick={handleDockSwitchTo2D}
                      className="w-full mt-1 px-2.5 py-2 rounded-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md shadow-blue-600/30 border border-blue-400 flex items-center justify-center gap-1.5 cursor-pointer transition text-[11px]"
                    >
                      <Layers size={13} />
                      <span>🛰️ Satelit Google Earth (Detail Jalan)</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Top Right: Futuristic Floating Dock Controls ── */}
      <div className="absolute top-4 right-4 z-40 flex flex-col items-end gap-2 pointer-events-auto max-w-[280px]">
        {/* Google Earth Satellite Street View Switcher */}
        {onSwitchTo2D && (
          <button
            onClick={handleDockSwitchTo2D}
            className="px-4 py-2.5 rounded-2xl shadow-2xl border font-black text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0 backdrop-blur-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-400 shadow-blue-500/30"
            title="Beralih ke Mode Google Earth Satelit (Detail Jalan, Bangunan & Gang Mikro)"
          >
            <Layers size={16} />
            <span>🛰️ Satelit Google Earth (Detail Jalan)</span>
          </button>
        )}

        {/* Hotspot Layer Toggle (DBSCAN) */}
        <button
          onClick={() => setShowHotspots((v) => !v)}
          disabled={loadingHotspots}
          className={`px-3.5 py-2 rounded-2xl shadow-xl border font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0 backdrop-blur-xl ${
            showHotspots
              ? 'bg-red-600 text-white border-red-500 shadow-red-500/30 ring-2 ring-red-400'
              : 'bg-slate-900/90 text-slate-200 hover:text-red-400 border-slate-800 hover:bg-slate-800'
          }`}
          title="Layer Klaster Hotspot Spasial DBSCAN (Cincin Radar Berdenyut)"
        >
          {loadingHotspots ? (
            <Loader2 size={15} className="animate-spin text-red-400" />
          ) : (
            <Flame size={15} className={showHotspots ? 'text-white' : 'text-red-400'} />
          )}
          <span>{showHotspots ? 'Hotspot: ON' : 'Zona Hotspot'}</span>
        </button>

        {/* Arcs Toggle (3D Curved Beziers) */}
        <button
          onClick={() => setShowArcs((v) => !v)}
          className={`px-3.5 py-2 rounded-2xl shadow-xl border font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0 backdrop-blur-xl ${
            showArcs
              ? 'bg-indigo-600 text-white border-indigo-500 shadow-indigo-500/30'
              : 'bg-slate-900/90 text-slate-200 hover:text-indigo-400 border-slate-800 hover:bg-slate-800'
          }`}
          title="Koneksi Arcs 3D Antar Laporan dan Titik Warga"
        >
          <Activity size={15} className={showArcs ? 'text-white' : 'text-indigo-400'} />
          <span>{showArcs ? 'Arcs: ON' : 'Koneksi Arcs'}</span>
        </button>

        {/* City & Country Labels Toggle */}
        <button
          onClick={() => setShowLabels((v) => !v)}
          className={`px-3.5 py-2 rounded-2xl shadow-xl border font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0 backdrop-blur-xl ${
            showLabels
              ? 'bg-blue-600 text-white border-blue-500 shadow-blue-500/30'
              : 'bg-slate-900/90 text-slate-200 hover:text-blue-400 border-slate-800 hover:bg-slate-800'
          }`}
          title="Tampilkan Label Kota & Wilayah di Dunia"
        >
          <Compass size={15} className={showLabels ? 'text-white' : 'text-blue-400'} />
          <span>{showLabels ? 'Label Kota: ON' : 'Label Kota'}</span>
        </button>

        {/* GPS Locate Me */}
        <button
          onClick={handleLocateMe}
          disabled={locating}
          className="px-3.5 py-2 rounded-2xl shadow-xl border font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0 backdrop-blur-xl bg-slate-900/90 text-white hover:text-blue-400 border-slate-800 hover:bg-slate-800"
          title="Arahkan Globe ke Posisi GPS Saya"
        >
          {locating ? (
            <Loader2 size={15} className="animate-spin text-blue-400" />
          ) : (
            <Navigation size={15} className="text-blue-400" />
          )}
          <span>Lokasi Saya</span>
        </button>

        {/* Vertical Zoom & Preset Controls */}
        <div className="flex flex-col rounded-2xl shadow-2xl border backdrop-blur-xl overflow-hidden mt-1 bg-slate-900/90 border-slate-800 text-white">
          <button
            onClick={handleZoomIn}
            className="p-2.5 hover:bg-blue-600 transition cursor-pointer border-b border-slate-800"
            title="Perbesar (Zoom In)"
          >
            <Plus size={16} />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-2.5 hover:bg-blue-600 transition cursor-pointer border-b border-slate-800"
            title="Perkecil (Zoom Out)"
          >
            <Minus size={16} />
          </button>
          <button
            onClick={() => setAutoRotate((v) => !v)}
            className={`p-2.5 transition cursor-pointer border-b border-slate-800 ${
              autoRotate ? 'text-blue-400 bg-blue-950/60' : 'hover:bg-blue-600'
            }`}
            title="Putar Globe Otomatis (Auto-Rotate)"
          >
            <RotateCw size={16} className={autoRotate ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={handleFocusIndonesia}
            className="p-2.5 hover:bg-blue-600 transition cursor-pointer border-b border-slate-800"
            title="Fokus Wilayah Indonesia"
          >
            <span className="text-xs font-black">ID</span>
          </button>
          <button
            onClick={handleFocusGlobal}
            className="p-2.5 hover:bg-blue-600 transition cursor-pointer"
            title="Tampilan Global Seluruh Dunia"
          >
            <GlobeIcon size={16} />
          </button>
        </div>
      </div>

      {/* ── Bottom Floating Card: Selected Report 3D Inspector ── */}
      {activeReport && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-lg pointer-events-auto animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div className="rounded-3xl p-4 shadow-2xl backdrop-blur-2xl border bg-slate-900/95 border-slate-800 text-white">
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
                className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 cursor-pointer transition"
              >
                <X size={15} />
              </button>
            </div>

            {/* Title & Description */}
            <div className="mt-1">
              <h4 className="font-black text-base leading-snug mb-1">
                {activeReport.title}
              </h4>
              <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                {activeReport.description}
              </p>
              {activeReport.location?.coordinates && (
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/80">
                  <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                    <MapPin size={12} className="text-blue-400 flex-shrink-0" />
                    <span>
                      {activeReport.location.coordinates[1].toFixed(5)}, {activeReport.location.coordinates[0].toFixed(5)}
                    </span>
                  </div>
                  {onSwitchTo2D && (
                    <button
                      onClick={() =>
                        triggerCinematicDive(
                          activeReport.location.coordinates[1],
                          activeReport.location.coordinates[0],
                          activeReport.title,
                          17
                        )
                      }
                      className="text-[11px] font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer transition"
                    >
                      <Eye size={12} />
                      <span>Lihat Satelit Google Earth</span>
                    </button>
                  )}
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
            <div className="flex items-center justify-between border-t border-slate-800 mt-3 pt-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                <ThumbsUp size={14} className="text-blue-400" />
                <span>{activeReport.confirmation_count || 0} warga mendukung</span>
              </div>

              <div className="flex items-center gap-2">
                {onOpenDiscussion && (
                  <button
                    onClick={() => onOpenDiscussion(activeReport)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold cursor-pointer transition flex items-center gap-1.5"
                  >
                    <MessageSquare size={13} className="text-blue-400" />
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
        <div className="rounded-2xl px-3.5 py-2.5 shadow-lg border backdrop-blur-xl space-y-1.5 bg-slate-900/90 border-slate-800 text-white">
          <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1">
            Status Pin Laporan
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
                <span className="text-[10px] font-bold text-slate-300">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Cinematic Atmospheric Dive HUD Overlay ── */}
      {isDiving && (
        <div className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center bg-radial from-transparent via-blue-950/40 to-slate-950/80 animate-in fade-in duration-300 backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-3 animate-pulse">
            <div className="w-16 h-16 rounded-full border-4 border-t-cyan-400 border-r-blue-500 border-b-transparent border-l-transparent animate-spin flex items-center justify-center shadow-lg shadow-cyan-500/50">
              <Compass size={24} className="text-cyan-300 animate-bounce" />
            </div>
            <div className="bg-slate-900/95 border border-cyan-400/80 px-5 py-2.5 rounded-2xl shadow-2xl shadow-cyan-500/30 text-white flex flex-col items-center">
              <span className="text-xs font-black tracking-widest uppercase text-cyan-300 flex items-center gap-1.5">
                <Sparkles size={14} className="animate-spin" /> Menembus Atmosfer...
              </span>
              <span className="text-[11px] text-slate-300 font-semibold mt-0.5">
                Zooming ke {diveLabel}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
