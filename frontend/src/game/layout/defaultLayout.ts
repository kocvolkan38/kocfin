/**
 * Default JSON Office Layout & Furniture Catalog (Phase 4 — inspired by pixel-agents office/layout/)
 */

import type { FloorStyle, FurnitureKind, OfficeLayout } from '../../types';

export interface FurnitureCatalogItem {
  kind: FurnitureKind;
  name: string;
  category: 'interactive' | 'decor' | 'office';
  icon: string;
  defaultLabel?: string;
  defaultColor?: string;
  widthTiles: number;
  heightTiles: number;
  blocksMovement: boolean;
}

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  { kind: 'potted_plant', name: 'Ofis Bitkisi', category: 'decor', icon: '🪴', widthTiles: 1, heightTiles: 1, blocksMovement: true },
  { kind: 'office_cabinet', name: 'Dosya Dolabı', category: 'office', icon: '🗄️', widthTiles: 2, heightTiles: 2, blocksMovement: true },
  { kind: 'printer_fax', name: 'Yazıcı / Faks', category: 'office', icon: '🖨️', defaultLabel: 'KOC-PRT', widthTiles: 1, heightTiles: 1, blocksMovement: true },
  { kind: 'whiteboard', name: 'Strateji Tahtası', category: 'office', icon: '📋', defaultLabel: 'STRATEJİ', widthTiles: 2, heightTiles: 1, blocksMovement: false },
  { kind: 'server_rack', name: 'Sunucu Kabini', category: 'office', icon: '🖥️', defaultLabel: 'L2-FEED', widthTiles: 2, heightTiles: 2, blocksMovement: true },
  { kind: 'velvet_sofa', name: 'Mola Koltuğu', category: 'decor', icon: '🛋️', widthTiles: 3, heightTiles: 2, blocksMovement: true },
  { kind: 'guest_armchair', name: 'Misafir Koltuğu', category: 'decor', icon: '💺', widthTiles: 1, heightTiles: 1, blocksMovement: true },
  { kind: 'arcade_kf84', name: 'KF-84 Arcade', category: 'interactive', icon: '🕹️', widthTiles: 2, heightTiles: 2, blocksMovement: true },
  { kind: 'coffee_bar', name: 'Kahve Barı', category: 'interactive', icon: '☕', widthTiles: 2, heightTiles: 2, blocksMovement: true },
  { kind: 'water_cooler', name: 'Su Sebili', category: 'interactive', icon: '💧', widthTiles: 1, heightTiles: 2, blocksMovement: true },
  { kind: 'conference_table', name: 'Toplantı Masası', category: 'interactive', icon: '🪑', widthTiles: 4, heightTiles: 2, blocksMovement: true },
  { kind: 'news_radar', name: 'Haber Radarı', category: 'interactive', icon: '📡', widthTiles: 3, heightTiles: 1, blocksMovement: false },
  { kind: 'gold_safe', name: 'Altın Kasası', category: 'interactive', icon: '🔐', widthTiles: 2, heightTiles: 2, blocksMovement: true },
  { kind: 'ticker_board', name: 'Borsa Panosu', category: 'interactive', icon: '📈', defaultLabel: 'BIST / NASDAQ', widthTiles: 3, heightTiles: 1, blocksMovement: false },
  { kind: 'desk_lamp', name: 'Neon Lamba', category: 'decor', icon: '💡', defaultColor: '#38bdf8', widthTiles: 1, heightTiles: 1, blocksMovement: false },
  { kind: 'rug_accent', name: 'Halı / Kilim', category: 'decor', icon: '🟫', defaultColor: '#1e3a8a', widthTiles: 2, heightTiles: 2, blocksMovement: false },
];

