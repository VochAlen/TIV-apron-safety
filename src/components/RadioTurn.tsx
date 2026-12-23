import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mic, Send, Square, XCircle } from 'lucide-react';
import type { PhraseologyLine } from '../data/smatsaAgreement';
import { apronAudio } from '../utils/audio';
import type { AppLang } from '../utils/progressStore';
import { evaluateRadioCall, RADIO_PASS, type RadioEvaluation } from '../utils/radioCheck';
import {
  isSpeechRecognitionSupported,
  type RecognitionLocale,
  type RecognitionSession,
  startTowerSpeechRecognition,
} from '../utils/speechRecognition';
import { speakText, stopSpeech } from '../utils/tts';
import { SpeakButton } from './SpeakButton';

const LOCALE_KEY = 'tivat_apron_speech_locale_v1';
const LOCALES: { id: RecognitionLocale; label: string }[] = [
  { id: 'sr-RS', label: 'Srpski' },
  { id: 'hr-HR', label: 'Hrvatski' },
  { id: 'bs-BA', label: 'Bosanski' },
];
function loadLocale(): RecognitionLocale {
  try {
    const v = window.localStorage.getItem(LOCALE_KEY);
    return LOCALES.find((l) => l.id === v)?.id ?? 'sr-RS';
  } catch {
    return 'sr-RS';
  }
}

export function criticalText(c: RadioEvaluation['critical'][number], isEn: boolean): string {
  switch (c.kind) {
    case 'missing':
      return isEn ? `not heard: ${c.value}` : `nije se čulo: ${c.value}`;
    case 'extra':
      return isEn ? `wrong designator: ${c.value}` : `pogrešna oznaka: ${c.value}`;
    case 'negation':
      return isEn ? 'the meaning was reversed (NO / NOT)' : 'promijenjen smisao poruke (NE / NIJE)';
    case 'identity':
      return c.value === 'TORANJ' ? (isEn ? 'you did not call the tower (TORANJ)' : 'nisi pozvao TORANJ') : isEn ? `you did not identify yourself (${c.value})` : `nisi se predstavio (${c.value})`;
    default:
      return isEn ? 'the clearance was not read back (ODOBRENO)' : 'nisi ponovio odobrenje (ODOBRENO)';
  }
}

interface Props {
  line: PhraseologyLine;
  /** The tower call being answered, if any. */
  tower?: PhraseologyLine | null;
  language: AppLang;
  /** practice: text can be shown and any number of tries. check: from memory, two tries. */
  mode: 'practice' | 'check';
  onResult: (ev: RadioEvaluation, input: 'mic' | 'typed', spoken: string) => void;
}

