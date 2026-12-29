import React, { useState } from 'react';
import { Key, Cpu, CheckCircle2, AlertCircle, X, ShieldCheck, ExternalLink } from 'lucide-react';
import { DEFAULT_NIM_MODEL, getLocalNimKey, getLocalNimModel, setLocalNimKey, setLocalNimModel } from '../config/appMeta';
import { testDirectNimConnection } from '../services/directNimClient';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  isConfigured: boolean;
  isDemoMode?: boolean;
  currentModel: string;
  onSave: (apiKey: string, model: string) => Promise<boolean>;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({
  isOpen,
  onClose,
  isConfigured,
  isDemoMode = false,
  currentModel,
  onSave,
}) => {
  const [apiKey, setApiKey] = useState(() => getLocalNimKey());
  const [model, setModel] = useState(() => currentModel || getLocalNimModel() || DEFAULT_NIM_MODEL);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  if (!isOpen) return null;

  const handleTest = async () => {
    const keyToTest = apiKey.trim();
    if (!keyToTest) {
      setTestResult({
        success: false,
        message: 'Lütfen önce API anahtarınızı kutucuğa yazın veya yapıştırın.'
      });
      return;
    }

    setIsTesting(true);
    setTestResult(null);
    try {
      if (isDemoMode) {
        const direct = await testDirectNimConnection(keyToTest, model);
        setTestResult({
          success: direct.success,
          message: direct.sample ? `${direct.message} (${direct.sample})` : direct.message
        });
        if (direct.success) {
          setLocalNimKey(keyToTest);
          setLocalNimModel(model);
        }
        return;
      }

      const res = await fetch('/api/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: keyToTest, model }),
      });
      const data = await res.json();
      setTestResult({
        success: data.success,
        message: data.message || (data.success ? 'Bağlantı Başarılı!' : 'Bağlantı Başarısız.')
      });
      if (data.success) {
        setLocalNimKey(keyToTest);
        setLocalNimModel(model);
      }
    } catch {
      const direct = await testDirectNimConnection(keyToTest, model);
      setTestResult({ success: direct.success, message: direct.message });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const keyToSave = apiKey.trim();
    if (!keyToSave) {
      alert('Lütfen geçerli bir NVIDIA NIM API anahtarı girin.');
      return;
    }
    setLocalNimKey(keyToSave);
    setLocalNimModel(model);
    const success = await onSave(keyToSave, model);
    if (success) {
      handleTest();
    }
  };


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl p-6 shadow-2xl text-slate-100">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
            <Cpu size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              NVIDIA NIM Nemotron Bağlantısı
            </h2>
            <p className="text-xs text-slate-400">
              KocFin AI Ajanlarının Karar ve Analiz Motoru
            </p>
          </div>
        </div>

        <div className="mb-5 p-3.5 bg-slate-800/60 border border-slate-700/50 rounded-xl text-xs space-y-2">
          {isDemoMode && (
            <div className="p-2.5 bg-sky-950/50 border border-sky-500/30 rounded-lg text-sky-200 text-[11px] leading-relaxed">
              <strong>Doğrudan Bağlantı:</strong> API anahtarınız yalnızca cihazınızda saklanır (asla repoda yer almaz). Android APK üzerinde ek sunucu olmadan doğrudan NVIDIA NIM modeline bağlanır.
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Model URL (Gömülü):</span>
            <span className="font-mono text-emerald-400">https://integrate.api.nvidia.com/v1</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Durum:</span>
            {isConfigured ? (
              <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                <CheckCircle2 size={13} /> Canlı API Aktif
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                <AlertCircle size={13} /> Demo / Simülasyon Modu
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center justify-between">
              <span>NVIDIA NIM API Key</span>
              <a
                href="https://build.nvidia.com"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-sky-400 hover:underline inline-flex items-center gap-1"
              >
                Key Al <ExternalLink size={10} />
              </a>
            </label>
            <div className="relative">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="nvapi-..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
              />
              <Key size={16} className="absolute right-3.5 top-3 text-slate-500" />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Anahtar girilmezse ajanlar gerçek piyasa senaryoları simülasyonuyla çalışır.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Nemotron Modeli
            </label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 font-mono text-xs"
            >
              <option value="nvidia/nemotron-3.5-lightning-30b-a3b">nvidia/nemotron-3.5-lightning-30b-a3b (Önerilen & Canlı)</option>
              <option value="nvidia/nemotron-3-super-120b-a12b">nvidia/nemotron-3-super-120b-a12b (120B Süper Düşünce)</option>
              <option value="meta/llama-3.2-11b-vision-instruct">meta/llama-3.2-11b-vision-instruct (Yedek)</option>
            </select>
          </div>

          {testResult && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                testResult.success
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
              }`}
            >
              {testResult.success ? <CheckCircle2 size={16} className="shrink-0 mt-0.5" /> : <AlertCircle size={16} className="shrink-0 mt-0.5" />}
              <div className="space-y-1">
                <span>
                  {testResult.message.includes('404')
                    ? "Seçilen model bu hesaba yetkilendirilmemiş (404). Lütfen yukarıdaki 'nvidia/nemotron-3.5-lightning-30b-a3b' modelini seçip tekrar test ediniz."
                    : testResult.message}
                </span>
              </div>
            </div>
          )}


          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleTest}
              disabled={isTesting}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 disabled:opacity-50"
            >
              <ShieldCheck size={14} />
              {isTesting ? 'Test Ediliyor...' : 'Bağlantıyı Test Et'}
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
              >
                Kapat
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs transition shadow-lg shadow-emerald-900/30"
              >
                Kaydet & Bağlan
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