export const FLOOR_STYLES: Array<{ id: FloorStyle; label: string; color: string }> = [
  { id: 'parquet_oak', label: 'Meşe Parke', color: '#854d0e' },
  { id: 'parquet_walnut', label: 'Ceviz Parke', color: '#451a03' },
  { id: 'slate_grid', label: 'Teknoloji Karo', color: '#1e293b' },
  { id: 'checker_diner', label: 'Retro Dama', color: '#475569' },
  { id: 'marble', label: 'İtalyan Mermer', color: '#cbd5e1' },
  { id: 'emerald_carpet', label: 'Zümrüt Halı', color: '#065f46' },
];

export function createDefaultLayout(): OfficeLayout {
  return {
    version: 1,
    cols: 44,
    rows: 20,
    floorOverrides: [],
    furniture: [
      // Room 1 (BIST)
      { uid: 'bist_cabinet', kind: 'office_cabinet', col: 1.2, row: 3.6 },
      { uid: 'bist_board', kind: 'whiteboard', col: 7.5, row: 0.8, label: 'BIST 100 GÖRÜNÜM', blocksMovement: false },
      { uid: 'bist_printer', kind: 'printer_fax', col: 11.2, row: 3.4, label: 'BIST-FAX' },
      // Room 2 (Volkan Executive Suite)
      { uid: 'volkan_cabinet', kind: 'office_cabinet', col: 14.2, row: 4.2 },
      { uid: 'volkan_conf', kind: 'conference_table', col: 24.8, row: 4.6 },
      // Room 3 (NASDAQ)
      { uid: 'nasdaq_rack', kind: 'server_rack', col: 41.2, row: 1.0, label: 'NASDAQ-L2' },
      { uid: 'nasdaq_printer', kind: 'printer_fax', col: 38.5, row: 3.4, label: 'SEC-FAX' },
      { uid: 'nasdaq_cabinet', kind: 'office_cabinet', col: 41.2, row: 4.6 },
      // Room 4 (Mola & Arcade)
      { uid: 'mola_arcade', kind: 'arcade_kf84', col: 3.5, row: 13.5 },
      { uid: 'mola_coffee', kind: 'coffee_bar', col: 7.0, row: 13.5 },
      { uid: 'mola_water', kind: 'water_cooler', col: 10.0, row: 13.5 },
      { uid: 'mola_sofa', kind: 'velvet_sofa', col: 6.5, row: 16.5 },
      // Room 5 (TEFAS & Fon)
      { uid: 'fon_cabinet', kind: 'office_cabinet', col: 13.2, row: 14.0 },
      { uid: 'fon_printer', kind: 'printer_fax', col: 20.5, row: 14.0, label: 'TEFAS-PRT' },
      // Room 6 (Haber Merkezi)
      { uid: 'haber_radar', kind: 'news_radar', col: 24.5, row: 13.2, blocksMovement: false },
      { uid: 'haber_printer', kind: 'printer_fax', col: 30.5, row: 14.0, label: 'REUTERS-FAX' },
      // Room 7 (Emtia)
      { uid: 'emtia_safe', kind: 'gold_safe', col: 40.5, row: 14.0 },
      { uid: 'emtia_cabinet', kind: 'office_cabinet', col: 33.2, row: 14.0 },
      // Potted plants
      { uid: 'plant_1', kind: 'potted_plant', col: 1.5, row: 7.0 },
      { uid: 'plant_2', kind: 'potted_plant', col: 14.5, row: 1.2, blocksMovement: false },
      { uid: 'plant_3', kind: 'potted_plant', col: 29.2, row: 1.2, blocksMovement: false },
      { uid: 'plant_4', kind: 'potted_plant', col: 41.5, row: 7.0 },
      { uid: 'plant_5', kind: 'potted_plant', col: 1.5, row: 16.5 },
      { uid: 'plant_6', kind: 'potted_plant', col: 31.0, row: 16.5 },
    ],
  };
}

export function cloneLayout(layout: OfficeLayout): OfficeLayout {
  return {
    version: layout.version,
    cols: layout.cols,
    rows: layout.rows,
    furniture: layout.furniture.map(f => ({ ...f })),
    floorOverrides: layout.floorOverrides.map(o => ({ ...o })),
  };
}
