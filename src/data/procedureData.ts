export type ZoneAuthority = 'free' | 'oc' | 'kl';

export interface ZoneItem {
  id: string;
  name: string;
  shortLabel: string;
  authority: ZoneAuthority;
  authorityLabel: string;
  description: string;
  colorHex: string;
  owner: 'AD Tivat' | 'AKL Tivat';
}

export const PROCEDURE_META = {
  code: 'PRO.',
  title: 'Procedura o sigurnom voženju vazduhoplova na platformi Aerodroma Tivat',
  operator: 'Aerodromi Crne Gore — Aerodrom Tivat',
  date: '03SEP26',
  edition: '01/00',
  author: 'Goran Račeta (Šef operativnog centra)',
  reviewer: 'Jelena Pavićević (Menadžer IMS-a)',
  approver: 'Izvršni direktor Aerodromi Crne Gore',
  pdfPath: '/assets/aistudio/PRO._Procedura_o_sigurnom_vo_enju_vazduhoplova_na_platformi_02OCT26_f4808205.pdf',
};

export const JET_BLAST_META = {
  code: 'PRO.03.07',
  title: 'Procedura za zaštitu od izduvnog mlaza motora vazduhoplova i testiranje motora vazduhoplova',
  operator: 'Aerodromi Crne Gore — Aerodrom Tivat',
  date: '28SEP26',
  edition: '01/00',
  author: 'Goran Račeta (Šef Operativnog centra)',
  reviewer: 'Jelena Pavićević (Menadžer IMS-a)',
  approver: 'Roko Tolić (Izvršni direktor Aerodromi Crne Gore)',
  // Interna verzija je u internal-docs/. Upiši putanju kada usvojeni PDF bude u public/.
  pdfPath: '',
};

export const PARKING_CHART_META = {
  code: 'AD 2 LYTV 02.1-1',
  title: 'Aircraft Parking / Docking Chart — ICAO (Tivat)',
  date: '30 OCT 25',
  amdt: 'AIRAC AMDT 5/25',
  twrFreq: '118.000 MHz',
  apronElev: '11 FT',
  gaElev: '15 FT',
  apnPcn: 'PCN 64/F/B/X/T (PCR 450/F/C/X/T) ASPH',
  gaPcn: 'PCN 69/F/B/X/T (PCR 850/F/B/X/T) ASPH',
  hotSpot: 'HS1 — Raskrsnica TWY B, RWY 14/32, glavne i GA platforme',
  pdfPath: '/assets/aistudio/tiv_parking_chart_bd8d3ce9.pdf',
};

export interface JetBlastSpec {
  aircraft: string;
  engine: string;
  idleRange: string;
  togaRange: string;
}

export const JET_BLAST_TABLE: JetBlastSpec[] = [
  { aircraft: 'Airbus A319 / A320', engine: 'CFM56 / IAE V2500', idleRange: '35–40 m', togaRange: '150–180 m' },
  { aircraft: 'Airbus A321', engine: 'CFM56 / IAE V2533', idleRange: '40–45 m', togaRange: '180–200 m' },
  { aircraft: 'Boeing 737-700 / 800 (NG)', engine: 'CFM56-7B', idleRange: '35–40 m', togaRange: '150–180 m' },
  { aircraft: 'Boeing 737 MAX', engine: 'LEAP-1B', idleRange: '40–45 m', togaRange: '180–200 m' },
  { aircraft: 'Regionalni jet (Embraer E190/E195)', engine: 'CF34-10E', idleRange: '25–30 m', togaRange: '100–120 m' },
  { aircraft: 'Manji turboprop (ATR 72)', engine: 'PW127', idleRange: '15–20 m', togaRange: '50–60 m' },
];

export const DEFLECTOR_STANDS = ['4', '5', '6'];
export const NO_DEFLECTOR_STANDS = ['1', '2', '3', '7'];

export interface EngineTestStep {
  id: string;
  title: string;
  detail: string;
}

export const ENGINE_TEST_STEPS: EngineTestStep[] = [
  {
    id: 'stop_sign',
    title: 'Zatvoriti cestu znakom „STOP“',
    detail: 'Preko šefa smjene Službe zemaljskog opsluživanja fizički zatvoriti servisnu saobraćajnicu iza pozicije 7.',
  },
  {
    id: 'channel_2',
    title: 'Obavijestiti osoblje (kanal 2)',
    detail: 'Preko kanala 2 javiti svom osoblju na platformi da je servisna saobraćajnica iza pozicije 7 zatvorena.',
  },
  {
    id: 'fuel_base',
    title: 'Obavijestiti bazu goriva',
    detail: 'Obavijestiti Jugopetrol da će u periodu testiranja biti onemogućeno kretanje cisterni iz njihove baze.',
  },
  {
    id: 'security_evac',
    title: 'Evakuisati objekat kod prolaza „E“',
    detail: 'Obavijestiti Službu bezbjednosti da osoblje napusti montažni objekat pored servisnog puta između platforme i prolaza „E“.',
  },
];

export type TogaAircraftId = 'a320' | 'b737';

export interface TogaAircraftSpec {
  id: TogaAircraftId;
  name: string;
  shortName: string;
  engine: string;
  idleRangeM: string;
  togaRangeM: string;
  maxBlastM: number;
}

export const TOGA_AIRCRAFT_SPECS: Record<TogaAircraftId, TogaAircraftSpec> = {
  a320: {
    id: 'a320',
    name: 'Airbus A320',
    shortName: 'A320',
    engine: 'CFM56 / IAE V2500',
    idleRangeM: '35–40 m',
    togaRangeM: '150–180 m',
    maxBlastM: 180,
  },
  b737: {
    id: 'b737',
    name: 'Boeing 737-800',
    shortName: 'B737-800',
    engine: 'CFM56-7B',
    idleRangeM: '35–40 m',
    togaRangeM: '150–180 m',
    maxBlastM: 180,
  },
};

export type TogaZoneClass = 'intake' | 'side' | 'high_risk' | 'caution' | 'toga_zone' | 'safe';

export interface TogaHazardSubject {
  id: string;
  label: string;
  distanceLabel: string;
  distanceM: number; // positive = behind engines, negative = ahead of nose
  sideOffsetM?: number;
  correctZone: TogaZoneClass;
  mustClearForToga: boolean;
  explanation: string;
}

export const TOGA_ZONE_LABELS: Record<TogaZoneClass, { label: string; short: string; colorHex: string }> = {
  intake: { label: 'Intake (7,5–15 m)', short: 'Intake', colorHex: '#0284C7' },
  side: { label: 'Bočna (7,5 m)', short: 'Bočna', colorHex: '#CA8A04' },
  high_risk: { label: 'High Risk (0–60 m)', short: '0–60 m', colorHex: '#DC2626' },
  caution: { label: 'Caution (60–100 m)', short: '60–100 m', colorHex: '#EA580C' },
  toga_zone: { label: 'TO/GA (100–180 m)', short: '100–180 m', colorHex: '#9A3412' },
  safe: { label: 'Sigurno (> 180 m)', short: '> 180 m', colorHex: '#15803D' },
};

