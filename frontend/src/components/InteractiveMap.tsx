import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Circle, Polygon, Polyline, Pane, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Report, ReportStatus, HotspotCluster } from '../types';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { ThumbsUp, Navigation, Loader2, MessageSquare, Flame, Layers, Sparkles, ShieldAlert, Info, ChevronDown } from 'lucide-react';
import { BeforeAfterGallery } from './BeforeAfterGallery';

// ─── Status Color Palette ───────────────────────────────────────────────────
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

// ─── SVG Marker Icon ────────────────────────────────────────────────────────
const createCustomIcon = (status: ReportStatus) => {
  const color = getStatusColor(status);
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: 3px solid #ffffff;
        box-shadow: 0 3px 8px rgba(0,0,0,0.35);
      "></div>
    `,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -14],
  });
};

const pinPickerIcon = L.divIcon({
  className: 'pin-picker-marker',
  html: `
    <div style="
      width: 32px; height: 32px;
      background-color: #2563eb;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      border: 3px solid #ffffff;
      box-shadow: 0 6px 14px rgba(37,99,235,0.55);
      display: flex; align-items: center; justify-content: center;
    ">
      <div style="transform:rotate(45deg); width:8px; height:8px; background:#fff; border-radius:50%;"></div>
    </div>
  `,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

// GPS Current User Marker Icon with radar wave & directional orientation
const createUserGpsIcon = (heading: number | null) => {
  return L.divIcon({
    className: 'user-gps-marker',
    html: `
      <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;">
        <div style="
          position: absolute;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: rgba(14, 165, 233, 0.25);
          animation: userPulse 2s ease-out infinite;
        "></div>
        ${
          heading !== null && heading !== undefined
            ? `
          <div style="
            position: absolute;
            top: 2px;
            width: 0;
            height: 0;
            border-left: 6px solid transparent;
            border-right: 6px solid transparent;
            border-bottom: 12px solid #0284c7;
            transform-origin: 50% 16px;
            transform: rotate(${heading}deg);
            filter: drop-shadow(0 0 3px rgba(14,165,233,0.8));
          "></div>
        `
            : ''
        }
        <div style="
          position: relative;
          width: 16px;
          height: 16px;
          background: #0284c7;
          border-radius: 50%;
          border: 3px solid #ffffff;
          box-shadow: 0 0 0 3px rgba(2,132,199,0.35), 0 3px 8px rgba(0,0,0,0.3);
          z-index: 2;
        "></div>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
};

// ─── Location Picker Map Event ──────────────────────────────────────────────
const LocationPicker: React.FC<{
  pickerMode: boolean;
  onCoordSelect?: (coord: { lat: number; lng: number }) => void;
}> = ({ pickerMode, onCoordSelect }) => {
  const map = useMapEvents({
    click(e) {
      if (pickerMode && onCoordSelect) {
        onCoordSelect({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    },
  });

  useEffect(() => {
    if (pickerMode) {
      map.closePopup();
    }
  }, [pickerMode, map]);

  return null;
};

// ─── Map Center Tracker (Keeps 2D and 3D in 100% Sync) ─────────────────────
const MapCenterTracker: React.FC<{
  onCenterChange: (coord: { lat: number; lng: number }) => void;
}> = ({ onCenterChange }) => {
  const map = useMapEvents({
    moveend() {
      const c = map.getCenter();
      onCenterChange({ lat: c.lat, lng: c.lng });
    },
  });
  return null;
};

// ─── Coordinate & Distance Helpers ──────────────────────────────────────────
const isValidCoord = (lat: unknown, lng: unknown): lat is number =>
  typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng);

const haversineMeters = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371008.8;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(a));
};

// ─── Map Resize Observer (Prevents 0x0 container NaN errors) ────────────────
const MapResizeHandler: React.FC = () => {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    if (!container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);
  return null;
};

