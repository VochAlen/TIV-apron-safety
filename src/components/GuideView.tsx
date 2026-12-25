import React, { useMemo, useState } from 'react';
import { FileText, Search, Volume2, X } from 'lucide-react';
import {
  DEFLECTOR_STANDS,
  GA_STANDS_OFFICIAL,
  JET_BLAST_META,
  MAIN_STANDS,
  NO_DEFLECTOR_STANDS,
  PARKING_CHART_META,
  PROCEDURE_META,
  LONG_TYPES,
  WIDE_NARROWBODY_TYPES,
} from '../data/procedureData';
import {
  getEngineTestSteps,
  getGuideSections,
  getJetBlastTable,
  getRadioScenario2,
  getRadioScenario3,
  getSpeakerLabel,
  getStakeholders,
  getZones,
} from '../data/procedureDataEn';
import { ReportGuide } from './ReportGuide';
import { SPEED_TABLE, VEHICLE_REF } from '../data/vehicles';
import { getSmatsaGuideSections, SMATSA_META } from '../data/smatsaAgreement';
import { UI_TEXT } from '../utils/i18n';
import type { AppLang } from '../utils/progressStore';
import {
  getActiveVoiceLabel,
  getAvailableRegionalVoices,
  isTtsSupported,
  setPreferredVoiceURI,
  speakText,
  stopSpeech,
} from '../utils/tts';
import { JetBlastDiagramSVG } from './JetBlastDiagramSVG';
import { MarshallerSignalSVG } from './MarshallerSignalSVG';
import { SmatsaAgreementPanel } from './SmatsaAgreementPanel';
import { StormRules } from './StormAlert';
import { SpeakButton } from './SpeakButton';

type FilterCat = 'sve' | 'zone' | 'odlazak' | 'dolazak' | 'ga' | 'jet_blast' | 'akl' | 'odgovornosti';

const FILTER_IDS: FilterCat[] = [
  'sve',
  'akl',
  'zone',
  'odlazak',
  'dolazak',
  'ga',
  'jet_blast',
  'odgovornosti',
];

interface GuideViewProps {
  language: AppLang;
}