export const TOGA_HAZARD_SUBJECTS: TogaHazardSubject[] = [
  {
    id: 'marsh_intake',
    label: 'Osoblje (usis)',
    distanceLabel: '11 m ispred',
    distanceM: -11,
    correctZone: 'intake',
    mustClearForToga: true,
    explanation: 'Usisna zona ispred motora Code C prostire se 7,5–15 m — strogo zabranjen boravak osoblja pri radu motora.',
  },
  {
    id: 'tug_side',
    label: 'Traktor (bočno)',
    distanceLabel: '6 m bočno',
    distanceM: -2,
    sideOffsetM: 6,
    correctZone: 'side',
    mustClearForToga: true,
    explanation: 'Bočna zona turbulencije je 7,5 m od motora. Oprema mora biti van ove zone prije dodavanja snage.',
  },
  {
    id: 'tug_25m',
    label: 'Avio-traktor',
    distanceLabel: '25 m iza',
    distanceM: 25,
    correctZone: 'high_risk',
    mustClearForToga: true,
    explanation: 'Na 25 m iza motora je zona High Risk (0–60 m) — ekstremna brzina mlaza čak i na IDLE snazi.',
  },
  {
    id: 'catering_80m',
    label: 'Ketering vozilo',
    distanceLabel: '80 m iza',
    distanceM: 80,
    correctZone: 'caution',
    mustClearForToga: true,
    explanation: 'Na 80 m je zona Caution (60–100 m) — pri TO/GA snazi (150–180 m) vozilo je direktno ugroženo.',
  },
  {
    id: 'container_135m',
    label: 'Cistijerna / kontejner',
    distanceLabel: '135 m iza',
    distanceM: 135,
    correctZone: 'toga_zone',
    mustClearForToga: true,
    explanation: 'Na TO/GA snazi za A320/B737 udarni mlaz doseže 150–180 m — i na 135 m oprema mora biti uklonjena.',
  },
  {
    id: 'followme_195m',
    label: 'FOLLOW ME',
    distanceLabel: '195 m iza',
    distanceM: 195,
    correctZone: 'safe',
    mustClearForToga: false,
    explanation: 'Na 195 m iza motora vozilo je izvan maksimalne TO/GA zone (150–180 m) — može ostati na poziciji.',
  },
];

export const STAKEHOLDERS = [
  'Operativni centar (OC)',
  'Prihvat i otprema vazduhoplova, putnika i stvari',
  'Vatrogasno-spasilačka služba',
  'Služba bezbjednosti',
  'Tehnička služba',
  'Jugopetrol — snabdjevač gorivom',
  'Snabdjevač hranom i pićem (ketering)',
  'Tehnička služba Air Montenegro',
  'JAT Tehnika i ostale organizacije zemaljskog opsluživanja',
];

export const ZONES: ZoneItem[] = [
  {
    id: 'service_road',
    name: 'Servisna saobraćajnica',
    shortLabel: 'Servisna cesta',
    authority: 'free',
    authorityLabel: 'Nije potrebno odobrenje',
    description: 'Utvrđena ruta na operativnoj površini isključivo za kretanje vozila. U nadležnosti AD Tivat.',
    colorHex: '#2E9E5B',
    owner: 'AD Tivat',
  },
  {
    id: 'stands',
    name: 'Parking pozicije',
    shortLabel: 'Pozicije 1–7, G1–G6',
    authority: 'free',
    authorityLabel: 'Nije potrebno odobrenje',
    description: 'Površine za smještaj, ukrcaj/iskrcaj, snabdijevanje i održavanje vazduhoplova. U nadležnosti AD Tivat.',
    colorHex: '#2E9E5B',
    owner: 'AD Tivat',
  },
  {
    id: 'stand_taxilane',
    name: 'Rulna staza do parkirnog mjesta',
    shortLabel: 'Stand taxilane',
    authority: 'oc',
    authorityLabel: 'Potrebno odobrenje OC',
    description: 'Dio platforme namijenjen isključivo prilazu vazduhoplova parkirnim mjestima. Odobrenje OC vozilima treba na glavnoj platformi, a na platformi generalne avijacije ne.',
    colorHex: '#E5B400',
    owner: 'AD Tivat',
  },
  {
    id: 'twy_ab',
    name: 'Rulne staze „A“ i „B“',
    shortLabel: 'TWY A i B',
    authority: 'kl',
    authorityLabel: 'Potrebno odobrenje KL',
    description: 'Spojnice manevarske površine u nadležnosti Aerodromske kontrole letenja (AKL Tivat).',
    colorHex: '#E66B1F',
    owner: 'AKL Tivat',
  },
  {
    id: 'runway',
    name: 'Poletno-sletna staza (PSS)',
    shortLabel: 'RWY 14/32',
    authority: 'kl',
    authorityLabel: 'Potrebno odobrenje KL',
    description: 'Glavna manevarska površina za polijetanje i slijetanje u nadležnosti AKL Tivat.',
    colorHex: '#E66B1F',
    owner: 'AKL Tivat',
  },
];

export interface StandSpec {
  id: string;
  label: string;
  maxWingspan: number;
  x: number;
  z: number;
  coords: string;
  restrictedArrivalRoad?: boolean;
}

/**
 * Coordinates in our 3D Tivat Airport world (meters, simplified proportions
 * mirroring the ICAO Aircraft Parking/Docking Chart on page 12 of the PDF).
 * North = -Z (Terminals, TWR, Fire Station, Hangar, Service Road)
 * South = +Z (Stand Taxilane, TWY A/B, Runway)
 * West = -X (Stand 7 / TWY A / Adriatic bay), East = +X (Stand 1 / TWY B / GA Apron)
 */
export const MAIN_STANDS: StandSpec[] = [
  { id: '7', label: '7', maxWingspan: 52, x: -59.5, z: -2, coords: '42 24 46.46N 018 42 57.34E' },
  { id: '6', label: '6', maxWingspan: 36, x: -39.4, z: -2, coords: '42 24 44.81N 018 42 59.48E' },
  { id: '5A', label: '5A', maxWingspan: 36, x: -22.4, z: -2, coords: '42 24 43.22N 018 43 00.99E' },
  { id: '5', label: '5', maxWingspan: 36, x: -19.3, z: -2, coords: '42 24 42.93N 018 43 01.27E' },
  { id: '4', label: '4', maxWingspan: 33, x: -2, z: -2, coords: '42 24 41.42N 018 43 02.97E' },
  { id: '3', label: '3', maxWingspan: 33, x: 16, z: -2, coords: '42 24 39.88N 018 43 04.77E', restrictedArrivalRoad: true },
  { id: '2', label: '2', maxWingspan: 33, x: 34, z: -2, coords: '42 24 38.34N 018 43 06.58E', restrictedArrivalRoad: true },
  { id: '1', label: '1', maxWingspan: 33, x: 52, z: -2, coords: '42 24 36.81N 018 43 08.38E', restrictedArrivalRoad: true },
];

