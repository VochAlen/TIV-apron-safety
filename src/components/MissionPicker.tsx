import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, ClipboardList, Play } from 'lucide-react';
import { MISSIONS } from '../data/procedureData';
import { ROLES, type RoleId } from '../game/types';
import { apronAudio } from '../utils/audio';
import { getMissionCopy, UI_TEXT } from '../utils/i18n';
import type { AppLang, StoredProgress } from '../utils/progressStore';
import { RolePicker } from './QuizRunner';

const COLLAPSED = 6;

interface Props {
  language: AppLang;
  role: RoleId | null;
  completed: StoredProgress['completedMissions'];
  onRole: (role: RoleId | null) => void;
  onLaunch: (missionId: string) => void;
  onDuties: () => void;
}

/** Role, progress, one tap to the next mission, and the mission cards with unfinished ones first. */
export const MissionPicker: React.FC<Props> = ({ language, role, completed, onRole, onLaunch, onDuties }) => {
  const [showAll, setShowAll] = useState(false);
  const t = UI_TEXT[language].home;
  const isEn = language === 'en';

  const allowed = ROLES.find((r) => r.id === role)?.missions;
  const list = MISSIONS.filter((m) => !allowed || allowed.includes(m.id));
  // Free drive has no score, so it does not count towards progress
  const scored = list.filter((m) => m.id !== 'free_drive');
  const done = scored.filter((m) => completed[m.id]).length;
  const next = scored.find((m) => !completed[m.id]);
  const ordered = [...list.filter((m) => !completed[m.id]), ...list.filter((m) => completed[m.id])];
  const visible = showAll ? ordered : ordered.slice(0, COLLAPSED);

  return (
    <section id="missions" data-missions className="border-b border-[#BFDBFE] bg-[#E0F2FE]">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <h2 className="font-display text-3xl font-bold text-[#0E2439] sm:text-4xl">{t.chooseMission}</h2>
          <p className="text-base font-bold text-[#0B3B60]">{t.completedOf(done, scored.length)}</p>
        </div>
        <div className="mt-2.5 h-3 overflow-hidden rounded-full bg-white" role="progressbar" aria-label={t.completedOf(done, scored.length)} aria-valuemin={0} aria-valuemax={scored.length} aria-valuenow={done}>
          <div className="h-full rounded-full bg-[#15803D] transition-[width]" style={{ width: `${(done / scored.length) * 100}%` }} />
        </div>

        <h3 className="mt-5 mb-2 text-base font-bold text-[#0E2439]">{isEn ? 'Your role on the apron' : 'Tvoja uloga na platformi'}</h3>
        <RolePicker language={language} role={role} onRole={onRole} />

        <button
          type="button"
          data-open-duties
          onClick={onDuties}
          className="mt-3 flex min-h-[60px] w-full items-center gap-3 rounded-2xl border-2 border-[#0B3B60] bg-white px-4 py-2.5 text-left text-[#0E2439] transition active:scale-[0.99] sm:w-auto sm:min-w-[380px]"
        >
          <ClipboardList className="h-6 w-6 shrink-0 text-[#0B3B60]" />
          <span className="min-w-0">
            <span className="block text-lg leading-snug font-bold">{isEn ? 'My duties' : 'Moje dužnosti'}</span>
            <span className="block text-[13px] leading-snug text-[#475569]">{isEn ? 'What the procedures ask of your role, on one page' : 'Šta procedure traže od tvoje uloge, na jednoj strani'}</span>
          </span>
        </button>

        {next && (
          <button
            type="button"
            data-next-mission={next.id}
            onClick={() => onLaunch(next.id)}
            className="mt-5 flex min-h-[64px] w-full items-center gap-3 rounded-2xl bg-[#F5B400] px-4 py-3 text-left text-[#0E2439] transition active:scale-[0.99] sm:w-auto sm:min-w-[380px]"
          >
            <Play className="h-6 w-6 shrink-0 fill-current" />
            <span className="min-w-0">
              <span className="block text-xs font-semibold">{done === 0 ? (isEn ? 'Start with' : 'Počni od misije') : isEn ? 'Your next mission' : 'Tvoja sljedeća misija'}</span>
              <span className="block text-lg leading-snug font-bold">{getMissionCopy(next, language).title}</span>
            </span>
          </button>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((m) => {
            const result = completed[m.id];
            const copy = getMissionCopy(m, language);
            return (
              <button
                key={m.id}
                type="button"
                data-mission-card={m.id}
                onClick={() => onLaunch(m.id)}
                className={`flex items-center gap-3.5 rounded-2xl border bg-white p-3.5 text-left transition active:scale-[0.98] ${result ? 'border-[#86EFAC]' : 'border-[#93C5FD]'}`}
              >
                <span className={`font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-bold text-white ${result ? 'bg-[#15803D]' : 'bg-[#0B3B60]'}`}>
                  {result ? <CheckCircle2 className="h-6 w-6" /> : m.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base leading-snug font-bold text-[#0E2439]">{copy.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-[#475569]">{copy.subtitle}</span>
                  {result && <span className="mt-0.5 block text-xs font-bold text-[#15803D]">{result.score} {t.pointsSuffix}</span>}
                </span>
              </button>
            );
          })}
        </div>

        {ordered.length > COLLAPSED && (
          <button
            type="button"
            data-show-all
            aria-expanded={showAll}
            onClick={() => {
              apronAudio.playClick();
              setShowAll((v) => !v);
            }}
            className="mt-3 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#0B3B60] bg-white text-sm font-bold text-[#0B3B60] transition active:scale-[0.99]"
          >
            {showAll ? (isEn ? 'Show fewer' : 'Prikaži manje') : isEn ? `Show all missions (${ordered.length})` : `Prikaži sve misije (${ordered.length})`}
            {showAll ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </button>
        )}
      </div>
    </section>
  );
};
