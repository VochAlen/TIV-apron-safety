import React, { useMemo, useState } from 'react';
import { FileText, Search, X } from 'lucide-react';
import {
  GUIDE_SECTIONS,
  PROCEDURE_META,
  RADIO_SCENARIO_2,
  RADIO_SCENARIO_3,
  STAKEHOLDERS,
  WIDE_NARROWBODY_TYPES,
  ZONES,
} from '../data/procedureData';
import { MarshallerSignalSVG } from './MarshallerSignalSVG';

type FilterCat = 'sve' | 'zone' | 'odlazak' | 'dolazak' | 'ga' | 'odgovornosti';

const FILTERS: { id: FilterCat; label: string }[] = [
  { id: 'sve', label: 'Sve' },
  { id: 'zone', label: 'Zone' },
  { id: 'odlazak', label: 'Odlazak' },
  { id: 'dolazak', label: 'Dolazak' },
  { id: 'ga', label: 'GA platforma' },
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
            {PROCEDURE_META.code} · Datum {PROCEDURE_META.date} · Izd/Rev {PROCEDURE_META.edition}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0E2439]">
            Priručnik procedure
          </h1>
        </div>
        <a
          href={PROCEDURE_META.pdfPath}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#0B3B60] transition active:scale-[0.98]"
        >
          <FileText className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">Otvori izvorni PDF</span>
        </a>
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
            Nosilac izrade: {PROCEDURE_META.author} · Pregledao: {PROCEDURE_META.reviewer} · Odobrio: {PROCEDURE_META.approver}.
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
