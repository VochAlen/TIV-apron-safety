import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { type Actor, ACTORS, buildTeamwork, type TeamEvent } from '../../data/teamwork';
import { PASS_PERCENT, pick, type RoleId, shuffle } from '../../game/types';
import { apronAudio } from '../../utils/audio';
import { stopSpeech } from '../../utils/tts';
import { SpeakButton } from '../SpeakButton';
import { type MissionProps, ResultCard } from './RoundMission';

type Phase = 'intro' | 'what' | 'who' | 'told' | 'end';

/** Next action: the right one and up to two that come later. */
const actionsFor = (e: TeamEvent, i: number) => shuffle([i, ...shuffle(e.steps.map((_, k) => k).filter((k) => k > i)).slice(0, 2)]);
/** Who does it: the right one, the others from this event, then anyone else, four in all. */
const actorsFor = (e: TeamEvent, i: number) => {
  const right = e.steps[i].who;
  const inEvent = shuffle([...new Set(e.steps.map((s) => s.who))].filter((w) => w !== right));
  const others = shuffle((Object.keys(ACTORS) as Actor[]).filter((w) => w !== right && !inEvent.includes(w)));
  return shuffle([right, ...[...inEvent, ...others].slice(0, 3)]);
};

/** One event through all roles: what happens next, and who does it. */
export const TeamworkMission: React.FC<MissionProps & { role: RoleId | null }> = ({ missionId, language, setScene, onPassed, onNext, onScroll, role }) => {
  const isEn = language === 'en';
  const L = (cg: string, en: string) => (isEn ? en : cg);
  const [events, setEvents] = useState(buildTeamwork);
  const [ev, setEv] = useState(0);
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [actions, setActions] = useState<number[]>([]);
  const [actors, setActors] = useState<Actor[]>([]);
  const [wrongWhat, setWrongWhat] = useState(false);
  const [wrongWho, setWrongWho] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState<{ prompt: string; why: string; ref: string }[]>([]);
  const [finished, setFinished] = useState(false);
  const event = events[ev];
  const cur = event.steps[step];
  const total = events.reduce((n, e) => n + e.steps.length, 0);

  useEffect(() => {
    setScene({ sceneAs: undefined, paxTargetStand: undefined, crash: undefined, activeZoneId: null, marshallerStand: null, selectedIds: [], reveal: false, ...event.scene });
  }, [event, setScene]);

  const ask = (i: number) => {
    setStep(i);
    setActions(actionsFor(event, i));
    setActors(actorsFor(event, i));
    setWrongWhat(false);
    setWrongWho(false);
    setPhase('what');
    onScroll?.();
  };

  const chooseWhat = (k: number) => {
    if (k === step) apronAudio.playClick();
    else {
      apronAudio.playWarning();
      setWrongWhat(true);
    }
    setPhase('who');
    onScroll?.();
  };

  const chooseWho = (w: Actor) => {
    const ok = w === cur.who;
    if (!ok) setWrongWho(true);
    if (ok && !wrongWhat) {
      apronAudio.playSuccess();
      setCorrect((c) => c + 1);
    } else {
      if (!ok) apronAudio.playWarning();
      setMistakes((m) => [
        ...m,
        { prompt: `${pick(event.title, language)}, ${L('korak', 'step')} ${step + 1}`, why: `${pick(ACTORS[cur.who], language)}: ${pick(cur.what, language)}. ${pick(cur.why, language)}`, ref: event.ref },
      ]);
    }
    if (cur.scene) setScene(cur.scene);
    setPhase('told');
    onScroll?.();
  };

  const next = () => {
    apronAudio.playClick();
    stopSpeech();
    if (step + 1 < event.steps.length) ask(step + 1);
    else {
      setPhase('end');
      onScroll?.();
    }
  };

  const nextEvent = () => {
    apronAudio.playClick();
    if (ev + 1 < events.length) {
      setEv(ev + 1);
      setStep(0);
      setPhase('intro');
      onScroll?.();
      return;
    }
    setFinished(true);
    const pct = Math.round((correct / total) * 100);
    if (pct >= PASS_PERCENT) onPassed(missionId, pct);
  };

  if (finished) {
    return (
      <ResultCard
        language={language}
        correct={correct}
        total={total}
        mistakes={mistakes}
        onRetry={() => {
          setEvents(buildTeamwork());
          setEv(0);
          setStep(0);
          setPhase('intro');
          setCorrect(0);
          setMistakes([]);
          setFinished(false);
        }}
        onNext={onNext}
      />
    );
  }

  const primary = 'mt-2.5 min-h-[46px] w-full rounded-xl bg-[#0B3B60] text-xs font-bold text-white active:scale-[0.98]';
  const option = 'min-h-[48px] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-left text-xs font-semibold text-[#0E2439] transition active:scale-[0.98]';

  return (
    <div data-team={phase} data-step={step} data-who={cur.who}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold text-[#475569]">
            {L('Događaj', 'Event')} {ev + 1}/{events.length}
            {phase !== 'intro' && phase !== 'end' && ` · ${L('korak', 'step')} ${step + 1}/${event.steps.length}`} · {L('tačno', 'correct')} {correct}
          </p>
          <p className="mt-0.5 text-sm leading-snug font-bold text-[#0E2439]">{pick(event.title, language)}</p>
        </div>
        <SpeakButton
          id={`team_${event.id}_${step}_${phase}`}
          text={phase === 'intro' ? pick(event.intro, language) : phase === 'end' ? event.steps.map((s) => `${pick(ACTORS[s.who], language)}: ${pick(s.what, language)}.`).join(' ') : phase === 'what' ? `${L('Šta je sljedeće?', 'What comes next?')} ${actions.map((k) => pick(event.steps[k].what, language)).join('. ')}.` : `${pick(cur.what, language)}. ${phase === 'told' ? `${pick(ACTORS[cur.who], language)}. ${pick(cur.why, language)}` : L('Ko to radi?', 'Who does it?')}`}
          compact
          lang={language}
        />
      </div>

      {phase === 'intro' && (
        <>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#334155]">{pick(event.intro, language)}</p>
          <p className="mt-1.5 text-xs text-[#475569]">{L('Za svaki korak odredi šta je sljedeće, a zatim ko to radi.', 'For each step decide what comes next, then who does it.')}</p>
          <button type="button" data-team-start onClick={() => { apronAudio.playClick(); ask(0); }} className={primary}>
            {L('Počni', 'Start')}
          </button>
        </>
      )}

      {phase === 'what' && (
        <>
          <p className="mt-1.5 text-[13px] font-bold text-[#0B3B60]">{step === 0 ? L('Šta je prvo?', 'What comes first?') : L('Šta je sljedeće?', 'What comes next?')}</p>
          <div className="mt-1.5 grid gap-2">
            {actions.map((k) => (
              <button key={k} type="button" data-action={k} onClick={() => chooseWhat(k)} className={option}>
                {pick(event.steps[k].what, language)}
              </button>
            ))}
          </div>
        </>
      )}

      {(phase === 'who' || phase === 'told') && (
        <>
          <div className={`mt-2 flex items-start gap-2 rounded-xl px-3 py-2 text-[13px] leading-snug ${wrongWhat ? 'bg-[#FEE2E2] text-[#7F1D1D]' : 'bg-[#DCFCE7] text-[#14532D]'}`}>
            {wrongWhat ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>
              {wrongWhat && <strong>{L('Još ne. Prije toga: ', 'Not yet. Before that: ')}</strong>}
              {pick(cur.what, language)}
            </span>
          </div>
          {phase === 'who' && (
            <>
              <p className="mt-2 text-[13px] font-bold text-[#0B3B60]">{L('Ko to radi?', 'Who does it?')}</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {actors.map((w) => (
                  <button key={w} type="button" data-actor={w} onClick={() => chooseWho(w)} className={option}>
                    {pick(ACTORS[w], language)}
                  </button>
                ))}
              </div>
            </>
          )}
          {phase === 'told' && (
            <>
              <div className={`mt-2 rounded-xl px-3 py-2 text-[13px] leading-snug ${wrongWho ? 'bg-[#FEE2E2] text-[#7F1D1D]' : 'bg-[#DCFCE7] text-[#14532D]'}`}>
                <strong>{wrongWho ? L('To radi: ', 'Done by: ') : ''}{pick(ACTORS[cur.who], language)}.</strong> {pick(cur.why, language)}
              </div>
              <button type="button" data-team-next onClick={next} className={primary}>
                {step + 1 < event.steps.length ? L('Sljedeći korak', 'Next step') : L('Prikaži cijeli redoslijed', 'Show the whole sequence')}
              </button>
            </>
          )}
        </>
      )}

      {phase === 'end' && (
        <>
          <ol className="mt-2 space-y-1.5">
            {event.steps.map((s, i) => {
              const mine = s.who === role;
              return (
                <li key={i} className={`grid grid-cols-[1.5rem_1fr] rounded-lg px-2 py-1.5 text-[13px] leading-snug ${mine ? 'bg-[#FEF3C7]' : 'bg-[#F1F5F9]'}`}>
                  <span className="font-mono-num font-bold text-[#0B3B60]">{i + 1}</span>
                  <span className="text-[#0E2439]">
                    <strong>{pick(ACTORS[s.who], language)}{mine ? ` (${L('ti', 'you')})` : ''}:</strong> {pick(s.what, language)}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-1.5 text-xs text-[#475569]">{event.ref}</p>
          <button type="button" data-team-event onClick={nextEvent} className={primary}>
            {ev + 1 < events.length ? L('Sljedeći događaj', 'Next event') : L('Prikaži rezultat', 'Show result')}
          </button>
        </>
      )}
    </div>
  );
};
