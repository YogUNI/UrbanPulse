import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Circle } from 'react-leaflet';
import L from 'leaflet';
import { Report, ReportStatus } from '../types';
import { ThumbsUp, AlertCircle, Clock, CheckCircle2, XCircle, MapPin } from 'lucide-react';
import api from '../services/api';

// Status Color Palette (PROJECT.md section 9.1)
export const getStatusColor = (status: ReportStatus) => {
  switch (status) {
    case 'pending':
      return '#ef4444'; // Merah
    case 'under_review':
      return '#f59e0b'; // Kuning / Amber
    case 'verified':
      return '#3b82f6'; // Biru
    case 'in_progress':
      return '#8b5cf6'; // Ungu
    case 'resolved':
      return '#10b981'; // Hijau
    case 'rejected':
      return '#6b7280'; // Abu-abu
    default:
      return '#9ca3af';
  }
};

// Generate Leaflet SVG divIcon based on report status
const createCustomIcon = (status: ReportStatus) => {
  const color = getStatusColor(status);
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 3px solid #ffffff;
        box-shadow: 0 3px 6px rgba(0,0,0,0.4);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  });
};

const pinPickerIcon = L.divIcon({
  className: 'pin-picker-marker',
  html: `
    <div style="
      background-color: #2563eb;
      color: white;
      width: 32px;
      height: 32px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      border: 3px solid #ffffff;
      box-shadow: 0 4px 8px rgba(0,0,0,0.4);
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="transform: rotate(45deg); width: 8px; height: 8px; background: white; border-radius: 50%;"></div>
    </div>
  `,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

interface InteractiveMapProps {
  reports: Report[];
  onSelectReport?: (report: Report) => void;
  pickerMode?: boolean;
  selectedCoord?: { lat: number; lng: number } | null;
  onCoordSelect?: (coord: { lat: number; lng: number }) => void;
  onRefreshReports?: () => void;
}

// Click listener inside Leaflet Map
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

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  reports,
  onSelectReport,
  pickerMode = false,
  selectedCoord,
  onCoordSelect,
  onRefreshReports,
}) => {
  // Default Center: Monas Jakarta
  const defaultCenter: [number, number] = [-6.175392, 106.827153];

  const handleConfirm = async (reportId: string) => {
    try {
      const res = await api.post(`/reports/${reportId}/confirm`);
      if (res.data.success) {
        alert('Terima kasih! Suara konfirmasi Anda telah tercatat.');
        if (onRefreshReports) onRefreshReports();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || 'Gagal memberikan konfirmasi');
    }
  };

  return (
    <div className="relative w-full h-full min-h-[500px] rounded-xl overflow-hidden shadow-md border border-slate-200">
      <MapContainer center={defaultCenter} zoom={13} scrollWheelZoom={true} className="w-full h-full">
        {/* OpenStreetMap Basemap (PROJECT.md section 2) */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <LocationPicker pickerMode={pickerMode} onCoordSelect={onCoordSelect} />

        {/* Selected Pin for Reporting */}
        {selectedCoord && (
          <>
            <Marker position={[selectedCoord.lat, selectedCoord.lng]} icon={pinPickerIcon}>
              <Popup>
                <div className="text-xs font-semibold text-slate-800">
                  📍 Lokasi Laporan Terpilih<br />
                  <span className="text-[10px] text-slate-500 font-mono">
                    {selectedCoord.lat.toFixed(6)}, {selectedCoord.lng.toFixed(6)}
                  </span>
                </div>
              </Popup>
            </Marker>
            {/* 50m Duplicate Buffer Zone Radius Visualization */}
            <Circle
              center={[selectedCoord.lat, selectedCoord.lng]}
              radius={50}
              pathOptions={{ color: '#3b82f6', fillColor: '#60a5fa', fillOpacity: 0.2, dashArray: '4' }}
            />
          </>
        )}

        {/* Render Reports on Map */}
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
              <Popup>
                <div className="p-1 min-w-[200px]">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full text-white"
                      style={{ backgroundColor: getStatusColor(report.status) }}
                    >
                      {report.status.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {report.category_name}
                    </span>
                  </div>

                  <h4 className="font-bold text-slate-800 text-sm mb-1">{report.title}</h4>
                  <p className="text-xs text-slate-600 line-clamp-2 mb-2">{report.description}</p>

                  <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2">
                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                      👍 {report.confirmation_count} Warga
                    </span>
                    <button
                      onClick={() => handleConfirm(report.id)}
                      className="px-2 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded text-xs font-semibold cursor-pointer transition"
                    >
                      + Confirm
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};
