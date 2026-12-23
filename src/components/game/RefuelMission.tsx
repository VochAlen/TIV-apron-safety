import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, RotateCcw } from 'lucide-react';
import { REFUEL_HAZARDS, REFUEL_INFO, type RefuelSpot } from '../../data/turnaround';
import { pick, shuffle } from '../../game/types';
import { apronAudio } from '../../utils/audio';
import { stopSpeech } from '../../utils/tts';
import { SpeakButton } from '../SpeakButton';
import { type MissionProps, RoundMission } from './RoundMission';

const build = () => shuffle(REFUEL_HAZARDS).slice(0, 3 + Math.floor(Math.random() * 2));

/** Find what is wrong around the tanker, then answer the questions. */
export const RefuelMission: React.FC<MissionProps> = (props) => {
  const { language, setScene, registerClick, onScroll } = props;
  const isEn = language === 'en';
  const [bad, setBad] = useState<RefuelSpot[]>(build);
  const [found, setFound] = useState<RefuelSpot[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; title: string; text: string; ref?: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const [questions, setQuestions] = useState(false);
  const missed = bad.filter((b) => !found.includes(b));
  const clean = finished && missed.length === 0;

  useEffect(() => {
    setScene({ refuelBad: bad, refuelFound: [], reveal: false });
  }, [bad, setScene]);

  useEffect(() => {
    if (questions) return;
    registerClick((tag) => {
      if (finished || !tag.startsWith('refuel:')) return;
      const id = tag.slice(7) as RefuelSpot;
      const info = REFUEL_INFO[id];
      if (!info) return;
      if (!bad.includes(id) || found.includes(id)) {
        apronAudio.playClick();
        setMessage({ ok: false, title: '', text: pick(info.fine, language) });
        return;
      }
      apronAudio.playSuccess();
      const next = [...found, id];
      setFound(next);
      setScene({ refuelFound: next });
      setMessage({ ok: true, title: `${pick(info.bad, language)}.`, text: pick(info.why, language), ref: info.ref });
    });
    return () => registerClick(null);
  }, [bad, finished, found, language, questions, registerClick, setScene]);

  if (questions) return <RoundMission {...props} />;

  const finish = () => {
    setFinished(true);
    setMessage(null);
    stopSpeech();
    setScene({ reveal: true });
    if (missed.length) apronAudio.playWarning();
    else apronAudio.playSuccess();
    onScroll?.();
  };
  const again = () => {
    apronAudio.playClick();
    setBad(build());
    setFound([]);
    setMessage(null);
    setFinished(false);
  };

  const intro = isEn
    ? 'The aircraft is being refuelled and passengers are on board. Look around it and tap everything that is wrong.'
    : 'Avion toči gorivo, a putnici su u njemu. Pogledaj oko aviona i dodirni sve što nije u redu.';

  return (
    <div data-refuel>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#0E2439]">{isEn ? 'Refuelling check' : 'Provjera točenja goriva'}</p>
          {!finished && <p className="mt-0.5 text-[13px] leading-snug text-[#334155]">{intro}</p>}
        </div>
        {!finished && <SpeakButton id="refuel_intro" text={intro} compact lang={language} />}
      </div>

      {!finished && (
        <>
          <div aria-live="polite" className={`mt-2 flex min-h-[40px] items-start gap-2 rounded-xl px-3 py-2 text-xs leading-relaxed ${message ? (message.ok ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#EFF6FF] text-[#1E3A5F]') : 'bg-[#F1F5F9] text-[#475569]'}`}>
            {message ? (
              <>
                {message.ok ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : <Info className="mt-0.5 h-4 w-4 shrink-0" />}
                <span>{message.title && <strong>{message.title} </strong>}{message.text}{message.ref && <span className="font-semibold opacity-80"> ({message.ref})</span>}</span>
              </>
            ) : (
              <span>{isEn ? 'Drag to turn the view, pinch to zoom in.' : 'Prevuci da okreneš prikaz, raširi prste da približiš.'}</span>
            )}
          </div>
          <button type="button" data-refuel-finish onClick={finish} className="mt-2 min-h-[46px] w-full rounded-xl bg-[#0B3B60] text-xs font-bold text-white active:scale-[0.98]">
            {isEn ? `Nothing else is wrong (found ${found.length})` : `Nema više grešaka (nađeno ${found.length})`}
          </button>
        </>
      )}

      {finished && (
        <>
          <div data-refuel-result={clean ? 'clean' : 'missed'} className={`mt-2 rounded-xl px-3 py-2 text-[13px] leading-relaxed ${clean ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#FEE2E2] text-[#7F1D1D]'}`}>
            {clean ? (
              <p className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                {isEn ? `You found all ${bad.length} faults. Refuelling may continue only once they are corrected.` : `Našao si sve greške, ukupno ${bad.length}. Točenje se nastavlja tek kada se isprave.`}
              </p>
            ) : (
              <ul className="space-y-1.5">
                {missed.map((m) => (
                  <li key={m}>
                    <strong>{isEn ? 'Missed: ' : 'Preskočeno: '}{pick(REFUEL_INFO[m].bad, language).toLowerCase()}.</strong> {pick(REFUEL_INFO[m].why, language)} <span className="font-semibold opacity-80">({REFUEL_INFO[m].ref})</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button type="button" onClick={again} className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#0B3B60] bg-white text-xs font-semibold text-[#0B3B60] active:scale-[0.98]">
              <RotateCcw className="h-4 w-4" />
              {isEn ? 'New check' : 'Nova provjera'}
            </button>
            <button type="button" data-refuel-questions onClick={() => { apronAudio.playClick(); setQuestions(true); }} className="min-h-[46px] rounded-xl bg-[#0B3B60] text-xs font-semibold text-white active:scale-[0.98]">
              {isEn ? 'Go to questions' : 'Idi na pitanja'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