export const GA_STANDS_OFFICIAL: { id: string; maxWingspan: number; coords: string }[] = [
  { id: 'G1', maxWingspan: 20, coords: '42 24 35.93N 018 43 09.25E' },
  { id: 'G2', maxWingspan: 20, coords: '42 24 36.42N 018 43 10.01E' },
  { id: 'G3', maxWingspan: 20, coords: '42 24 34.80N 018 43 10.57E' },
  { id: 'G4', maxWingspan: 20, coords: '42 24 35.29N 018 43 11.33E' },
  { id: 'G5', maxWingspan: 20, coords: '42 24 33.68N 018 43 11.90E' },
  { id: 'G6', maxWingspan: 20, coords: '42 24 34.17N 018 43 12.65E' },
];

export const WIDE_NARROWBODY_TYPES = ['B736', 'B737', 'B738', 'B739', 'B37M', 'B38M', 'B39M', 'B3XM (MAX 10)', 'A319', 'A320', 'A321', 'E295 (E195-E2)'];

/**
 * Dugi avioni raspona 33–36 m: kada sa pozicije 5 idu ka „B“, na poziciji 4 stoji parker-signalista.
 * `listed` = tip je naveden u tabeli PRO. 5.2.1; ostali tamo ulaze samo po rasponu krila.
 */
export const LONG_TYPES: { name: string; length: string; span: string; listed: boolean }[] = [
  { name: 'A321', length: '44,5', span: '35,8', listed: true },
  { name: 'B737 MAX 10', length: '43,8', span: '35,9', listed: false },
  { name: 'B737 MAX 9', length: '42,2', span: '35,9', listed: true },
  { name: 'B737-900', length: '42,1', span: '35,8', listed: false },
  { name: 'E195-E2', length: '41,5', span: '35,1', listed: false },
];

export interface DepartureMarshallingCase {
  id: string;
  departingStand: string;
  targetTwy: 'A' | 'B';
  requiredMarshallerStand: string;
  aircraftType: string;
  wingspanM: number;
  hazardScenario: 'clear_turn' | 'conflict_stop';
  brief: string;
}

export const DEPARTURE_CASES: DepartureMarshallingCase[] = [
  {
    id: 'dep_2_b',
    departingStand: '2',
    targetTwy: 'B',
    requiredMarshallerStand: '1',
    aircraftType: 'A320',
    wingspanM: 34.1,
    hazardScenario: 'clear_turn',
    brief: 'A320 (34,1 m) napušta poziciju 2 prema rulnoj stazi „B“. Postavi parkera-signalistu na susjednu poziciju.',
  },
  {
    id: 'dep_3_b',
    departingStand: '3',
    targetTwy: 'B',
    requiredMarshallerStand: '2',
    aircraftType: 'B738',
    wingspanM: 35.8,
    hazardScenario: 'conflict_stop',
    brief: 'B738 (35,8 m) napušta poziciju 3 prema rulnoj stazi „B“. Pazi na potencijalni kontakt sa parkiranim avionom.',
  },
  {
    id: 'dep_2_a',
    departingStand: '2',
    targetTwy: 'A',
    requiredMarshallerStand: '3',
    aircraftType: 'B38M',
    wingspanM: 35.9,
    hazardScenario: 'clear_turn',
    brief: 'B38M (35,9 m) napušta poziciju 2 prema rulnoj stazi „A“. Odredi poziciju parkera-signaliste.',
  },
  {
    id: 'dep_5_b',
    departingStand: '5',
    targetTwy: 'B',
    requiredMarshallerStand: '4',
    aircraftType: 'A321',
    wingspanM: 35.8,
    hazardScenario: 'clear_turn',
    brief: 'A321 (35,8 m) napušta poziciju 5 prema rulnoj stazi „B“. Postavi parkera-signalistu.',
  },
];

export interface GAConflictRule {
  stand: 'G1' | 'G2' | 'G3' | 'G4';
  blockedBy: string[];
  description: string;
}

export const GA_CONFLICT_RULES: GAConflictRule[] = [
  {
    stand: 'G1',
    blockedBy: ['GA10', 'GA11', 'GA12'],
    description: 'Parkiranje na poziciji G1 moguće je ako nisu parkirani vazduhoplovi na GA10, GA11 i GA12.',
  },
  {
    stand: 'G2',
    blockedBy: ['GA1', 'GA2', 'GA3', 'GA10', 'GA11', 'GA12'],
    description: 'Parkiranje na poziciji G2 moguće je ako nisu parkirani vazduhoplovi na GA1, GA2, GA3, GA10, GA11 i GA12.',
  },
  {
    stand: 'G3',
    blockedBy: ['GA8', 'GA9', 'GA10', 'GA11', 'GA12'],
    description: 'Parkiranje na poziciji G3 moguće je ako nisu parkirani vazduhoplovi na GA8, GA9, GA10, GA11 i GA12.',
  },
  {
    stand: 'G4',
    blockedBy: ['GA1', 'GA2', 'GA3', 'GA4', 'GA5', 'GA8', 'GA9', 'GA10', 'GA11', 'GA12'],
    description: 'Parkiranje na poziciji G4 moguće je ako nisu parkirani na GA1–GA5 i GA8–GA12.',
  },
];

export interface RadioLine {
  speaker: 'KL' | 'FOLLOW ME' | 'Parker-signalista' | 'Vozač keteringa';
  text: string;
}

// Primjeri iz procedure PRO., 5.2.1. Zvanična frazeologija sa KL je u smatsaAgreement.ts.
export const RADIO_SCENARIO_2: RadioLine[] = [
  { speaker: 'KL', text: '“FOLLOW ME”, toranj, potrebno je obezbijediti sigurno voženje vazduhoplova sa pozicije 6 do rulne staze “B”.' },
  { speaker: 'FOLLOW ME', text: 'Toranj, imamo cistijernu kod parking-pozicije 3, po dolasku parkera-signaliste, biće odobreno voženje.' },
  { speaker: 'FOLLOW ME', text: 'Parker-signalista, “FOLLOW ME”, potrebno je obezbijediti voženje pored vozila na parking poziciji 3.' },
  { speaker: 'Parker-signalista', text: 'Toranj, parker-signalista stigao kod vozila na parking-poziciji 3, možete odobriti voženje.' },
  { speaker: 'KL', text: 'Uredu, vazduhoplov sa pozicije 6 kreće prema “B”.' },
];

