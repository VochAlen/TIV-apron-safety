import type { AppLang } from '../utils/progressStore';
import {
  DEPARTURE_CASES,
  ENGINE_TEST_STEPS,
  GA_CONFLICT_RULES,
  GUIDE_SECTIONS,
  JET_BLAST_TABLE,
  QUIZ_QUESTIONS,
  RADIO_SCENARIO_2,
  RADIO_SCENARIO_3,
  STAKEHOLDERS,
  TOGA_HAZARD_SUBJECTS,
  TOGA_ZONE_LABELS,
  ZONES,
  type DepartureMarshallingCase,
  type EngineTestStep,
  type GAConflictRule,
  type GuideSection,
  type JetBlastSpec,
  type QuizQuestion,
  type RadioLine,
  type TogaHazardSubject,
  type TogaZoneClass,
  type ZoneItem,
} from './procedureData';
import { getSmatsaQuizQuestions } from './smatsaAgreement';

const ZONES_EN: Record<string, Pick<ZoneItem, 'name' | 'shortLabel' | 'authorityLabel' | 'description' | 'owner'>> = {
  service_road: {
    name: 'Service Road',
    shortLabel: 'Service road',
    authorityLabel: 'No clearance required',
    description: 'Designated operational surface route exclusively for ground vehicles. Managed by AD Tivat.',
    owner: 'AD Tivat',
  },
  stands: {
    name: 'Parking Stands',
    shortLabel: 'Stands 1–7, G1–G6',
    authorityLabel: 'No clearance required',
    description: 'Apron areas designated for aircraft parking, boarding, fueling, and maintenance. Managed by AD Tivat.',
    owner: 'AD Tivat',
  },
  stand_taxilane: {
    name: 'Aircraft Stand Taxilane',
    shortLabel: 'Stand taxilane',
    authorityLabel: 'OC clearance required',
    description: 'Apron taxilane reserved for aircraft accessing the stands. Vehicles need OC clearance on the main apron but not on the GA apron.',
    owner: 'AD Tivat',
  },
  twy_ab: {
    name: 'Taxiways “A” and “B”',
    shortLabel: 'TWY A & B',
    authorityLabel: 'ATC (Tower) clearance required',
    description: 'Connecting taxiways between the apron and runway under Tivat ATC responsibility.',
    owner: 'AKL Tivat',
  },
  runway: {
    name: 'Runway (RWY 14/32)',
    shortLabel: 'RWY 14/32',
    authorityLabel: 'ATC (Tower) clearance required',
    description: 'Main maneuvering surface for takeoff and landing under Tivat ATC responsibility.',
    owner: 'AKL Tivat',
  },
};

const ENGINE_TEST_STEPS_EN: Record<string, Pick<EngineTestStep, 'title' | 'detail'>> = {
  stop_sign: {
    title: 'Close road with “STOP” barrier',
    detail: 'Through the Ground Handling shift supervisor, physically close the service road behind Stand 7.',
  },
  channel_2: {
    title: 'Broadcast on Channel 2',
    detail: 'Notify all apron personnel over radio Channel 2 that the service road behind Stand 7 is closed.',
  },
  fuel_base: {
    title: 'Notify fuel depot (Jugopetrol)',
    detail: 'Inform the fuel supplier that tanker exits from their depot will be blocked during the engine run-up.',
  },
  security_evac: {
    title: 'Evacuate cabin near Gate “E”',
    detail: 'Ask Security Services to evacuate staff from the modular cabin between the apron and Gate “E”.',
  },
};

