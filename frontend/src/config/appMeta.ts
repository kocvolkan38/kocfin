export const APP_VERSION = '3.4.0';
export const GITHUB_OWNER = 'kocvolkan38';
export const GITHUB_REPO = 'kocfin';
export const GITHUB_RELEASES_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`;

export const DEFAULT_NIM_MODEL = 'nvidia/nemotron-3.5-lightning-30b-a3b';
export const NVIDIA_NIM_BASE_URL = 'https://integrate.api.nvidia.com/v1';

const NIM_KEY_STORAGE = 'kocfin_nim_key';
const NIM_MODEL_STORAGE = 'kocfin_nim_model';

export function getLocalNimKey(): string {
  try {
    return (localStorage.getItem(NIM_KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function setLocalNimKey(key: string) {
  try {
    const clean = key.trim();
    if (clean) localStorage.setItem(NIM_KEY_STORAGE, clean);
    else localStorage.removeItem(NIM_KEY_STORAGE);
  } catch {
    // ignore storage errors
  }
}

export function getLocalNimModel(): string {
  try {
    return (localStorage.getItem(NIM_MODEL_STORAGE) || DEFAULT_NIM_MODEL).trim() || DEFAULT_NIM_MODEL;
  } catch {
    return DEFAULT_NIM_MODEL;
  }
}

export function setLocalNimModel(model: string) {
  try {
    const clean = model.trim();
    if (clean) localStorage.setItem(NIM_MODEL_STORAGE, clean);
  } catch {
    // ignore storage errors
  }
}

export function isNativeAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as any).Capacitor;
  return Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
}
