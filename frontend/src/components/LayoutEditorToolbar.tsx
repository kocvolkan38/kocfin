import React, { useRef } from 'react';
import {
  Download,
  Eraser,
  Hammer,
  MousePointer2,
  Paintbrush,
  RotateCcw,
  Save,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import type { EditorTool, FloorStyle, FurnitureKind, OfficeLayout } from '../types';
import { FLOOR_STYLES, FURNITURE_CATALOG } from '../game/layout/defaultLayout';

interface LayoutEditorToolbarProps {
  isOpen: boolean;
  tool: EditorTool;
  furnitureKind: FurnitureKind;
  floorStyle: FloorStyle;
  canUndo: boolean;
  layout: OfficeLayout;
  onSelectTool: (tool: EditorTool, kind?: FurnitureKind, floor?: FloorStyle) => void;
  onUndo: () => void;
  onReset: () => void;
  onSave: () => void;
  onImport: (layout: OfficeLayout) => void;
  onClose: () => void;
}

export const LayoutEditorToolbar: React.FC<LayoutEditorToolbarProps> = ({
  isOpen,
  tool,
  furnitureKind,
  floorStyle,
  canUndo,
  layout,
  onSelectTool,
  onUndo,
  onReset,
  onSave,
  onImport,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(layout, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kocfin-office-layout.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && Array.isArray(parsed.furniture) && Array.isArray(parsed.floorOverrides)) {
          onImport(parsed as OfficeLayout);
        } else {
          alert('Geçersiz KocFin layout JSON dosyası.');
        }
      } catch {
        alert('JSON okunamadı.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="absolute top-3 left-3 z-20 max-w-md bg-slate-950/95 border-2 border-amber-400/80 shadow-[4px_4px_0px_#020617] p-3 text-xs text-slate-100 space-y-2.5 backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-1.5 font-pixel text-[10px] text-amber-300">
          <Hammer size={13} /> OFİS DÜZEN EDİTÖRÜ
        </div>
        <button onClick={onClose} className="p-1 text-slate-400 hover:text-white" title="Editörü Kapat">
          <X size={14} />
        </button>
      </div>

      {/* Mode Buttons */}
      <div className="grid grid-cols-4 gap-1">
        <button
          onClick={() => onSelectTool('furniture_place')}
          className={`px-2 py-1.5 border flex items-center justify-center gap-1 font-semibold ${
            tool === 'furniture_place' ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-slate-900 border-slate-700 text-slate-300'
          }`}
        >
          <Hammer size={12} /> Mobilya
        </button>
        <button
          onClick={() => onSelectTool('floor_paint')}
          className={`px-2 py-1.5 border flex items-center justify-center gap-1 font-semibold ${
            tool === 'floor_paint' ? 'bg-sky-500/20 border-sky-400 text-sky-200' : 'bg-slate-900 border-slate-700 text-slate-300'
          }`}
        >
          <Paintbrush size={12} /> Zemin
        </button>
        <button
          onClick={() => onSelectTool('select')}
          className={`px-2 py-1.5 border flex items-center justify-center gap-1 font-semibold ${
            tool === 'select' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-slate-900 border-slate-700 text-slate-300'
          }`}
        >
          <MousePointer2 size={12} /> Taşı
        </button>
        <button
          onClick={() => onSelectTool('erase')}
          className={`px-2 py-1.5 border flex items-center justify-center gap-1 font-semibold ${
            tool === 'erase' ? 'bg-rose-500/20 border-rose-400 text-rose-200' : 'bg-slate-900 border-slate-700 text-slate-300'
          }`}
        >
          <Eraser size={12} /> Sil
        </button>
      </div>

      {/* Sub-palette */}
      {tool === 'furniture_place' && (
        <div className="grid grid-cols-3 gap-1 max-h-36 overflow-y-auto pr-1">
          {FURNITURE_CATALOG.map(item => (
            <button
              key={item.kind}
              onClick={() => onSelectTool('furniture_place', item.kind)}
              className={`px-1.5 py-1 text-[10px] border text-left truncate ${
                furnitureKind === item.kind
                  ? 'bg-amber-500/25 border-amber-400 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
              title={item.name}
            >
              {item.icon} {item.name}
            </button>
          ))}
        </div>
      )}

      {tool === 'floor_paint' && (
        <div className="grid grid-cols-3 gap-1">
          {FLOOR_STYLES.map(fs => (
            <button
              key={fs.id}
              onClick={() => onSelectTool('floor_paint', undefined, fs.id)}
              className={`px-2 py-1 text-[10px] border flex items-center gap-1.5 ${
                floorStyle === fs.id
                  ? 'bg-sky-500/25 border-sky-400 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <span className="w-2.5 h-2.5 shrink-0 border border-slate-600" style={{ backgroundColor: fs.color }} />
              <span className="truncate">{fs.label}</span>
            </button>
          ))}
        </div>
      )}

      {tool === 'select' && (
        <p className="text-[10px] text-slate-400">
          Taşımak için önce mobilyaya, sonra yeni hedef kareye tıklayın.
        </p>
      )}
      {tool === 'erase' && (
        <p className="text-[10px] text-slate-400">
          Kaldırmak istediğiniz mobilyaya veya boyalı zemine tıklayın.
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-800">
        <div className="flex gap-1">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700"
            title="Geri Al"
          >
            <Undo2 size={13} />
          </button>
          <button
            onClick={handleExport}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700"
            title="JSON Dışa Aktar"
          >
            <Download size={13} />
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700"
            title="JSON İçe Aktar"
          >
            <Upload size={13} />
          </button>
          <input ref={fileInputRef} type="file" accept="application/json" onChange={handleFileChange} className="hidden" />
          <button
            onClick={onReset}
            className="p-1.5 bg-slate-800 hover:bg-rose-900/60 border border-slate-700 text-rose-300"
            title="Varsayılan Düzene Sıfırla"
          >
            <RotateCcw size={13} />
          </button>
        </div>

        <button
          onClick={onSave}
          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1"
        >
          <Save size={12} /> Kaydet
        </button>
      </div>
    </div>
  );
};
