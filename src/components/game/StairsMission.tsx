import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import { BRAKE_ZONE, PRECHECK, STAIRS_GAP, type StairsSim } from '../../data/turnaround';
import { pick, shuffle } from '../../game/types';
import { apronAudio } from '../../utils/audio';
import { stopSpeech } from '../../utils/tts';
import { SpeakButton } from '../SpeakButton';
import { type MissionProps, RoundMission } from './RoundMission';

type Phase = 'precheck' | 'approach' | 'before' | 'reverse' | 'result' | 'questions';
interface Note {
  ok: boolean;
  text: string;
}
interface Drill {
  phase: Phase;
  drive: 0 | 1 | 2;
  beaconLeft: number;
  brake: boolean;
  touched: boolean;
  stopAt: number;
  loseAt: number;
  /** Seconds since the wingman gave STOP or disappeared; null when nothing is pending. */
  since: number | null;
  event: 'stop' | 'lost' | null;
  judged: boolean;
  done: { stop: boolean; lost: boolean };
}

const START_GAP = 14;
const END_GAP = 10;
/** Metres per second: walking pace, creeping, and reversing. */
const SPEED = { fast: 1.35, slow: 0.1, back: 0.85 };
const REACTION = 1.6;

const newSim = (): StairsSim => ({ gap: START_GAP, beacon: true, doorOpen: false, person: false, wingman: 'none', crossing: false });
const newDrill = (): Drill => ({
  phase: 'precheck', drive: 0, beaconLeft: 4 + Math.random() * 3, brake: false, touched: false,
  stopAt: 1.8 + Math.random() * 1.6, loseAt: 5.4 + Math.random() * 1.8, since: null, event: null, judged: false, done: { stop: false, lost: false },
});

