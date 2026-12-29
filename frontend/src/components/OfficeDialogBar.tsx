import React from 'react';
import { MessageSquare, X } from 'lucide-react';
import type { OfficeDialogMessage } from '../types';
import { assetUrl } from '../game/assets';

interface OfficeDialogBarProps {
  dialog: OfficeDialogMessage | null;
  onClose: () => void;
}

export const OfficeDialogBar: React.FC<OfficeDialogBarProps> = ({ dialog, onClose }) => {
  if (!dialog) return null;

  const borderCol =
    dialog.category === 'news'
      ? 'border-cyan-400'
      : dialog.category === 'decision'
      ? 'border-emerald-400'
      : dialog.category === 'arcade'
      ? 'border-pink-400'
      : 'border-amber-400';

  const badgeCol =
    dialog.category === 'news'
      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
      : dialog.category === 'decision'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
      : dialog.category === 'arcade'
      ? 'bg-pink-500/20 text-pink-300 border-pink-500/40'
      : 'bg-amber-500/20 text-amber-300 border-amber-500/40';

  return (
    <div
      className={`absolute bottom-12 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-2xl bg-slate-950/95 border-2 ${borderCol} shadow-[4px_4px_0px_#020617] px-3.5 py-2.5 flex items-center gap-3 text-slate-100 animate-in fade-in slide-in-from-bottom-2 duration-200`}
    >
      <div className="w-10 h-10 bg-slate-900 border-2 border-slate-700 shrink-0 flex items-center justify-center overflow-hidden">
        <img
          src={assetUrl(`avatars/${dialog.fromId}.png`)}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
          alt={dialog.fromName}
          className="w-10 h-10 object-contain pixel-canvas"
        />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
          <span className="font-pixel text-[10px] text-white flex items-center gap-1.5">
            <MessageSquare size={11} className="text-sky-400" />
            {dialog.fromName}
            {dialog.toName ? ` → ${dialog.toName}` : ''}
          </span>
          <span className={`px-1.5 py-0.5 border text-[9px] font-mono uppercase ${badgeCol}`}>
            {dialog.category === 'news'
              ? 'SICAK HABER'
              : dialog.category === 'decision'
              ? 'KARAR'
              : dialog.category === 'analysis'
              ? 'RAPOR'
              : 'OFİS DİYALOGU'}
          </span>
          <span className="text-[10px] font-mono text-slate-500 ml-auto">{dialog.timestamp}</span>
        </div>
        <p className="text-xs text-slate-100 leading-snug line-clamp-2">{dialog.text}</p>
      </div>

      <button
        onClick={onClose}
        className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 transition shrink-0"
        title="Kapat"
      >
        <X size={14} />
      </button>
    </div>
  );
};