export const RADIO_SCENARIO_3: RadioLine[] = [
  { speaker: 'KL', text: '“FOLLOW ME”, toranj, potrebno je obezbijediti sigurno voženje vazduhoplova sa pozicije 6 do rulne staze “B”.' },
  { speaker: 'FOLLOW ME', text: 'Toranj, imamo vozilo keteringa kod parking-pozicije 3 koje je značajno zauzelo dio rulne staze, nije moguće da vazduhoplov sigurno prođe pored vozila. Javićemo kada je predviđeno oslobađanje prostora rulne staze.' },
  { speaker: 'FOLLOW ME', text: 'Vozač keteringa, “FOLLOW ME”, kada planirate da napustite prostor rulne staze?' },
  { speaker: 'Vozač keteringa', text: '“FOLLOW ME”, za otprilike 5–7 min završavamo.' },
  { speaker: 'FOLLOW ME', text: 'Toranj, “FOLLOW ME”, rulna staza će biti slobodna za 5–7 min.' },
  { speaker: 'KL', text: 'Uredu, javite kad se oslobodi.' },
  { speaker: 'FOLLOW ME', text: 'Toranj, vozilo keteringa je napustilo prostor rulne staze, slobodno je voženje za vazduhoplov sa pozicije 6 do B.' },
  { speaker: 'KL', text: 'Uredu, vazduhoplov sa pozicije 6 kreće prema “B”.' },
];

