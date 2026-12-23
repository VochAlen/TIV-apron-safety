import type { AppLang, DailyChallengeState, WeatherMode } from './progressStore';

const NOTIF_PREFS_KEY = 'tivat_apron_notif_prefs_v1';

export interface NotificationPrefs {
  dailyChallengeEnabled: boolean;
  weatherAlertsEnabled: boolean;
  reminderHour: number; // 0..23 local hour
  lastDailyNotifiedDate: string | null;
}

export interface InAppNotificationToast {
  id: string;
  title: string;
  body: string;
  kind: 'daily' | 'weather' | 'system';
  actionTab?: 'quiz' | 'game';
  timestamp: string;
}

export type PermissionStateSafe = NotificationPermission | 'unsupported';

const DEFAULT_PREFS: NotificationPrefs = {
  dailyChallengeEnabled: false,
  weatherAlertsEnabled: false,
  reminderHour: 8,
  lastDailyNotifiedDate: null,
};

type ToastListener = (toast: InAppNotificationToast) => void;
const toastListeners = new Set<ToastListener>();

export function subscribeNotificationToasts(fn: ToastListener): () => void {
  toastListeners.add(fn);
  return () => {
    toastListeners.delete(fn);
  };
}

function emitToast(toast: Omit<InAppNotificationToast, 'id' | 'timestamp'>) {
  const payload: InAppNotificationToast = {
    ...toast,
    id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
  toastListeners.forEach((fn) => fn(payload));
}

export function isNotificationApiSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): PermissionStateSafe {
  if (!isNotificationApiSupported()) return 'unsupported';
  try {
    return Notification.permission;
  } catch {
    return 'unsupported';
  }
}

