import type { AppLang } from './progressStore';

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionResultList {
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionResult;
}

interface BrowserSpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: BrowserSpeechRecognitionResultList;
}

interface BrowserSpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message?: string;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: BrowserSpeechRecognitionErrorEvent) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export interface RecognitionSession {
  stop: () => void;
  abort: () => void;
}

export interface RecognitionCallbacks {
  onStart?: () => void;
  onInterim?: (transcript: string) => void;
  onFinal?: (transcript: string) => void;
  onError?: (friendlyMessage: string, rawCode: string) => void;
  onEnd?: () => void;
}

export function mapRecognitionError(code: string, lang: AppLang): string {
  const isEn = lang === 'en';
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return isEn
        ? 'Microphone access denied. Allow microphone permission in your browser or use typed readback below.'
        : 'Pristup mikrofonu je odbijen. Dozvolite mikrofon u pretraživaču ili upišite odgovor ručno.';
    case 'no-speech':
      return isEn
        ? 'No speech detected. Hold closer to the microphone and try again.'
        : 'Glas nije detektovan. Približite se mikrofonu i pokušajte ponovo.';
    case 'audio-capture':
      return isEn
        ? 'No microphone found on this device. You can type your readback below.'
        : 'Mikrofon nije pronađen na uređaju. Možete upisati odgovor ručno.';
    case 'network':
      return isEn
        ? 'Speech recognition requires network access in this browser. Use typed readback if offline.'
        : 'Prepoznavanje govora zahtijeva internet vezu u ovom pretraživaču. Možete upisati odgovor ručno.';
    case 'aborted':
      return '';
    default:
      return isEn
        ? 'Could not process voice input. Please try again or type your response.'
        : 'Glasovni unos nije uspio. Pokušajte ponovo ili upišite odgovor ručno.';
  }
}

export function startTowerSpeechRecognition(
  lang: AppLang,
  callbacks: RecognitionCallbacks
): RecognitionSession | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError?.(
      lang === 'en'
        ? 'Speech recognition is not supported in this browser. Type your response below to check accuracy.'
        : 'Prepoznavanje govora nije podržano u ovom pretraživaču. Upišite odgovor ispod za provjeru tačnosti.',
      'unsupported'
    );
    return null;
  }

  const recognition = new Ctor();
  // South Slavic recognition (sr-RS handles Montenegrin/Serbian aviation phraseology reliably)
  recognition.lang = lang === 'en' ? 'en-GB' : 'sr-RS';
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  let accumulatedFinal = '';

  recognition.onstart = () => {
    callbacks.onStart?.();
  };

  recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const text = result[0]?.transcript ?? '';
      if (result.isFinal) {
        accumulatedFinal += `${accumulatedFinal ? ' ' : ''}${text.trim()}`;
      } else {
        interim += `${interim ? ' ' : ''}${text.trim()}`;
      }
    }
    const combined = `${accumulatedFinal}${interim ? ` ${interim}` : ''}`.trim();
    if (combined) callbacks.onInterim?.(combined);
    if (accumulatedFinal) callbacks.onFinal?.(accumulatedFinal.trim());
  };

  recognition.onerror = (ev: BrowserSpeechRecognitionErrorEvent) => {
    const msg = mapRecognitionError(ev.error, lang);
    if (msg) callbacks.onError?.(msg, ev.error);
  };

  recognition.onend = () => {
    if (accumulatedFinal) {
      callbacks.onFinal?.(accumulatedFinal.trim());
    }
    callbacks.onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    callbacks.onError?.(
      lang === 'en'
        ? 'Unable to start microphone right now. Try again in a moment.'
        : 'Mikrofon trenutno nije moguće pokrenuti. Pokušajte ponovo.',
      'start-failed'
    );
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    },
    abort: () => {
      try {
        recognition.abort();
      } catch {
        // ignore
      }
    },
  };
}

