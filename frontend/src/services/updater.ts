/**
 * GitHub Releases Update Checker & Native Android APK Downloader/Installer Bridge
 * Queries https://api.github.com/repos/kocvolkan38/kocfin/releases/latest (public, no API key needed).
 */

import { registerPlugin } from '@capacitor/core';
import { APP_VERSION, GITHUB_RELEASES_API, isNativeAndroid } from '../config/appMeta';

export interface ReleaseUpdateInfo {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  releaseName: string;
  releaseNotes: string;
  publishedAt: string;
  apkUrl: string | null;
  apkName: string | null;
  apkSize: number;
  htmlUrl: string;
}

export interface DownloadProgressEvent {
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  status?: 'downloading' | 'installing' | 'permission_required' | 'completed';
}

interface AppUpdaterPlugin {
  openExternalUrl(options: { url: string }): Promise<{ opened?: boolean }>;
  downloadAndInstall(options: { url: string; fileName?: string }): Promise<{ installed?: boolean; status?: string }>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (event: DownloadProgressEvent) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const AppUpdater = registerPlugin<AppUpdaterPlugin>('AppUpdater');

/**
 * Opens an external URL cleanly on both Android APK (native ACTION_VIEW Intent -> Chrome/default browser)
 * and Web browsers (window.open).
 */
export async function openExternalUrl(rawUrl?: string | null): Promise<void> {
  const url = (rawUrl || '').trim();
  if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) return;

  if (isNativeAndroid()) {
    try {
      await AppUpdater.openExternalUrl({ url });
      return;
    } catch {
      // fall back to window.open
    }
  }
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (!win) {
    window.location.href = url;
  }
}

export function compareSemver(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map(n => parseInt(n, 10) || 0);
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export async function checkGithubUpdate(): Promise<ReleaseUpdateInfo> {
  const res = await fetch(GITHUB_RELEASES_API, {
    headers: { Accept: 'application/vnd.github+json' },
  });

  if (res.status === 404) {
    return {
      currentVersion: APP_VERSION,
      latestVersion: APP_VERSION,
      hasUpdate: false,
      releaseName: `KocFin v${APP_VERSION}`,
      releaseNotes: 'Henüz yayınlanmış yeni bir sürüm bulunamadı.',
      publishedAt: '',
      apkUrl: null,
      apkName: null,
      apkSize: 0,
      htmlUrl: 'https://github.com/kocvolkan38/kocfin/releases',
    };
  }

  if (!res.ok) {
    throw new Error(`GitHub API hatası (HTTP ${res.status})`);
  }

  const data = await res.json();
  const tagName = String(data.tag_name || APP_VERSION).replace(/^v/i, '');
  const assets: Array<{ name: string; browser_download_url: string; size: number }> = Array.isArray(data.assets)
    ? data.assets
    : [];
  const apkAsset = assets.find(a => a.name.toLowerCase().endsWith('.apk')) || null;

  return {
    currentVersion: APP_VERSION,
    latestVersion: tagName,
    hasUpdate: compareSemver(tagName, APP_VERSION) > 0,
    releaseName: data.name || `KocFin v${tagName}`,
    releaseNotes: data.body || 'Yeni sürüm geliştirmeleri ve hata düzeltmeleri.',
    publishedAt: data.published_at || '',
    apkUrl: apkAsset?.browser_download_url || null,
    apkName: apkAsset?.name || `KocFin-v${tagName}.apk`,
    apkSize: apkAsset?.size || 0,
    htmlUrl: data.html_url || 'https://github.com/kocvolkan38/kocfin/releases',
  };
}

export async function downloadAndInstallApk(
  apkUrl: string,
  fileName: string,
  onProgress: (ev: DownloadProgressEvent) => void
): Promise<{ status: string }> {
  if (isNativeAndroid()) {
    const handle = await AppUpdater.addListener('downloadProgress', (ev) => {
      onProgress(ev);
    });
    try {
      const result = await AppUpdater.downloadAndInstall({ url: apkUrl, fileName });
      return { status: result.status || 'installing' };
    } finally {
      await handle.remove();
    }
  }

  // Web browser fallback: stream download with progress bar if CORS permits, otherwise open direct download link
  try {
    onProgress({ percent: 15, downloadedBytes: 0, totalBytes: 0, status: 'downloading' });
    const a = document.createElement('a');
    a.href = apkUrl;
    a.download = fileName;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onProgress({ percent: 100, downloadedBytes: 1, totalBytes: 1, status: 'completed' });
    return { status: 'browser_download' };
  } catch {
    window.open(apkUrl, '_blank', 'noopener,noreferrer');
    onProgress({ percent: 100, downloadedBytes: 1, totalBytes: 1, status: 'completed' });
    return { status: 'browser_download' };
  }
}
