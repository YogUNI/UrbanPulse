import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Circle } from 'react-leaflet';
import L from 'leaflet';
import { Report, ReportStatus } from '../types';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { ThumbsUp } from 'lucide-react';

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
      width: 30px; height: 30px;
      background-color: #2563eb;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      border: 3px solid #ffffff;
      box-shadow: 0 4px 10px rgba(37,99,235,0.5);
      display: flex; align-items: center; justify-content: center;
    ">
      <div style="transform:rotate(45deg); width:7px; height:7px; background:#fff; border-radius:50%;"></div>
    </div>
  `,
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

// ─── Location Picker ────────────────────────────────────────────────────────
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
    <div className="absolute bottom-5 left-3 z-[400] bg-white/90 backdrop-blur-sm rounded-xl shadow-md border border-slate-200 px-3 py-2 space-y-1">
      <div className="text-[9px] font-bold uppercase text-slate-500 tracking-wider mb-1.5">
        Status Laporan
      </div>
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-1.5">
          <div
            className="w-2.5 h-2.5 rounded-full border border-white shadow-sm flex-shrink-0"
            style={{ backgroundColor: item.color }}
          />
          <span className="text-[10px] font-medium text-slate-600">{item.label}</span>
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
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  reports,
  onSelectReport,
  pickerMode = false,
  selectedCoord,
  onCoordSelect,
  onRefreshReports,
}) => {
  const { showToast } = useToast();
  const defaultCenter: [number, number] = [-6.175392, 106.827153];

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
                color: '#3b82f6',
                fillColor: '#60a5fa',
                fillOpacity: 0.15,
                dashArray: '5 4',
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
              <Popup minWidth={220}>
                <div className="p-1 space-y-2">
                  {/* Status + Category */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full text-white"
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
                    <h4 className="font-bold text-slate-800 text-sm leading-tight mb-0.5">
                      {report.title}
                    </h4>
                    <p className="text-xs text-slate-500 line-clamp-2">{report.description}</p>
                  </div>

                  {/* Photo preview */}
                  {report.photo_urls && report.photo_urls.length > 0 && (
                    <div className="rounded-lg overflow-hidden border border-slate-100">
                      <img
                        src={report.photo_urls[0]}
                        alt="Foto laporan"
                        className="w-full h-24 object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}

                  {/* Footer: confirm button + count */}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                    <span className="flex items-center gap-1 text-xs font-bold text-slate-600">
                      <ThumbsUp size={12} className="text-blue-500" />
                      {report.confirmation_count} warga
                    </span>
                    {report.status === 'pending' || report.status === 'under_review' ? (
                      <button
                        onClick={() => handleConfirm(report.id)}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold cursor-pointer transition"
                      >
                        + Konfirmasi
                      </button>
                    ) : null}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Map Legend */}
      <MapLegend />
    </div>
  );
};