const TOGA_ZONE_LABELS_EN: Record<TogaZoneClass, { label: string; short: string; colorHex: string }> = {
  intake: { label: 'Intake (7.5–15 m)', short: 'Intake', colorHex: '#0284C7' },
  side: { label: 'Side (7.5 m)', short: 'Side', colorHex: '#CA8A04' },
  high_risk: { label: 'High Risk (0–60 m)', short: '0–60 m', colorHex: '#DC2626' },
  caution: { label: 'Caution (60–100 m)', short: '60–100 m', colorHex: '#EA580C' },
  toga_zone: { label: 'TO/GA (100–180 m)', short: '100–180 m', colorHex: '#9A3412' },
  safe: { label: 'Safe (> 180 m)', short: '> 180 m', colorHex: '#15803D' },
};

const TOGA_SUBJECTS_EN: Record<string, Pick<TogaHazardSubject, 'label' | 'distanceLabel' | 'explanation'>> = {
  marsh_intake: {
    label: 'Staff (intake)',
    distanceLabel: '11 m ahead',
    explanation: 'The intake suction zone ahead of Code C engines extends 7.5–15 m — strictly off-limits when engines run.',
  },
  tug_side: {
    label: 'Tug (lateral)',
    distanceLabel: '6 m side',
    explanation: 'Lateral turbulence zone extends 7.5 m from the engines. Clear equipment before increasing thrust.',
  },
  tug_25m: {
    label: 'Tow tractor',
    distanceLabel: '25 m aft',
    explanation: 'At 25 m behind the engines lies the High Risk zone (0–60 m) — extreme exhaust velocity even at IDLE.',
  },
  catering_80m: {
    label: 'Catering truck',
    distanceLabel: '80 m aft',
    explanation: 'At 80 m lies the Caution zone (60–100 m) — at TO/GA power (150–180 m) the vehicle is directly endangered.',
  },
  container_135m: {
    label: 'Tanker / container',
    distanceLabel: '135 m aft',
    explanation: 'At TO/GA thrust for A320/B737, jet blast reaches 150–180 m — equipment at 135 m must be cleared.',
  },
  followme_195m: {
    label: 'FOLLOW ME',
    distanceLabel: '195 m aft',
    explanation: 'At 195 m behind the engines the vehicle sits outside the maximum TO/GA zone (150–180 m) and may remain.',
  },
};

const JET_BLAST_TABLE_EN: JetBlastSpec[] = [
  { aircraft: 'Airbus A319 / A320', engine: 'CFM56 / IAE V2500', idleRange: '35–40 m', togaRange: '150–180 m' },
  { aircraft: 'Airbus A321', engine: 'CFM56 / IAE V2533', idleRange: '40–45 m', togaRange: '180–200 m' },
  { aircraft: 'Boeing 737-700 / 800 (NG)', engine: 'CFM56-7B', idleRange: '35–40 m', togaRange: '150–180 m' },
  { aircraft: 'Boeing 737 MAX', engine: 'LEAP-1B', idleRange: '40–45 m', togaRange: '180–200 m' },
  { aircraft: 'Regional Jet (Embraer E190/E195)', engine: 'CF34-10E', idleRange: '25–30 m', togaRange: '100–120 m' },
  { aircraft: 'Small Turboprop (ATR 72)', engine: 'PW127', idleRange: '15–20 m', togaRange: '50–60 m' },
];

const STAKEHOLDERS_EN = [
  'Operations Center (OC)',
  'Aircraft, Passenger & Baggage Ground Handling',
  'Fire & Rescue Service (RFFS)',
  'Security Services',
  'Technical Services',
  'Jugopetrol — Aviation Fuel Supplier',
  'In-flight Catering Supplier',
  'Air Montenegro Technical Maintenance',
  'JAT Tehnika & other ground handling organizations',
];

const DEPARTURE_BRIEFS_EN: Record<string, string> = {
  dep_2_b: 'A320 (34.1 m) departs Stand 2 toward Taxiway “B”. Position the wing-walker on the adjacent stand.',
  dep_3_b: 'B738 (35.8 m) departs Stand 3 toward Taxiway “B”. Watch closely for potential wingtip contact.',
  dep_2_a: 'B38M (35.9 m) departs Stand 2 toward Taxiway “A”. Choose the correct wing-walker stand.',
  dep_5_b: 'A321 (35.8 m) departs Stand 5 toward Taxiway “B”. Position the wing-walker.',
};

