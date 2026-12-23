/**
 * Web Speech API Text-to-Speech helper prioritizing a Serbian female voice (sr-RS).
 * Works natively in modern browsers with graceful South Slavic fallback (hr-HR / bs-BA).
 */

import type { AppLang } from './progressStore';

const VOICE_PREF_KEY = 'tivat_apron_tts_voice_v1';

const FEMALE_HINTS_SR = [
  'female',
  'woman',
  'žensk',
  'zensk',
  'jelena',
  'milena',
  'maja',
  'ivana',
  'ana',
  'sofija',
  'nikolina',
  'danijela',
  'daria',
  'gabrijela',
  'vesna',
  'katarina',
  'marija',
  'sandra',
  'tina',
  'lara',
  'mateja',
  'google srpski',
];

const FEMALE_HINTS_EN = [
  'female',
  'woman',
  'samantha',
  'victoria',
  'karen',
  'serena',
  'moira',
  'tessa',
  'fiona',
  'zira',
  'susan',
  'hazel',
  'libby',
  'sonia',
  'jenny',
  'aria',
  'ava',
  'emma',
  'olivia',
  'allison',
  'google uk english female',
  'google us english',
];

const MALE_HINTS = [
  'male',
  'mušk',
  'musk',
  'nicholas',
  'marko',
  'nikola',
  'stefan',
  'miloš',
  'milos',
  'dušan',
  'dusan',
  'ivan',
  'petar',
  'aleksandar',
  'srećko',
  'daniel',
  'david',
  'george',
  'oliver',
  'thomas',
  'ryan',
  'guy',
  'fred',
];

type TtsListener = (speakingId: string | null) => void;

const listeners = new Set<TtsListener>();
let activeSpeakingId: string | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let preferredVoiceURI: string | null = null;

try {
  if (typeof window !== 'undefined') {
    preferredVoiceURI = window.localStorage.getItem(VOICE_PREF_KEY);
  }
} catch {
  preferredVoiceURI = null;
}

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

function notify() {
  listeners.forEach((fn) => fn(activeSpeakingId));
}

export function subscribeTts(fn: TtsListener): () => void {
  listeners.add(fn);
  fn(activeSpeakingId);
  return () => {
    listeners.delete(fn);
  };
}

export function loadVoices(): SpeechSynthesisVoice[] {
  if (!isTtsSupported()) return [];
  const list = window.speechSynthesis.getVoices();
  if (list.length > 0) {
    cachedVoices = list;
  }
  return cachedVoices;
}

if (isTtsSupported()) {
  loadVoices();
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      loadVoices();
    });
  } else {
    window.speechSynthesis.onvoiceschanged = () => {
      loadVoices();
    };
  }
}

function scoreVoice(v: SpeechSynthesisVoice, appLang: AppLang): number {
  const lang = v.lang.toLowerCase();
  const name = v.name.toLowerCase();
  let score = 0;

  if (appLang === 'en') {
    if (lang.startsWith('en-gb') || lang.startsWith('en-ie')) score += 120;
    else if (lang.startsWith('en-us') || lang.startsWith('en-au') || lang === 'en') score += 110;
    else if (lang.startsWith('en')) score += 95;
    else return -100;
  } else {
    if (lang.startsWith('sr-rs') || lang.startsWith('sr-latn') || lang === 'sr') score += 120;
    else if (lang.startsWith('sr')) score += 110;
    else if (lang.startsWith('cnr') || lang.startsWith('sr-me')) score += 115;
    else if (lang.startsWith('bs')) score += 75;
    else if (lang.startsWith('hr')) score += 70;
    else if (lang.startsWith('sl')) score += 20;
    else return -100;
  }

  const femaleHints = appLang === 'en' ? FEMALE_HINTS_EN : FEMALE_HINTS_SR;
  const isFemale = femaleHints.some((h) => name.includes(h));
  const isMale = MALE_HINTS.some((h) => name.includes(h));
  if (isFemale && !isMale) score += 45;
  if (isMale) score -= 35;

  if (name.includes('google') || name.includes('neural') || name.includes('natural')) score += 12;

  return score;
}

