import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { LONG_TYPES } from '../../data/procedureData';
import { ADJACENT } from '../../game/bank';
import { PASS_PERCENT, shuffle } from '../../game/types';
import type { MarshallerPose } from '../../three/models';
import { apronAudio } from '../../utils/audio';
import { stopSpeech } from '../../utils/tts';
import { SpeakButton } from '../SpeakButton';
import { MissionProps, ResultCard } from './RoundMission';

type Phase = 'stand' | 'signal' | 'rolling' | 'done';
type Outcome = { ok: boolean; cg: string; en: string } | null;

const TYPES = ['A319', 'A320', 'B737', 'B738', 'B38M'];

/** Six departures: adjacent stand, hand signal, then watching what the aircraft really does. */
function buildCases() {
  const toB = shuffle(ADJACENT.filter((c) => c.twy === 'B'));
  const devIdx = Math.floor(Math.random() * 3);
  // At least one crew does not follow the signal and rolls straight ahead
  const b = toB.map((c, i) => ({ ...c, deviates: i === devIdx || (i !== devIdx && Math.random() < 0.25) }));
  const a = ADJACENT.filter((c) => c.twy === 'A').map((c) => ({ ...c, deviates: false }));
  return shuffle([...b, ...a]).map((c) => ({
    ...c,
    // Stands 1–3 take aircraft up to 40 m long, so the long types appear on Stand 5 only
    type: shuffle(c.from === '5' ? LONG_TYPES.map((t) => t.name) : TYPES)[0],
  }));
}

