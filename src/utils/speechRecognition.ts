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

export type RecognitionLocale = 'sr-RS' | 'hr-HR' | 'bs-BA';

export function startTowerSpeechRecognition(
  lang: AppLang,
  callbacks: RecognitionCallbacks,
  locale: RecognitionLocale = 'sr-RS'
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
  // The agreement is in Montenegrin, so calls are always recognised in a South Slavic locale
  recognition.lang = locale;
  // Radio calls contain pauses: keep listening until the user releases the button
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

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
        const part = text.trim();
        // Android Chrome repeats the whole utterance in every final result
        if (part.toLowerCase().startsWith(accumulatedFinal.toLowerCase())) accumulatedFinal = part;
        else accumulatedFinal += ` ${part}`;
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