export const GuideView: React.FC<GuideViewProps> = ({ language }) => {
  const isEn = language === 'en';
  const t = UI_TEXT[language];
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterCat>('sve');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showVoiceSheet, setShowVoiceSheet] = useState(false);
  const [activeVoiceLabel, setActiveVoiceLabel] = useState(() => getActiveVoiceLabel(language));
  const ttsSupported = isTtsSupported();

  const zones = useMemo(() => getZones(language), [language]);
  const jetBlastTable = useMemo(() => getJetBlastTable(language), [language]);
  const engineTestSteps = useMemo(() => getEngineTestSteps(language), [language]);
  const guideSections = useMemo(
    () => [...getGuideSections(language), ...getSmatsaGuideSections(language)],
    [language]
  );
  const radioScenario2 = useMemo(() => getRadioScenario2(language), [language]);
  const radioScenario3 = useMemo(() => getRadioScenario3(language), [language]);
  const stakeholders = useMemo(() => getStakeholders(language), [language]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guideSections.filter((sec) => {
      if (filter !== 'sve' && sec.category !== filter) return false;
      if (!q) return true;
      return (
        sec.title.toLowerCase().includes(q) ||
        sec.summary.toLowerCase().includes(q) ||
        sec.details.some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [guideSections, query, filter]);

  const activeSection = guideSections.find((s) => s.id === selectedId) ?? null;

  const getCategoryLabel = (cat: string) => {
    const map = t.guide.filters as Record<string, string>;
    return map[cat] ?? cat;
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-5 pb-24">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#475569]">
            {PROCEDURE_META.code} {PROCEDURE_META.edition} · {JET_BLAST_META.code} · {PARKING_CHART_META.code} · SMATSA v{SMATSA_META.version}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0E2439]">
            {t.guide.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={PROCEDURE_META.pdfPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0B3B60] transition active:scale-[0.98]"
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">PRO.</span>
          </a>
          {JET_BLAST_META.pdfPath && (
          <a
            href={JET_BLAST_META.pdfPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#FDBA74] bg-[#FFF7ED] px-3 text-xs font-semibold text-[#9A3412] transition active:scale-[0.98]"
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">PRO.03.07</span>
          </a>
          )}
          <a
            href={PARKING_CHART_META.pdfPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#93C5FD] bg-[#EFF6FF] px-3 text-xs font-semibold text-[#1E40AF] transition active:scale-[0.98]"
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">{isEn ? 'LYTV Chart' : 'Karta LYTV'}</span>
          </a>
          {SMATSA_META.pdfPath && (
          <a
            href={SMATSA_META.pdfPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#0B3B60]/30 bg-[#EEF4FA] px-3 text-xs font-semibold text-[#0B3B60] transition active:scale-[0.98]"
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">SMATSA PDF</span>
          </a>
          )}
          {ttsSupported && (
            <button
              type="button"
              onClick={() => {
                setActiveVoiceLabel(getActiveVoiceLabel(language));
                setShowVoiceSheet(true);
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0B3B60] px-3 text-xs font-semibold text-white transition active:scale-[0.98]"
            >
              <Volume2 className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">{t.guide.voiceBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Search (text-base 16px prevents iOS Safari auto-zoom) */}
      <div className="relative mt-4">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.guide.searchPlaceholder}
          className="min-h-[48px] w-full rounded-xl border border-[#CBD5E1] bg-white pr-4 pl-10 text-base text-[#0E2439] placeholder:text-[#64748B] focus:border-[#0B3B60] focus:outline-none"
        />
      </div>

      {/* Filter Segmented Row */}
      <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-1">
        {FILTER_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`min-h-[44px] shrink-0 rounded-xl px-3.5 text-xs font-semibold transition active:scale-[0.98] ${
              filter === id ? 'bg-[#0B3B60] text-white' : 'bg-white text-[#334155] border border-[#E2E8F0]'
            }`}
          >
            {t.guide.filters[id]}
          </button>
        ))}
      </div>

      {/* Zone Legend Strip */}
      {(filter === 'sve' || filter === 'zone') && !query && (
        <section className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {zones.slice(0, 5).map((z) => (
            <div key={z.id} className="flex items-start gap-3 rounded-2xl bg-white p-3.5 border border-[#E2E8F0]">
              <span className="mt-1 h-3.5 w-3.5 shrink-0 rounded-sm" style={{ backgroundColor: z.colorHex }} />
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#0E2439]">{z.name}</h3>
                <p className="mt-0.5 text-xs font-medium text-[#334155]">{z.authorityLabel}</p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">{z.owner}</p>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Official Marshalling Signals Visual Row (Page 11) */}
      {(filter === 'sve' || filter === 'odlazak') && !query && (
        <section className="mt-6">
          <h2 className="font-display text-2xl font-bold text-[#0E2439]">
            {isEn ? 'Wing-walker Hand Signals (p. 11)' : 'Ručni signali parkera-signaliste (str. 11)'}
          </h2>
          <p className="mt-1 text-xs text-[#475569]">
            {isEn
              ? `Applies to all aircraft with a 33–36 m wingspan, for example: ${WIDE_NARROWBODY_TYPES.join(', ')}.`
              : `Važi za sve vazduhoplove raspona krila 33–36 m, na primjer: ${WIDE_NARROWBODY_TYPES.join(', ')}.`}
          </p>
          <div data-long-types className="mt-3 rounded-2xl border-2 border-[#F5B400] bg-white p-4">
            <h3 className="text-base font-bold text-[#0E2439]">
              {isEn ? 'Stand 5 → “B”: wingman on Stand 4' : 'Pozicija 5 → „B“: wingman na poziciji 4'}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[#334155]">
              {isEn
                ? 'Take extra care with long aircraft. While the nose turns right, the tail swings the other way.'
                : 'Posebno pazi na duge avione. Dok nos skreće desno, rep ide na suprotnu stranu.'}
            </p>
            <table className="mt-2 w-full max-w-md text-left text-sm text-[#0E2439]">
              <thead className="text-xs text-[#475569]">
                <tr>
                  <th className="py-1.5 pr-3 font-semibold">{isEn ? 'Aircraft' : 'Avion'}</th>
                  <th className="py-1.5 pr-3 font-semibold">{isEn ? 'Length' : 'Dužina'}</th>
                  <th className="py-1.5 font-semibold">{isEn ? 'Wingspan' : 'Raspon krila'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {LONG_TYPES.map((a) => (
                  <tr key={a.name}>
                    <td className="py-1.5 pr-3 font-bold">{a.name}{a.listed ? '' : ' *'}</td>
                    <td className="py-1.5 pr-3">{isEn ? a.length.replace(',', '.') : a.length} m</td>
                    <td className="py-1.5">{isEn ? a.span.replace(',', '.') : a.span} m</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs leading-relaxed text-[#475569]">
              {isEn
                ? '* Covered by wingspan; being added to the PRO. 5.2.1 table by a proposed amendment. The first-generation E195 (28.7 m) is not in this group.'
                : '* Obuhvaćen po rasponu krila; u tabelu PRO. 5.2.1 se dodaje predloženom izmjenom. Stari E195 (28,7 m) ne spada u ovu grupu.'}
            </p>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3.5 rounded-2xl bg-white p-3.5 border border-[#E2E8F0]">
              <MarshallerSignalSVG signal="right_turn" size={88} lang={language} />
              <div>
                <h3 className="text-sm font-bold text-[#15803D]">
                  {isEn ? 'Right turn' : 'Desni zaokret'}
                </h3>
                <p className="mt-1 text-xs leading-snug text-[#475569]">
                  {isEn
                    ? 'Signal immediately before taxi starts until clearance is visually certain.'
                    : 'Signalizirati odmah prije kretanja dok ne bude jasno da nema kontakta.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3.5 rounded-2xl bg-white p-3.5 border border-[#E2E8F0]">
              <MarshallerSignalSVG signal="all_clear" size={88} lang={language} />
              <div>
                <h3 className="text-sm font-bold text-[#B91C1C]">
                  {isEn ? 'All clear (prohibited)' : 'All clear (zabranjeno)'}
                </h3>
                <p className="mt-1 text-xs leading-snug text-[#475569]">
                  {isEn
                    ? 'Do not use before the right turn — may be misread as clearance to roll straight ahead.'
                    : 'Ne koristiti prije desnog zaokreta — može se pogrešno protumačiti kao pravolinijski izlazak.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3.5 rounded-2xl bg-white p-3.5 border border-[#E2E8F0]">
              <MarshallerSignalSVG signal="stop" size={88} lang={language} />
              <div>
                <h3 className="text-sm font-bold text-[#DC2626]">
                  {isEn ? 'Emergency stop' : 'Hitno zaustavljanje'}
                </h3>
                <p className="mt-1 text-xs leading-snug text-[#475569]">
                  {isEn
                    ? 'Crossed wands overhead at the slightest doubt of potential contact.'
                    : 'Ukršteni štapovi iznad glave pri najmanjoj sumnji od kontakta.'}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {filter === 'sve' && !query && (
        <section className="mt-6">
          <h2 className="mb-3 font-display text-2xl font-bold text-[#0E2439]">{isEn ? 'Reporting an event' : 'Prijava događaja'}</h2>
          <ReportGuide language={language} />
        </section>
      )}

      {/* Speed limits for vehicles */}
      {(filter === 'sve' || filter === 'zone') && !query && (
        <section className="mt-6" data-speed-table>
          <h2 className="font-display text-2xl font-bold text-[#0E2439]">{isEn ? 'Speed limits' : 'Ograničenja brzine'}</h2>
          <dl className="mt-3 divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] bg-white px-4">
            {SPEED_TABLE.map((s) => (
              <div key={s.place.cg} className="flex items-center justify-between gap-4 py-3">
                <dt className="text-sm text-[#334155]">{isEn ? s.place.en : s.place.cg}</dt>
                <dd className="font-mono-num shrink-0 text-lg font-bold text-[#0B3B60]">{s.kmh} km/h</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-[#475569]">
            {isEn
              ? 'The limits do not apply to emergency services going to an aircraft in distress. On the runway up to 80 km/h only in special cases, such as when ATC asks you to vacate quickly.'
              : 'Ograničenja ne važe za hitne službe koje idu ka avionu u nevolji. Na PSS do 80 km/h samo u posebnim slučajevima, npr. kada KL traži da brzo napustiš stazu.'}{' '}
            ({VEHICLE_REF('5.3')})
          </p>
        </section>
      )}

      {/* Jet Blast Hazard Zones, Standardized Table & Engine Test (PRO.03.07) */}
      {(filter === 'sve' || filter === 'jet_blast') && !query && (
        <section className="mt-6 space-y-4">
          <div>
            <p className="text-xs font-medium text-[#9A3412]">
              {JET_BLAST_META.code} · {isEn ? 'Date' : 'Datum'} {JET_BLAST_META.date} · {isEn ? 'Ed/Rev' : 'Izd/Rev'} {JET_BLAST_META.edition}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#0E2439]">
              {isEn ? 'Jet Blast Protection' : 'Zaštita od izduvnog mlaza (Jet Blast)'}
            </h2>
          </div>

          {/* Standardized Jet Blast Zones Table (p.7) */}
          <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
            <div className="border-b border-[#E2E8F0] bg-[#0B3B60] px-4 py-2.5 text-xs font-semibold text-white">
              {isEn
                ? 'Standardized Safety Zones (PRO.03.07, p. 7)'
                : 'Standardizovane sigurnosne zone (PRO.03.07, str. 7)'}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[440px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]">
                    <th className="px-4 py-2.5 font-semibold">{isEn ? 'Aircraft Type' : 'Tip vazduhoplova'}</th>
                    <th className="px-3 py-2.5 font-semibold">{isEn ? 'Engine (typical)' : 'Motor (tipično)'}</th>
                    <th className="px-3 py-2.5 font-semibold">IDLE</th>
                    <th className="px-4 py-2.5 font-semibold">TO/GA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {jetBlastTable.map((row) => (
                    <tr key={row.aircraft} className="text-[#0E2439]">
                      <td className="px-4 py-2.5 font-semibold">{row.aircraft}</td>
                      <td className="px-3 py-2.5 text-[#475569]">{row.engine}</td>
                      <td className="font-mono-num px-3 py-2.5 font-semibold text-[#C2410C]">{row.idleRange}</td>
                      <td className="font-mono-num px-4 py-2.5 font-bold text-[#B91C1C]">{row.togaRange}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Code C Diagram + Deflectors & Engine Test Checklist */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col items-center rounded-2xl border border-[#E2E8F0] bg-white p-4">
              <h3 className="w-full font-display text-xl font-bold text-[#0E2439]">
                {isEn ? 'Hazard Zones — Code C (p. 8)' : 'Zone opasnosti — Code C (str. 8)'}
              </h3>
              <p className="mt-0.5 mb-3 w-full text-xs text-[#475569]">
                {isEn
                  ? 'A320 / B737: High Risk 0–60 m, Caution 60–100 m, intake 7.5–15 m.'
                  : 'A320 / B737: High Risk 0–60 m, Caution 60–100 m, usis 7,5–15 m.'}
              </p>
              <JetBlastDiagramSVG lang={language} />
            </div>

            <div className="flex flex-col gap-3">
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                <h3 className="font-display text-xl font-bold text-[#0E2439]">
                  {isEn ? 'Jet Blast Deflectors' : 'Deflektori izduvnog mlaza'}
                </h3>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#DCFCE7] p-3 text-[#14532D]">
                    <div className="font-semibold">{isEn ? 'Equipped' : 'Postoje deflektori'}</div>
                    <div className="font-mono-num mt-1 text-lg font-bold">
                      {isEn ? 'Stands' : 'Poz.'} {DEFLECTOR_STANDS.join(', ')}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FEE2E2] p-3 text-[#7F1D1D]">
                    <div className="font-semibold">{isEn ? 'No deflector' : 'Nema deflektora'}</div>
                    <div className="font-mono-num mt-1 text-lg font-bold">
                      {isEn ? 'Stands' : 'Poz.'} {NO_DEFLECTOR_STANDS.join(', ')}
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#475569]">
                  {isEn
                    ? 'On stands 1–3, deflectors would obstruct 33–36 m wingspans. Do not park aircraft under MTOW 2 t on Stand 1.'
                    : 'Na pozicijama 1–3 deflektori bi ometali krila 33–36 m. Na poziciju 1 ne parkirati vazduhoplove MTOW < 2 t.'}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                <h3 className="font-display text-xl font-bold text-[#0E2439]">
                  {isEn ? 'Engine Run-Up — Stand 7 Only' : 'Testiranje motora — samo pozicija 7'}
                </h3>
                <ol className="mt-2.5 space-y-1.5 text-xs text-[#334155]">
                  {engineTestSteps.map((st, idx) => (
                    <li key={st.id} className="flex items-start gap-2 rounded-lg bg-[#F8FAFC] p-2">
                      <span className="font-mono-num font-bold text-[#0B3B60]">{idx + 1}.</span>
                      <span>
                        <strong className="text-[#0E2439]">{st.title}:</strong> {st.detail}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SMATSA–AD Tivat Coordination Agreement (Full PDF + 13 Tower Phraseology Dialogues with TTS) */}
      {!query && (filter === 'sve' || filter === 'akl') && (
        <SmatsaAgreementPanel language={language} />
      )}

      {/* Procedure Chapters List */}
      <section className="mt-6 space-y-2.5">
        <h2 className="font-display text-2xl font-bold text-[#0E2439]">
          {isEn ? 'Procedure Chapters' : 'Poglavlja procedure'}
        </h2>
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
            <p className="text-sm font-semibold text-[#0E2439]">
              {isEn ? `No results for “${query}”` : `Nema rezultata za „${query}“`}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              {isEn ? 'Try another term or reset filters.' : 'Pokušajte drugi pojam ili resetujte filtere.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('sve');
              }}
              className="mt-4 min-h-[44px] rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white active:scale-[0.98]"
            >
              {isEn ? 'Show all' : 'Prikaži sve'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filtered.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedId(sec.id)}
                className="flex min-h-[68px] flex-col items-start justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 text-left transition active:scale-[0.98]"
              >
                <div className="w-full">
                  <div className="text-xs font-medium text-[#64748B]">{getCategoryLabel(sec.category)}</div>
                  <h3 className="mt-0.5 text-base font-bold text-[#0E2439]">{sec.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">{sec.summary}</p>
                </div>
                <span className="mt-2.5 text-xs font-semibold text-[#0B3B60]">
                  {isEn ? 'Open details →' : 'Otvori detalje →'}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {!query && filter === 'sve' && (
        <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5">
          <StormRules language={language} />
        </section>
      )}

      {/* Radio transcripts & Stakeholders */}
      {!query && (filter === 'sve' || filter === 'odlazak') && (
        <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <p className="text-sm leading-relaxed text-[#475569] md:col-span-2">
            {isEn
              ? 'These two examples come from the PRO. procedure and are worded differently from the Agreement. For calls to Tower, use the phraseology from Article 10 of the Agreement.'
              : 'Ova dva primjera su iz procedure PRO. i riječi se razlikuju od Sporazuma. Za razgovor sa tornjem važi frazeologija iz člana 10 Sporazuma.'}
          </p>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <h3 className="font-display text-xl font-bold text-[#0E2439]">
              {isEn ? 'Example from PRO. 5.2.1: fuel tanker' : 'Primjer iz PRO. 5.2.1: cistijerna'}
            </h3>
            <div className="mt-3 space-y-2">
              {radioScenario2.map((l, i) => (
                <div key={i} className="text-xs leading-relaxed text-[#334155]">
                  <strong className="text-[#0B3B60]">{getSpeakerLabel(l.speaker, language)}:</strong> {l.text}
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <h3 className="font-display text-xl font-bold text-[#0E2439]">
              {isEn ? 'Example from PRO. 5.2.1: catering truck' : 'Primjer iz PRO. 5.2.1: ketering'}
            </h3>
            <div className="mt-3 space-y-2">
              {radioScenario3.map((l, i) => (
                <div key={i} className="text-xs leading-relaxed text-[#334155]">
                  <strong className="text-[#0B3B60]">{getSpeakerLabel(l.speaker, language)}:</strong> {l.text}
                </div>
              ))}
            </div>
            <SpeakButton
              id="guide_radio_3"
              text={radioScenario3.map((l) => `${getSpeakerLabel(l.speaker, language)}: ${l.text}`).join(' ')}
              label={t.game.readVhf}
              lang={language}
              className="mt-3"
            />
          </div>
        </section>
      )}

      {/* Official AD 2 LYTV 02.1-1 Chart Technical Card */}
      {!query && (filter === 'sve' || filter === 'zone' || filter === 'ga') && (
        <section className="mt-6 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#0B3B60] px-4 py-2.5 text-white">
            <div className="text-xs font-semibold">
              {PARKING_CHART_META.code} · {PARKING_CHART_META.date} · {PARKING_CHART_META.amdt}
            </div>
            <div className="font-mono-num text-[11px] opacity-90">
              TWR/APP {PARKING_CHART_META.twrFreq} · APRON {PARKING_CHART_META.apronElev} · GA {PARKING_CHART_META.gaElev}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-bold text-[#0E2439]">
                {isEn ? 'Main Apron (APN)' : 'Glavna platforma (APN)'} — {PARKING_CHART_META.apnPcn}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                      <th className="py-1.5 font-semibold">{isEn ? 'Stand' : 'Poz.'}</th>
                      <th className="py-1.5 font-semibold">{isEn ? 'Max span' : 'Max raspon'}</th>
                      <th className="py-1.5 font-semibold">{isEn ? 'INS coords' : 'INS koordinate'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {MAIN_STANDS.map((st) => (
                      <tr key={st.id} className="text-[#0E2439]">
                        <td className="font-mono-num py-1.5 font-bold">{st.id}</td>
                        <td className="font-mono-num py-1.5 font-semibold text-[#0B3B60]">{st.maxWingspan} M</td>
                        <td className="font-mono-num py-1.5 text-[#475569]">{st.coords}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-bold text-[#0E2439]">
                {isEn ? 'GA Apron' : 'GA platforma'} — {PARKING_CHART_META.gaPcn}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                      <th className="py-1.5 font-semibold">{isEn ? 'Stand' : 'Poz.'}</th>
                      <th className="py-1.5 font-semibold">{isEn ? 'Max span' : 'Max raspon'}</th>
                      <th className="py-1.5 font-semibold">{isEn ? 'INS coords' : 'INS koordinate'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {GA_STANDS_OFFICIAL.map((st) => (
                      <tr key={st.id} className="text-[#0E2439]">
                        <td className="font-mono-num py-1.5 font-bold">{st.id}</td>
                        <td className="font-mono-num py-1.5 font-semibold text-[#0B3B60]">{st.maxWingspan} M</td>
                        <td className="font-mono-num py-1.5 text-[#475569]">{st.coords}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 rounded-xl bg-[#FEE2E2] p-2.5 text-[11px] font-medium text-[#7F1D1D]">
                <strong>Hot Spot HS1:</strong>{' '}
                {isEn
                  ? 'High-volume intersection linking RWY 14/32, GA apron, and main apron. Use of TWY B and stand taxilane from Stand 1 to Stand 4 is restricted to 36 m wingspan max.'
                  : `${PARKING_CHART_META.hotSpot}. Povećan oprez za sav dolazni i odlazni saobraćaj!`}
              </div>
            </div>
          </div>
        </section>
      )}

      {!query && (filter === 'sve' || filter === 'odgovornosti') && (
        <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <h3 className="font-display text-xl font-bold text-[#0E2439]">
            {isEn ? 'Applicable Stakeholders' : 'Učesnici na koje se procedura odnosi'}
          </h3>
          <ul className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-[#334155] sm:grid-cols-2">
            {stakeholders.map((s) => (
              <li key={s} className="py-1 border-b border-[#F1F5F9]">
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] text-[#64748B]">
            PRO.: {isEn ? 'Author' : 'Nosilac izrade'} {PROCEDURE_META.author} · {isEn ? 'Reviewed by' : 'Pregledao'} {PROCEDURE_META.reviewer}.
            <br />
            PRO.03.07: {isEn ? 'Author' : 'Nosilac izrade'} {JET_BLAST_META.author} · {isEn ? 'Reviewed by' : 'Pregledao'} {JET_BLAST_META.reviewer} · {isEn ? 'Approved by' : 'Odobrio'} {JET_BLAST_META.approver}.
          </p>
        </section>
      )}

      {/* Detail Bottom Sheet with CG/EN Female TTS */}
      {activeSection && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E2439]/60 sm:items-center sm:p-4">
          <div className="animate-sheet-up max-h-[84dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-2xl pb-safe">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#CBD5E1] sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-2xl font-bold text-[#0E2439]">{activeSection.title}</h3>
              <button
                type="button"
                aria-label={t.guide.close}
                onClick={() => {
                  stopSpeech();
                  setSelectedId(null);
                }}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#475569] active:scale-[0.98]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-2">
              <SpeakButton
                id={`section_${activeSection.id}`}
                text={`${activeSection.title}. ${activeSection.highlight ? activeSection.highlight + '. ' : ''}${activeSection.details.join(' ')}`}
                label={t.guide.readChapter}
                lang={language}
              />
            </div>
            {activeSection.highlight && (
              <div className="mt-3 rounded-xl bg-[#FEF3C7] p-3 text-xs font-semibold text-[#78350F]">
                {activeSection.highlight}
              </div>
            )}
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#334155]">
              {activeSection.details.map((d, i) => (
                <li key={i} className="rounded-xl bg-[#F8FAFC] p-3">
                  {d}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setSelectedId(null);
              }}
              className="mt-5 min-h-[48px] w-full rounded-xl bg-[#0B3B60] text-sm font-semibold text-white active:scale-[0.98]"
            >
              {t.guide.close}
            </button>
          </div>
        </div>
      )}

      {/* Voice Selector Bottom Sheet (Web Speech API — CG/EN Female Voice) */}
      {showVoiceSheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E2439]/60 sm:items-center sm:p-4">
          <div className="animate-sheet-up max-h-[82dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-2xl pb-safe">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#CBD5E1] sm:hidden" />
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-2xl font-bold text-[#0E2439]">{t.guide.voiceSheetTitle}</h3>
              <button
                type="button"
                aria-label={t.guide.close}
                onClick={() => setShowVoiceSheet(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#475569] active:scale-[0.98]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#475569]">{t.guide.voiceSheetDesc}</p>
            <div className="mt-3 rounded-xl bg-[#F1F5F9] p-3 text-xs text-[#0E2439]">
              <div className="font-semibold text-[#64748B]">{t.guide.activeVoice}</div>
              <div className="mt-0.5 font-bold">{activeVoiceLabel}</div>
              <button
                type="button"
                onClick={() => speakText(t.guide.testPhrase, 'tts_test', { lang: language })}
                className="mt-2.5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white active:scale-[0.98]"
              >
                <Volume2 className="h-4 w-4" />
                <span>{t.guide.testVoice}</span>
              </button>
            </div>

            <div className="mt-3 space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setPreferredVoiceURI(null);
                  setActiveVoiceLabel(getActiveVoiceLabel(language));
                }}
                className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-3 text-left text-xs font-semibold text-[#0B3B60] active:scale-[0.98]"
              >
                <span>{t.guide.autoVoice}</span>
              </button>
              {getAvailableRegionalVoices(language).map((v) => (
                <button
                  key={v.voiceURI}
                  type="button"
                  onClick={() => {
                    setPreferredVoiceURI(v.voiceURI);
                    setActiveVoiceLabel(getActiveVoiceLabel(language));
                    speakText(t.guide.pickedPhrase, 'tts_pick', { lang: language });
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-left text-xs text-[#0E2439] active:scale-[0.98]"
                >
                  <span className="truncate font-medium">{v.name}</span>
                  <span className="font-mono-num shrink-0 pl-2 text-[11px] text-[#64748B]">{v.lang}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