export interface GuideSection {
  id: string;
  category: 'zone' | 'odlazak' | 'dolazak' | 'ga' | 'odgovornosti' | 'jet_blast';
  title: string;
  summary: string;
  details: string[];
  highlight?: string;
}

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'g_purpose',
    category: 'zone',
    title: 'Svrha i područje primjene',
    summary: 'Smanjenje rizika od nezgoda i nesreća prilikom navođenja vazduhoplova i kretanja vozila na platformi Tivat.',
    details: [
      'Primjenjuje se na osoblje Aerodroma Crne Gore (OC, prihvat i otprema, vatrogasno-spasilačka, bezbjednost, tehnička služba).',
      'Obavezno i za eksterne učesnike: Jugopetrol, ketering, Air Montenegro tehnika, JAT Tehnika i ostali.',
      'Koordinacija sa AKL definisana je Sporazumom o koordinaciji između Aerodroma Tivat i AKL Tivat.',
    ],
  },
  {
    id: 'g_zones',
    category: 'zone',
    title: 'Podjela operativnih površina i odobrenja',
    summary: 'Tri nivoa nadležnosti: bez odobrenja (zeleno), odobrenje OC (žuto) i odobrenje KL (narandžasto).',
    details: [
      'Servisna saobraćajnica i parking pozicije — AD Tivat, nije potrebno odobrenje.',
      'Rulna staza do parkirnog mjesta glavne platforme — AD Tivat, vozilima potrebno odobrenje OC. Na platformi generalne avijacije odobrenje nije potrebno.',
      'Rulne staze „A“ i „B“ i poletno-sletna staza — AKL Tivat, potrebno odobrenje KL.',
    ],
  },
  {
    id: 'g_dep_taxi',
    category: 'odlazak',
    title: 'Provjera rulne staze u odlasku',
    summary: 'Tri scenarija nakon što posada zatraži odobrenje za startovanje.',
    highlight: 'Minimalno sigurnosno razdvajanje za vazduhoplove C kategorije je 4,5 m.',
    details: [
      '1. Rulna staza slobodna — vozač „FOLLOW ME“ odmah javlja KL.',
      '2. Zauzeta u manjem dijelu (≥ 4,5 m prolaz) — obavezno navođenje parkera-signaliste pored vozila. Nije dozvoljeno navođenje iz vozila „FOLLOW ME“.',
      '3. Značajno zauzeta — vožnja nije moguća; utvrditi ETA oslobađanja (npr. 5–7 min). Izuzetno (SLOT, nedostatak pozicije), KL preko dispečera traži prekid opsluživanja.',
    ],
  },
  {
    id: 'g_dep_adjacent',
    category: 'odlazak',
    title: 'Zaštita susjednog vazduhoplova (33–36 m)',
    summary: 'Obavezan parker-signalista na susjednoj poziciji za B736–B39M i A319–A321.',
    highlight: 'Zabranjeno je pokazivati ALL CLEAR prije nego što vazduhoplov započne desni zaokret!',
    details: [
      'Prema rulnoj stazi „B“: polazak s 2 → signalista na 1; polazak s 3 → na 2; polazak s 5 → na 4.',
      'Prema rulnoj stazi „A“: polazak s 1 → signalista na 2; polazak s 2 → na 3; polazak s 3 → na 4.',
      'Signalizirati DESNI ZAOKRET odmah prije kretanja dok ne bude očigledno da nema kontakta. Pri najmanjoj sumnji: HITNO ZAUSTAVLJANJE.',
    ],
  },
  {
    id: 'g_priorities',
    category: 'odlazak',
    title: 'Prioriteti obezbjeđivanja sigurnog voženja',
    summary: 'Redoslijed kojim se raspoređuje parker-signalista kada ima više prepreka.',
    details: [
      '1. Vazduhoplov parkiran pored vazduhoplova koji kreće (samo za raspon krila 33–36 m).',
      '2. Vozilo ili sredstvo koje je najviše zauzelo prostor rulne staze (samo to 1 vozilo).',
      '3. Ostala vozila koja manje zauzimaju prostor nije potrebno obezbjeđivati parkerom-signalistom.',
    ],
  },
  {
    id: 'g_arrival',
    category: 'dolazak',
    title: 'Dolazak na pozicije 1, 2 i 3 (33–36 m)',
    summary: 'Strogo pravilo slobodne servisne saobraćajnice do potpunog zaustavljanja aviona.',
    highlight: 'Servisna saobraćajnica ispred pozicija 1, 2 i 3 mora biti slobodna od vozila za B736–B38M, A319 i A320.',
    details: [
      'Kontrolor opsluživanja upozorava vozača i nalaže uklanjanje vozila prije ulaska vazduhoplova.',
      'Svaki vozač vozila dužan je da NE pozicionira vozilo ispred pozicija 1, 2 i 3 dok se vazduhoplov ne zaustavi.',
      'Ograničenje sa ICAO karte: TWY B i ACFT stand taxilane od pozicije 1 do 4 ograničeni su na raspon krila do 36 m.',
    ],
  },
  {
    id: 'g_ga',
    category: 'ga',
    title: 'Platforma generalne avijacije (3 režima)',
    summary: 'Sopstveni pogon (G1–G6), avio-traktor (GA1–GA12) i kombinovani režim.',
    highlight: 'Sopstveni pogon dozvoljen je samo za vazduhoplove raspona krila manjeg od 20 m.',
    details: [
      'Preko 20 m raspona krila: kretanje isključivo uz pomoć avio-traktora.',
      'GA1–GA12: zabranjen sopstveni pogon osim za lake i ultralake vazduhoplove (MTOW < 2 t) uz slobodne susjedne pozicije.',
      'G1 slobodno ako su prazne GA10, GA11, GA12. G2: GA1–GA3, GA10–GA12. G3: GA8–GA12. G4: GA1–GA5, GA8–GA12.',
    ],
  },
  {
    id: 'g_roles',
    category: 'odgovornosti',
    title: 'Odgovornosti i ovlašćenja',
    summary: 'Jasna podjela zadataka između dispečera, FOLLOW ME, parkera-signaliste, vozača i kontrolora opsluživanja.',
    details: [
      'Dispečer saobraćaja: dodjeljuje pozicije po AIP-u, najavljuje promjene KL, odobrava režime na GA platformi.',
      'Parker-signalista u „FOLLOW ME“: procjenjuje zauzetost, poziva drugog signalistu, prenosi ETA zauzetosti, obezbjeđuje susjedni vazduhoplov.',
      'Parker-signalista pored vozila: dolazi na lokaciju, javlja KL da je stigao, navodi po centralnoj liniji ili zaustavlja. Ne smije navoditi iz vozila!',
      'Vozač vozila: ne pozicionira vozilo ispred pozicija 1, 2 i 3 kod ulaska 33–36 m aviona.',
      'Kontrolor opsluživanja: nalaže uklanjanje vozila i obavještava posade > 20 m na GA1–GA12 o obaveznom izvlačenju traktorom.',
    ],
  },
  {
    id: 'g_jb_factors',
    category: 'jet_blast',
    title: 'PRO.03.07: Faktori i deflektori izduvnog mlaza',
    summary: 'Parkiranje „nosem ka rulnoj stazi“ na Tivtu izlaže servisnu cestu i susjedne pozicije udarnom mlazu.',
    highlight: 'Deflektori postoje samo na pozicijama 4, 5 i 6. Pozicije 1, 2, 3 i 7 NEMAJU deflektore!',
    details: [
      'Kod parkiranja „nosem ka rulnoj stazi“ opasnost od jet blast-a nastaje pri ulasku na poziciju, startovanju motora i izlasku s pozicije.',
      'Deflektori na pozicijama 1, 2 i 3 predstavljali bi prepreku za avione raspona krila 33–36 m, pa nisu postavljeni.',
      'Parking pozicija 1 trpi mlaz aviona koji preko „B“ izlaze na PSS — dispečer NE parkira avione MTOW < 2 t na poziciju 1.',
    ],
  },
  {
    id: 'g_jb_zones',
    category: 'jet_blast',
    title: 'Zone uticaja mlaza i susjedne pozicije',
    summary: 'Zabrana kretanja servisnom cestom i točenja goriva tokom ulaska/izlaska susjednog aviona.',
    highlight: 'Zabranjeno točenje goriva i ukrcaj putnika na prednje stepenice na ugroženoj susjednoj poziciji!',
    details: [
      'Servisna saobraćajnica pored pozicije dok avion ulazi, startuje ili izlazi: osoblju je prolaz zabranjen kod SVIH pozicija, a vozilima kod pozicija bez deflektora (1, 2, 3 i 7) — tačka 5.4.',
      'High Risk (0–60 m iza motora): zabranjeno prisustvo osoblja, putnika i vozila. Caution (60–100 m): zona opreza.',
      'Intake zona (usis): 7,5–15 m ispred motora. Bočna turbulencija: 7,5 m sa strane.',
      'Pri ulasku na poziciju nižeg broja, mlaz pogađa poziciju većeg broja (npr. ulazak na 1 → udar na 2). Pri izlasku ka „A“, mlaz pogađa niži broj (npr. izlazak s 2 → udar na 1).',
      'Pratiti anti-collision svjetlo! Parkirana vozila moraju imati aktiviranu ručnu kočnicu i dodatne stabilizatore/podmetače.',
    ],
  },
  {
    id: 'g_jb_passengers',
    category: 'jet_blast',
    title: 'Zaštita putnika i parkiranje vozila',
    summary: 'Sigurnost putnika ima prednost nad redovnom prednošću vazduhoplova.',
    details: [
      'Zemaljska stjuardesa zaustavlja kolonu putnika ako na poziciju na putanji ulazi avion koji bi ugrozio putnike.',
      'Parker-signalista u „FOLLOW ME“ zaustavlja ulazak aviona ako se putnici kreću ispred/pored pozicije.',
      'Pri startovanju motora, parker-signalista čeka da kolona putnika prođe iza aviona.',
      'Propisano parkiranje vozila: iza servisne ceste kod pozicija 6 i 7, i manjim dijelom iza ceste kod pozicije 2. Ne ostavljati prazne kontejnere neosigurane!',
    ],
  },
  {
    id: 'g_jb_engine_test',
    category: 'jet_blast',
    title: 'Testiranje motora — samo pozicija 7',
    summary: 'Obavezne 4 mjere dispečera prije odobrenja testiranja motora na maksimalnoj snazi.',
    highlight: 'Testiranje motora vazduhoplova moguće je obaviti SAMO na parking poziciji 7!',
    details: [
      '1. Fizički zatvoriti servisnu saobraćajnicu iza pozicije 7 postavljanjem znaka „STOP“.',
      '2. Preko kanala 2 obavijestiti svo osoblje na platformi da je cesta iza pozicije 7 zatvorena.',
      '3. Obavijestiti snabdjevača gorivom (Jugopetrol) da je onemogućeno kretanje cisterni iz njihove baze.',
      '4. Obavijestiti Službu bezbjednosti da osoblje napusti montažni objekat pored servisnog puta između platforme i prolaza „E“.',
      'Po završetku testiranja: javiti preko kanala 2 i ukloniti znak „STOP“.',
    ],
  },
];

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    question: 'Koje odobrenje je potrebno za izlazak vozila na rulnu stazu do parkirnog mjesta?',
    options: ['Nije potrebno odobrenje', 'Odobrenje Operativnog centra (OC)', 'Odobrenje Kontrolora letenja (KL)', 'Odobrenje Službe bezbjednosti'],
    correctIndex: 1,
    explanation: 'Rulna staza do parkirnog mjesta (žuta zona) je u nadležnosti AD Tivat i zahtijeva odobrenje OC.',
  },
  {
    id: 'q2',
    question: 'Koliko iznosi minimalno sigurnosno razdvajanje za vazduhoplove C kategorije pored parkiranog vozila?',
    options: ['2,5 m', '3,5 m', '4,5 m', '7,5 m'],
    correctIndex: 2,
    explanation: 'Procedura propisuje sigurnosno razdvajanje od 4,5 m uz obavezno navođenje parkera-signaliste pored vozila.',
  },
  {
    id: 'q3',
    question: 'Koji znak NIJE dozvoljeno pokazivati prije nego što vazduhoplov (33–36 m) započne desni zaokret?',
    options: ['Desni zaokret', 'All clear (kretanje u redu)', 'Hitno zaustavljanje', 'Svi znaci su dozvoljeni'],
    correctIndex: 1,
    explanation: 'ALL CLEAR se može protumačiti kao odobravanje pravolinijskog kretanja pri izlasku s pozicije, što je opasno.',
  },
  {
    id: 'q4',
    question: 'Ako vazduhoplov (33–36 m) polazi sa pozicije 2 prema rulnoj stazi „B“, gdje stoji parker-signalista?',
    options: ['Na poziciji 1', 'Na poziciji 3', 'Na poziciji 4', 'U vozilu FOLLOW ME'],
    correctIndex: 0,
    explanation: 'Prema rulnoj stazi „B“, polazak s pozicije 2 zahtijeva parkera-signalistu na poziciji 1.',
  },
  {
    id: 'q5',
    question: 'Koji je prioritet broj 1 prilikom obezbjeđivanja sigurnog voženja vazduhoplova?',
    options: [
      'Najmanje vozilo na servisnoj cesti',
      'Vozilo keteringa',
      'Vazduhoplov parkiran pored vazduhoplova koji kreće (33–36 m)',
      'Drugo vozilo na rulnoj stazi',
    ],
    correctIndex: 2,
    explanation: 'Prvi prioritet je parkirani vazduhoplov pored aviona koji kreće (33–36 m), a drugi je vozilo koje najviše zauzima rulnu stazu.',
  },
  {
    id: 'q6',
    question: 'Koji uslov mora biti ispunjen za ulazak A320 (34 m) na pozicije 1, 2 i 3?',
    options: [
      'Hangar mora biti otvoren',
      'Servisna saobraćajnica ispred te pozicije mora biti slobodna od vozila do zaustavljanja aviona',
      'Vatrogasno vozilo mora biti na poziciji 5A',
      'GA platforma mora biti prazna',
    ],
    correctIndex: 1,
    explanation: 'Servisna saobraćajnica ispred pozicija 1, 2 i 3 mora biti slobodna od vozila dok se vazduhoplov ne zaustavi.',
  },
  {
    id: 'q7',
    question: 'Na platformi generalne avijacije, sopstveni pogon je dozvoljen samo za vazduhoplove raspona krila:',
    options: ['Manjeg od 20 m', 'Do 33 m', 'Do 36 m', 'Do 52 m'],
    correctIndex: 0,
    explanation: 'Preko 20 m raspona krila kretanje na GA platformi je dozvoljeno isključivo uz pomoć avio-traktora.',
  },
  {
    id: 'q8',
    question: 'Koje pozicije moraju biti slobodne da bi se avion na sopstveni pogon parkirao na poziciju G1?',
    options: ['GA1, GA2, GA3', 'GA10, GA11, GA12', 'GA4, GA5, GA6', 'GA7, GA8, GA9'],
    correctIndex: 1,
    explanation: 'Prema tački 5.3, parkiranje na poziciji G1 moguće je ako nisu parkirani vazduhoplovi na GA10, GA11 i GA12.',
  },
  {
    id: 'q9',
    question: 'Na kojim parking pozicijama postoje deflektori izduvnog mlaza (PRO.03.07)?',
    options: ['Pozicije 1, 2 i 3', 'Pozicije 4, 5 i 6', 'Sve pozicije od 1 do 7', 'Samo na poziciji 7'],
    correctIndex: 1,
    explanation: 'Deflektori postoje samo na pozicijama 4, 5 i 6. Na pozicijama 1, 2, 3 i 7 ne postoje.',
  },
  {
    id: 'q10',
    question: 'Koliko iznosi zona visokog rizika (High Risk) iza motora za A320 / B737 (Code C)?',
    options: ['0–20 m', '0–40 m', '0–60 m', '60–100 m'],
    correctIndex: 2,
    explanation: 'Zona High Risk (zabranjeno) iznosi 0–60 m iza motora, a zona Caution (oprez) 60–100 m.',
  },
  {
    id: 'q11',
    question: 'Na kojoj parking poziciji je JEDINO dozvoljeno testiranje motora vazduhoplova?',
    options: ['Pozicija 1', 'Pozicija 4', 'Pozicija 6', 'Pozicija 7'],
    correctIndex: 3,
    explanation: 'Zbog orijentacije pozicija i infrastrukture, testiranje motora je dozvoljeno samo na parking poziciji 7.',
  },
  {
    id: 'q12',
    question: 'Zašto dispečer NE parkira vazduhoplove MTOW < 2 t na parking poziciju 1?',
    options: [
      'Nema rasvjete na poziciji 1',
      'Trpi jak izduvni mlaz aviona koji preko „B“ izlaze na PSS',
      'Udaljena je od terminala',
      'Namijenjena je samo za vatrogasna vozila',
    ],
    correctIndex: 1,
    explanation: 'Parking pozicija 1 trpi izduvni mlaz motora aviona koji preko rulne staze „B“ izlaze na PSS.',
  },
];