/** Normalize Montenegrin/Serbian & English aviation phraseology for tolerant matching */
function normalizeAviationText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/č/g, 'c')
    .replace(/ć/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'dj')
    .replace(/[„“"'.,;:!?()\-–—]/g, ' ')
    // Common NATO & local spoken equivalents
    .replace(/\balpha\b|\balfa\b/g, 'a')
    .replace(/\bbravo\b/g, 'b')
    .replace(/\bentry exit\b/g, 'ea')
    .replace(/\be\s+a\b/g, 'ea')
    .replace(/\be\s+b\b/g, 'eb')
    .replace(/\brunway\b|\bpoletno\s+sletna\s+staza\b|\bpoletno\s+sletnu\s+stazu\b/g, 'rwy')
    .replace(/\bpss\b/g, 'rwy')
    .replace(/\btaxiway\b|\brulna\s+staza\b|\brulnoj\s+stazi\b|\brulnu\s+stazu\b/g, 'twy')
    .replace(/\broger\b|\bwilco\b|\baffirm\b/g, 'u redu')
    .replace(/\bcleared\b|\bapproved\b|\bpermission\b/g, 'odobren')
    .replace(/\bodobreno\b|\bodobrenje\b/g, 'odobren')
    .replace(/\bsigurno\b|\bsigurnom\b/g, 'sigurno')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP_WORDS = new Set([
  'na',
  'za',
  'da',
  'se',
  'je',
  'i',
  'u',
  'sa',
  'po',
  'do',
  'od',
  'ka',
  'je',
  'su',
  'to',
  'ce',
  'cemo',
  'the',
  'and',
  'for',
  'are',
  'you',
  'our',
  'your',
  'that',
  'this',
  'with',
  'from',
  'into',
  'on',
  'at',
  'of',
  'is',
  'be',
  'will',
  'have',
  'please',
  'thanks',
  'thank',
]);

export interface ReadbackEvaluation {
  score: number; // 0..100
  status: 'pass' | 'partial' | 'retry';
  matchedTokens: string[];
  missingTokens: string[];
  /** Safety-critical mismatch (stand, taxiway, runway or negation): never a pass. */
  critical?: string[];
}

/**
 * Evaluates a user's spoken or typed readback against the expected SMATSA phraseology line.
 */
const CRITICAL = /^(\d+[a-z]?|a|b|ea|eb|ga?\d+)$/;
const isCritical = (tok: string) => CRITICAL.test(tok);
const NEGATION = /^(ne|nije|nijesu|nisu|nemoj|nemojte|nemate|nema|not|no|negative|negativ|negativno|nemoguce|dont|cannot)$/;
/** Spoken numbers, so "pozicije šest" counts as "pozicije 6". */
const NUMBER_WORDS: Record<string, string> = {
  jedan: '1', jedna: '1', jedne: '1', one: '1', dva: '2', dvije: '2', two: '2', tri: '3', three: '3', cetiri: '4', four: '4',
  pet: '5', five: '5', sest: '6', six: '6', sedam: '7', seven: '7', osam: '8', eight: '8', devet: '9', nine: '9', deset: '10', ten: '10',
};
const PREPOSITIONS = /^(sa|s|do|na|ka|preko|kod|from|to|at|via|stand|twy|rwy|pozicija|pozicije|poziciji|poziciju|stazi|stazu|staze|staza)$/;

function words(raw: string): string[] {
  return normalizeAviationText(raw.replace(/don['’]t/gi, 'dont')).split(' ').filter(Boolean).map((w) => NUMBER_WORDS[w] ?? w);
}

/** Stands, taxiways, runways and numbers in order. A lone "a" is a designator only after a place word. */
function criticalSequence(list: string[], isEnglishArticle: boolean): string[] {
  return list.filter((w, i) => {
    if (!isCritical(w)) return false;
    if (w === 'a') return isEnglishArticle ? PREPOSITIONS.test(list[i - 1] ?? '') : i === list.length - 1 || PREPOSITIONS.test(list[i - 1] ?? '');
    return true;
  });
}

export function evaluateReadback(expectedText: string, spokenText: string): ReadbackEvaluation {
  const normSpoken = normalizeAviationText(spokenText);

  if (!normSpoken) {
    return { score: 0, status: 'retry', matchedTokens: [], missingTokens: [] };
  }

  const expectedWords = words(expectedText);
  const spokenList = words(spokenText);
  const english = /\b(the|taxi|stand|tower|to)\b/i.test(expectedText);
  const expectedCritical = criticalSequence(expectedWords, english);
  const spokenCritical = criticalSequence(spokenList, english);
  const critical: string[] = [];
  const count = (list: string[], v: string) => list.filter((x) => x === v).length;
  [...new Set([...expectedCritical, ...spokenCritical])].forEach((v) => {
    // Repeating a correct designator is fine; a missing or foreign one is not
    if (count(expectedCritical, v) === 0 || count(spokenCritical, v) === 0) critical.push(v.toUpperCase());
  });
  const negExp = expectedWords.filter((w) => NEGATION.test(w)).length;
  const negSpk = spokenList.filter((w) => NEGATION.test(w)).length;
  if ((negExp > 0) !== (negSpk > 0)) critical.push(negSpk > 0 ? 'NIJE / NE' : expectedWords.find((w) => NEGATION.test(w))!.toUpperCase());

  // Extract unique significant tokens (preserving digits like 1, 2, 32, 14, A, B, EA, EB)
  const rawTokens = expectedText
    .replace(/[„“"'.,;:!?()\-–—]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const keyTokens: { display: string; norm: string }[] = [];

  rawTokens.forEach((tok) => {
    const norm = normalizeAviationText(tok);
    if (!norm) return;
    if (seen.has(norm)) return;
    // Keep aviation designators (a, b, ea, eb, numbers, twy, rwy, oc, kl, fto) or words >= 3 chars not in stop words
    const isCode = /^[0-9]+[a-z]?$|^(a|b|ea|eb|oc|kl|twy|rwy|pss|fto|g1|g2|g3|g4|g5|g6|ga1|ga2|ga3|ga4|ga5|ga6)$/i.test(norm);
    if (norm === 'a' && !expectedCritical.includes('a')) return; // conjunction / article
    if (!isCode && (norm.length < 3 || STOP_WORDS.has(norm))) return;
    seen.add(norm);
    keyTokens.push({ display: tok, norm });
  });

  if (keyTokens.length === 0) {
    return { score: 100, status: 'pass', matchedTokens: [], missingTokens: [] };
  }

  const spokenWords = new Set([...normSpoken.split(' ').filter(Boolean), ...spokenList]);
  const matchedTokens: string[] = [];
  const missingTokens: string[] = [];

  keyTokens.forEach((k) => {
    const direct = spokenWords.has(k.norm);
    // Codes and numbers must match exactly; substring matching is only for ordinary words
    const partialPhrase = !isCritical(k.norm) && k.norm.length >= 4 && normSpoken.includes(k.norm);
    // Fuzzy prefix match for inflected South Slavic endings (e.g. "poziciji"/"poziciju"/"pozicija")
    const stem = k.norm.length >= 5 ? k.norm.slice(0, 5) : '';
    const stemMatch =
      Boolean(stem) &&
      Array.from(spokenWords).some((w) => w.startsWith(stem) || (w.length >= 5 && k.norm.startsWith(w.slice(0, 5))));

    if (direct || partialPhrase || stemMatch) {
      matchedTokens.push(k.display);
    } else {
      missingTokens.push(k.display);
    }
  });

  const score = Math.round((matchedTokens.length / keyTokens.length) * 100);
  const status: ReadbackEvaluation['status'] =
    critical.length > 0 ? 'retry' : score >= 65 ? 'pass' : score >= 38 ? 'partial' : 'retry';

  return { score, status, matchedTokens, missingTokens, critical };
}