export const MarshallingMission: React.FC<MissionProps> = ({ missionId, language, setScene, registerClick, onPassed, onNext, onScroll }) => {
  const isEn = language === 'en';
  const L = (cg: string, en: string) => (isEn ? en : cg);
  const [cases, setCases] = useState(buildCases);
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>('stand');
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [points, setPoints] = useState(0);
  const [total, setTotal] = useState(0);
  const [mistakes, setMistakes] = useState<{ prompt: string; why: string; ref: string }[]>([]);
  const [finished, setFinished] = useState(false);
  const c = cases[idx];
  const signals = useMemo(
    () =>
      shuffle([
        { id: 'right_turn' as MarshallerPose, cg: 'Desni zaokret', en: 'Right turn' },
        { id: 'left_turn' as MarshallerPose, cg: 'Lijevi zaokret', en: 'Left turn' },
        { id: 'all_clear' as MarshallerPose, cg: 'All clear', en: 'All clear' },
        { id: 'stop' as MarshallerPose, cg: 'Hitno zaustavljanje', en: 'Emergency stop' },
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [idx, cases]
  );

  useEffect(() => {
    setScene({ departingStand: c.from, targetTwy: c.twy, departAction: 'parked', marshallerStand: null, marshallerPose: 'idle', obstacles: [], selectedIds: [], onDepartEnd: undefined });
  }, [c, setScene]);

  const title = `${c.type}: ${L('poz.', 'Stand')} ${c.from} → „${c.twy}“`;
  const score = (ok: boolean, prompt: string, why: string) => {
    setTotal((t) => t + 1);
    if (ok) {
      apronAudio.playSuccess();
      setPoints((p) => p + 1);
    } else {
      apronAudio.playWarning();
      setMistakes((m) => [...m, { prompt: `${title}. ${prompt}`, why, ref: 'PRO. 5.2.1' }]);
    }
  };

  const chooseStand = (s: string) => {
    if (phase !== 'stand' || s === c.from) return;
    const ok = s === c.guard;
    const cg = `Za polazak ${c.from} → „${c.twy}“ parker-signalista obezbjeđuje avion na poziciji ${c.guard}.`;
    const en = `For ${c.from} → “${c.twy}” the marshaller guards the aircraft on Stand ${c.guard}.`;
    score(ok, L('Pozicija signaliste', 'Marshaller position'), L(cg, en));
    setOutcome({ ok, cg, en });
    setScene({ marshallerStand: c.guard, marshallerPose: 'idle' });
    if (c.twy === 'A') {
      // The procedure prescribes the right-turn signal explicitly only for departures to B
      setPhase('done');
      setScene({ departAction: 'go' });
    } else {
      setPhase('signal');
    }
    onScroll?.();
  };

  useEffect(() => {
    registerClick((tag) => {
      if (tag.startsWith('stand:')) chooseStand(tag.slice(6));
    });
    return () => registerClick(null);
  });

  const finish = (ok: boolean, cg: string, en: string, prompt: string) => {
    setScene({ onDepartEnd: undefined });
    score(ok, prompt, L(cg, en));
    setOutcome({ ok, cg, en });
    setPhase('done');
    onScroll?.();
  };

  const giveSignal = (s: MarshallerPose) => {
    setScene({ marshallerPose: s });
    const prompt = L('Znak prije kretanja', 'Signal before moving');
    if (s === 'right_turn') {
      score(true, prompt, '');
      setOutcome(null);
      setPhase('rolling');
      // The 3D scene reports the outcome, so slow phones get the same reaction time
      setScene({
        departAction: c.deviates ? 'straight' : 'go',
        onDepartEnd: () => {
          const p = L('Praćenje aviona u pokretu', 'Watching the aircraft move');
          if (c.deviates) {
            finish(false, 'Avion je krenuo pravo i krilo je zakačilo susjedni avion. Pri najmanjoj sumnji odmah pokaži HITNO ZAUSTAVLJANJE.',
              'The aircraft went straight and its wing hit the neighbour. At the slightest doubt show EMERGENCY STOP at once.', p);
          } else {
            finish(true, 'Avion je skrenuo desno i prošao sigurno. Znak si držao dok nije bilo očigledno da kontakta nema.',
              'The aircraft turned right and passed safely. You held the signal until contact was obviously impossible.', p);
          }
        },
      });
      return;
    }
    if (s === 'all_clear') {
      setScene({ departAction: 'straight' });
      finish(false, 'ALL CLEAR prije desnog zaokreta pilot može shvatiti kao dozvolu da krene pravo. Pogledaj gdje ide krilo.',
        'ALL CLEAR before the right turn can be taken as approval to go straight ahead. Watch where the wing goes.', prompt);
    } else if (s === 'left_turn') {
      finish(false, 'To je lijevi zaokret. Za desni zaokret ispruži svoju LIJEVU ruku, a desnom maši.',
        'That is a left turn. For a right turn extend your LEFT arm and beckon with the right.', prompt);
    } else {
      finish(false, 'Avion još stoji i nema opasnosti. Neposredno prije voženja pokazuje se desni zaokret.',
        'The aircraft is still parked and there is no danger. Right turn is shown just before taxi.', prompt);
    }
  };

  const stopNow = () => {
    setScene({ marshallerPose: 'stop', departAction: c.deviates ? 'straight_stop' : 'go_stop' });
    const p = L('Praćenje aviona u pokretu', 'Watching the aircraft move');
    if (c.deviates) finish(true, 'Avion je krenuo pravo umjesto desno, a ti si ga zaustavio na vrijeme.', 'The aircraft went straight instead of right and you stopped it in time.', p);
    else finish(true, 'Avion je skretao ispravno, pa zaustavljanje nije bilo nužno. Ipak, kod sumnje je zaustavljanje uvijek ispravna odluka.', 'The aircraft was turning correctly, so a stop was not necessary. Still, when in doubt stopping is always right.', p);
  };

  const next = () => {
    apronAudio.playClick();
    stopSpeech();
    if (idx + 1 < cases.length) {
      setIdx(idx + 1);
      setPhase('stand');
      setOutcome(null);
      onScroll?.();
      return;
    }
    setFinished(true);
    const pct = Math.round((points / total) * 100);
    if (pct >= PASS_PERCENT) onPassed(missionId, pct);
  };

  if (finished) {
    return (
      <ResultCard
        language={language}
        correct={points}
        total={total}
        mistakes={mistakes}
        onNext={onNext}
        onRetry={() => {
          setCases(buildCases());
          setIdx(0);
          setPhase('stand');
          setOutcome(null);
          setPoints(0);
          setTotal(0);
          setMistakes([]);
          setFinished(false);
        }}
      />
    );
  }

  const prompt =
    phase === 'stand'
      ? L('Raspon krila je 33–36 m. Na kojoj susjednoj poziciji mora stajati parker-signalista?', 'Wingspan is 33–36 m. On which adjacent stand must the marshaller be?')
      : phase === 'signal'
      ? L('Signalista je na mjestu, avion je spreman. Koji znak pokazuješ neposredno prije kretanja?', 'The marshaller is in place and the aircraft is ready. Which signal do you show just before it moves?')
      : phase === 'rolling'
      ? L('Avion se kreće! Prati ga: ako ne skreće desno, odmah ga zaustavi.', 'The aircraft is moving! Watch it: if it does not turn right, stop it at once.')
      : '';
  const note = c.twy === 'A' && phase === 'done'
    ? L(' Napomena: procedura izričito propisuje znak za desni zaokret kod polaska ka „B“.', ' Note: the procedure explicitly prescribes the right-turn signal for departures to “B”.')
    : '';

  return (
    <div>
      <p className="text-[11px] font-semibold text-[#475569]">
        {L('Polazak', 'Departure')} {idx + 1}/{cases.length} · {L('tačno', 'correct')} {points}/{total}
      </p>
      <div className="mt-1 flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#0E2439]">{title}</p>
          {prompt && <p className={`mt-0.5 text-[13px] leading-snug ${phase === 'rolling' ? 'font-bold text-[#B91C1C]' : 'text-[#334155]'}`}>{prompt}</p>}
        </div>
        <SpeakButton id={`marshal_${idx}_${phase}`} text={`${title}. ${prompt} ${outcome ? L(outcome.cg, outcome.en) + note : ''}`} compact lang={language} />
      </div>

      {outcome && (
        <div className={`mt-2 flex items-start gap-2 rounded-xl px-3 py-2 text-xs leading-relaxed ${outcome.ok ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#FEE2E2] text-[#7F1D1D]'}`}>
          {outcome.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{L(outcome.cg, outcome.en)}{note} <span className="font-semibold opacity-80">(PRO. 5.2.1)</span></span>
        </div>
      )}

      {phase === 'stand' && (
        <div className="mt-2.5 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {['1', '2', '3', '4', '5', '6'].filter((s) => s !== c.from).map((s) => (
            <button key={s} type="button" data-opt={s} onClick={() => chooseStand(s)} className="min-h-[46px] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] font-mono-num text-sm font-bold text-[#0E2439] active:scale-[0.96]">
              {s}
            </button>
          ))}
        </div>
      )}
      {phase === 'signal' && (
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {signals.map((s) => (
            <button key={s.id} type="button" data-opt={s.id} onClick={() => giveSignal(s.id)} className="min-h-[46px] rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-2 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
              {isEn ? s.en : s.cg}
            </button>
          ))}
        </div>
      )}
      {phase === 'rolling' && (
        <button type="button" data-opt="stopnow" onClick={stopNow} className="mt-2.5 min-h-[54px] w-full rounded-xl bg-[#B91C1C] text-sm font-bold text-white active:scale-[0.98]">
          {L('HITNO ZAUSTAVI', 'EMERGENCY STOP')}
        </button>
      )}
      {phase === 'done' && (
        <button type="button" data-next onClick={next} className="mt-2.5 min-h-[46px] w-full rounded-xl bg-[#0B3B60] text-xs font-bold text-white active:scale-[0.98]">
          {idx + 1 < cases.length ? L('Sljedeći polazak', 'Next departure') : L('Prikaži rezultat', 'Show result')}
        </button>
      )}
    </div>
  );
};
