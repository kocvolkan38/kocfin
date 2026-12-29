import React, { useEffect, useRef, useState } from 'react';
import { Palette, Plus, RotateCcw, Save, Sparkles, UserCheck, X } from 'lucide-react';
import type { AgentId, CharacterAppearance, CharacterProfileConfig, SpriteBase } from '../types';
import { DEFAULT_APPEARANCES, OfficeAssets, PALETTE_PRESETS } from '../game/assets';

interface CharacterCustomizerModalProps {
  isOpen: boolean;
  profiles: CharacterProfileConfig[];
  assets: OfficeAssets | null;
  onClose: () => void;
  onSaveProfiles: (profiles: CharacterProfileConfig[]) => void;
  onResetDefaults: () => void;
}

const SPRITE_BASES: SpriteBase[] = ['Adam', 'Amelia', 'Bob', 'Alex'];
const ACCESSORIES: Array<{ id: NonNullable<CharacterAppearance['accessory']>; label: string }> = [
  { id: 'none', label: 'Yok' },
  { id: 'crown', label: 'Taç (Lider)' },
  { id: 'headset', label: 'Kulaklık' },
  { id: 'glasses', label: 'Gözlük' },
  { id: 'tie', label: 'Kravat' },
  { id: 'star', label: 'Yıldız Rozet' },
];

const EXTRA_DESK_SLOTS = [
  { deskX: 10.0, deskY: 6.5 },
  { deskX: 39.5, deskY: 6.5 },
  { deskX: 19.5, deskY: 16.5 },
  { deskX: 35.0, deskY: 16.5 },
];

