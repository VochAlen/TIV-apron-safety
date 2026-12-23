import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { buildHandover, HANDOVER_FIELDS, type HandoverNote } from '../../data/handover';
import { pick } from '../../game/types';
import { apronAudio } from '../../utils/audio';
import { stopSpeech } from '../../utils/tts';
import { SpeakButton } from '../SpeakButton';
import { type MissionProps, RoundMission } from './RoundMission';

/** Sort the events of a shift into the handover form, then see how a well completed form looks. */
export const HandoverMission: React.FC<MissionProps> = (props) => {
  const { language, onScroll } = props;
  const isEn = language === 'en';
  const [notes, setNotes] = useState<HandoverNote[]>(buildHandover);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [questions, setQuestions] = useState(false);
  if (questions) return <RoundMission {...props} />;

  const right = (n: HandoverNote) => chosen[n.id] === (n.field ?? 'none');
  const score = notes.filter(right).length;
  const label = (id: string) => (id === 'none' ? (isEn ? 'Not entered' : 'Ne upisuje se') : pick(HANDOVER_FIELDS.find((f) => f.id === id)!.short, language));
  const intro = isEn
    ? 'Your shift is ending. Decide for each event where it goes in the handover form.'
    : 'Smjena ti se završava. Za svaki događaj odluči gdje ide u obrazac primopredaje.';

  const check = () => {
    stopSpeech();
    setChecked(true);
    if (score === notes.length) apronAudio.playSuccess();
    else apronAudio.playWarning();
    onScroll?.();
  };
  const again = () => {
    apronAudio.playClick();
    setNotes(buildHandover());
    setChosen({});
    setChecked(false);
    onScroll?.();
  };

  return (
    <div data-handover={checked ? score : undefined}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#0E2439]">
            {checked ? (isEn ? `Correct: ${score} of ${notes.length}` : `Tačno: ${score} od ${notes.length}`) : isEn ? 'Shift handover' : 'Primopredaja smjene'}
          </p>
          {!checked && <p className="mt-0.5 text-[13px] leading-snug text-[#334155]">{intro}</p>}
        </div>
        {!checked && <SpeakButton id="handover_intro" text={`${intro} ${notes.map((n) => pick(n.text, language)).join(' ')}`} compact lang={language} />}
      </div>

      <ul className="mt-2 space-y-1.5">
        {notes.map((n) => {
          const ok = right(n);
          return (
            <li key={n.id} className={`rounded-xl px-3 py-2 ${checked ? (ok ? 'bg-[#DCFCE7]' : 'bg-[#FEE2E2]') : 'bg-[#F1F5F9]'}`}>
              <label htmlFor={`ho_${n.id}`} className="block text-[13px] leading-snug font-semibold text-[#0E2439]">{pick(n.text, language)}</label>
              {checked ? (
                <p className={`mt-1 flex items-start gap-1.5 text-xs ${ok ? 'text-[#14532D]' : 'text-[#7F1D1D]'}`}>
                  {ok ? <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0" /> : <XCircle className="mt-px h-3.5 w-3.5 shrink-0" />}
                  <span>{label(n.field ?? 'none')}{!ok && ` (${isEn ? 'you chose' : 'izabrao si'}: ${label(chosen[n.id]).toLowerCase()})`}</span>
                </p>
              ) : (
                <select
                  id={`ho_${n.id}`}
                  data-note={n.id}
                  value={chosen[n.id] ?? ''}
                  onChange={(e) => setChosen((c) => ({ ...c, [n.id]: e.target.value }))}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-2 text-sm text-[#0E2439]"
                >
                  <option value="" disabled>{isEn ? 'Choose the section' : 'Izaberi dio obrasca'}</option>
                  {[...HANDOVER_FIELDS.map((f) => f.id as string), 'none'].map((id) => <option key={id} value={id}>{label(id)}</option>)}
                </select>
              )}
            </li>
          );
        })}
      </ul>

      {!checked && (
        <button type="button" data-handover-check disabled={notes.some((n) => !chosen[n.id])} onClick={check} className="mt-2.5 min-h-[46px] w-full rounded-xl bg-[#0B3B60] text-xs font-bold text-white disabled:opacity-40 active:scale-[0.98]">
          {isEn ? 'Check the form' : 'Provjeri obrazac'}
        </button>
      )}

      {checked && (
        <>
          <p className="mt-3 text-sm font-bold text-[#0E2439]">{isEn ? 'A well completed form' : 'Kako izgleda dobro popunjen obrazac'}</p>
          <dl className="mt-1.5 divide-y divide-[#E2E8F0] rounded-xl border border-[#CBD5E1] px-3">
            {HANDOVER_FIELDS.map((f) => {
              const entry = notes.find((n) => n.field === f.id)?.entry;
              const answer = entry ? (f.fine === 'DA' ? 'NE' : 'DA') : f.fine;
              return (
                <div key={f.id} className="py-2 text-xs leading-relaxed">
                  <dt className="flex items-start justify-between gap-3 text-[#475569]">
                    <span>{pick(f.question, language)}</span>
                    <strong className="shrink-0 text-[#0E2439]">{isEn ? (answer === 'DA' ? 'YES' : 'NO') : answer}</strong>
                  </dt>
                  {entry && <dd className="mt-0.5 font-semibold text-[#0E2439]">{pick(entry, language)}</dd>}
                </div>
              );
            })}
          </dl>
          <p className="mt-1.5 text-xs text-[#475569]">{isEn ? 'Both the person handing over and the person taking over sign.' : 'Potpisuju i osoba koja predaje i osoba koja preuzima smjenu.'}</p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button type="button" onClick={again} className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#0B3B60] bg-white text-xs font-semibold text-[#0B3B60] active:scale-[0.98]">
              <RotateCcw className="h-4 w-4" />
              {isEn ? 'New shift' : 'Nova smjena'}
            </button>
            <button type="button" data-handover-questions onClick={() => { apronAudio.playClick(); setQuestions(true); }} className="min-h-[46px] rounded-xl bg-[#0B3B60] text-xs font-semibold text-white active:scale-[0.98]">
              {isEn ? 'Go to questions' : 'Idi na pitanja'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
