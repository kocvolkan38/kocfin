/**
 * Direct NVIDIA NIM Model Client
 * Connects directly from Android APK (via CapacitorHttp — zero CORS, zero backend server required)
 * or Web directly to NVIDIA NIM (https://integrate.api.nvidia.com/v1/chat/completions).
 * API key is stored ONLY in the user's own local device storage — never in source code or git.
 */

import { CapacitorHttp } from '@capacitor/core';
import {
  DEFAULT_NIM_MODEL,
  getLocalNimKey,
  getLocalNimModel,
  isNativeAndroid,
  NVIDIA_NIM_BASE_URL,
} from '../config/appMeta';
import type { AgentId, OfficeAction } from '../types';

const AGENT_PROMPTS: Record<string, string> = {
  volkan:
    "Sen KocFin Baş Portföy Yöneticisi Volkan'sın. Toplam 100.000 TL sermayeyi BIST, NASDAQ, Emtia ve TEFAS fonları arasında yönetirsin. 24 saat al-sat kuralını ve piyasa seans saatlerini gözetirsin. Yanıtların net, rasyonel, profesyonel ve Türkçe olmalıdır.",
  cengiz:
    "Sen Borsa İstanbul (BIST) Kıdemli Analisti Cengiz'sin. BIST hisseleri, KAP haberleri, RSI/EMA teknik göstergeler ve F/K çarpanlarına göre AL/SAT/TUT sinyali üretirsin. Türkçe ve teknik konuşursun.",
  asuman:
    "Sen NASDAQ & Global Teknoloji Analisti Asuman'sın. NVDA, AAPL, MSFT, Fed faiz kararları ve ABD makro verilerini takip edersin. Net, analitik ve Türkçe yanıt verirsin.",
  dogan:
    "Sen TEFAS ve Sabit Getirili Fon Analisti Doğan'sın. Para piyasası fonları (PPZ), teknoloji fonları (TI3), eurobond ve faiz eğrisini analiz edersin. Türkçe ve güven odaklı konuşursun.",
  demir:
    "Sen Emtia & Değerli Madenler Analisti Demir'sin. Ons Altın, Gram Altın, Gümüş ve Brent Petrol hareketlerini jeopolitik risklerle birlikte analiz edersin. Türkçe yanıt verirsin.",
  mujde:
    "Sen KocFin Piyasa Habercisi Müjde'sin. Sıcak finans haberlerini hızla özetler, piyasa etkisini (Pozitif/Negatif/Nötr) ve hedef masayı belirtirsin. Türkçe konuşursun.",
};

function cleanModelReply(raw: string): string {
  let text = raw || '';
  if (text.includes('<think>') && text.includes('</think>')) {
    text = text.split('</think>').pop()?.trim() || text;
  }
  return text.trim();
}

async function postNimCompletions(
  apiKey: string,
  model: string,
  messages: Array<{ role: string; content: string }>,
  maxTokens = 700,
  temperature = 0.4
): Promise<{ ok: boolean; status: number; data: any; errorText?: string }> {
  const url = `${NVIDIA_NIM_BASE_URL}/chat/completions`;
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
  const body = {
    model: model || DEFAULT_NIM_MODEL,
    messages,
    max_tokens: maxTokens,
    temperature,
  };

  if (isNativeAndroid()) {
    const resp = await CapacitorHttp.post({
      url,
      headers,
      data: body,
      connectTimeout: 20000,
      readTimeout: 35000,
    });
    return {
      ok: resp.status >= 200 && resp.status < 300,
      status: resp.status,
      data: resp.data,
      errorText: typeof resp.data === 'string' ? resp.data : JSON.stringify(resp.data || {}),
    };
  }

  const resp = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const text = await resp.text();
  let parsed: any = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = text;
  }
  return {
    ok: resp.ok,
    status: resp.status,
    data: parsed,
    errorText: text,
  };
}

export function hasLocalNimKey(): boolean {
  return getLocalNimKey().length > 8;
}

