import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, GraduationCap, RotateCcw, XCircle } from 'lucide-react';
import { type PhraseologyLine, RADIO_EXAMPLES, SMATSA_META } from '../data/smatsaAgreement';
import { PASS_PERCENT, pick, shuffle } from '../game/types';
import { apronAudio } from '../utils/audio';
import type { AppLang, TrainingRecord } from '../utils/progressStore';
import { chooseTaxiway, type RadioEvaluation } from '../utils/radioCheck';
import { stopSpeech } from '../utils/tts';
import { EntryPointNote } from './EntryPointNote';
import { RADIO_SERVICES, RADIO_VERSION } from './QuizRunner';
import { criticalText, RadioTurn } from './RadioTurn';
import { TowerVoiceTrainer } from './TowerVoiceTrainer';

const CHECK_SIZE = 8;

interface Turn {
  line: PhraseologyLine;
  tower: PhraseologyLine | null;
  ref: string;
}
interface Answer {
  ev: RadioEvaluation;
  input: 'mic' | 'typed';
  spoken: string;
}

function buildCheck(service: string | null): Turn[] {
  const seen = new Set<string>();
  const turns = RADIO_EXAMPLES.filter((e) => !service || e.service === service).flatMap((e) => {
    const lines = chooseTaxiway(e.lines, Math.random() < 0.5 ? 'A' : 'B');
    return lines.flatMap((line, i): Turn[] => {
      // Bare acknowledgements prove nothing
      if (line.speaker === 'KL' || line.text === 'TORANJ, FOLLOW ME, U REDU.') return [];
      const key = e.lines[i].text;
      if (seen.has(key)) return [];
      seen.add(key);
      const prev = lines[i - 1];
      // Without the preceding call the trainee must still learn which taxiway applies
      const needsTwy = key.includes('„A“ ili „B“') && prev?.speaker !== 'KL';
      const opening = needsTwy ? lines[0] : null;
      return [{ line, tower: opening ?? (prev?.speaker === 'KL' ? withTaxiway(prev, line, key) : null), ref: e.section }];
    });
  });
  return shuffle(turns).slice(0, CHECK_SIZE);
}

/** "U REDU." alone does not say which taxiway was planned, so the tower call is replaced by the cue. */
function withTaxiway(prev: PhraseologyLine, line: PhraseologyLine, key: string): PhraseologyLine | null {
  if (!key.includes('„A“ ili „B“')) return prev;
  return prev.text.includes('RULNE STAZE') ? prev : null;
}
function cueFor(t: Turn): PhraseologyLine {
  const m = /RULNE STAZE „([AB])“\.$/.exec(t.line.text);
  if (!m || t.tower || !/zadate rulne staze/.test(t.line.cueCg ?? '')) return t.line;
  return {
    ...t.line,
    cueCg: t.line.cueCg!.replace('zadate rulne staze', `rulne staze „${m[1]}“`),
    cueEn: t.line.cueEn!.replace('the given taxiway', `TWY “${m[1]}”`),
  };
}