// ─── Map Cinematic Fly-To Helper Controller (Google Maps Gliding Flight) ───
const MapController: React.FC<{
  targetCoord: { lat: number; lng: number; zoom?: number } | null;
}> = ({ targetCoord }) => {
  const map = useMap();
  useEffect(() => {
    if (targetCoord && isValidCoord(targetCoord.lat, targetCoord.lng)) {
      const targetZoom = targetCoord.zoom || 17;
      try {
        map.invalidateSize({ animate: false });
        const size = map.getSize();
        if (size.x > 0 && size.y > 0) {
          // Menggunakan kurva penerbangan sinematik seperti Google Maps (zoom out sejenak saat melayang lalu zoom in mulus ke tujuan)
          map.flyTo([targetCoord.lat, targetCoord.lng], targetZoom, {
            animate: true,
            duration: 2.2,
            easeLinearity: 0.1,
            noMoveStart: false,
          });
        } else {
          map.setView([targetCoord.lat, targetCoord.lng], targetZoom, { animate: false });
        }
      } catch {
        map.setView([targetCoord.lat, targetCoord.lng], targetZoom, { animate: false });
      }
    }
  }, [targetCoord, map]);
  return null;
};

// ─── Map Legend ─────────────────────────────────────────────────────────────
const MapLegend: React.FC = () => {
  const items = [
    { label: 'Pending', color: '#ef4444' },
    { label: 'Tinjauan', color: '#f59e0b' },
    { label: 'Terverifikasi', color: '#3b82f6' },
    { label: 'Dikerjakan', color: '#8b5cf6' },
    { label: 'Selesai', color: '#10b981' },
    { label: 'Ditolak', color: '#6b7280' },
  ];
  return (
    <div className="absolute bottom-5 left-3 z-[400] bg-white/95 backdrop-blur-sm rounded-2xl shadow-lg border border-slate-200/80 px-3.5 py-2.5 space-y-1.5 pointer-events-auto">
      <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-1">
        Status Laporan
      </div>
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-2">
          <div
            className="w-2.5 h-2.5 rounded-full border border-white shadow-xs flex-shrink-0"
            style={{ backgroundColor: item.color }}
          />
          <span className="text-[11px] font-semibold text-slate-700">{item.label}</span>
        </div>
      ))}
    </div>
  );
};

