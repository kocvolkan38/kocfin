export const APP_VERSION = '2.0.0';
export const GITHUB_OWNER = 'kocvolkan38';
export const GITHUB_REPO = 'kocfin';
export const GITHUB_RELEASES_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`;

const SERVER_URL_KEY = 'kocfin_server_url';

export function getSavedServerUrl(): string {
  try {
    return (localStorage.getItem(SERVER_URL_KEY) || '').trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function setSavedServerUrl(url: string) {
  try {
    const clean = url.trim().replace(/\/+$/, '');
    if (clean) localStorage.setItem(SERVER_URL_KEY, clean);
    else localStorage.removeItem(SERVER_URL_KEY);
  } catch {
    // ignore storage errors
  }
}

export function isNativeAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as any).Capacitor;
  return Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
}

/**
 * Resolves API endpoint URL:
 * - If user configured a custom server URL (useful in Android APK), uses that base.
 * - On native Android with no custom URL, returns empty (triggers built-in live simulator).
 * - On web, uses relative path (/api/...).
 */
export function apiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const custom = getSavedServerUrl();
  if (custom) return `${custom}${cleanPath}`;
  if (isNativeAndroid()) return '';
  return cleanPath;
}
