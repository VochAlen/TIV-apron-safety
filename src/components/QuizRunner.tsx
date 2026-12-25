import React, { useEffect, useMemo, useState } from 'react';
import { Award, Download, GraduationCap, RotateCcw } from 'lucide-react';
import { PROCEDURE_META, JET_BLAST_META } from '../data/procedureData';
import { SMATSA_META } from '../data/smatsaAgreement';
import { inExam } from '../data/driver';
import { QUESTION_BANK } from '../game/bank';
import { BankQuestion, PASS_PERCENT, pick, RoleId, ROLES, shuffle, Txt } from '../game/types';
import { apronAudio } from '../utils/audio';
import type { AppLang, ReviewMap, TrainingRecord } from '../utils/progressStore';
import { stopSpeech } from '../utils/tts';
import { SpeakButton } from './SpeakButton';

const PRACTICE = 12;
const EXAM = 20;
/** Days until a missed question returns; each correct answer moves it one step on. */
const STEPS = [1, 3, 7];
const DAY = 86_400_000;
export const PROCEDURE_VERSION = `${PROCEDURE_META.code} ${PROCEDURE_META.edition} (${PROCEDURE_META.date}) + ${JET_BLAST_META.code} ${JET_BLAST_META.edition} (${JET_BLAST_META.date})`;

export const RADIO_VERSION = `Sporazum AKL v${SMATSA_META.version} (${SMATSA_META.date})`;
export const RADIO_SERVICES: { id: string; label: Txt }[] = [
  { id: 'vozilo', label: { cg: 'Vozila (VSS, tehnička, kosači)', en: 'Vehicles (fire, technical, mowers)' } },
  { id: 'followme', label: { cg: 'FOLLOW ME', en: 'FOLLOW ME' } },
  { id: 'fto', label: { cg: 'Patrola FTO', en: 'FTO patrol' } },
  { id: 'srpiz', label: { cg: 'Rastjerivanje ptica', en: 'Bird control' } },
  { id: 'oc', label: { cg: 'Operativni centar', en: 'Operations Centre' } },
];
const recordRole = (id: string, language: AppLang) =>
  pick([...ROLES, ...RADIO_SERVICES].find((x) => x.id === id)?.label ?? { cg: 'Sve uloge', en: 'All roles' }, language);

interface Item {
  q: BankQuestion;
  options: { label: Txt; ok: boolean }[];
}

function compose(role: RoleId | null, review: ReviewMap, count: number, exam: boolean): Item[] {
  const now = Date.now();
  // The exam checks binding rules only; good practice and drafts stay in practice mode
  const bank = exam ? QUESTION_BANK.filter((q) => inExam(q.ref)) : QUESTION_BANK;
  const mine = bank.filter((q) => !role || q.roles.includes(role));
  const rest = bank.filter((q) => !mine.includes(q));
  const due = exam ? [] : shuffle(mine.filter((q) => review[q.id] && review[q.id].due <= now)).slice(0, 5);
  // Stopping refuelling in a thunderstorm is asked every time
  const storm = due.some((q) => q.group === 'storm_fuel') ? [] : shuffle(bank.filter((q) => q.group === 'storm_fuel')).slice(0, 1);
  const out: BankQuestion[] = [...storm, ...due];
  const perGroup = new Map<string, number>();
  out.forEach((q) => perGroup.set(q.group, (perGroup.get(q.group) ?? 0) + 1));
  // One per rule first, then a second variant, then general questions if a role has too few
  [[mine, 1], [mine, 2], [rest, 1]].forEach(([pool, limit]) => {
    shuffle(pool as BankQuestion[]).forEach((q) => {
      if (out.length >= count || out.includes(q)) return;
      const n = perGroup.get(q.group) ?? 0;
      if (n >= (limit as number)) return;
      perGroup.set(q.group, n + 1);
      out.push(q);
    });
  });
  return shuffle(out.slice(0, count)).map((q) => ({ q, options: shuffle(q.options.map((label, i) => ({ label, ok: i === 0 }))) }));
}

interface Props {
  language: AppLang;
  role: RoleId | null;
  onRole: (r: RoleId | null) => void;
  review: ReviewMap;
  onReview: (r: ReviewMap) => void;
  records: TrainingRecord[];
  onRecord: (r: TrainingRecord) => void;
  onPractice: (correct: number, total: number) => void;
}