const GA_RULES_EN: Record<string, string> = {
  G1: 'Self-power parking on G1 is allowed only when GA10, GA11, and GA12 are empty.',
  G2: 'Self-power parking on G2 is allowed only when GA1, GA2, GA3, GA10, GA11, and GA12 are empty.',
  G3: 'Self-power parking on G3 is allowed only when GA8, GA9, GA10, GA11, and GA12 are empty.',
  G4: 'Self-power parking on G4 is allowed only when GA1–GA5 and GA8–GA12 are empty.',
};

const RADIO_SCENARIO_2_EN: RadioLine[] = [
  { speaker: 'KL', text: '“FOLLOW ME”, Tower — please ensure safe taxi for the aircraft departing Stand 6 to Taxiway “B”.' },
  { speaker: 'FOLLOW ME', text: 'Tower, we have a fuel tanker near Stand 3; once the wing-walker arrives beside it, taxi can be cleared.' },
  { speaker: 'FOLLOW ME', text: 'Wing-walker, “FOLLOW ME” — please safeguard taxi past the vehicle at Stand 3.' },
  { speaker: 'Parker-signalista', text: 'Tower, wing-walker in position beside the tanker at Stand 3, you may clear taxi.' },
  { speaker: 'KL', text: 'Roger, aircraft from Stand 6 taxiing to “B”.' },
];

const RADIO_SCENARIO_3_EN: RadioLine[] = [
  { speaker: 'KL', text: '“FOLLOW ME”, Tower — please ensure safe taxi for the aircraft departing Stand 6 to Taxiway “B”.' },
  { speaker: 'FOLLOW ME', text: 'Tower, a catering truck near Stand 3 is significantly obstructing the taxilane; the aircraft cannot safely pass it. We will advise when the taxilane is expected to be clear.' },
  { speaker: 'FOLLOW ME', text: 'Catering driver, “FOLLOW ME” — when do you expect to vacate the taxilane?' },
  { speaker: 'Vozač keteringa', text: '“FOLLOW ME”, we will finish in approximately 5–7 minutes.' },
  { speaker: 'FOLLOW ME', text: 'Tower, “FOLLOW ME” — the taxilane will be clear in 5–7 minutes.' },
  { speaker: 'KL', text: 'Roger, advise once vacated.' },
  { speaker: 'FOLLOW ME', text: 'Tower, the catering truck has vacated the taxilane; Stand 6 to Taxiway B is clear.' },
  { speaker: 'KL', text: 'Roger, aircraft from Stand 6 taxiing to “B”.' },
];

