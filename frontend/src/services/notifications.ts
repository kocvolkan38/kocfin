/**
 * Configurable Notification Engine (Android Native + Web Notification + In-App Toast + History)
 * Users can independently toggle each alert category in Settings:
 * - breakingNews: Yeni sıcak haberler (FinBERT)
 * - signalChanges: Sinyal değişimleri (AL -> SAT, TUT -> AL vb.)
 * - portfolioAdd: Portföye yeni enstrüman eklenmesi / alım
 * - portfolioRemove: Portföyden enstrüman çıkarılması / satış
 * - volkanDecisions: Volkan portföy onay / ret / 24s kural kararları
 * - priceAlerts: Sert fiyat hareketleri (±%2+)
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
  read?: boolean;
}

interface KocFinNotificationsPlugin {
  requestPermission(): Promise<{ granted: boolean }>;
  notify(options: { id: number; title: string; body: string; channel?: string }): Promise<{ sent: boolean }>;
}

const NativeNotify = registerPlugin<KocFinNotificationsPlugin>('KocFinNotifications');

const PREFS_KEY = 'kocfin_notification_prefs_v1';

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
    // ignore storage errors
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
const toastListeners = new Set<ToastListener>();
let notifCounter = 1000;

export function subscribeNotificationToasts(fn: ToastListener): () => void {
  toastListeners.add(fn);
  return () => toastListeners.delete(fn);
}

/**
 * Emits a notification if the master switch and the specific category toggle are enabled.
 * Fires native Android system notification, browser Notification (if granted), and in-app toast.
 */
export async function emitAppNotification(
  category: NotificationCategory,
  title: string,
  body: string,
  force = false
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
  };

  // 1. In-app toast + notification history listeners
  toastListeners.forEach(fn => fn(item));

  // 2. Native Android system status-bar notification
  if (isNativeAndroid()) {
    try {
      notifCounter = (notifCounter + 1) % 900000;
      await NativeNotify.notify({
        id: notifCounter,
        title,
        body,
        channel: category,
      });
    } catch {
      // ignore if permission not granted
    }
  } else if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    // 3. Web Browser Notification
    try {
      new Notification(title, { body });
    } catch {
      // ignore
    }
  }

  return item;
}