export interface MissionMeta {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  cameraPreset:
    | 'overview'
    | 'main'
    | 'marshal'
    | 'arrival'
    | 'ga'
    | 'followme'
    | 'jet_blast'
    | 'engine_test'
    | 'toga_blast'
    | 'hs1_hotspot'
    | 'passenger_blast';
  badgeText: string;
}

export const MISSIONS: MissionMeta[] = [
  {
    id: 'zones',
    number: '01',
    title: 'Zone nadležnosti',
    subtitle: 'Odobrenja AD Tivat, OC i AKL (KL)',
    cameraPreset: 'overview',
    badgeText: '5 zona',
  },
  {
    id: 'departure_obstacle',
    number: '02',
    title: 'Odlazak: prepreka na stazi',
    subtitle: 'Cistijerna (4,5 m) i ketering blokada',
    cameraPreset: 'main',
    badgeText: 'FOLLOW ME',
  },
  {
    id: 'marshalling',
    number: '03',
    title: 'Signalizacija (33–36 m)',
    subtitle: 'Susjedna pozicija i ručni znaci',
    cameraPreset: 'marshal',
    badgeText: '6 polazaka',
  },
  {
    id: 'priorities',
    number: '04',
    title: 'Prioriteti signaliste',
    subtitle: 'Susjedni avion i tri vozila: koga obezbjeđuješ?',
    cameraPreset: 'main',
    badgeText: 'PRO. 5.2.1',
  },
  {
    id: 'arrival_road',
    number: '05',
    title: 'Dolazak: pozicije 1, 2 i 3',
    subtitle: 'Oslobodi servisnu saobraćajnicu',
    cameraPreset: 'arrival',
    badgeText: 'B738 / A320',
  },
  {
    id: 'ga_combined',
    number: '06',
    title: 'Generalna avijacija',
    subtitle: 'Kombinovani režim G1–G6 i GA1–GA12',
    cameraPreset: 'ga',
    badgeText: 'GA APN',
  },
  {
    id: 'ga_dispatch',
    number: '07',
    title: 'Dispečer GA',
    subtitle: 'Raspon, MTOW, zauzete pozicije i odobren odlazak',
    cameraPreset: 'ga',
    badgeText: 'PRO. 5.3',
  },
  {
    id: 'jet_blast',
    number: '08',
    title: 'Zaštita od jet blast-a',
    subtitle: 'Deflektori 4–6, High Risk 0–60 m, MTOW < 2t',
    cameraPreset: 'jet_blast',
    badgeText: 'PRO.03.07',
  },
  {
    id: 'engine_test',
    number: '09',
    title: 'Testiranje motora (Poz. 7)',
    subtitle: 'STOP znak, kanal 2, baza goriva, prolaz E',
    cameraPreset: 'engine_test',
    badgeText: 'PRO.03.07',
  },
  {
    id: 'toga_blast',
    number: '10',
    title: 'Jet Blast: TO/GA (Code C)',
    subtitle: 'A320 / B737 na snazi za polijetanje (150–180 m)',
    cameraPreset: 'toga_blast',
    badgeText: 'TO/GA 180 m',
  },
  {
    id: 'hs1_hotspot',
    number: '11',
    title: 'Hot Spot HS1 (TWY B / GA)',
    subtitle: 'Raskrsnica RWY 14/32, limit 36 m, AKL 118.000',
    cameraPreset: 'hs1_hotspot',
    badgeText: 'LYTV HS1',
  },
  {
    id: 'passenger_blast',
    number: '12',
    title: 'Zaštita kolone putnika',
    subtitle: 'Prednost sigurnosti putnika kod jet blast-a',
    cameraPreset: 'passenger_blast',
    badgeText: 'PRO.03.07 §5.3',
  },
  {
    id: 'storm',
    number: '13',
    title: 'Grmljavina',
    subtitle: 'Kada se prekida točenje goriva i napušta platforma',
    cameraPreset: 'overview',
    badgeText: 'ADR.OPS.D.060',
  },
  {
    id: 'fod',
    number: '14',
    title: 'FOD obilazak',
    subtitle: 'Nađi predmete na poziciji prije dolaska aviona',
    cameraPreset: 'overview',
    badgeText: 'ADR.OPS.B.016',
  },
  {
    id: 'refuel',
    number: '15',
    title: 'Točenje goriva',
    subtitle: 'Nađi šta nije u redu oko cistijerne',
    cameraPreset: 'overview',
    badgeText: 'ADR.OPS.D.060',
  },
  {
    id: 'stairs',
    number: '16',
    title: 'Stepenice i wingman',
    subtitle: 'Pregled sredstva, prilaz bez dodira i odvajanje uz wingmana',
    cameraPreset: 'overview',
    badgeText: 'Dobra praksa',
  },
  {
    id: 'driver',
    number: '17',
    title: 'Vozač na platformi',
    subtitle: 'ADP dokument, kategorije i obaveze vozača',
    cameraPreset: 'overview',
    badgeText: 'ADP · CAT 1 i 2',
  },
  {
    id: 'vehicles',
    number: '18',
    title: 'Brzina, prednost i vuča',
    subtitle: 'Koliko brzo, ko propušta i ko odobrava',
    cameraPreset: 'overview',
    badgeText: '5–60 km/h',
  },
  {
    id: 'handover',
    number: '19',
    title: 'Primopredaja smjene',
    subtitle: 'Šta se upisuje u obrazac i gdje',
    cameraPreset: 'overview',
    badgeText: 'ADR.OPS.B.003',
  },
  {
    id: 'teamwork',
    number: '20',
    title: 'Ko šta radi?',
    subtitle: 'Jedan događaj kroz sve uloge',
    cameraPreset: 'overview',
    badgeText: 'PRO. 5.2.1',
  },
  {
    id: 'report',
    number: '21',
    title: 'Prijavi događaj',
    subtitle: 'Šta se mora, a šta može prijaviti',
    cameraPreset: 'overview',
    badgeText: 'PRI.03.01',
  },
  {
    id: 'shift',
    number: '22',
    title: 'Smjena',
    subtitle: '12 događaja iz obje procedure za 5 minuta',
    cameraPreset: 'overview',
    badgeText: '5 min',
  },
  {
    id: 'free_drive',
    number: '23',
    title: 'Slobodna vožnja',
    subtitle: 'Vozi FOLLOW ME uz saobraćaj i odobrenja OC / KL',
    cameraPreset: 'followme',
    badgeText: '3D Sandbox',
  },
];

