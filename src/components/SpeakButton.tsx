import React, { useEffect, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import type { AppLang } from '../utils/progressStore';
import { UI_TEXT } from '../utils/i18n';
import { isTtsSupported, speakText, subscribeTts } from '../utils/tts';

interface SpeakButtonProps {
  id: string;
  text: string;
  label?: string;
  compact?: boolean;
  className?: string;
  lang?: AppLang;
}

/**
 * Accessible mobile-first button that reads procedure text aloud using Web Speech API.
 */
export const SpeakButton: React.FC<SpeakButtonProps> = ({
  id,
  text,
  label,
  compact = false,
  className = '',
  lang = 'cg',
}) => {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const supported = isTtsSupported();
  const resolvedLabel = label ?? UI_TEXT[lang].speak.read;
  const stopLabel = UI_TEXT[lang].speak.stop;

  useEffect(() => {
    return subscribeTts(setSpeakingId);
  }, []);

  if (!supported) return null;

  const active = speakingId === id;

  return (
    <button
      type="button"
      onClick={() => speakText(text, id, { lang })}
      aria-label={active ? stopLabel : resolvedLabel}
      title={active ? stopLabel : resolvedLabel}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl font-semibold transition active:scale-[0.98] ${
        compact ? 'min-h-[38px] min-w-[38px] px-2.5 text-xs' : 'min-h-[44px] px-3.5 text-xs'
      } ${
        active
          ? 'bg-[#B91C1C] text-white'
          : 'border border-[#CBD5E1] bg-white text-[#0B3B60]'
      } ${className}`}
    >
      {active ? (
        <Square className="h-3.5 w-3.5 shrink-0 fill-current" />
      ) : (
        <Volume2 className="h-4 w-4 shrink-0" />
      )}
      {!compact && <span className="whitespace-nowrap">{active ? stopLabel : resolvedLabel}</span>}
    </button>
  );
};
