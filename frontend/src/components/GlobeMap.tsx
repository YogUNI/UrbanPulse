import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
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
  Check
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

// ─── Global & Indonesian City Markers ───────────────────────────────────────
interface CityMarker {
  name: string;
  lat: number;
  lng: number;
  size: number;
  color: string;
  isIndo?: boolean;
}

const WORLD_CITIES: CityMarker[] = [
  // Kepulauan Indonesia
  { name: 'DKI Jakarta', lat: -6.2088, lng: 106.8456, size: 1.4, color: '#38bdf8', isIndo: true },
  { name: 'Surabaya', lat: -7.2575, lng: 112.7521, size: 1.1, color: '#60a5fa', isIndo: true },
  { name: 'Bandung', lat: -6.9175, lng: 107.6191, size: 1.1, color: '#60a5fa', isIndo: true },
  { name: 'Medan', lat: 3.5952, lng: 98.6722, size: 1.1, color: '#60a5fa', isIndo: true },
  { name: 'Semarang', lat: -6.9667, lng: 110.4167, size: 1.0, color: '#93c5fd', isIndo: true },
  { name: 'Makassar', lat: -5.1477, lng: 119.4327, size: 1.1, color: '#60a5fa', isIndo: true },
  { name: 'Palembang', lat: -2.9761, lng: 104.7754, size: 1.0, color: '#93c5fd', isIndo: true },
  { name: 'Denpasar (Bali)', lat: -8.6705, lng: 115.2126, size: 1.2, color: '#38bdf8', isIndo: true },
  { name: 'Yogyakarta', lat: -7.7956, lng: 110.3695, size: 1.0, color: '#93c5fd', isIndo: true },
  { name: 'IKN Nusantara', lat: -0.9723, lng: 116.7088, size: 1.3, color: '#22c55e', isIndo: true },
  { name: 'Balikpapan', lat: -1.2379, lng: 116.8529, size: 1.0, color: '#93c5fd', isIndo: true },
  { name: 'Jayapura', lat: -2.5916, lng: 140.6690, size: 1.0, color: '#93c5fd', isIndo: true },
  { name: 'Banda Aceh', lat: 5.5483, lng: 95.3238, size: 1.0, color: '#93c5fd', isIndo: true },
  // Hub Internasional
  { name: 'Singapura', lat: 1.3521, lng: 103.8198, size: 1.0, color: '#cbd5e1' },
  { name: 'Kuala Lumpur', lat: 3.1390, lng: 101.6869, size: 1.0, color: '#cbd5e1' },
  { name: 'Tokyo', lat: 35.6762, lng: 139.6503, size: 1.1, color: '#cbd5e1' },
  { name: 'Sydney', lat: -33.8688, lng: 151.2093, size: 1.0, color: '#cbd5e1' },
  { name: 'London', lat: 51.5074, lng: -0.1278, size: 1.1, color: '#cbd5e1' },
  { name: 'New York', lat: 40.7128, lng: -74.0060, size: 1.1, color: '#cbd5e1' },
];