export interface Hs1Scenario {
  id: string;
  title: string;
  titleEn: string;
  aircraftType: string;
  wingspanM: number;
  prompt: string;
  promptEn: string;
  options: { id: string; label: string; labelEn: string }[];
  correctId: string;
  explanation: string;
  explanationEn: string;
}

export const HS1_SCENARIOS: Hs1Scenario[] = [
  {
    id: 'hs1_clearance',
    title: 'Prelazak granice AD Operator / ATC na HS1',
    titleEn: 'Crossing AD Operator / ATC boundary at HS1',
    aircraftType: 'A320',
    wingspanM: 34.1,
    prompt:
      'Vozilo ili vazduhoplov prilazi crvenoj zoni Hot Spot HS1 iz smjera glavne platforme ka TWY B i RWY 14/32. Čije odobrenje je obavezno za ulazak na HS1 / TWY B?',
    promptEn:
      'A vehicle or aircraft approaches red Hot Spot HS1 from the main apron toward TWY B and RWY 14/32. Whose clearance is required to enter HS1 / TWY B?',
    options: [
      { id: 'free', label: 'Bez odobrenja (slobodna zona)', labelEn: 'No clearance required' },
      { id: 'oc', label: 'Samo Operativni centar (OC)', labelEn: 'Operations Center (OC) only' },
      { id: 'atc', label: 'Kontrola letenja AKL (118.000 MHz)', labelEn: 'Tivat ATC / Tower (118.000 MHz)' },
    ],
    correctId: 'atc',
    explanation:
      'Južno od granice odgovornosti (TWY B i RWY 14/32) počinje nadležnost AKL Tivat. Ulazak bez odobrenja kontrolora letenja (KL) na 118.000 MHz je strogo zabranjen.',
    explanationEn:
      'South of the boundary line (TWY B and RWY 14/32) is ATC area of responsibility. Entering without Tower/ATC clearance on 118.000 MHz is strictly prohibited.',
  },
  {
    id: 'hs1_wingspan',
    title: 'Ograničenje raspona krila na TWY B (poz. 1–4)',
    titleEn: 'Wingspan restriction on TWY B (stands 1–4)',
    aircraftType: 'B757-200',
    wingspanM: 38.1,
    prompt:
      'Vazduhoplov raspona krila 38,1 m (npr. B757) traži voženje preko TWY B i ACFT stand taxilane od pozicije 1 do 4. Šta nalaže karta AD 2 LYTV 02.1-1?',
    promptEn:
      'An aircraft with a 38.1 m wingspan (e.g., B757) requests taxi via TWY B and stand taxilane from Stand 1 to Stand 4. What does chart AD 2 LYTV 02.1-1 state?',
    options: [
      { id: 'allow', label: 'Dozvoljeno uz FOLLOW ME', labelEn: 'Allowed with FOLLOW ME' },
      { id: 'restrict', label: 'Ograničenje do 36 m — ne odobriti rutu', labelEn: 'Restricted to 36 m max — do not clear' },
      { id: 'allow_fast', label: 'Dozvoljeno ako nema GA saobraćaja', labelEn: 'Allowed when GA apron is empty' },
    ],
    correctId: 'restrict',
    explanation:
      'Zvanična napomena sa karte: upotreba TWY B i ACFT stand taxilane od pozicije 1 do 4 ograničena je na vazduhoplove raspona krila do 36 m.',
    explanationEn:
      'Official chart restriction: Use of TWY B and ACFT stand taxilane from stand 1 to stand 4 is restricted to aircraft with wingspan up to 36 m.',
  },
  {
    id: 'hs1_conflict',
    title: 'Rizik raskrsnice: GA + Main Apron + RWY 14/32',
    titleEn: 'Junction hazard: GA + Main Apron + RWY 14/32',
    aircraftType: 'E195 + Citation',
    wingspanM: 28.7,
    prompt:
      'Istovremeno biznis džet izlazi sa GA platforme, a E195 taksira sa glavne platforme prema TWY B u zoni HS1. Kako postupa osoblje i posada?',
    promptEn:
      'Simultaneously, a business jet exits the GA apron while an E195 taxis from the main apron toward TWY B inside HS1. What is the correct action?',
    options: [
      { id: 'hold', label: 'Zaustaviti prije granice i sačekati instrukciju KL', labelEn: 'Hold short of boundary and await ATC clearance' },
      { id: 'rush', label: 'Ubrzati prolazak prije dolaska drugog aviona', labelEn: 'Expedite across before the other aircraft arrives' },
      { id: 'ignore', label: 'GA avion uvijek ima prednost bez radio veze', labelEn: 'GA aircraft always has priority without radio' },
    ],
    correctId: 'hold',
    explanation:
      'HS1 je zona visokog intenziteta koja spaja RWY 14/32, GA platformu i glavnu platformu. Potreban je pojačan oprez i strogo poštovanje redoslijeda koji daje KL.',
    explanationEn:
      'HS1 is a high-volume intersection linking RWY 14/32, the GA apron, and the main apron. Exercise heightened caution and follow ATC sequencing strictly.',
  },
];

