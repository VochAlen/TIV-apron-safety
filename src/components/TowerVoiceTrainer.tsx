import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { PhraseologyLine } from '../data/smatsaAgreement';
import type { AppLang } from '../utils/progressStore';
import { chooseTaxiway, type RadioStatus } from '../utils/radioCheck';
import { RadioTurn } from './RadioTurn';

interface Props {
  title: string;
  lines: PhraseologyLine[];
  language: AppLang;
}

/** Practises a whole exchange with the tower. Mount with a key per dialogue. */
export const TowerVoiceTrainer: React.FC<Props> = ({ title, lines, language }) => {
  const isEn = language === 'en';
  const [twy] = useState<'A' | 'B'>(() => (Math.random() < 0.5 ? 'A' : 'B'));
  const shown = useMemo(() => chooseTaxiway(lines, twy), [lines, twy]);
  const turns = useMemo(() => shown.map((l, i) => (l.speaker !== 'KL' ? i : -1)).filter((i) => i >= 0), [shown]);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<Record<number, RadioStatus>>({});
  const i = turns[step];
  const prev = shown[i - 1];
  return (
    <div className="rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-3.5" data-trainer>
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#0E2439]">{title}</p>
          <p className="text-xs text-[#475569]">
            {isEn ? 'Your call' : 'Tvoja poruka'} {step + 1}/{turns.length} · {isEn ? 'channel 1' : 'kanal 1'}
          </p>
        </div>
        <div className="flex gap-1" aria-hidden="true">
          {turns.map((t, k) => (
            <span key={t} className={`h-2.5 w-2.5 rounded-full ${status[k] === 'pass' ? 'bg-[#15803D]' : status[k] ? 'bg-[#DC2626]' : k === step ? 'bg-[#0B3B60]' : 'bg-[#CBD5E1]'}`} />
          ))}
        </div>
      </div>
      <div className="mt-3">
        <RadioTurn key={step} line={shown[i]} tower={prev?.speaker === 'KL' ? prev : null} language={language} mode="practice" onResult={(ev) => setStatus((s) => ({ ...s, [step]: ev.status }))} />
      </div>
      {turns.length > 1 && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)} className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0E2439] disabled:opacity-40">
            <ArrowLeft className="h-4 w-4" />
            {isEn ? 'Previous' : 'Prethodna'}
          </button>
          <button type="button" disabled={step + 1 >= turns.length} onClick={() => setStep(step + 1)} className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#0B3B60] bg-white text-xs font-semibold text-[#0B3B60] disabled:opacity-40">
            {isEn ? 'Next' : 'Sljedeća'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
