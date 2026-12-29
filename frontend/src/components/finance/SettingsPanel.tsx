import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Key,
  Moon,
  Radio,
  RefreshCw,
  Server,
  ShieldCheck,
  Smartphone,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  APP_VERSION,
  getSavedServerUrl,
  GITHUB_REPO_URL,
  isNativeAndroid,
  setSavedServerUrl,
} from '../../config/appMeta';
import {
  checkGithubUpdate,
  downloadAndInstallApk,
  type DownloadProgressEvent,
  type ReleaseUpdateInfo,
} from '../../services/updater';

interface SettingsPanelProps {
  isDarkTheme: boolean;
  isConfigured: boolean;
  isDemoMode: boolean;
  sfxEnabled: boolean;
  radioEnabled: boolean;
  onToggleTheme: () => void;
  onToggleSfx: () => void;
  onToggleRadio: () => void;
  onOpenApiKeyModal: () => void;
  onServerUrlSaved: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  isDarkTheme,
  isConfigured,
  isDemoMode,
  sfxEnabled,
  radioEnabled,
  onToggleTheme,
  onToggleSfx,
  onToggleRadio,
  onOpenApiKeyModal,
  onServerUrlSaved,
}) => {
  const [serverUrl, setServerUrl] = useState(() => getSavedServerUrl());
  const [serverSavedMsg, setServerSavedMsg] = useState<string | null>(null);

  // GitHub Auto-Updater state
  const [checking, setChecking] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<ReleaseUpdateInfo | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<DownloadProgressEvent | null>(null);
  const [installNotice, setInstallNotice] = useState<string | null>(null);

  const handleSaveServerUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedServerUrl(serverUrl);
    setServerSavedMsg(
      serverUrl.trim()
        ? 'Sunucu adresi kaydedildi. Yeniden bağlanılıyor...'
        : 'Sunucu adresi temizlendi. Yerleşik demo/canlı simülasyon aktif.'
    );
    onServerUrlSaved();
  };

  const handleCheckUpdates = async () => {
    setChecking(true);
    setUpdateError(null);
    setInstallNotice(null);
    try {
      const info = await checkGithubUpdate();
      setUpdateInfo(info);
    } catch (e: any) {
      setUpdateError(e?.message || 'GitHub güncellemeleri kontrol edilemedi.');
    } finally {
      setChecking(false);
    }
  };

  const handleInstallUpdate = async () => {
    if (!updateInfo?.apkUrl) {
      window.open(updateInfo?.htmlUrl || `${GITHUB_REPO_URL}/releases`, '_blank', 'noopener,noreferrer');
      return;
    }

    setDownloading(true);
    setUpdateError(null);
    setInstallNotice(null);
    setProgress({ percent: 0, downloadedBytes: 0, totalBytes: updateInfo.apkSize, status: 'downloading' });

    try {
      const res = await downloadAndInstallApk(
        updateInfo.apkUrl,
        updateInfo.apkName || `KocFin-v${updateInfo.latestVersion}.apk`,
        (ev) => setProgress(ev)
      );

      if (res.status === 'permission_required') {
        setInstallNotice('Lütfen açılan Android ayarından "Bilinmeyen kaynaklardan kurulum" iznini verip tekrar Güncelle butonuna dokunun.');
      } else if (res.status === 'browser_download') {
        setInstallNotice('APK dosyası tarayıcınızdan indiriliyor. İndirme tamamlanınca dosyayı açarak kurabilirsiniz.');
      } else {
        setInstallNotice('İndirme tamamlandı! Android kurulum ekranı açıldı.');
      }
    } catch (e: any) {
      setUpdateError(e?.message || 'APK indirilirken hata oluştu.');
    } finally {
      setDownloading(false);
    }
  };

  const formatMb = (bytes: number) => (bytes > 0 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : '');

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Ayarlar & Uygulama Güncellemeleri</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          KocFin v{APP_VERSION} • {isNativeAndroid() ? 'Android APK' : 'Web Platformu'} • {isDemoMode ? 'Yerleşik Simülasyon' : 'Canlı Sunucu Bağlı'}
        </p>
      </div>

      {/* 1. GitHub Auto-Updater Card */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500">
              <Smartphone size={20} />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Uygulama Güncellemeleri (GitHub)</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mevcut Sürüm: <span className="font-mono font-bold text-emerald-500">v{APP_VERSION}</span>
                {updateInfo && (
                  <>
                    {' '}• GitHub En Güncel:{' '}
                    <span className="font-mono font-bold text-sky-400">v{updateInfo.latestVersion}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <a
            href={`${GITHUB_REPO_URL}/releases`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-sky-500 hover:underline inline-flex items-center gap-1 font-mono"
          >
            GitHub Releases <ExternalLink size={12} />
          </a>
        </div>

        {/* Main Updater Action Button */}
        <div className="flex flex-wrap items-center gap-3">
          {updateInfo?.hasUpdate ? (
            <button
              onClick={handleInstallUpdate}
              disabled={downloading}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-emerald-900/30 transition"
            >
              <Download size={16} className={downloading ? 'animate-bounce' : ''} />
              {downloading
                ? `İndiriliyor... %${progress?.percent ?? 0}`
                : `Güncelle (v${updateInfo.latestVersion})`}
            </button>
          ) : (
            <button
              onClick={handleCheckUpdates}
              disabled={checking}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-sky-900/30 transition"
            >
              <RefreshCw size={15} className={checking ? 'animate-spin' : ''} />
              {checking ? 'GitHub Kontrol Ediliyor...' : 'Güncellemeleri Denetle'}
            </button>
          )}

          {updateInfo?.hasUpdate && !downloading && (
            <button
              onClick={handleCheckUpdates}
              disabled={checking}
              className="px-3.5 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition"
            >
              Tekrar Kontrol Et
            </button>
          )}
        </div>

        {/* Download Progress Bar (0% -> 100%) */}
        {(downloading || (progress && progress.percent > 0)) && (
          <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-700 dark:text-slate-300 font-semibold">
                {progress?.status === 'installing'
                  ? 'Android Kurulum Ekranı Açılıyor...'
                  : progress?.percent === 100
                  ? 'İndirme Tamamlandı'
                  : 'APK İndiriliyor...'}
              </span>
              <span className="text-emerald-500 font-bold text-sm">%{progress?.percent ?? 0}</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-300 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 via-sky-500 to-emerald-400 transition-all duration-200"
                style={{ width: `${Math.min(100, Math.max(0, progress?.percent ?? 0))}%` }}
              />
            </div>
            {progress && progress.totalBytes > 0 && (
              <div className="text-[11px] font-mono text-slate-500 text-right">
                {formatMb(progress.downloadedBytes)} / {formatMb(progress.totalBytes)}
              </div>
            )}
          </div>
        )}

        {/* Status Messages */}
        {updateInfo && !updateInfo.hasUpdate && !updateError && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>Uygulamanız en güncel sürümde (v{APP_VERSION}).</span>
          </div>
        )}

        {updateInfo?.hasUpdate && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs space-y-1.5">
            <div className="font-bold flex items-center justify-between">
              <span>Yeni Sürüm Hazır: {updateInfo.releaseName}</span>
              {updateInfo.apkSize > 0 && <span className="font-mono">{formatMb(updateInfo.apkSize)}</span>}
            </div>
            <p className="opacity-90 whitespace-pre-line text-[11px] leading-relaxed">
              {updateInfo.releaseNotes.slice(0, 320)}
            </p>
          </div>
        )}

        {installNotice && (
          <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-700 dark:text-sky-300 text-xs">
            {installNotice}
          </div>
        )}

        {updateError && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs">
            {updateError}
          </div>
        )}
      </div>

      {/* 2. Appearance & Audio */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white">Görünüm & Ses</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            onClick={onToggleTheme}
            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-xs font-semibold hover:border-sky-500 transition"
          >
            <span className="flex items-center gap-2">
              {isDarkTheme ? <Moon size={15} className="text-indigo-400" /> : <Sun size={15} className="text-amber-500" />}
              Tema
            </span>
            <span className="font-mono text-sky-500">{isDarkTheme ? 'Koyu' : 'Açık'}</span>
          </button>

          <button
            onClick={onToggleSfx}
            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-xs font-semibold hover:border-cyan-500 transition"
          >
            <span className="flex items-center gap-2">
              {sfxEnabled ? <Volume2 size={15} className="text-cyan-400" /> : <VolumeX size={15} className="text-slate-400" />}
              Bildirim Sesi
            </span>
            <span className="font-mono text-cyan-500">{sfxEnabled ? 'Açık' : 'Kapalı'}</span>
          </button>

          <button
            onClick={onToggleRadio}
            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-xs font-semibold hover:border-fuchsia-500 transition"
          >
            <span className="flex items-center gap-2">
              <Radio size={15} className={radioEnabled ? 'text-fuchsia-400' : 'text-slate-400'} />
              8-Bit Radyo
            </span>
            <span className="font-mono text-fuchsia-500">{radioEnabled ? 'Çalıyor' : 'Kapalı'}</span>
          </button>
        </div>
      </div>

      {/* 3. Server & NVIDIA NIM Connection */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Server size={18} className="text-sky-500" />
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">KocFin Sunucu & AI Bağlantısı</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                APK veya mobil tarayıcıdan kendi ev sunucunuza (ör. port 8001) bağlanabilirsiniz. Boş bırakılırsa yerleşik simülasyon çalışır.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveServerUrl} className="flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            value={serverUrl}
            onChange={(e) => setServerUrl(e.target.value)}
            placeholder="http://192.168.18.158:8001 (Opsiyonel)"
            className="flex-1 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition"
          >
            Kaydet
          </button>
        </form>
        {serverSavedMsg && <p className="text-xs text-emerald-500">{serverSavedMsg}</p>}

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <ShieldCheck size={16} className="text-emerald-500" />
            <span>
              NVIDIA NIM Nemotron:{' '}
              <strong className={isConfigured ? 'text-emerald-500' : 'text-amber-500'}>
                {isConfigured ? 'Canlı Bağlı' : 'Simülasyon Modu (API Key Gizli)'}
              </strong>
            </span>
          </div>
          <button
            onClick={onOpenApiKeyModal}
            className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Key size={13} /> NIM API Ayarları
          </button>
        </div>
      </div>
    </div>
  );
};
