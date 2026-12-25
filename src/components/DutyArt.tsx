import React from 'react';

export type DutyPicture =
  | 'road' | 'redline' | 'runway' | 'speed' | 'blast' | 'cab' | 'noparking' | 'radio' | 'gap' | 'stop' | 'neighbour' | 'turn'
  | 'pax' | 'tow' | 'car' | 'clock' | 'ga' | 'stand' | 'channel' | 'engine' | 'fuel' | 'look' | 'walk' | 'phone';

const NAVY = '#0B3B60';
const RED = '#C81E1E';
const YEL = '#F5B400';
const GRN = '#15803D';

/** Aircraft from above, nose up, centred on 0,0. */
const Plane: React.FC<{ x: number; y: number; r?: number; s?: number; c?: string }> = ({ x, y, r = 0, s = 1, c = '#FFFFFF' }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} stroke={NAVY} strokeWidth={1.4 / s} strokeLinejoin="round">
    <path d="M-2 -2 L-21 9 L-21 13 L-2 8 Z M2 -2 L21 9 L21 13 L2 8 Z M-1.6 17 L-8 22 L-8 25 L0 22 L8 25 L8 22 L1.6 17 Z" fill={c} />
    <path d="M0 -22 C3 -20 3.4 -15 3.4 -11 L3 14 C3 19 1.4 23 0 25 C-1.4 23 -3 19 -3 14 L-3.4 -11 C-3.4 -15 -3 -20 0 -22 Z" fill={c} />
  </g>
);
/** Vehicle from above, pointing right. */
const Car: React.FC<{ x: number; y: number; r?: number; c?: string }> = ({ x, y, r = 0, c = YEL }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`} stroke={NAVY} strokeWidth={1.4}>
    <rect x={-10} y={-5} width={20} height={10} rx={2.5} fill={c} />
    <rect x={3} y={-3.6} width={3.6} height={7.2} rx={1} fill={NAVY} />
  </g>
);
/** Person in a hi-vis vest, feet at y. */
const Man: React.FC<{ x: number; y: number; arms?: 'down' | 'up' | 'side'; vest?: string }> = ({ x, y, arms = 'down', vest = '#C6F432' }) => (
  <g transform={`translate(${x} ${y})`} stroke={NAVY} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d="M-2.4 0 L-2 -9 M2.4 0 L2 -9" />
    <rect x={-4} y={-19} width={8} height={11} rx={2} fill={vest} />
    <circle cx={0} cy={-23} r={3.4} fill="#FFFFFF" />
    {arms === 'down' && <path d="M-4 -17 L-6.5 -9 M4 -17 L6.5 -9" />}
    {arms === 'up' && <path d="M-4 -17 L3 -31 M4 -17 L-3 -31" stroke={RED} strokeWidth={2.4} />}
    {arms === 'side' && <path d="M-4 -17 L-13 -17 M4 -17 L7 -27" />}
  </g>
);
const Waves: React.FC<{ x: number; y: number; c?: string }> = ({ x, y, c = NAVY }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke={c} strokeWidth={2} strokeLinecap="round">
    <path d="M0 -4 Q3 0 0 4 M4 -7 Q9 0 4 7 M8 -10 Q15 0 8 10" />
  </g>
);
const Blast: React.FC<{ x: number; y: number; r?: number }> = ({ x, y, r = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d="M-5 0 L-15 34 L15 34 L5 0 Z" fill="#F97316" opacity={0.45} />
    <path d="M-3 0 L-7 22 L7 22 L3 0 Z" fill="#DC2626" opacity={0.55} />
  </g>
);
const Ban: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 9 }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke={RED} strokeWidth={3}>
    <circle r={s} />
    <path d={`M${-s * 0.7} ${-s * 0.7} L${s * 0.7} ${s * 0.7}`} />
  </g>
);

const ART: Record<DutyPicture, React.ReactNode> = {
  road: (<><rect y={48} width={96} height={16} fill="#94A3B8" /><path d="M0 56 H96" stroke="#FFF" strokeDasharray="7 5" strokeWidth={1.5} /><Plane x={48} y={24} r={180} s={0.85} /><Car x={48} y={56} c="#FCA5A5" /><Ban x={48} y={56} s={11} /></>),
  redline: (<><rect y={36} width={96} height={36} fill="#94A3B8" /><path d="M0 36 H96" stroke={RED} strokeWidth={4} /><path d="M0 60 H96" stroke={YEL} strokeWidth={2.5} /><Car x={46} y={24} r={90} /><Waves x={58} y={16} /></>),
  runway: (<><rect y={20} width={96} height={36} fill="#475569" /><path d="M4 38 H92" stroke="#FFF" strokeWidth={3} strokeDasharray="13 9" /><g fill="#FFF"><rect x={4} y={24} width={3} height={9} /><rect x={10} y={24} width={3} height={9} /><rect x={4} y={43} width={3} height={9} /><rect x={10} y={43} width={3} height={9} /></g><Car x={74} y={63} r={-90} /><path d="M58 57 H92" stroke={RED} strokeWidth={3} /></>),
  speed: (<><Plane x={24} y={34} s={0.95} /><circle cx={68} cy={34} r={20} fill="#FFF" stroke={RED} strokeWidth={6} /><text x={68} y={43} textAnchor="middle" fontSize={26} fontWeight={800} fill="#0E2439">5</text></>),
  blast: (<><Blast x={34} y={34} /><Plane x={34} y={22} s={0.8} /><Car x={78} y={58} /><Ban x={60} y={58} s={8} /></>),
  phone: (<><rect x={16} y={12} width={26} height={48} rx={5} fill={NAVY} /><rect x={19.5} y={18} width={19} height={32} fill="#FFF" /><path d="M29 23 V37" stroke={RED} strokeWidth={5} strokeLinecap="round" /><circle cx={29} cy={44.5} r={2.8} fill={RED} /><Waves x={48} y={30} c={RED} /><Man x={80} y={62} /></>),
  walk: (<><Blast x={34} y={34} /><Plane x={34} y={22} s={0.8} /><Man x={80} y={68} arms="side" /><Ban x={58} y={56} s={8} /></>),
  cab: (<><circle cx={36} cy={38} r={20} fill="none" stroke={NAVY} strokeWidth={5} /><path d="M36 38 L18 32 M36 38 L54 32 M36 38 V57" stroke={NAVY} strokeWidth={4} /><rect x={66} y={18} width={18} height={32} rx={4} fill="#FFF" stroke={NAVY} strokeWidth={2} /><Ban x={75} y={34} s={13} /></>),
  noparking: (<><rect y={46} width={96} height={18} fill="#94A3B8" /><path d="M0 55 H96" stroke="#FFF" strokeDasharray="7 5" strokeWidth={1.5} /><Car x={26} y={55} /><circle cx={66} cy={26} r={18} fill="#1D4ED8" stroke={RED} strokeWidth={4} /><path d="M54 14 L78 38" stroke={RED} strokeWidth={4} /></>),
  radio: (<><Man x={26} y={62} arms="side" /><rect x={48} y={24} width={14} height={28} rx={3} fill={NAVY} /><rect x={51} y={29} width={8} height={6} fill="#BAE6FD" /><path d="M58 24 V12" stroke={NAVY} strokeWidth={2.5} /><Waves x={68} y={24} /></>),
  gap: (<><path d="M0 26 H96" stroke={YEL} strokeWidth={2.5} /><Plane x={40} y={26} r={90} s={0.95} /><Car x={46} y={63} c="#93C5FD" /><path d="M36 48 V57 M32 48 H40 M32 57 H40" stroke={RED} strokeWidth={2} /><Man x={74} y={68} arms="side" /></>),
  stop: (<><Man x={24} y={66} arms="up" /><Plane x={66} y={32} r={-90} s={0.95} /></>),
  neighbour: (<><Plane x={26} y={40} r={40} s={0.95} /><path d="M40 18 Q58 8 74 16" stroke={GRN} strokeWidth={2.5} fill="none" strokeDasharray="5 4" /><Plane x={72} y={44} r={40} s={0.8} c="#CBD5E1" /><Man x={50} y={68} arms="side" /></>),
  turn: (<><Man x={24} y={66} arms="side" /><path d="M54 56 V34 Q54 20 70 20 H80" stroke={GRN} strokeWidth={5} fill="none" strokeLinecap="round" /><path d="M76 11 L88 20 L76 29 Z" fill={GRN} /></>),
  pax: (<><Plane x={26} y={28} r={60} s={0.9} /><path d="M50 10 V66" stroke={RED} strokeWidth={3} strokeDasharray="6 4" /><Man x={60} y={64} arms="side" /><Man x={74} y={64} vest="#BFDBFE" /><Man x={87} y={64} vest="#FECACA" /></>),
  tow: (<><Plane x={58} y={36} r={-90} s={1.05} /><path d="M26 36 H36" stroke={NAVY} strokeWidth={2.5} /><Car x={16} y={36} r={180} /><Man x={84} y={70} arms="up" /></>),
  car: (<><g transform="translate(34 40) scale(1.7)"><Car x={0} y={0} /></g><Ban x={34} y={40} s={18} /><path d="M56 48 H68" stroke={GRN} strokeWidth={3} /><path d="M66 43 L73 48 L66 53 Z" fill={GRN} /><Man x={84} y={62} arms="side" /></>),
  clock: (<><circle cx={34} cy={36} r={22} fill="#FFF" stroke={NAVY} strokeWidth={4} /><path d="M34 22 V36 L44 42" stroke={NAVY} strokeWidth={3.5} fill="none" strokeLinecap="round" /><path d="M66 38 L74 47 L88 26" stroke={GRN} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></>),
  ga: (<>{[16, 48, 80].map((x) => <rect key={x} x={x - 13} y={6} width={26} height={28} fill="none" stroke="#0284C7" strokeWidth={2} />)}<Plane x={16} y={20} r={180} s={0.45} /><Plane x={80} y={20} r={180} s={0.45} /><Plane x={48} y={54} s={0.55} c="#FDE68A" /></>),
  stand: (<><path d="M14 62 V44 Q14 30 30 24 L62 12" stroke={YEL} strokeWidth={3} fill="none" /><Plane x={38} y={38} r={45} s={0.95} /><rect x={66} y={34} width={24} height={26} rx={3} fill="#0E2439" /><text x={78} y={54} textAnchor="middle" fontSize={20} fontWeight={800} fill={YEL}>4</text></>),
  channel: (<><rect x={14} y={20} width={22} height={42} rx={4} fill={NAVY} /><path d="M30 20 V6" stroke={NAVY} strokeWidth={3} /><rect x={18} y={26} width={14} height={12} fill="#BAE6FD" /><text x={25} y={36} textAnchor="middle" fontSize={11} fontWeight={800} fill="#0E2439">1</text><Waves x={42} y={32} /><path d="M70 62 V34 H84 V62 Z" fill="#FFF" stroke={NAVY} strokeWidth={2} /><path d="M65 34 L68 22 H86 L89 34 Z" fill="#7DD3FC" stroke={NAVY} strokeWidth={2} /></>),
  engine: (<><Blast x={34} y={36} /><Plane x={34} y={24} s={0.85} /><rect x={64} y={14} width={26} height={28} rx={3} fill="#0E2439" /><text x={77} y={36} textAnchor="middle" fontSize={22} fontWeight={800} fill={YEL}>7</text><path d="M62 60 H92" stroke={RED} strokeWidth={5} strokeDasharray="7 4" /></>),
  fuel: (<><Plane x={30} y={32} s={0.95} /><g stroke={NAVY} strokeWidth={1.6}><rect x={54} y={28} width={26} height={17} rx={8} fill="#E2E8F0" /><rect x={80} y={31} width={10} height={14} rx={2} fill={YEL} /></g><Ban x={70} y={37} s={16} /></>),
  look: (<><path d="M8 34 Q32 10 56 34 Q32 58 8 34 Z" fill="#FFF" stroke={NAVY} strokeWidth={3} /><circle cx={32} cy={34} r={9} fill="#0284C7" stroke={NAVY} strokeWidth={2} /><Plane x={76} y={34} r={-90} s={0.8} /></>),
};

/** Small flat picture beside each duty. The text carries the meaning, so the picture is hidden from screen readers. */
export const DutyArt: React.FC<{ picture: DutyPicture }> = ({ picture }) => (
  <svg viewBox="0 0 96 72" aria-hidden="true" className="h-[72px] w-24 shrink-0 rounded-xl bg-[#E0F2FE]">{ART[picture]}</svg>
);
