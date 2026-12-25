import React, { useMemo, useRef, useState } from 'react';
import { SHOW_CONTACTS } from '../config';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Mic,
  Phone,
  Radio,
  ShieldAlert,
} from 'lucide-react';
import {
  SMATSA_ABBREVIATIONS,
  SMATSA_CRITICAL_EVENTS,
  SMATSA_META,
  SMATSA_PHONE_DIRECTORY,
  SMATSA_PHRASEOLOGY,
} from '../data/smatsaAgreement';
import { apronAudio } from '../utils/audio';
import type { AppLang } from '../utils/progressStore';
import { QuickAklWizard } from './QuickAklWizard';
import { SpeakButton } from './SpeakButton';
import { TowerVoiceTrainer } from './TowerVoiceTrainer';

type PanelTab = 'phraseology' | 'phones' | 'events' | 'abbr' | 'meta';

interface SmatsaAgreementPanelProps {
  language: AppLang;
}

export const SmatsaAgreementPanel: React.FC<SmatsaAgreementPanelProps> = ({ language }) => {
  const isEn = language === 'en';
  const [panelTab, setPanelTab] = useState<PanelTab>('phraseology');
  const [showPdf, setShowPdf] = useState(false);
  const [voicePracticeId, setVoicePracticeId] = useState<string | null>(null);
  const trainerAnchorRef = useRef<HTMLDivElement | null>(null);

  const allPhraseologySpeech = useMemo(
    () =>
      SMATSA_PHRASEOLOGY.map((ex) => {
        const title = isEn ? ex.titleEn : ex.titleCg;
        const lines = ex.lines
          .map((l) => `${l.speaker}: ${l.text}`)
          .join(' ');
        return `${ex.section}. ${title}. ${lines}`;
      }).join(' '),
    [isEn]
  );

  const tabs: { id: PanelTab; label: string }[] = [
    {
      id: 'phraseology',
      label: isEn ? `Tower Radio (${SMATSA_PHRASEOLOGY.length})` : `Frazeologija (${SMATSA_PHRASEOLOGY.length})`,
    },
    ...(SHOW_CONTACTS ? [{ id: 'phones' as const, label: isEn ? 'Phone List' : 'Imenik' }] : []),
    { id: 'events', label: isEn ? 'Critical Events' : 'Kritični događaji' },
    { id: 'abbr', label: isEn ? 'Abbreviations' : 'Skraćenice' },
    { id: 'meta', label: isEn ? 'Signatories' : 'Potpisnici' },
  ];

  return (
    <section className="mt-6 overflow-hidden rounded-3xl border border-[#CBD5E1] bg-white">
      {/* Header banner */}
      <div className="bg-gradient-to-r from-[#0B2338] to-[#0B3B60] p-4 text-white sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#BAE6FD]">
              {isEn ? 'Version' : 'Verzija'} {SMATSA_META.version} · {SMATSA_META.date} ·{' '}
              {isEn ? SMATSA_META.statusEn : SMATSA_META.statusCg} · {SMATSA_META.pages}{' '}
              {isEn ? 'pages' : 'str.'}
            </p>
            <h2 className="font-display mt-0.5 text-2xl font-bold tracking-tight text-white">
              {isEn ? SMATSA_META.titleEn : SMATSA_META.titleCg}
            </h2>
            <p className="mt-1 text-xs text-[#E2E8F0]">
              {SMATSA_META.smatsaRef} · {SMATSA_META.adRef}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {SMATSA_META.pdfPath && (
            <>
            <button
              type="button"
              onClick={() => {
                apronAudio.playClick();
                setShowPdf((v) => !v);
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#F5B400] px-3.5 text-xs font-bold text-[#0E2439] whitespace-nowrap transition active:scale-[0.98]"
            >
              <FileText className="h-4 w-4 shrink-0" />
              <span>
                {showPdf
                  ? isEn
                    ? 'Hide full PDF'
                    : 'Sakrij PDF'
                  : isEn
                    ? 'View full PDF (50p)'
                    : 'Prikaži cio sporazum (50 str.)'}
              </span>
              {showPdf ? (
                <ChevronUp className="h-4 w-4 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" />
              )}
            </button>
            <a
              href={SMATSA_META.pdfPath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3 text-xs font-semibold text-white whitespace-nowrap transition active:scale-[0.98]"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span>{isEn ? 'Open PDF' : 'Otvori PDF'}</span>
            </a>
            </>
            )}
          </div>
        </div>
      </div>

      {/* Inline Full 50-Page PDF Viewer (lazy-mounted) */}
      {showPdf && (
        <div className="border-b border-[#E2E8F0] bg-[#F1F5F9] p-3 sm:p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#334155]">
            <span className="font-semibold">
              {isEn
                ? 'Complete official document — 50 pages'
                : 'Kompletan zvanični dokument — 50 stranica'}
            </span>
            <a
              href={SMATSA_META.pdfPath}
              download
              className="font-semibold text-[#0B3B60] underline underline-offset-2"
            >
              {isEn ? 'Download PDF' : 'Preuzmi PDF'}
            </a>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-white">
            <iframe
              src={SMATSA_META.pdfPath}
              title={isEn ? SMATSA_META.titleEn : SMATSA_META.titleCg}
              className="h-[68dvh] min-h-[440px] w-full"
            />
          </div>
          <p className="mt-2 text-[11px] text-[#64748B]">
            {isEn
              ? 'On mobile browsers that do not render PDFs inline, use the "Open PDF" or "Download PDF" button above.'
              : 'Ako mobilni pretraživač ne prikazuje PDF ugrađeno, koristite dugme „Otvori PDF“ ili „Preuzmi PDF“ iznad.'}
          </p>
        </div>
      )}

      {/* Sub-navigation tabs */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 sm:px-5">
        {tabs.map((tab) => {
          const active = panelTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                apronAudio.playClick();
                setPanelTab(tab.id);
              }}
              aria-pressed={active}
              className={`min-h-[40px] shrink-0 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap transition active:scale-[0.97] ${
                active
                  ? 'bg-[#0B3B60] text-white'
                  : 'border border-[#E2E8F0] bg-white text-[#334155]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="space-y-5 p-4 sm:p-5">
        <QuickAklWizard language={language} compact />

        {panelTab === 'phraseology' && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <Radio className="mt-0.5 h-4 w-4 shrink-0 text-[#0B3B60]" />
                <div className="text-xs leading-relaxed text-[#334155]">
                  <strong className="text-[#0E2439]">
                    {isEn ? '10.1 General Rule (Mandatory):' : '10.1 Opšte pravilo (obavezno):'}
                  </strong>{' '}
                  {isEn
                    ? 'Every participant must identify themselves, confirm key details, and perform READBACK of every movement clearance on Channel 1.'
                    : 'Svi učesnici se moraju predstaviti, potvrditi bitne djelove poruke i obavezno ponoviti svako izdato odobrenje za kretanje (READBACK) na kanalu 1.'}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    apronAudio.playClick();
                    setVoicePracticeId((prev) =>
                      prev ? null : SMATSA_PHRASEOLOGY[0]?.id ?? null
                    );
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold whitespace-nowrap transition active:scale-[0.97] ${
                    voicePracticeId
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-[#0B3B60] text-white'
                  }`}
                >
                  <Mic className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {voicePracticeId
                      ? isEn
                        ? 'Close Voice Sim'
                        : 'Zatvori glasovnu'
                      : isEn
                        ? 'Voice Readback Sim'
                        : 'Glasovna simulacija'}
                  </span>
                </button>
                <SpeakButton
                  id="smatsa_all_phraseology"
                  text={allPhraseologySpeech}
                  label={isEn ? 'Read all (13)' : 'Pročitaj sve (13)'}
                  lang="cg"
                />
              </div>
            </div>

            {voicePracticeId && (() => {
              const activeEx =
                SMATSA_PHRASEOLOGY.find((item) => item.id === voicePracticeId) ??
                SMATSA_PHRASEOLOGY[0];
              if (!activeEx) return null;
              return (
                <div ref={trainerAnchorRef} className="scroll-mt-20">
                  <TowerVoiceTrainer
                    key={activeEx.id}
                    title={`${activeEx.section} · ${isEn ? activeEx.titleEn : activeEx.titleCg}`}
                    lines={activeEx.lines}
                    language={language}
                  />
                </div>
              );
            })()}

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {SMATSA_PHRASEOLOGY.map((ex) => {
                const title = isEn ? ex.titleEn : ex.titleCg;
                const context = isEn ? ex.contextEn : ex.contextCg;
                const speechText = `${title}. ${ex.lines
                  .map((l) => `${l.speaker}: ${l.text}`)
                  .join(' ')}`;
                return (
                  <article
                    key={ex.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono-num text-[11px] font-bold text-[#0B3B60]">
                            {ex.section}
                          </div>
                          <h3 className="mt-0.5 text-sm font-bold text-[#0E2439]">{title}</h3>
                          <p className="mt-0.5 text-[11px] text-[#64748B]">{context}</p>
                        </div>
                        <SpeakButton
                          id={`smatsa_${ex.id}`}
                          text={speechText}
                          compact
                          label={isEn ? `Read ${ex.section}` : `Pročitaj ${ex.section}`}
                          lang="cg"
                        />
                      </div>

                      <div className="mt-3 space-y-2 border-t border-[#F1F5F9] pt-2.5">
                        {ex.lines.map((l, idx) => {
                          const isTower = l.speaker === 'KL';
                          return (
                            <div
                              key={idx}
                              className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                                isTower
                                  ? 'bg-[#EEF4FA] text-[#0E2439]'
                                  : 'bg-[#F8FAFC] text-[#334155]'
                              }`}
                            >
                              <span
                                className={`font-bold ${
                                  isTower ? 'text-[#0B3B60]' : 'text-[#9A3412]'
                                }`}
                              >
                                {l.speaker}:
                              </span>{' '}
                              {l.text}
                              {isEn && <span className="mt-1 block text-[11px] text-[#64748B]">{l.textEn}</span>}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        apronAudio.playClick();
                        const next = voicePracticeId === ex.id ? null : ex.id;
                        setVoicePracticeId(next);
                        if (next) {
                          window.setTimeout(() => {
                            trainerAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          }, 60);
                        }
                      }}
                      aria-pressed={voicePracticeId === ex.id}
                      className={`mt-3 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition active:scale-[0.98] ${
                        voicePracticeId === ex.id
                          ? 'border-[#0B3B60] bg-[#0B3B60] text-white'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0B3B60] hover:border-[#0B3B60]'
                      }`}
                    >
                      <Mic className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {voicePracticeId === ex.id
                          ? isEn
                            ? 'Practicing above'
                            : 'Aktivno iznad'
                          : isEn
                            ? 'Practice verbally (Mic)'
                            : 'Vježbaj glasovno (Mikrofon)'}
                      </span>
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {panelTab === 'phones' && (
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs text-[#475569]">
              <Phone className="h-4 w-4 shrink-0 text-[#0B3B60]" />
              <span>
                {isEn
                  ? 'Key contacts from Annex 2 (pp. 40–41). Direct lines: 670-extension.'
                  : 'Ključni kontakti iz Priloga 2 (str. 40–41). Direktni brojevi su 670-broj lokala.'}
              </span>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0]">
              <table className="w-full min-w-[360px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]">
                    <th className="px-4 py-2.5 font-semibold">
                      {isEn ? 'Service / Desk' : 'Služba / Lokacija'}
                    </th>
                    <th className="px-3 py-2.5 font-semibold">
                      {isEn ? 'Phone' : 'Br. tel.'}
                    </th>
                    <th className="px-4 py-2.5 font-semibold">
                      {isEn ? 'Ext.' : 'Lokal'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {SMATSA_PHONE_DIRECTORY.map((row) => (
                    <tr key={row.name} className="text-[#0E2439]">
                      <td className="px-4 py-2.5 font-medium">{row.name}</td>
                      <td className="font-mono-num px-3 py-2.5 font-semibold text-[#0B3B60]">
                        {row.phone}
                      </td>
                      <td className="font-mono-num px-4 py-2.5 text-[#475569]">{row.ext}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {panelTab === 'events' && (
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs text-[#475569]">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#B45309]" />
              <span>
                {isEn
                  ? 'Declared temporary capacities during critical events (Annex 5, pp. 44–48).'
                  : 'Privremeni kapaciteti tokom kritičnih događaja (Prilog 5, str. 44–48).'}
              </span>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0]">
              <table className="w-full min-w-[340px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]">
                    <th className="px-4 py-2.5 font-semibold">
                      {isEn ? 'Critical Event' : 'Kritični događaj'}
                    </th>
                    <th className="px-4 py-2.5 font-semibold">
                      {isEn ? 'Capacity' : 'Kapacitet'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {SMATSA_CRITICAL_EVENTS.map((ev) => (
                    <tr key={ev.eventCg} className="text-[#0E2439]">
                      <td className="px-4 py-2.5 font-medium">
                        {isEn ? ev.eventEn : ev.eventCg}
                      </td>
                      <td
                        className={`font-mono-num px-4 py-2.5 font-bold ${
                          ev.capacity === '0' ? 'text-[#B91C1C]' : 'text-[#0B3B60]'
                        }`}
                      >
                        {ev.capacity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {panelTab === 'abbr' && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {SMATSA_ABBREVIATIONS.map((item) => (
              <div
                key={item.abbr}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs"
              >
                <div className="font-mono-num font-bold text-[#0B3B60]">{item.abbr}</div>
                <div className="mt-0.5 text-[#334155]">{isEn ? item.en : item.cg}</div>
              </div>
            ))}
          </div>
        )}

        {panelTab === 'meta' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="font-display text-lg font-bold text-[#0E2439]">
                {isEn ? 'Signatories & Authors' : 'Potpisnici i učesnici izrade'}
              </h3>
              <ul className="mt-2.5 divide-y divide-[#E2E8F0] text-xs">
                {SMATSA_META.signatories.map((s) => (
                  <li key={s.name} className="py-2">
                    <div className="font-bold text-[#0E2439]">{s.name}</div>
                    <div className="text-[#475569]">{isEn ? s.roleEn : s.roleCg}</div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <h3 className="font-display text-lg font-bold text-[#0E2439]">
                {isEn ? 'Revision History' : 'Istorija izmjena'}
              </h3>
              <ul className="mt-2.5 divide-y divide-[#E2E8F0] text-xs">
                {SMATSA_META.revisions.map((r) => (
                  <li key={r.version} className="py-2">
                    <div className="font-mono-num font-bold text-[#0B3B60]">
                      v{r.version} · {r.date}
                    </div>
                    <div className="mt-0.5 text-[#334155]">{isEn ? r.noteEn : r.noteCg}</div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
