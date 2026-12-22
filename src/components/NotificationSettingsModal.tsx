import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  CloudFog,
  Flame,
  Send,
  X,
} from 'lucide-react';
import { apronAudio } from '../utils/audio';
import {
  getNotificationPermission,
  isNotificationApiSupported,
  type NotificationPrefs,
  requestNotificationPermission,
  sendDailyChallengeNotification,
  sendWeatherAdvisoryNotification,
} from '../utils/notifications';
import type { AppLang, WeatherMode } from '../utils/progressStore';

interface NotificationSettingsModalProps {
  open: boolean;
  onClose: () => void;
  prefs: NotificationPrefs;
  onUpdatePrefs: (next: NotificationPrefs) => void;
  language: AppLang;
  currentWeather: WeatherMode;
  dailyScenarioTitle: string;
  activeStreak: number;
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  open,
  onClose,
  prefs,
  onUpdatePrefs,
  language,
  currentWeather,
  dailyScenarioTitle,
  activeStreak,
}) => {
  const isEn = language === 'en';
  const [permission, setPermission] = useState(() => getNotificationPermission());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!open) return null;

  const supported = isNotificationApiSupported();

  const ensurePermission = async () => {
    const res = await requestNotificationPermission();
    setPermission(res);
    return res;
  };

  const toggleDaily = async () => {
    apronAudio.playClick();
    const nextVal = !prefs.dailyChallengeEnabled;
    if (nextVal && supported && permission === 'default') {
      const res = await ensurePermission();
      if (res === 'denied') {
        setStatusMsg(
          isEn
            ? 'Browser blocked system popups — in-app alerts remain active.'
            : 'Pretraživač je blokirao sistemska obavještenja — obavještenja unutar aplikacije ostaju aktivna.'
        );
      }
    }
    onUpdatePrefs({ ...prefs, dailyChallengeEnabled: nextVal });
  };

  const toggleWeather = async () => {
    apronAudio.playClick();
    const nextVal = !prefs.weatherAlertsEnabled;
    if (nextVal && supported && permission === 'default') {
      const res = await ensurePermission();
      if (res === 'denied') {
        setStatusMsg(
          isEn
            ? 'Browser blocked system popups — in-app alerts remain active.'
            : 'Pretraživač je blokirao sistemska obavještenja — obavještenja unutar aplikacije ostaju aktivna.'
        );
      }
    }
    onUpdatePrefs({ ...prefs, weatherAlertsEnabled: nextVal });
  };

  const handleTestDaily = async () => {
    apronAudio.playClick();
    if (supported && permission === 'default') {
      await ensurePermission();
    }
    const ok = await sendDailyChallengeNotification(dailyScenarioTitle, activeStreak, language);
    setStatusMsg(
      ok
        ? isEn
          ? 'Daily challenge push notification sent.'
          : 'Push obavještenje za dnevni izazov je poslato.'
        : isEn
          ? 'Displayed as an in-app alert banner.'
          : 'Prikazano kao obavještenje unutar aplikacije.'
    );
  };

  const handleTestWeather = async () => {
    apronAudio.playClick();
    if (supported && permission === 'default') {
      await ensurePermission();
    }
    const modeToSend: WeatherMode = currentWeather === 'clear' ? 'low_vis' : currentWeather;
    const ok = await sendWeatherAdvisoryNotification(modeToSend, language);
    setStatusMsg(
      ok
        ? isEn
          ? 'SAWAS weather advisory notification sent.'
          : 'SAWAS meteo upozorenje je poslato.'
        : isEn
          ? 'Displayed as an in-app alert banner.'
          : 'Prikazano kao obavještenje unutar aplikacije.'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E2439]/60 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Notifications & Alerts' : 'Obavještenja i upozorenja'}
    >
      <div className="animate-sheet-up max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 text-[#0E2439] shadow-2xl sm:rounded-2xl pb-safe">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#CBD5E1] sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B3B60]">
              <Bell className="h-4 w-4 shrink-0" />
              <span>{isEn ? 'Web Push & Alerts' : 'Web Push i upozorenja'}</span>
            </div>
            <h2 className="font-display mt-0.5 text-2xl font-bold text-[#0E2439]">
              {isEn ? 'Safety Notifications' : 'Bezbjednosna obavještenja'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'Zatvori'}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#475569] hover:bg-[#F1F5F9] active:scale-[0.98]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Permission Status Banner */}
        <div
          className={`mt-3 flex items-start justify-between gap-2 rounded-xl border p-3 text-xs ${
            permission === 'granted'
              ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#14532D]'
              : permission === 'denied' || !supported
                ? 'border-[#FDBA74] bg-[#FFF7ED] text-[#9A3412]'
                : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#334155]'
          }`}
        >
          <div className="flex items-start gap-2">
            {permission === 'granted' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
            ) : permission === 'denied' || !supported ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C]" />
            ) : (
              <BellOff className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
            )}
            <div>
              <div className="font-bold">
                {permission === 'granted'
                  ? isEn
                    ? 'Browser push enabled'
                    : 'Obavještenja pretraživača uključena'
                  : permission === 'denied'
                    ? isEn
                      ? 'System notifications blocked'
                      : 'Sistemska obavještenja su blokirana'
                    : !supported
                      ? isEn
                        ? 'In-app alerts only'
                        : 'Aktivna samo unutar aplikacije'
                      : isEn
                        ? 'Permission not requested yet'
                        : 'Dozvola još nije data'}
              </div>
              <p className="mt-0.5 leading-snug opacity-90">
                {permission === 'granted'
                  ? isEn
                    ? 'Daily challenges and SAWAS weather alerts will display via Service Worker.'
                    : 'Dnevni izazovi i SAWAS meteo upozorenja stižu putem Service Worker-a.'
                  : permission === 'denied'
                    ? isEn
                      ? 'Enable notifications in browser site settings for OS popups. In-app banners still work.'
                      : 'Uključite obavještenja u podešavanjima sajta. Baneri unutar aplikacije rade normalno.'
                    : isEn
                      ? 'Tap Allow to receive native desktop/mobile alerts while using Tivat Apron.'
                      : 'Dozvolite obavještenja za prikaz na telefonu i računaru.'}
              </p>
            </div>
          </div>

          {supported && permission === 'default' && (
            <button
              type="button"
              onClick={async () => {
                apronAudio.playClick();
                await ensurePermission();
              }}
              className="min-h-[36px] shrink-0 rounded-lg bg-[#0B3B60] px-2.5 text-[11px] font-bold text-white active:scale-[0.97]"
            >
              {isEn ? 'Allow' : 'Dozvoli'}
            </button>
          )}
        </div>

        {/* Toggle Preferences */}
        <div className="mt-4 space-y-2.5">
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                  <Flame className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#0E2439]">
                    {isEn ? 'Daily Safety Challenges' : 'Dnevni bezbjednosni izazovi'}
                  </div>
                  <p className="text-[11px] leading-snug text-[#475569]">
                    {isEn
                      ? 'Remind me once a day if today’s scenario is not completed yet.'
                      : 'Podsjeti me jednom dnevno ako današnji scenario još nije riješen.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.dailyChallengeEnabled}
                onClick={toggleDaily}
                className={`relative mt-1 flex h-7 w-12 shrink-0 items-center rounded-full px-1 transition ${
                  prefs.dailyChallengeEnabled ? 'bg-[#0B3B60]' : 'bg-[#CBD5E1]'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    prefs.dailyChallengeEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {prefs.dailyChallengeEnabled && (
              <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-2.5 text-xs">
                <span className="font-medium text-[#475569]">
                  {isEn ? 'Earliest reminder time' : 'Najranije vrijeme podsjetnika'}
                </span>
                <select
                  aria-label={isEn ? 'Reminder hour' : 'Sat podsjetnika'}
                  value={prefs.reminderHour}
                  onChange={(e) =>
                    onUpdatePrefs({ ...prefs, reminderHour: Number(e.target.value) })
                  }
                  className="min-h-[36px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 font-mono-num text-xs font-bold text-[#0E2439]"
                >
                  {[6, 7, 8, 9, 10, 12, 14, 16, 18, 20].map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#CBD5E1] bg-white p-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E0F2FE] text-[#0B3B60]">
                  <CloudFog className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#0E2439]">
                    {isEn ? 'Weather Advisory Alerts (SAWAS)' : 'Meteo upozorenja (SAWAS)'}
                  </div>
                  <p className="text-[11px] leading-snug text-[#475569]">
                    {isEn
                      ? 'Notify on rain, dense fog, or low visibility operational procedures.'
                      : 'Obavijesti kod kiše, guste magle ili slabe vidljivosti (PSS/LVP procedure).'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.weatherAlertsEnabled}
                onClick={toggleWeather}
                className={`relative mt-1 flex h-7 w-12 shrink-0 items-center rounded-full px-1 transition ${
                  prefs.weatherAlertsEnabled ? 'bg-[#0B3B60]' : 'bg-[#CBD5E1]'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    prefs.weatherAlertsEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Instant Test Buttons */}
        <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
          <div className="text-xs font-bold text-[#0E2439]">
            {isEn ? 'Test alerts now' : 'Testiraj obavještenja odmah'}
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleTestDaily}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0B3B60] px-3 text-xs font-semibold text-white active:scale-[0.98]"
            >
              <Send className="h-3.5 w-3.5 shrink-0" />
              <span>{isEn ? 'Test daily alert' : 'Test: Dnevni izazov'}</span>
            </button>
            <button
              type="button"
              onClick={handleTestWeather}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#0B3B60] bg-white px-3 text-xs font-semibold text-[#0B3B60] active:scale-[0.98]"
            >
              <CloudFog className="h-3.5 w-3.5 shrink-0" />
              <span>{isEn ? 'Test weather alert' : 'Test: Meteo upozorenje'}</span>
            </button>
          </div>
          {statusMsg && (
            <p className="mt-2 text-[11px] font-medium text-[#15803D]">{statusMsg}</p>
          )}
        </div>
      </div>
    </div>
  );
};
