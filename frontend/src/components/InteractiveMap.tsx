import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Report, ReportStatus } from '../types';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { ThumbsUp, Navigation, Loader2, MessageSquare } from 'lucide-react';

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

// GPS Current User Marker Icon
const userGpsIcon = L.divIcon({
  className: 'user-gps-marker',
  html: `
    <div style="
      width: 18px; height: 18px;
      background-color: #0284c7;
      border-radius: 50%;
      border: 3px solid #ffffff;
      box-shadow: 0 0 0 5px rgba(2,132,199,0.35), 0 3px 8px rgba(0,0,0,0.3);
    "></div>
  `,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

// ─── Location Picker Map Event ──────────────────────────────────────────────
const LocationPicker: React.FC<{
  pickerMode: boolean;
  onCoordSelect?: (coord: { lat: number; lng: number }) => void;
}> = ({ pickerMode, onCoordSelect }) => {
  useMapEvents({
    click(e) {
      if (pickerMode && onCoordSelect) {
        onCoordSelect({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    },
  });
  return null;
};

// ─── Map Fly-To Helper Controller ──────────────────────────────────────────
const MapController: React.FC<{
  targetCoord: { lat: number; lng: number; zoom?: number } | null;
}> = ({ targetCoord }) => {
  const map = useMap();
  useEffect(() => {
    if (targetCoord) {
      map.flyTo([targetCoord.lat, targetCoord.lng], targetCoord.zoom || 16, {
        duration: 1.4,
        easeLinearity: 0.25,
      });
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
  onSelectReport?: (report: Report) => void;
  pickerMode?: boolean;
  selectedCoord?: { lat: number; lng: number } | null;
  onCoordSelect?: (coord: { lat: number; lng: number }) => void;
  onRefreshReports?: () => void;
  onOpenDiscussion?: (report: Report) => void;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  reports,
  onSelectReport,
  pickerMode = false,
  selectedCoord,
  onCoordSelect,
  onRefreshReports,
  onOpenDiscussion,
}) => {
  const { showToast } = useToast();
  const defaultCenter: [number, number] = [-6.175392, 106.827153];

  // GPS User location state
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [flyTarget, setFlyTarget] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      showToast('Browser Anda tidak mendukung deteksi lokasi (GPS)', 'error');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const coords = { lat: latitude, lng: longitude, accuracy };
        setUserLocation(coords);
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

  return (
    <div className="relative w-full h-full">
      <MapContainer
        center={defaultCenter}
        zoom={13}
        scrollWheelZoom={true}
        className={`w-full h-full ${pickerMode ? 'picker-active' : ''}`}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <LocationPicker pickerMode={pickerMode} onCoordSelect={onCoordSelect} />
        <MapController targetCoord={flyTarget} />

        {/* User GPS Pin + Accuracy Circle */}
        {userLocation && (
          <>
            <Marker position={[userLocation.lat, userLocation.lng]} icon={userGpsIcon}>
              <Popup>
                <div className="text-xs font-bold text-slate-800">
                  📍 Posisi Anda Saat Ini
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
        {selectedCoord && (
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

        {/* Report Markers */}
        {reports.map((report) => {
          if (!report.location?.coordinates) return null;
          const [lng, lat] = report.location.coordinates;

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

                  {/* Photo preview */}
                  {report.photo_urls && report.photo_urls.length > 0 && (
                    <div className="rounded-xl overflow-hidden border border-slate-100 shadow-xs">
                      <img
                        src={report.photo_urls[0]}
                        alt="Foto laporan"
                        className="w-full h-28 object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}

                  {/* Footer: confirm button + count + discussion */}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                    <span className="flex items-center gap-1 text-xs font-bold text-slate-700">
                      <ThumbsUp size={13} className="text-blue-500" />
                      {report.confirmation_count} warga
                    </span>
                    <div className="flex items-center gap-1.5">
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

      {/* Floating GPS Locate Button (Top-Right under Leaflet zoom) */}
      <div className="absolute top-4 right-4 z-[400] flex flex-col gap-2">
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
    </div>
  );
};