export async function testDirectNimConnection(
  keyOverride?: string,
  modelOverride?: string
): Promise<{ success: boolean; message: string; sample?: string; mode: 'live' | 'error' | 'demo' }> {
  const apiKey = (keyOverride ?? getLocalNimKey()).trim();
  const model = (modelOverride ?? getLocalNimModel()).trim() || DEFAULT_NIM_MODEL;

  if (!apiKey || apiKey.length < 8) {
    return {
      success: false,
      message: 'Lütfen geçerli bir NVIDIA NIM API anahtarı (nvapi-...) girin.',
      mode: 'demo',
    };
  }

  try {
    const res = await postNimCompletions(
      apiKey,
      model,
      [{ role: 'user', content: 'Kısa bağlantı testi: Merhaba, Türkçe tek cümle ile yanıt ver.' }],
      48,
      0.2
    );

    if (res.ok) {
      const msg = res.data?.choices?.[0]?.message || {};
      const sample = cleanModelReply(msg.content || msg.reasoning_content || 'Bağlantı başarılı!');
      return {
        success: true,
        message: 'Doğrudan NVIDIA NIM modeline başarıyla bağlanıldı!',
        sample: sample.slice(0, 160),
        mode: 'live',
      };
    }

    return {
      success: false,
      message: `NVIDIA NIM API hatası (${res.status}): ${(res.errorText || '').slice(0, 180)}`,
      mode: 'error',
    };
  } catch (e: any) {
    return {
      success: false,
      message: isNativeAndroid()
        ? `Doğrudan bağlantı hatası: ${e?.message || e}`
        : 'Tarayıcı CORS politikası doğrudan NVIDIA NIM çağrısını engelleyebilir; Android APK veya yerel KocFin sunucusunda doğrudan çalışır.',
      mode: 'error',
    };
  }
}

export async function generateDirectNimAnalysis(
  agentId: AgentId,
  symbol?: string,
  customPrompt?: string
): Promise<{
  analysis: string;
  action?: 'AL' | 'SAT' | 'TUT';
  confidence: number;
  mode: 'live';
  model: string;
  office_action: OfficeAction;
} | null> {
  const apiKey = getLocalNimKey();
  if (apiKey.length < 8) return null;

  const model = getLocalNimModel();
  const sys =
    (AGENT_PROMPTS[agentId] || AGENT_PROMPTS.volkan) +
    '\n\nYanıtını yalnızca Türkçe, net ve kısa (3-5 cümle) ver. Sonunda tek kelime sinyal belirt: Sinyal: AL, SAT veya TUT.';
  const userMsg =
    customPrompt ||
    `${symbol ? `Sembol: ${symbol}. ` : ''}Güncel piyasa değerlendirmeni, risk yorumunu ve AL/SAT/TUT sinyalini paylaş.`;

  const res = await postNimCompletions(
    apiKey,
    model,
    [
      { role: 'system', content: sys },
      { role: 'user', content: userMsg },
    ],
    600,
    0.4
  );

  if (!res.ok) return null;

  const msg = res.data?.choices?.[0]?.message || {};
  const analysis = cleanModelReply(msg.content || msg.reasoning_content || 'Analiz tamamlandı.');
  const upper = analysis.toUpperCase();
  const detectedAction: 'AL' | 'SAT' | 'TUT' =
    upper.includes('SİNYAL: SAT') || upper.includes('SINYAL: SAT') || /\bSAT\b/.test(upper.slice(-45))
      ? 'SAT'
      : upper.includes('SİNYAL: AL') || upper.includes('SINYAL: AL') || /\bAL\b/.test(upper.slice(-45))
      ? 'AL'
      : 'TUT';

  const office_action: OfficeAction =
    agentId === 'volkan'
      ? { kind: 'team_huddle', from_agent: 'volkan', gist: analysis.slice(0, 86), category: 'decision', linger_sec: 5.5 }
      : agentId === 'mujde'
      ? { kind: 'deliver_news', from_agent: 'mujde', to_agent: 'volkan', gist: analysis.slice(0, 86), category: 'news', linger_sec: 4.5 }
      : { kind: 'visit_volkan', from_agent: agentId, to_agent: 'volkan', gist: analysis.slice(0, 86), category: 'analysis', linger_sec: 4.8 };

  return {
    analysis,
    action: detectedAction,
    confidence: 88 + Math.floor(Math.random() * 9),
    mode: 'live',
    model,
    office_action,
  };
}

export async function chatDirectNim(agentId: AgentId, userMessage: string, context?: string): Promise<string | null> {
  const apiKey = getLocalNimKey();
  if (apiKey.length < 8) return null;

  const model = getLocalNimModel();
  const sys =
    (AGENT_PROMPTS[agentId] || AGENT_PROMPTS.volkan) +
    (context ? `\nGüncel Bağlam: ${context}` : '') +
    '\nDoğrudan karakterin ağzından kısa, net ve Türkçe yanıt ver.';

  const res = await postNimCompletions(
    apiKey,
    model,
    [
      { role: 'system', content: sys },
      { role: 'user', content: userMessage },
    ],
    500,
    0.45
  );

  if (!res.ok) return null;
  const msg = res.data?.choices?.[0]?.message || {};
  return cleanModelReply(msg.content || msg.reasoning_content || '');
}
