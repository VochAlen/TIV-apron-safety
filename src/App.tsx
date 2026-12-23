import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  CloudFog,
  CloudLightning,
  ScanSearch,
  CloudRain,
  EyeOff,
  Gamepad2,
  HelpCircle,
  Home,
  Info,
  Mic,
  Plane,
  Play,
  Radio,
  Sun,
} from 'lucide-react';
import { GameView } from './components/GameView';
import { GuideView } from './components/GuideView';
import { HelpView } from './components/HelpView';
import { InfoView } from './components/InfoView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { NotificationSettingsModal } from './components/NotificationSettingsModal';
import { NotificationToastHost } from './components/NotificationToastHost';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuickGuideSheet } from './components/QuickGuideSheet';
import { RolePicker } from './components/QuizRunner';
import { QuizView } from './components/QuizView';
import { RadioView } from './components/RadioView';
import { TivatAirport3D } from './components/TivatAirport3D';
import { getDailyScenario, getLocalDateKey, getScenarioCopy, getYesterdayKey } from './data/dailyScenarios';
import { JET_BLAST_META, MISSIONS, PROCEDURE_META } from './data/procedureData';
import { ROLES } from './game/types';
import { apronAudio } from './utils/audio';
import { StormBar, StormSheet } from './components/StormAlert';
import { getMissionCopy, UI_TEXT } from './utils/i18n';
import {
  loadNotificationPrefs,
  type NotificationPrefs,
  saveNotificationPrefs,
  sendDailyChallengeNotification,
  sendWeatherAdvisoryNotification,
  shouldTriggerDailyReminder,
} from './utils/notifications';
import {
  AppLang,
  clearProgress,
  getActiveDailyStreak,
  loadProgress,
  LIGHTING_MODES,
  PARKING_MODES,
  ParkingMode,
  saveProgress,
  StoredProgress,
  WeatherMode,
} from './utils/progressStore';
import { stopSpeech } from './utils/tts';

type TabId = 'home' | 'game' | 'radio' | 'guide' | 'quiz' | 'help' | 'info';

const WEATHER_OPTIONS: { id: WeatherMode; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'clear', icon: Sun },
  { id: 'rain', icon: CloudRain },
  { id: 'fog', icon: CloudFog },
  { id: 'low_vis', icon: EyeOff },
  { id: 'storm', icon: CloudLightning },
];

