import React, { useEffect } from 'react';
import { CheckCircle2, Play, X } from 'lucide-react';
import { COMMON_DUTIES, DUTIES } from '../data/duties';
import { MISSIONS } from '../data/procedureData';
import { pick, ROLES, type RoleId } from '../game/types';
import { getMissionCopy } from '../utils/i18n';
import type { AppLang, StoredProgress } from '../utils/progressStore';
import { stopSpeech } from '../utils/tts';
import { DutyArt } from './DutyArt';
import { RolePicker } from './QuizRunner';
import { SpeakButton } from './SpeakButton';

interface Props {
  language: AppLang;
  role: RoleId | null;
  completed: StoredProgress['completedMissions'];
  onRole: (role: RoleId | null) => void;
  onLaunch: (missionId: string) => void;
  onClose: () => void;
}

/** One page per role: what the procedures ask of me, and a mission that practises each duty. */
export const DutiesSheet: React.FC<Props> = ({ language, role, completed, onRole, onLaunch, onClose }) => {
  const isEn = language === 'en';
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
      stopSpeech();
    };
  }, []);
  const duties = role ? [...DUTIES[role], ...COMMON_DUTIES] : [];
  const done = duties.filter((x) => completed[x.mission]).length;
  const label = role ? pick(ROLES.find((r) => r.id === role)!.label, language) : '';

  return (
    <div role="dialog" aria-modal="true" data-duties aria-label={isEn ? 'My duties' : 'Moje dužnosti'} className="pt-safe pb-safe fixed inset-0 z-50 overflow-y-auto bg-[#F4F7FA]">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-1.5">
        <p className="text-sm font-bold text-[#0E2439]">{isEn ? 'My duties' : 'Moje dužnosti'}</p>
        <button type="button" onClick={onClose} className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F1F5F9] px-3 text-xs font-semibold text-[#0E2439] active:scale-[0.98]">
          <X className="h-4 w-4" />
          {isEn ? 'Close' : 'Zatvori'}
        </button>
      </div>
      <div className="mx-auto max-w-3xl p-4">
        <RolePicker language={language} role={role} onRole={onRole} hideAll />
        {!role && <p className="mt-6 text-base font-semibold text-[#0E2439]">{isEn ? 'Choose your role to see your duties.' : 'Izaberi svoju ulogu da vidiš svoje dužnosti.'}</p>}
        {role && (
          <>
            <div className="mt-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl leading-tight font-bold text-[#0E2439]">{label}</h2>
                <p className="mt-0.5 text-sm font-semibold text-[#15803D]">{isEn ? `Practised ${done} of ${duties.length}` : `Uvježbano ${done} od ${duties.length}`}</p>
              </div>
              <SpeakButton id={`duties_${role}`} text={`${label}. ${duties.map((x, i) => `${i + 1}. ${pick(x.text, language)}`).join(' ')}`} compact lang={language} />
            </div>
            <ol className="mt-4 divide-y divide-[#E2E8F0] rounded-2xl border border-[#CBD5E1] bg-white px-3 sm:px-4">
              {duties.map((x) => {
                const mission = MISSIONS.find((m) => m.id === x.mission)!;
                return (
                  <li key={x.text.cg} className="flex items-start gap-3 py-3.5">
                    <DutyArt picture={x.picture} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] leading-snug font-semibold text-[#0E2439]">{pick(x.text, language)}</p>
                      <p className="mt-1 text-xs text-[#475569]">{x.ref}</p>
                      <button
                        type="button"
                        data-practise={x.mission}
                        aria-label={`${isEn ? 'Practise this' : 'Vježbaj ovo'}: ${getMissionCopy(mission, language).title}`}
                        onClick={() => onLaunch(x.mission)}
                        className={`mt-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-xs font-bold active:scale-[0.98] ${completed[x.mission] ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#0B3B60] text-white'}`}
                      >
                        {completed[x.mission] ? <CheckCircle2 className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                        {completed[x.mission] ? (isEn ? 'Practise again' : 'Vježbaj ponovo') : isEn ? 'Practise this' : 'Vježbaj ovo'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
            <p className="mt-3 text-xs leading-relaxed text-[#475569]">
              {isEn ? 'A short overview. The full text is in the procedures.' : 'Ovo je kratak pregled. Potpun tekst je u procedurama.'}
            </p>
          </>
        )}
      </div>
    </div>
  );
};
