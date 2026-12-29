/**
 * Configurable Notification Engine with Deep-Link Routing (Android Native + Web + Toast + History)
 * Tapping ANY notification (Android status bar, browser notification, in-app toast, or history item)
 * navigates directly to the relevant KocFin page (Stock Detail, Fund Detail, Commodity, Model Portfolio, News, or Pixel Office).
 */

import { registerPlugin } from '@capacitor/core';
import { isNativeAndroid } from '../config/appMeta';

export type NotificationCategory =
  | 'breakingNews'
  | 'signalChanges'
  | 'portfolioAdd'
  | 'portfolioRemove'
  | 'volkanDecisions'
  | 'priceAlerts';

export type NotificationRoute =
  | { tab: 'dashboard' }
  | { tab: 'portfolio' }
  | { tab: 'stock'; symbol: string }
  | { tab: 'fund'; code: string }
  | { tab: 'commodity'; id: string }
  | { tab: 'news' }
  | { tab: 'markets'; market?: 'BIST' | 'NASDAQ' }
  | { tab: 'pixel'; agentId?: string };

export interface NotificationPreferences {
  enabled: boolean;
  breakingNews: boolean;
  signalChanges: boolean;
  portfolioAdd: boolean;
  portfolioRemove: boolean;
  volkanDecisions: boolean;
  priceAlerts: boolean;
}

export interface AppNotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  timestamp: string;
  route: NotificationRoute;
  read?: boolean;
}

interface KocFinNotificationsPlugin {
  requestPermission(): Promise<{ granted: boolean }>;
  notify(options: { id: number; title: string; body: string; channel?: string; routeJson?: string }): Promise<{ sent: boolean }>;
  getPendingRoute(): Promise<{ routeJson?: string | null }>;
  addListener(
    eventName: 'notificationTapped',
    listenerFunc: (event: { routeJson?: string }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const NativeNotify = registerPlugin<KocFinNotificationsPlugin>('KocFinNotifications');

const PREFS_KEY = 'kocfin_notification_prefs_v1';
const HISTORY_KEY = 'kocfin_notification_history_v1';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  enabled: true,
  breakingNews: true,
  signalChanges: true,
  portfolioAdd: true,
  portfolioRemove: true,
  volkanDecisions: true,
  priceAlerts: false,
};

export function loadNotificationPrefs(): NotificationPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_NOTIFICATION_PREFS };
    return { ...DEFAULT_NOTIFICATION_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
}

export function saveNotificationPrefs(prefs: NotificationPreferences) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function loadNotificationHistory(): AppNotificationItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function appendNotificationHistory(item: AppNotificationItem) {
  try {
    const prev = loadNotificationHistory();
    const next = [item, ...prev].slice(0, 60);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function clearNotificationHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (isNativeAndroid()) {
    try {
      const res = await NativeNotify.requestPermission();
      return Boolean(res?.granted);
    } catch {
      return false;
    }
  }
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    try {
      const res = await Notification.requestPermission();
      return res === 'granted';
    } catch {
      return false;
    }
  }
  return false;
}

type ToastListener = (item: AppNotificationItem) => void;
type RouteListener = (route: NotificationRoute) => void;

const toastListeners = new Set<ToastListener>();
const routeListeners = new Set<RouteListener>();
let notifCounter = 1000;
let nativeBridgeInitialized = false;

export function subscribeNotificationToasts(fn: ToastListener): () => void {
  toastListeners.add(fn);
  return () => toastListeners.delete(fn);
}

export function subscribeNotificationRoutes(fn: RouteListener): () => void {
  routeListeners.add(fn);

  // Wire native Android notification tap listener + check cold-start pending route once
  if (isNativeAndroid() && !nativeBridgeInitialized) {
    nativeBridgeInitialized = true;
    NativeNotify.addListener('notificationTapped', (ev) => {
      if (!ev?.routeJson) return;
      try {
        const parsed = JSON.parse(ev.routeJson) as NotificationRoute;
        routeListeners.forEach(cb => cb(parsed));
      } catch {
        // ignore invalid json
      }
    }).catch(() => {});

    NativeNotify.getPendingRoute()
      .then((res) => {
        if (res?.routeJson) {
          const parsed = JSON.parse(res.routeJson) as NotificationRoute;
          routeListeners.forEach(cb => cb(parsed));
        }
      })
      .catch(() => {});
  }

  return () => routeListeners.delete(fn);
}

export function dispatchNotificationRoute(route: NotificationRoute) {
  routeListeners.forEach(fn => fn(route));
}

export async function emitAppNotification(
  category: NotificationCategory,
  title: string,
  body: string,
  force = false,
  route: NotificationRoute = { tab: 'dashboard' }
): Promise<AppNotificationItem | null> {
  const prefs = loadNotificationPrefs();
  if (!force && (!prefs.enabled || !prefs[category])) {
    return null;
  }

  const item: AppNotificationItem = {
    id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category,
    title,
    body,
    timestamp: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    route,
  };

  appendNotificationHistory(item);
  toastListeners.forEach(fn => fn(item));

  // Suppress OS/Android/Browser push notifications when the app is open in foreground!
  // In-app toast already shows inside the app; OS push fires ONLY when app is backgrounded.
  const isForeground =
    typeof document !== 'undefined' && document.visibilityState === 'visible';
  if (isForeground) {
    return item;
  }

  if (isNativeAndroid()) {
    try {
      notifCounter = (notifCounter + 1) % 900000;
      await NativeNotify.notify({
        id: notifCounter,
        title,
        body,
        channel: category,
        routeJson: JSON.stringify(route),
      });
    } catch {
      // ignore
    }
  } else if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      const n = new Notification(title, { body });
      n.onclick = () => {
        window.focus();
        dispatchNotificationRoute(route);
        n.close();
      };
    } catch {
      // ignore
    }
  }

  return item;
}