export default function App() {
  const [tab, setTab] = useState<TabId>('home');
  const [selectedMissionId, setSelectedMissionId] = useState<string>('zones');
  const [progress, setProgress] = useState<StoredProgress>(() => loadProgress());
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() => loadNotificationPrefs());
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [stormOpen, setStormOpen] = useState(false);
  const closeStorm = useCallback(() => setStormOpen(false), []);
  const [guideOpen, setGuideOpen] = useState(false);
  const roleMissions = ROLES.find((r) => r.id === progress.role)?.missions ?? null;

  const lang = progress.language;
  const t = UI_TEXT[lang];
  const todayKey = getLocalDateKey();
  const yesterdayKey = getYesterdayKey(todayKey);
  const dailyScenario = getDailyScenario(todayKey);
  const dailyCopy = getScenarioCopy(dailyScenario, lang);
  const activeDailyStreak = getActiveDailyStreak(progress.dailyChallenge, todayKey, yesterdayKey);
  const anyNotifActive = notifPrefs.dailyChallengeEnabled || notifPrefs.weatherAlertsEnabled;

  const tabs: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'game', label: t.nav.game, icon: Gamepad2 },
    { id: 'radio', label: t.nav.radio, icon: Mic },
    { id: 'guide', label: t.nav.guide, icon: BookOpen },
    { id: 'quiz', label: t.nav.quiz, icon: Award },
    { id: 'help', label: t.nav.help, icon: HelpCircle },
    { id: 'info', label: t.nav.info, icon: Info },
  ];

  useEffect(() => {
    apronAudio.setEnabled(progress.soundEnabled);
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveNotificationPrefs(notifPrefs);
  }, [notifPrefs]);

  // Scheduled check for daily safety challenge reminder (once per day after reminderHour)
  useEffect(() => {
    const checkReminder = () => {
      const currentKey = getLocalDateKey();
      if (shouldTriggerDailyReminder(notifPrefs, progress.dailyChallenge, currentKey)) {
        const scenario = getDailyScenario(currentKey);
        const copy = getScenarioCopy(scenario, progress.language);
        const streak = getActiveDailyStreak(
          progress.dailyChallenge,
          currentKey,
          getYesterdayKey(currentKey)
        );
        void sendDailyChallengeNotification(copy.title, streak, progress.language);
        setNotifPrefs((prev) => ({ ...prev, lastDailyNotifiedDate: currentKey }));
      }
    };
    checkReminder();
    const timer = window.setInterval(checkReminder, 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [notifPrefs, progress.dailyChallenge, progress.language]);

  const handleLaunchMission = useCallback((missionId: string) => {
    apronAudio.playClick();
    setSelectedMissionId(missionId);
    setTab('game');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCompleteMission = useCallback((missionId: string, score: number) => {
    setProgress((prev) => {
      const existing = prev.completedMissions[missionId];
      const best = existing ? Math.max(existing.score, score) : score;
      return {
        ...prev,
        completedMissions: {
          ...prev.completedMissions,
          [missionId]: { score: best, completedAt: new Date().toISOString() },
        },
      };
    });
  }, []);

  const handleFodWalk = useCallback(() => {
    const day = getLocalDateKey();
    setProgress((prev) => (prev.fodWalks.includes(day) ? prev : { ...prev, fodWalks: [day, ...prev.fodWalks].slice(0, 400) }));
  }, []);

  const handleSaveQuizScore = useCallback((score: number, total: number) => {
    const pct = Math.round((score / total) * 100);
    setProgress((prev) => ({
      ...prev,
      bestQuizScore: prev.bestQuizScore === null ? pct : Math.max(prev.bestQuizScore, pct),
      totalQuizAttempts: prev.totalQuizAttempts + 1,
    }));
  }, []);

  const handleCompleteDaily = useCallback(
    (payload: {
      dateKey: string;
      scenarioId: string;
      correct: boolean;
      basePoints: number;
      streakBonus: number;
      newStreak: number;
    }) => {
      const earned = payload.basePoints + payload.streakBonus;
      setProgress((prev) => {
        const dc = prev.dailyChallenge;
        return {
          ...prev,
          dailyChallenge: {
            lastCompletedDate: payload.dateKey,
            lastCompletedScenarioId: payload.scenarioId,
            lastCompletedCorrect: payload.correct,
            lastEarnedPoints: earned,
            lastStreakBonus: payload.streakBonus,
            currentStreak: payload.newStreak,
            longestStreak: Math.max(dc.longestStreak, payload.newStreak),
            totalCompleted: dc.totalCompleted + 1,
            totalCorrect: dc.totalCorrect + (payload.correct ? 1 : 0),
            bonusPoints: dc.bonusPoints + earned,
          },
        };
      });
    },
    []
  );

  const handleAwardPracticePoints = useCallback((points: number) => {
    if (points <= 0) return;
    setProgress((prev) => ({
      ...prev,
      dailyChallenge: {
        ...prev.dailyChallenge,
        bonusPoints: prev.dailyChallenge.bonusPoints + points,
      },
    }));
  }, []);

  const handleResetAll = useCallback(() => {
    const fresh = clearProgress();
    setProgress(fresh);
  }, []);

  const toggleSound = useCallback(() => {
    setProgress((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const toggleLighting = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      lightingMode: LIGHTING_MODES[(LIGHTING_MODES.indexOf(prev.lightingMode) + 1) % LIGHTING_MODES.length],
    }));
  }, []);

  const handleChangeWeather = useCallback(
    (weatherMode: WeatherMode) => {
      apronAudio.playClick();
      setProgress((prev) => {
        if (
          prev.weatherMode !== weatherMode &&
          notifPrefs.weatherAlertsEnabled &&
          weatherMode !== 'clear'
        ) {
          void sendWeatherAdvisoryNotification(weatherMode, prev.language);
        }
        return { ...prev, weatherMode };
      });
    },
    [notifPrefs.weatherAlertsEnabled]
  );

  const handleChangeParkingMode = useCallback((parkingMode: ParkingMode) => {
    apronAudio.playClick();
    setProgress((prev) => ({ ...prev, parkingMode }));
  }, []);

  const handleChangeLanguage = useCallback((language: AppLang) => {
    apronAudio.playClick();
    stopSpeech();
    setProgress((prev) => ({ ...prev, language }));
  }, []);

  const fodToday = progress.fodWalks.includes(todayKey);
  const fodMonth = progress.fodWalks.filter((d) => d.slice(0, 7) === todayKey.slice(0, 7)).length;
  const completedCount = Object.keys(progress.completedMissions).length;

  return (
    <div className="flex min-h-dvh flex-col bg-[#F4F7FA] text-[#0E2439]">
      {/* Compact Sticky Top Header (safe-area aware) */}
      <header className="pt-safe sticky top-0 z-40 border-b border-[#0B3B60]/10 bg-white">
        <div className="mx-auto flex h-13 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-4">
          <button
            type="button"
            onClick={() => setTab('home')}
            className="font-display min-w-0 text-left text-[15px] leading-[1.05] font-bold tracking-tight text-[#0B3B60] active:scale-[0.98] sm:text-lg lg:whitespace-nowrap"
          >
            TIV Apron Safety Learning Game
          </button>

          {/* Desktop concise single-line nav links */}
          <nav className="hidden items-center gap-3 lg:flex xl:gap-6">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  apronAudio.playClick();
                  stopSpeech();
                  setTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`shrink-0 whitespace-nowrap text-xs font-semibold transition-colors lg:text-sm ${
                  tab === item.id
                    ? 'text-[#0B3B60] underline decoration-2 underline-offset-8'
                    : 'text-[#475569] hover:text-[#0E2439]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Language Switcher: Montenegrin (CG) / English (EN) */}
            <div
              role="group"
              aria-label="Language switcher"
              className="flex items-center rounded-xl border border-[#CBD5E1] bg-[#F1F5F9] p-0.5"
            >
              {(['cg', 'en'] as AppLang[]).map((code) => {
                const active = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleChangeLanguage(code)}
                    aria-pressed={active}
                    className={`min-h-[34px] min-w-[36px] rounded-lg px-2 text-xs font-bold uppercase whitespace-nowrap transition active:scale-[0.96] ${
                      active
                        ? 'bg-[#0B3B60] text-white shadow-sm'
                        : 'text-[#475569] hover:text-[#0E2439]'
                    }`}
                  >
                    {code.toUpperCase()}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                apronAudio.playClick();
                setNotifModalOpen(true);
              }}
              aria-label={lang === 'en' ? 'Safety notifications & weather alerts' : 'Obavještenja i meteo upozorenja'}
              className={`relative flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border transition active:scale-[0.97] ${
                anyNotifActive
                  ? 'border-[#0B3B60]/30 bg-[#EEF4FA] text-[#0B3B60]'
                  : 'border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0E2439]'
              }`}
            >
              <Bell className="h-4 w-4 shrink-0" />
              {anyNotifActive && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#F5B400]" />
              )}
            </button>

            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => handleLaunchMission(selectedMissionId)}
              className="hidden min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-[#0B3B60] px-3.5 text-xs font-semibold whitespace-nowrap text-white transition active:scale-[0.98] sm:flex"
            >
              <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
              <span>{t.startBtn}</span>
            </button>
          </div>
        </div>
        <StormBar
          language={lang}
          onOpen={() => {
            apronAudio.playClick();
            setStormOpen(true);
          }}
        />
      </header>

      <OfflineIndicator />

      {/* Main Content */}
      <main className="flex-1">
        {tab === 'home' && (
          <div className="pb-24">
            {/* Full-Bleed Live 3D Hero Section */}
            <section className="relative h-[56dvh] min-h-[400px] max-h-[560px] w-full overflow-hidden bg-[#CDE4F7]">
              <div className="absolute inset-0">
                <TivatAirport3D
                  mode="hero"
                  lightingMode={progress.lightingMode}
                  weatherMode={progress.weatherMode}
                  parkingMode={progress.parkingMode}
                  language={lang}
                  cameraPreset="default"
                />
              </div>
              {/* Measured gradient scrim for WCAG AA contrast on crisp white text */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B2338]/90 via-[#0B2338]/40 to-transparent" />

              <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-6 sm:px-6 sm:pb-10">
                <p className="text-xs font-medium text-[#E0F2FE]">
                  {PROCEDURE_META.operator} · {PROCEDURE_META.code} {PROCEDURE_META.edition} · {JET_BLAST_META.code}
                </p>
                <h1 className="font-display mt-1.5 max-w-2xl text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04] font-bold tracking-tight text-white [text-wrap:balance]">
                  {t.hero.title}
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#E2E8F0]">
                  {t.hero.subtitle}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleLaunchMission('zones')}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#F5B400] px-6 text-sm font-bold text-[#0E2439] shadow-lg transition active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 shrink-0 fill-current" />
                    <span className="whitespace-nowrap">{t.hero.ctaGame}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      apronAudio.playClick();
                      setTab('guide');
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-white/95 px-5 text-sm font-semibold text-[#0B3B60] transition active:scale-[0.98]"
                  >
                    <span>{t.hero.ctaGuide}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                </div>
              </div>
            </section>

            {/* Field guide: one tap from the landing page */}
            <section className="border-b border-[#FDE68A] bg-[#FFFBEB]">
              <button
                type="button"
                data-quick-guide
                onClick={() => {
                  apronAudio.playClick();
                  setGuideOpen(true);
                }}
                className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-3.5 text-left transition active:bg-[#FEF3C7] sm:px-6"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5B400] text-[#0E2439]">
                  <Radio className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-[#92400E]">
                    {lang === 'en' ? 'Quick field guide · SMATSA v4.0' : 'Brzi vodič na terenu · Sporazum SMATSA v4.0'}
                  </span>
                  <span className="block text-base leading-snug font-bold text-[#0E2439]">
                    {lang === 'en' ? 'What do you need to do? Steps and radio phraseology' : 'Šta želiš da uradiš? Postupak i komunikacija sa tornjem'}
                  </span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-[#0B3B60]" />
              </button>
            </section>

            {/* Daily FOD walk */}
            <section className={`border-b ${fodToday ? 'border-[#BBF7D0] bg-[#F0FDF4]' : 'border-[#FED7AA] bg-[#FFF7ED]'}`}>
              <button
                type="button"
                data-fod-link
                onClick={() => handleLaunchMission('fod')}
                className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-3.5 text-left transition active:opacity-80 sm:px-6"
              >
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${fodToday ? 'bg-[#15803D]' : 'bg-[#C2410C]'}`}>
                  {fodToday ? <CheckCircle2 className="h-5 w-5" /> : <ScanSearch className="h-5 w-5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base leading-snug font-bold text-[#0E2439]">
                    {fodToday
                      ? lang === 'en' ? 'Today’s FOD walk is done' : 'Današnji FOD obilazak je urađen'
                      : lang === 'en' ? 'Do today’s FOD walk' : 'Uradi današnji FOD obilazak'}
                  </span>
                  <span className="block text-xs text-[#334155]">
                    {lang === 'en' ? 'One minute: find what does not belong on the stand.' : 'Jedan minut: nađi šta ne pripada na poziciji.'}
                    {fodMonth > 0 && ` ${lang === 'en' ? `This month: ${fodMonth}.` : `Ovog mjeseca: ${fodMonth}.`}`}
                  </span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-[#0B3B60]" />
              </button>
            </section>

            {/* Radio practice */}
            <section className="border-b border-[#BFDBFE] bg-[#EFF6FF]">
              <button
                type="button"
                data-radio-link
                onClick={() => {
                  apronAudio.playClick();
                  setTab('radio');
                  window.scrollTo({ top: 0 });
                }}
                className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-3.5 text-left transition active:bg-[#DBEAFE] sm:px-6"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B3B60] text-white">
                  <Mic className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base leading-snug font-bold text-[#0E2439]">
                    {lang === 'en' ? 'Practise talking to the tower' : 'Vježbaj razgovor sa tornjem'}
                  </span>
                  <span className="block text-xs text-[#334155]">
                    {lang === 'en' ? 'Speak into the microphone and get your call checked' : 'Izgovori poruku u mikrofon i dobij ocjenu'}
                  </span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-[#0B3B60]" />
              </button>
            </section>

            {/* Quick Live 3D Weather & Parking Angle Control Strip */}
            <section className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                    {t.weather.label}
                  </span>
                  <div className="flex items-center gap-1">
                    {WEATHER_OPTIONS.map((w) => {
                      const Icon = w.icon;
                      const active = progress.weatherMode === w.id;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => handleChangeWeather(w.id)}
                          aria-pressed={active}
                          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold whitespace-nowrap transition active:scale-[0.97] ${
                            active
                              ? 'bg-[#0B3B60] text-white'
                              : 'border border-[#CBD5E1] bg-white text-[#334155]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{t.weather.options[w.id]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                    <Plane className="h-3.5 w-3.5 shrink-0" />
                    {t.parking.label}
                  </span>
                  <div className="flex items-center gap-1">
                    {PARKING_MODES.map((pm) => {
                      const active = progress.parkingMode === pm;
                      return (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => handleChangeParkingMode(pm)}
                          aria-pressed={active}
                          title={t.parking.shortHint[pm]}
                          className={`min-h-[40px] shrink-0 rounded-xl px-3 text-xs font-semibold whitespace-nowrap transition active:scale-[0.97] ${
                            active
                              ? 'bg-[#0B3B60] text-white'
                              : 'border border-[#CBD5E1] bg-white text-[#334155]'
                          }`}
                        >
                          {t.parking.options[pm]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Full-Width Quantitative Key Rules Strip */}
            <section className="border-b border-[#E2E8F0] bg-white">
              <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[#F1F5F9] sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
                <div className="p-4 sm:p-5">
                  <div className="font-mono-num text-2xl font-bold text-[#0B3B60]">
                    {lang === 'en' ? '4.5 m' : '4,5 m'}
                  </div>
                  <div className="mt-0.5 text-xs text-[#475569]">{t.kpi.sepLabel}</div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono-num text-2xl font-bold text-[#0B3B60]">33–36 m</div>
                  <div className="mt-0.5 text-xs text-[#475569]">{t.kpi.marshalLabel}</div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono-num text-2xl font-bold text-[#0B3B60]">
                    {lang === 'en' ? 'Std 1–3' : 'Poz. 1–3'}
                  </div>
                  <div className="mt-0.5 text-xs text-[#475569]">{t.kpi.arrivalLabel}</div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono-num text-2xl font-bold text-[#0B3B60]">&lt; 20 m</div>
                  <div className="mt-0.5 text-xs text-[#475569]">{t.kpi.gaLabel}</div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono-num text-2xl font-bold text-[#C2410C]">0–60 m</div>
                  <div className="mt-0.5 text-xs text-[#475569]">{t.kpi.blastLabel}</div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono-num text-2xl font-bold text-[#B91C1C]">
                    {lang === 'en' ? 'Stand 7' : 'Poz. 7'}
                  </div>
                  <div className="mt-0.5 text-xs text-[#475569]">{t.kpi.engineTestLabel}</div>
                </div>
              </div>
            </section>

            {/* Mission Selector Grid */}
            <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-2xl font-bold text-[#0E2439] sm:text-3xl">
                  {t.home.chooseMission}
                </h2>
                <span className="font-mono-num text-xs font-semibold text-[#475569]">
                  {t.home.completedOf(Math.min(completedCount, MISSIONS.length - 1), MISSIONS.length - 1)}
                </span>
              </div>

              <p className="mt-3 mb-1.5 text-xs font-semibold text-[#475569]">
                {lang === 'en' ? 'Your role on the apron' : 'Tvoja uloga na platformi'}
              </p>
              <RolePicker language={lang} role={progress.role} onRole={(role) => setProgress((prev) => ({ ...prev, role }))} />

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {MISSIONS.filter((m) => !roleMissions || roleMissions.includes(m.id)).map((m) => {
                  const done = progress.completedMissions[m.id];
                  const copy = getMissionCopy(m, lang);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleLaunchMission(m.id)}
                      className="flex min-h-[112px] flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left transition active:scale-[0.98]"
                    >
                      <div className="flex w-full items-start justify-between gap-3">
                        <div>
                          <div className="font-mono-num text-xs font-semibold text-[#64748B]">
                            {m.number} · {copy.badgeText}
                          </div>
                          <h3 className="mt-1 text-base font-bold text-[#0E2439]">{copy.title}</h3>
                        </div>
                        {done && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" />}
                      </div>
                      <div className="mt-3 flex w-full items-center justify-between gap-2 text-xs text-[#475569]">
                        <span className="truncate">{copy.subtitle}</span>
                        <span className="shrink-0 font-semibold text-[#0B3B60]">
                          {done ? `${done.score} ${t.home.pointsSuffix}` : t.home.launchMission}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Purpose Summary */}
            <section className="mx-auto mt-8 max-w-7xl px-4 sm:px-6">
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
                <h2 className="font-display text-2xl font-bold text-[#0E2439]">
                  {t.home.purposeTitle}
                </h2>
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#334155]">
                  {t.home.purposeBodyBefore} <strong>PRO.</strong> {t.home.purposeBodyMid} <strong>PRO.03.07</strong> {t.home.purposeBodyAfter}
                </p>
              </div>
            </section>
          </div>
        )}

        {tab === 'game' && (
          <GameView
            initialMissionId={selectedMissionId}
            completedMissions={progress.completedMissions}
            soundEnabled={progress.soundEnabled}
            lightingMode={progress.lightingMode}
            weatherMode={progress.weatherMode}
            parkingMode={progress.parkingMode}
            language={lang}
            onToggleSound={toggleSound}
            onToggleLighting={toggleLighting}
            onChangeWeather={handleChangeWeather}
            onChangeParkingMode={handleChangeParkingMode}
            onCompleteMission={handleCompleteMission}
            onFodWalk={handleFodWalk}
          />
        )}

        {tab === 'radio' && (
          <RadioView
            language={lang}
            onRecord={(record) => setProgress((prev) => ({ ...prev, records: [record, ...prev.records].slice(0, 500) }))}
          />
        )}

        {tab === 'guide' && <GuideView language={lang} />}

        {tab === 'quiz' && (
          <QuizView
            progress={progress}
            language={lang}
            onSaveQuizScore={handleSaveQuizScore}
            onRole={(role) => setProgress((prev) => ({ ...prev, role }))}
            onReview={(review) => setProgress((prev) => ({ ...prev, review }))}
            onRecord={(record) => setProgress((prev) => ({ ...prev, records: [record, ...prev.records].slice(0, 500) }))}
            onCompleteDaily={handleCompleteDaily}
            onAwardPracticePoints={handleAwardPracticePoints}
            onResetAll={handleResetAll}
            onLaunchMission={handleLaunchMission}
            onOpenNotificationSettings={() => setNotifModalOpen(true)}
            notificationsEnabled={notifPrefs.dailyChallengeEnabled}
          />
        )}

        {tab === 'help' && (
          <HelpView
            language={lang}
            onNavigateTab={(target) => {
              stopSpeech();
              setTab(target);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onLaunchMission={handleLaunchMission}
          />
        )}

        {tab === 'info' && <InfoView language={lang} />}
      </main>

      {stormOpen && (
        <StormSheet
          language={lang}
          onClose={closeStorm}
          onPractice={() => {
            setStormOpen(false);
            handleLaunchMission('storm');
          }}
        />
      )}
      {guideOpen && <QuickGuideSheet language={lang} onClose={() => setGuideOpen(false)} />}

      {/* Fixed Mobile-First Bottom Tab Bar (6 tabs, >= 44px targets, safe area) */}
      <nav
        aria-label={t.nav.ariaLabel}
        className="pb-safe fixed right-0 bottom-0 left-0 z-40 border-t border-[#0B3B60]/12 bg-white"
      >
        <div className="mx-auto grid h-[60px] max-w-2xl grid-cols-7 items-center">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  apronAudio.playClick();
                  stopSpeech();
                  setTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-semibold transition active:scale-[0.96] sm:text-[11px] ${
                  active ? 'text-[#0B3B60]' : 'text-[#64748B]'
                }`}
              >
                {active && (
                  <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-[#0B3B60]" />
                )}
                <Icon className="h-[19px] w-[19px] shrink-0" />
                <span className="max-w-full truncate whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Non-blocking Web Push Mirror Toasts */}
      <NotificationToastHost
        language={lang}
        onNavigateTab={(target) => {
          stopSpeech();
          setTab(target);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Notification Preferences & Live Alert Test Modal */}
      <NotificationSettingsModal
        open={notifModalOpen}
        onClose={() => setNotifModalOpen(false)}
        prefs={notifPrefs}
        onUpdatePrefs={setNotifPrefs}
        language={lang}
        currentWeather={progress.weatherMode}
        dailyScenarioTitle={dailyCopy.title}
        activeStreak={activeDailyStreak}
      />
    </div>
  );
}
