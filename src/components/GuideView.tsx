import React, { useMemo, useState } from 'react';
import { FileText, Search, X } from 'lucide-react';
import {
  DEFLECTOR_STANDS,
  ENGINE_TEST_STEPS,
  GUIDE_SECTIONS,
  JET_BLAST_META,
  JET_BLAST_TABLE,
  NO_DEFLECTOR_STANDS,
  PROCEDURE_META,
  RADIO_SCENARIO_2,
  RADIO_SCENARIO_3,
  STAKEHOLDERS,
  WIDE_NARROWBODY_TYPES,
  ZONES,
} from '../data/procedureData';
import { JetBlastDiagramSVG } from './JetBlastDiagramSVG';
import { MarshallerSignalSVG } from './MarshallerSignalSVG';

type FilterCat = 'sve' | 'zone' | 'odlazak' | 'dolazak' | 'ga' | 'jet_blast' | 'odgovornosti';

const FILTERS: { id: FilterCat; label: string }[] = [
  { id: 'sve', label: 'Sve' },
  { id: 'zone', label: 'Zone' },
  { id: 'odlazak', label: 'Odlazak' },
  { id: 'dolazak', label: 'Dolazak' },
  { id: 'ga', label: 'GA platforma' },
  { id: 'jet_blast', label: 'Jet blast' },
  { id: 'odgovornosti', label: 'Uloge' },
];