export const CharacterCustomizerModal: React.FC<CharacterCustomizerModalProps> = ({
  isOpen,
  profiles,
  assets,
  onClose,
  onSaveProfiles,
  onResetDefaults,
}) => {
  const [draft, setDraft] = useState<CharacterProfileConfig[]>([]);
  const [selectedId, setSelectedId] = useState<AgentId>('volkan');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Kripto / Opsiyon Analisti');
  const [newMarket, setNewMarket] = useState('KRİPTO');
  const [showAddForm, setShowAddForm] = useState(false);

  const previewRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(profiles.map(p => ({ ...p, appearance: { ...p.appearance } })));
      if (profiles.length > 0 && !profiles.some(p => p.id === selectedId)) {
        setSelectedId(profiles[0].id);
      }
    }
  }, [isOpen, profiles]);

  const current = draft.find(p => p.id === selectedId) || draft[0];

  // Animated sprite preview
  useEffect(() => {
    if (!isOpen || !current || !previewRef.current || !assets) return;
    let raf = 0;
    let t = 0;
    const canvas = previewRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      t += 0.08;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Floor grid preview
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(8, 86, canvas.width - 16, 18);

      const frame = Math.floor(t % 6);
      const runSprite = assets.getRecoloredSprite(current.appearance.spriteBase, 'run', current.appearance);
      const sitSprite = assets.getRecoloredSprite(current.appearance.spriteBase, 'sit', current.appearance);

      if (runSprite) {
        ctx.drawImage(runSprite, frame * 16, 0, 16, 32, 22, 16, 48, 96);
      }
      if (sitSprite) {
        ctx.drawImage(sitSprite, 0, 0, 32, 32, 84, 16, 80, 80);
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [isOpen, current, assets]);

  if (!isOpen || !current) return null;

  const updateCurrent = (patch: Partial<CharacterProfileConfig>, appPatch?: Partial<CharacterAppearance>) => {
    setDraft(prev =>
      prev.map(p =>
        p.id === current.id
          ? {
              ...p,
              ...patch,
              appearance: appPatch ? { ...p.appearance, ...appPatch } : p.appearance,
            }
          : p
      )
    );
  };

  const handleAddAnalyst = () => {
    const clean = newName.trim();
    if (!clean) return;
    const id = `custom_${clean.toLowerCase().replace(/[^a-z0-9]/g, '')}_${Date.now().toString(36).slice(-3)}`;
    const customCount = draft.filter(d => d.isCustom).length;
    const slot = EXTRA_DESK_SLOTS[customCount % EXTRA_DESK_SLOTS.length];
    const preset = PALETTE_PRESETS[(draft.length + 2) % PALETTE_PRESETS.length];
    const created: CharacterProfileConfig = {
      id,
      name: clean,
      role: newRole.trim() || 'Özel Analist',
      market: newMarket.trim() || 'GLOBAL',
      gender: 'male',
      deskX: slot.deskX,
      deskY: slot.deskY,
      isCustom: true,
      appearance: {
        ...DEFAULT_APPEARANCES.volkan,
        spriteBase: SPRITE_BASES[draft.length % SPRITE_BASES.length],
        paletteId: preset.id,
        hueShift: preset.hueShift,
        saturation: preset.saturation,
        brightness: preset.brightness,
        accentColor: preset.accentColor,
        accessory: 'star',
      },
    };
    setDraft(prev => [...prev, created]);
    setSelectedId(id);
    setNewName('');
    setShowAddForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl bg-slate-900 border-2 border-slate-700 shadow-[6px_6px_0px_#020617] text-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Palette size={18} className="text-emerald-400" />
            <div>
              <h2 className="font-bold text-sm text-white">KocFin Karakter Gardırobu & Analist Kadrosu</h2>
              <p className="text-[11px] text-slate-400 font-mono">
                LimeZu 16×16 Gerçek Piksel Palet Renklendirme & Özel Analist Ekleme
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-4 p-4">
          {/* Left: Roster */}
          <div className="space-y-2 border-r border-slate-800 pr-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold uppercase text-slate-400">Ekip ({draft.length})</span>
              <button
                onClick={() => setShowAddForm(v => !v)}
                className="px-2 py-1 text-[10px] bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 flex items-center gap-1"
              >
                <Plus size={11} /> Yeni Analist
              </button>
            </div>

            {showAddForm && (
              <div className="p-2.5 bg-slate-950 border border-emerald-500/40 space-y-2 text-xs">
                <input
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="İsim (ör. Kerem)"
                  className="w-full bg-slate-900 border border-slate-700 px-2 py-1 text-white text-xs"
                />
                <input
                  value={newRole}
                  onChange={e => setNewRole(e.target.value)}
                  placeholder="Görev (ör. Kripto Analisti)"
                  className="w-full bg-slate-900 border border-slate-700 px-2 py-1 text-white text-xs"
                />
                <input
                  value={newMarket}
                  onChange={e => setNewMarket(e.target.value)}
                  placeholder="Piyasa (ör. BTC/ETH)"
                  className="w-full bg-slate-900 border border-slate-700 px-2 py-1 text-white text-xs"
                />
                <button
                  onClick={handleAddAnalyst}
                  className="w-full py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs"
                >
                  Ofise Ekle
                </button>
              </div>
            )}

            <div className="space-y-1">
              {draft.map(p => (
                <button
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-left px-2.5 py-2 border transition flex items-center justify-between ${
                    p.id === current.id
                      ? 'bg-slate-800 border-sky-400 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.appearance.accentColor }} />
                      <span className="truncate">{p.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{p.role}</div>
                  </div>
                  <span className="text-[9px] font-mono text-slate-500">{p.appearance.spriteBase}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Right 2 cols: Preview & Palette Controls */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-950 p-3 border border-slate-800">
              <canvas
                ref={previewRef}
                width={180}
                height={116}
                className="pixel-canvas border border-slate-700 bg-slate-900 shrink-0"
              />
              <div className="flex-1 w-full space-y-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 uppercase block mb-0.5">Analist Adı</label>
                  <input
                    value={current.name}
                    onChange={e => updateCurrent({ name: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 uppercase block mb-0.5">Unvan / Rol</label>
                  <input
                    value={current.role}
                    onChange={e => updateCurrent({ role: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-white"
                  />
                </div>
              </div>
            </div>

            {/* Base Sprite Picker */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-300 uppercase">LimeZu Karakter Tabanı</span>
              <div className="grid grid-cols-4 gap-2">
                {SPRITE_BASES.map(base => (
                  <button
                    key={base}
                    onClick={() => updateCurrent({}, { spriteBase: base })}
                    className={`py-1.5 text-xs font-mono border transition ${
                      current.appearance.spriteBase === base
                        ? 'bg-sky-600/30 border-sky-400 text-white font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {base}
                  </button>
                ))}
              </div>
            </div>

            {/* Palette Presets */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-300 uppercase flex items-center gap-1.5">
                <Sparkles size={12} className="text-amber-400" /> Hazır Kıyafet Paletleri (Ten Rengini Korur)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {PALETTE_PRESETS.map(preset => (
                  <button
                    key={preset.id}
                    onClick={() =>
                      updateCurrent({}, {
                        paletteId: preset.id,
                        hueShift: preset.hueShift,
                        saturation: preset.saturation,
                        brightness: preset.brightness,
                        accentColor: preset.accentColor,
                      })
                    }
                    className={`px-2 py-1.5 text-[10px] border text-left flex items-center gap-1.5 transition ${
                      current.appearance.paletteId === preset.id
                        ? 'bg-slate-800 border-emerald-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: preset.accentColor }} />
                    <span className="truncate">{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Fine HSL Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950/70 p-3 border border-slate-800 text-[11px]">
              <div>
                <div className="flex justify-between text-slate-400 mb-1">
                  <span>Renk Tonu (Hue)</span>
                  <span className="font-mono text-sky-400">{Math.round(current.appearance.hueShift)}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={current.appearance.hueShift}
                  onChange={e => updateCurrent({}, { paletteId: 'custom', hueShift: Number(e.target.value) })}
                  className="w-full accent-sky-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-slate-400 mb-1">
                  <span>Doygunluk</span>
                  <span className="font-mono text-sky-400">{Math.round(current.appearance.saturation * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={180}
                  value={Math.round(current.appearance.saturation * 100)}
                  onChange={e => updateCurrent({}, { paletteId: 'custom', saturation: Number(e.target.value) / 100 })}
                  className="w-full accent-emerald-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-slate-400 mb-1">
                  <span>Parlaklık</span>
                  <span className="font-mono text-sky-400">{Math.round(current.appearance.brightness * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={75}
                  max={130}
                  value={Math.round(current.appearance.brightness * 100)}
                  onChange={e => updateCurrent({}, { paletteId: 'custom', brightness: Number(e.target.value) / 100 })}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            {/* Pixel Accessory */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-300 uppercase flex items-center gap-1.5">
                <UserCheck size={12} className="text-sky-400" /> Piksel Aksesuar / Rozet
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {ACCESSORIES.map(acc => (
                  <button
                    key={acc.id}
                    onClick={() => updateCurrent({}, { accessory: acc.id })}
                    className={`px-2 py-1 text-[10px] border transition ${
                      (current.appearance.accessory || 'none') === acc.id
                        ? 'bg-emerald-600/30 border-emerald-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={onResetDefaults}
            className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1.5"
          >
            <RotateCcw size={13} /> Varsayılana Dön
          </button>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-4 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300">
              İptal
            </button>
            <button
              onClick={() => {
                onSaveProfiles(draft);
                onClose();
              }}
              className="px-4 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5"
            >
              <Save size={13} /> Kaydet & Uygula
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
