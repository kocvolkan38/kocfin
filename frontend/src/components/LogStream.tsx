import React, { useState } from 'react';
import { 
  Terminal, 
  ChevronUp, 
  ChevronDown, 
  Filter, 
  Zap, 
  Send
} from 'lucide-react';
import type { ActivityLog } from '../types';


interface LogStreamProps {
  logs: ActivityLog[];
  onDispatchNews: (headline: string, market: string, impact: string) => Promise<void>;
  onSelectAgent: (agentId: string) => void;
}

export const LogStream: React.FC<LogStreamProps> = ({
  logs,
  onDispatchNews,
  onSelectAgent,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [filter, setFilter] = useState<string>('ALL');
  const [showNewsModal, setShowNewsModal] = useState(false);
  const [newsHeadline, setNewsHeadline] = useState('');
  const [targetMarket, setTargetMarket] = useState('bist');
  const [impact, setImpact] = useState('pozitif');

  const filteredLogs = logs.filter(log => {
    if (filter === 'ALL') return true;
    if (filter === 'BIST') return log.agent_id === 'cengiz' || log.category.includes('BIST');
    if (filter === 'NASDAQ') return log.agent_id === 'asuman' || log.category.includes('NASDAQ');
    if (filter === 'EMTIA') return log.agent_id === 'demir' || log.category.includes('EMTİA');
    if (filter === 'FON') return log.agent_id === 'dogan' || log.category.includes('FON');
    if (filter === 'HABER') return log.agent_id === 'mujde' || log.category.includes('HABER');
    if (filter === 'PORTFOY') return log.agent_id === 'volkan' || log.category.includes('PORTFÖY');
    return true;
  });

  const latestLog = logs[0];

  const handleSendNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsHeadline.trim()) return;
    await onDispatchNews(newsHeadline, targetMarket, impact);
    setNewsHeadline('');
    setShowNewsModal(false);
  };

  const getCategoryBadgeClass = (category: string) => {
    if (category.includes('HABER') || category.includes('SICAK')) {
      return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
    }
    if (category.includes('ANALİZ')) {
      return 'bg-sky-500/20 text-sky-300 border-sky-500/30';
    }
    if (category.includes('PORTFÖY') || category.includes('ONAY')) {
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
    }
    if (category.includes('MOLA')) {
      return 'bg-pink-500/20 text-pink-300 border-pink-500/30';
    }
    return 'bg-slate-700/50 text-slate-300 border-slate-600/30';
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 transition-all duration-300 bg-slate-950/95 border-t border-slate-800 backdrop-blur-md">
      {/* Ticker bar header */}
      <div className="px-4 py-2 flex items-center justify-between gap-3 text-xs border-b border-slate-800/80">
        <div className="flex items-center gap-2 overflow-hidden flex-1">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1.5 font-bold text-white hover:text-sky-400 transition shrink-0"
          >
            <Terminal size={14} className="text-emerald-400" />
            <span className="font-pixel text-[10px]">CANLI AKIŞ</span>
            <span className="px-1.5 py-0.2 rounded bg-slate-800 text-[10px] font-mono text-slate-400">
              {logs.length}
            </span>
            {isExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>

          {/* Quick single line ticker preview */}
          {!isExpanded && latestLog && (
            <div className="flex items-center gap-2 overflow-hidden text-slate-300 text-[11px] truncate">
              <span className="font-mono text-slate-500 shrink-0">[{latestLog.timestamp}]</span>
              <button
                onClick={() => onSelectAgent(latestLog.agent_id)}
                className="font-semibold text-white hover:underline shrink-0"
              >
                {latestLog.agent_name}:
              </button>
              <span className={`px-1.5 py-0.5 rounded text-[10px] border shrink-0 ${getCategoryBadgeClass(latestLog.category)}`}>
                {latestLog.category}
              </span>
              <span className="truncate text-slate-400">{latestLog.message}</span>
            </div>
          )}
        </div>

        {/* Action button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowNewsModal(true)}
            className="px-2.5 py-1 bg-sky-950/40 hover:bg-sky-900/50 border border-sky-500/40 text-sky-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
          >
            <Zap size={12} />
            <span className="hidden sm:inline">Haber Fırlat</span>
          </button>
        </div>
      </div>

      {/* Expanded Log Drawer */}
      {isExpanded && (
        <div className="h-64 flex flex-col p-3 space-y-2 text-xs">
          {/* Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
            <Filter size={12} className="text-slate-400 shrink-0 mr-1" />
            {[
              { id: 'ALL', label: 'Tümü' },
              { id: 'BIST', label: 'BIST (Cengiz)' },
              { id: 'NASDAQ', label: 'NASDAQ (Asuman)' },
              { id: 'EMTIA', label: 'Emtia (Demir)' },
              { id: 'FON', label: 'Fon (Doğan)' },
              { id: 'HABER', label: 'Haberler (Müjde)' },
              { id: 'PORTFOY', label: 'Portföy (Volkan)' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg font-medium transition shrink-0 ${
                  filter === tab.id
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Log list */}
          <div className="flex-1 overflow-y-auto space-y-1.5 font-mono text-[11px] pr-1">
            {filteredLogs.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                Bu filtrede henüz bir log kaydı bulunmuyor.
              </div>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-2 p-2 rounded-lg bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 transition"
                >
                  <span className="text-slate-500 shrink-0 select-none">
                    [{log.timestamp}]
                  </span>
                  <button
                    onClick={() => onSelectAgent(log.agent_id)}
                    className="font-bold text-white hover:text-sky-400 hover:underline shrink-0"
                  >
                    {log.agent_name}
                  </button>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] border uppercase shrink-0 font-sans ${getCategoryBadgeClass(log.category)}`}>
                    {log.category}
                  </span>
                  <p className="text-slate-300 flex-1 leading-relaxed">
                    {log.message}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Breaking News Simulator Modal */}
      {showNewsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl text-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="font-bold text-white flex items-center gap-2">
                <Zap size={16} className="text-sky-400" /> Müjde'ye Sıcak Haber Pasla
              </h3>
              <button
                onClick={() => setShowNewsModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendNews} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Haber Başlığı</label>
                <input
                  type="text"
                  value={newsHeadline}
                  onChange={(e) => setNewsHeadline(e.target.value)}
                  placeholder="Örn: Fed faiz indirim döngüsünü başlattı..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Hedef Masa / Piyasa</label>
                  <select
                    value={targetMarket}
                    onChange={(e) => setTargetMarket(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="bist">BIST (Cengiz)</option>
                    <option value="nasdaq">NASDAQ (Asuman)</option>
                    <option value="emtia">Emtia (Demir)</option>
                    <option value="fon">Fon (Doğan)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Piyasa Etkisi</label>
                  <select
                    value={impact}
                    onChange={(e) => setImpact(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="pozitif">Pozitif / Alım</option>
                    <option value="negatif">Negatif / Risk</option>
                    <option value="notr">Nötr / Takip</option>
                  </select>
                </div>
              </div>

              <p className="text-[11px] text-slate-400">
                Müjde bu haberi aldığında haber terminalinden koşarak ilgili uzmanın masasına ulaştıracaktır.
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewsModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl flex items-center gap-1.5"
                >
                  <Send size={13} /> Masaya Ulaştır
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
