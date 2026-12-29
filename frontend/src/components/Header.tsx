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
  Sunset
} from 'lucide-react';
import type { ClockSchedule } from '../types';


interface HeaderProps {
  clockSchedule: ClockSchedule | null;
  isSimulatedTime: boolean;
  isConfigured: boolean;
  isDarkTheme: boolean;
  onToggleTheme: () => void;
  onOpenApiKeyModal: () => void;
  onToggleTimeSimulation: (isSim: boolean, hour?: number, minute?: number) => void;

  onTriggerArcade: () => void;
  onDispatchQuickNews: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  clockSchedule,
  isSimulatedTime,
  isConfigured,
  isDarkTheme,
  onToggleTheme,
  onOpenApiKeyModal,
  onToggleTimeSimulation,
  onTriggerArcade,
  onDispatchQuickNews,
}) => {

  const [showTimePopover, setShowTimePopover] = useState(false);
  const [simHour, setSimHour] = useState(14);
  const [simMin, setSimMin] = useState(30);

  const lighting = clockSchedule?.lighting || 'NIGHT';
  const timeStr = clockSchedule?.time_str || '14:30:00';
  const markets = clockSchedule?.markets;

  return (
    <header className="bg-slate-900/90 border-b border-slate-800/80 backdrop-blur-md sticky top-0 z-30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-slate-100">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-sky-500 to-emerald-400 p-0.5 shadow-lg shadow-indigo-500/20 flex items-center justify-center">
          <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center font-pixel text-emerald-400 text-xs">
            KF
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-base tracking-tight text-white flex items-center gap-1.5">
              KocFin
              <span className="text-[10px] uppercase font-pixel tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                Live
              </span>
            </span>
          </div>
          <p className="text-[11px] text-slate-400 font-mono">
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

        {/* Theme Toggle Button */}
        <button
          onClick={onToggleTheme}
          className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-xl transition flex items-center gap-1.5 text-xs font-semibold"
          title={isDarkTheme ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
        >
          {isDarkTheme ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} className="text-indigo-400" />}
          <span className="hidden sm:inline">{isDarkTheme ? 'Açık' : 'Koyu'}</span>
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
          <span className="hidden sm:inline">{isConfigured ? 'NIM Aktif' : 'NIM API Key'}</span>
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