const GUIDE_SECTIONS_EN: Record<string, Pick<GuideSection, 'title' | 'summary' | 'details' | 'highlight'>> = {
  g_purpose: {
    title: 'Purpose & Scope',
    summary: 'Reducing incidents and accidents during aircraft marshalling and ground vehicle operations at Tivat Airport.',
    details: [
      'Applies to Airports of Montenegro staff (OC, Ground Handling, Fire & Rescue, Security, Technical Services).',
      'Mandatory for external operators: Jugopetrol, catering, Air Montenegro Technical, JAT Tehnika, and others.',
      'Coordination with Tivat ATC (AKL) is governed by the Letter of Agreement between Tivat Airport and Tivat ATC.',
    ],
  },
  g_zones: {
    title: 'Operational Areas & Clearances',
    summary: 'Three authority levels: no clearance (green), OC clearance (amber), and ATC Tower clearance (orange).',
    details: [
      'Service road & parking stands — AD Tivat, no clearance required.',
      'Main apron stand taxilane — AD Tivat, vehicles need OC clearance. On the GA apron no clearance is needed.',
      'Taxiways “A” & “B” and Runway 14/32 — Tivat ATC, Tower clearance required (118.000 MHz).',
    ],
  },
  g_dep_taxi: {
    title: 'Departure Taxilane Check',
    summary: 'Three operational cases after the crew requests startup clearance.',
    highlight: 'Minimum safety clearance for Code C aircraft past a vehicle is 4.5 m.',
    details: [
      '1. Taxilane clear — FOLLOW ME immediately reports clear to ATC.',
      '2. Minor encroachment (≥ 4.5 m clearance) — mandatory wing-walker positioned physically beside the vehicle. Marshalling from inside the FOLLOW ME car is prohibited.',
      '3. Major obstruction (< 4.5 m) — taxi not possible; report ETA (e.g. 5–7 min). In urgent SLOT or stand shortages, ATC requests servicing pause via dispatcher.',
    ],
  },
  g_dep_adjacent: {
    title: 'Adjacent Aircraft Protection (33–36 m)',
    summary: 'Mandatory wing-walker on the neighboring stand for B736–B39M and A319–A321.',
    highlight: 'NEVER display ALL CLEAR before the aircraft initiates its right turn!',
    details: [
      'Departing toward TWY “B”: Stand 2 → walker at 1; Stand 3 → walker at 2; Stand 5 → walker at 4.',
      'Departing toward TWY “A”: Stand 1 → walker at 2; Stand 2 → walker at 3; Stand 3 → walker at 4.',
      'Show RIGHT TURN immediately before taxi until no-contact is assured. At the slightest doubt: EMERGENCY STOP.',
    ],
  },
  g_priorities: {
    title: 'Safe Taxi Marshalling Priorities',
    summary: 'Order of wing-walker assignment when multiple obstacles exist simultaneously.',
    details: [
      '1. Aircraft parked adjacent to a departing 33–36 m wingspan aircraft.',
      '2. The single vehicle or GSE encroaching furthest onto the taxilane.',
      '3. Other minor encroaching vehicles do not require an additional wing-walker.',
    ],
  },
  g_arrival: {
    title: 'Arrival at Stands 1, 2 & 3 (33–36 m)',
    summary: 'Strict rule keeping the service road clear until aircraft comes to a full stop.',
    highlight: 'Service road ahead of Stands 1, 2 & 3 must stay completely clear for B736–B38M, A319 & A320.',
    details: [
      'Ground handling supervisor warns drivers and clears vehicles before aircraft entry.',
      'Every vehicle driver must NOT park in front of Stands 1, 2 & 3 until the aircraft stops.',
      'ICAO chart restriction: TWY B and stand taxilane from Stand 1 to Stand 4 are limited to 36 m wingspan max.',
    ],
  },
  g_ga: {
    title: 'General Aviation Apron (3 Modes)',
    summary: 'Self-power (G1–G6), tow-bar/tractor (GA1–GA12), and combined parking mode.',
    highlight: 'Self-power maneuvering is permitted ONLY for wingspans under 20 m.',
    details: [
      'Over 20 m wingspan: aircraft movement strictly via tow tractor.',
      'GA1–GA12: self-power prohibited except ultralight/light aircraft (MTOW < 2 t) with empty adjacent bays.',
      'G1 clear if GA10–12 empty. G2: GA1–3, GA10–12. G3: GA8–12. G4: GA1–5, GA8–12.',
    ],
  },
  g_roles: {
    title: 'Responsibilities & Authorities',
    summary: 'Clear task split across dispatcher, FOLLOW ME, wing-walker, drivers, and handling supervisor.',
    details: [
      'Traffic dispatcher: assigns stands per AIP, notifies ATC of changes, authorizes GA parking modes.',
      'FOLLOW ME marshaller: assesses obstruction, summons wing-walker, relays ETA, protects adjacent aircraft.',
      'Wing-walker beside vehicle: confirms arrival to ATC, guides along centerline or stops. Never guides from inside a car.',
      'Vehicle driver: keeps service road clear ahead of Stands 1–3 during 33–36 m arrivals.',
      'Handling supervisor: orders road cleared and notifies > 20 m GA crews of mandatory tractor tow.',
    ],
  },
  g_jb_factors: {
    title: 'PRO.03.07: Jet Blast Factors & Deflectors',
    summary: 'Nose-out / taxi-out parking at Tivat exposes service roads and adjacent stands to direct exhaust.',
    highlight: 'Jet blast deflectors exist ONLY on Stands 4, 5 & 6. Stands 1, 2, 3 & 7 have NO deflectors!',
    details: [
      'Jet blast danger peaks during stand entry, engine start, and stand exit.',
      'Deflectors on Stands 1–3 would obstruct 33–36 m wingspans, so none are installed.',
      'Stand 1 suffers exhaust from aircraft turning onto RWY via TWY B — do NOT park MTOW < 2 t aircraft on Stand 1.',
    ],
  },
  g_jb_zones: {
    title: 'Blast Hazard Zones & Adjacent Stands',
    summary: 'Service road bans and refueling stops during adjacent aircraft arrivals and departures.',
    highlight: 'Refueling and forward-stairs boarding are prohibited on an affected adjacent stand!',
    details: [
      'Service road beside a stand while an aircraft enters, starts or leaves: staff may not pass ANY stand; vehicles may not pass stands without deflectors (1, 2, 3 and 7) — item 5.4.',
      'High Risk (0–60 m aft): strictly off-limits for personnel, passengers, and vehicles. Caution: 60–100 m.',
      'Intake suction zone: 7.5–15 m ahead of engines. Lateral turbulence: 7.5 m to either side.',
      'Entering a lower-numbered stand blasts the higher stand (e.g., 1 → hits 2). Exiting to TWY A blasts the lower stand (2 → hits 1).',
      'Watch anti-collision beacons! Parked GSE must engage handbrakes plus stabilizers/chocks.',
    ],
  },
  g_jb_passengers: {
    title: 'Passenger Protection & GSE Parking',
    summary: 'Passenger safety supersedes normal aircraft right-of-way.',
    details: [
      'Ground stewardess halts the passenger column if an arriving aircraft creates blast risk on their route.',
      'FOLLOW ME marshaller stops the aircraft from entering if passengers walk in front of or beside the stand.',
      'Before engine start, marshaller waits until departing/arriving passenger columns pass clear.',
      'Authorized GSE parking: behind service road at Stands 6 & 7, and limited area behind Stand 2. Secure empty containers!',
    ],
  },
  g_jb_engine_test: {
    title: 'Engine Run-Up — Stand 7 Only',
    summary: 'Mandatory 4 dispatcher safety steps before authorizing high-power engine testing.',
    highlight: 'High-power engine run-ups are permitted EXCLUSIVELY on Parking Stand 7!',
    details: [
      '1. Physically close the service road behind Stand 7 with a “STOP” barricade.',
      '2. Broadcast on radio Channel 2 to notify all apron staff that the road behind Stand 7 is closed.',
      '3. Notify the fuel supplier (Jugopetrol) that tanker exits from their depot are suspended.',
      '4. Notify Security Services to evacuate the modular cabin between the apron and Gate “E”.',
      'After test completion: announce on Channel 2 and remove the “STOP” barricade.',
    ],
  },
};

