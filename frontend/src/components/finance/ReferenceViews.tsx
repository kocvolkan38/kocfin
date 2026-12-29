import React from 'react';
import { Bell, BookOpen, ChevronRight, History, Trash2 } from 'lucide-react';
import { INDICATORS_GUIDE, VERSION_HISTORY } from '../../data/kocfinCatalog';
import type { AppNotificationItem, NotificationRoute } from '../../services/notifications';

export const IndicatorsGuideView: React.FC = () => (
  <div className="max-w-4xl mx-auto space-y-4">
    <div>
      <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
        <BookOpen size={20} className="text-sky-500" /> KocFin İndikatörler & Skorlama Rehberi
      </h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
        AI analistlerin (Cengiz, Asuman, Doğan, Demir ve Volkan) kullandığı teknik & fon risk metrikleri
      </p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {INDICATORS_GUIDE.map(item => (
        <div key={item.name} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">{item.name}</h3>
          <div className="text-[11px] font-mono text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1 inline-block">
            {item.range}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
        </div>
      ))}
    </div>
  </div>
);

interface NotificationsCenterViewProps {
  items: AppNotificationItem[];
  onNavigate: (route: NotificationRoute) => void;
  onClearAll: () => void;
}

export const NotificationsCenterView: React.FC<NotificationsCenterViewProps> = ({
  items,
  onNavigate,
  onClearAll,
}) => (
  <div className="max-w-4xl mx-auto space-y-4">
    <div className="flex items-center justify-between gap-2">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Bell size={20} className="text-amber-500" /> Bildirim Merkezi
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Herhangi bir bildirime dokunarak doğrudan ilgili hisse, fon, portföy veya haber sayfasına gidebilirsiniz.
        </p>
      </div>
      {items.length > 0 && (
        <button
          onClick={onClearAll}
          className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-rose-500/20 text-xs font-semibold flex items-center gap-1.5"
        >
          <Trash2 size={13} /> Temizle
        </button>
      )}
    </div>

    {items.length === 0 ? (
      <div className="p-8 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
        Henüz kaydedilmiş bildirim yok. Yeni haber, sinyal değişimi veya portföy işlemi gerçekleştiğinde burada listelenir.
      </div>
    ) : (
      <div className="space-y-2">
        {items.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.route)}
            className="w-full text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-500 transition flex items-center justify-between gap-3"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-slate-900 dark:text-white">{item.title}</span>
                <span className="text-[10px] font-mono text-slate-400">{item.timestamp}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">{item.body}</p>
            </div>
            <ChevronRight size={16} className="text-sky-500 shrink-0" />
          </button>
        ))}
      </div>
    )}
  </div>
);

export const VersionHistoryView: React.FC = () => (
  <div className="max-w-4xl mx-auto space-y-4">
    <div>
      <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
        <History size={20} className="text-emerald-500" /> KocFin Sürüm Geçmişi
      </h2>
      <p className="text-xs text-slate-500 dark:text-slate-400">Platformun v1.7.2 klasik sürümünden v3.0.0 birleşik AI ofis sürümüne evrimi</p>
    </div>
    <div className="space-y-3">
      {VERSION_HISTORY.map(v => (
        <div key={v.version} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="font-extrabold text-sm text-emerald-500 font-mono">{v.version} — {v.title}</span>
            <span className="text-[11px] font-mono text-slate-400">{v.date}</span>
          </div>
          <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
            {v.items.map((it, i) => <li key={i}>{it}</li>)}
          </ul>
        </div>
      ))}
    </div>
  </div>
);
