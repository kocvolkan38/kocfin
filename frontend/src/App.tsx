import React, { useCallback, useEffect, useRef, useState } from 'react';
import { OfficeEngine } from './game/OfficeEngine';
import { Header } from './components/Header';
import { ApiKeyModal } from './components/ApiKeyModal';
import { AgentDrawer } from './components/AgentDrawer';
import { LogStream } from './components/LogStream';
import { PortfolioSummary } from './components/PortfolioSummary';
import { ZoomControls } from './components/ZoomControls';
import { OfficeDialogBar } from './components/OfficeDialogBar';
import { CharacterCustomizerModal } from './components/CharacterCustomizerModal';
import { LayoutEditorToolbar } from './components/LayoutEditorToolbar';
import { cloneLayout, createDefaultLayout } from './game/layout/defaultLayout';
import { soundEngine } from './utils/sound';
import {
  buildIstanbulClock,
  createDemoFinbertItem,
  createInitialDemoLogs,
  createInitialDemoPortfolio,
  DEMO_NEWS_POOL,
  generateDemoAnalysis,
  generateDemoDecision,
} from './services/demoSimulator';
import type {
  ActivityLog,
  AgentId,
  AgentInfo,
  CameraSnapshot,
  CharacterProfileConfig,
  ClockSchedule,
  EditorTool,
  FinbertNewsItem,
  FloorStyle,
  FurnitureKind,
  OfficeAction,
  OfficeDialogMessage,
  OfficeLayout,
  PortfolioData,
} from './types';

const LAYOUT_STORAGE_KEY = 'kocfin_office_layout_v1';
const CHARS_STORAGE_KEY = 'kocfin_character_profiles_v1';

