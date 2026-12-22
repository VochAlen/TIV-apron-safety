import React from 'react';
import type { AppLang } from '../utils/progressStore';

interface JetBlastDiagramProps {
  lang?: AppLang;
}

/**
 * Vector diagram recreating Page 8 of PRO.03.07:
 * Jet Blast Hazard Zones — Code C (A320 / B737)
 * Intake (7.5–15 m), Side turbulence (7.5 m), High Risk (0–60 m), Caution (60–100 m).
 */
export const JetBlastDiagramSVG: React.FC<JetBlastDiagramProps> = ({ lang = 'cg' }) => {
  const isEn = lang === 'en';
  const intakeLabel = isEn ? 'Intake Zone (7.5–15 m)' : 'Intake Zone (7,5–15 m)';
  const sideDist = isEn ? '7.5 m' : '7,5 m';
  const highRiskLegend = isEn ? 'High Risk — No Entry' : 'High Risk — Zabranjeno';
  const cautionLegend = isEn ? 'Caution' : 'Caution — Oprez';
  const sideLegend = isEn ? 'Lateral' : 'Bočna';

  return (
    <svg
      viewBox="0 0 360 320"
      className="h-auto w-full max-w-[340px]"
      role="img"
      aria-label={
        isEn
          ? 'Jet blast hazard zones diagram for Code C (A320 / B737)'
          : 'Šema zona opasnosti izduvnog mlaza za Code C (A320 / B737)'
      }
    >
      <rect width="360" height="320" rx="16" fill="#F8FAFC" />

      {/* Intake triangle zone (7.5-15 m) */}
      <polygon points="180,18 128,96 232,96" fill="#CBD5E1" fillOpacity="0.85" />
      <text x="180" y="34" textAnchor="middle" fill="#0E2439" fontSize="11" fontWeight="700">
        {intakeLabel}
      </text>

      {/* Side turbulence strips (7.5 m) */}
      <rect x="86" y="102" width="38" height="90" rx="4" fill="#FACC15" fillOpacity="0.65" />
      <rect x="236" y="102" width="38" height="90" rx="4" fill="#FACC15" fillOpacity="0.65" />
      <text x="72" y="149" textAnchor="end" fill="#78350F" fontSize="10" fontWeight="700">
        {sideDist}
      </text>
      <text x="288" y="149" textAnchor="start" fill="#78350F" fontSize="10" fontWeight="700">
        {sideDist}
      </text>

      {/* Aircraft silhouette (nose facing UP) */}
      <g fill="#475569">
        {/* Fuselage */}
        <path d="M180 62 C188 62 191 80 191 100 L191 168 L184 190 L176 190 L169 168 L169 100 C169 80 172 62 180 62 Z" />
        {/* Main swept wings */}
        <polygon points="170,112 108,144 108,154 170,136" />
        <polygon points="190,112 252,144 252,154 190,136" />
        {/* Horizontal tail */}
        <polygon points="175,172 148,186 148,192 175,185" />
        <polygon points="185,172 212,186 212,192 185,185" />
        {/* Engine pods */}
        <rect x="144" y="116" width="12" height="22" rx="4" fill="#1E293B" />
        <rect x="204" y="116" width="12" height="22" rx="4" fill="#1E293B" />
      </g>

      {/* High Risk — Zabranjeno (0-60 m) */}
      <rect x="108" y="198" width="144" height="44" rx="6" fill="#EF4444" fillOpacity="0.88" />
      <text x="180" y="224" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
        HIGH RISK (0–60 m)
      </text>

      {/* Caution — Oprez (60-100 m) */}
      <rect x="74" y="246" width="212" height="44" rx="6" fill="#F59E0B" fillOpacity="0.65" />
      <text x="180" y="272" textAnchor="middle" fill="#451A03" fontSize="12" fontWeight="700">
        CAUTION (60–100 m)
      </text>

      {/* Bottom Legend */}
      <g transform="translate(36, 300)" fontSize="10" fontWeight="600" fill="#334155">
        <rect x="0" y="-8" width="10" height="10" rx="2" fill="#EF4444" />
        <text x="15" y="0">{highRiskLegend}</text>

        <rect x="142" y="-8" width="10" height="10" rx="2" fill="#F59E0B" />
        <text x="157" y="0">{cautionLegend}</text>

        <rect x="242" y="-8" width="10" height="10" rx="2" fill="#FACC15" />
        <text x="257" y="0">{sideLegend}</text>
      </g>
    </svg>
  );
};
