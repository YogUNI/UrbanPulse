import React, { useState } from 'react';
import { InteractiveMap } from '../components/InteractiveMap';
import { CreateReportModal } from '../components/CreateReportModal';
import { Report, Category } from '../types';
import { PlusCircle, MapPin, ListFilter, Sparkles } from 'lucide-react';

interface CitizenViewProps {
  reports: Report[];
  categories: Category[];
  onRefresh: () => void;
}

export const CitizenView: React.FC<CitizenViewProps> = ({ reports, categories, onRefresh }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCoord, setSelectedCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [pickerMode, setPickerMode] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('');

  const handleStartReport = () => {
    setPickerMode(true);
    alert('📍 Mode Pemilihan Titik Aktif!\nSilakan klik langsung pada titik masalah di peta.');
  };

  const handleCoordSelect = (coord: { lat: number; lng: number }) => {
    setSelectedCoord(coord);
    setPickerMode(false);
    setIsModalOpen(true);
  };

  const filteredReports = categoryFilter
    ? reports.filter((r) => r.category_id === categoryFilter)
    : reports;

  return (
    <div className="flex-1 flex flex-col md:flex-row h-[calc(100vh-4rem)] overflow-hidden relative">
      {/* Sidebar List Laporan Terdekat (Mobile-First / Desktop Sidebar) */}
      <div className="w-full md:w-96 bg-white border-r border-slate-200 flex flex-col h-1/3 md:h-full z-10 shadow-sm">
        {/* Sidebar Header & Filter */}
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <MapPin size={16} className="text-blue-600" /> Masalah Terdekat
            </h2>
            <span className="text-[11px] font-bold px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full">
              {filteredReports.length} Laporan
            </span>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs">
            <ListFilter size={14} className="text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent w-full text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Scrollable Report Cards */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 divide-y divide-slate-50">
          {filteredReports.map((report) => (
            <div
              key={report.id}
              className="p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/20 transition space-y-1.5"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {report.category_name}
                </span>
                <span className="text-[11px] font-bold text-slate-500">
                  👍 {report.confirmation_count}
                </span>
              </div>
              <h4 className="text-xs font-bold text-slate-800 line-clamp-1">{report.title}</h4>
              <p className="text-[11px] text-slate-500 line-clamp-2">{report.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Main Interactive Map */}
      <div className="flex-1 h-2/3 md:h-full relative">
        <InteractiveMap
          reports={filteredReports}
          pickerMode={pickerMode}
          selectedCoord={selectedCoord}
          onCoordSelect={handleCoordSelect}
          onRefreshReports={onRefresh}
        />

        {/* Floating Action Button Lapor */}
        <div className="absolute bottom-6 right-6 z-20 flex flex-col items-end gap-2">
          {pickerMode && (
            <div className="bg-amber-500 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-lg animate-pulse flex items-center gap-2">
              <Sparkles size={16} /> Klik titik masalah di peta...
            </div>
          )}
          <button
            onClick={handleStartReport}
            className="px-5 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-xl hover:shadow-2xl font-black text-sm flex items-center gap-2 cursor-pointer transition transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <PlusCircle size={20} />
            <span>Buat Laporan Baru</span>
          </button>
        </div>
      </div>

      <CreateReportModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        categories={categories}
        selectedCoord={selectedCoord}
        onReportCreated={onRefresh}
      />
    </div>
  );
};