export function getBestSerbianFemaleVoice(appLang: AppLang = 'cg'): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  if (voices.length === 0) return null;

  if (preferredVoiceURI) {
    const picked = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (picked) {
      const l = picked.lang.toLowerCase();
      if (appLang === 'en' ? l.startsWith('en') : !l.startsWith('en')) {
        return picked;
      }
    }
  }

  const ranked = [...voices]
    .map((v) => ({ v, s: scoreVoice(v, appLang) }))
    .filter((item) => item.s > -50)
    .sort((a, b) => b.s - a.s);

  return ranked[0]?.v ?? null;
}

export function getAvailableRegionalVoices(appLang: AppLang = 'cg'): SpeechSynthesisVoice[] {
  const voices = loadVoices();
  const filtered = voices.filter((v) => {
    const l = v.lang.toLowerCase();
    if (appLang === 'en') return l.startsWith('en');
    return l.startsWith('sr') || l.startsWith('hr') || l.startsWith('bs') || l.startsWith('cnr') || l.startsWith('sl');
  });
  return filtered.length > 0 ? filtered.slice(0, 14) : voices.slice(0, 12);
}

export function setPreferredVoiceURI(uri: string | null) {
  preferredVoiceURI = uri;
  try {
    if (uri) window.localStorage.setItem(VOICE_PREF_KEY, uri);
    else window.localStorage.removeItem(VOICE_PREF_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getActiveVoiceLabel(appLang: AppLang = 'cg'): string {
  if (!isTtsSupported()) {
    return appLang === 'en' ? 'TTS is not supported in this browser' : 'TTS nije podržan u ovom pretraživaču';
  }
  const v = getBestSerbianFemaleVoice(appLang);
  if (!v) return appLang === 'en' ? 'Default voice (en-GB)' : 'Podrazumijevani glas (sr-RS)';
  return `${v.name} (${v.lang})`;
}

export function stopSpeech() {
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
  if (activeSpeakingId !== null) {
    activeSpeakingId = null;
    notify();
  }
}

const SPELLED = new Set(['PSS', 'OC', 'FTO', 'EA', 'EB', 'KL', 'A', 'B']);

/** Radio calls are written in capitals; some voices would spell every word letter by letter. */
function toSpeakable(text: string): string {
  const letters = text.match(/\p{L}/gu) ?? [];
  const upper = text.match(/\p{Lu}/gu) ?? [];
  if (letters.length < 6 || upper.length / letters.length < 0.7) return text;
  return text
    .replace(/\bMIN\b\.?/g, 'minuta')
    .replace(/\p{L}[\p{L}\d]*/gu, (w) => (SPELLED.has(w) || /\d/.test(w) ? w : w.toLowerCase()));
}

export function speakText(
  text: string,
  id = 'default',
  options?: { rate?: number; pitch?: number; lang?: AppLang }
) {
  if (!isTtsSupported()) return false;
  const cleaned = toSpeakable(text.replace(/\s+/g, ' ').trim());
  if (!cleaned) return false;

  const appLang: AppLang = options?.lang ?? 'cg';

  // Toggle off if already reading the exact same item
  if (activeSpeakingId === id && window.speechSynthesis.speaking) {
    stopSpeech();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(cleaned);
    const voice = getBestSerbianFemaleVoice(appLang);
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = appLang === 'en' ? 'en-GB' : 'sr-RS';
    }

    const lowerName = (voice?.name ?? '').toLowerCase();
    const femaleHints = appLang === 'en' ? FEMALE_HINTS_EN : FEMALE_HINTS_SR;
    const clearlyFemale = femaleHints.some((h) => lowerName.includes(h));
    utter.rate = options?.rate ?? (appLang === 'en' ? 0.98 : 0.96);
    utter.pitch = options?.pitch ?? (clearlyFemale ? 1.02 : 1.08);
    utter.volume = 1;

    activeSpeakingId = id;
    notify();

    utter.onend = () => {
      if (activeSpeakingId === id) {
        activeSpeakingId = null;
        notify();
      }
    };
    utter.onerror = () => {
      if (activeSpeakingId === id) {
        activeSpeakingId = null;
        notify();
      }
    };

    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    activeSpeakingId = null;
    notify();
    return false;
  }
}
