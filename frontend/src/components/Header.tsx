import React, { useState } from 'react';
import { 
  Clock, 
  Key, 
  Gamepad2, 
  Zap, 
  Sliders, 
  CheckCircle2, 
  AlertCircle,
  Sun,
  Moon,
  Sunset,
  Hammer,
  Palette,
  Users,
  Volume2,
  VolumeX,
  Radio,
  ArrowLeft
} from 'lucide-react';
import type { ClockSchedule } from '../types';
import { assetUrl } from '../game/assets';


interface HeaderProps {
  clockSchedule: ClockSchedule | null;
  isSimulatedTime: boolean;
  isConfigured: boolean;
  isDemoMode: boolean;
  isDarkTheme: boolean;
  isEditorOpen: boolean;
  sfxEnabled: boolean;
  radioEnabled: boolean;
  onToggleTheme: () => void;
  onOpenApiKeyModal: () => void;
  onToggleTimeSimulation: (isSim: boolean, hour?: number, minute?: number) => void;
  onTriggerArcade: () => void;
  onDispatchQuickNews: () => void;
  onTriggerHuddle: () => void;
  onToggleEditor: () => void;
  onOpenCharacters: () => void;
  onToggleSfx: () => void;
  onToggleRadio: () => void;
  onBackToFinance?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  clockSchedule,
  isSimulatedTime,
  isConfigured,
  isDemoMode,
  isDarkTheme,
  isEditorOpen,
  sfxEnabled,
  radioEnabled,
  onToggleTheme,
  onOpenApiKeyModal,
  onToggleTimeSimulation,
  onTriggerArcade,
  onDispatchQuickNews,
  onTriggerHuddle,
  onToggleEditor,
  onOpenCharacters,
  onToggleSfx,
  onToggleRadio,
  onBackToFinance,
}) => {

  const [showTimePopover, setShowTimePopover] = useState(false);
  const [simHour, setSimHour] = useState(14);
  const [simMin, setSimMin] = useState(30);

  const lighting = clockSchedule?.lighting || 'NIGHT';
  const timeStr = clockSchedule?.time_str || '14:30:00';
  const markets = clockSchedule?.markets;

  return (
    <header className="bg-slate-900/90 border-b border-slate-800/80 backdrop-blur-md sticky top-0 z-30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-slate-100">
      {/* Brand + Back to Finance Button */}
      <div className="flex items-center gap-2 sm:gap-3">
        {onBackToFinance && (
          <button
            onClick={onBackToFinance}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition shrink-0"
            title="Finans Paneline Dön"
          >
            <ArrowLeft size={14} />
            <span>Finans Paneli</span>
          </button>
        )}
        <div className="h-9 sm:h-10 px-1.5 rounded-xl bg-[#091326] border border-amber-300/25 shadow-lg shadow-slate-950/40 flex items-center justify-center shrink-0">
          <img
            src={assetUrl('logo-dark.png')}
            alt="KOÇFİN"
            className="h-7 sm:h-8 w-auto object-contain"
          />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm sm:text-base tracking-tight text-white flex items-center gap-1.5">
              KOÇFİN Ofis
              <span className="text-[10px] uppercase font-pixel tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                {isDemoMode ? 'Web Demo' : 'Live'}
              </span>
            </span>
          </div>
          <p className="text-[11px] text-slate-400 font-mono hidden sm:block">
            Nemotron AI Çoklu-Ajan Portföy İstasyonu
          </p>
        </div>
      </div>

      {/* Markets Pill Badges */}
      <div className="hidden lg:flex items-center gap-2 text-xs">
        {markets && (
          <>
            <div className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
              markets.bist.is_open ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300' : 'bg-slate-800/60 border-slate-700/60 text-slate-400'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${markets.bist.is_open ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
              <span className="font-semibold">BIST:</span>
              <span>{markets.bist.is_open ? 'Açık' : 'Kapalı'}</span>
            </div>

            <div className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
              markets.nasdaq.is_open ? 'bg-indigo-950/40 border-indigo-500/40 text-indigo-300' : 'bg-slate-800/60 border-slate-700/60 text-slate-400'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${markets.nasdaq.is_open ? 'bg-indigo-400 animate-ping' : 'bg-slate-500'}`} />
              <span className="font-semibold">NASDAQ:</span>
              <span>{markets.nasdaq.is_open ? 'Açık' : 'Kapalı'}</span>
            </div>

            <div className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
              markets.emtia.is_open ? 'bg-amber-950/40 border-amber-500/40 text-amber-300' : 'bg-slate-800/60 border-slate-700/60 text-slate-400'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${markets.emtia.is_open ? 'bg-amber-400' : 'bg-slate-500'}`} />
              <span className="font-semibold">Emtia:</span>
              <span>{markets.emtia.is_open ? 'Açık' : 'Kapalı'}</span>
            </div>

            <div className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
              markets.fon.is_open ? 'bg-sky-950/40 border-sky-500/40 text-sky-300' : 'bg-slate-800/60 border-slate-700/60 text-slate-400'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${markets.fon.is_open ? 'bg-sky-400' : 'bg-slate-500'}`} />
              <span className="font-semibold">Fon/TEFAS:</span>
              <span>{markets.fon.is_open ? 'Açık' : 'Kapalı'}</span>
            </div>
          </>
        )}
      </div>

      {/* Clock & Controls */}
      <div className="flex items-center gap-2.5">
        {/* Turkey Wall Clock Widget */}
        <div className="relative">
          <button
            onClick={() => setShowTimePopover(!showTimePopover)}
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-950 border border-slate-700 hover:border-slate-600 rounded-xl font-mono text-xs text-white shadow-inner transition group"
            title="Saat ayarı veya piyasa simülasyonu için tıklayın"
          >
            <Clock size={14} className="text-emerald-400 group-hover:rotate-12 transition-transform" />
            <span className="font-vt text-lg tracking-wider text-emerald-400 font-bold">{timeStr}</span>
            <span className="text-[10px] text-slate-400">TR (UTC+3)</span>
            {lighting === 'DAY' && <Sun size={12} className="text-amber-400" />}
            {lighting === 'SUNSET' && <Sunset size={12} className="text-orange-400" />}
            {lighting === 'NIGHT' && <Moon size={12} className="text-indigo-400" />}
          </button>

          {/* Time simulation popover */}
          {showTimePopover && (
            <div className="absolute right-0 top-full mt-2 w-72 bg-slate-900 border border-slate-700 rounded-2xl p-4 shadow-2xl z-40 text-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <Sliders size={13} /> Ofis Zaman Ayarı
                </span>
                <button
                  onClick={() => setShowTimePopover(false)}
                  className="text-slate-400 hover:text-white text-xs"
                >
                  ✕
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    onToggleTimeSimulation(false);
                    setShowTimePopover(false);
                  }}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition ${
                    !isSimulatedTime
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Gerçek TR Saati
                </button>
                <button
                  onClick={() => onToggleTimeSimulation(true, simHour, simMin)}
                  className={`flex-1 py-1.5 px-2 rounded-lg font-semibold transition ${
                    isSimulatedTime
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Simülasyon
                </button>
              </div>

              {isSimulatedTime && (
                <div className="space-y-2 pt-1 border-t border-slate-800">
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Simüle Saat:</span>
                    <span className="font-mono text-emerald-400 font-bold">{simHour.toString().padStart(2, '0')}:{simMin.toString().padStart(2, '0')}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="23"
                    value={simHour}
                    onChange={(e) => {
                      const h = parseInt(e.target.value);
                      setSimHour(h);
                      onToggleTimeSimulation(true, h, simMin);
                    }}
                    className="w-full accent-indigo-500"
                  />
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      onClick={() => { setSimHour(9); setSimMin(30); onToggleTimeSimulation(true, 9, 30); }}
                      className="p-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-center"
                    >
                      09:30 (BIST Açılışı)
                    </button>
                    <button
                      onClick={() => { setSimHour(16); setSimMin(30); onToggleTimeSimulation(true, 16, 30); }}
                      className="p-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-center"
                    >
                      16:30 (NASDAQ Açılışı)
                    </button>
                    <button
                      onClick={() => { setSimHour(20); setSimMin(0); onToggleTimeSimulation(true, 20, 0); }}
                      className="p-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-center"
                    >
                      20:00 (Akşam Modu)
                    </button>
                    <button
                      onClick={() => { setSimHour(23); setSimMin(45); onToggleTimeSimulation(true, 23, 45); }}
                      className="p-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-center"
                    >
                      23:45 (Ofis Kapalı)
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick Arcade Trigger */}
        <button
          onClick={onTriggerArcade}
          className="p-2 bg-pink-950/40 hover:bg-pink-900/60 border border-pink-500/40 text-pink-300 rounded-xl transition flex items-center gap-1.5 text-xs font-semibold"
          title="Bir ajanı arcade oyun makinesine gönder"
        >
          <Gamepad2 size={15} />
          <span className="hidden sm:inline">Arcade</span>
        </button>

        {/* Quick News Trigger */}
        <button
          onClick={onDispatchQuickNews}
          className="p-2 bg-sky-950/40 hover:bg-sky-900/60 border border-sky-500/40 text-sky-300 rounded-xl transition flex items-center gap-1.5 text-xs font-semibold"
          title="Müjde'ye acil sıcak haber pasla"
        >
          <Zap size={15} />
          <span className="hidden sm:inline">Haber</span>
        </button>

        {/* Team Huddle Trigger (Phase 2) */}
        <button
          onClick={onTriggerHuddle}
          className="p-2 bg-indigo-950/40 hover:bg-indigo-900/60 border border-indigo-500/40 text-indigo-300 rounded-xl transition flex items-center gap-1.5 text-xs font-semibold"
          title="Ekibi Volkan'ın toplantı masasına çağır"
        >
          <Users size={15} />
          <span className="hidden xl:inline">Toplantı</span>
        </button>

        {/* Character Wardrobe Customizer (Phase 3A) */}
        <button
          onClick={onOpenCharacters}
          className="p-2 bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 rounded-xl transition flex items-center gap-1.5 text-xs font-semibold"
          title="Karakter Gardırobu & Analist Kadrosu"
        >
          <Palette size={15} />
          <span className="hidden xl:inline">Karakterler</span>
        </button>

        {/* Office Layout Editor Toggle (Phase 4) */}
        <button
          onClick={onToggleEditor}
          className={`p-2 rounded-xl border transition flex items-center gap-1.5 text-xs font-semibold ${
            isEditorOpen
              ? 'bg-amber-500/30 border-amber-400 text-amber-200'
              : 'bg-amber-950/30 hover:bg-amber-900/50 border-amber-500/40 text-amber-300'
          }`}
          title="Ofis Düzen Editörünü Aç / Kapat"
        >
          <Hammer size={15} />
          <span className="hidden xl:inline">Ofis Düzeni</span>
        </button>

        {/* Sound & 8-Bit Office Radio (Phase 5) */}
        <button
          onClick={onToggleSfx}
          className={`p-2 rounded-xl border transition text-xs ${
            sfxEnabled
              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
              : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-400'
          }`}
          title={sfxEnabled ? 'Bildirim Seslerini Kapat' : 'Bildirim Seslerini Aç'}
        >
          {sfxEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>

        <button
          onClick={onToggleRadio}
          className={`p-2 rounded-xl border transition text-xs ${
            radioEnabled
              ? 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-300 animate-pulse'
              : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-400'
          }`}
          title={radioEnabled ? '8-Bit Ofis Radyosunu Kapat' : '8-Bit Ofis Radyosunu Aç'}
        >
          <Radio size={14} />
        </button>

        {/* Theme Toggle Button */}
        <button
          onClick={onToggleTheme}
          className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-xl transition flex items-center gap-1.5 text-xs font-semibold"
          title={isDarkTheme ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
        >
          {isDarkTheme ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} className="text-indigo-400" />}
        </button>

        {/* NVIDIA NIM Key button */}
        <button
          onClick={onOpenApiKeyModal}
          className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 shadow-sm ${
            isConfigured
              ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-300 hover:bg-emerald-900/50'
              : 'bg-amber-950/40 border-amber-500/40 text-amber-300 hover:bg-amber-900/40'
          }`}
        >
          <Key size={13} />
          <span className="hidden sm:inline">{isConfigured ? 'NIM Aktif' : 'NIM API'}</span>
          {isConfigured ? (
            <CheckCircle2 size={12} className="text-emerald-400" />
          ) : (
            <AlertCircle size={12} className="text-amber-400" />
          )}
        </button>
      </div>
    </header>
  );
};