export const RadioView: React.FC<{ language: AppLang; onRecord: (r: TrainingRecord) => void }> = ({ language, onRecord }) => {
  const isEn = language === 'en';
  const L = (cg: string, en: string) => (isEn ? en : cg);
  const [service, setService] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [turns, setTurns] = useState<Turn[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Answer[][]>([]);
  const [done, setDone] = useState(false);
  const top = useRef<HTMLDivElement | null>(null);

  useEffect(() => () => stopSpeech(), []);
  const examples = RADIO_EXAMPLES.filter((e) => !service || e.service === service);

  const start = () => {
    apronAudio.playClick();
    setTurns(buildCheck(service));
    setIdx(0);
    setAnswers([]);
    setDone(false);
    window.scrollTo({ top: 0 });
  };
  const passedTurn = (a?: Answer[]) => Boolean(a?.some((x) => x.ev.status === 'pass'));

  const next = () => {
    if (!turns) return;
    stopSpeech();
    if (idx + 1 < turns.length) {
      setIdx(idx + 1);
      window.scrollTo({ top: 0 });
      return;
    }
    const correct = turns.filter((_, i) => passedTurn(answers[i])).length;
    const percent = Math.round((correct / turns.length) * 100);
    onRecord({
      name: name.trim(),
      role: service ?? 'all',
      date: new Date().toISOString(),
      correct,
      total: turns.length,
      percent,
      passed: percent >= PASS_PERCENT,
      procedureVersion: RADIO_VERSION,
      kind: 'radio',
      input: answers.flat().some((a) => a.input === 'typed') ? 'typed' : 'mic',
    });
    setDone(true);
    window.scrollTo({ top: 0 });
  };

  if (turns && !done) {
    const mine = answers[idx] ?? [];
    const finished = passedTurn(mine) || mine.length >= 2;
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-5 pb-28" data-check>
        <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
          <span>{L('Radio provjera', 'Radio check')} · {L('poruka', 'call')} {idx + 1}/{turns.length}</span>
          <button type="button" onClick={() => setTurns(null)} className="min-h-[44px] px-2 underline underline-offset-4">{L('Prekini', 'Quit')}</button>
        </div>
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-[#E2E8F0]">
          <div className="h-full bg-[#0B3B60]" style={{ width: `${(idx / turns.length) * 100}%` }} />
        </div>
        <RadioTurn
          key={idx}
          line={cueFor(turns[idx])}
          tower={turns[idx].tower}
          language={language}
          mode="check"
          onResult={(ev, input, spoken) =>
            setAnswers((prev) => {
              const copy = [...prev];
              copy[idx] = [...(copy[idx] ?? []), { ev, input, spoken }];
              return copy;
            })
          }
        />
        <button type="button" data-check-next disabled={!finished} onClick={next} className="mt-4 min-h-[50px] w-full rounded-xl bg-[#0B3B60] text-sm font-bold text-white disabled:opacity-40 active:scale-[0.98]">
          {idx + 1 < turns.length ? L('Sljedeća poruka', 'Next call') : L('Prikaži rezultat', 'Show result')}
        </button>
      </div>
    );
  }

  if (turns && done) {
    const correct = turns.filter((_, i) => passedTurn(answers[i])).length;
    const percent = Math.round((correct / turns.length) * 100);
    const passed = percent >= PASS_PERCENT;
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-5 pb-28" data-check-result>
        <h1 className="font-display text-3xl font-bold text-[#0E2439]">{correct}/{turns.length} · {percent}%</h1>
        <p className={`text-sm font-bold ${passed ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
          {passed ? L('Radio provjera je položena.', 'Radio check passed.') : L(`Nije položeno, prag je ${PASS_PERCENT}%.`, `Not passed, the pass mark is ${PASS_PERCENT}%.`)}
        </p>
        <div className="mt-4 space-y-2.5">
          {turns.map((t, i) => {
            const ok = passedTurn(answers[i]);
            const last = answers[i][answers[i].length - 1];
            return (
              <div key={i} className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs leading-relaxed">
                <p className="flex items-start gap-1.5 text-sm font-semibold text-[#0E2439]">
                  {ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />}
                  {t.line.text}
                </p>
                {!ok && (
                  <p className="mt-1 text-[#7F1D1D]">
                    {L('Prepoznato', 'Recognised')}: „{last.spoken}“
                    {last.ev.critical.length > 0 && <strong className="block">{last.ev.critical.map((c) => criticalText(c, isEn)).join('; ')}</strong>}
                  </p>
                )}
                <p className="mt-1 text-[#64748B]">{L('Sporazum', 'Agreement')} {t.ref}</p>
              </div>
            );
          })}
        </div>
        <button type="button" onClick={() => setTurns(null)} className="mt-5 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B60] text-sm font-semibold text-white active:scale-[0.98]">
          <RotateCcw className="h-4 w-4" />
          {L('Nazad na vježbu', 'Back to practice')}
        </button>
      </div>
    );
  }

  return (
    <div ref={top} className="mx-auto w-full max-w-4xl px-4 py-5 pb-28">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#0E2439]">{L('Razgovor sa tornjem', 'Talking to the tower')}</h1>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#475569]">
        {L(`Poruke su doslovno iz člana 10 Sporazuma o koordinaciji, verzija ${SMATSA_META.version}. Toranj ti se javlja glasom, a ti odgovaraš u mikrofon.`,
          `Calls are verbatim from Article 10 of the Coordination Agreement, version ${SMATSA_META.version}, and are spoken in Montenegrin. English lines are a working translation.`)}
      </p>
      <EntryPointNote language={language} />

      <h2 className="mt-5 text-sm font-bold text-[#0E2439]">{L('Za koju službu vježbaš?', 'Which service do you practise for?')}</h2>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {[{ id: null, label: { cg: 'Sve', en: 'All' } }, ...RADIO_SERVICES].map((s) => (
          <button
            key={s.id ?? 'all'}
            type="button"
            data-service={s.id ?? 'all'}
            aria-pressed={service === s.id}
            onClick={() => {
              apronAudio.playClick();
              setService(s.id);
              setOpen(null);
            }}
            className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold active:scale-[0.98] ${service === s.id ? 'border-[#0B3B60] bg-[#0B3B60] text-white' : 'border-[#CBD5E1] bg-white text-[#334155]'}`}
          >
            {pick(s.label, language)}
          </button>
        ))}
      </div>

      <form
        className="mt-5 rounded-2xl border border-[#F5B400] bg-[#FFFBEB] p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) start();
        }}
      >
        <h2 className="flex items-center gap-1.5 text-base font-bold text-[#0E2439]">
          <GraduationCap className="h-5 w-5" />
          {L('Provjera po sjećanju', 'Check from memory')}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#475569]">
          {L(`Do ${CHECK_SIZE} poruka, bez teksta, po dva pokušaja. Pogrešna pozicija, rulna staza, prag, smisao poruke, izostavljeno predstavljanje ili odobrenje znače da poruka nije ispravna. Prag je ${PASS_PERCENT}%.`,
            `Up to ${CHECK_SIZE} calls, no text, two tries each. A wrong stand, taxiway, threshold or meaning, or a missing identification or clearance, fails the call. Pass mark ${PASS_PERCENT}%.`)}
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="radio_name" className="text-xs font-semibold text-[#334155]">{L('Ime i prezime ili službeni broj', 'Full name or staff ID')}</label>
            <input id="radio_name" value={name} maxLength={80} autoComplete="off" onChange={(e) => setName(e.target.value)} className="mt-1 min-h-[46px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3" />
          </div>
          <button type="submit" data-start-check disabled={!name.trim()} className="min-h-[46px] rounded-xl bg-[#F5B400] px-5 text-sm font-bold text-[#0E2439] disabled:opacity-50 active:scale-[0.98]">
            {L('Počni provjeru', 'Start check')}
          </button>
        </div>
      </form>

      <h2 className="mt-6 text-base font-bold text-[#0E2439]">{L('Vježba po dijalozima', 'Practice by dialogue')}</h2>
      <div className="mt-2 space-y-2">
        {examples.map((e) => {
          const active = open === e.id;
          return (
            <div key={e.id} className="rounded-2xl border border-[#CBD5E1] bg-white">
              <button
                type="button"
                data-dialogue={e.id}
                aria-expanded={active}
                onClick={() => {
                  apronAudio.playClick();
                  setOpen(active ? null : e.id);
                }}
                className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left"
              >
                <span>
                  <span className="block text-sm font-bold text-[#0E2439]">{isEn ? e.titleEn : e.titleCg}</span>
                  <span className="block text-xs text-[#475569]">{e.section} · {isEn ? e.contextEn : e.contextCg}</span>
                </span>
                <ChevronDown className={`h-5 w-5 shrink-0 text-[#0B3B60] transition ${active ? 'rotate-180' : ''}`} />
              </button>
              {active && (
                <div className="px-3 pb-3">
                  <TowerVoiceTrainer title={isEn ? e.titleEn : e.titleCg} lines={e.lines} language={language} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-5 text-xs leading-relaxed text-[#475569]">
        {L('Prepoznavanje govora radi u Chrome-u i Edge-u uz internet. Pretraživač pri tome šalje snimak glasa svom servisu za prepoznavanje (Google, odnosno Microsoft). Aplikacija ne čuva snimke.',
          'Speech recognition works in Chrome and Edge with internet. The browser sends the audio to its own recognition service (Google or Microsoft). This app stores no recordings.')}
      </p>
    </div>
  );
};
