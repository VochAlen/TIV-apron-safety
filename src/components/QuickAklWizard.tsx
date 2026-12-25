import React, { useState } from 'react';
import {
  AlertTriangle,
  Bird,
  CheckSquare,
  Compass,
  HardHat,
  Mic,
  Phone,
  PlaneTakeoff,
  Radio,
  RotateCcw,
  Shield,
  Square,
  Trees,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import { AKL_QUICK_GUIDES, type QuickAklGuide } from '../data/aklQuickGuides';
import { apronAudio } from '../utils/audio';
import type { AppLang } from '../utils/progressStore';
import { stopSpeech } from '../utils/tts';
import { SpeakButton } from './SpeakButton';
import { EntryPointNote } from './EntryPointNote';
import { TowerVoiceTrainer } from './TowerVoiceTrainer';

interface QuickAklWizardProps {
  language: AppLang;
  compact?: boolean;
}

const ICON_MAP: Record<QuickAklGuide['icon'], React.ComponentType<{ className?: string }>> = {
  runway: PlaneTakeoff,
  fence: Shield,
  inspection: Wrench,
  birds: Bird,
  mowers: Trees,
  works: HardHat,
  tow: Truck,
  followme: Compass,
  emergency: AlertTriangle,
};

export const QuickAklWizard: React.FC<QuickAklWizardProps> = ({ language, compact = false }) => {
  const isEn = language === 'en';
  const [selected, setSelected] = useState<QuickAklGuide | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [showVoiceSim, setShowVoiceSim] = useState(false);

  const openGuide = (g: QuickAklGuide) => {
    apronAudio.playClick();
    setSelected(g);
    setCheckedSteps({});
    setShowVoiceSim(false);
  };

  const closeGuide = () => {
    stopSpeech();
    setSelected(null);
    setShowVoiceSim(false);
  };

  const toggleStep = (key: string) => {
    apronAudio.playClick();
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeSteps = selected ? (isEn ? selected.stepsEn : selected.stepsCg) : [];
  const activeStepsCg = selected ? selected.stepsCg : [];
  const activePrep = selected ? (isEn ? selected.prepEn : selected.prepCg) : [];
  const activeTitle = selected ? (isEn ? selected.buttonLabelEn : selected.buttonLabelCg) : '';
  const activeWarning = selected ? (isEn ? selected.warningEn : selected.warningCg) : undefined;
  const doneCount = activeSteps.filter((_, i) => checkedSteps[`${selected?.id}_${i}`]).length;

  const fullRadioSpeech = selected
    ? selected.phraseology
        .map((l) => `${l.speaker}: ${l.text}`)
        .join(' ')
    : '';

  const fullGuideSpeech = selected
    ? `${activeTitle}. ${
        isEn ? 'Preparation:' : 'Prije polaska:'
      } ${activePrep.join(' ')} ${
        isEn ? 'Steps:' : 'Koraci:'
      } ${activeSteps.map((s, i) => `${i + 1}: ${s}`).join(' ')} ${
        isEn ? 'Tower phraseology:' : 'Frazeologija za komunikaciju sa tornjem:'
      } ${fullRadioSpeech}`
    : '';

  return (
    <div
      className={`rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] ${
        compact ? 'p-4' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0B3B60]">
          <Radio className="h-4 w-4 shrink-0" />
          <span>
            {isEn
              ? 'Quick Action Field Guide · SMATSA v4.0'
              : 'Brzi vodič na terenu · Sporazum SMATSA v4.0'}
          </span>
        </div>
        <h3 className="font-display text-xl font-bold text-[#0E2439]">
          {isEn
            ? 'What do you need to do right now?'
            : 'Šta želiš da uradiš? Izaberi aktivnost:'}
        </h3>
        <p className="text-xs leading-relaxed text-[#475569]">
          {isEn
            ? 'Tap any task to see step-by-step actions, mandatory equipment, key phone numbers, and exact Tower radio phraseology with Text-to-Speech.'
            : 'Dodirni zadatak da odmah vidiš korake, obaveznu opremu, brojeve telefona i tačnu frazeologiju za komunikaciju sa tornjem uz čitanje naglas.'}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {AKL_QUICK_GUIDES.map((g) => {
          const Icon = ICON_MAP[g.icon];
          const isEmergency = g.icon === 'emergency';
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => openGuide(g)}
              className={`flex min-h-[68px] items-start gap-3 rounded-xl border p-3.5 text-left transition active:scale-[0.98] ${
                isEmergency
                  ? 'border-[#FECACA] bg-[#FEF2F2] hover:border-[#DC2626]'
                  : 'border-[#CBD5E1] bg-white hover:border-[#0B3B60]'
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  isEmergency
                    ? 'bg-[#FEE2E2] text-[#B91C1C]'
                    : 'bg-[#EEF4FA] text-[#0B3B60]'
                }`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className={`text-sm font-bold leading-snug ${
                    isEmergency ? 'text-[#991B1B]' : 'text-[#0E2439]'
                  }`}
                >
                  {isEn ? g.buttonLabelEn : g.buttonLabelCg}
                </div>
                <div className="mt-0.5 text-[11px] leading-snug text-[#64748B]">
                  {isEn ? g.shortDescEn : g.shortDescCg}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Bottom Sheet for Selected Field Task */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E2439]/60 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeTitle}
        >
          <div className="animate-sheet-up max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-2xl pb-safe">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#CBD5E1] sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono-num text-[11px] font-semibold text-[#0B3B60]">
                  {selected.refSection}
                </p>
                <h3 className="font-display mt-0.5 text-2xl font-bold text-[#0E2439]">
                  {activeTitle}
                </h3>
                <p className="mt-0.5 text-xs text-[#475569]">
                  {isEn ? selected.shortDescEn : selected.shortDescCg}
                </p>
              </div>
              <button
                type="button"
                aria-label={isEn ? 'Close' : 'Zatvori'}
                onClick={closeGuide}
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#475569] hover:bg-[#F1F5F9] active:scale-[0.98]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Dual TTS Controls */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <SpeakButton
                id={`quick_full_${selected.id}`}
                text={fullGuideSpeech}
                label={isEn ? 'Read steps & radio' : 'Pročitaj korake i radio'}
                lang={language}
              />
              {selected.phraseology.length > 0 && (
              <SpeakButton
                id={`quick_radio_${selected.id}`}
                text={fullRadioSpeech}
                label={isEn ? 'Read Tower radio only' : 'Samo frazeologija'}
                lang="cg"
              />
              )}
            </div>

            {/* Warning Banner */}
            {activeWarning && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#FDBA74] bg-[#FFF7ED] p-3 text-xs font-semibold text-[#9A3412]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{activeWarning}</span>
              </div>
            )}

            {/* Pre-departure equipment */}
            <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <h4 className="text-xs font-bold text-[#0E2439]">
                {isEn ? 'Before departing (mandatory)' : 'Prije polaska (obavezno)'}
              </h4>
              <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-[#334155]">
                {activePrep.map((p, i) => (
                  <li key={i}>• {p}</li>
                ))}
              </ul>
            </div>

            {/* Interactive Step-by-Step Checklist */}
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0E2439]">
                  {isEn ? 'Steps to follow' : 'Koraci koje treba uraditi'}
                </h4>
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-xs font-bold text-[#0B3B60]">
                    {doneCount}/{activeSteps.length}
                  </span>
                  {doneCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        apronAudio.playClick();
                        setCheckedSteps({});
                      }}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-[#475569] hover:bg-[#F1F5F9]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>{isEn ? 'Reset' : 'Reset'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2 divide-y divide-[#F1F5F9] rounded-xl border border-[#E2E8F0] bg-white px-3">
                {activeSteps.map((step, i) => {
                  const key = `${selected.id}_${i}`;
                  const checked = !!checkedSteps[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleStep(key)}
                      aria-pressed={checked}
                      className="flex min-h-[48px] w-full items-start gap-2.5 py-2.5 text-left transition active:scale-[0.99]"
                    >
                      {checked ? (
                        <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
                      ) : (
                        <Square className="mt-0.5 h-5 w-5 shrink-0 text-[#64748B]" />
                      )}
                      <span
                        className={`text-xs leading-relaxed sm:text-sm ${
                          checked ? 'text-[#15803D] line-through' : 'text-[#0E2439]'
                        }`}
                      >
                        <strong className="font-mono-num mr-1">{i + 1}.</strong>
                        {step}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Exact Tower Phraseology */}
            <div className="mt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-sm font-bold text-[#0E2439]">
                  <Radio className="h-4 w-4 text-[#0B3B60]" />
                  <span>
                    {isEn
                      ? 'Tower Communication Phraseology (Channel 1)'
                      : 'Frazeologija za komunikaciju sa tornjem (kanal 1)'}
                  </span>
                </h4>
                {selected.phraseology.length > 0 && <button
                  type="button"
                  onClick={() => {
                    apronAudio.playClick();
                    setShowVoiceSim((v) => !v);
                  }}
                  aria-pressed={showVoiceSim}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition active:scale-[0.97] ${
                    showVoiceSim
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-[#0B3B60] text-white'
                  }`}
                >
                  <Mic className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {showVoiceSim
                      ? isEn
                        ? 'Hide voice drill'
                        : 'Sakrij glasovnu'
                      : isEn
                        ? 'Respond verbally (Mic)'
                        : 'Odgovori glasovno'}
                  </span>
                </button>}
              </div>
              {selected.phraseologyNoteCg && (
                <p className="mt-2 rounded-xl bg-[#FFF7ED] px-3 py-2 text-xs leading-relaxed text-[#7C2D12]">
                  {isEn ? selected.phraseologyNoteEn : selected.phraseologyNoteCg}
                </p>
              )}
              {selected.phraseology.length > 0 && (
                <p className="mt-2 text-[11px] text-[#475569]">
                  {isEn ? 'Verbatim from Article 10 (in Montenegrin). The English line is a working translation, not part of the Agreement.' : 'Doslovno iz člana 10 Sporazuma o koordinaciji.'}
                </p>
              )}
              {/„E[AB]“/.test(selected.phraseology.map((l) => l.text).join(' ') + activeStepsCg.join(' ')) && <EntryPointNote language={language} />}
              {showVoiceSim && (
                <div className="mt-2.5">
                  <TowerVoiceTrainer
                    key={selected.id}
                    title={activeTitle}
                    lines={selected.phraseology}
                    language={language}
                  />
                </div>
              )}
              <div className="mt-2 space-y-2">
                {selected.phraseology.map((line, i) => {
                  const isTower = line.speaker === 'KL';
                  return (
                    <div
                      key={i}
                      className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        isTower
                          ? 'border border-[#BFDBFE] bg-[#EEF4FA] text-[#0E2439]'
                          : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                      }`}
                    >
                      <span
                        className={`font-bold ${isTower ? 'text-[#0B3B60]' : 'text-[#9A3412]'}`}
                      >
                        {line.speaker}:
                      </span>{' '}
                      {line.text}
                      {isEn && <span className="mt-1 block text-[11px] text-[#64748B]">{line.textEn}</span>}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Phone Numbers */}
            {selected.phones.length > 0 && <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0E2439]">
                <Phone className="h-3.5 w-3.5 text-[#0B3B60]" />
                <span>{isEn ? 'Key contacts (Annex 2)' : 'Ključni kontakti (Prilog 2)'}</span>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {selected.phones.map((p) => (
                  <div
                    key={p.labelCg}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs"
                  >
                    <span className="truncate text-[#334155]">
                      {isEn ? p.labelEn : p.labelCg}
                    </span>
                    <span className="font-mono-num shrink-0 font-bold text-[#0B3B60]">
                      {p.number}
                    </span>
                  </div>
                ))}
              </div>
            </div>}

            <button
              type="button"
              onClick={closeGuide}
              className="mt-5 min-h-[48px] w-full rounded-xl bg-[#0B3B60] text-sm font-semibold text-white active:scale-[0.98]"
            >
              {isEn ? 'Close guide' : 'Zatvori uputstvo'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
