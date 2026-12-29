/**
 * Asset Loader & Pixel-Level LimeZu Palette Recolorer (Phase 3 Option A)
 * Uses import.meta.env.BASE_URL so assets resolve on both self-hosted (/) and GitHub Pages (/kocfin/).
 */

import type { CharacterAppearance, SpriteBase } from '../types';

export interface PalettePreset {
  id: string;
  label: string;
  hueShift: number;
  saturation: number;
  brightness: number;
  accentColor: string;
}

export const PALETTE_PRESETS: PalettePreset[] = [
  { id: 'classic_blue', label: 'Klasik Lacivert', hueShift: 0, saturation: 1.0, brightness: 1.0, accentColor: '#38bdf8' },
  { id: 'bist_crimson', label: 'BIST Kırmızısı', hueShift: -25, saturation: 1.25, brightness: 1.0, accentColor: '#ef4444' },
  { id: 'nasdaq_violet', label: 'NASDAQ Moru', hueShift: 45, saturation: 1.2, brightness: 1.05, accentColor: '#a855f7' },
  { id: 'tefas_emerald', label: 'TEFAS Zümrüt', hueShift: 115, saturation: 1.15, brightness: 1.0, accentColor: '#10b981' },
  { id: 'gold_amber', label: 'Altın Kehribar', hueShift: 28, saturation: 1.4, brightness: 1.05, accentColor: '#f59e0b' },
  { id: 'intel_cyan', label: 'İstihbarat Turkuaz', hueShift: 165, saturation: 1.25, brightness: 1.05, accentColor: '#06b6d4' },
  { id: 'midnight_gold', label: 'Yönetici Gece', hueShift: -15, saturation: 0.85, brightness: 0.92, accentColor: '#eab308' },
  { id: 'rose_neon', label: 'Neon Pembe', hueShift: -55, saturation: 1.35, brightness: 1.06, accentColor: '#ec4899' },
];

export const DEFAULT_APPEARANCES: Record<string, CharacterAppearance> = {
  volkan: { spriteBase: 'Adam', paletteId: 'classic_blue', hueShift: 0, saturation: 1.0, brightness: 1.0, accentColor: '#38bdf8', accessory: 'crown' },
  cengiz: { spriteBase: 'Bob', paletteId: 'bist_crimson', hueShift: -18, saturation: 1.15, brightness: 1.0, accentColor: '#ef4444', accessory: 'tie' },
  asuman: { spriteBase: 'Amelia', paletteId: 'nasdaq_violet', hueShift: 30, saturation: 1.15, brightness: 1.02, accentColor: '#a855f7', accessory: 'glasses' },
  dogan: { spriteBase: 'Alex', paletteId: 'tefas_emerald', hueShift: 95, saturation: 1.1, brightness: 1.0, accentColor: '#10b981', accessory: 'glasses' },
  demir: { spriteBase: 'Adam', paletteId: 'gold_amber', hueShift: 28, saturation: 1.38, brightness: 1.04, accentColor: '#f59e0b', accessory: 'star' },
  mujde: { spriteBase: 'Amelia', paletteId: 'intel_cyan', hueShift: 160, saturation: 1.25, brightness: 1.04, accentColor: '#06b6d4', accessory: 'headset' },
};

export function assetUrl(relPath: string): string {
  const base = (import.meta as any).env?.BASE_URL || './';
  const cleanRel = relPath.replace(/^\/+/, '');
  return `${base}${cleanRel}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [h * 360, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

/**
 * Pixel-level HSL recoloring that preserves natural skin tones while recoloring outfits & hair.
 */
function buildRecoloredCanvas(
  img: HTMLImageElement,
  hueShift: number,
  saturation: number,
  brightness: number
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.drawImage(img, 0, 0);

  if (Math.abs(hueShift) < 1 && Math.abs(saturation - 1) < 0.02 && Math.abs(brightness - 1) < 0.02) {
    return c;
  }

  const imageData = ctx.getImageData(0, 0, c.width, c.height);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 10) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const [h, s, l] = rgbToHsl(r, g, b);

    // Keep skin tones (warm peach hues 12°..42° with medium-high lightness) & dark outlines natural
    const isSkin = h >= 10 && h <= 42 && s >= 0.18 && s <= 0.72 && l >= 0.42 && l <= 0.88;
    const isOutline = l < 0.14;
    if (isSkin || isOutline) continue;

    const newH = h + hueShift;
    const newS = Math.min(1, Math.max(0, s * saturation));
    const newL = Math.min(0.95, Math.max(0.08, l * brightness));
    const [nr, ng, nb] = hslToRgb(newH, newS, newL);
    data[i] = nr;
    data[i + 1] = ng;
    data[i + 2] = nb;
  }

  ctx.putImageData(imageData, 0, 0);
  return c;
}

export class OfficeAssets {
  public characterSprites: Map<string, HTMLImageElement> = new Map();
  private recoloredCache: Map<string, HTMLCanvasElement> = new Map();
  public interiorsTileset: HTMLImageElement | null = null;
  public roomBuilderTileset: HTMLImageElement | null = null;

  constructor() {
    this.loadAll();
  }

  private loadImage(relPath: string): HTMLImageElement {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = assetUrl(relPath);
    return img;
  }

  private loadAll() {
    const charBases: SpriteBase[] = ['Adam', 'Amelia', 'Bob', 'Alex'];
    const types = ['idle_anim', 'run', 'sit', 'phone'];

    for (const base of charBases) {
      for (const type of types) {
        this.characterSprites.set(`${base}_${type}`, this.loadImage(`characters/${base}_${type}_16x16.png`));
      }
    }

    this.interiorsTileset = this.loadImage('tiles/Interiors_free_16x16.png');
    this.roomBuilderTileset = this.loadImage('tiles/Room_Builder_free_16x16.png');
  }

  public getRecoloredSprite(
    base: SpriteBase,
    action: 'idle_anim' | 'run' | 'sit' | 'phone',
    appearance?: CharacterAppearance
  ): HTMLImageElement | HTMLCanvasElement | null {
    const raw = this.characterSprites.get(`${base}_${action}`);
    if (!raw || !raw.complete || raw.naturalWidth === 0) return null;

    if (!appearance) return raw;
    const { hueShift, saturation, brightness } = appearance;
    if (Math.abs(hueShift) < 1 && Math.abs(saturation - 1) < 0.02 && Math.abs(brightness - 1) < 0.02) {
      return raw;
    }

    const cacheKey = `${base}_${action}_${Math.round(hueShift)}_${saturation.toFixed(2)}_${brightness.toFixed(2)}`;
    const cached = this.recoloredCache.get(cacheKey);
    if (cached) return cached;

    try {
      const recolored = buildRecoloredCanvas(raw, hueShift, saturation, brightness);
      this.recoloredCache.set(cacheKey, recolored);
      return recolored;
    } catch {
      return raw;
    }
  }

  public drawTile(
    ctx: CanvasRenderingContext2D,
    tilesetKey: 'interiors' | 'room',
    col: number,
    row: number,
    dx: number,
    dy: number,
    dw = 16,
    dh = 16,
    tw = 16,
    th = 16
  ): boolean {
    const img = tilesetKey === 'interiors' ? this.interiorsTileset : this.roomBuilderTileset;
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, col * 16, row * 16, tw, th, dx, dy, dw, dh);
      return true;
    }
    return false;
  }
}