const QUIZ_QUESTIONS_EN: Record<string, Omit<QuizQuestion, 'id' | 'correctIndex'>> = {
  q1: {
    question: 'Which clearance is required for a vehicle to enter the aircraft stand taxilane?',
    options: ['No clearance required', 'Operations Center (OC) clearance', 'ATC Tower (KL) clearance', 'Security Services clearance'],
    explanation: 'The stand taxilane (amber zone) falls under AD Tivat responsibility and requires OC clearance.',
  },
  q2: {
    question: 'What is the minimum safety clearance for Code C aircraft passing a parked vehicle?',
    options: ['2.5 m', '3.5 m', '4.5 m', '7.5 m'],
    explanation: 'The procedure mandates 4.5 m minimum clearance with a wing-walker physically positioned beside the vehicle.',
  },
  q3: {
    question: 'Which hand signal is PROHIBITED before a 33–36 m aircraft initiates its right turn?',
    options: ['Right turn', 'All clear (straight proceed)', 'Emergency stop', 'All signals are permitted'],
    explanation: 'ALL CLEAR may be misinterpreted as clearance to taxi straight ahead out of the stand, creating collision risk.',
  },
  q4: {
    question: 'When a 33–36 m aircraft departs Stand 2 toward Taxiway “B”, where must the wing-walker stand?',
    options: ['At Stand 1', 'At Stand 3', 'At Stand 4', 'Inside the FOLLOW ME car'],
    explanation: 'Heading toward Taxiway “B”, departing Stand 2 requires the wing-walker at Stand 1.',
  },
  q5: {
    question: 'What is Priority #1 when safeguarding aircraft taxiing on the apron?',
    options: [
      'Smallest vehicle on the service road',
      'Catering truck',
      'Aircraft parked adjacent to the departing 33–36 m aircraft',
      'Second vehicle on the taxilane',
    ],
    explanation: 'Priority #1 is the parked aircraft adjacent to a departing 33–36 m jet; Priority #2 is the most encroaching vehicle.',
  },
  q6: {
    question: 'What condition must be met for an A320 (34 m) entering Stands 1, 2, or 3?',
    options: [
      'The hangar doors must be open',
      'The service road ahead of that stand must be clear of vehicles until full stop',
      'A fire truck must wait on Stand 5A',
      'The GA apron must be empty',
    ],
    explanation: 'The service road ahead of Stands 1, 2, and 3 must stay clear of vehicles until the aircraft comes to a full stop.',
  },
  q7: {
    question: 'On the General Aviation apron, self-power maneuvering is allowed only for wingspans:',
    options: ['Less than 20 m', 'Up to 33 m', 'Up to 36 m', 'Up to 52 m'],
    explanation: 'Aircraft with wingspans over 20 m must move on the GA apron exclusively via tow tractor.',
  },
  q8: {
    question: 'Which bays must be empty for a self-power aircraft to park on Stand G1?',
    options: ['GA1, GA2, GA3', 'GA10, GA11, GA12', 'GA4, GA5, GA6', 'GA7, GA8, GA9'],
    explanation: 'Per section 5.3, parking on G1 is allowed only when GA10, GA11, and GA12 are vacant.',
  },
  q9: {
    question: 'Which main parking stands have jet blast deflectors installed (PRO.03.07)?',
    options: ['Stands 1, 2 & 3', 'Stands 4, 5 & 6', 'All stands from 1 to 7', 'Stand 7 only'],
    explanation: 'Blast deflectors are installed only on Stands 4, 5, and 6. Stands 1, 2, 3, and 7 have none.',
  },
  q10: {
    question: 'How far does the High Risk zone extend aft of A320 / B737 (Code C) engines?',
    options: ['0–20 m', '0–40 m', '0–60 m', '60–100 m'],
    explanation: 'High Risk (prohibited) spans 0–60 m aft of the engines; Caution extends from 60 to 100 m.',
  },
  q11: {
    question: 'Which parking stand is the ONLY location authorized for engine run-ups?',
    options: ['Stand 1', 'Stand 4', 'Stand 6', 'Stand 7'],
    explanation: 'Due to stand orientation and surrounding infrastructure, engine testing is permitted only on Stand 7.',
  },
  q12: {
    question: 'Why does dispatch NOT park aircraft with MTOW < 2 t on Stand 1?',
    options: [
      'No floodlighting on Stand 1',
      'Exposed to severe jet blast from aircraft entering RWY via TWY “B”',
      'Too far from the terminal',
      'Reserved exclusively for fire engines',
    ],
    explanation: 'Stand 1 suffers direct exhaust blast from aircraft taxiing onto the runway via Taxiway “B”.',
  },
};

