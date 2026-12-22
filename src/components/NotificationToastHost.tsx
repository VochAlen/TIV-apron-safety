import React, { useEffect, useState } from 'react';
import { ArrowRight, Bell, CloudFog, Flame, X } from 'lucide-react';
import {
  type InAppNotificationToast,
  subscribeNotificationToasts,
} from '../utils/notifications';
import type { AppLang } from '../utils/progressStore';

interface NotificationToastHostProps {
  language: AppLang;
  onNavigateTab: (tab: 'quiz' | 'game') => void;
}

export const NotificationToastHost: React.FC<NotificationToastHostProps> = ({
  language,
  onNavigateTab,
}) => {
  const isEn = language === 'en';
  const [toasts, setToasts] = useState<InAppNotificationToast[]>([]);

  useEffect(() => {
    return subscribeNotificationToasts((toast) => {
      setToasts((prev) => [toast, ...prev].slice(0, 2));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== toast.id));
      }, 7000);
    });
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-16 right-3 left-3 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-96"
    >
      {toasts.map((toast) => {
        const isWeather = toast.kind === 'weather';
        const isDaily = toast.kind === 'daily';
        return (
          <div
            key={toast.id}
            className="pointer-events-auto w-full rounded-2xl border border-[#CBD5E1] bg-white p-3.5 text-[#0E2439] shadow-xl"
          >
            <div className="flex items-start gap-2.5">
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  isWeather
                    ? 'bg-[#FEF2F2] text-[#B91C1C]'
                    : isDaily
                      ? 'bg-[#FEF3C7] text-[#B45309]'
                      : 'bg-[#EEF4FA] text-[#0B3B60]'
                }`}
              >
                {isWeather ? (
                  <CloudFog className="h-4 w-4" />
                ) : isDaily ? (
                  <Flame className="h-4 w-4" />
                ) : (
                  <Bell className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate text-xs font-bold text-[#0E2439]">{toast.title}</div>
                  <span className="font-mono-num shrink-0 text-[10px] text-[#64748B]">
                    {toast.timestamp}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[#475569]">{toast.body}</p>
                {toast.actionTab && (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateTab(toast.actionTab!);
                      setToasts((prev) => prev.filter((item) => item.id !== toast.id));
                    }}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#0B3B60] underline underline-offset-2"
                  >
                    <span>
                      {toast.actionTab === 'quiz'
                        ? isEn
                          ? 'Open daily challenge'
                          : 'Otvori dnevni izazov'
                        : isEn
                          ? 'Open 3D simulator'
                          : 'Otvori 3D simulator'}
                    </span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
              <button
                type="button"
                aria-label={isEn ? 'Dismiss' : 'Zatvori'}
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