/** One radio transmission: listen to the tower, speak, get it checked. Remount with a new key per turn. */
export const RadioTurn: React.FC<Props> = ({ line, tower, language, mode, onResult }) => {
  const isEn = language === 'en';
  const L = (cg: string, en: string) => (isEn ? en : cg);
  const supported = isSpeechRecognitionSupported();
  const [locale, setLocale] = useState<RecognitionLocale>(loadLocale);
  const [showText, setShowText] = useState(mode === 'practice');
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RadioEvaluation | null>(null);
  const [tries, setTries] = useState(0);
  const session = useRef<RecognitionSession | null>(null);
  const alive = useRef(true);
  const locked = mode === 'check' && (result?.status === 'pass' || tries >= 2);

  useEffect(() => {
    alive.current = true;
    if (tower) speakText(tower.text, 'radio_tower', { lang: 'cg' });
    return () => {
      alive.current = false;
      session.current?.abort();
      stopSpeech();
    };
    // The component is remounted for every turn
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const grade = (spoken: string, input: 'mic' | 'typed') => {
    const ev = evaluateRadioCall(line.text, spoken);
    setResult(ev);
    setTries((t) => t + 1);
    if (ev.status === 'pass') apronAudio.playSuccess();
    else apronAudio.playWarning();
    onResult(ev, input, spoken);
  };

  const toggleMic = () => {
    if (listening) {
      session.current?.stop();
      return;
    }
    stopSpeech();
    apronAudio.playRadioChirp();
    setError(null);
    setResult(null);
    setTranscript('');
    let heard = '';
    let failed = false;
    session.current = startTowerSpeechRecognition(
      language,
      {
        onStart: () => alive.current && setListening(true),
        onInterim: (t) => {
          heard = t;
          if (alive.current) setTranscript(t);
        },
        onFinal: (t) => {
          heard = t;
          if (alive.current) setTranscript(t);
        },
        onError: (msg) => {
          failed = true;
          if (alive.current) setError(msg);
        },
        onEnd: () => {
          session.current = null;
          if (!alive.current) return;
          setListening(false);
          if (heard.trim()) grade(heard.trim(), 'mic');
          else if (!failed) setError(L('Ništa se nije čulo. Pokušaj ponovo.', 'Nothing was heard. Try again.'));
        },
      },
      locale
    );
  };

  // During a check typing is only a fallback for devices without speech recognition
  const typingAllowed = mode === 'practice' || !supported || Boolean(error);

  return (
    <div>
      {tower && (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-[#BFDBFE] bg-[#EEF4FA] p-3 text-sm leading-relaxed text-[#0E2439]">
          <div>
            <strong className="text-[#0B3B60]">KL:</strong> {tower.text}
            {isEn && <span className="mt-1 block text-xs text-[#64748B]">{tower.textEn}</span>}
          </div>
          <SpeakButton id="radio_tower" text={tower.text} compact label={L('Poslušaj toranj', 'Listen to the tower')} lang="cg" />
        </div>
      )}

      <div className="mt-2.5 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <p className="text-xs font-bold text-[#9A3412]">{L('Ti si', 'You are')}: {line.speaker}</p>
        <p className="mt-1 text-sm leading-relaxed text-[#0E2439]">{isEn ? line.cueEn : line.cueCg}</p>
        {(showText || locked) && (
          <div className="mt-2 flex items-start justify-between gap-2 rounded-lg bg-[#F8FAFC] p-2.5" data-model>
            <p className="text-sm leading-relaxed font-semibold text-[#0E2439]">
              {line.text}
              {isEn && <span className="mt-1 block text-xs font-normal text-[#64748B]">{line.textEn}</span>}
            </p>
            <SpeakButton id="radio_model" text={line.text} compact label={L('Primjer', 'Example')} lang="cg" />
          </div>
        )}
        {mode === 'practice' && (
          <button type="button" onClick={() => setShowText((v) => !v)} className="mt-1 min-h-[40px] text-xs font-semibold text-[#0B3B60] underline underline-offset-4">
            {showText ? L('Sakrij tekst i probaj po sjećanju', 'Hide the text and try from memory') : L('Prikaži tekst poruke', 'Show the call text')}
          </button>
        )}
      </div>

      {!locked && (
        <button
          type="button"
          data-mic
          disabled={!supported}
          onClick={toggleMic}
          className={`mt-3 flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-xl px-4 text-sm font-bold text-white transition active:scale-[0.98] disabled:opacity-45 ${listening ? 'bg-[#DC2626]' : 'bg-[#0B3B60]'}`}
        >
          {listening ? <Square className="h-5 w-5 fill-current" /> : <Mic className="h-5 w-5" />}
          {listening ? L('Slušam. Dodirni kada završiš', 'Listening. Tap when finished') : tries ? L('Ponovi poruku', 'Repeat the call') : L('Dodirni i govori', 'Tap and speak')}
        </button>
      )}

      {!supported && (
        <p className="mt-2 text-xs leading-relaxed text-[#9A3412]">
          {L('Ovaj pretraživač ne prepoznaje govor. Otvori aplikaciju u Chrome-u ili Edge-u, ili upiši poruku.', 'This browser has no speech recognition. Use Chrome or Edge, or type the call.')}
        </p>
      )}
      {error && <p className="mt-2 rounded-xl bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]">{error}</p>}

      {typingAllowed && !locked && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.trim()) {
              setTranscript(typed.trim());
              grade(typed.trim(), 'typed');
            }
          }}
          className="mt-2 flex items-center gap-1.5"
        >
          <input
            type="text"
            data-typed
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            aria-label={L('Upiši poruku', 'Type the call')}
            placeholder={L('Ili upiši poruku', 'Or type the call')}
            className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3 text-[#0E2439] placeholder:text-[#64748B]"
          />
          <button type="submit" aria-label={L('Provjeri', 'Check')} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#F1F5F9] text-[#0B3B60] active:scale-[0.97]">
            <Send className="h-4 w-4" />
          </button>
        </form>
      )}

      {transcript && (
        <p className="mt-2 text-xs leading-relaxed text-[#475569]">
          {L('Prepoznato', 'Recognised')}: <span className="font-medium text-[#0E2439]">„{transcript}“</span>
        </p>
      )}

      {result && (
        <div data-verdict={result.status} className={`mt-2 rounded-xl border p-3 text-xs ${result.status === 'pass' ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#14532D]' : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'}`}>
          <p className="flex items-center gap-1.5 text-sm font-bold">
            {result.status === 'pass' ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            {result.status === 'pass'
              ? L('Poruka je ispravna', 'Correct call')
              : result.critical.length
              ? L('Kritična greška', 'Critical error')
              : L(`Nepotpuno, treba najmanje ${RADIO_PASS}% riječi`, `Incomplete, at least ${RADIO_PASS}% of words needed`)}
            <span className="ml-auto font-mono-num">{result.score}%</span>
          </p>
          {result.critical.length > 0 && (
            <ul className="mt-1.5 space-y-0.5 font-semibold">
              {result.critical.map((c, i) => (
                <li key={i}>• {criticalText(c, isEn)}</li>
              ))}
            </ul>
          )}
          {(mode === 'practice' || locked) && result.words.some((w) => !w.ok) && (
            <p className="mt-1.5">
              {L('Nije se čulo', 'Not heard')}: <strong>{result.words.filter((w) => !w.ok).map((w) => w.text).join(', ')}</strong>
            </p>
          )}
          {mode === 'check' && !locked && <p className="mt-1.5">{L('Imaš još jedan pokušaj.', 'You have one more try.')}</p>}
        </div>
      )}

      {supported && (
        <label className="mt-2.5 flex items-center gap-2 text-xs text-[#475569]">
          {L('Jezik prepoznavanja', 'Recognition language')}
          <select
            value={locale}
            onChange={(e) => {
              const v = e.target.value as RecognitionLocale;
              setLocale(v);
              try {
                window.localStorage.setItem(LOCALE_KEY, v);
              } catch {
                // Preference only
              }
            }}
            className="min-h-[40px] rounded-lg border border-[#CBD5E1] bg-white px-2 font-semibold text-[#0E2439]"
          >
            {LOCALES.map((l) => (
              <option key={l.id} value={l.id}>{l.label}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
};
