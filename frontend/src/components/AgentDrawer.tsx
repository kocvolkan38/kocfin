import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Cpu, 
  Gamepad2, 
  ShieldCheck, 
  Sparkles,
  Bot,
  Send,
  MessageCircle,
  Coffee,
  Footprints
} from 'lucide-react';
import type { AgentInfo, FinbertNewsItem } from '../types';
import { assetUrl } from '../game/assets';
import { generateDemoAnalysis } from '../services/demoSimulator';
import { chatDirectNim, hasLocalNimKey } from '../services/directNimClient';

interface ChatMessage {
  role: 'user' | 'agent';
  text: string;
  timestamp: string;
}

interface AgentDrawerProps {
  agent: AgentInfo | null;
  newsFeed?: FinbertNewsItem[];
  portfolioBeta?: number;
  isDemoMode?: boolean;
  onClose: () => void;
  onAnalyze: (agentId: string, symbol?: string, prompt?: string) => Promise<any>;
  onSendArcade: (agentId: string) => void;
  onSendCoffee?: (agentId: string) => void;
  onVisitVolkan?: (agentId: string) => void;
}

export const AgentDrawer: React.FC<AgentDrawerProps> = ({
  agent,
  newsFeed = [],
  portfolioBeta,
  isDemoMode = false,
  onClose,
  onAnalyze,
  onSendArcade,
  onSendCoffee,
  onVisitVolkan,
}) => {
  const [customPrompt, setCustomPrompt] = useState('');
  const [symbol, setSymbol] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Reset chat when agent changes
  useEffect(() => {
    setChatMessages([]);
    setChatInput('');
    setAnalysisResult(null);
  }, [agent?.id]);

  // Scroll to bottom on new chat message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  if (!agent) return null;

  const handleRunAnalysis = async () => {
    setLoading(true);
    setAnalysisResult(null);
    try {
      const res = await onAnalyze(agent.id, symbol || undefined, customPrompt || undefined);
      setAnalysisResult(res);
    } catch (e: any) {
      alert('Analiz hatası: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendChat = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = chatInput.trim();
    setChatInput('');
    const ts = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg, timestamp: ts }]);
    setChatLoading(true);
    try {
      // If user configured their own NIM key locally and we are standalone/APK, connect directly to NVIDIA NIM!
      if (isDemoMode && hasLocalNimKey()) {
        const directReply = await chatDirectNim(agent.id, userMsg, agent.thoughts?.current_focus);
        if (directReply) {
          const agentTs = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
          setChatMessages(prev => [...prev, { role: 'agent', text: directReply, timestamp: agentTs }]);
          return;
        }
      }

      if (isDemoMode) {
        const sim = generateDemoAnalysis(agent.id, undefined, userMsg);
        const agentTs = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
        setChatMessages(prev => [...prev, { role: 'agent', text: sim.analysis, timestamp: agentTs }]);
        return;
      }
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent_id: agent.id, message: userMsg }),
      });
      if (!res.ok) throw new Error('API offline');
      const data = await res.json();
      const agentTs = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      setChatMessages(prev => [...prev, { role: 'agent', text: data.reply || 'Yanıt alınamadı.', timestamp: agentTs }]);
    } catch {
      const directReply = hasLocalNimKey() ? await chatDirectNim(agent.id, userMsg, agent.thoughts?.current_focus) : null;
      const sim = generateDemoAnalysis(agent.id, undefined, userMsg);
      const agentTs = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      setChatMessages(prev => [...prev, { role: 'agent', text: directReply || sim.analysis, timestamp: agentTs }]);
    } finally {
      setChatLoading(false);
    }
  };

  const getShiftBadge = () => {
    switch (agent.shiftStatus) {
      case 'ACTIVE_TRADING':
        return <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold">● Seans Açık (Aktif)</span>;
      case 'PRE_MARKET':
        return <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-semibold">◑ Açılış Öncesi Hazırlık</span>;
      case 'POST_MARKET':
        return <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-[10px] font-semibold">◐ Kapanış Raporlama</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full bg-slate-700/60 text-slate-400 border border-slate-600/30 text-[10px] font-semibold">○ Ofis Dışı / Mesai Dışı</span>;
    }
  };

  return (
    <div className="fixed top-14 right-4 bottom-24 w-80 md:w-96 bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl backdrop-blur-md z-30 flex flex-col overflow-hidden text-slate-100 animate-in slide-in-from-right-4 duration-200">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-start justify-between bg-slate-950/40">
        <div className="flex items-center gap-3">

          <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center overflow-hidden">
            <img
              src={assetUrl(`avatars/${agent.id}.png`)}
              onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
              alt={agent.name}
              className="w-12 h-12 object-contain pixel-canvas drop-shadow"
            />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-white text-base">{agent.name}</h3>
              <span className="text-[10px] font-mono text-slate-400">({agent.gender === 'female' ? 'Kadın' : 'Erkek'})</span>
            </div>
            <p className="text-xs text-sky-400 font-medium">{agent.role}</p>
            <div className="mt-1">{getShiftBadge()}</div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X size={18} />
        </button>
      </div>

      {/* Body content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* Live Thoughts Box (Ajanın Anlık Düşünceleri) */}
        <div className="p-3.5 bg-gradient-to-br from-indigo-950/40 via-slate-950/80 to-slate-900 border border-indigo-500/30 rounded-xl space-y-2.5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-bold text-sky-300 text-xs">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-sky-500"></span>
              </span>
              Canlı Zihin & Anlık Düşünce Akışı
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-mono">
              {agent.thoughts?.market_sentiment || 'ODAKLANMIŞ'}
            </span>
          </div>

          {/* Current Focus */}
          <div className="space-y-1 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
              🔍 Şu An Odaklandığı Konu:
            </span>
            <p className="text-white text-[11px] font-medium leading-relaxed">
              {agent.thoughts?.current_focus || `${agent.name} piyasa veri terminallerini ve anlık fiyat seviyelerini inceliyor.`}
            </p>
          </div>

          {/* Active Action */}
          <div className="space-y-1 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
              ⚡ Anlık Eylem & Plan:
            </span>
            <p className="text-sky-200 text-[11px] leading-relaxed">
              {agent.thoughts?.active_action || `Masasında strateji indikatörlerini tarıyor.`}
            </p>
          </div>

          {/* Internal Monologue */}
          {agent.thoughts?.internal_monologue && (
            <div className="p-2 rounded-lg bg-indigo-950/30 border border-indigo-500/20">
              <span className="text-[10px] text-indigo-300 uppercase font-semibold block mb-0.5">
                💬 İç Monolog / Kendi Kendine Notu:
              </span>
              <p className="text-slate-300 italic text-[11px] leading-relaxed">
                "{agent.thoughts.internal_monologue}"
              </p>
            </div>
          )}

          {/* Recent Activities Timeline */}
          {agent.thoughts?.recent_activities && agent.thoughts.recent_activities.length > 0 && (
            <div className="space-y-1 pt-1">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                Son Düşünce & Eylem Adımları:
              </span>
              <ul className="space-y-1 text-[10px] text-slate-400">
                {agent.thoughts.recent_activities.slice(0, 3).map((act, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-sky-400 mt-0.5">•</span>
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Volkan Special: Portfolio Beta */}
        {agent.id === 'volkan' && portfolioBeta !== undefined && (
          <div className="p-3 bg-slate-950/80 border border-sky-500/30 rounded-xl flex items-center justify-between">
            <span className="text-xs text-slate-300 font-semibold">📐 Portföy Beta Katsayısı</span>
            <span className={`text-sm font-bold font-mono px-3 py-0.5 rounded-lg ${
              portfolioBeta > 1.2 ? 'text-rose-400 bg-rose-950/40 border border-rose-500/30' :
              portfolioBeta < 0.8 ? 'text-emerald-400 bg-emerald-950/40 border border-emerald-500/30' :
              'text-amber-400 bg-amber-950/40 border border-amber-500/30'
            }`}>
              β = {portfolioBeta.toFixed(2)}
            </span>
          </div>
        )}

        {/* Müjde Special: Toplanan Haber Akışı (FinBERT Analizli) */}
        {agent.id === 'mujde' && (
          <div className="p-3.5 bg-slate-950/90 border border-cyan-500/30 rounded-xl space-y-3 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-bold text-cyan-300 text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
                Toplanan Haber Akışı (FinBERT Analizli)
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-mono">
                ProsusAI/finbert
              </span>
            </div>

            <p className="text-[10px] text-slate-400 leading-normal">
              Türkçe haber başlıkları İngilizceye çevrilip FinBERT duygu analizinden geçirilir. İlgili piyasa uzmanı masasına iletilir:
            </p>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {newsFeed.length === 0 ? (
                <div className="p-3 text-center text-slate-500 text-[11px] italic">
                  Haber terminalleri dinleniyor, yeni bülten bekleniyor...
                </div>
              ) : (
                newsFeed.map((item) => {
                  const isPositive = item.sentiment === 'positive';
                  const isNegative = item.sentiment === 'negative';

                  return (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition space-y-1.5"
                    >
                      {/* Header with Circle Indicator & Market */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {/* Circular Sentiment Badge */}
                          <span
                            className={`w-3 h-3 rounded-full flex-shrink-0 shadow-sm ${
                              isPositive
                                ? 'bg-emerald-500 ring-2 ring-emerald-500/40 animate-pulse'
                                : isNegative
                                ? 'bg-rose-500 ring-2 ring-rose-500/40 animate-pulse'
                                : 'bg-amber-500 ring-2 ring-amber-500/40'
                            }`}
                            title={`FinBERT: ${item.sentiment.toUpperCase()} (%${Math.round(item.score * 100)})`}
                          />

                          <span className="font-bold text-white text-[11px]">
                            [{item.target_market}]
                          </span>
                          <span className="text-[10px] text-slate-400">
                            → {item.target_agent.toUpperCase()} Masası
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 font-mono text-[9px]">
                          <span
                            className={`px-1.5 py-0.5 rounded font-bold ${
                              isPositive
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : isNegative
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            }`}
                          >
                            {isPositive ? 'POZİTİF' : isNegative ? 'NEGATİF' : 'NÖTR'} %{Math.round(item.score * 100)}
                          </span>
                          <span className="text-slate-500">{item.timestamp}</span>
                        </div>
                      </div>

                      {/* TR Headline */}
                      <p className="text-slate-200 text-[11px] font-medium leading-snug">
                        {item.headline_tr}
                      </p>

                      {/* EN Translation */}
                      {item.headline_en && (
                        <div className="pt-1 text-[10px] text-slate-400 italic bg-slate-950/40 p-1.5 rounded border border-slate-800/60 flex items-start gap-1">
                          <span className="text-cyan-400 font-mono not-italic text-[9px] uppercase font-bold">EN:</span>
                          <span>"{item.headline_en}"</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Performance Metrics */}
        <div className="grid grid-cols-3 gap-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">

          <div className="text-center">
            <span className="text-[10px] text-slate-400 block">Kazanma %</span>
            <span className="text-emerald-400 font-bold font-mono text-sm">%{agent.stats.winRate}</span>
          </div>
          <div className="text-center border-x border-slate-800">
            <span className="text-[10px] text-slate-400 block">İşlem</span>
            <span className="text-white font-bold font-mono text-sm">{agent.stats.tradesToday}</span>
          </div>
          <div className="text-center">
            <span className="text-[10px] text-slate-400 block">Odak</span>
            <span className="text-sky-400 font-bold font-mono text-xs">{agent.stats.favSymbol}</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onSendArcade(agent.id)}
            className="py-2 px-2.5 bg-pink-950/40 hover:bg-pink-900/50 border border-pink-500/40 text-pink-300 rounded-xl transition flex items-center justify-center gap-1.5 font-semibold text-xs"
          >
            <Gamepad2 size={14} /> Arcade
          </button>
          {onSendCoffee && (
            <button
              onClick={() => onSendCoffee(agent.id)}
              className="py-2 px-2.5 bg-amber-950/40 hover:bg-amber-900/50 border border-amber-500/40 text-amber-300 rounded-xl transition flex items-center justify-center gap-1.5 font-semibold text-xs"
            >
              <Coffee size={14} /> Kahve Molası
            </button>
          )}
          {onVisitVolkan && agent.id !== 'volkan' && (
            <button
              onClick={() => onVisitVolkan(agent.id)}
              className="col-span-2 py-2 px-3 bg-sky-950/50 hover:bg-sky-900/60 border border-sky-500/40 text-sky-300 rounded-xl transition flex items-center justify-center gap-1.5 font-semibold text-xs"
            >
              <Footprints size={14} /> Volkan'ın Masasına Rapor Götür
            </button>
          )}
        </div>

        {/* Nemotron Analysis Form */}
        <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
            <span className="flex items-center gap-1.5 text-sky-400">
              <Bot size={14} /> Nemotron AI Analiz İsteği
            </span>
            <span className="text-[10px] text-slate-400 font-mono">Piyasa: {agent.market}</span>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 uppercase font-semibold mb-1 block">
              Hisse / Sembol / Konu (Opsiyonel)
            </label>
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              placeholder={agent.id === 'volkan' ? 'Genel Portföy Dengeleme' : agent.stats.favSymbol}
              className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="text-[10px] text-slate-400 uppercase font-semibold mb-1 block">
              Özel Prompt / Soru
            </label>
            <textarea
              rows={2}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Örn: 14 günlük RSI ve son bilançoyu değerlendir..."
              className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 resize-none"
            />
          </div>

          <button
            onClick={handleRunAnalysis}
            disabled={loading}
            className="w-full py-2 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-semibold rounded-lg transition flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-md"
          >
            {loading ? (
              <span className="inline-flex items-center gap-1.5">
                <Cpu size={14} className="animate-spin" /> Nemotron Düşünüyor...
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Sparkles size={14} /> Analizi Başlat
              </span>
            )}
          </button>
        </div>

        {/* Live Analysis Output */}
        {analysisResult && (
          <div className="p-3.5 bg-slate-950 border border-emerald-500/40 rounded-xl space-y-2 animate-in fade-in">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-emerald-400 flex items-center gap-1">
                <ShieldCheck size={13} /> {analysisResult.mode === 'live' ? 'NVIDIA NIM Yanıtı' : 'Simüle Çıktı'}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                Güven: %{analysisResult.confidence}
              </span>
            </div>
            <p className="text-slate-200 leading-relaxed text-xs">
              {analysisResult.analysis}
            </p>
            {analysisResult.action && (
              <div className="pt-1 flex items-center justify-between text-[11px] font-mono border-t border-slate-800">
                <span className="text-slate-400">Sinyal Kararı:</span>
                <span className="font-bold text-emerald-400">{analysisResult.action}</span>
              </div>
            )}
          </div>
        )}

        {/* ─── Chat Section ─── */}
        <div className="p-3.5 bg-slate-950/80 border border-purple-500/30 rounded-xl space-y-3">
          <div className="flex items-center gap-1.5 font-bold text-purple-300 text-xs">
            <MessageCircle size={13} />
            {agent.name} ile Sohbet
            <span className="ml-auto text-[10px] text-slate-500 font-normal font-mono">Nemotron</span>
          </div>

          {/* Chat messages */}
          <div className="space-y-2 max-h-52 overflow-y-auto pr-1 min-h-[60px]">
            {chatMessages.length === 0 ? (
              <p className="text-center text-slate-600 text-[11px] italic py-3">
                {agent.name}'a bir şey sormak için aşağıya yazın...
              </p>
            ) : (
              chatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] px-2.5 py-1.5 rounded-xl text-[11px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-sky-700/60 text-sky-100 border border-sky-600/30 rounded-br-none'
                      : 'bg-slate-800/80 text-slate-200 border border-slate-700/50 rounded-bl-none'
                  }`}>
                    {msg.role === 'agent' && (
                      <span className="text-purple-400 font-semibold text-[10px] block mb-0.5">{agent.name}</span>
                    )}
                    <span>{msg.text}</span>
                    <span className="text-[9px] opacity-50 ml-2">{msg.timestamp}</span>
                  </div>
                </div>
              ))
            )}
            {chatLoading && (
              <div className="flex justify-start">
                <div className="px-2.5 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/50 text-slate-400 text-[11px] flex items-center gap-1.5">
                  <Cpu size={11} className="animate-spin text-purple-400" />
                  {agent.name} düşünüyor...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat input */}
          <div className="flex gap-2 items-center">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendChat(); } }}
              placeholder={`${agent.name}'a soru sor...`}
              className="flex-1 bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
            />
            <button
              onClick={handleSendChat}
              disabled={chatLoading || !chatInput.trim()}
              className="p-2 bg-purple-700/60 hover:bg-purple-600/70 border border-purple-500/40 text-purple-200 rounded-lg transition disabled:opacity-40"
            >
              <Send size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
