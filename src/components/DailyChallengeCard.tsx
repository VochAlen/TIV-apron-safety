import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  CheckCircle2,
  Flame,
  Shuffle,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  calculateStreakBonus,
  DailyScenario,
  getDailyScenario,
  getLocalDateKey,
  getRandomScenario,
  getScenarioCopy,
  getYesterdayKey,
} from '../data/dailyScenarios';
import { apronAudio } from '../utils/audio';
import {
  AppLang,
  DailyChallengeState,
  getActiveDailyStreak,
} from '../utils/progressStore';
import { shuffle } from '../game/types';
import { SpeakButton } from './SpeakButton';

interface DailyChallengeCardProps {
  dailyState: DailyChallengeState;
  language: AppLang;
  onCompleteDaily: (payload: {
    dateKey: string;
    scenarioId: string;
    correct: boolean;
    basePoints: number;
    streakBonus: number;
    newStreak: number;
  }) => void;
  onAwardPracticePoints: (points: number) => void;
  onLaunchMission: (missionId: string) => void;
  onOpenNotificationSettings?: () => void;
  notificationsEnabled?: boolean;
}

export const DailyChallengeCard: React.FC<DailyChallengeCardProps> = ({
  dailyState,
  language,
  onCompleteDaily,
  onAwardPracticePoints,
  onLaunchMission,
  onOpenNotificationSettings,
  notificationsEnabled,
}) => {
  const isEn = language === 'en';
  const todayKey = useMemo(() => getLocalDateKey(), []);
  const yesterdayKey = useMemo(() => getYesterdayKey(todayKey), [todayKey]);
  const dailyScenario = useMemo(() => getDailyScenario(todayKey), [todayKey]);

  const alreadyDoneToday = dailyState.lastCompletedDate === todayKey;
  const activeStreak = getActiveDailyStreak(dailyState, todayKey, yesterdayKey);

  const [mode, setMode] = useState<'daily' | 'random'>('daily');
  const [randomScenario, setRandomScenario] = useState<DailyScenario | null>(null);
  const [reviewingDaily, setReviewingDaily] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [lastPracticeAward, setLastPracticeAward] = useState<number | null>(null);

  const activeScenario =
    mode === 'random' && randomScenario ? randomScenario : dailyScenario;
  const copy = getScenarioCopy(activeScenario, language);

  // Answers appear in a different order every time
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const order = useMemo(() => shuffle(copy.options.map((_, i) => i)), [activeScenario.id]);

  const handleChoose = (idx: number) => {
    if (selectedIdx !== null) return;
    setSelectedIdx(idx);
    const isCorrect = idx === activeScenario.correctIndex;

    if (mode === 'daily' && !alreadyDoneToday) {
      if (isCorrect) {
        apronAudio.playSuccess();
        const nextStreak =
          dailyState.lastCompletedDate === yesterdayKey ? dailyState.currentStreak + 1 : 1;
        const streakBonus = calculateStreakBonus(nextStreak);
        onCompleteDaily({
          dateKey: todayKey,
          scenarioId: activeScenario.id,
          correct: true,
          basePoints: activeScenario.basePoints,
          streakBonus,
          newStreak: nextStreak,
        });
      } else {
        apronAudio.playWarning();
        // Participation reward (+10) without advancing streak
        onCompleteDaily({
          dateKey: todayKey,
          scenarioId: activeScenario.id,
          correct: false,
          basePoints: 10,
          streakBonus: 0,
          newStreak: activeStreak,
        });
      }
      return;
    }

    // Random practice mode
    if (isCorrect) {
      apronAudio.playSuccess();
      const reward = 15;
      setLastPracticeAward(reward);
      onAwardPracticePoints(reward);
    } else {
      apronAudio.playWarning();
      setLastPracticeAward(0);
    }
  };

  const startRandomScenario = () => {
    apronAudio.playClick();
    const next = getRandomScenario(activeScenario.id);
    setRandomScenario(next);
    setMode('random');
    setSelectedIdx(null);
    setLastPracticeAward(null);
    setReviewingDaily(false);
  };

  const returnToDaily = () => {
    apronAudio.playClick();
    setMode('daily');
    setSelectedIdx(null);
    setLastPracticeAward(null);
    setReviewingDaily(false);
  };

  const showCompletedBanner = mode === 'daily' && alreadyDoneToday && !reviewingDaily && selectedIdx === null;

  const projectedStreak =
    dailyState.lastCompletedDate === yesterdayKey ? dailyState.currentStreak + 1 : 1;
  const projectedBonus = calculateStreakBonus(projectedStreak);

  return (
    <section
      aria-label={isEn ? 'Daily safety scenario challenge' : 'Dnevni bezbjednosni izazov'}
      className="mt-5 overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white"
    >
      {/* Top aviation-navy header strip */}
      <div className="bg-gradient-to-r from-[#0B2338] to-[#0B3B60] px-4 py-3.5 text-white sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-medium text-[#BAE6FD]">
              <span>
                {mode === 'random'
                  ? isEn
                    ? 'Bonus Random Scenario'
                    : 'Nasumični bonus scenario'
                  : isEn
                    ? 'Daily Safety Challenge'
                    : 'Dnevni bezbjednosni izazov'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{todayKey}</span>
              <span aria-hidden="true">·</span>
              <span>{activeScenario.category}</span>
            </div>
            <h2 className="font-display mt-0.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
              {showCompletedBanner
                ? isEn
                  ? 'Today’s Challenge Completed'
                  : 'Današnji izazov je završen'
                : copy.title}
            </h2>
          </div>

          {/* Streak & Bonus Readout */}
          <div className="flex shrink-0 items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5">
              <Flame className="h-4 w-4 shrink-0 text-[#F5B400]" />
              <div className="leading-tight">
                <div className="font-mono-num text-sm font-bold text-white">
                  {activeStreak} {isEn ? (activeStreak === 1 ? 'day' : 'days') : activeStreak === 1 ? 'dan' : 'dana'}
                </div>
                <div className="text-[10px] text-[#CBD5E1]">
                  {isEn ? `Best ${dailyState.longestStreak}` : `Rekord ${dailyState.longestStreak}`}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5">
              <Trophy className="h-4 w-4 shrink-0 text-[#F5B400]" />
              <div className="leading-tight">
                <div className="font-mono-num text-sm font-bold text-white">
                  {dailyState.bonusPoints}
                </div>
                <div className="text-[10px] text-[#CBD5E1]">
                  {isEn ? 'Bonus pts' : 'Bonus bod.'}
                </div>
              </div>
            </div>
            {onOpenNotificationSettings && (
              <button
                type="button"
                onClick={() => {
                  apronAudio.playClick();
                  onOpenNotificationSettings();
                }}
                aria-label={isEn ? 'Daily challenge reminder settings' : 'Podešavanje podsjetnika'}
                className={`flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition active:scale-[0.97] ${
                  notificationsEnabled
                    ? 'border-[#F5B400] bg-[#F5B400] text-[#0E2439]'
                    : 'border-white/30 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Bell className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {notificationsEnabled
                    ? isEn
                      ? 'Alerts ON'
                      : 'Podsjetnik ON'
                    : isEn
                      ? 'Remind me'
                      : 'Podsjetnik'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 sm:p-5">
        {showCompletedBanner ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              {dailyState.lastCompletedCorrect ? (
                <CalendarCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#15803D]" />
              ) : (
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-[#B45309]" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#0E2439]">
                  {dailyState.lastCompletedCorrect
                    ? isEn
                      ? `Correct! You earned +${dailyState.lastEarnedPoints} pts today`
                      : `Tačno! Osvojili ste +${dailyState.lastEarnedPoints} bodova danas`
                    : isEn
                      ? `Completed today (+${dailyState.lastEarnedPoints} study pts)`
                      : `Završeno danas (+${dailyState.lastEarnedPoints} bodova za učenje)`}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                  {dailyState.lastCompletedCorrect
                    ? isEn
                      ? `Includes +${dailyState.lastStreakBonus} streak bonus. Come back tomorrow to keep your streak alive, or keep practicing with a random scenario (+15 pts each).`
                      : `Uključuje +${dailyState.lastStreakBonus} bonus bodova za niz. Vratite se sutra da nastavite niz ili vježbajte uz nasumični scenario (+15 bod. po tačnom odgovoru).`
                    : isEn
                      ? 'Review today’s rule below or launch a random scenario to practice (+15 pts per correct answer).'
                      : 'Pregledajte današnje pravilo ili pokrenite nasumični scenario za dodatnu vježbu (+15 bod. po tačnom odgovoru).'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={startRandomScenario}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white whitespace-nowrap transition active:scale-[0.98]"
              >
                <Shuffle className="h-4 w-4 shrink-0" />
                <span>{isEn ? 'Random scenario (+15 pts)' : 'Nasumični scenario (+15 bod.)'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  apronAudio.playClick();
                  setReviewingDaily(true);
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#0B3B60] whitespace-nowrap transition active:scale-[0.98]"
              >
                <span>{isEn ? 'Review today’s scenario' : 'Pregledaj današnji scenario'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  apronAudio.playClick();
                  onLaunchMission(dailyScenario.relatedMissionId);
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 text-xs font-semibold text-[#334155] whitespace-nowrap transition active:scale-[0.98]"
              >
                <span>{isEn ? 'Practice in 3D' : 'Vježbaj u 3D'}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Reward & Context Metadata Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold text-[#0E2439]">{copy.conditionLabel}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {activeScenario.difficulty === 'critical'
                    ? isEn
                      ? 'Critical scenario'
                      : 'Kritični scenario'
                    : isEn
                      ? 'Standard scenario'
                      : 'Standardni scenario'}
                </span>
              </div>
              <span className="font-mono-num font-semibold text-[#B45309]">
                {mode === 'random'
                  ? isEn
                    ? 'Reward: +15 pts'
                    : 'Nagrada: +15 bod.'
                  : alreadyDoneToday
                    ? isEn
                      ? 'Daily review'
                      : 'Pregled'
                    : isEn
                      ? `Reward: +${activeScenario.basePoints} + ${projectedBonus} streak`
                      : `Nagrada: +${activeScenario.basePoints} + ${projectedBonus} niz`}
              </span>
            </div>

            {/* Scenario Briefing */}
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="flex items-start justify-between gap-2.5">
                <p className="text-sm leading-relaxed text-[#1E293B]">{copy.situation}</p>
                <SpeakButton
                  id={`daily_sit_${activeScenario.id}`}
                  text={`${copy.title}. ${copy.situation} ${copy.question} ${order.map((k) => copy.options[k]).map((o, i) => `${i + 1}: ${o}.`)
                    .join(' ')}`}
                  compact
                  label={isEn ? 'Read scenario' : 'Pročitaj scenario'}
                  lang={language}
                />
              </div>
            </div>

            <h3 className="text-base font-bold leading-snug text-[#0E2439]">{copy.question}</h3>

            {/* Answer options */}
            <div className="space-y-2">
              {order.map((idx) => {
                const opt = copy.options[idx];
                const isChosen = selectedIdx === idx;
                const isCorrect = idx === activeScenario.correctIndex;
                let cls = 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E2439] hover:border-[#0B3B60]/40';
                if (selectedIdx !== null) {
                  if (isCorrect) cls = 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]';
                  else if (isChosen) cls = 'border-[#DC2626] bg-[#FEE2E2] text-[#7F1D1D]';
                  else cls = 'border-[#E2E8F0] bg-white text-[#64748B]';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={selectedIdx !== null}
                    onClick={() => handleChoose(idx)}
                    className={`flex min-h-[48px] w-full items-center gap-2.5 rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition active:scale-[0.98] ${cls}`}
                  >
                    {selectedIdx !== null && isCorrect && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                    )}
                    {selectedIdx !== null && isChosen && !isCorrect && (
                      <XCircle className="h-4 w-4 shrink-0 text-[#DC2626]" />
                    )}
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            {/* Post-answer Feedback + Extra Reward + Actions */}
            {selectedIdx !== null && (
              <div className="space-y-3 border-t border-[#E2E8F0] pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                  <span
                    className={
                      selectedIdx === activeScenario.correctIndex
                        ? 'text-[#15803D]'
                        : 'text-[#B91C1C]'
                    }
                  >
                    {selectedIdx === activeScenario.correctIndex
                      ? mode === 'random'
                        ? isEn
                          ? `Correct! +${lastPracticeAward ?? 15} bonus points awarded`
                          : `Tačno! Dodijeljeno +${lastPracticeAward ?? 15} bonus bodova`
                        : isEn
                          ? `Correct! +${dailyState.lastEarnedPoints} pts (${activeScenario.basePoints} base + ${dailyState.lastStreakBonus} streak)`
                          : `Tačno! +${dailyState.lastEarnedPoints} bod. (${activeScenario.basePoints} bazno + ${dailyState.lastStreakBonus} za niz)`
                      : mode === 'random'
                        ? isEn
                          ? 'Not quite — review the procedure rule below.'
                          : 'Nije tačno — pogledajte pravilo iz procedure ispod.'
                        : isEn
                          ? 'Not quite — +10 study pts earned. Review the rule below.'
                          : 'Nije tačno — +10 bodova za učenje. Pogledajte pravilo ispod.'}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2 rounded-xl bg-[#F1F5F9] p-3">
                  <p className="text-xs leading-relaxed text-[#334155]">{copy.explanation}</p>
                  <SpeakButton
                    id={`daily_exp_${activeScenario.id}`}
                    text={copy.explanation}
                    compact
                    label={tReadLabel(isEn)}
                    lang={language}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={startRandomScenario}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white whitespace-nowrap transition active:scale-[0.98]"
                  >
                    <Shuffle className="h-4 w-4 shrink-0" />
                    <span>
                      {isEn ? 'Next random scenario (+15 pts)' : 'Novi nasumični scenario (+15 bod.)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      apronAudio.playClick();
                      onLaunchMission(activeScenario.relatedMissionId);
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#0B3B60] whitespace-nowrap transition active:scale-[0.98]"
                  >
                    <span>{isEn ? 'Practice in 3D' : 'Vježbaj u 3D'}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </button>
                  {mode === 'random' && (
                    <button
                      type="button"
                      onClick={returnToDaily}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#475569] whitespace-nowrap transition active:scale-[0.98]"
                    >
                      {isEn ? 'Back to daily' : 'Nazad na dnevni'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Quick shuffle / back affordance when reviewing daily */}
            {selectedIdx === null && (mode === 'random' || reviewingDaily) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={returnToDaily}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#475569] whitespace-nowrap transition active:scale-[0.98]"
                >
                  {isEn ? 'Back to daily summary' : 'Nazad na dnevni pregled'}
                </button>
                {reviewingDaily && (
                  <button
                    type="button"
                    onClick={startRandomScenario}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0B3B60] whitespace-nowrap transition active:scale-[0.98]"
                  >
                    <Shuffle className="h-3.5 w-3.5 shrink-0" />
                    <span>{isEn ? 'Random scenario' : 'Nasumični scenario'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

function tReadLabel(isEn: boolean) {
  return isEn ? 'Read explanation' : 'Pročitaj objašnjenje';
}
