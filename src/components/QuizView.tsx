import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Flame, RotateCcw, Trash2 } from 'lucide-react';
import { getLocalDateKey, getYesterdayKey } from '../data/dailyScenarios';
import { MISSIONS } from '../data/procedureData';
import { getQuizQuestions } from '../data/procedureDataEn';
import { apronAudio } from '../utils/audio';
import { getMissionCopy, UI_TEXT } from '../utils/i18n';
import { AppLang, getActiveDailyStreak, StoredProgress } from '../utils/progressStore';
import { DailyChallengeCard } from './DailyChallengeCard';
import { SpeakButton } from './SpeakButton';

interface QuizViewProps {
  progress: StoredProgress;
  language: AppLang;
  onSaveQuizScore: (score: number, total: number) => void;
  onCompleteDaily: (payload: {
    dateKey: string;
    scenarioId: string;
    correct: boolean;
    basePoints: number;
    streakBonus: number;
    newStreak: number;
  }) => void;
  onAwardPracticePoints: (points: number) => void;
  onResetAll: () => void;
  onLaunchMission: (missionId: string) => void;
  onOpenNotificationSettings?: () => void;
  notificationsEnabled?: boolean;
}

export const QuizView: React.FC<QuizViewProps> = ({
  progress,
  language,
  onSaveQuizScore,
  onCompleteDaily,
  onAwardPracticePoints,
  onResetAll,
  onLaunchMission,
  onOpenNotificationSettings,
  notificationsEnabled,
}) => {
  const t = UI_TEXT[language];
  const quizQuestions = getQuizQuestions(language);
  const todayKey = useMemo(() => getLocalDateKey(), []);
  const yesterdayKey = useMemo(() => getYesterdayKey(todayKey), [todayKey]);
  const activeStreak = getActiveDailyStreak(progress.dailyChallenge, todayKey, yesterdayKey);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);

  // Brief skeleton loading state for polished transition
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 260);
    return () => window.clearTimeout(timer);
  }, []);

  const currentQ = quizQuestions[step];
  const completedCount = Object.keys(progress.completedMissions).length;

  const choose = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    if (idx === currentQ.correctIndex) {
      apronAudio.playSuccess();
      setCorrectCount((c) => c + 1);
    } else {
      apronAudio.playWarning();
    }
  };

  const next = () => {
    apronAudio.playClick();
    if (step + 1 < quizQuestions.length) {
      setStep(step + 1);
      setSelected(null);
    } else {
      setFinished(true);
      onSaveQuizScore(correctCount, quizQuestions.length);
    }
  };

  const restartQuiz = () => {
    apronAudio.playClick();
    setStep(0);
    setSelected(null);
    setCorrectCount(0);
    setFinished(false);
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-6">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-[#DCE4EC]" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="h-24 animate-pulse rounded-2xl bg-[#DCE4EC]" />
          <div className="h-24 animate-pulse rounded-2xl bg-[#DCE4EC]" />
          <div className="hidden h-24 animate-pulse rounded-2xl bg-[#DCE4EC] sm:block" />
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-[#DCE4EC]" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-5 pb-24">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#0E2439]">
        {t.quiz.title}
      </h1>
      <p className="mt-1 text-xs text-[#475569]">{t.quiz.subtitle}</p>

      {/* Summary metrics */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs text-[#64748B]">{t.quiz.doneMissions}</div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#0B3B60]">
            {completedCount}/{MISSIONS.length - 1}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs text-[#64748B]">{t.quiz.bestScore}</div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#15803D]">
            {progress.bestQuizScore !== null ? `${progress.bestQuizScore}/${quizQuestions.length}` : '—'}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs text-[#64748B]">{t.quiz.attempts}</div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#0E2439]">
            {progress.totalQuizAttempts}
          </div>
        </div>
        <div className="rounded-2xl border border-[#F5B400]/45 bg-[#FFFBEB] p-4">
          <div className="flex items-center gap-1 text-xs font-medium text-[#92400E]">
            <Flame className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
            <span>{language === 'en' ? 'Streak · Bonus' : 'Niz · Bonus'}</span>
          </div>
          <div className="font-mono-num mt-1 text-2xl font-bold text-[#92400E]">
            {activeStreak}d · {progress.dailyChallenge.bonusPoints}
          </div>
        </div>
      </div>

      {/* Daily Random Airport Safety Scenario Challenge */}
      <DailyChallengeCard
        key={resetVersion}
        dailyState={progress.dailyChallenge}
        language={language}
        onCompleteDaily={onCompleteDaily}
        onAwardPracticePoints={onAwardPracticePoints}
        onLaunchMission={onLaunchMission}
        onOpenNotificationSettings={onOpenNotificationSettings}
        notificationsEnabled={notificationsEnabled}
      />

      {/* Interactive Quiz Card */}
      <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-5">
        {!finished ? (
          <>
            <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
              <span>{t.quiz.questionOf(step + 1, quizQuestions.length)}</span>
              <span className="font-mono-num">{t.quiz.correctCount(correctCount)}</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="h-full bg-[#0B3B60] transition-all duration-300"
                style={{ width: `${((step + (selected !== null ? 1 : 0)) / quizQuestions.length) * 100}%` }}
              />
            </div>

            <div className="mt-4 flex items-start justify-between gap-2.5">
              <h2 className="text-base font-bold leading-snug text-[#0E2439]">
                {currentQ.question}
              </h2>
              <SpeakButton
                id={`quiz_q_${currentQ.id}`}
                text={`${currentQ.question} ${currentQ.options.map((o, i) => `${i + 1}: ${o}.`).join(' ')}`}
                compact
                label={t.quiz.readQuestion}
                lang={language}
              />
            </div>

            <div className="mt-4 space-y-2.5">
              {currentQ.options.map((opt, idx) => {
                const isChosen = selected === idx;
                const isCorrect = idx === currentQ.correctIndex;
                let cls = 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0E2439]';
                if (selected !== null) {
                  if (isCorrect) cls = 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]';
                  else if (isChosen) cls = 'border-[#DC2626] bg-[#FEE2E2] text-[#7F1D1D]';
                  else cls = 'border-[#E2E8F0] bg-white text-[#64748B]';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => choose(idx)}
                    className={`flex min-h-[48px] w-full items-center rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition active:scale-[0.98] ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className="mt-4 space-y-3">
                <div className="flex items-start justify-between gap-2 rounded-xl bg-[#F1F5F9] p-3">
                  <p className="text-xs leading-relaxed text-[#334155]">
                    {currentQ.explanation}
                  </p>
                  <SpeakButton
                    id={`quiz_exp_${currentQ.id}`}
                    text={currentQ.explanation}
                    compact
                    label={t.quiz.readExplanation}
                    lang={language}
                  />
                </div>
                <button
                  type="button"
                  onClick={next}
                  className="min-h-[48px] w-full rounded-xl bg-[#0B3B60] text-sm font-semibold text-white active:scale-[0.98]"
                >
                  {step + 1 < quizQuestions.length ? t.quiz.nextQuestion : t.quiz.showResults}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center py-4 text-center">
            <Award className="h-12 w-12 text-[#0B3B60]" />
            <h2 className="font-display mt-3 text-3xl font-bold text-[#0E2439]">
              {t.quiz.resultTitle(correctCount, quizQuestions.length)}
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-[#475569]">
              {correctCount >= Math.ceil(quizQuestions.length * 0.65)
                ? t.quiz.resultGood
                : t.quiz.resultReview}
            </p>
            <button
              type="button"
              onClick={restartQuiz}
              className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0B3B60] px-6 text-sm font-semibold text-white active:scale-[0.98]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.quiz.retryQuiz}</span>
            </button>
          </div>
        )}
      </div>

      {/* Mission Completion Checklist */}
      <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xl font-bold text-[#0E2439]">{t.quiz.missionStatus}</h3>
          {completedCount > 0 ||
          progress.totalQuizAttempts > 0 ||
          progress.dailyChallenge.totalCompleted > 0 ||
          progress.dailyChallenge.bonusPoints > 0 ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#B91C1C] active:scale-[0.98]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t.quiz.reset}</span>
            </button>
          ) : null}
        </div>
        <div className="mt-3 divide-y divide-[#F1F5F9]">
          {MISSIONS.slice(0, -1).map((m) => {
            const done = progress.completedMissions[m.id];
            const copy = getMissionCopy(m, language);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onLaunchMission(m.id)}
                className="flex min-h-[56px] w-full items-center justify-between gap-3 py-2 text-left transition active:scale-[0.99]"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#0E2439]">
                    {m.number}. {copy.title}
                  </div>
                  <div className="text-xs text-[#64748B] truncate">{copy.subtitle}</div>
                </div>
                {done ? (
                  <span className="flex shrink-0 items-center gap-1 font-mono-num text-xs font-semibold text-[#15803D]">
                    <CheckCircle2 className="h-4 w-4" />
                    {done.score}
                  </span>
                ) : (
                  <span className="shrink-0 text-xs font-semibold text-[#0B3B60]">{t.quiz.playArrow}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Bottom Sheet Reset Confirmation */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E2439]/60 sm:items-center sm:p-4">
          <div className="animate-sheet-up w-full max-w-sm rounded-t-3xl bg-white p-6 pb-8 shadow-2xl sm:rounded-2xl pb-safe">
            <h3 className="font-display text-2xl font-bold text-[#0E2439]">{t.quiz.resetTitle}</h3>
            <p className="mt-2 text-sm text-[#475569]">{t.quiz.resetBody}</p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[48px] rounded-xl bg-[#F1F5F9] text-sm font-semibold text-[#0E2439] active:scale-[0.98]"
              >
                {t.quiz.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                  setResetVersion((v) => v + 1);
                  restartQuiz();
                }}
                className="min-h-[48px] rounded-xl bg-[#DC2626] text-sm font-semibold text-white active:scale-[0.98]"
              >
                {t.quiz.confirmDelete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