export function getZones(lang: AppLang): ZoneItem[] {
  if (lang !== 'en') return ZONES;
  return ZONES.map((z) => ({ ...z, ...(ZONES_EN[z.id] ?? {}) }));
}

export function getEngineTestSteps(lang: AppLang): EngineTestStep[] {
  if (lang !== 'en') return ENGINE_TEST_STEPS;
  return ENGINE_TEST_STEPS.map((st) => ({ ...st, ...(ENGINE_TEST_STEPS_EN[st.id] ?? {}) }));
}

export function getTogaZoneLabels(lang: AppLang) {
  return lang === 'en' ? TOGA_ZONE_LABELS_EN : TOGA_ZONE_LABELS;
}

export function getTogaHazardSubjects(lang: AppLang): TogaHazardSubject[] {
  if (lang !== 'en') return TOGA_HAZARD_SUBJECTS;
  return TOGA_HAZARD_SUBJECTS.map((s) => ({ ...s, ...(TOGA_SUBJECTS_EN[s.id] ?? {}) }));
}

export function getJetBlastTable(lang: AppLang): JetBlastSpec[] {
  return lang === 'en' ? JET_BLAST_TABLE_EN : JET_BLAST_TABLE;
}

export function getStakeholders(lang: AppLang): string[] {
  return lang === 'en' ? STAKEHOLDERS_EN : STAKEHOLDERS;
}