export const RolePicker: React.FC<{ language: AppLang; role: RoleId | null; onRole: (r: RoleId | null) => void; hideAll?: boolean }> = ({ language, role, onRole, hideAll }) => (
  <div className="flex flex-wrap gap-1.5" role="group" aria-label={language === 'en' ? 'Your role' : 'Tvoja uloga'}>
    {[...(hideAll ? [] : [{ id: null, label: { cg: 'Sve uloge', en: 'All roles' } as Txt }]), ...ROLES].map((r) => (
      <button
        key={r.id ?? 'all'}
        type="button"
        aria-pressed={role === r.id}
        onClick={() => {
          apronAudio.playClick();
          onRole(r.id);
        }}
        className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition active:scale-[0.98] ${
          role === r.id ? 'border-[#0B3B60] bg-[#0B3B60] text-white' : 'border-[#CBD5E1] bg-white text-[#334155]'
        }`}
      >
        {pick(r.label, language)}
      </button>
    ))}
  </div>
);

export const QuizRunner: React.FC<Props> = ({ language, role, onRole, review, onReview, records, onRecord, onPractice }) => {
  const isEn = language === 'en';
  const L = (cg: string, en: string) => (isEn ? en : cg);
  const [mode, setMode] = useState<'menu' | 'practice' | 'exam' | 'result'>('menu');
  const [items, setItems] = useState<Item[]>([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [wasExam, setWasExam] = useState(false);
  const [name, setName] = useState('');
  const dueCount = useMemo(
    () => QUESTION_BANK.filter((q) => (!role || q.roles.includes(role)) && review[q.id] && review[q.id].due <= Date.now()).length,
    [review, role]
  );

  useEffect(() => () => stopSpeech(), []);

  const begin = (exam: boolean) => {
    apronAudio.playClick();
    setItems(compose(role, review, exam ? EXAM : PRACTICE, exam));
    setIdx(0);
    setAnswers([]);
    setSelected(null);
    setWasExam(exam);
    setMode(exam ? 'exam' : 'practice');
  };

  const finish = (all: number[]) => {
    const correct = all.filter((a, i) => items[i].options[a].ok).length;
    const next: ReviewMap = { ...review };
    items.forEach((it, i) => {
      const ok = it.options[all[i]].ok;
      const cur = next[it.q.id];
      if (!ok) next[it.q.id] = { step: 0, due: Date.now() + STEPS[0] * DAY };
      else if (cur && cur.due <= Date.now()) {
        const step = cur.step + 1;
        if (step >= STEPS.length) delete next[it.q.id];
        else next[it.q.id] = { step, due: Date.now() + STEPS[step] * DAY };
      }
    });
    onReview(next);
    if (wasExam) {
      const percent = Math.round((correct / items.length) * 100);
      onRecord({
        name: name.trim(),
        role: role ?? 'all',
        date: new Date().toISOString(),
        correct,
        total: items.length,
        percent,
        passed: percent >= PASS_PERCENT,
        procedureVersion: PROCEDURE_VERSION,
      });
    } else {
      onPractice(correct, items.length);
    }
    setMode('result');
  };

  const advance = () => {
    if (selected === null) return;
    apronAudio.playClick();
    stopSpeech();
    const all = [...answers, selected];
    setAnswers(all);
    setSelected(null);
    if (idx + 1 < items.length) setIdx(idx + 1);
    else finish(all);
  };

  const exportCsv = () => {
    const esc = (v: string | number) => {
      const s = String(v);
      // A leading formula character would be executed by Excel
      return `"${(/^[=+\-@\t]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
    };
    const rows = [
      ['Ime / ID', 'Vrsta', 'Način', 'Uloga', 'Datum', 'Tačno', 'Ukupno', 'Procenat', 'Položeno', 'Verzija procedure'],
      ...records.map((r) => [
        r.name,
        r.kind === 'radio' ? 'Radio provjera' : 'Ispit',
        r.kind === 'radio' ? (r.input === 'typed' ? 'kucanje' : 'mikrofon') : '',
        recordRole(r.role, language),
        new Date(r.date).toLocaleString('sr-Latn-ME'),
        r.correct, r.total, r.percent, r.passed ? 'DA' : 'NE', r.procedureVersion,
      ]),
    ];
    const blob = new Blob(['\ufeff' + rows.map((r) => r.map(esc).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'evidencija_obuke.csv';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  if (mode === 'menu') {
    return (
      <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <h2 className="text-base font-bold text-[#0E2439]">{L('Izaberi svoju ulogu', 'Choose your role')}</h2>
        <p className="mt-0.5 mb-2.5 text-xs text-[#475569]">
          {L(`Pitanja se biraju za tvoj posao iz baze od ${QUESTION_BANK.length}. Redoslijed pitanja i odgovora je svaki put drugačiji.`,
            `Questions match your job, drawn from a bank of ${QUESTION_BANK.length}. The order of questions and answers changes every time.`)}
        </p>
        <RolePicker language={language} role={role} onRole={onRole} />

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col rounded-2xl border border-[#CBD5E1] p-4">
            <h3 className="text-sm font-bold text-[#0E2439]">{L('Vježba', 'Practice')}: {PRACTICE} {L('pitanja', 'questions')}</h3>
            <p className="mt-1 flex-1 text-xs leading-relaxed text-[#475569]">
              {L('Objašnjenje dobijaš odmah poslije odgovora. Pogrešna pitanja se vraćaju za 1, 3 i 7 dana.', 'You get the explanation right after each answer. Missed questions return after 1, 3 and 7 days.')}
              {dueCount > 0 && <strong className="text-[#92400E]"> {L(`Za ponavljanje danas: ${dueCount}.`, `Due for review today: ${dueCount}.`)}</strong>}
            </p>
            <button type="button" data-quiz="practice" onClick={() => begin(false)} className="mt-3 min-h-[48px] rounded-xl bg-[#0B3B60] text-sm font-semibold text-white active:scale-[0.98]">
              {L('Počni vježbu', 'Start practice')}
            </button>
          </div>
          <form
            className="flex flex-col rounded-2xl border border-[#F5B400] bg-[#FFFBEB] p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) begin(true);
            }}
          >
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#0E2439]">
              <GraduationCap className="h-4 w-4" />
              {L('Ispit', 'Exam')}: {EXAM} {L('pitanja', 'questions')}
            </h3>
            <p className="mt-1 flex-1 text-xs leading-relaxed text-[#475569]">
              {L(`Bez pomoći i bez objašnjenja do kraja. Za prolaz treba ${PASS_PERCENT}%.`, `No help and no explanations until the end. Pass mark ${PASS_PERCENT}%.`)}
            </p>
            <label className="mt-2 text-xs font-semibold text-[#334155]" htmlFor="exam_name">{L('Ime i prezime ili službeni broj', 'Full name or staff ID')}</label>
            <input id="exam_name" value={name} maxLength={80} autoComplete="off" onChange={(e) => setName(e.target.value)} className="mt-1 min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm" />
            <button type="submit" data-quiz="exam" disabled={!name.trim()} className="mt-3 min-h-[48px] rounded-xl bg-[#F5B400] text-sm font-bold text-[#0E2439] disabled:opacity-50 active:scale-[0.98]">
              {L('Počni ispit', 'Start exam')}
            </button>
          </form>
        </div>

        {records.length > 0 && (
          <div className="mt-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0E2439]">{L('Evidencija ispita na ovom uređaju', 'Exam records on this device')}</h3>
              <button type="button" onClick={exportCsv} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#CBD5E1] px-3 text-xs font-semibold text-[#0B3B60] active:scale-[0.98]">
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
            <ul className="mt-2 divide-y divide-[#F1F5F9]">
              {records.slice(0, 20).map((r) => {
                const stale = r.procedureVersion !== (r.kind === 'radio' ? RADIO_VERSION : PROCEDURE_VERSION);
                return (
                  <li key={r.date} className="flex items-center justify-between gap-3 py-2 text-xs">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-[#0E2439]">{r.name}</span>
                      <span className="text-[#64748B]">
                        {new Date(r.date).toLocaleDateString('sr-Latn-ME')} · {r.kind === 'radio' ? L('radio provjera', 'radio check') : L('ispit', 'exam')}{r.input === 'typed' ? L(' (kucanje)', ' (typed)') : ''} · {recordRole(r.role, language)}{''}
                        {stale && <strong className="text-[#B45309]"> · {L('stara verzija procedure, ponovi ispit', 'older procedure version, retake')}</strong>}
                      </span>
                    </span>
                    <span className={`shrink-0 font-bold ${r.passed && !stale ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                      {r.percent}% {r.passed ? L('položeno', 'passed') : L('nije položeno', 'failed')}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'result') {
    const correct = answers.filter((a, i) => items[i].options[a].ok).length;
    const pct = Math.round((correct / items.length) * 100);
    const passed = pct >= PASS_PERCENT;
    const missed = items.map((it, i) => ({ it, a: answers[i] })).filter(({ it, a }) => !it.options[a].ok);
    return (
      <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-5">
        <div className="flex flex-col items-center text-center">
          <Award className={`h-11 w-11 ${passed ? 'text-[#15803D]' : 'text-[#B91C1C]'}`} />
          <h2 className="font-display mt-2 text-3xl font-bold text-[#0E2439]">{correct}/{items.length} · {pct}%</h2>
          <p className={`mt-1 text-sm font-semibold ${passed ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
            {wasExam
              ? passed ? L('Ispit je položen.', 'Exam passed.') : L(`Ispit nije položen, prag je ${PASS_PERCENT}%.`, `Exam not passed, the pass mark is ${PASS_PERCENT}%.`)
              : passed ? L('Odlično poznavanje procedure.', 'Strong knowledge of the procedure.') : L('Ponovi pravila ispod, pa probaj opet.', 'Review the rules below, then try again.')}
          </p>
        </div>
        {missed.length > 0 && (
          <div className="mt-4 space-y-2.5">
            {missed.map(({ it, a }) => (
              <div key={it.q.id} className="rounded-xl bg-[#F8FAFC] p-3 text-xs leading-relaxed">
                <p className="font-semibold text-[#0E2439]">{pick(it.q.q, language)}</p>
                <p className="mt-1 text-[#B91C1C]">{L('Tvoj odgovor', 'Your answer')}: {pick(it.options[a].label, language)}</p>
                <p className="text-[#15803D]">{L('Tačno', 'Correct')}: {pick(it.q.options[0], language)}</p>
                <p className="mt-1 text-[#475569]">{pick(it.q.why, language)} ({it.q.ref})</p>
              </div>
            ))}
          </div>
        )}
        <button type="button" onClick={() => setMode('menu')} className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B60] text-sm font-semibold text-white active:scale-[0.98]">
          <RotateCcw className="h-4 w-4" />
          {L('Nazad na izbor', 'Back to selection')}
        </button>
      </div>
    );
  }

  const item = items[idx];
  const reveal = mode === 'practice' && selected !== null;
  const question = pick(item.q.q, language);
  return (
    <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-white p-5" data-quiz-card>
      <div className="flex items-center justify-between text-xs font-medium text-[#64748B]">
        <span>{mode === 'exam' ? L('Ispit', 'Exam') : L('Vježba', 'Practice')} · {L('pitanje', 'question')} {idx + 1}/{items.length}</span>
        <button type="button" onClick={() => setMode('menu')} className="min-h-[40px] px-2 font-semibold text-[#475569] underline underline-offset-4">{L('Prekini', 'Quit')}</button>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
        <div className="h-full bg-[#0B3B60] transition-all duration-300" style={{ width: `${(idx / items.length) * 100}%` }} />
      </div>
      <div className="mt-4 flex items-start justify-between gap-2.5">
        <h2 className="text-base leading-snug font-bold text-[#0E2439]">{question}</h2>
        <SpeakButton id={`quiz_${item.q.id}_${reveal}`} text={reveal ? pick(item.q.why, language) : `${question} ${item.options.map((o, i) => `${i + 1}: ${pick(o.label, language)}.`).join(' ')}`} compact lang={language} />
      </div>
      <div className="mt-4 space-y-2.5">
        {item.options.map((o, i) => {
          let cls = selected === i ? 'border-[#0B3B60] bg-[#DBEAFE] text-[#0B3B60]' : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0E2439]';
          if (reveal) cls = o.ok ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]' : selected === i ? 'border-[#DC2626] bg-[#FEE2E2] text-[#7F1D1D]' : 'border-[#E2E8F0] bg-white text-[#64748B]';
          return (
            <button
              key={i}
              type="button"
              disabled={reveal}
              aria-pressed={selected === i}
              onClick={() => {
                setSelected(i);
                if (mode === 'practice') (o.ok ? apronAudio.playSuccess() : apronAudio.playWarning());
                else apronAudio.playClick();
              }}
              className={`flex min-h-[48px] w-full items-center rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition active:scale-[0.98] ${cls}`}
            >
              {pick(o.label, language)}
            </button>
          );
        })}
      </div>
      {reveal && (
        <p className="mt-4 rounded-xl bg-[#F1F5F9] p-3 text-xs leading-relaxed text-[#334155]">
          {pick(item.q.why, language)} <strong>({item.q.ref})</strong>
        </p>
      )}
      <button type="button" disabled={selected === null} onClick={advance} className="mt-3 min-h-[48px] w-full rounded-xl bg-[#0B3B60] text-sm font-semibold text-white disabled:opacity-40 active:scale-[0.98]">
        {idx + 1 < items.length ? L('Sljedeće pitanje', 'Next question') : L('Prikaži rezultat', 'Show result')}
      </button>
    </div>
  );
};
