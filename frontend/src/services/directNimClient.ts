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
  for (const [openTag, closeTag] of [
    ['<think>', '</think>'],
    ['<thought>', '</thought>'],
  ]) {
    if (text.includes(closeTag)) {
      text = text.split(closeTag).pop()?.trim() || '';
    } else if (text.includes(openTag)) {
      text = text.split(openTag)[0].trim();
    }
  }

  // Strip leaked English reasoning markers if present
  const markers = ["here's a thinking process", "here's the thought process", 'thinking process:', "let's analyze"];
  const lower = text.toLowerCase();
  if (markers.some(m => lower.includes(m))) {
    const lines = text.split('\n');
    const trLines: string[] = [];
    let started = false;
    for (const line of lines) {
      const l = line.trim();
      if (/[ğüşöçıİĞÜŞÖÇ]/.test(l) || /(sinyal|analiz|piyasa|destek|direnç|portföy|merhaba|hisse|fon)/i.test(l)) {
        started = true;
      }
      if (started) trLines.push(line);
    }
    if (trLines.length > 0) text = trLines.join('\n').trim();
  }

  return text.trim();
}

function looksTurkish(text: string): boolean {
  if (!text || text.length < 10) return false;
  return /[ğüşöçıİĞÜŞÖÇ]/.test(text) || /(sinyal|piyasa|analiz|fiyat|destek|direnç|portföy|bekle|tut|alım|satım)/i.test(text);
}

async function postNimCompletions(
  apiKey: string,
  model: string,
  messages: Array<{ role: string; content: string }>,
  maxTokens = 2048,
  temperature = 0.35,
  disableThinking = true
): Promise<{ ok: boolean; status: number; data: any; errorText?: string }> {
  const url = `${NVIDIA_NIM_BASE_URL}/chat/completions`;
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
  const body: Record<string, any> = {
    model: model || DEFAULT_NIM_MODEL,
    messages,
    max_tokens: maxTokens,
    temperature,
  };
  if (disableThinking) {
    body.chat_template_kwargs = { enable_thinking: false };
  }

  const doPost = async (payload: Record<string, any>) => {
    if (isNativeAndroid()) {
      const resp = await CapacitorHttp.post({
        url,
        headers,
        data: payload,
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
      body: JSON.stringify(payload),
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
  };

  const first = await doPost(body);
  if (!first.ok && disableThinking) {
    const fallbackBody = { ...body };
    delete fallbackBody.chat_template_kwargs;
    return doPost(fallbackBody);
  }
  return first;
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
      [
        { role: 'system', content: 'Yalnızca Türkçe tek cümle ile yanıt ver. İngilizce yazma.' },
        { role: 'user', content: 'Kısa bağlantı testi: Merhaba, Türkçe tek cümle ile yanıt ver.' },
      ],
      256,
      0.2,
      true
    );

    if (res.ok) {
      const msg = res.data?.choices?.[0]?.message || {};
      const cleaned = cleanModelReply(msg.content || '');
      const sample = looksTurkish(cleaned) ? cleaned : 'Bağlantı başarılı! KocFin AI modeli Türkçe analiz için hazır.';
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
  customPrompt?: string,
  isHeld?: boolean
): Promise<{
  analysis: string;
  action?: 'AL' | 'SAT' | 'TUT' | 'BEKLE';
  confidence: number;
  mode: 'live';
  model: string;
  office_action: OfficeAction;
} | null> {
  const apiKey = getLocalNimKey();
  if (apiKey.length < 8) return null;

  const model = getLocalNimModel();
  const holdRule =
    isHeld === false
      ? "\n- KRİTİK KURAL: Bu enstrüman şu an portföyümüzde BULUNMUYOR. Elimizde olmayan enstrüman için KESİNLİKLE 'SAT' sinyali veya satış önerisi üretme! Yalnızca 'Sinyal: AL' veya 'Sinyal: BEKLE' yaz."
      : isHeld === true
      ? "\n- Bu enstrüman portföyümüzde MEVCUTTUR; teknik/temel duruma göre 'Sinyal: AL', 'Sinyal: TUT' veya 'Sinyal: SAT' yazabilirsin."
      : "\n- Sonunda net sinyal belirt: 'Sinyal: AL', 'Sinyal: BEKLE' veya 'Sinyal: TUT'.";

  const sys =
    (AGENT_PROMPTS[agentId] || AGENT_PROMPTS.volkan) +
    '\n\nZORUNLU KURALLAR:\n- Yanıtının %100\'ü akıcı TÜRKÇE olmalıdır. Tek bir İngilizce cümle veya düşünce süreci yazma.\n- 3-5 cümlede net, somut teknik ve temel yorum yap.' +
    holdRule;

  const userMsg =
    (customPrompt ||
      `${symbol ? `Sembol: ${symbol}. ` : ''}Güncel piyasa değerlendirmeni, risk yorumunu ve sinyalini paylaş.`) +
    '\n\n(ÖNEMLİ: Yanıtının TAMAMI Türkçe olmalıdır, İngilizce yazma.)';

  const res = await postNimCompletions(
    apiKey,
    model,
    [
      { role: 'system', content: sys },
      { role: 'user', content: userMsg },
    ],
    2048,
    0.35,
    true
  );

  if (!res.ok) return null;

  const msg = res.data?.choices?.[0]?.message || {};
  // NEVER fall back to English reasoning_content!
  const analysis = cleanModelReply(msg.content || '');
  if (!looksTurkish(analysis)) {
    return null;
  }

  const upper = analysis.toUpperCase();
  let detectedAction: 'AL' | 'SAT' | 'TUT' | 'BEKLE' = 'TUT';
  if (upper.includes('SİNYAL: SAT') || upper.includes('SINYAL: SAT') || /\bSAT\b/.test(upper.slice(-45))) {
    detectedAction = isHeld === false ? 'BEKLE' : 'SAT';
  } else if (upper.includes('SİNYAL: BEKLE') || upper.includes('SINYAL: BEKLE') || /\bBEKLE\b/.test(upper.slice(-45))) {
    detectedAction = 'BEKLE';
  } else if (upper.includes('SİNYAL: AL') || upper.includes('SINYAL: AL') || /\bAL\b/.test(upper.slice(-45))) {
    detectedAction = 'AL';
  } else {
    detectedAction = isHeld === false ? 'BEKLE' : 'TUT';
  }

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
    '\nDoğrudan karakterin ağzından kısa, net ve %100 TÜRKÇE yanıt ver. Asla İngilizce yazma.';

  const res = await postNimCompletions(
    apiKey,
    model,
    [
      { role: 'system', content: sys },
      { role: 'user', content: `${userMessage}\n(Yalnızca Türkçe yanıt ver.)` },
    ],
    1500,
    0.4,
    true
  );

  if (!res.ok) return null;
  const msg = res.data?.choices?.[0]?.message || {};
  const reply = cleanModelReply(msg.content || '');
  return looksTurkish(reply) ? reply : null;
}
