import type { AppLang } from '../utils/progressStore';

export interface QuickGuideLine {
  speaker: string;
  speakerEn: string;
  text: string;
  textEn: string;
}

export interface QuickAklGuide {
  id: string;
  icon:
    | 'runway'
    | 'fence'
    | 'inspection'
    | 'birds'
    | 'mowers'
    | 'works'
    | 'tow'
    | 'followme'
    | 'emergency';
  refSection: string;
  buttonLabelCg: string;
  buttonLabelEn: string;
  shortDescCg: string;
  shortDescEn: string;
  prepCg: string[];
  prepEn: string[];
  stepsCg: string[];
  stepsEn: string[];
  warningCg?: string;
  warningEn?: string;
  phones: { labelCg: string; labelEn: string; number: string }[];
  phraseology: QuickGuideLine[];
}

export const AKL_QUICK_GUIDES: QuickAklGuide[] = [
  {
    id: 'runway_patrol',
    icon: 'runway',
    refSection: 'Čl. 4 · 5.6 · 10.3.1 · 10.3.4',
    buttonLabelCg: 'Obilazak PSS (staze)',
    buttonLabelEn: 'Runway inspection patrol',
    shortDescCg: 'Redovan obilazak poletno-sletne staze (VSS / ovlašćeno vozilo)',
    shortDescEn: 'Routine runway sweep (Fire & Rescue / authorized vehicle)',
    prepCg: [
      'Ispravna radio-stanica na kanalu 1 i upaljeno rotaciono svjetlo.',
      'Reflektujući prsluk / uočljiva odjeća (obavezna van vozila).',
      'Ažurna karta prostora nadležnosti (Prilog 1) u kabini vozila.',
    ],
    prepEn: [
      'Working two-way radio on Channel 1 and rotating beacon ON.',
      'High-visibility reflective vest (mandatory outside vehicle).',
      'Current zone-of-responsibility chart (Annex 1) inside cab.',
    ],
    stepsCg: [
      'Dođi do ulazno-izlazne pozicije „EA“ ili „EB“ i zaustavi se prije granice AKL.',
      'Pozovi Toranj (KL) na kanalu 1, predstavi se, navedi tačnu poziciju i svrhu (redovan obilazak PSS).',
      'Sačekaj izričito odobrenje KL i OBAVEZNO ponovi odobrenje (READBACK).',
      'Tokom obilaska budi na stalnom slušanju kanala 1; ako uočiš FOD, ptice ili oštećenje, odmah javi KL, OC i šefu smjene P/O.',
      'Po napuštanju PSS (preko „A“ ili „B“) odmah javi Tornju da je staza slobodna.',
    ],
    stepsEn: [
      'Proceed to holding point “EA” or “EB” and stop before the ATC boundary.',
      'Call Tower (KL) on Channel 1, state your callsign, exact position, and purpose (routine runway inspection).',
      'Wait for explicit Tower clearance and perform mandatory READBACK.',
      'Maintain continuous listening watch on Channel 1; immediately report any FOD, wildlife, or damage to ATC, OC, and Shift Supervisor.',
      'Once clear of the runway (via TWY “A” or “B”), immediately report runway vacated to Tower.',
    ],
    warningCg: 'Nikada ne ulazi na PSS bez jasnog odobrenja KL i ponovljene poruke (READBACK).',
    warningEn: 'Never enter the runway without explicit ATC clearance and mandatory READBACK.',
    phones: [
      { labelCg: 'AKL Toranj (Šef smjene)', labelEn: 'ATC Tower (Shift Sup.)', number: '670 981 (lok. 981)' },
      { labelCg: 'Vatrogasnica (VSS)', labelEn: 'Fire & Rescue (VSS)', number: '670 920 (lok. 920)' },
      { labelCg: 'Operativni centar (OC)', labelEn: 'Operations Center (OC)', number: '670 975 (lok. 975)' },
    ],
    phraseology: [
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        text: 'TORANJ, VATROGASNO VOZILO, NALAZIM SE NA ULAZNO-IZLAZNOJ POZICIJI „EA“, TRAŽIM ODOBRENJE ZA IZLAZAK NA PSS U CILJU REDOVNOG OBILASKA.',
        textEn: 'TOWER, FIRE TRUCK, AT ENTRY-EXIT POINT “EA”, REQUEST RUNWAY ENTRY FOR ROUTINE INSPECTION.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'VATROGASNO VOZILO, TORANJ, ODOBREN IZLAZAK NA PSS, JAVITE NAPUŠTANJE PSS.',
        textEn: 'FIRE TRUCK, TOWER, CLEARED TO ENTER RUNWAY, REPORT RUNWAY VACATED.',
      },
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        text: 'U REDU, ODOBREN IZLAZAK NA PSS I JAVIĆU NAPUŠTANJE PSS.',
        textEn: 'ROGER, CLEARED TO ENTER RUNWAY, WILL REPORT RUNWAY VACATED.',
      },
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        text: 'TORANJ, VATROGASNO VOZILO, NAPUSTIO PSS PREKO RULNE STAZE „B“.',
        textEn: 'TOWER, FIRE TRUCK, RUNWAY VACATED VIA TAXIWAY “B”.',
      },
    ],
  },
  {
    id: 'fence_patrol',
    icon: 'fence',
    refSection: 'Čl. 4 · 5.9 · 10.3.8 · Prilog 3',
    buttonLabelCg: 'Obilazak ograde (FTO)',
    buttonLabelEn: 'Perimeter fence patrol (FTO)',
    shortDescCg: 'Kontrola ograde preko rulnih staza i u blizini praga 14',
    shortDescEn: 'Security fence patrol crossing taxiways or near threshold 14',
    prepCg: [
      'Radio-stanica na kanalu 1, rotaciono svjetlo i reflektujući prsluk.',
      'Kodirana karta AD Tivat (Prilog 3) u vozilu radi prijave tačnog kvadrata.',
    ],
    prepEn: [
      'Channel 1 radio, rotating beacon, and reflective vest.',
      'Coded grid map of Tivat Airport (Annex 3) to report exact sector coordinates.',
    ],
    stepsCg: [
      'Zaustavi se na ulazno-izlaznoj poziciji „EB“ (ili van zone AKL na sigurnom odstojanju).',
      'Javi Tornju da želiš obilazak ograde preko rulne staze „A“ (ili ulazak na dio patrolnog puta ispred praga 14).',
      'Ako KL kaže „SAČEKAJTE NA PLATFORMI, POZVAĆU VAS“, ostani van zone AKL i čekaj poziv!',
      'Po dobijanju odobrenja ponovi poruku (READBACK) i kreći se na sigurnom odstojanju od manevarskih površina.',
      'Ako uočiš neovlašćen ulaz, rupu na ogradi, životinje ili FOD, odmah javi KL i relevantnoj službi navodeći lokaciju sa kodirane karte (Prilog 3).',
      'Po izlasku iz zone AKL javi Tornju da si napustio zonu.',
    ],
    stepsEn: [
      'Hold at entry-exit point “EB” (or safely outside ATC jurisdiction).',
      'Request permission from Tower to inspect the fence crossing TWY “A” (or the patrol road ahead of threshold 14).',
      'If ATC says “HOLD ON THE APRON, I WILL CALL YOU”, remain outside ATC area until called.',
      'Upon clearance, perform mandatory READBACK and maintain safe distance from maneuvering surfaces.',
      'If you spot unauthorized entry, fence damage, wildlife, or FOD, immediately alert ATC and relevant services with Coded Map coordinates (Annex 3).',
      'Report clear once you exit the ATC area.',
    ],
    warningCg: 'Dio patrolnog puta ispred praga 14 PSS-a spada pod nadležnost AKL!',
    warningEn: 'The perimeter patrol road ahead of threshold 14 falls under ATC jurisdiction!',
    phones: [
      { labelCg: 'Šef FTO', labelEn: 'Head of Security (FTO)', number: '670 912 (lok. 912)' },
      { labelCg: 'AKL Toranj', labelEn: 'ATC Tower', number: '670 981 (lok. 981)' },
      { labelCg: 'Policija', labelEn: 'Police', number: '670 951 (lok. 951)' },
    ],
    phraseology: [
      {
        speaker: 'FTO',
        speakerEn: 'Security (FTO)',
        text: 'TORANJ, PATROLA, NALAZIMO SE NA ULAZNO-IZLAZNOJ POZICIJI „EB“, TRAŽIM ODOBRENJE ZA OBILAZAK OGRADE PREKO RULNE STAZE „A“.',
        textEn: 'TOWER, PATROL, AT ENTRY-EXIT POINT “EB”, REQUEST PERMISSION TO INSPECT PERIMETER FENCE VIA TAXIWAY “A”.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'FTO, TORANJ, SAČEKAJTE NA PLATFORMI, POZVAĆU VAS.',
        textEn: 'FTO, TOWER, HOLD ON THE APRON, I WILL CALL YOU.',
      },
      {
        speaker: 'FTO',
        speakerEn: 'Security (FTO)',
        text: 'U REDU, OSTAJEMO NA PLATFORMI I ČEKAMO ODOBRENJE.',
        textEn: 'ROGER, HOLDING ON THE APRON AND STANDING BY.',
      },
    ],
  },
  {
    id: 'electricians_grf',
    icon: 'inspection',
    refSection: 'Čl. 5.8.1 · 5.8.2 · Prilog 6 (Obrazac 1)',
    buttonLabelCg: 'Redovan pregled PSS (GRF)',
    buttonLabelEn: 'Daily RWY & lighting check (GRF)',
    shortDescCg: 'Pregled stanja površina i SSO (električari — 2× dnevno + Obrazac 1)',
    shortDescEn: 'Surface condition & AGL lighting inspection (2× daily + Form 1)',
    prepCg: [
      'Dva redovna termina dnevno: prije otvaranja aerodroma i između 13:00–15:00 h.',
      'Radio-stanica na kanalu 1, rotaciono svjetlo, reflektujući prsluk i pristup portalu pistamatic.com.',
    ],
    prepEn: [
      'Two daily slots: before airport opening and between 13:00–15:00.',
      'Channel 1 radio, beacon, high-vis vest, and access to pistamatic.com.',
    ],
    stepsCg: [
      'Prijavi se KL na kanalu 1 na poziciji „EA“ / „EB“ i traži dozvolu za pregled PSS, rulnih staza i sistema svjetlosnog obilježavanja (SSO).',
      'Sačekaj odobrenje i ponovi poruku (READBACK). Obavijesti KL ako su neki radnici ili kosači izašli prije otvaranja i provjeri njihov radio.',
      'Pregledaj kolovoz (oštećenja, FOD, neravnine, guma, horizontalne/vertikalne oznake, lokve), PAPI 32/14, rasvjetu platforme i rezervno napajanje.',
      'Po završetku pregleda odmah napusti PSS i javi Tornju preko „A“ ili „B“.',
      'Popuni Obrazac br. 1 (Prilog 6 / GRF) i pošalji u ARO preko www.pistamatic.com (rezerva: e-mail pistamatic@apm.co.me ili lično u papirnoj formi uz potpis ARO).',
    ],
    stepsEn: [
      'Call ATC on Channel 1 at “EA” / “EB” requesting clearance to inspect RWY, taxiways, and lighting (SSO).',
      'Wait for clearance and perform READBACK. Inform ATC of any pre-opening crews/mowers and confirm their radio works.',
      'Inspect pavement (damage, FOD, unevenness, rubber deposits, markings, standing water), PAPI 32/14, apron lighting, and backup power.',
      'Vacate the runway immediately when finished and report clear via TWY “A” or “B”.',
      'Complete Form 1 (Annex 6 / GRF) and submit to ARO via www.pistamatic.com (backup: pistamatic@apm.co.me or signed paper copy).',
    ],
    warningCg: 'Vanredni pregled je OBAVEZAN ako pilot prijavi lošije kočenje ili se promijeni stanje PSS/SSO.',
    warningEn: 'An ad-hoc inspection is MANDATORY if a pilot reports unexpected braking action or surface/lighting changes.',
    phones: [
      { labelCg: 'Električari (DES)', labelEn: 'Duty Electricians', number: '670 944 (lok. 944)' },
      { labelCg: 'AKL ARO', labelEn: 'AKL ARO Office', number: '670 983 (lok. 983)' },
      { labelCg: 'AKL Toranj', labelEn: 'ATC Tower', number: '670 981 (lok. 981)' },
    ],
    phraseology: [
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        text: 'TORANJ, TEHNIČKO VOZILO, ELEKTRIČARI, NA POZICIJI „EA“, TRAŽIM ODOBRENJE ZA REDOVAN PREGLED PSS I SVJETLOSNOG OBILJEŽAVANJA.',
        textEn: 'TOWER, TECHNICAL VEHICLE, ELECTRICIANS, AT “EA”, REQUEST CLEARANCE FOR ROUTINE RUNWAY AND LIGHTING INSPECTION.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'TEHNIČKO VOZILO, TORANJ, ODOBREN IZLAZAK NA PSS, JAVITE NAPUŠTANJE.',
        textEn: 'TECHNICAL VEHICLE, TOWER, CLEARED ONTO RUNWAY, REPORT VACATED.',
      },
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        text: 'U REDU, ODOBRENO, JAVIĆU NAPUŠTANJE PSS.',
        textEn: 'ROGER, CLEARED, WILL REPORT RUNWAY VACATED.',
      },
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        text: 'TORANJ, TEHNIČKO VOZILO, NAPUSTIO PSS NA RULNOJ STAZI „A“, VRAĆAM SE PREKO PLATFORME U BAZU.',
        textEn: 'TOWER, TECHNICAL VEHICLE, RUNWAY VACATED VIA TAXIWAY “A”, RETURNING TO BASE ACROSS THE APRON.',
      },
    ],
  },
  {
    id: 'bird_control',
    icon: 'birds',
    refSection: 'Čl. 5.7 · 10.3.9',
    buttonLabelCg: 'Rastjerivanje ptica (SRPIŽ)',
    buttonLabelEn: 'Wildlife / bird control (SRPIŽ)',
    shortDescCg: 'Osmatranje i rastjerivanje ptica i životinja na PSS i okolini',
    shortDescEn: 'Routine wildlife sweep and dispersal near runways',
    prepCg: [
      'Sredstva za rastjerivanje, radio-stanica na kanalu 1 i rotaciono svjetlo.',
      'Prsluk visoke vidljivosti.',
    ],
    prepEn: [
      'Wildlife dispersal gear, Channel 1 radio, and rotating beacon.',
      'High-visibility vest.',
    ],
    stepsCg: [
      'Zatraži odobrenje KL na kanalu 1 za izlazak na PSS radi redovnog obilaska ili intervencije po dojavi pilota.',
      'Ponovi odobrenje (READBACK) i prati najavljeno vrijeme sljedećeg slijetanja.',
      'Ako uočiš ptice ili životinje, javi tačnu poziciju (npr. prag 32) i obavi rastjerivanje.',
      'Ako se bliži slijetanje (npr. za 10 min), napusti PSS i zadrži se na sigurnom odstojanju (npr. kod PAPI svjetala na pragu 32) uz stalno slušanje.',
      'Javi KL čim napustiš PSS — ako mjere nijesu bile efikasne i ptice i dalje ugrožavaju bezbjednost, odmah obavijesti KL!',
    ],
    stepsEn: [
      'Request ATC clearance on Channel 1 for routine sweep or pilot-reported wildlife dispersal.',
      'Perform mandatory READBACK and note the ETA of the next landing.',
      'Report exact location of sighted birds/animals (e.g., threshold 32) and begin dispersal.',
      'When an arrival is imminent (e.g., 10 min), vacate the runway and hold at a safe distance (e.g., by threshold 32 PAPI lights) maintaining listening watch.',
      'Report runway vacated — if dispersal was ineffective and risk remains, advise ATC immediately!',
    ],
    phones: [
      { labelCg: 'AKL Toranj', labelEn: 'ATC Tower', number: '670 981 (lok. 981)' },
      { labelCg: 'Operativni centar (OC)', labelEn: 'Operations Center (OC)', number: '670 975 (lok. 975)' },
    ],
    phraseology: [
      {
        speaker: 'SRPIŽ',
        speakerEn: 'Wildlife (SRPIŽ)',
        text: 'TORANJ, SLUŽBA ZA RASTJERIVANJE PTICA, DOZVOLITE IZLAZAK NA PSS U CILJU REDOVNOG OBILASKA.',
        textEn: 'TOWER, BIRD CONTROL, REQUEST RUNWAY ENTRY FOR ROUTINE INSPECTION.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'SRPIŽ, TORANJ, ODOBREN OBILAZAK PSS, JAVITE NAPUŠTANJE.',
        textEn: 'BIRD CONTROL, TOWER, CLEARED FOR RUNWAY INSPECTION, REPORT VACATED.',
      },
      {
        speaker: 'SRPIŽ',
        speakerEn: 'Wildlife (SRPIŽ)',
        text: 'U REDU, ODOBREN IZLAZAK NA PSS. TORANJ, PRIMJEĆENO PRISUSTVO PTICA NA PRAGU 32, JAVIĆEMO KAD BUDEMO RASTJERALI.',
        textEn: 'ROGER, CLEARED. TOWER, BIRDS SIGHTED AT THRESHOLD 32, WILL REPORT WHEN DISPERSED.',
      },
      {
        speaker: 'SRPIŽ',
        speakerEn: 'Wildlife (SRPIŽ)',
        text: 'U REDU, JAVIĆEMO NAPUŠTANJE PSS I ZADRŽAĆEMO SE KOD PAPI SVJETALA NA PRAGU 32 NA SIGURNOM ODSTOJANJU.',
        textEn: 'ROGER, WILL REPORT VACATED AND HOLD BY PAPI LIGHTS AT THRESHOLD 32 AT A SAFE DISTANCE.',
      },
    ],
  },
  {
    id: 'mowers_grass',
    icon: 'mowers',
    refSection: 'Čl. 5.10 · 10.3.3',
    buttonLabelCg: 'Košenje trave (Kosači)',
    buttonLabelEn: 'Grass mowing (ATC areas)',
    shortDescCg: 'Radovi na zelenim površinama oko ivičnih svjetala PSS',
    shortDescEn: 'Mowing around runway edge lights within ATC jurisdiction',
    prepCg: [
      'Radio-stanica na kanalu 1 i stalno slušanje tokom čitavog rada.',
      'Reflektujuća odjeća/prsluk za svakog izvršioca.',
    ],
    prepEn: [
      'Channel 1 radio with continuous listening watch during all work.',
      'High-visibility vest for every crew member.',
    ],
    stepsCg: [
      'Ako rad počinje prije otvaranja aerodroma: obavezno pozovi KL i javi tačnu poziciju, broj izvršilaca, planirane aktivnosti i vrijeme potrebno za sklanjanje.',
      'Pri izlasku u toku dana stani na „EB“ / „EA“ i zatraži dozvolu KL za košenje oko ivičnih svjetala.',
      'Sačekaj odobrenje, ponovi ga (READBACK) i drži radio stalno uključen na kanalu 1.',
      'Na zahtjev KL odmah se povuci sa mašinama na sigurno odstojanje od PSS i rulnih staza.',
      'Provjeri da pokošena trava i otpaci ne ostanu na kolovozu (FOD) i javi napuštanje zone.',
    ],
    stepsEn: [
      'If starting before airport opening: call ATC with exact position, crew count, planned task, and time needed to clear.',
      'During operating hours, hold at “EB” / “EA” and request Tower approval to mow around runway edge lights.',
      'Wait for clearance, perform READBACK, and keep Channel 1 listening watch continuously active.',
      'Immediately withdraw equipment to a safe distance upon ATC instruction.',
      'Ensure grass clippings and debris do not remain on paved surfaces (FOD), then report clear.',
    ],
    phones: [
      { labelCg: 'AKL Toranj', labelEn: 'ATC Tower', number: '670 981 (lok. 981)' },
      { labelCg: 'Električari (DES)', labelEn: 'Duty Electricians', number: '670 944 (lok. 944)' },
    ],
    phraseology: [
      {
        speaker: 'VOZILO',
        speakerEn: 'MOWERS',
        text: 'TORANJ, KOSAČI, NALAZIMO SE NA ULAZNO-IZLAZNOJ POZICIJI „EB“, RADILI BISMO NA KOŠENJU OKO IVIČNIH SVJETALA PSS.',
        textEn: 'TOWER, MOWERS, AT ENTRY-EXIT POINT “EB”, REQUESTING TO MOW AROUND RUNWAY EDGE LIGHTS.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'KOSAČI, TORANJ, ODOBREN RAD I BUDITE NA STALNOM SLUŠANJU.',
        textEn: 'MOWERS, TOWER, WORK APPROVED, MAINTAIN CONTINUOUS LISTENING WATCH.',
      },
      {
        speaker: 'VOZILO',
        speakerEn: 'MOWERS',
        text: 'U REDU, BIĆEMO NA SLUŠANJU.',
        textEn: 'ROGER, MAINTAINING LISTENING WATCH.',
      },
    ],
  },
  {
    id: 'runway_works',
    icon: 'works',
    refSection: 'Čl. 4 · 5.11 · 10.3.2 · 10.3.4',
    buttonLabelCg: 'Radovi na ogradi / PSS',
    buttonLabelEn: 'Maintenance / fence works',
    shortDescCg: 'Ulazak tehničkog vozila ili spoljnih izvođača na manevarske površine',
    shortDescEn: 'Technical crew or escorted contractor work on maneuvering area',
    prepCg: [
      'Spoljni izvođači MORAJU biti u pratnji ovlašćenog radnika AD Tivat sa kanalom 1.',
      'Prebrojan alat (FOD prevencija), rotaciono svjetlo i reflektujući prsluci.',
    ],
    prepEn: [
      'External contractors MUST be escorted by authorized AD Tivat staff holding Channel 1 radio.',
      'Accounted tool list (FOD prevention), rotating beacon, and reflective vests.',
    ],
    stepsCg: [
      'Prije početka radova najavi OC / šefu smjene i (ako je potreban NOTAM) obavijesti šefa smjene AKL.',
      'Zaustavi se na poziciji „EB“ (ili „EA“), javi Tornju tačan cilj (npr. prag 32) i razlog izlaska.',
      'Ponovi izdato odobrenje (READBACK) i održavaj stalnu radio-vezu na kanalu 1.',
      'Na zahtjev KL odmah se skloni sa ljudima i alatima na sigurno odstojanje.',
      'Po završetku provjeri da nema zaostalog alata ni FOD-a, zatim javi napuštanje PSS i povratak u bazu.',
    ],
    stepsEn: [
      'Notify OC / Shift Supervisor beforehand (and ATC Shift Supervisor if a NOTAM is required).',
      'Hold at “EB” (or “EA”) and report exact destination (e.g., threshold 32) and work purpose.',
      'Perform mandatory READBACK and maintain continuous Channel 1 radio watch.',
      'Withdraw personnel and tools to a safe distance immediately if requested by ATC.',
      'Verify zero tools or FOD remain, then report runway vacated and return to base.',
    ],
    phones: [
      { labelCg: 'Šef tehnike', labelEn: 'Head of Technical', number: '670 917 (lok. 917)' },
      { labelCg: 'AKL Toranj', labelEn: 'ATC Tower', number: '670 981 (lok. 981)' },
      { labelCg: 'Operativni centar (OC)', labelEn: 'Operations Center (OC)', number: '670 975 (lok. 975)' },
    ],
    phraseology: [
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        text: 'TORANJ, TEHNIČKO VOZILO, NALAZIM SE NA ULAZNO-IZLAZNOJ POZICIJI „EB“, TRAŽIM ODOBRENJE ZA IZLAZAK NA PSS DO PRAGA 32 U CILJU RADOVA NA OGRADI.',
        textEn: 'TOWER, TECHNICAL VEHICLE, AT “EB”, REQUEST RUNWAY ENTRY TO THRESHOLD 32 FOR FENCE MAINTENANCE.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'TEHNIČKO VOZILO, TORANJ, ODOBREN IZLAZAK NA PSS DO PRAGA 32, I JAVITE KADA SE SKLONITE NA SIGURNO RASTOJANJE OD PSS.',
        textEn: 'TECHNICAL VEHICLE, TOWER, CLEARED TO THRESHOLD 32, REPORT WHEN AT A SAFE DISTANCE FROM RUNWAY.',
      },
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        text: 'U REDU, ODOBRENO DO PRAGA 32 I JAVIĆU KADA BUDEM NA SIGURNOM RASTOJANJU OD PSS.',
        textEn: 'ROGER, CLEARED TO THRESHOLD 32, WILL REPORT WHEN SAFE DISTANCE CLEAR.',
      },
    ],
  },
  {
    id: 'aircraft_tow',
    icon: 'tow',
    refSection: 'Čl. 5.5.3 · 10.3.7',
    buttonLabelCg: 'Prevlačenje vazduhoplova',
    buttonLabelEn: 'Aircraft towing escort',
    shortDescCg: 'Vuča vazduhoplova između GA i glavne platforme (uz FOLLOW ME)',
    shortDescEn: 'Towing between GA and main apron with FOLLOW ME escort',
    prepCg: [
      'Pratnja vozila FOLLOW ME sa kanalom 1 i provjerena čistoća rute (bez FOD-a i prepreka).',
      'Koordinacija sa dispečerom OC (posebno za GA > 20 m i GA1–GA6).',
    ],
    prepEn: [
      'FOLLOW ME escort with Channel 1 radio and route checked clear of obstacles/FOD.',
      'Coordination with OC dispatcher (mandatory for GA > 20 m and GA1–GA6).',
    ],
    stepsCg: [
      'Provjeri odobrenu početnu i krajnju parking poziciju sa OC (npr. GA1 → poz. 3).',
      'Prije pokretanja javi KL na kanalu 1 odakle i gdje prevlačiš vazduhoplov.',
      'Obavi prevlačenje u pratnji FOLLOW ME vozila poštujući signalizaciju i razdvajanje.',
      'Po završetku i zaustavljanju vazduhoplova obavezno javi KL da je prevlačenje završeno.',
    ],
    stepsEn: [
      'Confirm origin and destination stands with OC (e.g., GA1 → Stand 3).',
      'Before moving, announce origin and destination stands to Tower on Channel 1.',
      'Execute tow escorted by FOLLOW ME maintaining visual clearance.',
      'Once parked and chocked, report tow completion to Tower.',
    ],
    phones: [
      { labelCg: 'Operativni centar (OC)', labelEn: 'Operations Center (OC)', number: '670 975 (lok. 975)' },
      { labelCg: 'AKL Toranj', labelEn: 'ATC Tower', number: '670 981 (lok. 981)' },
    ],
    phraseology: [
      {
        speaker: 'OC',
        speakerEn: 'OC',
        text: 'TORANJ, OC, VAZDUHOPLOV SA PARKING POZICIJE GA1 PREVLAČIMO NA PARKING POZICIJU 3.',
        textEn: 'TOWER, OC, TOWING AIRCRAFT FROM STAND GA1 TO STAND 3.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'OC, TORANJ, U REDU.',
        textEn: 'OC, TOWER, ROGER.',
      },
    ],
  },
  {
    id: 'followme_escort',
    icon: 'followme',
    refSection: 'Čl. 5.5 · 10.2.1 · 10.3.5 · 10.3.6',
    buttonLabelCg: 'Vođenje „Follow Me“',
    buttonLabelEn: 'FOLLOW ME aircraft guidance',
    shortDescCg: 'Čekanje u dolasku (RWY 32→A / 14→B) i vođenje u odlasku',
    shortDescEn: 'Arrival holding (RWY 32→A / 14→B) and departure escort',
    prepCg: [
      'Aktivna pista provjerena: za PSS 32 čekaš na „A“, za PSS 14 čekaš na „B“.',
      'Radio-stanica na kanalu 1 i vizuelna provjera čitave rulne staze.',
    ],
    prepEn: [
      'Active runway checked: hold on TWY “A” for RWY 32; TWY “B” for RWY 14.',
      'Channel 1 radio and full visual inspection of the stand taxilane.',
    ],
    stepsCg: [
      'U dolasku: zauzmi poziciju na TWY „A“ (ako je PSS 32 u upotrebi) ili „B“ (ako je PSS 14), javi KL spremnost za vođenje i ponovi odobrenje (READBACK).',
      'Prati eventualne instrukcije KL o ustupanju prvenstva (npr. zadrži A320 naspram poz. 6 da prođe B737 sa poz. 5).',
      'U odlasku: kad KL najavi startovanje, procijeni da li je rulna staza slobodna ili treba parker-signalista pored vozila (4,5 m za Cat C).',
      'Ako vozilo značajno blokira stazu, javi KL da voženje nije moguće i procijeni vrijeme oslobađanja.',
      'Ako dođe do kvara „Follow Me“ vozila, odmah javi KL da bi posadi dali alternativne instrukcije.',
    ],
    stepsEn: [
      'Arrival: hold on TWY “A” (RWY 32 active) or “B” (RWY 14 active), report ready to guide, and READBACK clearance.',
      'Comply with any Tower hold/yield instructions (e.g., hold A320 abeam Stand 6 for B737 departing Stand 5).',
      'Departure: on start-up notice, inspect whether taxilane is clear or requires a wing-walker beside a vehicle (4.5 m for Code C).',
      'If a vehicle severely blocks the lane, advise ATC taxi is impossible and give estimated clearance time.',
      'If FOLLOW ME breaks down, notify ATC immediately so the crew gets alternate parking instructions.',
    ],
    phones: [
      { labelCg: 'AKL Toranj', labelEn: 'ATC Tower', number: '670 981 (lok. 981)' },
      { labelCg: 'Operativni centar (OC)', labelEn: 'Operations Center (OC)', number: '670 975 (lok. 975)' },
    ],
    phraseology: [
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        text: 'TORANJ, FOLLOW ME, NALAZIM SE NA POZICIJI RULNE STAZE „A“, SPREMAN ZA VOĐENJE DO PARKING POZICIJE 5.',
        textEn: 'TOWER, FOLLOW ME, AT TAXIWAY “A”, READY TO GUIDE TO STAND 5.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'FOLLOW ME, TORANJ, ZADRŽITE A-320 NASPRAM POZICIJE 6, DAJEM PUT B 737 KOJI KREĆE SA POZICIJE 5 DO „B“.',
        textEn: 'FOLLOW ME, TOWER, HOLD A320 ABEAM STAND 6, GIVING WAY TO B737 DEPARTING STAND 5 TO “B”.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        text: 'U REDU, ČEKAMO NASPRAM POZICIJE 6, DAJEMO PUT B 737 ISPRED NAS.',
        textEn: 'ROGER, HOLDING ABEAM STAND 6, GIVING WAY TO B737 AHEAD.',
      },
    ],
  },
  {
    id: 'radio_or_breakdown',
    icon: 'emergency',
    refSection: 'Čl. 4.1 · 5.2.1 · 5.2.2',
    buttonLabelCg: 'Kvar vozila / otkaz radija',
    buttonLabelEn: 'Breakdown / radio failure',
    shortDescCg: 'Hitni koraci ako vozilo stane ili izgubi vezu na kanalu 1',
    shortDescEn: 'Emergency steps for vehicle breakdown or Channel 1 radio loss',
    prepCg: [
      'Sačuvaj prisebnost i drži mobilni telefon kao rezervno sredstvo komunikacije.',
      'Prati svjetla i kretanje vazduhoplova oko sebe dok se sklanjaš na sigurno.',
    ],
    prepEn: [
      'Stay calm and keep a mobile phone ready strictly as backup communication.',
      'Watch aircraft lights and movement while vacating to a safe distance.',
    ],
    stepsCg: [
      'AKO SI SVJESTAN OTKAZA RADIJA: odmah ukloni vozilo na najbližu zelenu površinu na sigurno odstojanje od PSS i manevarskih površina.',
      'Odmah pozovi pretpostavljene telefonom — oni odmah obavještavaju OC (670 975) i KL (670 981). Čekaj dalje uputstvo OC.',
      'AKO DOĐE DO KVARA VOZILA (radio radi): odmah javi KL svoju tačnu poziciju i pokreni uklanjanje vozila na sigurno odstojanje.',
      'AKO OTKAŽE RADIO NA TORNJU: OC preko kanala 1 poziva sva vozila da odmah napuste zonu AKL — napusti zonu i potvrdi izlazak!',
    ],
    stepsEn: [
      'IF YOU REALIZE RADIO FAILED: immediately drive onto the nearest grass area safe from the runway and maneuvering areas.',
      'Phone your supervisor immediately — they notify OC (670 975) and ATC (670 981). Follow OC instructions.',
      'IF VEHICLE BREAKS DOWN (radio works): immediately report exact position to ATC and arrange rapid removal.',
      'IF TOWER RADIO FAILS: OC calls all vehicles on Channel 1 to vacate ATC jurisdiction — exit immediately and confirm clear!',
    ],
    warningCg: 'Mobilni telefon se koristi SAMO u izuzetnim situacijama (otkaz redovne veze)!',
    warningEn: 'Mobile phones are used ONLY as backup during failure of primary radio/landlines!',
    phones: [
      { labelCg: 'Operativni centar (OC)', labelEn: 'Operations Center (OC)', number: '670 975 (lok. 975)' },
      { labelCg: 'AKL Toranj (Šef smjene)', labelEn: 'ATC Tower (Shift Sup.)', number: '670 981 (lok. 981)' },
      { labelCg: 'Vatrogasnica (VSS)', labelEn: 'Fire & Rescue (VSS)', number: '670 920 (lok. 920)' },
    ],
    phraseology: [
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        text: 'TORANJ, [POZIVNI ZNAK], KVAR VOZILA NA [TAČNA POZICIJA], POKREĆEMO UKLANJANJE, TRAŽIM DALJA UPUTSTVA.',
        textEn: 'TOWER, [CALLSIGN], VEHICLE BREAKDOWN AT [EXACT POSITION], ARRANGING REMOVAL, REQUEST INSTRUCTIONS.',
      },
      {
        speaker: 'OC',
        speakerEn: 'OC (Tower radio loss)',
        text: 'SVA VOZILA U ZONI AKL, OC, OTKAZ RADIO-STANICE NA TORNJU, ODMAH NAPUSTITE ZONU AKL I POTVRDITE IZLAZAK.',
        textEn: 'ALL VEHICLES IN ATC ZONE, OC, TOWER RADIO FAILURE, VACATE ATC AREA IMMEDIATELY AND CONFIRM CLEAR.',
      },
    ],
  },
];
