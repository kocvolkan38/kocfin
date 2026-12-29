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
import { FinancePortal } from './components/finance/FinancePortal';
import { cloneLayout, createDefaultLayout } from './game/layout/defaultLayout';
import { soundEngine } from './utils/sound';
import { apiUrl } from './config/appMeta';
import {
  buildIstanbulClock,
  createDemoFinbertItem,
  createInitialDemoLogs,
  createInitialDemoPortfolio,
  createInitialDemoPrices,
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
  MarketPriceItem,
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

  // Unified view switch: 'finance' (KocFin Web Portal) <-> 'pixel' (Full-Screen 2D AI Trading Floor)
  const [activeView, setActiveView] = useState<'finance' | 'pixel'>('finance');
  const [pendingFocusAgentId, setPendingFocusAgentId] = useState<AgentId | null>(null);
  const [reconnectTick, setReconnectTick] = useState(0);

  // Core UI state
  const [isDarkTheme, setIsDarkTheme] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [clockSchedule, setClockSchedule] = useState<ClockSchedule | null>(null);
  const [isSimulatedTime, setIsSimulatedTime] = useState(false);
  const simTimeRef = useRef({ isSim: false, hour: 14, min: 30 });
  const [isConfigured, setIsConfigured] = useState(false);
  const [currentModel, setCurrentModel] = useState('nvidia/nemotron-3.5-lightning-30b-a3b');
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);

  // Shared live financial & agent state (synchronized across Finance Portal & Pixel-Art Office!)
  const [selectedAgent, setSelectedAgent] = useState<AgentInfo | null>(null);
  const [agentsSnapshot, setAgentsSnapshot] = useState<AgentInfo[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(() => createInitialDemoPortfolio());
  const portfolioRef = useRef<PortfolioData | null>(portfolio);
  const [prices, setPrices] = useState<Record<string, MarketPriceItem>>(() => createInitialDemoPrices());
  const [newsFeed, setNewsFeed] = useState<FinbertNewsItem[]>([]);
  const [portfolioBeta, setPortfolioBeta] = useState<number>(1.08);

  // Phase 1: Camera state
  const [camera, setCamera] = useState<CameraSnapshot>({ zoom: 2, panX: 0, panY: 0, followAgentId: null });

  // Phase 2: RPG Dialog Bar
  const [activeDialog, setActiveDialog] = useState<OfficeDialogMessage | null>(null);

  // Phase 3A: Character Customizer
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

  const syncAgentsFromEngine = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const list: AgentInfo[] = [];
    engine.agents.forEach((ag) => list.push({ ...ag }));
    setAgentsSnapshot(list);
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

  // Portfolio sync into OfficeEngine
  useEffect(() => {
    if (engineRef.current && portfolio) {
      engineRef.current.setPortfolioData(portfolio);
    }
  }, [portfolio]);

  // Dialog auto-expire
  useEffect(() => {
    if (!activeDialog) return;
    const ms = Math.max(1200, activeDialog.expiresAt - Date.now());
    const t = window.setTimeout(() => setActiveDialog(null), ms);
    return () => window.clearTimeout(t);
  }, [activeDialog]);

  // Keep OfficeEngine alive across view switches so agents keep working in the background!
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

    // Load locally persisted layout & characters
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
      // ignore
    }

    syncAgentsFromEngine();
    engine.start();

    return () => {
      engine.stop();
    };
  }, [syncAgentsFromEngine]);

  // Responsive full-screen portrait & landscape canvas sizing whenever pixel view is visible or screen rotates
  useEffect(() => {
    if (activeView !== 'pixel') return;

    const updateViewport = (refit = false) => {
      const stage = stageRef.current;
      const engine = engineRef.current;
      if (!stage || !engine) return;
      const w = Math.max(320, Math.floor(stage.clientWidth));
      const h = Math.max(240, Math.floor(stage.clientHeight));
      engine.resizeViewport(w, h);
      if (refit) {
        engine.fitCamera();
      }
    };

    // Wait 1 frame so DOM layout settles after switching to full-screen pixel view
    const raf = requestAnimationFrame(() => {
      updateViewport(true);
      if (pendingFocusAgentId && engineRef.current) {
        engineRef.current.selectedAgentId = pendingFocusAgentId;
        engineRef.current.followAgent(pendingFocusAgentId);
        const ag = engineRef.current.agents.get(pendingFocusAgentId) || null;
        setSelectedAgent(ag ? { ...ag } : null);
        setPendingFocusAgentId(null);
      }
    });

    const onOrientOrResize = () => {
      window.setTimeout(() => updateViewport(!engineRef.current?.camera.followAgentId), 120);
    };

    const ro = new ResizeObserver(() => updateViewport(false));
    if (stageRef.current) ro.observe(stageRef.current);
    window.addEventListener('orientationchange', onOrientOrResize);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('orientationchange', onOrientOrResize);
    };
  }, [activeView, pendingFocusAgentId]);

  // Connect to FastAPI backend OR seamlessly activate built-in Live Demo Simulator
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
      const initPrices = createInitialDemoPrices();
      setClockSchedule(initClock);
      setPortfolio(initPortfolio);
      setPrices(initPrices);
      setLogs(createInitialDemoLogs());
      engineRef.current?.setClockSchedule(initClock);
      engineRef.current?.setPortfolioData(initPortfolio);
      syncAgentsFromEngine();

      setNewsFeed(
        DEMO_NEWS_POOL.slice(0, 4).map(n =>
          createDemoFinbertItem(n.headline, n.market, n.target, n.sentiment, n.score, n.headlineEn)
        )
      );

      demoClockInterval = window.setInterval(() => {
        const c = buildIstanbulClock(simTimeRef.current.isSim, simTimeRef.current.hour, simTimeRef.current.min);
        setClockSchedule(c);
        engineRef.current?.setClockSchedule(c);
        syncAgentsFromEngine();
      }, 2500);

      demoEventInterval = window.setInterval(() => {
        const engine = engineRef.current;
        if (!engine) return;
        const activeIds: AgentId[] = [];
        engine.agents.forEach((ag) => {
          if (ag.shiftStatus !== 'OUT_OF_OFFICE' && ag.state !== 'OFFLINE') activeIds.push(ag.id);
        });
        if (activeIds.length === 0) return;

        // Subtle live market micro-ticks for ticker & markets tab
        setPrices(prev => {
          const next = { ...prev };
          const keys = Object.keys(next);
          const pick = keys[Math.floor(Math.random() * keys.length)];
          if (pick && next[pick]) {
            const deltaPct = (Math.random() - 0.48) * 0.25;
            const newPrice = Number((next[pick].price * (1 + deltaPct / 100)).toFixed(next[pick].price < 10 ? 4 : 2));
            next[pick] = {
              ...next[pick],
              price: newPrice,
              change_pct: Number((next[pick].change_pct + deltaPct).toFixed(2)),
            };
          }
          return next;
        });

        const roll = Math.random();
        const ts = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        if (roll < 0.3 && activeIds.includes('mujde')) {
          const item = DEMO_NEWS_POOL[Math.floor(Math.random() * DEMO_NEWS_POOL.length)];
          const target = activeIds.includes(item.target) ? item.target : activeIds[0];
          const fb = createDemoFinbertItem(item.headline, item.market, target, item.sentiment, item.score, item.headlineEn);
          setNewsFeed(prev => [fb, ...prev.slice(0, 39)]);
          engine.triggerNewsDelivery(target, item.headline);
          const ag = engine.agents.get(target);
          if (ag) {
            ag.thoughts = {
              current_focus: `Müjde'nin FinBERT bülteni: ${item.headline.slice(0, 48)}`,
              active_action: `Haber (${item.sentiment}) fiyat etkisi hesaplanıyor.`,
              market_sentiment: item.sentiment === 'positive' ? 'POZİTİF' : item.sentiment === 'negative' ? 'TEMKİNLİ' : 'NÖTR',
              internal_monologue: 'Bu gelişmeyi portföy pozisyonlarına yansıtacağım.',
              recent_activities: [item.headline],
            };
          }
          setLogs(prev => [
            { id: `d-news-${Date.now()}`, timestamp: ts, agent_id: 'mujde', agent_name: 'Müjde', category: 'SICAK HABER', message: `${target.toUpperCase()} masasına ulaştırıldı: ${item.headline}` },
            ...prev.slice(0, 99),
          ]);
        } else if (roll < 0.62) {
          const analysts = activeIds.filter(id => id !== 'volkan' && id !== 'mujde');
          const chosen = analysts.length > 0 ? analysts[Math.floor(Math.random() * analysts.length)] : activeIds[0];
          const ag = engine.agents.get(chosen);
          const sim = generateDemoAnalysis(chosen);
          if (ag) {
            ag.thoughts = {
              current_focus: sim.analysis.slice(0, 65),
              active_action: 'Volkan ile portföy değerlendirmesi yapılıyor.',
              market_sentiment: 'ANALİZ TAMAM',
              internal_monologue: 'Güncel raporumu baş portföy yöneticisine sunuyorum.',
              recent_activities: [sim.analysis.slice(0, 80)],
            };
          }
          if (chosen !== 'volkan' && activeIds.includes('volkan')) {
            engine.triggerAgentVisit(chosen, 'volkan', sim.office_action.gist, 'analysis', 4.5);
          } else {
            engine.showSpeechBubble(chosen, sim.analysis.slice(0, 38) + '...', 'analysis', 5000);
          }
          setLogs(prev => [
            { id: `d-an-${Date.now()}`, timestamp: ts, agent_id: chosen, agent_name: ag?.name || chosen, category: 'ANALİZ', message: sim.analysis },
            ...prev.slice(0, 99),
          ]);
        } else if (roll < 0.84 && portfolioRef.current) {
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
        syncAgentsFromEngine();
      }, 9500);
    };

    const connectBackend = async () => {
      const statusEndpoint = apiUrl('/api/status');
      if (!statusEndpoint) {
        startBrowserDemoMode();
        return;
      }

      try {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 2400);
        const statusRes = await fetch(statusEndpoint, { signal: controller.signal });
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
        if (statusData.prices) setPrices(statusData.prices);
        if (statusData.clock) engineRef.current?.setClockSchedule(statusData.clock);

        const [portRes, logsRes, newsRes, betaRes, layoutRes, charsRes] = await Promise.allSettled([
          fetch(apiUrl('/api/portfolio')).then(r => r.json()),
          fetch(apiUrl('/api/logs')).then(r => r.json()),
          fetch(apiUrl('/api/news/feed')).then(r => r.json()),
          fetch(apiUrl('/api/portfolio/beta')).then(r => r.json()),
          fetch(apiUrl('/api/layout')).then(r => (r.ok ? r.json() : null)),
          fetch(apiUrl('/api/characters')).then(r => (r.ok ? r.json() : null)),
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
        }
        syncAgentsFromEngine();

        eventSource = new EventSource(apiUrl('/api/events'));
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
              syncAgentsFromEngine();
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
              if (data.prices) setPrices(data.prices);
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
              if (data.office_action) executeOfficeAction(data.office_action);
              else engine?.showSpeechBubble(data.agent_id, data.bubble, 'analysis', 5000);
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
  }, [executeOfficeAction, syncAgentsFromEngine, reconnectTick]);

  // --- Shared Handlers ---

  const handleWatchAgents = (focusAgentId?: AgentId) => {
    if (focusAgentId) setPendingFocusAgentId(focusAgentId);
    setActiveView('pixel');
  };

  const handleSaveApiKey = async (key: string, model: string): Promise<boolean> => {
    const endpoint = apiUrl('/api/settings');
    if (isDemoMode || !endpoint) {
      alert('Tarayıcı/APK yerleşik demo modunda API anahtarı sunucuya gönderilmez. Kendi KocFin sunucunuzu Ayarlar ekranından bağlayabilirsiniz.');
      return false;
    }
    try {
      const res = await fetch(endpoint, {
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

    const endpoint = apiUrl('/api/clock');
    if (isDemoMode || !endpoint) {
      const c = buildIstanbulClock(isSim, simTimeRef.current.hour, simTimeRef.current.min);
      setClockSchedule(c);
      engineRef.current?.setClockSchedule(c);
      syncAgentsFromEngine();
      return;
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_simulated: isSim, simulated_hour: hour, simulated_minute: minute }),
      });
      const data = await res.json();
      if (data.clock) {
        setClockSchedule(data.clock);
        engineRef.current?.setClockSchedule(data.clock);
        syncAgentsFromEngine();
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

    const endpoint = apiUrl('/api/news/dispatch');
    if (isDemoMode || !endpoint) {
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
      await fetch(endpoint, {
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
    const endpoint = apiUrl('/api/analyze');
    if (isDemoMode || !endpoint) {
      const sim = generateDemoAnalysis(agentId, symbol, prompt);
      executeOfficeAction(sim.office_action);
      return sim;
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent_id: agentId, symbol, custom_prompt: prompt }),
      });
      const data = await res.json();
      if (data.office_action) executeOfficeAction(data.office_action);
      else engineRef.current?.showSpeechBubble(agentId, `Analiz Bitti: ${data.analysis?.slice(0, 32)}...`, 'analysis', 5000);
      return data;
    } catch {
      const sim = generateDemoAnalysis(agentId, symbol, prompt);
      executeOfficeAction(sim.office_action);
      return sim;
    }
  };

  const handleSaveCharacters = async (profiles: CharacterProfileConfig[]) => {
    engineRef.current?.applyCharacterProfiles(profiles);
    syncAgentsFromEngine();
    try {
      localStorage.setItem(CHARS_STORAGE_KEY, JSON.stringify(profiles));
    } catch {
      // ignore
    }
    const endpoint = apiUrl('/api/characters');
    if (!isDemoMode && endpoint) {
      fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profiles }),
      }).catch(() => {});
    }
  };

  const handleResetCharacters = async () => {
    localStorage.removeItem(CHARS_STORAGE_KEY);
    const endpoint = apiUrl('/api/characters/reset');
    if (!isDemoMode && endpoint) {
      await fetch(endpoint, { method: 'POST' }).catch(() => {});
    }
    window.location.reload();
  };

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
    const endpoint = apiUrl('/api/layout');
    if (!isDemoMode && endpoint) {
      await fetch(endpoint, {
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
    const endpoint = apiUrl('/api/layout/reset');
    if (!isDemoMode && endpoint) {
      await fetch(endpoint, { method: 'POST' }).catch(() => {});
    }
  };

  const handleImportLayout = (imported: OfficeLayout) => {
    setLayoutHistory(h => [...h, cloneLayout(officeLayout)]);
    setOfficeLayout(imported);
    engineRef.current?.setLayout(imported);
  };

  return (
    <div className={`min-h-screen ${isDarkTheme ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'} relative`}>
      {/* 1. Primary KocFin Web Finance Portal (managed by the 6 AI agents in real time!) */}
      <div className={activeView === 'finance' ? 'block' : 'hidden'}>
        <FinancePortal
          portfolio={portfolio}
          prices={prices}
          agents={agentsSnapshot}
          logs={logs}
          newsFeed={newsFeed}
          clockSchedule={clockSchedule}
          isDarkTheme={isDarkTheme}
          isConfigured={isConfigured}
          isDemoMode={isDemoMode}
          sfxEnabled={sfxEnabled}
          radioEnabled={radioEnabled}
          onWatchAgents={handleWatchAgents}
          onRunAnalysis={handleRunAgentAnalysis}
          onDispatchNews={handleDispatchNews}
          onToggleTheme={() => setIsDarkTheme(prev => !prev)}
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
          onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
          onServerUrlSaved={() => setReconnectTick(t => t + 1)}
        />
      </div>

      {/* 2. Full-Screen 2D Pixel-Art Trading Floor (Portrait & Landscape Fullscreen + Pan/Follow) */}
      <div
        className={
          activeView === 'pixel'
            ? 'fixed inset-0 z-40 flex flex-col h-[100dvh] w-screen overflow-hidden select-none bg-slate-950'
            : 'fixed -left-[9999px] top-0 w-[800px] h-[400px] opacity-0 pointer-events-none'
        }
      >
        <Header
          clockSchedule={clockSchedule}
          isSimulatedTime={isSimulatedTime}
          isConfigured={isConfigured}
          isDemoMode={isDemoMode}
          isDarkTheme={isDarkTheme}
          isEditorOpen={isEditorOpen}
          sfxEnabled={sfxEnabled}
          radioEnabled={radioEnabled}
          onBackToFinance={() => {
            setIsEditorOpen(false);
            engineRef.current?.setEditorMode(false);
            setSelectedAgent(null);
            setActiveView('finance');
          }}
          onToggleTheme={() => setIsDarkTheme(prev => !prev)}
          onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
          onToggleTimeSimulation={handleToggleTimeSimulation}
          onTriggerArcade={handleTriggerArcade}
          onDispatchQuickNews={handleDispatchQuickNews}
          onTriggerHuddle={() => engineRef.current?.triggerTeamHuddle('Volkan tüm analistleri strateji toplantısına çağırdı!')}
          onToggleEditor={handleToggleEditor}
          onOpenCharacters={() => {
            syncAgentsFromEngine();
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

        {/* Fullscreen Canvas Stage (fills 100% height in both Portrait & Landscape!) */}
        <main className="flex-1 relative w-full h-full min-h-0 overflow-hidden">
          <div ref={stageRef} className="relative w-full h-full bg-slate-950 overflow-hidden">
            <canvas ref={canvasRef} className="pixel-canvas block w-full h-full" />

            {/* Zoom & Camera Follow Controls */}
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

            {/* Visual Office Layout Editor Toolbar */}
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

            {/* RPG Dialog Bar */}
            <OfficeDialogBar dialog={activeDialog} onClose={() => setActiveDialog(null)} />

            {/* Compact Scrollable Agent Pills (tap any agent -> follow camera + open info!) */}
            <div className="absolute bottom-2 left-2 right-2 z-20 flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 pointer-events-auto">
              {agentsSnapshot.map(agent => {
                const accent = agent.appearance?.accentColor || '#38bdf8';
                const isFollowed = camera.followAgentId === agent.id;
                return (
                  <button
                    key={agent.id}
                    onClick={() => {
                      if (engineRef.current) {
                        engineRef.current.selectedAgentId = agent.id;
                        engineRef.current.followAgent(agent.id);
                        const ag = engineRef.current.agents.get(agent.id) || null;
                        setSelectedAgent(ag ? { ...ag } : null);
                      }
                    }}
                    style={{ borderColor: isFollowed ? '#10b981' : `${accent}88` }}
                    className={`px-2.5 py-1 rounded-xl border text-[11px] font-semibold backdrop-blur-md transition-all shadow-md flex items-center gap-1.5 shrink-0 ${
                      isFollowed ? 'bg-emerald-950/90 text-emerald-200 ring-1 ring-emerald-400' : 'bg-slate-950/85 text-slate-100'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: accent }} />
                    <span>{agent.name}</span>
                    <span className="opacity-70 text-[9px] font-mono hidden sm:inline">[{agent.market}]</span>
                  </button>
                );
              })}
            </div>
          </div>
        </main>

        {/* Pixel-Art Mode Overlays */}
        {activeView === 'pixel' && (
          <>
            <PortfolioSummary
              portfolio={portfolio}
              onSelectAgent={(agentId) => {
                if (engineRef.current) {
                  engineRef.current.selectedAgentId = agentId;
                  engineRef.current.followAgent(agentId);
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
                  engineRef.current.followAgent(agentId);
                  const ag = engineRef.current.agents.get(agentId) || null;
                  setSelectedAgent(ag ? { ...ag } : null);
                }
              }}
            />
          </>
        )}
      </div>

      {/* Shared Modals */}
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