export function loadNotificationPrefs(): NotificationPrefs {
  try {
    const raw = window.localStorage.getItem(NOTIF_PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    return {
      dailyChallengeEnabled: Boolean(parsed.dailyChallengeEnabled),
      weatherAlertsEnabled: Boolean(parsed.weatherAlertsEnabled),
      reminderHour:
        typeof parsed.reminderHour === 'number' && parsed.reminderHour >= 0 && parsed.reminderHour <= 23
          ? Math.floor(parsed.reminderHour)
          : 8,
      lastDailyNotifiedDate:
        typeof parsed.lastDailyNotifiedDate === 'string' ? parsed.lastDailyNotifiedDate : null,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveNotificationPrefs(prefs: NotificationPrefs): void {
  try {
    window.localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota / restricted storage errors
  }
}

export async function requestNotificationPermission(): Promise<PermissionStateSafe> {
  if (!isNotificationApiSupported()) return 'unsupported';
  try {
    const res = await Notification.requestPermission();
    return res;
  } catch {
    return getNotificationPermission();
  }
}

interface DispatchOptions {
  title: string;
  body: string;
  tag: string;
  kind: 'daily' | 'weather' | 'system';
  actionTab?: 'quiz' | 'game';
  requirePermission?: boolean;
}

/**
 * Dispatches a Web Notification through the active Service Worker when possible
 * (with standard Notification API fallback), and always mirrors an in-app toast
 * so alerts remain visible inside restricted iframes or muted browser contexts.
 */
export async function dispatchAirportNotification(options: DispatchOptions): Promise<boolean> {
  // Always display non-blocking in-app alert banner
  emitToast({
    title: options.title,
    body: options.body,
    kind: options.kind,
    actionTab: options.actionTab,
  });

  if (!isNotificationApiSupported()) return false;
  if (Notification.permission !== 'granted') return false;

  const notifOptions: NotificationOptions = {
    body: options.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: options.tag,
    lang: 'sr-Latn-ME',
    data: { tab: options.actionTab ?? 'home' },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(options.title, notifOptions);
        return true;
      }
    }
    const n = new Notification(options.title, notifOptions);
    n.onclick = () => {
      window.focus();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

export interface WeatherAdvisoryCopy {
  title: string;
  body: string;
  severity: 'info' | 'warn' | 'critical';
}

export function getWeatherAdvisory(mode: WeatherMode, lang: AppLang): WeatherAdvisoryCopy {
  const isEn = lang === 'en';
  switch (mode) {
    case 'rain':
      return {
        severity: 'warn',
        title: isEn
          ? 'LYTV Weather Advisory · Heavy Rain'
          : 'LYTV Meteo upozorenje · Jaka kiša',
        body: isEn
          ? 'SAWAS alert: Reduced braking action possible on RWY 14/32. Verify GRF report, watch for standing water and blown FOD on Stands 1–7.'
          : 'SAWAS upozorenje: Smanjeno kočenje na PSS 14/32. Provjerite GRF izvještaj, stajaću vodu i FOD na pozicijama 1–7.',
      };
    case 'fog':
      return {
        severity: 'warn',
        title: isEn
          ? 'LYTV Weather Advisory · Dense Fog'
          : 'LYTV Meteo upozorenje · Gusta magla',
        body: isEn
          ? 'Reduced visibility on apron & TWY A/B. Keep rotating beacons ON, request Channel 1 clearance before crossing entry points EA/EB, and use PAPI step 4–5.'
          : 'Smanjena vidljivost na platformi i TWY A/B. Obavezno rotaciono svjetlo, najava na kanalu 1 na ulazno-izlaznim pozicijama EA/EB i PAPI stepen 4–5.',
      };
    case 'storm':
      return {
        severity: 'critical',
        title: isEn ? 'Exercise · Thunderstorm at the aerodrome' : 'Vježba · Grmljavina na aerodromu',
        body: isEn
          ? 'Stop refuelling and servicing, take shelter in a building or closed vehicle and wait for OC.'
          : 'Prekini točenje goriva i opsluživanje, skloni se u zgradu ili zatvoreno vozilo i čekaj javljanje OC.',
      };
    case 'low_vis':
      return {
        severity: 'critical',
        title: isEn
          ? 'LYTV Critical Alert · Low Visibility Operations'
          : 'LYTV Kritično upozorenje · Slaba vidljivost',
        body: isEn
          ? 'Restrict unescorted apron movement. FOLLOW ME mandatory guidance active; watch Hot Spot HS1 and hold short before entering RWY 14/32.'
          : 'Ograničite kretanje bez pratnje na platformi. Obavezno vođenje FOLLOW ME, pojačan oprez na Hot Spot HS1 i ispred PSS 14/32.',
      };
    default:
      return {
        severity: 'info',
        title: isEn ? 'LYTV Weather Update · Clear (CAVOK)' : 'LYTV Meteo status · Vedro (CAVOK)',
        body: isEn
          ? 'Normal Tivat Apron operations resumed. Maintain standard Channel 1 coordination, FOD checks, and jet blast clearances.'
          : 'Redovan režim rada na platformi Aerodroma Tivat. Održavajte komunikaciju na kanalu 1, FOD kontrole i razmak od izduvnog mlaza.',
      };
  }
}

export async function sendWeatherAdvisoryNotification(
  mode: WeatherMode,
  lang: AppLang
): Promise<boolean> {
  const advisory = getWeatherAdvisory(mode, lang);
  return dispatchAirportNotification({
    title: advisory.title,
    body: advisory.body,
    tag: `lytv-weather-${mode}`,
    kind: 'weather',
    actionTab: 'game',
  });
}

export async function sendDailyChallengeNotification(
  scenarioTitle: string,
  streak: number,
  lang: AppLang
): Promise<boolean> {
  const isEn = lang === 'en';
  const title = isEn
    ? 'TIV Apron Safety · Daily Safety Challenge'
    : 'TIV Apron Safety · Dnevni sigurnosni izazov';
  const body = isEn
    ? streak > 0
      ? `Today’s scenario is ready: "${scenarioTitle}". Keep your ${streak}-day streak alive for bonus points!`
      : `Today’s scenario is ready: "${scenarioTitle}". Solve it now to start your safety streak!`
    : streak > 0
      ? `Današnji scenario: „${scenarioTitle}“. Sačuvaj niz od ${streak} dana i osvoji bonus bodove!`
      : `Današnji scenario: „${scenarioTitle}“. Riješi ga sada i započni svoj niz!`;

  return dispatchAirportNotification({
    title,
    body,
    tag: 'lytv-daily-challenge',
    kind: 'daily',
    actionTab: 'quiz',
  });
}

export function shouldTriggerDailyReminder(
  prefs: NotificationPrefs,
  daily: DailyChallengeState,
  todayKey: string
): boolean {
  if (!prefs.dailyChallengeEnabled) return false;
  if (daily.lastCompletedDate === todayKey) return false;
  if (prefs.lastDailyNotifiedDate === todayKey) return false;
  const nowHour = new Date().getHours();
  return nowHour >= prefs.reminderHour;
}
