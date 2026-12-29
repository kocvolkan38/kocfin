import React, { useEffect, useRef, useState } from 'react';
import { OfficeEngine } from './game/OfficeEngine';
import { Header } from './components/Header';
import { ApiKeyModal } from './components/ApiKeyModal';
import { AgentDrawer } from './components/AgentDrawer';
import { LogStream } from './components/LogStream';
import { PortfolioSummary } from './components/PortfolioSummary';
import type { AgentId, AgentInfo, ClockSchedule, ActivityLog, PortfolioData, FinbertNewsItem } from './types';



export const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<OfficeEngine | null>(null);

  // State
  const [isDarkTheme, setIsDarkTheme] = useState(true);
  const [clockSchedule, setClockSchedule] = useState<ClockSchedule | null>(null);
  const [isSimulatedTime, setIsSimulatedTime] = useState(false);
  const [isConfigured, setIsConfigured] = useState(false);
  const [currentModel, setCurrentModel] = useState('nvidia/nemotron-3.5-lightning-30b-a3b');
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);

  const [selectedAgent, setSelectedAgent] = useState<AgentInfo | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null);
  const [newsFeed, setNewsFeed] = useState<FinbertNewsItem[]>([]);
  const [portfolioBeta, setPortfolioBeta] = useState<number>(1.18);

  // Sync theme changes with HTML document and canvas engine
  useEffect(() => {
    if (isDarkTheme) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    if (engineRef.current) {
      engineRef.current.setDarkTheme(isDarkTheme);
    }
  }, [isDarkTheme]);

  // Sync portfolio data with canvas engine
  useEffect(() => {
    if (engineRef.current && portfolio) {
      engineRef.current.setPortfolioData(portfolio);
    }
  }, [portfolio]);

  // Initialize Canvas Engine
  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new OfficeEngine({
      canvas: canvasRef.current,
      onAgentClick: (agentId: AgentId) => {
        const ag = engine.agents.get(agentId) || null;
        setSelectedAgent(ag);
      },
    });

    engineRef.current = engine;
    engine.start();

    // Resize canvas to match internal resolution
    const updateSize = () => {
      if (!canvasRef.current || !engine) return;
      canvasRef.current.width = engine.cols * engine.tileSize * engine.scale;
      canvasRef.current.height = engine.rows * engine.tileSize * engine.scale;
    };
    updateSize();

    return () => {
      engine.stop();
    };
  }, []);

  // Fetch initial status & connect SSE
  useEffect(() => {
    // Initial status fetch
    fetch('/api/status')
      .then(res => res.json())
      .then(data => {
        setIsConfigured(data.api_key_configured);
        setCurrentModel(data.model);
        setClockSchedule(data.clock);
        setIsSimulatedTime(data.is_simulated_clock);
        if (engineRef.current && data.clock) {
          engineRef.current.setClockSchedule(data.clock);
        }
      })
      .catch(err => console.error('Status fetch error:', err));

    fetch('/api/portfolio')
      .then(res => res.json())
      .then(data => setPortfolio(data))
      .catch(err => console.error('Portfolio fetch error:', err));

    fetch('/api/logs')
      .then(res => res.json())
      .then(data => {
        if (data.logs) setLogs(data.logs);
      })
      .catch(err => console.error('Logs fetch error:', err));

    fetch('/api/news/feed')
      .then(res => res.json())
      .then(data => {
        if (data.feed) setNewsFeed(data.feed);
      })
      .catch(err => console.error('News feed fetch error:', err));

    fetch('/api/portfolio/beta')
      .then(res => res.json())
      .then(data => {
        if (data.portfolio_beta) setPortfolioBeta(data.portfolio_beta);
      })
      .catch(() => {}); // Beta is non-critical, ignore errors

    // SSE Connection
    const eventSource = new EventSource('/api/events');

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const engine = engineRef.current;

        const updateAgentThoughts = (thoughtsMap?: any) => {
          if (!thoughtsMap || !engine) return;
          for (const [aid, t] of Object.entries(thoughtsMap)) {
            const ag = engine.agents.get(aid as AgentId);
            if (ag) {
              ag.thoughts = t as any;
            }
          }
          setSelectedAgent(prev => {
            if (!prev) return null;
            const updated = engine.agents.get(prev.id);
            return updated ? { ...updated } : prev;
          });
        };

        if (data.type === 'INIT') {
          setClockSchedule(data.clock);
          setIsConfigured(data.is_configured);
          if (data.portfolio) setPortfolio(data.portfolio);
          if (data.logs) setLogs(data.logs);
          if (engine && data.clock) engine.setClockSchedule(data.clock);
          if (data.thoughts) updateAgentThoughts(data.thoughts);
        } else if (data.type === 'HEARTBEAT') {
          setClockSchedule(data.clock);
          if (engine && data.clock) engine.setClockSchedule(data.clock);
        } else if (data.type === 'NEWS_DISPATCH') {
          if (engine) {
            engine.triggerNewsDelivery(data.target, data.headline);
          }
          if (data.thoughts) updateAgentThoughts(data.thoughts);
          if (data.finbert) {
            setNewsFeed(prev => [data.finbert, ...prev.slice(0, 49)]);
          }
          // Prepend to logs
          setLogs(prev => [
            {
              id: `log-${Date.now()}`,
              timestamp: data.timestamp,
              agent_id: 'mujde',
              agent_name: 'Müjde',
              category: 'SICAK HABER',
              message: `${data.target.toUpperCase()} masasına ulaştırıldı: ${data.headline}`
            },
            ...prev.slice(0, 100)
          ]);
        } else if (data.type === 'ARCADE_PLAY') {
          if (engine) {
            engine.triggerArcadePlay(data.agent_id);
          }
          if (data.thoughts) updateAgentThoughts(data.thoughts);
          const agentNames: Record<string, string> = {
            volkan: 'Volkan', cengiz: 'Cengiz', asuman: 'Asuman',
            dogan: 'Doğan', demir: 'Demir', mujde: 'Müjde'
          };
          setLogs(prev => [
            {
              id: `log-${Date.now()}`,
              timestamp: data.timestamp,
              agent_id: data.agent_id,
              agent_name: agentNames[data.agent_id] || data.agent_id,
              category: 'MOLA',
              message: 'Arcade makinesinde oyun molası verdi 🕹️'
            },
            ...prev.slice(0, 100)
          ]);
        } else if (data.type === 'ANALYSIS_UPDATE') {
          if (engine) {
            engine.showSpeechBubble(data.agent_id, data.bubble, 'analysis', 5000);
          }
          if (data.thoughts) updateAgentThoughts(data.thoughts);
          setLogs(prev => [
            {
              id: `log-${Date.now()}`,
              timestamp: data.timestamp,
              agent_id: data.agent_id,
              agent_name: data.agent_name,
              category: 'ANALİZ',
              message: data.analysis?.analysis || 'Piyasa analizi tamamlandı.'
            },
            ...prev.slice(0, 100)
          ]);
        } else if (data.type === 'PORTFOLIO_UPDATE') {
          if (data.portfolio) {
            setPortfolio(data.portfolio);
            if (engine) engine.setPortfolioData(data.portfolio);
          }
        } else if (data.type === 'VOLKAN_DECISION') {
          if (engine) {
            engine.showSpeechBubble('volkan', data.bubble, 'decision', 6000);
            if (data.decision_badge) {
              engine.showVolkanDecision(data.decision_badge);
            }
          }
          if (data.thoughts) updateAgentThoughts(data.thoughts);
          if (data.portfolio) {
            setPortfolio(data.portfolio);
            if (engine) engine.setPortfolioData(data.portfolio);
          }
          setLogs(prev => [
            {
              id: `log-${Date.now()}`,
              timestamp: data.timestamp,
              agent_id: 'volkan',
              agent_name: 'Volkan',
              category: data.decision_badge?.type === 'APPROVED' ? 'PORTFÖY ONAY' : 'PORTFÖY RET / KURAL',
              message: data.message || 'Nemotron ile tüm masaların son raporları denetlendi ve portföy dengelendi.'
            },
            ...prev.slice(0, 100)
          ]);
        }
      } catch (e) {
        console.error('SSE message parse error:', e);
      }
    };

    eventSource.onerror = () => {
      console.warn('SSE connection disconnected. Reconnecting...');
    };


    return () => {
      eventSource.close();
    };
  }, []);

  // Handlers
  const handleSaveApiKey = async (key: string, model: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: key, model }),
      });
      const data = await res.json();
      setIsConfigured(data.is_configured);
      setCurrentModel(model);
      return data.success;
    } catch (e) {
      alert('Ayarlar kaydedilemedi: ' + e);
      return false;
    }
  };

  const handleToggleTimeSimulation = async (isSim: boolean, hour?: number, minute?: number) => {
    try {
      const res = await fetch('/api/clock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          is_simulated: isSim,
          simulated_hour: hour,
          simulated_minute: minute,
        }),
      });
      const data = await res.json();
      setIsSimulatedTime(isSim);
      if (data.clock) {
        setClockSchedule(data.clock);
        if (engineRef.current) engineRef.current.setClockSchedule(data.clock);
      }
    } catch (e) {
      console.error('Clock update error:', e);
    }
  };

  const handleTriggerArcade = () => {
    const list: AgentId[] = ['volkan', 'asuman', 'cengiz', 'dogan', 'demir', 'mujde'];
    const chosen = list[Math.floor(Math.random() * list.length)];
    if (engineRef.current) {
      engineRef.current.triggerArcadePlay(chosen);
    }
  };

  const handleDispatchQuickNews = async () => {
    const samples = [
      { headline: 'Fed yetkilisi enflasyon hedefine ulaşıldığını açıkladı.', market: 'nasdaq', impact: 'pozitif' },
      { headline: 'BIST 100 işlem hacmi 140 milyar TL barajını aştı.', market: 'bist', impact: 'pozitif' },
      { headline: 'Ons Altın jeopolitik gerilimle rekor seviyeyi test etti.', market: 'emtia', impact: 'pozitif' },
      { headline: 'Para piyasası fonlarına rekor haftalık giriş gerçekleşti.', market: 'fon', impact: 'notr' },
    ];
    const picked = samples[Math.floor(Math.random() * samples.length)];
    await handleDispatchNews(picked.headline, picked.market, picked.impact);
  };

  const handleDispatchNews = async (headline: string, market: string, impact: string) => {
    try {
      await fetch('/api/news/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headline, target_market: market, impact }),
      });
      const targetAgent = market === 'bist' ? 'cengiz' : (market === 'nasdaq' ? 'asuman' : (market === 'emtia' ? 'demir' : 'dogan'));
      if (engineRef.current) {
        engineRef.current.triggerNewsDelivery(targetAgent as AgentId, headline);
      }
    } catch (e) {
      console.error('Dispatch error:', e);
    }
  };

  const handleRunAgentAnalysis = async (agentId: string, symbol?: string, prompt?: string) => {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agent_id: agentId,
        symbol,
        custom_prompt: prompt,
      }),
    });
    const data = await res.json();
    if (engineRef.current) {
      engineRef.current.showSpeechBubble(
        agentId as AgentId,
        `Analiz Bitti: ${data.analysis?.slice(0, 32)}...`,
        'analysis',
        5000
      );
    }
    return data;
  };

  return (
    <div className={`min-h-screen ${isDarkTheme ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'} flex flex-col relative overflow-hidden select-none transition-colors duration-200`}>
      {/* Header */}
      <Header
        clockSchedule={clockSchedule}
        isSimulatedTime={isSimulatedTime}
        isConfigured={isConfigured}
        isDarkTheme={isDarkTheme}
        onToggleTheme={() => setIsDarkTheme(prev => !prev)}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        onToggleTimeSimulation={handleToggleTimeSimulation}
        onTriggerArcade={handleTriggerArcade}
        onDispatchQuickNews={handleDispatchQuickNews}
      />

      {/* Main Interactive Stage */}
      <main className="flex-1 flex flex-col items-center justify-center p-2 pb-24 relative w-full">
        {/* Game Canvas Container */}
        <div className={`relative rounded-2xl overflow-hidden border-2 ${isDarkTheme ? 'border-slate-800 shadow-2xl bg-slate-900' : 'border-slate-300 shadow-xl bg-slate-200'} group w-full max-w-[1600px]`}>
          <canvas
            ref={canvasRef}
            className="pixel-canvas block w-full h-auto cursor-default"
          />

          {/* Quick Agent Selector Pills at bottom of canvas */}
          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-center gap-1.5 flex-wrap pointer-events-auto">
            {[
              { id: 'volkan', name: 'Volkan', role: 'Portföy Yöneticisi', color: 'border-sky-500/50 bg-sky-950/60 text-sky-300' },
              { id: 'cengiz', name: 'Cengiz', role: 'BIST', color: 'border-rose-500/50 bg-rose-950/60 text-rose-300' },
              { id: 'asuman', name: 'Asuman', role: 'NASDAQ', color: 'border-purple-500/50 bg-purple-950/60 text-purple-300' },
              { id: 'dogan', name: 'Doğan', role: 'Fon', color: 'border-emerald-500/50 bg-emerald-950/60 text-emerald-300' },
              { id: 'demir', name: 'Demir', role: 'Emtia', color: 'border-amber-500/50 bg-amber-950/60 text-amber-300' },
              { id: 'mujde', name: 'Müjde', role: 'Haberci', color: 'border-cyan-500/50 bg-cyan-950/60 text-cyan-300' },
            ].map(agent => (
              <button
                key={agent.id}
                onClick={() => {
                  if (engineRef.current) {
                    engineRef.current.selectedAgentId = agent.id as AgentId;
                    const ag = engineRef.current.agents.get(agent.id as AgentId) || null;
                    setSelectedAgent(ag);
                  }
                }}
                className={`px-2.5 py-1 rounded-xl border text-[11px] font-semibold backdrop-blur-md transition-all hover:scale-105 shadow-md flex items-center gap-1.5 ${agent.color}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                <span>{agent.name}</span>
                <span className="opacity-70 text-[9px] font-mono">[{agent.role}]</span>
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Side Overlays */}
      <PortfolioSummary
        portfolio={portfolio}
        onSelectAgent={(agentId) => {
          if (engineRef.current) {
            engineRef.current.selectedAgentId = agentId as AgentId;
            const ag = engineRef.current.agents.get(agentId as AgentId) || null;
            setSelectedAgent(ag);
          }
        }}
      />

      <AgentDrawer
        agent={selectedAgent}
        newsFeed={newsFeed}
        portfolioBeta={portfolioBeta}
        onClose={() => {
          setSelectedAgent(null);
          if (engineRef.current) engineRef.current.selectedAgentId = null;
        }}
        onAnalyze={handleRunAgentAnalysis}
        onSendArcade={(agentId) => {
          if (engineRef.current) engineRef.current.triggerArcadePlay(agentId as AgentId);
        }}
      />

      {/* Kantan-style Live Log Stream Drawer */}
      <LogStream
        logs={logs}
        onDispatchNews={handleDispatchNews}
        onSelectAgent={(agentId) => {
          if (engineRef.current) {
            engineRef.current.selectedAgentId = agentId as AgentId;
            const ag = engineRef.current.agents.get(agentId as AgentId) || null;
            setSelectedAgent(ag);
          }
        }}
      />

      {/* NVIDIA NIM Key Modal */}
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        isConfigured={isConfigured}
        currentModel={currentModel}
        onSave={handleSaveApiKey}
      />
    </div>
  );
};

export default App;
