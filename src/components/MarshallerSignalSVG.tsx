import React from 'react';
import type { AppLang } from '../utils/progressStore';

interface SignalProps {
  signal: 'right_turn' | 'all_clear' | 'stop';
  size?: number;
  lang?: AppLang;
}

/**
 * Custom vector illustrations recreating the three Page 11 marshalling signals:
 * - DESNI ZAOKRET (allowed/required before moving straight out)
 * - ALL CLEAR (forbidden prior to right turn)
 * - HITNO ZAUSTAVLJANJE (crossed wands overhead)
 */
export const MarshallerSignalSVG: React.FC<SignalProps> = ({ signal, size = 112, lang = 'cg' }) => {
  const isEn = lang === 'en';
  const aria =
    signal === 'right_turn'
      ? isEn
        ? 'Right turn marshalling signal'
        : 'Signal desni zaokret'
      : signal === 'all_clear'
      ? isEn
        ? 'Forbidden all clear signal before right turn'
        : 'Zabranjen signal all clear prije zaokreta'
      : isEn
      ? 'Emergency stop signal'
      : 'Signal hitno zaustavljanje';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      role="img"
      aria-label={aria}
      className="shrink-0"
    >
      <rect width="120" height="120" rx="14" fill="#F1F5F9" />
      {/* Body */}
      <circle cx="60" cy="34" r="9" fill="#E6B89C" />
      <path d="M51 31C51 25 69 25 69 31H51Z" fill="#0E2439" />
      <rect x="49" y="29" width="4" height="8" rx="2" fill="#F59E0B" />
      <rect x="67" y="29" width="4" height="8" rx="2" fill="#F59E0B" />
      {/* High-vis Vest */}
      <path d="M46 47H74L76 80H44L46 47Z" fill="#C2EF00" stroke="#65A30D" strokeWidth="1.5" />
      <rect x="46" y="61" width="28" height="4" fill="#E2E8F0" />
      <rect x="45.5" y="70" width="29" height="4" fill="#E2E8F0" />
      {/* Legs */}
      <rect x="48" y="80" width="10" height="28" rx="3" fill="#1E3A5F" />
      <rect x="62" y="80" width="10" height="28" rx="3" fill="#1E3A5F" />

      {signal === 'right_turn' && (
        <>
          {/* Right arm waving overhead */}
          <path d="M46 51L33 43L33 25" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="33" y1="24" x2="33" y2="10" stroke="#EA580C" strokeWidth="4.5" strokeLinecap="round" />
          {/* Left arm extended horizontally */}
          <path d="M74 51H96" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" />
          <line x1="96" y1="51" x2="111" y2="51" stroke="#EA580C" strokeWidth="4.5" strokeLinecap="round" />
        </>
      )}

      {signal === 'all_clear' && (
        <>
          {/* Salute / all clear arm */}
          <path d="M46 51L34 40L44 26" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M74 51L78 72" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" />
          {/* Prohibition circle */}
          <circle cx="60" cy="60" r="46" stroke="#DC2626" strokeWidth="7" />
          <line x1="28" y1="28" x2="92" y2="92" stroke="#DC2626" strokeWidth="7" />
        </>
      )}

      {signal === 'stop' && (
        <>
          {/* Crossed arms overhead with orange wands */}
          <path d="M46 51L38 35L62 18" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="56" y1="22" x2="75" y2="9" stroke="#DC2626" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M74 51L82 35L58 18" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="64" y1="22" x2="45" y2="9" stroke="#DC2626" strokeWidth="4.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};
