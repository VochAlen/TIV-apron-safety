import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, RotateCcw, Trash2 } from 'lucide-react';
import { buildFodWalk, DECOY_TIP, FOD_INFO, type DecoyType, type FodType } from '../../data/fod';
import { pick } from '../../game/types';
import { apronAudio } from '../../utils/audio';
import { stopSpeech } from '../../utils/tts';
import { SpeakButton } from '../SpeakButton';
import { type MissionProps, RoundMission } from './RoundMission';

/** FOD walk: find the objects on a free stand, then answer the questions. */
export const FodMission: React.FC<MissionProps & { onWalkDone: () => void }> = ({ onWalkDone, ...props }) => {
  const { language, setScene, registerClick, onScroll } = props;
  const isEn = language === 'en';
  const [walk, setWalk] = useState(buildFodWalk);
  const [found, setFound] = useState<string[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; title: string; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const [questions, setQuestions] = useState(false);

  const all = useMemo(() => walk.items.filter((i) => i.fod), [walk]);
  const missed = all.filter((i) => !found.includes(i.id));
  const clean = finished && missed.length === 0;

  useEffect(() => {
    setScene({ fodStand: walk.stand, fodItems: walk.items, fodFound: [], fodReveal: false });
  }, [setScene, walk]);

  useEffect(() => {
    if (questions) return;
    registerClick((tag) => {
      if (finished || !tag.startsWith('fod:')) return;
      const item = walk.items.find((i) => i.id === tag.slice(4));
      if (!item || found.includes(item.id)) return;
      if (!item.fod) {
        apronAudio.playClick();
        setMessage({ ok: false, title: isEn ? 'Leave it.' : 'Ostavi.', text: pick(DECOY_TIP[item.type as DecoyType], language) });
        return;
      }
      apronAudio.playSuccess();
      const info = FOD_INFO[item.type as FodType];
      const next = [...found, item.id];
      setFound(next);
      setScene({ fodFound: next });
      setMessage({ ok: true, title: `${pick(info.label, language)}.`, text: pick(info.tip, language) });
    });
    return () => registerClick(null);
  }, [finished, found, isEn, language, questions, registerClick, setScene, walk]);

  if (questions) return <RoundMission {...props} />;

  const finish = () => {
    setFinished(true);
    setMessage(null);
    stopSpeech();
    setScene({ fodReveal: true });
    if (missed.length === 0) {
      apronAudio.playSuccess();
      onWalkDone();
    } else {
      apronAudio.playWarning();
    }
    onScroll?.();
  };

  const again = () => {
    apronAudio.playClick();
    setWalk(buildFodWalk());
    setFound([]);
    setMessage(null);
    setFinished(false);
  };

  const intro = isEn
    ? `Stand ${walk.stand} is free and an aircraft is on its way. Look over the whole stand and tap everything that does not belong there.`
    : `Pozicija ${walk.stand} je slobodna, a avion dolazi. Pregledaj cijelu poziciju i dodirni sve što tu ne pripada.`;

  return (
    <div data-fod-walk>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#0E2439]">{isEn ? 'FOD walk' : 'FOD obilazak'}</p>
          {!finished && <p className="mt-0.5 text-[13px] leading-snug text-[#334155]">{intro}</p>}
        </div>
        {!finished && <SpeakButton id="fod_intro" text={intro} compact lang={language} />}
      </div>

      {!finished && (
        <>
          <div aria-live="polite" className={`mt-2 flex min-h-[40px] items-start gap-2 rounded-xl px-3 py-2 text-xs leading-relaxed ${message ? (message.ok ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#EFF6FF] text-[#1E3A5F]') : 'bg-[#F1F5F9] text-[#475569]'}`}>
            {message ? (
              <>
                {message.ok ? <Trash2 className="mt-0.5 h-4 w-4 shrink-0" /> : <Info className="mt-0.5 h-4 w-4 shrink-0" />}
                <span><strong>{message.title}</strong> {message.text}</span>
              </>
            ) : (
              <span>{isEn ? 'Drag to turn the view, pinch to zoom in.' : 'Prevuci da okreneš prikaz, raširi prste da približiš.'}</span>
            )}
          </div>
          <button type="button" data-fod-finish onClick={finish} className="mt-2 min-h-[46px] w-full rounded-xl bg-[#0B3B60] text-xs font-bold text-white active:scale-[0.98]">
            {isEn ? `Stand is clear (collected ${found.length})` : `Pozicija je čista (skupljeno ${found.length})`}
          </button>
        </>
      )}

      {finished && (
        <>
          <div className={`mt-2 flex items-start gap-2 rounded-xl px-3 py-2 text-[13px] leading-relaxed ${clean ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#FEE2E2] text-[#7F1D1D]'}`}>
            {clean ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <Info className="mt-0.5 h-4 w-4 shrink-0" />}
            <span data-fod-result={clean ? 'clean' : 'missed'}>
              {clean
                ? isEn ? `The stand is clear. You collected all ${all.length} objects.` : `Pozicija je čista. Skupljeno je svih ${all.length} predmeta.`
                : isEn
                ? `Still on the stand: ${missed.map((m) => pick(FOD_INFO[m.type as FodType].label, language).toLowerCase()).join(', ')}. They are marked in red.`
                : `Na poziciji je ostalo: ${missed.map((m) => pick(FOD_INFO[m.type as FodType].label, language).toLowerCase()).join(', ')}. Označeno je crveno.`}
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button type="button" data-fod-again onClick={again} className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#0B3B60] bg-white text-xs font-semibold text-[#0B3B60] active:scale-[0.98]">
              <RotateCcw className="h-4 w-4" />
              {isEn ? 'New walk' : 'Novi obilazak'}
            </button>
            <button type="button" data-fod-questions onClick={() => { apronAudio.playClick(); setQuestions(true); }} className="min-h-[46px] rounded-xl bg-[#0B3B60] text-xs font-semibold text-white active:scale-[0.98]">
              {isEn ? 'Go to questions' : 'Idi na pitanja'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