// ─── Main Component ─────────────────────────────────────────────────────────
interface InteractiveMapProps {
  reports: Report[];
  targetLocation?: { lat: number; lng: number; zoom?: number } | null;
  onSelectReport?: (report: Report) => void;
  pickerMode?: boolean;
  selectedCoord?: { lat: number; lng: number } | null;
  onCoordSelect?: (coord: { lat: number; lng: number }) => void;
  onRefreshReports?: () => void;
  onOpenDiscussion?: (report: Report) => void;
  onSwitchTo3D?: (coord?: { lat: number; lng: number }) => void;
  initialCenter?: { lat: number; lng: number; zoom?: number } | null;
  routePath?: Array<{ lat: number; lng: number }>;
  hasBottomRightFab?: boolean;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  reports,
  targetLocation,
  onSelectReport,
  pickerMode = false,
  selectedCoord,
  onCoordSelect,
  onRefreshReports,
  onOpenDiscussion,
  onSwitchTo3D,
  initialCenter,
  routePath,
  hasBottomRightFab = false,
}) => {
  const { showToast } = useToast();
  const hasValidInitial = initialCenter && isValidCoord(initialCenter.lat, initialCenter.lng);
  const defaultCenter: [number, number] = hasValidInitial
    ? [initialCenter.lat, initialCenter.lng]
    : [-6.175392, 106.827153];

  const currentCenterRef = useRef<{ lat: number; lng: number }>({
    lat: defaultCenter[0],
    lng: defaultCenter[1],
  });

  // GPS User location & Heading state
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
    accuracy?: number;
    heading?: number | null;
  } | null>(
    hasValidInitial ? { lat: initialCenter.lat, lng: initialCenter.lng } : null
  );
  const [userHeading, setUserHeading] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [hasAutoLocated, setHasAutoLocated] = useState(false);
  const autoLocatedRef = useRef(false);
  const [flyTarget, setFlyTarget] = useState<{ lat: number; lng: number; zoom?: number } | null>(
    hasValidInitial ? { lat: initialCenter.lat, lng: initialCenter.lng, zoom: initialCenter.zoom || 17 } : null
  );

  // Sync initialCenter when transitioning from 3D Globe with new target coordinate
  useEffect(() => {
    if (initialCenter && isValidCoord(initialCenter.lat, initialCenter.lng)) {
      setFlyTarget({ lat: initialCenter.lat, lng: initialCenter.lng, zoom: initialCenter.zoom || 17 });
      setUserLocation({ lat: initialCenter.lat, lng: initialCenter.lng });
    }
  }, [initialCenter]);

  // Respon trigger terbang ke lokasi spesifik (misal dari kartu laporan yang diklik)
  useEffect(() => {
    if (targetLocation && isValidCoord(targetLocation.lat, targetLocation.lng)) {
      setFlyTarget({ lat: targetLocation.lat, lng: targetLocation.lng, zoom: targetLocation.zoom || 17 });
    }
  }, [targetLocation]);

  // Otomatis deteksi orientasi / kompas perangkat (Device Orientation / Compass)
  useEffect(() => {
    const handleOrientation = (e: DeviceOrientationEvent) => {
      // webkitCompassHeading untuk perangkat iOS / mobile Safari, alpha untuk Chrome / Android
      let compassHeading: number | null = null;
      if ((e as any).webkitCompassHeading !== undefined) {
        compassHeading = (e as any).webkitCompassHeading;
      } else if (e.alpha !== null) {
        compassHeading = 360 - e.alpha;
      }
      if (compassHeading !== null) {
        setUserHeading(Math.round(compassHeading));
      }
    };

    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', handleOrientation, true);
    }
    return () => {
      if (window.DeviceOrientationEvent) {
        window.removeEventListener('deviceorientation', handleOrientation, true);
      }
    };
  }, []);

  // Otomatis minta GPS saat user/warga pertama kali membuka peta / login
  useEffect(() => {
    if (autoLocatedRef.current || hasAutoLocated) return;
    if (!navigator.geolocation) return;

    autoLocatedRef.current = true;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy, heading } = pos.coords;
        const hd = heading !== null && !isNaN(heading) ? heading : null;
        setUserLocation({ lat: latitude, lng: longitude, accuracy, heading: hd });
        if (hd !== null) setUserHeading(hd);
        // Otomatis geser peta langsung ke lokasi user dengan zoom yang pas
        setFlyTarget({ lat: latitude, lng: longitude, zoom: 16 });
        setLocating(false);
        setHasAutoLocated(true);
        showToast('📍 Peta otomatis disesuaikan ke lokasi Anda!', 'success');
      },
      (err) => {
        setLocating(false);
        setHasAutoLocated(true);
        // Jika user tidak mengizinkan, peta tetap di lokasi default tanpa crash
        console.log('Auto geolocation status:', err.message);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, [hasAutoLocated, showToast]);

  // Hotspot Clusters state (DBSCAN)
  const [showHotspots, setShowHotspots] = useState(false);
  const [hotspots, setHotspots] = useState<HotspotCluster[]>([]);
  const [loadingHotspots, setLoadingHotspots] = useState(false);

  // AI Spatial Heatmap state (Gaussian KDE)
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [heatmapPoints, setHeatmapPoints] = useState<Array<{ lat: number; lng: number; intensity: number }>>([]);
  const [loadingHeatmap, setLoadingHeatmap] = useState(false);

  // Per-report inline AI risk check state inside popup
  const [riskChecks, setRiskChecks] = useState<Record<string, { risk_percentage: number; risk_level: string; color: string; recommendation: string }>>({});
  const [riskLoadingId, setRiskLoadingId] = useState<string | null>(null);

  useEffect(() => {
    if (showHotspots) {
      setLoadingHotspots(true);
      api.get('/analytics/hotspots')
        .then((res) => {
          if (res.data.success && res.data.data?.length > 0) {
            const latest = res.data.data[0];
            const parsed = latest.value_json?.hotspots || [];
            setHotspots(parsed);
            if (parsed.length > 0) {
              showToast(`🔥 ${parsed.length} Zona Hotspot Rawan (DBSCAN) berhasil dimuat!`, 'info');
            } else {
              showToast('Belum ada zona hotspot terkonsentrasi yang terdeteksi.', 'info');
            }
          } else {
            showToast('Data clustering hotspot belum tersedia di sistem.', 'info');
          }
        })
        .catch(() => {
          showToast('Gagal memuat layer hotspot spasial', 'error');
        })
        .finally(() => {
          setLoadingHotspots(false);
        });
    }
  }, [showHotspots, showToast]);

  useEffect(() => {
    if (showHeatmap) {
      setLoadingHeatmap(true);
      api.get('/analytics/ai/heatmap')
        .then((res) => {
          const pts = res.data?.data?.grid_points || [];
          setHeatmapPoints(pts);
          if (pts.length > 0) {
            showToast(`🌡️ Heatmap AI (${pts.length} titik kepadatan) aktif!`, 'info');
          } else {
            showToast('Belum cukup laporan untuk membuat Heatmap AI.', 'info');
          }
        })
        .catch(() => {
          showToast('Gagal memuat layer Heatmap AI', 'error');
        })
        .finally(() => {
          setLoadingHeatmap(false);
        });
    }
  }, [showHeatmap, showToast]);

  const handleCheckReportRisk = async (report: Report) => {
    if (!Array.isArray(report.location?.coordinates) || report.location.coordinates.length < 2) return;
    const lng = Number(report.location.coordinates[0]);
    const lat = Number(report.location.coordinates[1]);
    if (!isValidCoord(lat, lng)) return;
    setRiskLoadingId(report.id);
    try {
      const res = await api.post('/analytics/ai/predict-risk', {
        latitude: lat,
        longitude: lng,
        confirmation_count: report.confirmation_count || 0,
      });
      if (res.data.success) {
        setRiskChecks((prev) => ({ ...prev, [report.id]: res.data.data }));
      }
    } catch {
      showToast('Gagal mengecek prediksi risiko AI', 'error');
    } finally {
      setRiskLoadingId(null);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      showToast('Browser Anda tidak mendukung deteksi lokasi (GPS)', 'error');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy, heading } = pos.coords;
        const hd = heading !== null && !isNaN(heading) ? heading : userHeading;
        const coords = { lat: latitude, lng: longitude, accuracy, heading: hd };
        setUserLocation(coords);
        if (hd !== null) setUserHeading(hd);
        setFlyTarget({ lat: latitude, lng: longitude, zoom: 16 });
        setLocating(false);
        showToast('📍 Lokasi Anda berhasil ditemukan!', 'success');

        // Jika sedang dalam mode buat laporan (picker), langsung pasang titik di GPS pengguna
        if (pickerMode && onCoordSelect) {
          onCoordSelect({ lat: latitude, lng: longitude });
        }
      },
      (err) => {
        setLocating(false);
        let msg = 'Gagal mengakses GPS';
        if (err.code === err.PERMISSION_DENIED) {
          msg = 'Izin akses lokasi ditolak di browser Anda.';
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          msg = 'Sinyal lokasi tidak tersedia.';
        } else if (err.code === err.TIMEOUT) {
          msg = 'Waktu permintaan lokasi habis.';
        }
        showToast(msg, 'warning');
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
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Gagal memberikan konfirmasi', 'error');
    }
  };

  // Map Tile Mode (Default: streets / Peta Jalan Bersih, dengan opsi Satelit Esri)
  const [tileMode, setTileMode] = useState<'satellite' | 'streets'>('streets');

  return (
    <div className="relative w-full h-full">
      <MapContainer
        center={defaultCenter}
        zoom={initialCenter?.zoom ? Math.max(13, initialCenter.zoom - 3) : 13}
        scrollWheelZoom={true}
        wheelDebounceTime={40}
        wheelPxPerZoomLevel={90}
        zoomAnimation={true}
        zoomAnimationThreshold={8}
        fadeAnimation={true}
        markerZoomAnimation={true}
        inertia={true}
        inertiaDeceleration={3000}
        inertiaMaxSpeed={2000}
        easeLinearity={0.2}
        className={`w-full h-full ${pickerMode ? 'picker-active' : ''}`}
      >
        {tileMode === 'satellite' ? (
          <>
            <TileLayer
              attribution='Tiles &copy; Esri &mdash; DigitalGlobe, GeoEye, Earthstar Geographics'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              maxZoom={19}
              keepBuffer={8}
              updateWhenIdle={false}
              updateWhenZooming={false}
            />
            <TileLayer
              attribution='&copy; Esri'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
              maxZoom={19}
              keepBuffer={8}
              updateWhenIdle={false}
              updateWhenZooming={false}
            />
          </>
        ) : (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
            keepBuffer={8}
            updateWhenIdle={false}
            updateWhenZooming={false}
          />
        )}

        <LocationPicker pickerMode={pickerMode} onCoordSelect={onCoordSelect} />
        <MapResizeHandler />
        <MapController targetCoord={flyTarget} />
        <MapCenterTracker onCenterChange={(c) => { currentCenterRef.current = c; }} />

        {/* User GPS Pin + Accuracy Circle */}
        {userLocation && isValidCoord(userLocation.lat, userLocation.lng) && (
          <>
            <Marker position={[userLocation.lat, userLocation.lng]} icon={createUserGpsIcon(userHeading ?? userLocation.heading ?? null)}>
              <Popup>
                <div className="text-xs font-bold text-slate-800">
                  📍 Posisi Anda Saat Ini
                  {userHeading !== null && (
                    <div className="text-[10px] text-sky-600 font-semibold mt-0.5">
                      Arah Kompas: {userHeading}°
                    </div>
                  )}
                  <div className="text-[10px] text-slate-500 font-normal mt-0.5">
                    Akurasi GPS: ~{Math.round(userLocation.accuracy || 15)} meter
                  </div>
                </div>
              </Popup>
            </Marker>
            {userLocation.accuracy && (
              <Circle
                center={[userLocation.lat, userLocation.lng]}
                radius={userLocation.accuracy}
                interactive={false}
                pathOptions={{
                  color: '#0284c7',
                  fillColor: '#38bdf8',
                  fillOpacity: 0.12,
                  weight: 1,
                }}
              />
            )}
          </>
        )}

        {/* Picked location pin + 50m dedup buffer */}
        {selectedCoord && isValidCoord(selectedCoord.lat, selectedCoord.lng) && (
          <>
            <Marker position={[selectedCoord.lat, selectedCoord.lng]} icon={pinPickerIcon}>
              <Popup>
                <div className="text-xs font-semibold text-slate-800">
                  📍 Titik Laporan Terpilih
                  <br />
                  <span className="text-[10px] text-slate-500 font-mono">
                    {selectedCoord.lat.toFixed(6)}, {selectedCoord.lng.toFixed(6)}
                  </span>
                </div>
              </Popup>
            </Marker>
            <Circle
              center={[selectedCoord.lat, selectedCoord.lng]}
              radius={50}
              interactive={false}
              pathOptions={{
                color: '#2563eb',
                fillColor: '#60a5fa',
                fillOpacity: 0.18,
                dashArray: '6 4',
                weight: 2,
              }}
            />
          </>
        )}

        {/* ── AI Gaussian KDE Heatmap Layer (Blurred Smooth Thermal Pane) ── */}
        {showHeatmap && (
          <Pane name="heatmapPane" className="leaflet-heatmap-pane" style={{ zIndex: 350 }}>
            {heatmapPoints.map((pt, idx) => {
              if (!isValidCoord(pt.lat, pt.lng)) return null;
              const color = pt.intensity >= 0.7 ? '#ef4444' : pt.intensity >= 0.45 ? '#f97316' : '#facc15';
              return (
                <Circle
                  key={`hm-${idx}`}
                  center={[pt.lat, pt.lng]}
                  radius={160 + pt.intensity * 190}
                  interactive={false}
                  pathOptions={{
                    stroke: false,
                    fillColor: color,
                    fillOpacity: Math.min(0.75, 0.25 + pt.intensity * 0.5),
                  }}
                />
              );
            })}
          </Pane>
        )}

        {/* ── Officer Optimized Route Polyline (TSP) ── */}
        {Array.isArray(routePath) && routePath.length >= 2 && (
          <Polyline
            positions={routePath
              .filter((p) => isValidCoord(p.lat, p.lng))
              .map((p) => [p.lat, p.lng] as [number, number])}
            pathOptions={{
              color: '#06b6d4',
              weight: 4,
              opacity: 0.9,
              dashArray: '8 8',
            }}
          />
        )}

        {/* ── DBSCAN Spatial Hotspot Clusters ── */}
        {showHotspots &&
          hotspots.map((hs) => {
            if (!hs?.center || !isValidCoord(hs.center.lat, hs.center.lng)) return null;

            // Size circle to neatly enclose all reports belonging to this cluster
            const clusterReportIds = new Set<string>(
              Array.isArray((hs as any).report_ids) ? (hs as any).report_ids.map(String) : []
            );
            let maxDistMeters = 0;
            if (clusterReportIds.size > 0) {
              for (const rep of reports) {
                if (clusterReportIds.has(String(rep.id)) && Array.isArray(rep.location?.coordinates) && rep.location.coordinates.length >= 2) {
                  const rLng = Number(rep.location.coordinates[0]);
                  const rLat = Number(rep.location.coordinates[1]);
                  if (isValidCoord(rLat, rLng)) {
                    const dist = haversineMeters(hs.center.lat, hs.center.lng, rLat, rLng);
                    if (dist > maxDistMeters) maxDistMeters = dist;
                  }
                }
              }
            } else if (Array.isArray((hs as any).boundary_polygon)) {
              for (const pt of (hs as any).boundary_polygon) {
                if (Array.isArray(pt) && pt.length >= 2 && isValidCoord(pt[0], pt[1])) {
                  const dist = haversineMeters(hs.center.lat, hs.center.lng, pt[0], pt[1]);
                  if (dist > maxDistMeters) maxDistMeters = dist;
                }
              }
            }

            const serverRadius = Number((hs as any).zone_radius_m);
            const zoneRadius = Number.isFinite(serverRadius) && serverRadius > 0
              ? Math.min(1000, serverRadius)
              : Math.min(1000, Math.max(350, Math.round(maxDistMeters + 80)));

            return (
            <React.Fragment key={`${hs.cluster_id}-${pickerMode ? 'p' : 'v'}`}>
              {/* Outer Pulsing Threat Zone */}
              <Circle
                center={[hs.center.lat, hs.center.lng]}
                radius={zoneRadius}
                interactive={!pickerMode}
                pathOptions={{
                  color: '#dc2626',
                  fillColor: '#ef4444',
                  fillOpacity: 0.14,
                  weight: 2,
                  dashArray: '6 5',
                }}
              >
                <Popup>
                  <div className="p-1.5 space-y-2 min-w-[220px] max-w-[260px]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-black text-red-600">
                        <Flame size={14} className="text-red-500 animate-pulse" />
                        <span>Zona Hotspot #{hs.cluster_id + 1}</span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                        {(hs as any).urgency_level || 'Waspada'}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-600 space-y-1">
                      {(hs as any).area_name && (
                        <div className="flex justify-between">
                          <span className="text-slate-400">Wilayah:</span>
                          <span className="font-bold text-sky-700 truncate max-w-[140px]">{(hs as any).area_name}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-slate-400">Laporan Aktif:</span>
                        <span className="font-bold text-slate-800">{hs.report_count} Laporan</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total Dukungan:</span>
                        <span className="font-bold text-slate-700">{hs.total_confirmations} konfirmasi</span>
                      </div>
                    </div>

                    {(hs as any).category_distribution && Object.keys((hs as any).category_distribution).length > 0 && (
                      <div className="pt-1.5 border-t border-slate-100 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          Kelompok Masalah di Zona Ini:
                        </div>
                        <div className="space-y-1 max-h-28 overflow-y-auto">
                          {Object.entries((hs as any).category_distribution)
                            .sort((a: any, b: any) => Number(b[1]) - Number(a[1]))
                            .map(([catName, catCount]: any) => (
                              <div
                                key={catName}
                                className="flex items-center justify-between text-[11px] bg-slate-50 px-2 py-1 rounded-lg border border-slate-100"
                              >
                                <span className="text-slate-700 font-medium truncate pr-2">{catName}</span>
                                <span className="font-bold text-red-600 flex-shrink-0">{catCount}</span>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-1 text-[9px] text-slate-400 border-t border-slate-100 italic">
                      Maks. radius 1 km · Laporan selesai tidak dihitung
                    </div>
                  </div>
                </Popup>
              </Circle>

              {/* Inner Core Density Dot */}
              <Circle
                center={[hs.center.lat, hs.center.lng]}
                radius={80}
                interactive={false}
                pathOptions={{
                  color: '#991b1b',
                  fillColor: '#b91c1c',
                  fillOpacity: 0.65,
                  weight: 2,
                }}
              />

              {/* Convex Hull Polygon Boundary (Clean subtle perimeter inside enclosing circle) */}
              {Array.isArray((hs as any).boundary_polygon) && (hs as any).boundary_polygon.length >= 3 && (
                <Polygon
                  positions={(hs as any).boundary_polygon}
                  interactive={false}
                  pathOptions={{
                    color: '#ef4444',
                    fillColor: '#ef4444',
                    fillOpacity: 0.08,
                    weight: 1.5,
                    opacity: 0.7,
                  }}
                />
              )}
            </React.Fragment>
            );
          })}

        {/* Report Markers */}
        {reports.map((report) => {
          if (!Array.isArray(report.location?.coordinates) || report.location.coordinates.length < 2) return null;
          const lng = Number(report.location.coordinates[0]);
          const lat = Number(report.location.coordinates[1]);
          if (!isValidCoord(lat, lng)) return null;

          return (
            <Marker
              key={report.id}
              position={[lat, lng]}
              icon={createCustomIcon(report.status)}
              eventHandlers={{
                click: () => {
                  if (onSelectReport) onSelectReport(report);
                },
              }}
            >
              <Popup minWidth={240}>
                <div className="p-1 space-y-2.5">
                  {/* Status + Category */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full text-white"
                      style={{ backgroundColor: getStatusColor(report.status) }}
                    >
                      {STATUS_LABEL[report.status] || report.status}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 truncate">
                      {report.category_name}
                    </span>
                  </div>

                  {/* Title + Description */}
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm leading-tight mb-1">
                      {report.title}
                    </h4>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {report.description}
                    </p>
                  </div>

                  {/* Photo preview with Before vs After comparison if resolved */}
                  {report.photo_urls && report.photo_urls.length > 0 && (
                    <BeforeAfterGallery photoUrls={report.photo_urls} title={report.title} />
                  )}

                  {/* Inline AI Risk Result if checked */}
                  {riskChecks[report.id] && (
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] space-y-1">
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-slate-600">Risiko Spasial AI:</span>
                        <span style={{ color: riskChecks[report.id].color }}>
                          {riskChecks[report.id].risk_percentage}% ({riskChecks[report.id].risk_level})
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-snug">
                        {riskChecks[report.id].recommendation}
                      </p>
                    </div>
                  )}

                  {/* Footer: confirm button + count + discussion */}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 gap-1">
                    <span className="flex items-center gap-1 text-xs font-bold text-slate-700">
                      <ThumbsUp size={13} className="text-blue-500" />
                      {report.confirmation_count}
                    </span>
                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      <button
                        type="button"
                        onClick={() => handleCheckReportRisk(report)}
                        disabled={riskLoadingId === report.id}
                        className="px-2 py-1 bg-cyan-50 hover:bg-cyan-100 text-cyan-700 rounded-lg text-[11px] font-bold cursor-pointer transition flex items-center gap-1"
                        title="Cek Prediksi Risiko Wilayah (AI)"
                      >
                        <ShieldAlert size={11} />
                        <span>{riskLoadingId === report.id ? '...' : 'Risiko AI'}</span>
                      </button>
                      {onOpenDiscussion && (
                        <button
                          onClick={() => onOpenDiscussion(report)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold cursor-pointer transition flex items-center gap-1"
                          title="Buka Diskusi Warga"
                        >
                          <MessageSquare size={12} className="text-blue-600" /> Diskusi
                        </button>
                      )}
                      {(report.status === 'pending' || report.status === 'under_review') && (
                        <button
                          onClick={() => handleConfirm(report.id)}
                          className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer transition shadow-xs"
                        >
                          + Konfirmasi
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Floating Controls: GPS Locate, Satellite Layer Switcher & DBSCAN Hotspot Toggle */}
      <div className="absolute top-4 right-4 z-[400] flex flex-col sm:flex-row gap-2">
        {/* Google Earth Satellite / Streets Layer Switcher */}
        <button
          onClick={() => setTileMode((m) => (m === 'satellite' ? 'streets' : 'satellite'))}
          className="px-3.5 py-2.5 bg-white/95 hover:bg-white text-slate-800 rounded-2xl shadow-md border border-slate-200/80 font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0"
          title="Ganti Mode Peta: Satelit Google Earth vs Peta Jalan"
        >
          <Layers size={16} className={tileMode === 'satellite' ? 'text-emerald-600' : 'text-sky-600'} />
          <span>{tileMode === 'streets' ? 'Peta Jalan (Default)' : 'Satelit: ON'}</span>
        </button>
        {/* Hotspot Layer Toggle */}
        <button
          onClick={() => setShowHotspots((prev) => !prev)}
          disabled={loadingHotspots}
          className={`px-3.5 py-2.5 rounded-2xl shadow-md border font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0 ${
            showHotspots
              ? 'bg-red-600 text-white border-red-700 shadow-red-500/25 ring-2 ring-red-300'
              : 'bg-white/95 backdrop-blur-sm text-slate-700 hover:text-red-600 border-slate-200/80 hover:bg-white'
          }`}
          title="Tampilkan Klaster Hotspot Spasial DBSCAN"
        >
          {loadingHotspots ? (
            <Loader2 size={16} className="animate-spin text-red-500" />
          ) : (
            <Flame size={16} className={showHotspots ? 'text-white' : 'text-red-500'} />
          )}
          <span>{showHotspots ? 'Hotspot: ON' : 'Zona Hotspot'}</span>
        </button>

        {/* AI Heatmap Toggle */}
        <button
          onClick={() => setShowHeatmap((prev) => !prev)}
          disabled={loadingHeatmap}
          className={`px-3.5 py-2.5 rounded-2xl shadow-md border font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0 ${
            showHeatmap
              ? 'bg-orange-600 text-white border-orange-700 shadow-orange-500/25 ring-2 ring-orange-300'
              : 'bg-white/95 backdrop-blur-sm text-slate-700 hover:text-orange-600 border-slate-200/80 hover:bg-white'
          }`}
          title="Tampilkan Peta Panas Kepadatan AI (Gaussian KDE)"
        >
          {loadingHeatmap ? (
            <Loader2 size={16} className="animate-spin text-orange-500" />
          ) : (
            <Sparkles size={16} className={showHeatmap ? 'text-white' : 'text-orange-500'} />
          )}
          <span>{showHeatmap ? 'Heatmap: ON' : 'Heatmap AI'}</span>
        </button>

        {/* GPS Locate Button */}
        <button
          onClick={handleLocateMe}
          disabled={locating}
          className="px-3.5 py-2.5 bg-white/95 backdrop-blur-sm hover:bg-white text-slate-700 hover:text-blue-600 rounded-2xl shadow-md border border-slate-200/80 font-bold text-xs flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0"
          title="Gunakan Lokasi GPS Saya"
        >
          {locating ? (
            <>
              <Loader2 size={16} className="animate-spin text-blue-600" />
              <span>Mencari GPS...</span>
            </>
          ) : (
            <>
              <Navigation size={16} className="text-blue-600" />
              <span>Lokasi Saya</span>
            </>
          )}
        </button>
      </div>

      {/* Map Legend */}
      <MapLegend />

      {/* Compact Symbol & Zone Guide Card */}
      <MapSymbolGuide hasBottomRightFab={hasBottomRightFab} />
    </div>
  );
};

const MapSymbolGuide: React.FC<{ hasBottomRightFab: boolean }> = ({ hasBottomRightFab }) => {
  const [open, setOpen] = useState(true);
  const posClass = hasBottomRightFab ? 'bottom-20 right-6' : 'bottom-5 right-3';

  if (!open) {
    return (
      <div className={`absolute ${posClass} z-[400] pointer-events-auto`}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-2.5 py-1.5 bg-white/95 backdrop-blur-sm hover:bg-white text-slate-700 rounded-xl shadow-md border border-slate-200/90 text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition"
          title="Tampilkan keterangan simbol & zona peta"
        >
          <Info size={13} className="text-sky-600" />
          <span>Keterangan Zona</span>
        </button>
      </div>
    );
  }

  return (
    <div className={`absolute ${posClass} z-[400] w-56 bg-white/95 backdrop-blur-md rounded-2xl shadow-lg border border-slate-200/90 px-3 py-2.5 space-y-1.5 pointer-events-auto`}>
      <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
        <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-slate-500">
          <Info size={12} className="text-sky-600" />
          <span>Keterangan Zona</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="p-0.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer transition"
          title="Sembunyikan keterangan"
        >
          <ChevronDown size={13} />
        </button>
      </div>

      <div className="space-y-1.5 text-[10px] leading-tight text-slate-600">
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded-full border-[1.5px] border-dashed border-red-600 bg-red-500/15 flex-shrink-0" />
          <span><strong className="text-slate-800">Zona Hotspot:</strong> Area rawan kepadatan laporan</span>
        </div>

        <div className="flex items-center gap-2">
          <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true">
            <polygon points="8,2 14,13 2,13" fill="rgba(239,68,68,0.14)" stroke="#ef4444" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          <span><strong className="text-slate-800">Poligon:</strong> Batas sebaran laporan di zona</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded-full bg-red-700/85 border border-red-900 flex-shrink-0" />
          <span><strong className="text-slate-800">Pusat Zona:</strong> Titik tengah area rawan</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-tr from-yellow-400 via-orange-500 to-red-500 flex-shrink-0" />
          <span><strong className="text-slate-800">Heatmap AI:</strong> Tingkat kepadatan masalah</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 rounded-full border-[1.5px] border-dashed border-blue-600 bg-blue-500/15 flex-shrink-0" />
          <span><strong className="text-slate-800">Buffer 50m:</strong> Batas penggabungan duplikat</span>
        </div>
      </div>

      <div className="text-[9px] text-slate-400 pt-1 border-t border-slate-100">
        * Laporan Selesai &amp; Ditolak tidak dihitung.
      </div>
    </div>
  );
};