export const App: React.FC = () => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<OfficeEngine | null>(null);

  // Core UI state
  const [isDarkTheme, setIsDarkTheme] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [clockSchedule, setClockSchedule] = useState<ClockSchedule | null>(null);
  const [isSimulatedTime, setIsSimulatedTime] = useState(false);
  const simTimeRef = useRef({ isSim: false, hour: 14, min: 30 });
  const [isConfigured, setIsConfigured] = useState(false);
  const [currentModel, setCurrentModel] = useState('nvidia/nemotron-3.5-lightning-30b-a3b');
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);

  // Agents, Logs, Portfolio, News
  const [selectedAgent, setSelectedAgent] = useState<AgentInfo | null>(null);
  const [agentPills, setAgentPills] = useState<Array<{ id: string; name: string; role: string; accent: string }>>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null);
  const portfolioRef = useRef<PortfolioData | null>(null);
  const [newsFeed, setNewsFeed] = useState<FinbertNewsItem[]>([]);
  const [portfolioBeta, setPortfolioBeta] = useState<number>(1.08);

  // Phase 1: Camera state
  const [camera, setCamera] = useState<CameraSnapshot>({ zoom: 2, panX: 0, panY: 0, followAgentId: null });

  // Phase 2: RPG Dialog Bar state
  const [activeDialog, setActiveDialog] = useState<OfficeDialogMessage | null>(null);

  // Phase 3A: Character Customizer modal
  const [isCharModalOpen, setIsCharModalOpen] = useState(false);
  const [characterProfiles, setCharacterProfiles] = useState<CharacterProfileConfig[]>([]);

  // Phase 4: Visual Office Layout Editor
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editorTool, setEditorTool] = useState<EditorTool>('furniture_place');
  const [editorFurnitureKind, setEditorFurnitureKind] = useState<FurnitureKind>('potted_plant');
  const [editorFloorStyle, setEditorFloorStyle] = useState<FloorStyle>('parquet_oak');
  const [officeLayout, setOfficeLayout] = useState<OfficeLayout>(() => createDefaultLayout());
  const [layoutHistory, setLayoutHistory] = useState<OfficeLayout[]>([]);

  // Phase 5: Sound & 8-bit Radio
  const [sfxEnabled, setSfxEnabled] = useState(false);
  const [radioEnabled, setRadioEnabled] = useState(false);

  useEffect(() => {
    portfolioRef.current = portfolio;
  }, [portfolio]);

  const syncAgentPillsFromEngine = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const pills: Array<{ id: string; name: string; role: string; accent: string }> = [];
    engine.agents.forEach((ag) => {
      pills.push({
        id: ag.id,
        name: ag.name,
        role: ag.market,
        accent: ag.appearance?.accentColor || '#38bdf8',
      });
    });
    setAgentPills(pills);
    setCharacterProfiles(engine.getCharacterProfiles());
  }, []);

  const executeOfficeAction = useCallback((action?: OfficeAction) => {
    const engine = engineRef.current;
    if (!engine || !action) return;
    if (action.kind === 'visit_volkan' || action.kind === 'deliver_news') {
      const cat = action.category === 'arcade' ? 'dialog' : (action.category || 'analysis');
      engine.triggerAgentVisit(
        action.from_agent,
        action.to_agent || 'volkan',
        action.gist,
        cat,
        action.linger_sec || 4.8
      );
    } else if (action.kind === 'arcade_break') {
      engine.triggerArcadePlay(action.from_agent);
    } else if (action.kind === 'coffee_break') {
      engine.triggerCoffeeBreak(action.from_agent);
    } else if (action.kind === 'team_huddle') {
      engine.triggerTeamHuddle(action.gist);
    }
  }, []);

  // Theme sync
  useEffect(() => {
    if (isDarkTheme) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    engineRef.current?.setDarkTheme(isDarkTheme);
  }, [isDarkTheme]);

  // Portfolio sync
  useEffect(() => {
    if (engineRef.current && portfolio) {
      engineRef.current.setPortfolioData(portfolio);
    }
  }, [portfolio]);

  // Dialog auto-expire timer
  useEffect(() => {
    if (!activeDialog) return;
    const ms = Math.max(1200, activeDialog.expiresAt - Date.now());
    const t = window.setTimeout(() => setActiveDialog(null), ms);
    return () => window.clearTimeout(t);
  }, [activeDialog]);

  // Initialize Canvas Engine + ResizeObserver
  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new OfficeEngine({
      canvas: canvasRef.current,
      onAgentClick: (agentId: AgentId) => {
        const ag = engine.agents.get(agentId) || null;
        setSelectedAgent(ag ? { ...ag } : null);
      },
      onDialogShow: (msg) => setActiveDialog(msg),
      onCameraChange: (snap) => setCamera(snap),
      onLayoutChange: (nextLayout) => {
        setOfficeLayout(prev => {
          setLayoutHistory(h => [...h.slice(-19), cloneLayout(prev)]);
          return nextLayout;
        });
      },
      onSound: (kind) => soundEngine.playSfx(kind),
    });

    engineRef.current = engine;

    // Load locally persisted layout & characters first (overridden by backend if online)
    try {
      const savedLayout = localStorage.getItem(LAYOUT_STORAGE_KEY);
      if (savedLayout) {
        const parsed = JSON.parse(savedLayout) as OfficeLayout;
        if (Array.isArray(parsed.furniture)) {
          engine.setLayout(parsed);
          setOfficeLayout(parsed);
        }
      }
      const savedChars = localStorage.getItem(CHARS_STORAGE_KEY);
      if (savedChars) {
        const parsed = JSON.parse(savedChars) as CharacterProfileConfig[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          engine.applyCharacterProfiles(parsed);
        }
      }
    } catch {
      // ignore corrupted localStorage
    }

    syncAgentPillsFromEngine();

    const updateViewport = () => {
      if (!stageRef.current || !engineRef.current) return;
      const w = Math.max(640, Math.min(1600, Math.floor(stageRef.current.clientWidth)));
      const h = Math.max(360, Math.min(720, Math.round(w * (20 / 44))));
      engineRef.current.resizeViewport(w, h);
    };

    updateViewport();
    engine.fitCamera();
    engine.start();

    const ro = new ResizeObserver(() => updateViewport());
    if (stageRef.current) ro.observe(stageRef.current);

    return () => {
      ro.disconnect();
      engine.stop();
    };
  }, [syncAgentPillsFromEngine]);

  // Connect to FastAPI backend OR seamlessly activate Browser Demo Simulator (GitHub Pages)
  useEffect(() => {
    let eventSource: EventSource | null = null;
    let demoClockInterval: number | null = null;
    let demoEventInterval: number | null = null;
    let cancelled = false;

    const startBrowserDemoMode = () => {
      if (cancelled) return;
      setIsDemoMode(true);
      const initClock = buildIstanbulClock(simTimeRef.current.isSim, simTimeRef.current.hour, simTimeRef.current.min);
      const initPortfolio = createInitialDemoPortfolio();
      setClockSchedule(initClock);
      setPortfolio(initPortfolio);
      setLogs(createInitialDemoLogs());
      engineRef.current?.setClockSchedule(initClock);
      engineRef.current?.setPortfolioData(initPortfolio);

      // Seed initial news feed
      setNewsFeed(
        DEMO_NEWS_POOL.slice(0, 3).map(n =>
          createDemoFinbertItem(n.headline, n.market, n.target, n.sentiment, n.score, n.headlineEn)
        )
      );

      // Tick Istanbul wall clock every 2s
      demoClockInterval = window.setInterval(() => {
        const c = buildIstanbulClock(simTimeRef.current.isSim, simTimeRef.current.hour, simTimeRef.current.min);
        setClockSchedule(c);
        engineRef.current?.setClockSchedule(c);
      }, 2000);

      // Autonomous office activity every 10s
      demoEventInterval = window.setInterval(() => {
        const engine = engineRef.current;
        if (!engine) return;
        const activeIds: AgentId[] = [];
        engine.agents.forEach((ag) => {
          if (ag.shiftStatus !== 'OUT_OF_OFFICE' && ag.state !== 'OFFLINE') activeIds.push(ag.id);
        });
        if (activeIds.length === 0) return;

        const roll = Math.random();
        const ts = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        if (roll < 0.3 && activeIds.includes('mujde')) {
          const item = DEMO_NEWS_POOL[Math.floor(Math.random() * DEMO_NEWS_POOL.length)];
          const target = activeIds.includes(item.target) ? item.target : activeIds[0];
          const fb = createDemoFinbertItem(item.headline, item.market, target, item.sentiment, item.score, item.headlineEn);
          setNewsFeed(prev => [fb, ...prev.slice(0, 39)]);
          engine.triggerNewsDelivery(target, item.headline);
          setLogs(prev => [
            { id: `d-news-${Date.now()}`, timestamp: ts, agent_id: 'mujde', agent_name: 'Müjde', category: 'SICAK HABER', message: `${target.toUpperCase()} masasına ulaştırıldı: ${item.headline}` },
            ...prev.slice(0, 99),
          ]);
        } else if (roll < 0.62) {
          const analysts = activeIds.filter(id => id !== 'volkan' && id !== 'mujde');
          const chosen = analysts.length > 0 ? analysts[Math.floor(Math.random() * analysts.length)] : activeIds[0];
          const ag = engine.agents.get(chosen);
          const sim = generateDemoAnalysis(chosen);
          if (chosen !== 'volkan' && activeIds.includes('volkan')) {
            engine.triggerAgentVisit(chosen, 'volkan', sim.office_action.gist, 'analysis', 4.5);
          } else {
            engine.showSpeechBubble(chosen, sim.analysis.slice(0, 38) + '...', 'analysis', 5000);
          }
          setLogs(prev => [
            { id: `d-an-${Date.now()}`, timestamp: ts, agent_id: chosen, agent_name: ag?.name || chosen, category: 'ANALİZ', message: sim.analysis },
            ...prev.slice(0, 99),
          ]);
        } else if (roll < 0.82 && portfolioRef.current) {
          const dec = generateDemoDecision(portfolioRef.current);
          setPortfolio(dec.portfolio);
          engine.showVolkanDecision(dec.badge);
          engine.showSpeechBubble('volkan', `${dec.badge.symbol}: ${dec.badge.text}`, 'decision', 5000);
          setLogs(prev => [
            { id: `d-dec-${Date.now()}`, timestamp: ts, agent_id: 'volkan', agent_name: 'Volkan', category: dec.badge.type === 'APPROVED' ? 'PORTFÖY ONAY' : 'PORTFÖY RET', message: dec.message },
            ...prev.slice(0, 99),
          ]);
        } else {
          const chosen = activeIds[Math.floor(Math.random() * activeIds.length)];
          if (Math.random() < 0.5) engine.triggerArcadePlay(chosen);
          else engine.triggerCoffeeBreak(chosen);
        }
      }, 10000);
    };

    const connectBackend = async () => {
      try {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 2200);
        const statusRes = await fetch('/api/status', { signal: controller.signal });
        window.clearTimeout(timeout);
        if (!statusRes.ok) throw new Error('Backend unavailable');
        const contentType = statusRes.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) throw new Error('Static host');

        const statusData = await statusRes.json();
        if (cancelled) return;

        setIsDemoMode(false);
        setIsConfigured(statusData.api_key_configured);
        setCurrentModel(statusData.model);
        setClockSchedule(statusData.clock);
        setIsSimulatedTime(statusData.is_simulated_clock);
        if (statusData.clock) engineRef.current?.setClockSchedule(statusData.clock);

        // Fetch backend portfolio, logs, news, beta, layout, characters in parallel
        const [portRes, logsRes, newsRes, betaRes, layoutRes, charsRes] = await Promise.allSettled([
          fetch('/api/portfolio').then(r => r.json()),
          fetch('/api/logs').then(r => r.json()),
          fetch('/api/news/feed').then(r => r.json()),
          fetch('/api/portfolio/beta').then(r => r.json()),
          fetch('/api/layout').then(r => (r.ok ? r.json() : null)),
          fetch('/api/characters').then(r => (r.ok ? r.json() : null)),
        ]);

        if (portRes.status === 'fulfilled' && portRes.value) setPortfolio(portRes.value);
        if (logsRes.status === 'fulfilled' && logsRes.value?.logs) setLogs(logsRes.value.logs);
        if (newsRes.status === 'fulfilled' && newsRes.value?.feed) setNewsFeed(newsRes.value.feed);
        if (betaRes.status === 'fulfilled' && betaRes.value?.portfolio_beta) setPortfolioBeta(betaRes.value.portfolio_beta);
        if (layoutRes.status === 'fulfilled' && layoutRes.value?.furniture) {
          engineRef.current?.setLayout(layoutRes.value);
          setOfficeLayout(layoutRes.value);
        }
        if (charsRes.status === 'fulfilled' && Array.isArray(charsRes.value?.profiles) && charsRes.value.profiles.length > 0) {
          engineRef.current?.applyCharacterProfiles(charsRes.value.profiles);
          syncAgentPillsFromEngine();
        }

        // SSE stream
        eventSource = new EventSource('/api/events');
        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            const engine = engineRef.current;

            const updateThoughts = (thoughtsMap?: any) => {
              if (!thoughtsMap || !engine) return;
              for (const [aid, t] of Object.entries(thoughtsMap)) {
                const ag = engine.agents.get(aid);
                if (ag) ag.thoughts = t as any;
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
              if (data.thoughts) updateThoughts(data.thoughts);
            } else if (data.type === 'HEARTBEAT') {
              setClockSchedule(data.clock);
              if (engine && data.clock) engine.setClockSchedule(data.clock);
            } else if (data.type === 'NEWS_DISPATCH') {
              engine?.triggerNewsDelivery(data.target, data.headline);
              if (data.thoughts) updateThoughts(data.thoughts);
              if (data.finbert) setNewsFeed(prev => [data.finbert, ...prev.slice(0, 49)]);
              setLogs(prev => [
                {
                  id: `log-${Date.now()}`,
                  timestamp: data.timestamp,
                  agent_id: 'mujde',
                  agent_name: 'Müjde',
                  category: 'SICAK HABER',
                  message: `${String(data.target).toUpperCase()} masasına ulaştırıldı: ${data.headline}`,
                },
                ...prev.slice(0, 100),
              ]);
            } else if (data.type === 'AGENT_VISIT') {
              executeOfficeAction(data.action);
              if (data.thoughts) updateThoughts(data.thoughts);
            } else if (data.type === 'AGENT_DIALOG') {
              setActiveDialog({
                id: `srv-dlg-${Date.now()}`,
                fromId: data.from_id,
                fromName: data.from_name,
                toId: data.to_id,
                toName: data.to_name,
                category: data.category || 'dialog',
                text: data.text,
                timestamp: data.timestamp,
                expiresAt: Date.now() + 6000,
              });
            } else if (data.type === 'ARCADE_PLAY') {
              engine?.triggerArcadePlay(data.agent_id);
              if (data.thoughts) updateThoughts(data.thoughts);
            } else if (data.type === 'ANALYSIS_UPDATE') {
              if (data.office_action) {
                executeOfficeAction(data.office_action);
              } else {
                engine?.showSpeechBubble(data.agent_id, data.bubble, 'analysis', 5000);
              }
              if (data.thoughts) updateThoughts(data.thoughts);
              setLogs(prev => [
                {
                  id: `log-${Date.now()}`,
                  timestamp: data.timestamp,
                  agent_id: data.agent_id,
                  agent_name: data.agent_name,
                  category: 'ANALİZ',
                  message: data.analysis?.analysis || 'Piyasa analizi tamamlandı.',
                },
                ...prev.slice(0, 100),
              ]);
            } else if (data.type === 'PORTFOLIO_UPDATE') {
              if (data.portfolio) setPortfolio(data.portfolio);
            } else if (data.type === 'VOLKAN_DECISION') {
              engine?.showSpeechBubble('volkan', data.bubble, 'decision', 6000);
              if (data.decision_badge) engine?.showVolkanDecision(data.decision_badge);
              if (data.thoughts) updateThoughts(data.thoughts);
              if (data.portfolio) setPortfolio(data.portfolio);
              setLogs(prev => [
                {
                  id: `log-${Date.now()}`,
                  timestamp: data.timestamp,
                  agent_id: 'volkan',
                  agent_name: 'Volkan',
                  category: data.decision_badge?.type === 'APPROVED' ? 'PORTFÖY ONAY' : 'PORTFÖY RET / KURAL',
                  message: data.message || 'Portföy dengelendi.',
                },
                ...prev.slice(0, 100),
              ]);
            }
          } catch (e) {
            console.error('SSE parse error:', e);
          }
        };
      } catch {
        startBrowserDemoMode();
      }
    };

    connectBackend();

    return () => {
      cancelled = true;
      eventSource?.close();
      if (demoClockInterval !== null) window.clearInterval(demoClockInterval);
      if (demoEventInterval !== null) window.clearInterval(demoEventInterval);
    };
  }, [executeOfficeAction, syncAgentPillsFromEngine]);

  // --- Handlers ---

  const handleSaveApiKey = async (key: string, model: string): Promise<boolean> => {
    if (isDemoMode) {
      alert('Tarayıcı demo modunda API anahtarı sunucuya gönderilmez. Kendi sunucunuzda çalıştırarak canlı NVIDIA NIM bağlayabilirsiniz.');
      return false;
    }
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
    simTimeRef.current = {
      isSim,
      hour: hour ?? simTimeRef.current.hour,
      min: minute ?? simTimeRef.current.min,
    };
    setIsSimulatedTime(isSim);

    if (isDemoMode) {
      const c = buildIstanbulClock(isSim, simTimeRef.current.hour, simTimeRef.current.min);
      setClockSchedule(c);
      engineRef.current?.setClockSchedule(c);
      return;
    }

    try {
      const res = await fetch('/api/clock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_simulated: isSim, simulated_hour: hour, simulated_minute: minute }),
      });
      const data = await res.json();
      if (data.clock) {
        setClockSchedule(data.clock);
        engineRef.current?.setClockSchedule(data.clock);
      }
    } catch (e) {
      console.error('Clock update error:', e);
    }
  };

  const handleTriggerArcade = () => {
    const engine = engineRef.current;
    if (!engine) return;
    const active = Array.from(engine.agents.values()).filter(a => a.shiftStatus !== 'OUT_OF_OFFICE');
    if (active.length === 0) return;
    const chosen = active[Math.floor(Math.random() * active.length)];
    engine.triggerArcadePlay(chosen.id);
  };

  const handleDispatchNews = async (headline: string, market: string, impact: string) => {
    const targetAgent = market === 'bist' ? 'cengiz' : market === 'nasdaq' ? 'asuman' : market === 'emtia' ? 'demir' : 'dogan';
    engineRef.current?.triggerNewsDelivery(targetAgent, headline);

    if (isDemoMode) {
      const sent = impact === 'negatif' ? 'negative' : impact === 'pozitif' ? 'positive' : 'neutral';
      const fb = createDemoFinbertItem(headline, market, targetAgent, sent, 0.89);
      setNewsFeed(prev => [fb, ...prev.slice(0, 39)]);
      setLogs(prev => [
        { id: `d-man-news-${Date.now()}`, timestamp: fb.timestamp, agent_id: 'mujde', agent_name: 'Müjde', category: 'SICAK HABER', message: `${targetAgent.toUpperCase()} masasına ulaştırıldı: ${headline}` },
        ...prev.slice(0, 99),
      ]);
      return;
    }

    try {
      await fetch('/api/news/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headline, target_market: market, impact }),
      });
    } catch (e) {
      console.error('Dispatch error:', e);
    }
  };

  const handleDispatchQuickNews = async () => {
    const picked = DEMO_NEWS_POOL[Math.floor(Math.random() * DEMO_NEWS_POOL.length)];
    await handleDispatchNews(picked.headline, picked.market, picked.sentiment === 'negative' ? 'negatif' : 'pozitif');
  };

  const handleRunAgentAnalysis = async (agentId: string, symbol?: string, prompt?: string) => {
    if (isDemoMode) {
      const sim = generateDemoAnalysis(agentId, symbol, prompt);
      executeOfficeAction(sim.office_action);
      return sim;
    }

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent_id: agentId, symbol, custom_prompt: prompt }),
      });
      const data = await res.json();
      if (data.office_action) {
        executeOfficeAction(data.office_action);
      } else {
        engineRef.current?.showSpeechBubble(agentId, `Analiz Bitti: ${data.analysis?.slice(0, 32)}...`, 'analysis', 5000);
      }
      return data;
    } catch {
      const sim = generateDemoAnalysis(agentId, symbol, prompt);
      executeOfficeAction(sim.office_action);
      return sim;
    }
  };

  // Phase 3A: Save customized character profiles
  const handleSaveCharacters = async (profiles: CharacterProfileConfig[]) => {
    engineRef.current?.applyCharacterProfiles(profiles);
    syncAgentPillsFromEngine();
    try {
      localStorage.setItem(CHARS_STORAGE_KEY, JSON.stringify(profiles));
    } catch {
      // ignore quota error
    }
    if (!isDemoMode) {
      fetch('/api/characters', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profiles }),
      }).catch(() => {});
    }
  };

  const handleResetCharacters = async () => {
    localStorage.removeItem(CHARS_STORAGE_KEY);
    if (!isDemoMode) {
      await fetch('/api/characters/reset', { method: 'POST' }).catch(() => {});
    }
    window.location.reload();
  };

  // Phase 4: Layout Editor handlers
  const handleToggleEditor = () => {
    const next = !isEditorOpen;
    setIsEditorOpen(next);
    engineRef.current?.setEditorMode(next, editorTool);
  };

  const handleSelectEditorTool = (tool: EditorTool, kind?: FurnitureKind, floor?: FloorStyle) => {
    setEditorTool(tool);
    if (kind) setEditorFurnitureKind(kind);
    if (floor) setEditorFloorStyle(floor);
    engineRef.current?.setEditorTool(tool, kind ?? editorFurnitureKind, floor ?? editorFloorStyle);
  };

  const handleUndoLayout = () => {
    if (layoutHistory.length === 0) return;
    const prev = layoutHistory[layoutHistory.length - 1];
    setLayoutHistory(h => h.slice(0, -1));
    setOfficeLayout(prev);
    engineRef.current?.setLayout(prev);
  };

  const handleSaveLayout = async () => {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(officeLayout));
    } catch {
      // ignore
    }
    if (!isDemoMode) {
      await fetch('/api/layout', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(officeLayout),
      }).catch(() => {});
    }
    setActiveDialog({
      id: `layout-saved-${Date.now()}`,
      fromId: 'volkan',
      fromName: 'KocFin Ofis',
      category: 'decision',
      text: 'Ofis düzeni kaydedildi ve BFS yol bulma haritası güncellendi!',
      timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      expiresAt: Date.now() + 4000,
    });
  };

  const handleResetLayout = async () => {
    const def = createDefaultLayout();
    setLayoutHistory(h => [...h, cloneLayout(officeLayout)]);
    setOfficeLayout(def);
    engineRef.current?.setLayout(def);
    localStorage.removeItem(LAYOUT_STORAGE_KEY);
    if (!isDemoMode) {
      await fetch('/api/layout/reset', { method: 'POST' }).catch(() => {});
    }
  };

  const handleImportLayout = (imported: OfficeLayout) => {
    setLayoutHistory(h => [...h, cloneLayout(officeLayout)]);
    setOfficeLayout(imported);
    engineRef.current?.setLayout(imported);
  };

  return (
    <div className={`min-h-screen ${isDarkTheme ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'} flex flex-col relative overflow-hidden select-none transition-colors duration-200`}>
      <Header
        clockSchedule={clockSchedule}
        isSimulatedTime={isSimulatedTime}
        isConfigured={isConfigured}
        isDemoMode={isDemoMode}
        isDarkTheme={isDarkTheme}
        isEditorOpen={isEditorOpen}
        sfxEnabled={sfxEnabled}
        radioEnabled={radioEnabled}
        onToggleTheme={() => setIsDarkTheme(prev => !prev)}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        onToggleTimeSimulation={handleToggleTimeSimulation}
        onTriggerArcade={handleTriggerArcade}
        onDispatchQuickNews={handleDispatchQuickNews}
        onTriggerHuddle={() => engineRef.current?.triggerTeamHuddle('Volkan tüm analistleri strateji toplantısına çağırdı!')}
        onToggleEditor={handleToggleEditor}
        onOpenCharacters={() => {
          syncAgentPillsFromEngine();
          setIsCharModalOpen(true);
        }}
        onToggleSfx={() => {
          const next = !sfxEnabled;
          setSfxEnabled(next);
          soundEngine.setSfxEnabled(next);
        }}
        onToggleRadio={() => {
          const next = !radioEnabled;
          setRadioEnabled(next);
          soundEngine.setRadioEnabled(next);
        }}
      />

      {/* Main Interactive Stage */}
      <main className="flex-1 flex flex-col items-center justify-center p-2 pb-24 relative w-full">
        <div
          ref={stageRef}
          className={`relative rounded-2xl overflow-hidden border-2 ${isDarkTheme ? 'border-slate-800 shadow-2xl bg-slate-900' : 'border-slate-300 shadow-xl bg-slate-200'} group w-full max-w-[1600px]`}
        >
          <canvas ref={canvasRef} className="pixel-canvas block w-full h-auto" />

          {/* Phase 1: Zoom & Camera Follow Controls */}
          <ZoomControls
            camera={camera}
            selectedAgentName={selectedAgent?.name || null}
            onZoomIn={() => engineRef.current?.setZoom(camera.zoom + 0.5)}
            onZoomOut={() => engineRef.current?.setZoom(camera.zoom - 0.5)}
            onFit={() => engineRef.current?.fitCamera()}
            onToggleFollow={() => {
              if (!engineRef.current) return;
              if (camera.followAgentId) engineRef.current.followAgent(null);
              else if (selectedAgent) engineRef.current.followAgent(selectedAgent.id);
            }}
          />

          {/* Phase 4: Visual Office Layout Editor Toolbar */}
          <LayoutEditorToolbar
            isOpen={isEditorOpen}
            tool={editorTool}
            furnitureKind={editorFurnitureKind}
            floorStyle={editorFloorStyle}
            canUndo={layoutHistory.length > 0}
            layout={officeLayout}
            onSelectTool={handleSelectEditorTool}
            onUndo={handleUndoLayout}
            onReset={handleResetLayout}
            onSave={handleSaveLayout}
            onImport={handleImportLayout}
            onClose={() => {
              setIsEditorOpen(false);
              engineRef.current?.setEditorMode(false);
            }}
          />

          {/* Phase 2: RPG Dialog Bar */}
          <OfficeDialogBar dialog={activeDialog} onClose={() => setActiveDialog(null)} />

          {/* Quick Agent Selector Pills */}
          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-center gap-1.5 flex-wrap pointer-events-auto">
            {agentPills.map(agent => (
              <button
                key={agent.id}
                onClick={() => {
                  if (engineRef.current) {
                    engineRef.current.selectedAgentId = agent.id;
                    const ag = engineRef.current.agents.get(agent.id) || null;
                    setSelectedAgent(ag ? { ...ag } : null);
                  }
                }}
                style={{ borderColor: `${agent.accent}88` }}
                className="px-2.5 py-1 rounded-xl border bg-slate-950/80 text-slate-100 text-[11px] font-semibold backdrop-blur-md transition-all hover:scale-105 shadow-md flex items-center gap-1.5"
              >
                <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: agent.accent }} />
                <span>{agent.name}</span>
                <span className="opacity-70 text-[9px] font-mono">[{agent.role}]</span>
              </button>
            ))}
          </div>
        </div>
      </main>

      <PortfolioSummary
        portfolio={portfolio}
        onSelectAgent={(agentId) => {
          if (engineRef.current) {
            engineRef.current.selectedAgentId = agentId;
            const ag = engineRef.current.agents.get(agentId) || null;
            setSelectedAgent(ag ? { ...ag } : null);
          }
        }}
      />

      <AgentDrawer
        agent={selectedAgent}
        newsFeed={newsFeed}
        portfolioBeta={portfolioBeta}
        isDemoMode={isDemoMode}
        onClose={() => {
          setSelectedAgent(null);
          if (engineRef.current) {
            engineRef.current.selectedAgentId = null;
            engineRef.current.followAgent(null);
          }
        }}
        onAnalyze={handleRunAgentAnalysis}
        onSendArcade={(agentId) => engineRef.current?.triggerArcadePlay(agentId)}
        onSendCoffee={(agentId) => engineRef.current?.triggerCoffeeBreak(agentId)}
        onVisitVolkan={(agentId) => {
          const ag = engineRef.current?.agents.get(agentId);
          engineRef.current?.triggerAgentVisit(
            agentId,
            'volkan',
            `${ag?.name || agentId}: ${ag?.market || 'Piyasa'} güncel teknik değerlendirmesini sunuyorum!`,
            'analysis',
            4.8
          );
        }}
      />

      <LogStream
        logs={logs}
        onDispatchNews={handleDispatchNews}
        onSelectAgent={(agentId) => {
          if (engineRef.current) {
            engineRef.current.selectedAgentId = agentId;
            const ag = engineRef.current.agents.get(agentId) || null;
            setSelectedAgent(ag ? { ...ag } : null);
          }
        }}
      />

      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        isConfigured={isConfigured}
        isDemoMode={isDemoMode}
        currentModel={currentModel}
        onSave={handleSaveApiKey}
      />

      <CharacterCustomizerModal
        isOpen={isCharModalOpen}
        profiles={characterProfiles}
        assets={engineRef.current?.assets || null}
        onClose={() => setIsCharModalOpen(false)}
        onSaveProfiles={handleSaveCharacters}
        onResetDefaults={handleResetCharacters}
      />
    </div>
  );
};

export default App;
