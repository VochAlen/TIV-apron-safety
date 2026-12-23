import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Mic,
  MicOff,
  Radio,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import type { PhraseologyLine } from '../data/smatsaAgreement';
import { apronAudio } from '../utils/audio';
import type { AppLang } from '../utils/progressStore';
import {
  evaluateReadback,
  isSpeechRecognitionSupported,
  type ReadbackEvaluation,
  type RecognitionSession,
  startTowerSpeechRecognition,
} from '../utils/speechRecognition';
import { SpeakButton } from './SpeakButton';

interface TowerVoiceTrainerProps {
  id: string;
  title: string;
  lines: PhraseologyLine[];
  language: AppLang;
}

export const TowerVoiceTrainer: React.FC<TowerVoiceTrainerProps> = ({
  id,
  title,
  lines,
  language,
}) => {
  const isEn = language === 'en';
  const supported = useMemo(() => isSpeechRecognitionSupported(), []);

  // User practices every non-tower line (vehicle / FOLLOW ME / OC / FTO / SRPIŽ)
  const userTurnIndices = useMemo(() => {
    const indices = lines
      .map((l, idx) => (l.speaker !== 'KL' ? idx : -1))
      .filter((i) => i >= 0);
    return indices.length > 0 ? indices : lines.map((_, idx) => idx);
  }, [lines]);

  const [stepIdx, setStepIdx] = useState(0);
  const [showScript, setShowScript] = useState(true);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [typedInput, setTypedInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<ReadbackEvaluation | null>(null);
  const sessionRef = useRef<RecognitionSession | null>(null);

  const lineIndex = userTurnIndices[Math.min(stepIdx, userTurnIndices.length - 1)] ?? 0;
  const targetLine = lines[lineIndex];
  const prevLine = lineIndex > 0 ? lines[lineIndex - 1] : null;

  const targetSpeaker = targetLine ? (isEn ? targetLine.speakerEn : targetLine.speaker) : '';
  const targetText = targetLine ? (isEn ? targetLine.textEn : targetLine.text) : '';
  const prevSpeaker = prevLine ? (isEn ? prevLine.speakerEn : prevLine.speaker) : '';
  const prevText = prevLine ? (isEn ? prevLine.textEn : prevLine.text) : '';

  useEffect(() => {
    return () => {
      sessionRef.current?.abort();
      sessionRef.current = null;
    };
  }, []);

  // Reset trainer cleanly when switching dialogue or language
  useEffect(() => {
    sessionRef.current?.abort();
    sessionRef.current = null;
    setListening(false);
    setStepIdx(0);
    setTranscript('');
    setTypedInput('');
    setErrorMsg(null);
    setEvaluation(null);
  }, [id, language]);

  const runEvaluation = (spoken: string) => {
    const res = evaluateReadback(targetText, spoken);
    setEvaluation(res);
    if (res.status === 'pass') apronAudio.playSuccess();
    else if (res.status === 'retry') apronAudio.playWarning();
  };

  const toggleMic = () => {
    apronAudio.playClick();
    if (listening) {
      sessionRef.current?.stop();
      setListening(false);
      return;
    }

    setErrorMsg(null);
    setEvaluation(null);
    setTranscript('');

    let latestSpoken = '';
    const session = startTowerSpeechRecognition(language, {
      onStart: () => setListening(true),
      onInterim: (text) => {
        latestSpoken = text;
        setTranscript(text);
      },
      onFinal: (text) => {
        latestSpoken = text;
        setTranscript(text);
        setTypedInput(text);
      },
      onError: (msg) => {
        setErrorMsg(msg);
        setListening(false);
      },
      onEnd: () => {
        setListening(false);
        sessionRef.current = null;
        if (latestSpoken.trim()) {
          runEvaluation(latestSpoken.trim());
        }
      },
    });
    sessionRef.current = session;
  };

  const handleCheckTyped = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = typedInput.trim();
    if (!cleaned) return;
    apronAudio.playClick();
    setErrorMsg(null);
    setTranscript(cleaned);
    runEvaluation(cleaned);
  };

  const nextTurn = () => {
    apronAudio.playClick();
    setStepIdx((prev) => (prev + 1) % userTurnIndices.length);
    setTranscript('');
    setTypedInput('');
    setErrorMsg(null);
    setEvaluation(null);
  };

  const resetAll = () => {
    apronAudio.playClick();
    sessionRef.current?.abort();
    setListening(false);
    setStepIdx(0);
    setTranscript('');
    setTypedInput('');
    setErrorMsg(null);
    setEvaluation(null);
  };

  return (
    <div className="rounded-2xl border border-[#BFDBFE] bg-[#F8FAFC] p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B3B60] text-white">
            <Radio className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#0E2439]">
              {isEn ? 'Voice Radio Readback Simulator' : 'Glasovni simulator radio-veze'}
            </div>
            <div className="text-[11px] text-[#475569]">
              {title} · {isEn ? 'Turn' : 'Replika'} {stepIdx + 1}/{userTurnIndices.length} ·{' '}
              {isEn ? 'Channel 1 (en-GB)' : 'Kanal 1 (sr-RS)'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowScript((v) => !v)}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-[11px] font-semibold text-[#334155] active:scale-[0.97]"
          >
            {showScript ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{showScript ? (isEn ? 'Hide hint' : 'Sakrij tekst') : isEn ? 'Show hint' : 'Prikaži tekst'}</span>
          </button>
          <button
            type="button"
            onClick={resetAll}
            aria-label={isEn ? 'Reset radio drill' : 'Resetuj vježbu'}
            className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#475569] active:scale-[0.97]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Previous Tower prompt */}
      {prevLine && (
        <div className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-[#BFDBFE] bg-[#EEF4FA] p-3 text-xs text-[#0E2439]">
          <div className="leading-relaxed">
            <span className="font-bold text-[#0B3B60]">{prevSpeaker}:</span> {prevText}
          </div>
          <SpeakButton
            id={`ptt_prev_${id}_${stepIdx}`}
            text={prevText}
            compact
            label={isEn ? 'Listen' : 'Poslušaj'}
            lang={language}
          />
        </div>
      )}

      {/* User's expected response card */}
      <div className="mt-2.5 rounded-xl border border-[#E2E8F0] bg-white p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#9A3412]">
            {isEn ? `Your call (${targetSpeaker}):` : `Tvoj poziv / odgovor (${targetSpeaker}):`}
          </span>
          <SpeakButton
            id={`ptt_model_${id}_${stepIdx}`}
            text={targetText}
            compact
            label={isEn ? 'Example' : 'Primjer'}
            lang={language}
          />
        </div>
        <p className="mt-1 text-xs font-medium leading-relaxed text-[#0E2439]">
          {showScript
            ? targetText
            : isEn
              ? 'Hidden — speak your SMATSA Channel 1 readback from memory, or reveal the hint.'
              : 'Sakriveno — izgovori SMATSA poruku na kanalu 1 po sjećanju ili prikaži tekst.'}
        </p>
      </div>

      {/* Big Push-to-Talk Mic Button */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggleMic}
          disabled={!supported}
          className={`flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition active:scale-[0.98] disabled:opacity-50 ${
            listening
              ? 'bg-[#DC2626] text-white'
              : 'bg-[#0B3B60] text-white'
          }`}
        >
          {listening ? <MicOff className="h-4 w-4 shrink-0" /> : <Mic className="h-4 w-4 shrink-0" />}
          <span>
            {listening
              ? isEn
                ? 'Listening… Tap to stop & score'
                : 'Slušam… Dodirni za kraj i ocjenu'
              : isEn
                ? 'Speak Tower Response (Mic)'
                : 'Izgovori odgovor (Mikrofon)'}
          </span>
        </button>

        {userTurnIndices.length > 1 && (
          <button
            type="button"
            onClick={nextTurn}
            className="min-h-[48px] shrink-0 rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-xs font-bold text-[#0E2439] active:scale-[0.98]"
          >
            {isEn ? 'Next turn' : 'Sljedeća'}
          </button>
        )}
      </div>

      {!supported && (
        <p className="mt-2 text-[11px] font-medium text-[#9A3412]">
          {isEn
            ? 'Speech recognition is unavailable in this browser. Type your radio call below to test accuracy.'
            : 'Prepoznavanje govora nije dostupno u ovom pretraživaču. Upišite poruku ispod za provjeru tačnosti.'}
        </p>
      )}

      {errorMsg && (
        <div className="mt-2 rounded-xl bg-[#FEF2F2] px-3 py-2 text-[11px] font-medium text-[#991B1B]">
          {errorMsg}
        </div>
      )}

      {/* Live spoken transcript */}
      {transcript && (
        <div className="mt-2.5 rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs">
          <div className="text-[10px] font-bold uppercase tracking-wide text-[#64748B]">
            {isEn ? 'Recognized transmission' : 'Prepoznata poruka'}
          </div>
          <p className="mt-0.5 font-medium text-[#0E2439]">„{transcript}“</p>
        </div>
      )}

      {/* Typed Fallback / Edit & Re-score */}
      <form onSubmit={handleCheckTyped} className="mt-2.5 flex items-center gap-1.5">
        <input
          type="text"
          value={typedInput}
          onChange={(e) => setTypedInput(e.target.value)}
          placeholder={
            isEn
              ? 'Or type your radio response to check readback…'
              : 'Ili upiši radio poruku za provjeru readback-a…'
          }
          className="min-h-[42px] flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs text-[#0E2439] placeholder:text-[#94A3B8] focus:border-[#0B3B60] focus:outline-none"
        />
        <button
          type="submit"
          aria-label={isEn ? 'Check response' : 'Provjeri odgovor'}
          className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#F1F5F9] text-[#0B3B60] hover:bg-[#E2E8F0] active:scale-[0.97]"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      {/* Evaluation Score Card */}
      {evaluation && (
        <div
          className={`mt-3 rounded-xl border p-3 text-xs ${
            evaluation.status === 'pass'
              ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#14532D]'
              : evaluation.status === 'partial'
                ? 'border-[#FCD34D] bg-[#FFFBEB] text-[#78350F]'
                : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-bold">
              {evaluation.status === 'pass' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" />
              )}
              <span>
                {evaluation.status === 'pass'
                  ? isEn
                    ? 'Readback verified!'
                    : 'Readback ispravan!'
                  : evaluation.status === 'partial'
                    ? isEn
                      ? 'Partial readback — include missing keywords'
                      : 'Djelimičan readback — dopunite ključne riječi'
                    : isEn
                      ? 'Repeat transmission carefully'
                      : 'Ponovite poruku jasnije'}
              </span>
            </div>
            <span className="font-mono-num text-sm font-extrabold">{evaluation.score}%</span>
          </div>

          {evaluation.critical && evaluation.critical.length > 0 && (
            <p className="mt-2 text-xs font-bold text-[#B91C1C]">
              {isEn ? 'Safety-critical mismatch, repeat the call:' : 'Kritična greška, ponovi poruku:'} {evaluation.critical.join(', ')}
            </p>
          )}
          {(evaluation.matchedTokens.length > 0 || evaluation.missingTokens.length > 0) && (
            <div className="mt-2 flex flex-wrap gap-1">
              {evaluation.matchedTokens.map((tok, i) => (
                <span
                  key={`ok_${i}`}
                  className="rounded-md bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-semibold text-[#14532D]"
                >
                  ✓ {tok}
                </span>
              ))}
              {evaluation.missingTokens.map((tok, i) => (
                <span
                  key={`miss_${i}`}
                  className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-[#991B1B] border border-[#FECACA]"
                >
                  × {tok}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