export function getDepartureCases(lang: AppLang): DepartureMarshallingCase[] {
  if (lang !== 'en') return DEPARTURE_CASES;
  return DEPARTURE_CASES.map((c) => ({ ...c, brief: DEPARTURE_BRIEFS_EN[c.id] ?? c.brief }));
}

export function getGaConflictRules(lang: AppLang): GAConflictRule[] {
  if (lang !== 'en') return GA_CONFLICT_RULES;
  return GA_CONFLICT_RULES.map((r) => ({ ...r, description: GA_RULES_EN[r.stand] ?? r.description }));
}

export function getRadioScenario2(lang: AppLang): RadioLine[] {
  return lang === 'en' ? RADIO_SCENARIO_2_EN : RADIO_SCENARIO_2;
}

export function getRadioScenario3(lang: AppLang): RadioLine[] {
  return lang === 'en' ? RADIO_SCENARIO_3_EN : RADIO_SCENARIO_3;
}

export function getGuideSections(lang: AppLang): GuideSection[] {
  if (lang !== 'en') return GUIDE_SECTIONS;
  return GUIDE_SECTIONS.map((s) => ({ ...s, ...(GUIDE_SECTIONS_EN[s.id] ?? {}) }));
}

export function getQuizQuestions(lang: AppLang): QuizQuestion[] {
  const smatsa = getSmatsaQuizQuestions(lang);
  if (lang !== 'en') return [...QUIZ_QUESTIONS, ...smatsa];
  const baseEn = QUIZ_QUESTIONS.map((q) => {
    const en = QUIZ_QUESTIONS_EN[q.id];
    if (!en) return q;
    return {
      ...q,
      question: en.question,
      options: en.options,
      explanation: en.explanation,
    };
  });
  return [...baseEn, ...smatsa];
}

export function getSpeakerLabel(speaker: RadioLine['speaker'], lang: AppLang): string {
  if (lang !== 'en') return speaker;
  if (speaker === 'KL') return 'ATC Tower';
  if (speaker === 'Parker-signalista') return 'Wing-walker';
  if (speaker === 'Vozač keteringa') return 'Catering driver';
  return speaker;
}
