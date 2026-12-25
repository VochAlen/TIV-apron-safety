import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Timer } from 'lucide-react';
import { MISSION_BUILDERS, MISSION_TIME } from '../../game/missions';
import { type Consequence, PASS_PERCENT, type PermitCard, pick, Round, ScenePatch, shuffle } from '../../game/types';
import { apronAudio } from '../../utils/audio';
import type { AppLang } from '../../utils/progressStore';
import { stopSpeech } from '../../utils/tts';
import { SpeakButton } from '../SpeakButton';

export interface MissionProps {
  missionId: string;
  language: AppLang;
  setScene: (patch: ScenePatch) => void;
  /** Lets the 3D view forward a tapped object to the active question. */
  registerClick: (fn: ((tag: string) => void) | null) => void;
  onPassed: (missionId: string, score: number) => void;
  onNext?: () => void;
  onScroll?: () => void;
}

interface Mistake {
  prompt: string;
  why: string;
  ref: string;
}

/** Final screen shared by all scored missions. */
export const ResultCard: React.FC<{
  language: AppLang;
  correct: number;
  total: number;
  mistakes: Mistake[];
  timedOut?: boolean;
  onRetry: () => void;
  onNext?: () => void;
}> = ({ language, correct, total, mistakes, timedOut, onRetry, onNext }) => {
  const isEn = language === 'en';
  const pct = Math.round((correct / total) * 100);
  const passed = pct >= PASS_PERCENT;
  return (
    <div>
      <p className={`text-base font-bold ${passed ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
        {passed ? (isEn ? 'Mission passed' : 'Misija položena') : isEn ? 'Mission not passed yet' : 'Misija još nije položena'}: {correct}/{total} ({pct}%)
      </p>
      <p className="mt-0.5 text-xs text-[#475569]">
        {timedOut ? (isEn ? 'Time ran out. ' : 'Vrijeme je isteklo. ') : ''}
        {isEn ? `Pass mark ${PASS_PERCENT}%. New questions on every attempt.` : `Prag je ${PASS_PERCENT}%. Svaki pokušaj donosi nova pitanja.`}
      </p>
      {mistakes.length > 0 && (
        <div className="mt-2.5 space-y-2">
          <p className="text-xs font-bold text-[#0E2439]">{isEn ? 'Review these rules' : 'Ponovi ova pravila'}</p>
          {mistakes.map((m, i) => (
            <div key={i} className="rounded-xl bg-[#FEF2F2] px-3 py-2 text-xs leading-relaxed text-[#7F1D1D]">
              <p className="font-semibold">{m.prompt}</p>
              <p className="mt-0.5">{m.why}</p>
              <p className="mt-0.5 text-[11px] font-semibold opacity-80">{m.ref}</p>
            </div>
          ))}
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={onRetry} className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#0B3B60] bg-white text-xs font-semibold text-[#0B3B60] active:scale-[0.98]">
          <RotateCcw className="h-4 w-4" />
          {isEn ? 'Try again' : 'Ponovi misiju'}
        </button>
        {onNext && (
          <button type="button" onClick={onNext} className="min-h-[46px] rounded-xl bg-[#0B3B60] text-xs font-semibold text-white active:scale-[0.98]">
            {isEn ? 'Next mission' : 'Sljedeća misija'}
          </button>
        )}
      </div>
    </div>
  );
};

const PermitView: React.FC<{ card: PermitCard; language: AppLang }> = ({ card, language }) => {
  const isEn = language === 'en';
  const now = new Date();
  const today = `${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  const rows: [string, string][] = [
    [isEn ? 'Wants to drive' : 'Hoće da vozi', pick(card.task, language)],
    [isEn ? 'Where' : 'Gdje', pick(card.area, language)],
    [isEn ? 'Driving licence' : 'Civilna vozačka', card.licence ? (isEn ? 'valid, with him' : 'važeća, kod njega') : isEn ? 'left at home' : 'ostala kod kuće'],
    ...(card.radio === undefined ? [] : [[isEn ? 'Radio' : 'Radio-stanica', card.radio ? (isEn ? 'channel 1 works' : 'kanal 1 radi') : isEn ? 'none, no escort' : 'nema je, bez pratnje'] as [string, string]]),
  ];
  return (
    <div data-permit className="mt-2 grid grid-cols-[auto_1fr] items-start gap-2.5 rounded-xl bg-[#F1F5F9] p-2">
      <div className="w-[104px] rounded-lg border border-[#CBD5E1] bg-white p-2 text-[#0E2439]">
        <p className="text-[10px] font-semibold text-[#475569]">{isEn ? 'ADP · exercise' : 'ADP · vježba'}</p>
        <p className={`mt-1 rounded px-1.5 py-0.5 text-center text-base font-bold ${card.cat === 1 ? 'bg-[#86EFAC]' : 'bg-[#FDBA74]'}`}>CAT {card.cat}</p>
        <p className="mt-1 text-center font-mono-num text-sm font-bold">{card.kind}</p>
        <p className="mt-1 text-[11px] leading-tight">{isEn ? 'Valid thru' : 'Važi do'} <strong className="font-mono-num">{card.validThru}</strong></p>
      </div>
      <dl className="grid min-w-0 grid-cols-2 content-start gap-x-2 gap-y-1 text-xs leading-tight">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[11px] text-[#475569]">{k}</dt>
            <dd className="font-semibold text-[#0E2439]">{v}</dd>
          </div>
        ))}
        <p className="col-span-2 text-[11px] text-[#475569]">{isEn ? 'Today' : 'Danas je'} <span className="font-mono-num">{today}</span></p>
      </dl>
    </div>
  );
};

/** Every playback gets its own number, which restarts the animation. */
const play = (c: Consequence): ScenePatch => (c.scene.crash ? { ...c.scene, crash: { ...c.scene.crash, run: Date.now() } } : c.scene);

export const RoundMission: React.FC<MissionProps> = ({ missionId, language, setScene, registerClick, onPassed, onNext, onScroll }) => {
  const isEn = language === 'en';
  const build = useCallback(
    () => MISSION_BUILDERS[missionId]().map((r) => ({ ...r, options: r.ordered ? r.options : shuffle(r.options) })),
    [missionId]
  );
  const [rounds, setRounds] = useState<Round[]>(build);
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const [result, setResult] = useState<boolean | null>(null);
  const [late, setLate] = useState(false);
  const [shown, setShown] = useState<Consequence | null>(null);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState<Round[]>([]);
  const [done, setDone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const totalTime = MISSION_TIME[missionId] ?? 0;
  const [left, setLeft] = useState(totalTime);
  const round = rounds[idx];
  const [roundLeft, setRoundLeft] = useState(round.seconds ?? 0);

  const answered = result !== null;

  useEffect(() => {
    setShown(null);
    setScene({ crash: undefined, ...round.scene });
    setRoundLeft(round.seconds ?? 0);
    onScroll?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const submit = useCallback(
    (ids: string[], expired = false) => {
      if (result !== null) return;
      const need = round.options.filter((o) => o.ok).map((o) => o.id);
      const ok = !expired && ids.length === need.length && need.every((n) => ids.includes(n));
      setResult(ok);
      setLate(expired);
      if (ok) {
        apronAudio.playSuccess();
        setCorrect((c) => c + 1);
      } else {
        apronAudio.playWarning();
        setWrong((w) => [...w, round]);
      }
      stopSpeech();
      const bad = ok ? undefined : round.fail?.(ids);
      setShown(bad ?? null);
      setScene({ ...round.after?.(ok), ...(bad ? play(bad) : {}) });
      onScroll?.();
    },
    [onScroll, result, round, setScene]
  );

  const toggle = useCallback(
    (id: string) => {
      if (result !== null) return;
      if (!round.multi) {
        submit([id]);
        return;
      }
      apronAudio.playClick();
      setChosen((prev) => {
        if (id === 'none') return prev.includes('none') ? [] : ['none'];
        const base = prev.filter((x) => x !== 'none');
        return base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
      });
    },
    [result, round, submit]
  );

  // Mirror the current selection into the 3D scene
  useEffect(() => {
    if (!round.multi || answered) return;
    setScene(round.clickPrefix === 'ga:' ? { gaSelectedBays: chosen } : { selectedIds: chosen });
  }, [answered, chosen, round, setScene]);

  useEffect(() => {
    registerClick((tag) => {
      const p = round.clickPrefix;
      const id = p && tag.startsWith(p) ? tag.slice(p.length) : tag.startsWith('obs:') ? tag.slice(4) : tag;
      if (round.multi || p) {
        if (round.options.some((o) => o.id === id)) toggle(id);
      }
    });
    return () => registerClick(null);
  }, [registerClick, round, toggle]);

  // Per-question timer
  useEffect(() => {
    if (!round.seconds || answered || done) return;
    if (roundLeft <= 0) {
      submit([], true);
      return;
    }
    const t = window.setTimeout(() => setRoundLeft((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [answered, done, round.seconds, roundLeft, submit]);

  // Whole-mission timer
  useEffect(() => {
    if (!totalTime || done) return;
    if (left <= 0) {
      setTimedOut(true);
      setDone(true);
      return;
    }
    const t = window.setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [done, left, totalTime]);

  const next = () => {
    apronAudio.playClick();
    stopSpeech();
    if (idx + 1 < rounds.length) {
      setIdx(idx + 1);
      setChosen([]);
      setResult(null);
      setLate(false);
      return;
    }
    setDone(true);
    const pct = Math.round((correct / rounds.length) * 100);
    if (pct >= PASS_PERCENT) onPassed(missionId, pct);
  };

  const retry = () => {
    apronAudio.playClick();
    setRounds(build());
    setIdx(0);
    setChosen([]);
    setResult(null);
    setLate(false);
    setCorrect(0);
    setWrong([]);
    setDone(false);
    setTimedOut(false);
    setLeft(totalTime);
  };

  const mistakes = useMemo(
    () => wrong.map((r) => ({ prompt: `${pick(r.title, language)}: ${pick(r.prompt, language)}`, why: pick(r.why, language), ref: r.ref })),
    [language, wrong]
  );

  if (done) {
    return <ResultCard language={language} correct={correct} total={rounds.length} mistakes={mistakes} timedOut={timedOut} onRetry={retry} onNext={onNext} />;
  }

  const compact = round.options.every((o) => pick(o.label, language).length <= 6);
  const spoken = answered
    ? `${result ? (isEn ? 'Correct.' : 'Tačno.') : isEn ? 'Incorrect.' : 'Nije tačno.'} ${pick(round.why, language)}`
    : `${pick(round.title, language)}. ${pick(round.prompt, language)} ${round.permit ? `CAT ${round.permit.cat}, ${round.permit.kind}, ${isEn ? 'valid thru' : 'važi do'} ${round.permit.validThru}. ${pick(round.permit.task, language)}, ${pick(round.permit.area, language)}. ` : ''}${round.options.map((o) => pick(o.label, language)).join('. ')}.`;
  const clock = round.seconds ? roundLeft : totalTime ? left : null;

  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#475569]">
        <span>
          {isEn ? 'Question' : 'Pitanje'} {idx + 1}/{rounds.length} · {isEn ? 'correct' : 'tačno'} {correct}
        </span>
        {clock !== null && (
          <span className={`inline-flex items-center gap-1 font-mono-num text-xs font-bold ${clock <= 10 ? 'text-[#B91C1C]' : 'text-[#0B3B60]'}`}>
            <Timer className="h-3.5 w-3.5" />
            {Math.floor(clock / 60)}:{String(clock % 60).padStart(2, '0')}
          </span>
        )}
      </div>
      <div className="mt-1 flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold leading-snug text-[#0E2439]">{pick(round.title, language)}</p>
          <p className="mt-0.5 text-[13px] leading-snug text-[#334155]">{pick(round.prompt, language)}</p>
        </div>
        <SpeakButton id={`round_${round.id}_${answered}`} text={spoken} compact lang={language} />
      </div>

      {shown && (
        <div data-consequence className="mt-2 rounded-xl border-2 border-[#DC2626] bg-white px-3 py-2.5">
          <p className="text-xs font-bold text-[#B91C1C]">{isEn ? 'What would happen' : 'Šta bi se desilo'}</p>
          <p className="mt-0.5 text-[13px] leading-snug text-[#0E2439]">{pick(shown.text, language)}</p>
          <p className="mt-1 text-xs font-semibold text-[#7F1D1D]">{isEn ? 'You report this at once to the ground handling shift supervisor.' : 'Ovo odmah prijavljuješ šefu smjene Službe zemaljskog opsluživanja.'}</p>
          {shown.scene.crash && (
            <button
              type="button"
              data-replay
              onClick={() => setScene(play(shown))}
              className="mt-1.5 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold text-[#0B3B60] underline underline-offset-4"
            >
              <RotateCcw className="h-4 w-4" />
              {isEn ? 'Watch again' : 'Pogledaj ponovo'}
            </button>
          )}
        </div>
      )}

      {round.permit && <PermitView card={round.permit} language={language} />}

      <div className={`mt-2.5 grid gap-2 ${compact ? 'grid-cols-4 sm:grid-cols-6' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {round.options.map((o) => {
          const sel = chosen.includes(o.id);
          let cls = sel ? 'border-[#0B3B60] bg-[#DBEAFE] text-[#0B3B60]' : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0E2439]';
          if (answered) {
            cls = o.ok
              ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
              : sel
              ? 'border-[#DC2626] bg-[#FEE2E2] text-[#7F1D1D]'
              : 'border-[#E2E8F0] bg-white text-[#64748B]';
          }
          return (
            <button
              key={o.id}
              type="button"
              data-opt={o.id}
              disabled={answered}
              aria-pressed={round.multi ? sel : undefined}
              onClick={() => {
                if (!round.multi) setChosen([o.id]);
                toggle(o.id);
              }}
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-[0.98] ${compact ? 'text-center' : 'text-left'} ${cls}`}
            >
              {pick(o.label, language)}
            </button>
          );
        })}
      </div>

      {round.multi && !answered && (
        <button
          type="button"
          disabled={chosen.length === 0}
          onClick={() => submit(chosen)}
          className="mt-2.5 min-h-[46px] w-full rounded-xl bg-[#0B3B60] text-xs font-bold text-white disabled:opacity-40 active:scale-[0.98]"
        >
          {isEn ? 'Confirm' : 'Potvrdi'}
        </button>
      )}

      {answered && (
        <>
          <div className={`mt-2.5 flex items-start gap-2 rounded-xl px-3 py-2 text-xs leading-relaxed ${result ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#FEE2E2] text-[#7F1D1D]'}`}>
            {result ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>
              <strong>
                {result ? (isEn ? 'Correct. ' : 'Tačno. ') : late ? (isEn ? 'Too late. ' : 'Prekasno. ') : isEn ? 'Incorrect. ' : 'Nije tačno. '}
              </strong>
              {pick(round.why, language)} <span className="font-semibold opacity-80">({round.ref})</span>
            </span>
          </div>
          <button type="button" data-next onClick={next} className="mt-2.5 min-h-[46px] w-full rounded-xl bg-[#0B3B60] text-xs font-bold text-white active:scale-[0.98]">
            {idx + 1 < rounds.length ? (isEn ? 'Next question' : 'Sljedeće pitanje') : isEn ? 'Show result' : 'Prikaži rezultat'}
          </button>
        </>
      )}
    </div>
  );
};
