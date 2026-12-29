import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  Key,
  Moon,
  Radio,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  APP_VERSION,
  DEFAULT_NIM_MODEL,
  getLocalNimKey,
  getLocalNimModel,
  GITHUB_REPO_URL,
  isNativeAndroid,
  setLocalNimKey,
  setLocalNimModel,
} from '../../config/appMeta';
import { assetUrl } from '../../game/assets';
import { testDirectNimConnection } from '../../services/directNimClient';
import {
  emitAppNotification,
  loadNotificationPrefs,
  requestNotificationPermission,
  saveNotificationPrefs,
  type NotificationCategory,
  type NotificationPreferences,
} from '../../services/notifications';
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
  onSaveApiKey: (apiKey: string, model: string) => Promise<boolean>;
  onClearApiKey: () => void;
  onResetPortfolio: (initialCapital?: number) => Promise<void>;
}

const NOTIF_ITEMS: Array<{ key: NotificationCategory; title: string; desc: string }> = [
  { key: 'breakingNews', title: '📰 Yeni Haberler (FinBERT)', desc: 'Müjde yeni sıcak finans haberi yakaladığında bildir' },
  { key: 'signalChanges', title: '🔄 Sinyal Değişimleri (AL ↔ SAT)', desc: 'Bir hissede/emtiada sinyal yön değiştirdiğinde (örn. AL → SAT) bildir' },
  { key: 'portfolioAdd', title: '💼 Portföye Yeni Eklenen Enstrüman', desc: 'Portföye yeni hisse, fon veya emtia eklendiğinde bildir' },
  { key: 'portfolioRemove', title: '📤 Portföyden Çıkarılan Enstrüman', desc: 'Bir varlık satıldığında veya portföyden çıkarıldığında bildir' },
  { key: 'volkanDecisions', title: '✅ Volkan Onay Kararları', desc: 'Volkan bir portföy işlemini onayladığında bildir (reddedilen kararlar için bildirim gelmez)' },
  { key: 'priceAlerts', title: '📈 Sert Fiyat Hareketleri (±%2+)', desc: 'Takip edilen enstrümanlarda ani yükseliş/düşüş olduğunda bildir' },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  isDarkTheme,
  isConfigured,
  isDemoMode,
  sfxEnabled,
  radioEnabled,
  onToggleTheme,
  onToggleSfx,
  onToggleRadio,
  onSaveApiKey,
  onClearApiKey,
  onResetPortfolio,
}) => {
  // Direct NVIDIA NIM API state (NO server URL needed!)
  const [apiKey, setApiKey] = useState(() => getLocalNimKey());
  const [model, setModel] = useState(() => getLocalNimModel());
  const [nimTesting, setNimTesting] = useState(false);
  const [nimStatus, setNimStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  // Notification preferences state
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() => loadNotificationPrefs());
  const [notifHint, setNotifHint] = useState<string | null>(null);

  // GitHub Auto-Updater state
  const [checking, setChecking] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<ReleaseUpdateInfo | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<DownloadProgressEvent | null>(null);
  const [installNotice, setInstallNotice] = useState<string | null>(null);

  // Portfolio reset state
  const [confirmPortfolioReset, setConfirmPortfolioReset] = useState(false);
  const [resetCapital, setResetCapital] = useState('100000');
  const [resettingPortfolio, setResettingPortfolio] = useState(false);

  const handleConnectNim = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = apiKey.trim();
    if (cleanKey.length < 8) {
      setNimStatus({ ok: false, msg: 'Lütfen geçerli bir NVIDIA NIM API anahtarı (nvapi-...) girin.' });
      return;
    }

    setNimTesting(true);
    setNimStatus(null);
    setLocalNimKey(cleanKey);
    setLocalNimModel(model);

    try {
      const okBackend = await onSaveApiKey(cleanKey, model);
      if (okBackend && !isDemoMode) {
        setNimStatus({ ok: true, msg: 'API anahtarı kaydedildi ve NVIDIA NIM modeline bağlanıldı!' });
        return;
      }
      const res = await testDirectNimConnection(cleanKey, model);
      setNimStatus({ ok: res.success, msg: res.sample ? `${res.message} (${res.sample})` : res.message });
    } catch (err: any) {
      setNimStatus({ ok: false, msg: err?.message || 'Bağlantı testi başarısız.' });
    } finally {
      setNimTesting(false);
    }
  };

  const handleClearKey = () => {
    setApiKey('');
    setLocalNimKey('');
    setNimStatus({ ok: true, msg: 'API anahtarı cihazdan temizlendi. Simülasyon moduna geçildi.' });
    onClearApiKey();
  };

  const handleToggleMasterNotif = async () => {
    const nextEnabled = !notifPrefs.enabled;
    if (nextEnabled) {
      const granted = await requestNotificationPermission();
      if (!granted && isNativeAndroid()) {
        setNotifHint('Android bildirim izni reddedildiyse cihaz ayarlarından KocFin bildirimlerine izin verebilirsiniz.');
      } else {
        setNotifHint(null);
      }
    }
    const next = { ...notifPrefs, enabled: nextEnabled };
    setNotifPrefs(next);
    saveNotificationPrefs(next);
  };

  const handleToggleCategory = (key: NotificationCategory) => {
    const next = { ...notifPrefs, [key]: !notifPrefs[key] };
    setNotifPrefs(next);
    saveNotificationPrefs(next);
  };

  const handleSendTestNotif = async () => {
    await requestNotificationPermission();
    await emitAppNotification(
      'signalChanges',
      'KocFin Test Bildirimi • THYAO',
      'THYAO sinyali TUT → AL yönüne döndü! Detay sayfasını açmak için dokunun.',
      true,
      { tab: 'stock', symbol: 'THYAO' }
    );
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
        setInstallNotice('Açılan Android ayarından "Bilinmeyen kaynaklardan kurulum" iznini verip tekrar Güncelle butonuna dokunun.');
      } else if (res.status === 'browser_download') {
        setInstallNotice('APK dosyası tarayıcınızdan indiriliyor. İndirme bitince dosyayı açıp kurabilirsiniz.');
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
      <div className="flex items-center gap-3.5">
        <div className="p-2 rounded-2xl bg-[#091326] border border-amber-300/25 shadow-md shrink-0">
          <img
            src={assetUrl('logo-dark.png')}
            alt="KOÇFİN"
            className="h-11 w-auto object-contain"
          />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Ayarlar, Bildirimler & Güncellemeler</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            KOÇFİN v{APP_VERSION} • {isNativeAndroid() ? 'Android APK (Doğrudan Model Bağlantısı)' : 'Web Platformu'}
          </p>
        </div>
      </div>

      {/* 1. Direct NVIDIA NIM AI Connection (NO server URL required!) */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500">
              <Cpu size={20} />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Doğrudan NVIDIA NIM Model Bağlantısı</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Ekstra sunucu kurulumu gerekmez — API anahtarınızı yazdığınızda uygulama doğrudan NVIDIA NIM modeline bağlanır.
              </p>
            </div>
          </div>
          <span className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-full border ${
            isConfigured
              ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
              : 'bg-amber-500/15 text-amber-500 border-amber-500/30'
          }`}>
            {isConfigured ? '● Canlı Model Aktif' : '○ Yerleşik Simülasyon'}
          </span>
        </div>

        <form onSubmit={handleConnectNim} className="space-y-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <label className="font-semibold text-slate-600 dark:text-slate-300">NVIDIA NIM API Anahtarı (Yalnızca Cihazınızda Saklanır)</label>
              <a
                href="https://build.nvidia.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-500 hover:underline inline-flex items-center gap-1"
              >
                Anahtar Al <ExternalLink size={11} />
              </a>
            </div>
            <div className="relative">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="nvapi-..."
                className="w-full bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-3.5 pr-9 py-2.5 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
              <Key size={14} className="absolute right-3 top-3 text-slate-400" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">AI Modeli</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            >
              <option value={DEFAULT_NIM_MODEL}>{DEFAULT_NIM_MODEL} (Hızlı & Önerilen)</option>
              <option value="nvidia/nemotron-3-super-120b-a12b">nvidia/nemotron-3-super-120b-a12b (120B)</option>
              <option value="meta/llama-3.2-11b-vision-instruct">meta/llama-3.2-11b-vision-instruct (Alternatif)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={nimTesting}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 transition"
            >
              <ShieldCheck size={14} />
              {nimTesting ? 'Bağlanıyor...' : 'Kaydet & Modele Bağlan'}
            </button>
            {apiKey && (
              <button
                type="button"
                onClick={handleClearKey}
                className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-rose-500/20 text-slate-600 dark:text-slate-300 hover:text-rose-400 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Trash2 size={13} /> Anahtarı Sil
              </button>
            )}
          </div>
        </form>

        {nimStatus && (
          <div className={`p-3 rounded-xl text-xs border ${
            nimStatus.ok
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-300'
          }`}>
            {nimStatus.msg}
          </div>
        )}
      </div>

      {/* 2. Configurable Notification Settings */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${
              notifPrefs.enabled
                ? 'bg-amber-500/15 border-amber-500/30 text-amber-500'
                : 'bg-slate-500/10 border-slate-500/20 text-slate-400'
            }`}>
              {notifPrefs.enabled ? <Bell size={20} /> : <BellOff size={20} />}
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Bildirim Ayarları</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Uygulama açıkken yalnızca uygulama içi toast gösterilir; Android/sistem push bildirimi sadece uygulama arka plandayken gelir.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSendTestNotif}
              className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Send size={12} /> Test Et
            </button>
            <button
              onClick={handleToggleMasterNotif}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                notifPrefs.enabled
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {notifPrefs.enabled ? 'Açık' : 'Kapalı'}
            </button>
          </div>
        </div>

        {notifHint && (
          <p className="text-[11px] text-amber-500 bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5">
            {notifHint}
          </p>
        )}

        <div className={`space-y-2 transition-opacity ${notifPrefs.enabled ? 'opacity-100' : 'opacity-45 pointer-events-none'}`}>
          {NOTIF_ITEMS.map(item => {
            const active = notifPrefs[item.key];
            return (
              <div
                key={item.key}
                onClick={() => handleToggleCategory(item.key)}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 hover:border-sky-500/40 cursor-pointer flex items-center justify-between gap-3 transition"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</div>
                </div>
                <div
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                    active ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      active ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. GitHub Auto-Updater Card */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-500">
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

      {/* 4. Portfolio Reset Management */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500">
              <RotateCcw size={20} />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Portföy Sıfırlama</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tüm aktif pozisyonları kapatıp portföyü sıfırdan (₺100.000 veya istediğiniz sermayeyle %100 GTL) başlatın.
              </p>
            </div>
          </div>
          {!confirmPortfolioReset && (
            <button
              onClick={() => setConfirmPortfolioReset(true)}
              className="px-4 py-2 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <RotateCcw size={14} /> Portföyü Sıfırla
            </button>
          )}
        </div>

        {confirmPortfolioReset && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">Başlangıç Sermayesi (₺):</span>
              <input
                type="number"
                min={1000}
                step={10000}
                value={resetCapital}
                onChange={(e) => setResetCapital(e.target.value)}
                className="w-28 bg-white dark:bg-slate-950 border border-rose-500/40 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={async () => {
                  const num = Number(resetCapital.replace(/[^0-9]/g, '')) || 100000;
                  setResettingPortfolio(true);
                  try {
                    await onResetPortfolio(Math.max(1000, num));
                    setConfirmPortfolioReset(false);
                  } finally {
                    setResettingPortfolio(false);
                  }
                }}
                disabled={resettingPortfolio}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition disabled:opacity-60"
              >
                {resettingPortfolio ? 'Sıfırlanıyor...' : 'Onayla ve Sıfırla'}
              </button>
              <button
                onClick={() => setConfirmPortfolioReset(false)}
                className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold transition"
              >
                Vazgeç
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. Appearance & Audio */}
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
    </div>
  );
};