export type GlobeTextureMode = 'satellite' | 'night' | 'polygonal';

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

  // Settings & Visual states
  const [textureMode, setTextureMode] = useState<GlobeTextureMode>('satellite');
  const [autoRotate, setAutoRotate] = useState(true);
  const [showArcs, setShowArcs] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showHotspots, setShowHotspots] = useState(false);
  const [loadingHotspots, setLoadingHotspots] = useState(false);
  const [hotspots, setHotspots] = useState<HotspotCluster[]>([]);
  const [countries, setCountries] = useState<any[]>([]);
  const [hoveredCountry, setHoveredCountry] = useState<any | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [activeReport, setActiveReport] = useState<Report | null>(null);
  const [statsExpanded, setStatsExpanded] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Default coordinate: Jakarta, Indonesia
  const DEFAULT_LAT = -6.2088;
  const DEFAULT_LNG = 106.8456;

  // ─── Load Countries GeoJSON (Local 100% offline) ───────────────────────────
  useEffect(() => {
    fetch('/countries.geojson')
      .then((res) => res.json())
      .then((data) => {
        if (data.features) {
          setCountries(data.features);
        }
      })
      .catch((err) => {
        console.warn('Gagal memuat /countries.geojson lokal:', err);
      });
  }, []);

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
    for (let i = 0; i < Math.min(validReports.length, 10); i++) {
      const nextIdx = (i + 1) % validReports.length;
      const [lng1, lat1] = validReports[i].location.coordinates;
      const [lng2, lat2] = validReports[nextIdx].location.coordinates;

      arcs.push({
        startLat: lat1,
        startLng: lng1,
        endLat: lat2,
        endLng: lng2,
        color: ['rgba(99, 102, 241, 0.85)', 'rgba(168, 85, 247, 0.85)'],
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
        altitude: 0.018,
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
        altitude: 0.022,
      });
    }

    // 3. Coordinate Picker Marker
    if (selectedCoord) {
      data.push({
        type: 'picker',
        id: 'picked-coord',
        lat: selectedCoord.lat,
        lng: selectedCoord.lng,
        altitude: 0.026,
      });
    }

    return data;
  }, [reports, userLocation, selectedCoord]);

  // ─── Initialize Globe Instance ────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // Pick texture according to mode
    let globeImg = '/textures/earth-blue-marble.jpg';
    let bumpImg = '/textures/earth-topology.png';
    let bgImg: string | null = '/textures/night-sky.png';

    if (textureMode === 'night') {
      globeImg = '/textures/earth-night.jpg';
      bumpImg = '/textures/earth-topology.png';
      bgImg = '/textures/night-sky.png';
    } else if (textureMode === 'polygonal') {
      globeImg = '';
      bumpImg = '';
      bgImg = '/textures/night-sky.png';
    }

    const globe = new (Globe as any)(containerRef.current)
      .width(width)
      .height(height)
      .globeImageUrl(globeImg)
      .bumpImageUrl(bumpImg)
      .backgroundImageUrl(bgImg)
      .backgroundColor('#020617')
      .showAtmosphere(true)
      .atmosphereColor('#38bdf8')
      .atmosphereAltitude(0.22);

    globeRef.current = globe;

    // Controls setup
    const controls = globe.controls();
    if (controls) {
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 0.5;
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.minDistance = 140;
      controls.maxDistance = 650;
    }

    // Focus camera on Indonesia initially
    globe.pointOfView({ lat: DEFAULT_LAT, lng: DEFAULT_LNG, altitude: 2.2 }, 0);

    // Globe Click Handler (for coordinate picker)
    globe.onGlobeClick(({ lat, lng }: { lat: number; lng: number }) => {
      if (pickerMode && onCoordSelect) {
        onCoordSelect({ lat, lng });
        showToast('📍 Titik koordinat dipilih pada 3D Globe!', 'success');
      }
    });

    // Custom Three.js Lighting
    const scene = globe.scene();
    if (scene) {
      const ambientLight = new THREE.AmbientLight(0xffffff, textureMode === 'night' ? 0.9 : 1.3);
      scene.add(ambientLight);

      const dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
      dirLight.position.set(150, 200, 150);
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
  }, [textureMode]);

  // ─── Update Layers on Prop / State Changes ────────────────────────────────
  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;

    // 1. Controls auto-rotate
    const controls = globe.controls();
    if (controls) {
      controls.autoRotate = autoRotate;
    }

    // 2. 3D Country Polygons Layer
    if (countries.length > 0) {
      globe
        .polygonsData(countries)
        .polygonGeoJsonGeometry((d: any) => d.geometry)
        .polygonCapColor((d: any) => {
          const isIndo = d.properties?.ADMIN === 'Indonesia';
          const isHovered = hoveredCountry && hoveredCountry.properties?.ADMIN === d.properties?.ADMIN;

          if (isHovered) return 'rgba(56, 189, 248, 0.45)';
          if (isIndo) return 'rgba(37, 99, 235, 0.28)';
          if (textureMode === 'polygonal') return 'rgba(148, 163, 184, 0.15)';
          return 'rgba(255, 255, 255, 0.02)'; // subtle overlay on satellite/night
        })
        .polygonSideColor((d: any) => {
          const isIndo = d.properties?.ADMIN === 'Indonesia';
          return isIndo ? 'rgba(56, 189, 248, 0.6)' : 'rgba(148, 163, 184, 0.2)';
        })
        .polygonStrokeColor((d: any) => {
          const isIndo = d.properties?.ADMIN === 'Indonesia';
          return isIndo ? 'rgba(56, 189, 248, 0.9)' : 'rgba(203, 213, 225, 0.3)';
        })
        .polygonAltitude((d: any) => {
          const isIndo = d.properties?.ADMIN === 'Indonesia';
          const isHovered = hoveredCountry && hoveredCountry.properties?.ADMIN === d.properties?.ADMIN;
          if (isHovered) return 0.04;
          if (isIndo) return 0.025;
          return 0.006;
        })
        .polygonCapCurvatureResolution(2)
        .onPolygonHover((c: any) => setHoveredCountry(c || null))
        .onPolygonClick((d: any) => {
          if (d?.properties?.ADMIN) {
            showToast(`🌐 Negara: ${d.properties.ADMIN}`, 'info');
          }
        });
    }

    // 3. City & Country Labels Layer
    if (showLabels) {
      globe
        .labelsData(WORLD_CITIES)
        .labelLat((d: any) => d.lat)
        .labelLng((d: any) => d.lng)
        .labelText((d: any) => d.name)
        .labelSize((d: any) => d.size)
        .labelDotRadius((d: any) => (d.isIndo ? 0.45 : 0.35))
        .labelColor((d: any) => d.color)
        .labelResolution(2)
        .onLabelClick((d: any) => {
          globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: 0.9 }, 1200);
          showToast(`📍 Terbang ke: ${d.name}`, 'info');
        });
    } else {
      globe.labelsData([]);
    }

    // 4. Dynamic 3D Arcs Layer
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

    // 5. Hotspot Radar Rings Layer (DBSCAN)
    globe
      .ringsData(ringsData)
      .ringLat((d: any) => d.lat)
      .ringLng((d: any) => d.lng)
      .ringColor((d: any) => d.color)
      .ringMaxRadius((d: any) => d.maxRadius)
      .ringPropagationSpeed((d: any) => d.propagationSpeed)
      .ringRepeatPeriod((d: any) => d.repeatPeriod);

    // 6. HTML Markers Data (Reports, GPS, Picker)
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
              <!-- Holographic Pill Badge -->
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

              <!-- Marker Stalk & Surface Dot -->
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
            // Fly smooth to report
            globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: 0.8 }, 1200);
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
  }, [
    countries,
    hoveredCountry,
    showLabels,
    arcsData,
    ringsData,
    htmlMarkersData,
    autoRotate,
    textureMode,
    activeReport,
    pickerMode,
    onSelectReport,
    onCoordSelect,
  ]);

  // ─── Camera Controls ──────────────────────────────────────────────────────
  const handleZoomIn = () => {
    if (!globeRef.current) return;
    const pov = globeRef.current.pointOfView();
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
        showToast('📍 Lokasi GPS Anda berhasil ditemukan!', 'success');

        if (globeRef.current) {
          globeRef.current.pointOfView({ lat: latitude, lng: longitude, altitude: 0.75 }, 1500);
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
  const handleJumpToCity = (city: CityMarker) => {
    if (!globeRef.current) return;
    globeRef.current.pointOfView({ lat: city.lat, lng: city.lng, altitude: 0.8 }, 1300);
    showToast(`📍 Meluncur ke ${city.name}`, 'info');
    setIsSearchOpen(false);
    setSearchQuery('');
  };

  const filteredSearchCities = useMemo(() => {
    if (!searchQuery.trim()) return WORLD_CITIES;
    return WORLD_CITIES.filter((c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase())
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

      {/* ── Hovered Country Tooltip Badge (Top Center) ── */}
      {hoveredCountry && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-in fade-in zoom-in duration-200">
          <div className="bg-slate-900/90 border border-blue-500/60 shadow-xl shadow-blue-500/20 backdrop-blur-xl px-4 py-1.5 rounded-full text-white flex items-center gap-2">
            <GlobeIcon size={14} className="text-blue-400 animate-spin-slow" />
            <span className="font-extrabold text-xs tracking-wider">
              {hoveredCountry.properties?.ADMIN || 'Wilayah Internasional'}
            </span>
            {hoveredCountry.properties?.ISO_A2 && (
              <span className="text-[10px] font-mono bg-blue-600/50 px-1.5 py-0.5 rounded text-blue-200">
                {hoveredCountry.properties.ISO_A2}
              </span>
            )}
          </div>
        </div>
      )}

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
                    {filteredSearchCities.map((city) => (
                      <button
                        key={city.name}
                        onClick={() => handleJumpToCity(city)}
                        className="w-full px-3.5 py-2 text-left text-xs font-semibold hover:bg-blue-600/30 flex items-center justify-between border-b border-slate-800/50 cursor-pointer transition text-slate-200 hover:text-white"
                      >
                        <span className="flex items-center gap-2">
                          <MapPin size={13} className={city.isIndo ? 'text-blue-400' : 'text-slate-400'} />
                          {city.name}
                        </span>
                        {city.isIndo && (
                          <span className="text-[9px] bg-blue-900/60 text-blue-300 font-mono px-1.5 py-0.5 rounded">
                            ID
                          </span>
                        )}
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

              {/* Visual Texture Mode Switcher */}
              <div className="pt-2 border-t border-slate-800">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1.5">
                  Tampilan Tekstur Bumi:
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                  <button
                    onClick={() => setTextureMode('satellite')}
                    className={`px-2 py-1.5 rounded-xl font-bold cursor-pointer transition border flex flex-col items-center gap-0.5 ${
                      textureMode === 'satellite'
                        ? 'bg-blue-600 text-white border-blue-400 shadow-md shadow-blue-600/30'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <span>🌍 Satelit</span>
                    <span className="text-[8px] opacity-75">Blue Marble</span>
                  </button>

                  <button
                    onClick={() => setTextureMode('night')}
                    className={`px-2 py-1.5 rounded-xl font-bold cursor-pointer transition border flex flex-col items-center gap-0.5 ${
                      textureMode === 'night'
                        ? 'bg-blue-600 text-white border-blue-400 shadow-md shadow-blue-600/30'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <span>🌃 Malam</span>
                    <span className="text-[8px] opacity-75">Lampu Kota</span>
                  </button>

                  <button
                    onClick={() => setTextureMode('polygonal')}
                    className={`px-2 py-1.5 rounded-xl font-bold cursor-pointer transition border flex flex-col items-center gap-0.5 ${
                      textureMode === 'polygonal'
                        ? 'bg-blue-600 text-white border-blue-400 shadow-md shadow-blue-600/30'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <span>🌐 Poligon</span>
                    <span className="text-[8px] opacity-75">3D Negara</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Top Right: Futuristic Floating Dock Controls ── */}
      <div className="absolute top-4 right-4 z-20 flex flex-col items-end gap-2 pointer-events-auto">
        {/* Switch to 2D Leaflet Street View */}
        {onSwitchTo2D && (
          <button
            onClick={onSwitchTo2D}
            className="px-3.5 py-2 rounded-2xl shadow-xl border font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0 backdrop-blur-xl bg-slate-900/90 text-white border-slate-800 hover:bg-slate-800"
            title="Beralih ke Peta Jalan 2D (Leaflet) untuk detail gang/jalan mikro"
          >
            <MapIcon size={15} className="text-blue-400" />
            <span>Peta 2D Detail</span>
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
                <div className="flex items-center gap-1 mt-1.5 text-[11px] text-slate-400 font-mono">
                  <MapPin size={12} className="text-blue-400 flex-shrink-0" />
                  <span>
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
    </div>
  );
};
