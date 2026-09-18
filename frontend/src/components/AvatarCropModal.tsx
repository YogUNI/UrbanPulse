import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Check, X, Move, Sparkles } from 'lucide-react';

interface AvatarCropModalProps {
  isOpen: boolean;
  imageSrc: string;
  onConfirm: (croppedBase64: string) => void;
  onCancel: () => void;
}

export const AvatarCropModal: React.FC<AvatarCropModalProps> = ({
  isOpen,
  imageSrc,
  onConfirm,
  onCancel,
}) => {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const imageRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Reset transform saat ganti gambar / buka modal
  useEffect(() => {
    if (isOpen) {
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      const img = new Image();
      img.src = imageSrc;
      img.onload = () => {
        imageRef.current = img;
      };
    }
  }, [isOpen, imageSrc]);

  // Handle Drag / Pan Mouse & Touch
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    } else {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // Touch Support
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({
        x: e.touches[0].clientX - offset.x,
        y: e.touches[0].clientY - offset.y,
      });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isDragging && e.touches.length === 1) {
      setOffset({
        x: e.touches[0].clientX - dragStart.x,
        y: e.touches[0].clientY - dragStart.y,
      });
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Zoom controls
  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.15, 3));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.15, 0.5));
  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  // Export cropped circle ke Canvas
  const handleApplyCrop = () => {
    const CROP_SIZE = 256;
    const canvas = document.createElement('canvas');
    canvas.width = CROP_SIZE;
    canvas.height = CROP_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx || !imageRef.current) {
      onConfirm(imageSrc);
      return;
    }

    // Buat lingkaran masking
    ctx.beginPath();
    ctx.arc(CROP_SIZE / 2, CROP_SIZE / 2, CROP_SIZE / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    const img = imageRef.current;
    const containerWidth = 280;
    const containerHeight = 280;

    // Rasio gambar terhadap container preview
    const scaleFactor = CROP_SIZE / containerWidth;

    // Hitung posisi center dan draw
    const drawWidth = (img.naturalWidth || 280) * zoom * (containerWidth / (img.naturalWidth || 280));
    const drawHeight = (img.naturalHeight || 280) * zoom * (containerHeight / (img.naturalHeight || 280));

    const drawX = (CROP_SIZE - drawWidth * scaleFactor) / 2 + offset.x * scaleFactor;
    const drawY = (CROP_SIZE - drawHeight * scaleFactor) / 2 + offset.y * scaleFactor;

    ctx.drawImage(img, drawX, drawY, drawWidth * scaleFactor, drawHeight * scaleFactor);

    const croppedBase64 = canvas.toDataURL('image/jpeg', 0.85);
    onConfirm(croppedBase64);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 text-white max-w-md w-full rounded-3xl p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center">
              <Move size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Sesuaikan Foto Profil</h3>
              <p className="text-[11px] text-slate-400">Geser untuk mengubah posisi, gunakan zoom untuk menyesuaikan ukuran</p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Viewport Crop Circle */}
        <div className="flex justify-center items-center py-2">
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="relative w-[280px] h-[280px] rounded-full overflow-hidden bg-slate-950 border-4 border-sky-500/50 shadow-[0_0_25px_rgba(56,189,248,0.2)] cursor-grab active:cursor-grabbing select-none"
          >
            {/* Grid Overlay Pembantu */}
            <div className="absolute inset-0 pointer-events-none border border-dashed border-sky-400/20 rounded-full z-10" />
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1px] bg-sky-400/10 pointer-events-none z-10" />
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1px] bg-sky-400/10 pointer-events-none z-10" />

            {/* Gambar yang di-pan & zoom */}
            <img
              src={imageSrc}
              alt="Crop target"
              draggable={false}
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
                transition: isDragging ? 'none' : 'transform 0.1s ease-out',
              }}
              className="w-full h-full object-cover pointer-events-none"
            />
          </div>
        </div>

        {/* Controls Slider & Buttons */}
        <div className="space-y-3 bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
            <span className="flex items-center gap-1">
              <ZoomOut size={13} className="text-slate-400" /> Zoom
            </span>
            <span className="text-sky-400 font-mono text-[11px]">{Math.round(zoom * 100)}%</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleZoomOut}
              className="p-2 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 transition cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut size={16} />
            </button>

            <input
              type="range"
              min="0.5"
              max="3"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="flex-1 accent-sky-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg appearance-none"
            />

            <button
              onClick={handleZoomIn}
              className="p-2 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 transition cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn size={16} />
            </button>

            <button
              onClick={handleReset}
              className="p-2 text-slate-400 hover:text-amber-400 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 transition cursor-pointer"
              title="Reset Posisi & Zoom"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            Batal
          </button>
          <button
            onClick={handleApplyCrop}
            className="px-5 py-2.5 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-sky-500/20 flex items-center gap-1.5 cursor-pointer transition"
          >
            <Check size={16} /> Terapkan Potongan
          </button>
        </div>
      </div>
    </div>
  );
};
