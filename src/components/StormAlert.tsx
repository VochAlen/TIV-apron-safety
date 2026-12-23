import React, { useEffect } from 'react';
import { ChevronRight, CloudLightning, ExternalLink, X } from 'lucide-react';
import { SAWAS_LEVELS, STORM_BASIS_LABEL, STORM_STEPS, type StormBasis } from '../data/storm';
import { pick } from '../game/types';
import type { AppLang } from '../utils/progressStore';
import { stopSpeech } from '../utils/tts';
import { SpeakButton } from './SpeakButton';

const BASIS_CLASS: Record<StormBasis, string> = {
  rule: 'bg-[#B91C1C] text-white',
  agreement: 'bg-[#0B3B60] text-white',
  easa: 'bg-[#DBEAFE] text-[#1E3A8A]',
  practice: 'bg-[#E2E8F0] text-[#334155]',
};

/** Always visible under the header, on every tab. */
export const StormBar: React.FC<{ language: AppLang; onOpen: () => void }> = ({ language, onOpen }) => {
  const isEn = language === 'en';
  return (
    <button
      type="button"
      data-storm-bar
      onClick={onOpen}
      className="flex h-9 w-full items-center justify-center gap-2 bg-[#B91C1C] px-3 text-[13px] font-semibold text-white active:bg-[#991B1B]"
    >
      <CloudLightning className="h-4 w-4 shrink-0" />
      <span className="truncate">
        <span className="sm:hidden">{isEn ? 'Thunder? Stop refuelling and servicing' : 'Grmi? Prekini točenje i opsluživanje'}</span>
        <span className="hidden sm:inline">{isEn ? 'Thunderstorm? Stop refuelling and servicing, take shelter' : 'Grmljavina? Prekini točenje goriva i opsluživanje, skloni se'}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0" />
    </button>
  );
};

/** Link only: Blitzortung does not allow its data in storm warning systems. */
const LIVE_MAP_URL = 'https://www.lightningmaps.org/#m=ses;t=3;s=0;o=0;b=0.00;ts=0;z=10;y=42.4084;x=18.7652;d=2;dl=2;dc=0;';

export const StormRules: React.FC<{ language: AppLang; onPractice?: () => void }> = ({ language, onPractice }) => {
  const isEn = language === 'en';
  const speech = STORM_STEPS.map((s, i) => `${i + 1}. ${pick(s.title, language)}. ${pick(s.body, language)}`).join(' ');
  return (
    <div data-storm-rules>
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-2xl font-bold text-[#0E2439]">{isEn ? 'Thunderstorm on the apron' : 'Grmljavina na platformi'}</h2>
        <SpeakButton id="storm_rules" text={speech} compact label={isEn ? 'Read aloud' : 'Čitaj naglas'} lang={language} />
      </div>
      <ol className="mt-3 space-y-2.5">
        {STORM_STEPS.map((s, i) => (
          <li key={s.title.cg} className={`flex gap-3 rounded-xl border p-3 ${s.basis === 'rule' ? 'border-[#FCA5A5] bg-[#FEF2F2]' : 'border-[#E2E8F0] bg-white'}`}>
            <span className="font-mono-num text-lg leading-6 font-bold text-[#B91C1C]">{i + 1}</span>
            <div className="min-w-0">
              <p className="text-[15px] font-bold text-[#0E2439]">{pick(s.title, language)}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-[#334155]">{pick(s.body, language)}</p>
              <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#475569]">
                <span className={`rounded-md px-1.5 py-0.5 font-semibold ${BASIS_CLASS[s.basis]}`}>{pick(STORM_BASIS_LABEL[s.basis], language)}</span>
                {s.ref}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <h3 className="mt-5 text-sm font-bold text-[#0E2439]">{isEn ? 'What SAWAS shows (Agreement, 5.3)' : 'Šta piše na SAWAS-u (Sporazum, 5.3)'}</h3>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SAWAS_LEVELS.map((l) => (
          <div key={l.code} className={`flex items-center gap-3 rounded-xl border p-3 ${l.tone === 'red' ? 'border-[#FCA5A5] bg-[#FEF2F2]' : 'border-[#FCD34D] bg-[#FFFBEB]'}`}>
            <span className="font-mono-num text-base font-bold text-[#0E2439]">{l.code}</span>
            <span className="text-sm text-[#334155]">{pick(l.range, language)}</span>
          </div>
        ))}
      </div>

      <a
        data-storm-map
        href={LIVE_MAP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#0B3B60] bg-white text-sm font-bold text-[#0B3B60] active:scale-[0.98]"
      >
        {isEn ? 'See live lightning' : 'Vidi grmljavinu uživo'}
        <ExternalLink className="h-4 w-4 shrink-0" />
      </a>
      <p className="mt-1.5 text-center text-xs text-[#475569]">
        {isEn ? 'For information only. SAWAS and OC decide when work stops and resumes. Needs internet.' : 'Samo informativno. Za prekid i nastavak rada važe SAWAS i OC. Potreban je internet.'}
      </p>

      <p className="mt-4 text-xs leading-relaxed text-[#475569]">
        {isEn
          ? 'The regulation requires refuelling to stop and the aerodrome to have a procedure for adverse weather (ADR.OPS.B.050). It sets no distance or waiting time. Steps marked “Good practice” apply once the aerodrome adopts them in its own procedure. This app does not track real weather.'
          : 'Propis traži prekid točenja goriva i da aerodrom ima proceduru za nepovoljno vrijeme (ADR.OPS.B.050). Ne propisuje udaljenost ni vrijeme čekanja. Koraci sa oznakom „Dobra praksa“ obavezuju tek kada ih aerodrom usvoji svojom procedurom. Aplikacija ne prati stvarno vrijeme.'}
      </p>

      {onPractice && (
        <button type="button" data-storm-practice onClick={onPractice} className="mt-4 min-h-[48px] w-full rounded-xl bg-[#0B3B60] text-sm font-bold text-white active:scale-[0.98]">
          {isEn ? 'Practise the thunderstorm mission' : 'Vježbaj misiju Grmljavina'}
        </button>
      )}
    </div>
  );
};

export const StormSheet: React.FC<{ language: AppLang; onClose: () => void; onPractice: () => void }> = ({ language, onClose, onPractice }) => {
  const isEn = language === 'en';
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      stopSpeech();
    };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={isEn ? 'Thunderstorm on the apron' : 'Grmljavina na platformi'} className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E2439]/60 sm:items-center sm:p-4" onClick={onClose}>
      <div className="animate-sheet-up pb-safe max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-[#F8FAFC] p-5 shadow-2xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 flex justify-end">
          <button type="button" onClick={onClose} className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#E2E8F0] px-3 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
            <X className="h-4 w-4" />
            {isEn ? 'Close' : 'Zatvori'}
          </button>
        </div>
        <StormRules language={language} onPractice={onPractice} />
      </div>
    </div>
  );
};
