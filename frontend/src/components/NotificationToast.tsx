import React from 'react';
import { Bell, ChevronRight, Newspaper, RefreshCw, TrendingUp, Wallet, X } from 'lucide-react';
import type { AppNotificationItem, NotificationRoute } from '../services/notifications';

interface NotificationToastProps {
  toast: AppNotificationItem | null;
  onClose: () => void;
  onNavigate?: (route: NotificationRoute) => void;
}

export const NotificationToast: React.FC<NotificationToastProps> = ({ toast, onClose, onNavigate }) => {
  if (!toast) return null;

  const meta = (() => {
    switch (toast.category) {
      case 'breakingNews':
        return { border: 'border-cyan-400', badge: 'bg-cyan-500/20 text-cyan-300', icon: <Newspaper size={15} className="text-cyan-400" /> };
      case 'signalChanges':
        return { border: 'border-amber-400', badge: 'bg-amber-500/20 text-amber-300', icon: <RefreshCw size={15} className="text-amber-400" /> };
      case 'portfolioAdd':
        return { border: 'border-emerald-400', badge: 'bg-emerald-500/20 text-emerald-300', icon: <Wallet size={15} className="text-emerald-400" /> };
      case 'portfolioRemove':
        return { border: 'border-rose-400', badge: 'bg-rose-500/20 text-rose-300', icon: <Wallet size={15} className="text-rose-400" /> };
      case 'priceAlerts':
        return { border: 'border-purple-400', badge: 'bg-purple-500/20 text-purple-300', icon: <TrendingUp size={15} className="text-purple-400" /> };
      default:
        return { border: 'border-sky-400', badge: 'bg-sky-500/20 text-sky-300', icon: <Bell size={15} className="text-sky-400" /> };
    }
  })();

  return (
    <div
      onClick={() => {
        onNavigate?.(toast.route);
        onClose();
      }}
      className={`fixed top-16 right-3 z-50 w-[90vw] max-w-sm bg-slate-950/95 border-2 ${meta.border} shadow-[4px_4px_0px_#020617] rounded-xl p-3 text-slate-100 backdrop-blur-md cursor-pointer hover:scale-[1.01] transition animate-in fade-in slide-in-from-top-2 duration-200`}
    >
      <div className="flex items-start gap-2.5">
        <div className={`p-2 rounded-lg shrink-0 ${meta.badge}`}>{meta.icon}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-xs text-white truncate">{toast.title}</span>
            <span className="text-[10px] font-mono text-slate-400 shrink-0">{toast.timestamp}</span>
          </div>
          <p className="text-[11px] text-slate-300 mt-0.5 leading-snug line-clamp-3">{toast.body}</p>
          <div className="mt-1 text-[10px] font-semibold text-sky-400 flex items-center gap-0.5">
            <span>İlgili sayfayı aç</span>
            <ChevronRight size={11} />
          </div>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="p-1 text-slate-400 hover:text-white shrink-0"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
};