export const GuideView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterCat>('sve');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GUIDE_SECTIONS.filter((sec) => {
      if (filter !== 'sve' && sec.category !== filter) return false;
      if (!q) return true;
      return (
        sec.title.toLowerCase().includes(q) ||
        sec.summary.toLowerCase().includes(q) ||
        sec.details.some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [query, filter]);

  const activeSection = GUIDE_SECTIONS.find((s) => s.id === selectedId) ?? null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-5 pb-24">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#475569]">
            {PROCEDURE_META.code} {PROCEDURE_META.edition} · {JET_BLAST_META.code} ({JET_BLAST_META.date})
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0E2439]">
            Priručnik procedura
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={PROCEDURE_META.pdfPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold text-[#0B3B60] transition active:scale-[0.98]"
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">PDF: Voženje (PRO.)</span>
          </a>
          <a
            href={JET_BLAST_META.pdfPath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#FDBA74] bg-[#FFF7ED] px-3.5 text-xs font-semibold text-[#9A3412] transition active:scale-[0.98]"
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">PDF: Jet blast (PRO.03.07)</span>
          </a>
        </div>
      </div>

      {/* Search (text-base 16px prevents iOS Safari auto-zoom) */}
      <div className="relative mt-4">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Pretraži pravila, pozicije, 4,5 m, GA1..."
          className="min-h-[48px] w-full rounded-xl border border-[#CBD5E1] bg-white pr-4 pl-10 text-base text-[#0E2439] placeholder:text-[#64748B] focus:border-[#0B3B60] focus:outline-none"
        />
      </div>

      {/* Filter Segmented Row */}
      <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`min-h-[44px] shrink-0 rounded-xl px-3.5 text-xs font-semibold transition active:scale-[0.98] ${
              filter === f.id ? 'bg-[#0B3B60] text-white' : 'bg-white text-[#334155] border border-[#E2E8F0]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Zone Legend Strip */}
      {(filter === 'sve' || filter === 'zone') && !query && (
        <section className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {ZONES.slice(0, 5).map((z) => (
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
            Ručni signali parkera-signaliste (str. 11)
          </h2>
          <p className="mt-1 text-xs text-[#475569]">
            Važi za vazduhoplove raspona krila 33–36 m: {WIDE_NARROWBODY_TYPES.join(', ')}.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3.5 rounded-2xl bg-white p-3.5 border border-[#E2E8F0]">
              <MarshallerSignalSVG signal="right_turn" size={88} />
              <div>
                <h3 className="text-sm font-bold text-[#15803D]">Desni zaokret</h3>
                <p className="mt-1 text-xs leading-snug text-[#475569]">
                  Signalizirati odmah prije kretanja dok ne bude jasno da nema kontakta.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3.5 rounded-2xl bg-white p-3.5 border border-[#E2E8F0]">
              <MarshallerSignalSVG signal="all_clear" size={88} />
              <div>
                <h3 className="text-sm font-bold text-[#B91C1C]">All clear (zabranjeno)</h3>
                <p className="mt-1 text-xs leading-snug text-[#475569]">
                  Ne koristiti prije desnog zaokreta — može se pogrešno protumačiti kao pravolinijski izlazak.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3.5 rounded-2xl bg-white p-3.5 border border-[#E2E8F0]">
              <MarshallerSignalSVG signal="stop" size={88} />
              <div>
                <h3 className="text-sm font-bold text-[#DC2626]">Hitno zaustavljanje</h3>
                <p className="mt-1 text-xs leading-snug text-[#475569]">
                  Ukršteni štapovi iznad glave pri najmanjoj sumnji od kontakta.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Jet Blast Hazard Zones, Standardized Table & Engine Test (PRO.03.07) */}
      {(filter === 'sve' || filter === 'jet_blast') && !query && (
        <section className="mt-6 space-y-4">
          <div>
            <p className="text-xs font-medium text-[#9A3412]">
              {JET_BLAST_META.code} · Datum {JET_BLAST_META.date} · Izd/Rev {JET_BLAST_META.edition}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#0E2439]">
              Zaštita od izduvnog mlaza (Jet Blast)
            </h2>
          </div>

          {/* Standardized Jet Blast Zones Table (p.7) */}
          <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
            <div className="border-b border-[#E2E8F0] bg-[#0B3B60] px-4 py-2.5 text-xs font-semibold text-white">
              Standardizovane sigurnosne zone (PRO.03.07, str. 7)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[440px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]">
                    <th className="px-4 py-2.5 font-semibold">Tip vazduhoplova</th>
                    <th className="px-3 py-2.5 font-semibold">Motor (tipično)</th>
                    <th className="px-3 py-2.5 font-semibold">IDLE</th>
                    <th className="px-4 py-2.5 font-semibold">TO/GA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {JET_BLAST_TABLE.map((row) => (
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
                Zone opasnosti — Code C (str. 8)
              </h3>
              <p className="mt-0.5 mb-3 w-full text-xs text-[#475569]">
                A320 / B737: High Risk 0–60 m, Caution 60–100 m, usis 7,5–15 m.
              </p>
              <JetBlastDiagramSVG />
            </div>

            <div className="flex flex-col gap-3">
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                <h3 className="font-display text-xl font-bold text-[#0E2439]">
                  Deflektori izduvnog mlaza
                </h3>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#DCFCE7] p-3 text-[#14532D]">
                    <div className="font-semibold">Postoje deflektori</div>
                    <div className="font-mono-num mt-1 text-lg font-bold">
                      Poz. {DEFLECTOR_STANDS.join(', ')}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FEE2E2] p-3 text-[#7F1D1D]">
                    <div className="font-semibold">Nema deflektora</div>
                    <div className="font-mono-num mt-1 text-lg font-bold">
                      Poz. {NO_DEFLECTOR_STANDS.join(', ')}
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#475569]">
                  Na pozicijama 1–3 deflektori bi ometali krila 33–36 m. Na poziciju 1 ne parkirati vazduhoplove MTOW &lt; 2 t.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
                <h3 className="font-display text-xl font-bold text-[#0E2439]">
                  Testiranje motora — samo pozicija 7
                </h3>
                <ol className="mt-2.5 space-y-1.5 text-xs text-[#334155]">
                  {ENGINE_TEST_STEPS.map((st, idx) => (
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

      {/* Procedure Chapters List */}
      <section className="mt-6 space-y-2.5">
        <h2 className="font-display text-2xl font-bold text-[#0E2439]">Poglavlja procedure</h2>
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
            <p className="text-sm font-semibold text-[#0E2439]">Nema rezultata za „{query}“</p>
            <p className="mt-1 text-xs text-[#64748B]">Pokušajte drugi pojam ili resetujte filtere.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('sve');
              }}
              className="mt-4 min-h-[44px] rounded-xl bg-[#0B3B60] px-4 text-xs font-semibold text-white active:scale-[0.98]"
            >
              Prikaži sve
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
                  <div className="text-xs font-medium text-[#64748B] capitalize">{sec.category}</div>
                  <h3 className="mt-0.5 text-base font-bold text-[#0E2439]">{sec.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">{sec.summary}</p>
                </div>
                <span className="mt-2.5 text-xs font-semibold text-[#0B3B60]">Otvori detalje →</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Radio transcripts & Stakeholders */}
      {!query && (filter === 'sve' || filter === 'odlazak') && (
        <section className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <h3 className="font-display text-xl font-bold text-[#0E2439]">VHF primjer: Cistijerna (str. 9)</h3>
            <div className="mt-3 space-y-2">
              {RADIO_SCENARIO_2.map((l, i) => (
                <div key={i} className="text-xs leading-relaxed text-[#334155]">
                  <strong className="text-[#0B3B60]">{l.speaker}:</strong> {l.text}
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <h3 className="font-display text-xl font-bold text-[#0E2439]">VHF primjer: Ketering blokada (str. 10)</h3>
            <div className="mt-3 space-y-2">
              {RADIO_SCENARIO_3.map((l, i) => (
                <div key={i} className="text-xs leading-relaxed text-[#334155]">
                  <strong className="text-[#0B3B60]">{l.speaker}:</strong> {l.text}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {!query && (filter === 'sve' || filter === 'odgovornosti') && (
        <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-4">
          <h3 className="font-display text-xl font-bold text-[#0E2439]">Učesnici na koje se procedura odnosi</h3>
          <ul className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-[#334155] sm:grid-cols-2">
            {STAKEHOLDERS.map((s) => (
              <li key={s} className="py-1 border-b border-[#F1F5F9]">
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] text-[#64748B]">
            PRO.: Nosilac izrade {PROCEDURE_META.author} · Pregledao {PROCEDURE_META.reviewer}.
            <br />
            PRO.03.07: Nosilac izrade {JET_BLAST_META.author} · Pregledao {JET_BLAST_META.reviewer} · Odobrio {JET_BLAST_META.approver}.
          </p>
        </section>
      )}

      {/* Detail Bottom Sheet */}
      {activeSection && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E2439]/60 sm:items-center sm:p-4">
          <div className="animate-sheet-up max-h-[84dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-2xl pb-safe">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#CBD5E1] sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-2xl font-bold text-[#0E2439]">{activeSection.title}</h3>
              <button
                type="button"
                aria-label="Zatvori"
                onClick={() => setSelectedId(null)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#475569] active:scale-[0.98]"
              >
                <X className="h-5 w-5" />
              </button>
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
              onClick={() => setSelectedId(null)}
              className="mt-5 min-h-[48px] w-full rounded-xl bg-[#0B3B60] text-sm font-semibold text-white active:scale-[0.98]"
            >
              Zatvori
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