/** Check the stairs, drive them to the door, leave a two-finger gap, then reverse away with a wingman. */
export const StairsMission: React.FC<MissionProps> = (props) => {
  const { language, setScene, onScroll } = props;
  const isEn = language === 'en';
  const L = (cg: string, en: string) => (isEn ? en : cg);
  const sim = useRef<StairsSim>(newSim());
  const drill = useRef<Drill>(newDrill());
  const [phase, setPhaseState] = useState<Phase>('precheck');
  const [notes, setNotes] = useState<Note[]>([]);
  const [run, setRun] = useState(0);
  const [, redraw] = useState(0);
  const isEnRef = useRef(isEn);
  isEnRef.current = isEn;

  const note = useCallback((ok: boolean, cg: string, en: string) => {
    if (ok) apronAudio.playSuccess();
    else apronAudio.playWarning();
    setNotes((n) => [...n, { ok, text: isEnRef.current ? en : cg }]);
  }, []);
  const setPhase = useCallback((p: Phase) => {
    drill.current.phase = p;
    drill.current.drive = 0;
    setPhaseState(p);
    onScroll?.();
  }, [onScroll]);

  useEffect(() => {
    setScene({ stairsSim: sim.current });
  }, [run, setScene]);

  // Simulation clock; the 3D scene reads the same object
  useEffect(() => {
    let last = performance.now();
    let shown = 0;
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = sim.current;
      const d = drill.current;
      if (d.phase === 'approach') {
        if (s.beacon) {
          d.beaconLeft -= dt;
          if (d.beaconLeft <= 0) s.beacon = false;
        }
        if (d.drive && !d.touched) {
          s.gap = Math.max(0, s.gap - (d.drive === 2 ? SPEED.fast : SPEED.slow) * dt);
          if (!d.brake && s.gap < BRAKE_ZONE.near) {
            d.brake = true;
            note(false, 'Nisi stao da provjeriš kočnice na najmanje 5 m od aviona.', 'You did not stop to check the brakes at least 5 m from the aircraft.');
          }
          if (s.gap <= 0) {
            d.touched = true;
            d.drive = 0;
            note(false, 'Odbojnik je udario u oplatu. Svaki dodir se odmah prijavljuje, i kada se oštećenje ne vidi.', 'The bumper hit the skin. Every contact is reported at once, even if no damage is visible.');
            s.doorOpen = true;
            setPhase('before');
          }
        }
      } else if (d.phase === 'reverse') {
        if (d.drive) s.gap += SPEED.back * dt;
        if (!d.event && !d.done.stop && s.gap >= d.stopAt) {
          d.event = 'stop';
          d.since = 0;
          d.judged = false;
          s.wingman = 'stop';
          s.crossing = true;
        } else if (!d.event && d.done.stop && !d.done.lost && s.gap >= d.loseAt) {
          d.event = 'lost';
          d.since = 0;
          d.judged = false;
          s.wingman = 'gone';
        }
        if (d.event && d.since !== null) {
          d.since += dt;
          const stop = d.event === 'stop';
          if (!d.judged && !d.drive) {
            d.judged = true;
            if (stop) note(true, 'Stao si na znak wingmana i vozilo je prošlo.', 'You stopped on the wingman’s signal and the vehicle passed.');
            else note(true, 'Izgubio si wingmana iz vida i odmah stao.', 'You lost sight of the wingman and stopped at once.');
          } else if (!d.judged && d.since > REACTION) {
            d.judged = true;
            if (stop) note(false, 'Wingman je pokazao STOP, a ti si nastavio unazad.', 'The wingman showed STOP and you kept reversing.');
            else note(false, 'Nisi vidio wingmana, a nastavio si. Kada ga izgubiš iz vida, odmah stani.', 'You could not see the wingman and kept going. When you lose sight of him, stop at once.');
          }
          if (d.judged && d.since > 3.6) {
            if (stop) d.done.stop = true;
            else d.done.lost = true;
            d.event = null;
            d.since = null;
            s.wingman = 'come';
            s.crossing = false;
          }
        }
        if (s.gap >= END_GAP && !d.event && d.done.lost) {
          s.wingman = 'none';
          setPhase('result');
        }
      }
      shown += dt;
      if (shown > 0.08) {
        shown = 0;
        redraw((v) => (v + 1) % 1e6);
      }
    }, 30);
    return () => window.clearInterval(id);
  }, [note, setPhase]);

  // Switching to another window must not leave the vehicle moving
  useEffect(() => {
    const stop = () => {
      drill.current.drive = 0;
    };
    window.addEventListener('blur', stop);
    return () => window.removeEventListener('blur', stop);
  }, []);

  const press = (speed: 1 | 2) => {
    const d = drill.current;
    const s = sim.current;
    if (d.phase === 'approach' && s.beacon) {
      if (s.gap === START_GAP) {
        s.gap -= 0.01;
        note(false, 'Krenuo si dok anti-collision svjetlo još radi. Motori možda nijesu ugašeni.', 'You set off while the anti-collision light was still on. The engines may not be off.');
      }
      return;
    }
    if (d.phase === 'approach' && s.gap === START_GAP) note(true, 'Sačekao si da se anti-collision svjetlo ugasi.', 'You waited for the anti-collision light to go off.');
    d.drive = speed;
  };
  const release = () => {
    const d = drill.current;
    if (!d.drive) return;
    d.drive = 0;
    const g = sim.current.gap;
    if (d.phase === 'approach' && !d.brake && g >= BRAKE_ZONE.near && g <= BRAKE_ZONE.far) {
      d.brake = true;
      note(true, 'Potpuno si stao i provjerio kočnice.', 'You made a full stop and checked the brakes.');
    }
  };
  const hold = (speed: 1 | 2) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      press(speed);
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onKeyDown: (e: React.KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        press(speed);
      }
    },
    onKeyUp: release,
  });

  const secure = () => {
    const g = sim.current.gap;
    const cm = Math.round(g * 100);
    if (g >= STAIRS_GAP.min && g <= STAIRS_GAP.max) note(true, `Razmak je ${cm} cm, oko dva prsta. Tako treba.`, `The gap is ${cm} cm, about two fingers. That is right.`);
    else if (g < STAIRS_GAP.min) note(false, `Razmak je samo ${cm} cm. Kada se avion spusti tokom utovara, stepenice dodiruju oplatu.`, `The gap is only ${cm} cm. When the aircraft settles during loading, the stairs touch the skin.`);
    else note(false, `Razmak je ${cm} cm. To je previše, neko može propasti između stepenica i aviona.`, `The gap is ${cm} cm. That is too wide, someone could fall between the stairs and the aircraft.`);
    sim.current.doorOpen = true;
    setPhase('before');
  };

  if (phase === 'questions') return <RoundMission {...props} />;

  const s = sim.current;
  const gap = s.gap;
  const near = phase === 'approach' && gap < 1;
  const last = notes[notes.length - 1];
  const gapText = gap >= 1 ? `${gap.toFixed(1).replace('.', isEn ? '.' : ',')} m` : `${Math.round(gap * 100)} cm`;

  const prompt =
    phase === 'precheck'
      ? L('Prije nego što kreneš ka poziciji, pregledaj stepenice. Dodirni svaku stavku i odluči.', 'Before setting off to the stand, check the stairs. Tap every item, then decide.')
      : phase === 'approach'
      ? L('Avion je stao na poziciji. Dovezi stepenice do vrata.', 'The aircraft has stopped on the stand. Bring the stairs to the door.')
      : phase === 'before'
      ? L('Ukrcaj je završen i treba odmaknuti stepenice. Šta radiš prije nego što kreneš unazad?', 'Boarding is finished and the stairs must be moved away. What do you do before reversing?')
      : phase === 'reverse'
      ? L('Vozi unazad i gledaj wingmana. Stani čim da znak ili ga izgubiš iz vida.', 'Reverse and watch the wingman. Stop as soon as he signals or you lose sight of him.')
      : '';

  return (
    <div data-stairs={phase}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#0E2439]">
            {phase === 'precheck' ? L('Pregled prije kretanja', 'Check before setting off') : phase === 'result' ? L('Kako je prošlo', 'How it went') : phase === 'approach' ? L('Prilaz avionu', 'Approach') : L('Odvajanje od aviona', 'Moving away')}
          </p>
          {prompt && <p className="mt-0.5 text-[13px] leading-snug text-[#334155]">{prompt}</p>}
        </div>
        {prompt && <SpeakButton id={`stairs_${phase}`} text={prompt} compact lang={language} />}
      </div>

      {phase === 'precheck' && (
        <PreCheck
          key={run}
          language={language}
          onDone={(use, fault, skipped) => {
            if (fault) {
              if (use) note(false, `Krenuo si sa neispravnim sredstvom: ${pick(fault.bad, 'cg')} Takvo se ne koristi, nego se kvar prijavi.`, `You set off with faulty equipment: ${pick(fault.bad, 'en')} It must not be used; report the fault.`);
              else note(true, `Našao si kvar (${pick(fault.label, 'cg').toLowerCase()}), prijavio ga i uzeo druge stepenice.`, `You found the fault (${pick(fault.label, 'en').toLowerCase()}), reported it and took another set.`);
            } else if (!use) note(false, 'Stepenice su bile ispravne, a prijavio si kvar.', 'The stairs were serviceable but you reported a fault.');
            else if (skipped) note(false, `Krenuo si, a nisi pregledao sve. Preskočeno: ${skipped}.`, `You set off without checking everything. Skipped: ${skipped}.`);
            else note(true, 'Pregledao si sve i sredstvo je ispravno.', 'You checked everything and the equipment is serviceable.');
            setPhase('approach');
          }}
        />
      )}

      {(phase === 'approach' || phase === 'reverse') && (
        <>
          <div className="mt-2 flex items-center gap-3 rounded-xl bg-[#F1F5F9] px-3 py-2">
            <div className="w-[74px] shrink-0">
              <p className="text-[11px] text-[#475569]">{L('Razmak', 'Gap')}</p>
              <p data-gap className="font-mono-num text-lg leading-6 font-bold text-[#0E2439]">{gapText}</p>
            </div>
            <GapView gap={gap} near={near} isEn={isEn} />
          </div>
          {last && phase === 'approach' && <NoteLine note={last} />}
          {last && phase === 'reverse' && notes.length > 0 && drill.current.judged && <NoteLine note={last} />}

          {phase === 'approach' ? (
            <div className="mt-2 grid grid-cols-3 gap-2">
              <HoldButton data-hold="fast" {...hold(2)}>{L('Drži: vozi', 'Hold: drive')}</HoldButton>
              <HoldButton data-hold="slow" {...hold(1)}>{L('Drži: polako', 'Hold: creep')}</HoldButton>
              <button type="button" data-secure disabled={gap > 1} onClick={secure} className="min-h-[52px] rounded-xl border border-[#0B3B60] bg-white px-2 text-xs font-bold text-[#0B3B60] disabled:opacity-40 active:scale-[0.98]">
                {L('Zakoči i osiguraj', 'Brake and secure')}
              </button>
            </div>
          ) : (
            <div className="mt-2">
              <HoldButton data-hold="back" {...hold(2)}>{L('Drži: unazad', 'Hold: reverse')}</HoldButton>
            </div>
          )}
        </>
      )}

      {phase === 'before' && (
        <BeforeReverse
          key={run}
          isEn={isEn}
          onDone={(ok, missing) => {
            if (ok) note(true, 'Prije kretanja: vrata zatvorena, platforma prazna, wingman na mjestu.', 'Before moving: door closed, platform empty, wingman in place.');
            else note(false, `Prije kretanja si preskočio: ${missing.cg}. ${missing.cg.includes('vrata') || missing.cg.includes('platforma') ? 'Zbog toga su ljudi već padali sa visine.' : ''}`, `Before moving you missed: ${missing.en}. ${missing.en.includes('door') || missing.en.includes('platform') ? 'People have fallen from height because of this.' : ''}`);
            Object.assign(sim.current, { doorOpen: false, person: false, wingman: 'come' });
            sim.current.gap = Math.max(sim.current.gap, 0.05);
            drill.current.judged = false;
            setPhase('reverse');
          }}
        />
      )}

      {phase === 'result' && (
        <>
          <ul data-stairs-result={notes.filter((n) => !n.ok).length} className="mt-2 space-y-1.5">
            {notes.map((n, i) => <li key={i}><NoteLine note={n} /></li>)}
          </ul>
          <p className="mt-2 text-xs leading-relaxed text-[#475569]">
            {L('Razmak od oko 5 cm je dobra praksa (IATA). Naše AVIOGEI stepenice nemaju senzor blizine, zato posljednji metar uvijek vozi polako.', 'A gap of about 5 cm is good practice (IATA). Our AVIOGEI stairs have no proximity sensor, so always creep the last metre.')}
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                apronAudio.playClick();
                stopSpeech();
                sim.current = newSim();
                drill.current = newDrill();
                setNotes([]);
                setPhaseState('precheck');
                setRun((r) => r + 1);
              }}
              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#0B3B60] bg-white text-xs font-semibold text-[#0B3B60] active:scale-[0.98]"
            >
              <RotateCcw className="h-4 w-4" />
              {L('Ponovi vožnju', 'Drive again')}
            </button>
            <button type="button" data-stairs-questions onClick={() => { apronAudio.playClick(); setPhase('questions'); }} className="min-h-[46px] rounded-xl bg-[#0B3B60] text-xs font-semibold text-white active:scale-[0.98]">
              {L('Idi na pitanja', 'Go to questions')}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

const HoldButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({ children, ...rest }) => (
  <button type="button" {...rest} className="min-h-[52px] w-full touch-none rounded-xl bg-[#0B3B60] px-2 text-xs font-bold text-white select-none active:bg-[#15803D]">
    {children}
  </button>
);

const NoteLine: React.FC<{ note: Note }> = ({ note }) => (
  <div className={`mt-1.5 flex items-start gap-2 rounded-xl px-3 py-2 text-xs leading-relaxed ${note.ok ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#FEE2E2] text-[#7F1D1D]'}`}>
    {note.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
    <span>{note.text}</span>
  </div>
);

/** Side view of the bumper and the fuselage. Below one metre it zooms in to centimetres. */
const GapView: React.FC<{ gap: number; near: boolean; isEn: boolean }> = ({ gap, near, isEn }) => {
  const span = near ? (gap < 0.3 ? 0.3 : 1) : START_GAP;
  const x = Math.max(0, 1 - Math.min(gap, span) / span) * 168;
  const px = (m: number) => 206 - (m / span) * 168;
  return (
    <svg viewBox="0 0 230 44" className="h-11 min-w-0 flex-1" role="img" aria-label={isEn ? 'Distance from the stairs to the aircraft' : 'Rastojanje stepenica od aviona'}>
      {near
        ? <rect x={px(STAIRS_GAP.max)} y="4" width={px(STAIRS_GAP.min) - px(STAIRS_GAP.max)} height="30" fill="#86EFAC" />
        : <rect x={px(BRAKE_ZONE.far)} y="4" width={px(BRAKE_ZONE.near) - px(BRAKE_ZONE.far)} height="30" fill="#FDE68A" />}
      <path d="M206 2 Q216 19 206 36 L230 36 L230 2 Z" fill="#CBD5E1" stroke="#64748B" />
      <rect x={x} y="9" width="34" height="18" rx="2" fill="#0B5FA5" />
      <rect x={x + 34} y="9" width="4" height="18" fill="#111827" />
      <text x={near ? px(STAIRS_GAP.max) - 3 : (px(BRAKE_ZONE.far) + px(BRAKE_ZONE.near)) / 2} y="43" fontSize="9" textAnchor={near ? 'end' : 'middle'} fill="#334155">
        {near ? (isEn ? 'two fingers' : 'dva prsta') : isEn ? 'stop: brakes' : 'stani: kočnice'}
      </text>
    </svg>
  );
};

/** Findings are shown without a verdict: the driver decides whether the equipment may be used. */
const PreCheck: React.FC<{ language: MissionProps['language']; onDone: (use: boolean, fault: (typeof PRECHECK)[number] | null, skipped: string) => void }> = ({ language, onDone }) => {
  const isEn = language === 'en';
  const [fault] = useState(() => (Math.random() < 0.65 ? shuffle(PRECHECK)[0] : null));
  const [seen, setSeen] = useState<string[]>([]);
  const skipped = PRECHECK.filter((c) => !seen.includes(c.id));
  return (
    <>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        {PRECHECK.map((c) => {
          const open = seen.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              data-pre={c.id}
              data-fault={open && fault?.id === c.id ? '1' : undefined}
              aria-pressed={open}
              onClick={() => {
                if (open) return;
                apronAudio.playClick();
                setSeen((p) => [...p, c.id]);
              }}
              className={`min-h-[44px] rounded-xl border px-2.5 py-1.5 text-left text-xs leading-snug active:scale-[0.98] ${open ? 'border-[#94A3B8] bg-white text-[#334155]' : 'border-[#CBD5E1] bg-[#F1F5F9] text-[#0E2439]'}`}
            >
              <span className="block font-bold text-[#0E2439]">{pick(c.label, language)}</span>
              {open && pick(fault?.id === c.id ? c.bad : c.good, language)}
            </button>
          );
        })}
      </div>
      <div className="sticky -bottom-3.5 -mb-3.5 grid grid-cols-2 gap-2 bg-white pt-2.5 pb-3.5">
        <button type="button" data-pre-report onClick={() => onDone(false, fault, '')} className="min-h-[46px] rounded-xl border border-[#B91C1C] bg-white px-2 text-xs font-bold text-[#B91C1C] active:scale-[0.98]">
          {isEn ? 'Do not use, report' : 'Ne koristim, prijavljujem'}
        </button>
        <button type="button" data-pre-go onClick={() => onDone(true, fault, skipped.map((c) => pick(c.label, language).toLowerCase()).join(', '))} className="min-h-[46px] rounded-xl bg-[#0B3B60] px-2 text-xs font-bold text-white active:scale-[0.98]">
          {isEn ? 'Serviceable, set off' : 'Ispravno, krećem'}
        </button>
      </div>
    </>
  );
};

const CHECKS = [
  { id: 'door', ok: true, cg: 'Vrata aviona su zatvorena', en: 'The aircraft door is closed', mcg: 'zatvorena vrata', men: 'door closed' },
  { id: 'empty', ok: true, cg: 'Na platformi i stepenicama nema nikoga', en: 'Nobody is on the platform or the stairs', mcg: 'prazna platforma', men: 'platform empty' },
  { id: 'wingman', ok: true, cg: 'Wingman stoji sa strane i vidim ga', en: 'The wingman is at the side and I can see him', mcg: 'wingman', men: 'wingman' },
  { id: 'horn', ok: false, cg: 'Dovoljno je da zatrubim i krenem', en: 'Sounding the horn and going is enough', mcg: '', men: '' },
];

const BeforeReverse: React.FC<{ isEn: boolean; onDone: (ok: boolean, missing: { cg: string; en: string }) => void }> = ({ isEn, onDone }) => {
  const [list] = useState(() => shuffle(CHECKS));
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <>
      <p className="mt-1.5 text-xs text-[#475569]">{isEn ? 'Mark everything that is needed.' : 'Označi sve što je potrebno.'}</p>
      <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {list.map((c) => {
          const on = picked.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              data-check-id={c.id}
              aria-pressed={on}
              onClick={() => {
                apronAudio.playClick();
                setPicked((p) => (on ? p.filter((x) => x !== c.id) : [...p, c.id]));
              }}
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs font-semibold active:scale-[0.98] ${on ? 'border-[#0B3B60] bg-[#DBEAFE] text-[#0B3B60]' : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0E2439]'}`}
            >
              {isEn ? c.en : c.cg}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        data-before-confirm
        disabled={!picked.length}
        onClick={() => {
          const miss = CHECKS.filter((c) => c.ok && !picked.includes(c.id));
          const horn = picked.includes('horn');
          onDone(miss.length === 0 && !horn, {
            cg: miss.map((m) => m.mcg).join(', ') || 'sirena ne zamjenjuje wingmana',
            en: miss.map((m) => m.men).join(', ') || 'a horn does not replace the wingman',
          });
        }}
        className="mt-2.5 min-h-[46px] w-full rounded-xl bg-[#0B3B60] text-xs font-bold text-white disabled:opacity-40 active:scale-[0.98]"
      >
        {isEn ? 'Confirm' : 'Potvrdi'}
      </button>
    </>
  );
};