export interface PassengerBlastScenario {
  id: string;
  phase: 'arrival' | 'departure' | 'stand_hazard';
  title: string;
  titleEn: string;
  prompt: string;
  promptEn: string;
  options: { id: string; label: string; labelEn: string }[];
  correctId: string;
  explanation: string;
  explanationEn: string;
}

export const PASSENGER_BLAST_SCENARIOS: PassengerBlastScenario[] = [
  {
    id: 'pax_arrival',
    phase: 'arrival',
    title: 'Dolazak putnika — ulazak aviona na susjednu poziciju (PRO.03.07 §5.3.1)',
    titleEn: 'Arriving passengers — aircraft entering adjacent stand (PRO.03.07 §5.3.1)',
    prompt:
      'Kolona putnika ide od pozicije 4 ka Terminalu 1 dok A320 (upaljena anti-collision svjetla) ulazi na susjednu poziciju 3. Kojim redom se štite putnici?',
    promptEn:
      'A column of arriving passengers walks from Stand 4 to Terminal 1 while an A320 (anti-collision beacon ON) enters adjacent Stand 3. In what order are passengers protected?',
    options: [
      { id: 'aircraft_first', label: 'Avion uvijek prolazi prvi bez obzira na putnike', labelEn: 'Aircraft always proceeds first regardless of passengers' },
      { id: 'both_stop', label: 'Stjuardesa zaustavlja kolonu; ako to nije urađeno, FOLLOW ME zaustavlja avion', labelEn: 'The stewardess stops the column; if that was not done, FOLLOW ME stops the aircraft' },
      { id: 'run_across', label: 'Putnici treba da potrče iza repa aviona', labelEn: 'Passengers should run behind the aircraft tail' },
    ],
    correctId: 'both_stop',
    explanation:
      'PRO.03.07 §5.3.1: Prvo zemaljska stjuardesa zaustavlja kolonu. Ako prethodne mjere nijesu sprovedene, a putnici se kreću ispred ili pored pozicije, parker-signalista u FOLLOW ME zaustavlja ulazak aviona.',
    explanationEn:
      'PRO.03.07 §5.3.1: First the ground stewardess stops the column. If earlier measures were not taken and passengers walk in front of or beside the stand, the FOLLOW ME marshaller stops the aircraft.',
  },
  {
    id: 'pax_departure',
    phase: 'departure',
    title: 'Odlazak putnika — startovanje motora (PRO.03.07 §5.3.2)',
    titleEn: 'Departing passengers — engine start (PRO.03.07 §5.3.2)',
    prompt:
      'Vazduhoplov na poziciji 2 spreman je za startovanje motora, ali se iza njega kreće kolona odlazećih putnika ka susjednom avionu. Kako postupa parker-signalista?',
    promptEn:
      'An aircraft on Stand 2 is ready for engine start, but a column of departing passengers is walking behind it toward the next stand. What must the marshaller do?',
    options: [
      { id: 'start_idle', label: 'Startovati motore na IDLE snazi', labelEn: 'Start engines at IDLE thrust' },
      { id: 'hold_start', label: 'Ne započinjati startovanje dok kolona ne prođe', labelEn: 'Hold engine start until the column passes clear' },
      { id: 'horn', label: 'Svirati sirenom da putnici ubrzaju', labelEn: 'Sound horn so passengers hurry' },
    ],
    correctId: 'hold_start',
    explanation:
      'PRO.03.07 §5.3.2: Parker-signalista neće započeti startovanje motora dok se iza vazduhoplova kreću putnici; zatražiće zaustavljanje putnika ili sačekati da kolona prođe.',
    explanationEn:
      'PRO.03.07 §5.3.2: The marshaller must NOT start engines while passengers are behind the aircraft; halt the column or wait until passengers are safely clear.',
  },
  {
    id: 'pax_beacon',
    phase: 'stand_hazard',
    title: 'Prednje stepenice i anti-collision svjetlo (PRO.03.07 §5.1.2)',
    titleEn: 'Forward stairs & anti-collision beacon (PRO.03.07 §5.1.2)',
    prompt:
      'Na susjednoj poziciji počinje ukrcaj preko prednjih stepenica i točenje goriva dok susjedni avion pali anti-collision svjetlo i ulazi na poziciju. Šta nalaže kontrolor opsluživanja?',
    promptEn:
      'Boarding via forward stairs and refueling are underway while an adjacent aircraft turns on its anti-collision beacon and taxies in. What must the handling supervisor order?',
    options: [
      { id: 'suspend', label: 'Odmah prekinuti točenje goriva i ukrcaj na prednje stepenice', labelEn: 'Immediately halt refueling & forward-stairs boarding' },
      { id: 'continue', label: 'Nastaviti ukrcaj uz pojačanu pažnju', labelEn: 'Continue boarding with extra caution' },
      { id: 'fuel_only', label: 'Prekinuti samo točenje goriva, putnici nastavljaju', labelEn: 'Stop refueling only; keep boarding passengers' },
    ],
    correctId: 'suspend',
    explanation:
      'Zabranjeno je i točenje goriva i ukrcaj putnika na prednje stepenice dok vazduhoplov ulazi na ugrožavajuću susjednu poziciju — kontrolor opsluživanja prekida obje aktivnosti.',
    explanationEn:
      'Both refueling and forward-stairs passenger boarding are strictly prohibited while an aircraft enters the hazard-producing adjacent stand — both must be halted.',
  },
];
