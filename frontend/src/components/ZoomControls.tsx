import React from 'react';
import { ZoomIn, ZoomOut, Maximize2, Crosshair } from 'lucide-react';
import type { CameraSnapshot } from '../types';

interface ZoomControlsProps {
  camera: CameraSnapshot;
  selectedAgentName?: string | null;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onToggleFollow: () => void;
}

export const ZoomControls: React.FC<ZoomControlsProps> = ({
  camera,
  selectedAgentName,
  onZoomIn,
  onZoomOut,
  onFit,
  onToggleFollow,
}) => {
  return (
    <div className="absolute top-3 right-3 z-20 flex items-center gap-1 bg-slate-950/85 border-2 border-slate-700/90 px-1.5 py-1 shadow-[3px_3px_0px_#020617] backdrop-blur-md">
      <button
        onClick={onZoomOut}
        className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 transition"
        title="Uzaklaştır"
      >
        <ZoomOut size={14} />
      </button>
      <span className="px-1.5 font-pixel text-[9px] text-emerald-400 select-none min-w-[34px] text-center">
        {camera.zoom.toFixed(1)}x
      </span>
      <button
        onClick={onZoomIn}
        className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 transition"
        title="Yakınlaştır"
      >
        <ZoomIn size={14} />
      </button>
      <div className="w-px h-4 bg-slate-700 mx-0.5" />
      <button
        onClick={onFit}
        className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 transition"
        title="Tüm Ofisi Sığdır"
      >
        <Maximize2 size={14} />
      </button>
      {selectedAgentName && (
        <>
          <div className="w-px h-4 bg-slate-700 mx-0.5" />
          <button
            onClick={onToggleFollow}
            className={`px-2 py-1 text-[10px] font-mono font-bold flex items-center gap-1 transition ${
              camera.followAgentId
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Seçili ajanı kamerayla takip et"
          >
            <Crosshair size={12} />
            <span className="hidden sm:inline">
              {camera.followAgentId ? `Takip: ${selectedAgentName}` : 'Takip Et'}
            </span>
          </button>
        </>
      )}
    </div>
  );
};
