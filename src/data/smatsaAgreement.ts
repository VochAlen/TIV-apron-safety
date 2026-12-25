import { SHOW_CONTACTS } from '../config';
import type { AppLang } from '../utils/progressStore';
import type { GuideSection, QuizQuestion } from './procedureData';

export const SMATSA_META = {
  titleCg: 'Sporazum o koordinaciji — AD Tivat & SMATSA',
  titleEn: 'Coordination Agreement — Tivat Airport & SMATSA',
  version: '4.0',
  date: '26.12.2024.',
  statusCg: 'U upotrebi',
  statusEn: 'In force',
  smatsaRef: 'Br. ATM.00-6/73 (28 NOV 2024)',
  adRef: 'Broj 07/1-2583/1 (02.12.2024.)',
  // Interni dokument: internal-docs/. Prazno = dugme za PDF se ne prikazuje.
  pdfPath: '',
  pages: 50,
  signatories: [
    { roleCg: 'Direktor aerodroma Tivat', roleEn: 'Director of Tivat Airport', name: 'Vladimir Praščević' },
    {
      roleCg: 'Direktorka sektora za ATM, MET i AIS (SMATSA)',
      roleEn: 'Director of ATM, MET & AIS Sector (SMATSA)',
      name: 'Mirjana Vasiljević',
    },
    {
      roleCg: 'Direktor sektora za terminalne i AKL',
      roleEn: 'Director of Terminal & Aerodrome ATC',
      name: 'Slobodan Kurćubić',
    },
    { roleCg: 'Načelnik AKL Tivat', roleEn: 'Head of Tivat ATC', name: 'Ivan Pajović' },
    { roleCg: 'Zamjenik direktora aerodroma Tivat', roleEn: 'Deputy Director of Tivat Airport', name: 'Sanja Mićić' },
    { roleCg: 'Autor (SMATSA)', roleEn: 'Author (SMATSA)', name: 'Dejan Mršić' },
    { roleCg: 'Autor (AD Tivat — Šef OC)', roleEn: 'Author (AD Tivat — Head of OC)', name: 'Goran Račeta' },
  ],
  revisions: [
    { version: '2.0', date: '15.04.2020.', noteCg: 'U upotrebi', noteEn: 'In force' },
    {
      version: '3.0',
      date: '11.08.2022.',
      noteCg: 'Usklađivanje sa regulatornim zahtjevima u vezi GRF (5.8.1, 5.8.2, prilog 2, prilog 3)',
      noteEn: 'Alignment with GRF regulatory requirements (5.8.1, 5.8.2, Annex 2, Annex 3)',
    },
    {
      version: '4.0',
      date: '26.12.2024.',
      noteCg: 'Unapređenje dokumenta na osnovu preispitivanja',
      noteEn: 'Document improvement based on operational review',
    },
  ],
};

export interface PhraseologyLine {
  /** Opis situacije za provjeru po sjećanju; ne sadrži traženu poruku. */
  cueCg?: string;
  cueEn?: string;
  speaker: string;
  speakerEn: string;
  text: string;
  textEn: string;
}

export interface PhraseologyExample {
  id: string;
  section: string;
  titleCg: string;
  titleEn: string;
  contextCg: string;
  contextEn: string;
  lines: PhraseologyLine[];
}

/** Provjera sa izvornim tekstom: npm run check:frazeologija. Engleski je radni prevod, nije dio Sporazuma. */
/** All Chapter 10 phraseology exchanges from the SMATSA–AD Tivat Coordination Agreement (pp. 30–34). */
export const SMATSA_PHRASEOLOGY: PhraseologyExample[] = [
  {
    id: 'p_10_2_1_op1',
    section: '10.2.1 · Opcija 1',
    titleCg: 'Odlazak — slobodna rulna staza',
    titleEn: 'Departure — Clear Stand Taxilane',
    contextCg: 'Startovanje A320 na poziciji 4, planirano voženje preko „A“ ili „B“.',
    contextEn: 'A320 starting at Stand 4, planning taxi via TWY “A” or “B”.',
    lines: [
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'FOLLOW ME, TORANJ, STARTUJE A320 NA POZICIJI 4 I PLANIRA VOŽENJE PREKO RULNE STAZE „A“ ili „B“, JAVITE KADA PUTANJA BUDE SIGURNA ZA VOŽENJE.',
        textEn:
          'FOLLOW ME, TOWER, A320 STARTING ON STAND 4 PLANNING TAXI VIA TAXIWAY “A” OR “B”, REPORT WHEN TAXILANE IS CLEAR FOR TAXI.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'KL ti najavljuje startovanje A320. Potvrdi prijem i predstavi se.',
        cueEn: 'ATC announces an A320 start-up. Acknowledge and identify yourself.',
        text: 'TORANJ, FOLLOW ME, U REDU.',
        textEn: 'TOWER, FOLLOW ME, ROGER.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'Provjerio si putanju i nema prepreka. Javi KL da se može voziti do zadate rulne staze.',
        cueEn: 'You checked the route and it is clear. Tell ATC taxi to the given taxiway is safe.',
        text: 'TORANJ, SIGURNO JE VOŽENJE DO RULNE STAZE „A“ ili „B“.',
        textEn: 'TOWER, TAXI TO TAXIWAY “A” OR “B” IS CLEAR.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'U REDU, HVALA.',
        textEn: 'ROGER, THANK YOU.',
      },
    ],
  },
  {
    id: 'p_10_2_1_op2',
    section: '10.2.1 · Opcija 2',
    titleCg: 'Odlazak — vozilo pored pozicije 2',
    titleEn: 'Departure — Vehicle Near Stand 2',
    contextCg: 'Na rulnoj stazi pored pozicije 2 nalazi se vozilo; obezbjeđuje se siguran prolaz.',
    contextEn: 'A vehicle is partially on the taxilane beside Stand 2; safe passage is arranged.',
    lines: [
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'FOLLOW ME, TORANJ, STARTUJE A320 NA POZICIJI 4 I PLANIRA VOŽENJE PREKO RULNE STAZE „A“ ili „B“, JAVITE KADA PUTANJA BUDE SIGURNA ZA VOŽENJE.',
        textEn:
          'FOLLOW ME, TOWER, A320 STARTING ON STAND 4 PLANNING TAXI VIA TAXIWAY “A” OR “B”, REPORT WHEN TAXILANE IS CLEAR FOR TAXI.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'KL ti najavljuje startovanje A320. Potvrdi prijem i predstavi se.',
        cueEn: 'ATC announces an A320 start-up. Acknowledge and identify yourself.',
        text: 'TORANJ, FOLLOW ME, U REDU.',
        textEn: 'TOWER, FOLLOW ME, ROGER.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'Pored pozicije 2 na rulnoj stazi je vozilo. Javi to KL i reci šta ćeš uraditi.',
        cueEn: 'A vehicle is on the taxilane by Stand 2. Tell ATC, and say what you will do.',
        text: 'TORANJ, PORED PARKING POZICIJE 2, NA RULNOJ STAZI NALAZI SE VOZILO, JAVIĆEMO KADA OBEZBIJEDIMO SIGURAN PROLAZ.',
        textEn:
          'TOWER, NEXT TO STAND 2 THERE IS A VEHICLE ON THE TAXILANE, WE WILL REPORT WHEN SAFE PASSAGE IS SECURED.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'U REDU.',
        textEn: 'ROGER.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'Prolaz je obezbijeđen. Javi KL da se može voziti do zadate rulne staze.',
        cueEn: 'The passage is secured. Tell ATC taxi to the given taxiway is safe.',
        text: 'TORANJ, SIGURNO JE VOŽENJE DO RULNE STAZE „A“ ili „B“.',
        textEn: 'TOWER, TAXI TO TAXIWAY “A” OR “B” IS CLEAR.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'U REDU, HVALA.',
        textEn: 'ROGER, THANK YOU.',
      },
    ],
  },
  {
    id: 'p_10_2_1_op3',
    section: '10.2.1 · Opcija 3',
    titleCg: 'Odlazak — ketering blokira rulnu stazu',
    titleEn: 'Departure — Catering Truck Blockage',
    contextCg: 'Ketering vozilo blokira dio rulne staze bez mogućnosti sigurnog prolaza (procjena 3 min).',
    contextEn: 'Catering truck blocks the taxilane with insufficient clearance (3 min estimate).',
    lines: [
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'FOLLOW ME, TORANJ, STARTUJE A320 NA POZICIJI 4 I PLANIRA VOŽENJE PREKO RULNE STAZE „A“ ili „B“, JAVITE KADA PUTANJA BUDE SIGURNA ZA VOŽENJE.',
        textEn:
          'FOLLOW ME, TOWER, A320 STARTING ON STAND 4 PLANNING TAXI VIA TAXIWAY “A” OR “B”, REPORT WHEN TAXILANE IS CLEAR FOR TAXI.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'KL ti najavljuje startovanje A320. Potvrdi prijem i predstavi se.',
        cueEn: 'ATC announces an A320 start-up. Acknowledge and identify yourself.',
        text: 'TORANJ, FOLLOW ME, U REDU.',
        textEn: 'TOWER, FOLLOW ME, ROGER.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'Ketering je na rulnoj stazi i pored njega se ne može proći. Javi KL stanje i da ćeš javiti kada se očekuje oslobađanje.',
        cueEn: 'Catering is on the taxilane and cannot be passed. Report this, and that you will advise the expected clearing time.',
        text: 'TORANJ, RULNA STAZA JE ZAUZETA VOZILOM KETERINGA PORED KOGA NIJE MOGUĆE OBEZBIJEDITI SIGURAN PROLAZ. JAVIĆEMO OČEKIVANO VRIJEME OSLOBAĐANJA DIJELA RULNE STAZE.',
        textEn:
          'TOWER, TAXILANE IS OCCUPIED BY A CATERING TRUCK WITH NO SAFE PASSAGE. WE WILL ADVISE ESTIMATED CLEARANCE TIME.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'U REDU.',
        textEn: 'ROGER.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'Vozač keteringa kaže da mu trebaju još 3 minuta. Prenesi to KL.',
        cueEn: 'The catering driver needs 3 more minutes. Relay it to ATC.',
        text: 'TORANJ, POTREBNO JE JOŠ 3 MIN ZA ZAVRŠETAK OPSLUŽIVANJA.',
        textEn: 'TOWER, 3 MINUTES MORE NEEDED TO COMPLETE SERVICING.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'U REDU.',
        textEn: 'ROGER.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'Ketering je otišao. Javi KL da se sada može voziti do zadate rulne staze.',
        cueEn: 'Catering has left. Tell ATC taxi to the given taxiway is now safe.',
        text: 'TORANJ, SADA JE SIGURNO VOŽENJE DO RULNE STAZE „A“ ili „B“.',
        textEn: 'TOWER, TAXILANE TO TAXIWAY “A” OR “B” IS NOW CLEAR.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'U REDU, HVALA.',
        textEn: 'ROGER, THANK YOU.',
      },
    ],
  },
  {
    id: 'p_10_2_2',
    section: '10.2.2',
    titleCg: 'Vazduhoplov u slijetanju / izmjena pozicije',
    titleEn: 'Inbound Aircraft / Stand Change',
    contextCg: 'Najava leta MGX201 (E195) i izmjena parking pozicije od strane OC.',
    contextEn: 'Arrival notice for MGX201 (E195) and stand reassignment by OC.',
    lines: [
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'OPERATIVNI CENTAR, TORANJ, MGX201, E195, SLIJETANJE U 12. MIN.',
        textEn: 'OPERATIONS CENTER, TOWER, MGX201, E195, LANDING AT MINUTE 12.',
      },
      {
        speaker: 'OC',
        speakerEn: 'OC',
        cueCg: 'KL najavljuje slijetanje MGX201. Ti si OC, a avion ide na poziciju 4 umjesto planirane. Odgovori.',
        cueEn: 'ATC announces MGX201 landing. You are OC and the aircraft goes to Stand 4 instead of the planned one. Reply.',
        text: 'TORANJ, OC, U REDU, IZMJENA - PARKING POZICIJA BROJ 4.',
        textEn: 'TOWER, OC, ROGER, CHANGE — PARKING STAND NUMBER 4.',
      },
    ],
  },
  {
    id: 'p_10_3_1',
    section: '10.3.1',
    titleCg: 'Javljanje pozicije (Vatrogasno na „EA“)',
    titleEn: 'Position Report (Fire Truck at “EA”)',
    contextCg: 'Ulazak vatrogasnog vozila na PSS sa ulazno-izlazne pozicije „EA“ radi redovnog obilaska.',
    contextEn: 'Fire truck requesting RWY entry from holding point “EA” for routine inspection.',
    lines: [
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        cueCg: 'Voziš vatrogasno vozilo i stojiš na „EA“. Treba ti PSS radi redovnog obilaska. Pozovi toranj.',
        cueEn: 'You drive a fire vehicle and hold at “EA”. You need the runway for a routine patrol. Call the tower.',
        text: 'TORANJ, VATROGASNO VOZILO, NALAZIM SE NA ULAZNO-IZLAZNOJ POZICIJI „EA“, TRAŽIM ODOBRENJE ZA IZLAZAK NA PSS U CILJU REDOVNOG OBILASKA.',
        textEn:
          'TOWER, FIRE TRUCK, HOLDING AT ENTRY-EXIT POINT “EA”, REQUEST PERMISSION TO ENTER RUNWAY FOR ROUTINE INSPECTION.',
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
        cueCg: 'KL ti je dao odobrenje. Ponovi ga (readback).',
        cueEn: 'ATC has approved. Read it back.',
        text: 'U REDU, ODOBREN IZLAZAK NA PSS I JAVIĆU NAPUŠTANJE PSS.',
        textEn: 'ROGER, CLEARED TO ENTER RUNWAY AND WILL REPORT VACATED.',
      },
    ],
  },
  {
    id: 'p_10_3_2',
    section: '10.3.2',
    titleCg: 'Dozvola za izlazak na PSS (Tehničko na „EB“)',
    titleEn: 'Runway Entry Request (Technical at “EB”)',
    contextCg: 'Tehničko vozilo traži izlazak na PSS do praga 32 radi radova na ogradi.',
    contextEn: 'Technical vehicle requesting entry onto RWY up to threshold 32 for fence work.',
    lines: [
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        cueCg: 'Voziš tehničko vozilo i stojiš na „EB“. Treba ti PSS do praga 32 zbog radova na ogradi. Pozovi toranj.',
        cueEn: 'You drive a technical vehicle and hold at “EB”. You need the runway to threshold 32 for fence works. Call the tower.',
        text: 'TORANJ, TEHNIČKO VOZILO, NALAZIM SE NA ULAZNO-IZLAZNOJ POZICIJI „EB“, TRAŽIM ODOBRENJE ZA IZLAZAK NA PSS DO PRAGA 32 U CILJU RADOVA NA OGRADI.',
        textEn:
          'TOWER, TECHNICAL VEHICLE, AT ENTRY-EXIT POINT “EB”, REQUEST RUNWAY ENTRY TO THRESHOLD 32 FOR FENCE MAINTENANCE.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'TEHNIČKO VOZILO, TORANJ, ODOBREN IZLAZAK NA PSS DO PRAGA 32, I JAVITE KADA SE SKLONITE NA SIGURNO RASTOJANJE OD PSS.',
        textEn:
          'TECHNICAL VEHICLE, TOWER, CLEARED TO ENTER RUNWAY TO THRESHOLD 32, REPORT WHEN CLEAR AT A SAFE DISTANCE FROM RUNWAY.',
      },
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        cueCg: 'KL ti je dao odobrenje. Ponovi ga (readback).',
        cueEn: 'ATC has approved. Read it back.',
        text: 'U REDU, ODOBRENO DO PRAGA 32 I JAVIĆU KADA BUDEM NA SIGURNOM RASTOJANJU OD PSS.',
        textEn: 'ROGER, CLEARED TO THRESHOLD 32, WILL REPORT WHEN SAFE DISTANCE CLEAR.',
      },
    ],
  },
  {
    id: 'p_10_3_3',
    section: '10.3.3',
    titleCg: 'Izlazak na zelene površine (Kosači na „EB“)',
    titleEn: 'Grass Area Entry (Mowers at “EB”)',
    contextCg: 'Košenje trave oko ivičnih svjetala PSS unutar zone nadležnosti AKL.',
    contextEn: 'Grass mowing around runway edge lights within ATC authority zone.',
    lines: [
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        cueCg: 'Predvodiš kosače i stojite na „EB“. Kosili biste oko ivičnih svjetala PSS. Pozovi toranj.',
        cueEn: 'You lead the mowers holding at “EB”. You want to mow around the runway edge lights. Call the tower.',
        text: 'TORANJ, KOSAČI, NALAZIMO SE NA ULAZNO-IZLAZNOJ POZICIJI „EB“, RADILI BISMO NA KOŠENJU OKO IVIČNIH SVJETALA PSS.',
        textEn:
          'TOWER, MOWERS, AT ENTRY-EXIT POINT “EB”, REQUESTING TO MOW AROUND RUNWAY EDGE LIGHTS.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'KOSAČI, TORANJ, ODOBREN RAD I BUDITE NA STALNOM SLUŠANJU.',
        textEn: 'MOWERS, TOWER, WORK APPROVED, MAINTAIN CONTINUOUS LISTENING WATCH.',
      },
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        cueCg: 'KL je odobrio rad. Potvrdi ono što traži od vas.',
        cueEn: 'ATC approved the work. Confirm what is required of you.',
        text: 'U REDU, BIĆEMO NA SLUŠANJU.',
        textEn: 'ROGER, MAINTAINING LISTENING WATCH.',
      },
    ],
  },
  {
    id: 'p_10_3_4',
    section: '10.3.4',
    titleCg: 'Javljanje napuštanja površina',
    titleEn: 'Reporting Area Vacated',
    contextCg: 'Obavezna odjava vozila nakon napuštanja PSS preko rulne staze „A“ ili „B“.',
    contextEn: 'Mandatory report once vehicles vacate the runway via TWY “A” or “B”.',
    lines: [
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        cueCg: 'Tehničkim vozilom si izašao sa PSS na rulnu stazu „A“ i vraćaš se preko platforme u bazu. Javi KL.',
        cueEn: 'Your technical vehicle left the runway at TWY “A” and is returning to base across the apron. Report to ATC.',
        text: 'TORANJ, TEHNIČKO VOZILO, NAPUSTIO PSS NA RULNOJ STAZI „A“, VRAĆAM SE PREKO PLATFORME U BAZU.',
        textEn:
          'TOWER, TECHNICAL VEHICLE, RUNWAY VACATED VIA TAXIWAY “A”, RETURNING TO BASE ACROSS THE APRON.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'U REDU, ODOBRENO.',
        textEn: 'ROGER, APPROVED.',
      },
      {
        speaker: 'VOZILO',
        speakerEn: 'VEHICLE',
        cueCg: 'Vatrogasnim vozilom si izašao sa PSS preko rulne staze „B“. Javi KL.',
        cueEn: 'Your fire vehicle left the runway via TWY “B”. Report to ATC.',
        text: 'TORANJ, VATROGASNO VOZILO, NAPUSTIO PSS PREKO RULNE STAZE „B“.',
        textEn: 'TOWER, FIRE TRUCK, RUNWAY VACATED VIA TAXIWAY “B”.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'U REDU, HVALA.',
        textEn: 'ROGER, THANK YOU.',
      },
    ],
  },
  {
    id: 'p_10_3_5',
    section: '10.3.5',
    titleCg: 'Vođenje na polijetanje vozilom „Follow Me“',
    titleEn: 'FOLLOW ME Guidance for Departure',
    contextCg: 'Escort na zahtjev posade sa parking pozicije 6 do rulne staze „B“.',
    contextEn: 'Pilot-requested FOLLOW ME escort from Stand 6 to Taxiway “B”.',
    lines: [
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'Vozilom „Follow Me“ stojiš ispred aviona na poziciji 6 i možeš da ga vodiš do rulne staze „B“. Javi KL.',
        cueEn: 'Your Follow Me car is ahead of the aircraft on Stand 6, ready to lead it to TWY “B”. Report to ATC.',
        text: 'TORANJ, FOLLOW ME, ZAUZEO POZICIJU ISPRED VAZDUHOPLOVA NA PARKING POZICIJI 6, SPREMAN ZA VOĐENJE DO RULNE STAZE „B“.',
        textEn:
          'TOWER, FOLLOW ME, IN POSITION AHEAD OF AIRCRAFT ON STAND 6, READY TO GUIDE TO TAXIWAY “B”.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'FOLLOW ME, TORANJ, ODOBRENO VOŽENJE DO RULNE STAZE „B“.',
        textEn: 'FOLLOW ME, TOWER, CLEARED TO TAXIWAY “B”.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'KL ti je dao odobrenje. Ponovi ga (readback).',
        cueEn: 'ATC has approved. Read it back.',
        text: 'U REDU, ODOBRENO VOŽENJE DO „B“.',
        textEn: 'ROGER, CLEARED TO “B”.',
      },
    ],
  },
  {
    id: 'p_10_3_6',
    section: '10.3.6',
    titleCg: 'Vođenje poslije slijetanja i ustupanje prvenstva',
    titleEn: 'Post-Landing Guidance & Yielding Priority',
    contextCg: 'Čekanje na TWY „A“ do poz. 5, zatim zadržavanje A320 naspram poz. 6 radi B737.',
    contextEn: 'Guidance from TWY “A” to Stand 5, holding A320 abeam Stand 6 for departing B737.',
    lines: [
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'Vozilom „Follow Me“ čekaš na rulnoj stazi „A“ i možeš da vodiš avion do pozicije 5. Javi KL.',
        cueEn: 'Your Follow Me car waits on TWY “A”, ready to lead the aircraft to Stand 5. Report to ATC.',
        text: 'TORANJ, FOLLOW ME, NALAZIM SE NA POZICIJI RULNE STAZE „A“ SPREMAN ZA VOĐENJE DO PARKING POZICIJE 5.',
        textEn:
          'TOWER, FOLLOW ME, AT TAXIWAY “A”, READY TO GUIDE AIRCRAFT TO STAND 5.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'FOLLOW ME, TORANJ, U REDU, ODOBRENO VOŽENJE DO PARKING POZICIJE 5.',
        textEn: 'FOLLOW ME, TOWER, ROGER, CLEARED TO TAXI TO STAND 5.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'KL ti je dao odobrenje. Ponovi ga (readback).',
        cueEn: 'ATC has approved. Read it back.',
        text: 'U REDU, ODOBRENO VOŽENJE DO PARKING POZICIJE 5.',
        textEn: 'ROGER, CLEARED TO STAND 5.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'FOLLOW ME, TORANJ, ZADRŽITE VAZDUHOPLOV A-320 NASPRAM PARKING POZICIJE BROJ 6, DAJEM PUT VAZDUHOPLOVU B 737 KOJI KREĆE U VOŽENJE SA POZICIJE 5 DO RULNE STAZE „B“.',
        textEn:
          'FOLLOW ME, TOWER, HOLD THE A320 ABEAM STAND 6, GIVING WAY TO B737 DEPARTING STAND 5 TOWARD TAXIWAY “B”.',
      },
      {
        speaker: 'FOLLOW ME',
        speakerEn: 'FOLLOW ME',
        cueCg: 'KL traži da zadržiš avion zbog drugog koji kreće. Ponovi gdje čekaš i kome daješ put.',
        cueEn: 'ATC wants you to hold for another aircraft. Read back where you hold and to whom you give way.',
        text: 'U REDU, ČEKAMO NASPRAM PARKING POZICIJE 6 DAJEMO PUT B 737 ISPRED NAS.',
        textEn: 'ROGER, HOLDING ABEAM STAND 6, GIVING WAY TO B737 AHEAD.',
      },
    ],
  },
  {
    id: 'p_10_3_7',
    section: '10.3.7',
    titleCg: 'Prevlačenje vazduhoplova (GA1 → poz. 3)',
    titleEn: 'Aircraft Towing (GA1 → Stand 3)',
    contextCg: 'Najava OC prema tornju za prevlačenje vazduhoplova između GA i glavne platforme.',
    contextEn: 'OC notice to Tower for towing an aircraft from GA1 to Stand 3.',
    lines: [
      {
        speaker: 'OC',
        speakerEn: 'OC',
        cueCg: 'Ti si OC. Avion sa pozicije GA1 prevlačite na poziciju 3. Javi toranj.',
        cueEn: 'You are OC. An aircraft is being towed from GA1 to Stand 3. Inform the tower.',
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
    id: 'p_10_3_8',
    section: '10.3.8',
    titleCg: 'Koordinacija KL – FTO (patrola ograde)',
    titleEn: 'ATC – Security Patrol (FTO)',
    contextCg: 'FTO patrola čeka na platformi do poziva tornja prije prelaska rulne staze „A“.',
    contextEn: 'Security patrol holding on the apron until cleared to cross TWY “A”.',
    lines: [
      {
        speaker: 'FTO',
        speakerEn: 'Security (FTO)',
        cueCg: 'Patrola si FTO i stojite na „EB“. Treba vam obilazak ograde preko rulne staze „A“. Pozovi toranj.',
        cueEn: 'You are the FTO patrol at “EB”. You need to inspect the fence via TWY “A”. Call the tower.',
        text: 'TORANJ, PATROLA, NALAZIMO SE NA ULAZNO-IZLAZNOJ POZICIJI „EB“ TRAŽIM ODOBRENJE ZA OBILAZAK OGRADE PREKO RULNE STAZE „A“.',
        textEn:
          'TOWER, PATROL, AT ENTRY-EXIT POINT “EB”, REQUEST PERMISSION TO INSPECT PERIMETER FENCE VIA TAXIWAY “A”.',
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
        cueCg: 'KL još ne odobrava kretanje. Potvrdi gdje ostajete i šta čekate.',
        cueEn: 'ATC does not approve movement yet. Confirm where you stay and what you await.',
        text: 'U REDU, OSTAJEMO NA PLATFORMI I ČEKAMO ODOBRENJE.',
        textEn: 'ROGER, HOLDING ON THE APRON AND STANDING BY.',
      },
    ],
  },
  {
    id: 'p_10_3_9',
    section: '10.3.9',
    titleCg: 'Koordinacija KL – SRPIŽ (rastjerivanje ptica)',
    titleEn: 'ATC – Wildlife / Bird Control (SRPIŽ)',
    contextCg: 'Redovan obilazak PSS i intervencija kod praga 32 (PAPI svjetla, slijetanje za 10 min).',
    contextEn: 'Routine runway wildlife sweep and bird dispersal near threshold 32 (PAPI, arrival in 10 min).',
    lines: [
      {
        speaker: 'SRPIŽ',
        speakerEn: 'Wildlife (SRPIŽ)',
        cueCg: 'Služba za rastjerivanje ptica si i treba ti PSS radi redovnog obilaska. Pozovi toranj.',
        cueEn: 'You are bird control and need the runway for a routine patrol. Call the tower.',
        text: 'TORANJ, SLUŽBA ZA RASTJERIVANJE PTICA, DOZVOLITE IZLAZAK NA PSS U CILJU REDOVNOG OBILASKA.',
        textEn: 'TOWER, BIRD CONTROL, REQUEST RUNWAY ENTRY FOR ROUTINE INSPECTION.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'SRPIŽ, TORANJ, ODOBREN OBILAZAK PSS JAVITE NAPUŠTANJE.',
        textEn: 'BIRD CONTROL, TOWER, CLEARED FOR RUNWAY INSPECTION, REPORT VACATED.',
      },
      {
        speaker: 'SRPIŽ',
        speakerEn: 'Wildlife (SRPIŽ)',
        cueCg: 'KL ti je dao odobrenje. Ponovi ga (readback).',
        cueEn: 'ATC has approved. Read it back.',
        text: 'U REDU, ODOBREN IZLAZAK NA PSS.',
        textEn: 'ROGER, CLEARED ONTO RUNWAY.',
      },
      {
        speaker: 'SRPIŽ',
        speakerEn: 'Wildlife (SRPIŽ)',
        cueCg: 'Na pragu 32 vidiš ptice. Javi to KL i reci šta ćeš javiti kasnije.',
        cueEn: 'You see birds at threshold 32. Report it and say what you will report later.',
        text: 'TORANJ, PRIMJEĆENO PRISUSTVO PTICA NA PRAGU 32, JAVIĆEMO KAD BUDEMO RASTJERALI PTICE.',
        textEn: 'TOWER, BIRDS SIGHTED AT THRESHOLD 32, WILL REPORT WHEN DISPERSED.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'U REDU, PREDVIĐENO VRIJEME PRVOG SLIJETANJA JE ZA 10 MIN. JAVITE KAD BUDETE NAPUSTILI PSS I KADA BUDETE NA SIGURNOM ODSTOJANJU OD PSS.',
        textEn:
          'ROGER, FIRST ARRIVAL ESTIMATED IN 10 MINUTES. REPORT WHEN RUNWAY VACATED AND CLEAR AT A SAFE DISTANCE.',
      },
      {
        speaker: 'SRPIŽ',
        speakerEn: 'Wildlife (SRPIŽ)',
        cueCg: 'Avion slijeće za 10 minuta. Potvrdi šta ćeš javiti i gdje ćeš se zadržati.',
        cueEn: 'An aircraft lands in 10 minutes. Confirm what you will report and where you will hold.',
        text: 'U REDU, JAVIĆEMO NAPUŠTANJE PSS I ZADRŽAĆEMO SE KOD PAPI SVJETALA NA PRAGU 32 NA SIGURNOM ODSTOJANJU OD PSS.',
        textEn:
          'ROGER, WILL REPORT VACATED AND HOLD BY PAPI LIGHTS AT THRESHOLD 32 AT A SAFE DISTANCE.',
      },
      {
        speaker: 'KL',
        speakerEn: 'ATC Tower',
        text: 'U REDU, ODOBRENO. JAVITE NAPUŠTANJE PSS I BUDITE NA SLUŠANJU.',
        textEn: 'ROGER, APPROVED. REPORT RUNWAY VACATED AND MAINTAIN LISTENING WATCH.',
      },
      {
        speaker: 'SRPIŽ',
        speakerEn: 'Wildlife (SRPIŽ)',
        cueCg: 'KL traži da ostaneš na vezi. Potvrdi.',
        cueEn: 'ATC wants you to stay on frequency. Confirm.',
        text: 'U REDU, BIĆEMO NA SLUŠANJU.',
        textEn: 'ROGER, MAINTAINING LISTENING WATCH.',
      },
    ],
  },
];

export const SMATSA_PHONE_DIRECTORY: { name: string; phone: string; ext: string }[] = !SHOW_CONTACTS ? [] : [
  { name: 'Šef smjene Operativni centar (OC)', phone: '670 975', ext: '975' },
  { name: 'AKL Toranj — Šef smjene', phone: '670 981 / 020 414 052', ext: '981' },
  { name: 'AKL ARO', phone: '670 983', ext: '983' },
  { name: 'AKL tehnika', phone: '670 982', ext: '982' },
  { name: 'AKL MET biro Tivat', phone: '670 984 / 020 414 071', ext: '984' },
  { name: 'Vatrogasnica (VSS)', phone: '670 920 / 673 826', ext: '920' },
  { name: 'Šef smjene P/O', phone: '670 934', ext: '934' },
  { name: 'Električari (Tehnička služba)', phone: '670 944', ext: '944' },
  { name: 'Šef FTO (Obezbjeđenje)', phone: '670 912', ext: '912' },
  { name: 'Ambulanta', phone: '670 923', ext: '923' },
  { name: 'Portir', phone: '670 911', ext: '911' },
  { name: 'Policija', phone: '670 951 / 660 125', ext: '951' },
  { name: 'Jugopetrol — avio servis', phone: '670 325 / 670 045', ext: '—' },
  { name: 'Načelnik AKL', phone: '020 414 051', ext: '—' },
];

export const SMATSA_CRITICAL_EVENTS = [
  { eventCg: 'Magla / smanjenje vidljivosti', eventEn: 'Fog / Low Visibility', capacity: 'ARR 0–6 · DEP 0–7' },
  { eventCg: 'Obilne padavine / oluja (CB)', eventEn: 'Heavy Rain / Thunderstorm (CB)', capacity: 'ARR 0–6 · DEP 0–7' },
  { eventCg: 'Poplava dijela ili čitave PSS', eventEn: 'RWY Flooding', capacity: '0' },
  { eventCg: 'Snijeg, led i bljuzgavica na PSS/rulnim', eventEn: 'Snow, Ice & Slush', capacity: '0' },
  { eventCg: 'Otkaz radiotelefonije', eventEn: 'Radio Communication Failure', capacity: '0' },
  { eventCg: 'Nesreća vazduhoplova na aerodromu', eventEn: 'Aircraft Accident at Airport', capacity: '0' },
  { eventCg: 'Zatvaranje vazdušnog prostora', eventEn: 'Airspace Closure', capacity: '0' },
  { eventCg: 'Bočni vjetar / vulkanska aktivnost', eventEn: 'Crosswind / Volcanic Activity', capacity: 'ARR 0–6 · DEP 0–7' },
  { eventCg: 'Radovi / održavanje rasvjete / teh. kvar', eventEn: 'Works / Lighting / Tech Failure', capacity: 'ARR 0–6 · DEP 0–7' },
  { eventCg: 'Nezakonito ometanje / evakuacija terminala', eventEn: 'Security Alert / Terminal Evac.', capacity: 'ARR 0–6 · DEP 0–7' },
];

export const SMATSA_ABBREVIATIONS = [
  { abbr: 'AKL', cg: 'Aerodromska kontrola letenja', en: 'Aerodrome control tower' },
  { abbr: 'ADI / TWR', cg: 'Aerodromski kontrolor letenja', en: 'Aerodrome traffic control officer' },
  { abbr: 'APP', cg: 'Prilazni kontrolor letenja', en: 'Approach control officer' },
  { abbr: 'EXE / PC', cg: 'Izvršni / Pripremni KL', en: 'Executive / Planning controller' },
  { abbr: 'OC', cg: 'Operativni centar AD Tivat', en: 'Operations Center' },
  { abbr: 'FTO', cg: 'Fizičko-tehničko obezbjeđenje', en: 'Security / Guard patrol' },
  { abbr: 'SVS / VSS', cg: 'Vatrogasno-spasilačka služba', en: 'Fire & Rescue Service' },
  { abbr: 'SRPIŽ', cg: 'Služba za rastjerivanje ptica i životinja', en: 'Wildlife / Bird control' },
  { abbr: 'SSO', cg: 'Sistem svjetlosnog obilježavanja', en: 'Aeronautical ground lighting' },
  { abbr: 'DES', cg: 'Dežurni elektro-službe', en: 'Duty electricians' },
  { abbr: 'SPV', cg: 'Kontrolor opsluživanja (supervajzer)', en: 'Turnaround supervisor' },
  { abbr: 'RVR', cg: 'Vidljivost duž poletno-sletne staze', en: 'Runway Visual Range' },
  { abbr: 'ATFM', cg: 'Upravljanje protokom saobraćaja', en: 'Air Traffic Flow Management' },
  { abbr: 'SAWAS', cg: 'Objedinjeni prikaz meteo podataka', en: 'Integrated meteorological display' },
];

export interface ExtendedGuideSection extends Omit<GuideSection, 'category'> {
  category: GuideSection['category'] | 'akl';
}

export const SMATSA_GUIDE_SECTIONS_CG: ExtendedGuideSection[] = [
  {
    id: 'akl_zones_ea_eb',
    category: 'akl',
    title: 'AKL Sporazum: Nadležnosti i pozicije „EA“ / „EB“',
    summary: 'Jasna granica odgovornosti između AKL (SMATSA) i AD Tivat (poglavlja 1–3, str. 10).',
    highlight: 'Ulazak na PSS i rulne staze „A“ i „B“ isključivo uz odobrenje KL na kanalu 1.',
    details: [
      'Prostor nadležnosti AKL obuhvata: PSS (poletno-sletnu stazu), rulne staze „A“ i „B“, osnovnu stazu i patrolni put ispred praga 14 PSS-a.',
      'Prostor nadležnosti AD Tivat obuhvata: glavnu platformu, platformu generalne avijacije (sa pripadajućim rulnim stazama), servisne saobraćajnice i patrolni put duž ograde (osim ispred praga 14).',
      'Ulazno-izlazne pozicije „EA“ i „EB“ nalaze se na granici platforme i rulne staze za pristup parking pozicijama, naspram rulnih staza „A“ i „B“ (član 4, Prilog 1). To nijesu parking pozicije. Vozila tu ili na sigurnoj udaljenosti od manevarskih površina čekaju odobrenje KL.',
      'Primopredaja odgovornosti nad vazduhoplovima vrši se na zajedničkoj granici — rulnim stazama „A“ i „B“.',
    ],
  },
  {
    id: 'akl_radio_failure',
    category: 'akl',
    title: 'Režim kretanja i otkaz radio-veze (kanal 1)',
    summary: 'Obaveze vozila/lica, čuvanje snimaka 30 dana i postupci pri otkazu radija (poglavlja 4 i 5.2).',
    highlight: 'Audio zapisi komunikacije na kanalu 1 i fiksnim telefonima čuvaju se 30 dana.',
    details: [
      'Sva vozila koja ulaze u zonu AKL moraju imati dvosmjernu radio-stanicu (kanal 1), rotaciono svjetlo i ažurnu kartu zona nadležnosti u kabini (ili biti u pratnji takvog vozila).',
      'Svi pješaci na platformi i u zoni AKL moraju nositi uočljivu upozoravajuću odjeću ili prsluk sa retro-reflektujućim površinama.',
      'Otkaz radija u vozilu (vozač svjestan): odmah ukloniti vozilo na najbližu zelenu površinu na sigurno odstojanje od PSS, javiti telefonom pretpostavljenima (oni odmah javljaju OC i KL) i čekati uputstvo OC.',
      'Otkaz radija u vozilu (vozač nesvjestan): KL preko OC šalje drugo vozilo po njega i odmah obustavlja/zaustavlja kretanje vazduhoplova dok se lice/vozilo ne ukloni.',
      'Otkaz radija na tornju: šef smjene AKL javlja OC telefonom spisak vozila u zoni; KL suspenduje sva polijetanja, slijetanja i voženja; OC preko kanala 1 nalaže svim vozilima da napuste zonu i potvrđuje kad izađu.',
    ],
  },
  {
    id: 'akl_oc_coord',
    category: 'akl',
    title: 'Koordinacija AKL – OC (dolazak, odlazak, GA1–GA6)',
    summary: 'Najava letova 20–30 min prije slijetanja, zabrana startovanja sa GA1–GA6 i helikopteri (član 5.3).',
    highlight: 'Izmjena vremena slijetanja veća od 5 minuta mora se javiti dispečeru OC.',
    details: [
      'OC svakodnevno za naredni dan šalje preliminarni red letenja na akltv.aro@smatsa.rs i dnevni plan parkiranja na akltv.twr@smatsa.rs.',
      'KL pojedinačno najavljuje letove OC-u na kanalu 1 po mogućnosti 20–30 min prije slijetanja. Ako su sve pozicije zauzete, OC javlja KL procijenjeno vrijeme oslobađanja.',
      'Na pozicijama GA1 do GA6 nije dozvoljeno startovanje motora zbog izduvnog mlaza na magistralnoj saobraćajnici — avion se preparkirava ili izvlači avio-traktorom na rulnu stazu.',
      'Na aerodromu Tivat ne postoje TLOF/FATO; helikopteri se kreću iznad rulnih staza po instrukciji KL, a zabranjeno je nadlijetanje objekata i parkiranih vazduhoplova.',
    ],
  },
  {
    id: 'akl_sawas_meteo',
    category: 'akl',
    title: 'NOTAM i meteorološka upozorenja (SAWAS)',
    summary: 'Kritični meteo pragovi, TS 8 km / VCTS 16 km i rezervni kontakt (član 5.3.3–5.3.4).',
    highlight: 'Upozorenje za jak prizemni vjetar i udare izdaje se iznad 35 čvorova (35 kts).',
    details: [
      'Sistem SAWAS u prostoriji OC prikazuje METAR, METAR AUTO, TAF i upozorenja za aerodrom na engleskom jeziku (telefonom se prenose na crnogorskom).',
      'Kriterijumi upozorenja: grmljavina, grad, snijeg, poledica, mraz, vjetar/udari > 35 kts, temperatura > 35 °C ili < 0 °C, vulkanski pepeo i otrovne materije.',
      'Grmljavina na SAWAS prikazu: TS = grmljavinski oblaci unutar poluprečnika 8 km; VCTS = grmljavinski oblaci na rastojanju od 8 do 16 km.',
      SHOW_CONTACTS
        ? 'U slučaju otkaza SAWAS-a, MET informacije se dostavljaju telefonom +382 32 670 975 (lokal 975) ili na dispatch.tivat@apm.co.me.'
        : 'U slučaju otkaza SAWAS-a, MET informacije se dostavljaju telefonom ili e-mailom, preko OC.',
    ],
  },
  {
    id: 'akl_follow_me',
    category: 'akl',
    title: 'Koordinacija KL – Vozilo „Follow Me“',
    summary: 'Čekanje na TWY „A“ ili „B“ zavisno od piste u upotrebi, odlazak i prevlačenje (član 5.5).',
    highlight: 'Kada je u upotrebi PSS 32, „Follow Me“ čeka na rulnoj stazi „A“ (obrnuto za PSS 14).',
    details: [
      'U dolasku: kada je staza 32 u upotrebi, „Follow Me“ čeka na TWY „A“ kako bi „B“ ostala slobodna za odlaske. Kada je u upotrebi staza 14, čeka na TWY „B“.',
      'U odlasku: po zahtjevu posade za startovanje, KL javlja „Follow Me“ tip i poziciju. KL ne izdaje odobrenje za voženje dok ne dobije potvrdu da je putanja sigurna.',
      'Prevlačenje vazduhoplova obavlja se uz pratnju „Follow Me“ vozila i obaveznu prijavu početne, odredišne pozicije i završetka prevlačenja.',
      'Kod kvara „Follow Me“ vozila, vozač odmah obavještava KL radi prenosa uputstava posadi.',
    ],
  },
  {
    id: 'akl_services',
    category: 'akl',
    title: 'VSS, SRPIŽ, Električari (GRF), FTO i kosači',
    summary: 'Koordinacija interventnih i tehničkih službi sa tornjem (članovi 5.6–5.11).',
    highlight: 'Električari obavljaju 2 redovna pregleda dnevno: prije otvaranja i između 13–15 h.',
    details: [
      'VSS (vatrogasci): u slučaju prinudnog slijetanja KL javlja uzrok, tip, ETA, broj putnika/posade, PSS i količinu goriva (plus UN broj/klasu ako ima opasnih materija). Hitna vozila imaju apsolutni prioritet.',
      'SRPIŽ (ptice/životinje): na kanalu 1 vrši obilazak PSS, rastjeruje ptice i javlja napuštanje. Ako mjere nisu efikasne, odmah obavještava KL.',
      SHOW_CONTACTS
        ? 'Tehnička služba / Električari: 2 redovna pregleda dnevno (prije otvaranja i 13–15 h) + vanredni pregledi. Izvještaj (Obrazac br. 1 / GRF) šalje se preko www.pistamatic.com (rezerva: pistamatic@apm.co.me ili papirno u ARO).'
        : 'Tehnička služba / Električari: 2 redovna pregleda dnevno (prije otvaranja i 13–15 h) + vanredni pregledi. Izvještaj (Obrazac br. 1 / GRF) šalje se preko www.pistamatic.com (rezerva: e-mail ili papirno u ARO).',
      'FTO patrola i kosači traže dozvolu KL na kanalu 1 prije prelaska/ulaska u zonu AKL i javljaju tačnu poziciju po kodiranoj karti (Prilog 3).',
    ],
  },
  {
    id: 'akl_special_ops',
    category: 'akl',
    title: 'Posebni postupci: NATO, PAPI 32/14 i otvorenost',
    summary: 'Presretački avioni, režim rada PAPI svjetala, radno vrijeme i ATFM (članovi 6–9).',
    highlight: 'PAPI 32/14 uključuje se 30 min prije slijetanja i gasi 15 min poslije slijetanja.',
    details: [
      'Naoružani NATO presretač u nuždi se upućuje na sjeverozapadni dio platforme (pozicija 7) ili proširenje kod praga 32; nenaoružani u koordinaciji sa OC do dolaska VCG.',
      'PAPI 32/14: preporučeni rad na 3. stepenu intenziteta; na zahtjev posade ili u smanjenoj vidljivosti stepen 4 i 5.',
      'Otvorenost aerodroma: rad AKL počinje najkasnije 15 min prije otvaranja (ne prije 05:00 LMT). Za ranije otvaranje zahtjev ide 4 dana ranije (72 h obavještenje AKL), najranije SR-30 min (ne prije 05:15 LMT). Produženje najkasnije do SS+30 min.',
      'Opšta frazeologija (10.1): svi učesnici se moraju predstaviti, potvrditi prijem bitnih djelova i obavezno ponoviti svako odobrenje za kretanje (READBACK).',
    ],
  },
];

export const SMATSA_GUIDE_SECTIONS_EN: ExtendedGuideSection[] = [
  {
    id: 'akl_zones_ea_eb',
    category: 'akl',
    title: 'ATC Agreement: Zones & Entry-Exit Points “EA” / “EB”',
    summary: 'Clear boundary of responsibility between Tivat ATC (SMATSA) and AD Tivat (Ch. 1–3, p. 10).',
    highlight: 'Entry onto RWY and TWY “A” / “B” requires Tower clearance on Channel 1.',
    details: [
      'ATC (AKL) jurisdiction covers: the runway (RWY), taxiways “A” and “B”, the runway strip, and the perimeter patrol road ahead of threshold 14.',
      'AD Tivat jurisdiction covers: the main apron, GA apron (including stand taxilanes), service roads, and the perimeter patrol road (except ahead of threshold 14).',
      'Holding points “EA” and “EB” mark the boundary between apron taxilanes and TWY “A” / “B”. Vehicles hold there before requesting entry clearance from ATC.',
      'Handover of aircraft responsibility occurs at the shared boundary on taxiways “A” and “B”.',
    ],
  },
  {
    id: 'akl_radio_failure',
    category: 'akl',
    title: 'Movement Regime & Radio Failure (Channel 1)',
    summary: 'Vehicle/pedestrian rules, 30-day voice recordings, and radio-loss procedures (Ch. 4 & 5.2).',
    highlight: 'All Channel 1 radio and landline coordination recordings are retained for 30 days.',
    details: [
      'Every vehicle entering ATC jurisdiction needs two-way radio (Channel 1), a rotating beacon, and an up-to-date zone chart inside the cab (or escort by such a vehicle).',
      'All pedestrians on the apron and in ATC areas must wear high-visibility clothing or reflective safety vests.',
      'Vehicle radio failure (driver aware): immediately move onto the nearest grass area at a safe distance from RWY, phone supervisors (who notify OC and ATC), and follow OC instructions.',
      'Vehicle radio failure (driver unaware): ATC sends an escort vehicle via OC and halts all aircraft using the maneuvering area until the vehicle is clear.',
      'Tower radio failure: ATC shift supervisor phones OC with the list of vehicles inside the zone; ATC suspends all movements; OC directs all vehicles out on Channel 1 and confirms clearance.',
    ],
  },
  {
    id: 'akl_oc_coord',
    category: 'akl',
    title: 'ATC – OC Coordination (Arrivals, Departures, GA1–GA6)',
    summary: '20–30 min arrival notice, GA1–GA6 start-up ban, and helicopter ops (Ch. 5.3).',
    highlight: 'Any ETA shift greater than 5 minutes must be reported to the OC dispatcher.',
    details: [
      'OC submits the preliminary daily flight schedule to akltv.aro@smatsa.rs and the daily parking plan to akltv.twr@smatsa.rs.',
      'ATC notifies OC of each arrival on Channel 1 ideally 20–30 minutes before landing. If all stands are full, OC gives an estimated stand-release time.',
      'Engine start-up is prohibited on stands GA1–GA6 due to blast on the main road behind them — aircraft must be repositioned or towed onto the taxiway.',
      'Tivat has no TLOF/FATO; helicopters air-taxi strictly along taxiways per ATC clearance and must never overfly buildings or parked aircraft.',
    ],
  },
  {
    id: 'akl_sawas_meteo',
    category: 'akl',
    title: 'NOTAM & SAWAS Weather Warnings',
    summary: 'Critical weather alert thresholds, TS 8 km / VCTS 16 km, and backup contact (Ch. 5.3.3–5.3.4).',
    highlight: 'Strong surface wind / gust warnings are issued above 35 knots (35 kts).',
    details: [
      'The SAWAS display in OC provides METAR, METAR AUTO, TAF, and aerodrome warnings in plain English (verbal phone warnings in Montenegrin).',
      'Warning triggers: thunderstorms, hail, snow, icing, frost, wind/gusts > 35 kts, temperature > 35 °C or < 0 °C, volcanic ash, and toxic clouds.',
      'Thunderstorm range on SAWAS: TS = within an 8 km radius; VCTS = 8 to 16 km from the airport.',
      SHOW_CONTACTS
        ? 'If SAWAS fails, meteorological info is provided via +382 32 670 975 (ext. 975) or dispatch.tivat@apm.co.me.'
        : 'If SAWAS fails, meteorological info is provided by phone or e-mail, through OC.',
    ],
  },
  {
    id: 'akl_follow_me',
    category: 'akl',
    title: 'ATC – FOLLOW ME Vehicle Coordination',
    summary: 'Holding at TWY “A” or “B” by active runway, departure checks, and towing (Ch. 5.5).',
    highlight: 'When RWY 32 is active, FOLLOW ME holds on TWY “A” (vice versa for RWY 14).',
    details: [
      'On arrival: with RWY 32 active, FOLLOW ME waits on TWY “A” so “B” stays clear for departures. With RWY 14 active, it waits on TWY “B”.',
      'On departure: upon engine start request, ATC notifies FOLLOW ME of type and stand. ATC will not issue taxi clearance until FOLLOW ME confirms a clear path.',
      'Towing moves require FOLLOW ME escort with origin, destination, and completion reported to ATC.',
      'If FOLLOW ME breaks down, the driver must notify ATC immediately so the crew receives alternate parking guidance.',
    ],
  },
  {
    id: 'akl_services',
    category: 'akl',
    title: 'Fire (VSS), Wildlife (SRPIŽ), Electricians (GRF) & FTO',
    summary: 'Emergency and airside support coordination with Tivat Tower (Ch. 5.6–5.11).',
    highlight: 'Electricians run 2 daily inspections: before opening and between 13:00–15:00.',
    details: [
      'Fire & Rescue (VSS): for forced landings ATC relays cause, aircraft type, ETA, souls on board, active RWY, and fuel (plus HAZMAT UN number/class). Emergency vehicles have top priority.',
      'Wildlife control (SRPIŽ): sweeps RWY on Channel 1, disperses birds, and reports vacated. Ineffective measures must be reported immediately.',
      SHOW_CONTACTS
        ? 'Electricians: 2 daily inspections (pre-opening and 13:00–15:00) plus ad-hoc checks. Form 1 (GRF) is submitted via www.pistamatic.com (backup: pistamatic@apm.co.me or paper at ARO).'
        : 'Electricians: 2 daily inspections (pre-opening and 13:00–15:00) plus ad-hoc checks. Form 1 (GRF) is submitted via www.pistamatic.com (backup: e-mail or paper at ARO).',
      'Security patrol (FTO) and mowers request ATC clearance on Channel 1 before entering ATC areas and report coordinates via the Coded Grid Map (Annex 3).',
    ],
  },
  {
    id: 'akl_special_ops',
    category: 'akl',
    title: 'Special Ops: NATO, PAPI 32/14 & Opening Hours',
    summary: 'Interceptor parking, PAPI lighting schedule, airport hours, and ATFM (Ch. 6–9).',
    highlight: 'PAPI 32/14 turns on 30 min prior to landing and off 15 min after landing.',
    details: [
      'Armed NATO interceptors diverting in emergency are directed to Stand 7 (NW apron) or threshold 32 pad; unarmed ones are parked in coordination with OC until military liaison arrives.',
      'PAPI 32/14 operates at intensity step 3 by default; steps 4 and 5 are used on pilot request or in low visibility.',
      'Opening hours: ATC starts max 15 min before opening (not earlier than 05:00 LMT). Early openings require 4-day operator notice (72 h notice to ATC), no earlier than SR-30 min (05:15 LMT). Extensions up to SS+30 min.',
      'General phraseology (10.1): every caller must identify themselves, confirm key details, and perform mandatory READBACK of every movement clearance.',
    ],
  },
];

export const SMATSA_QUIZ_QUESTIONS_CG: QuizQuestion[] = [
  {
    id: 'q_akl_1',
    question: 'Na kom radio-kanalu se odvija dvosmjerna komunikacija vozila sa Kontrolom letenja (AKL Tivat)?',
    options: ['Kanal 1', 'Kanal 2', 'Kanal 5', 'Mobilni telefon je primarni'],
    correctIndex: 0,
    explanation: 'Prema Sporazumu o koordinaciji (član 4 i 5.2), sva zvanična komunikacija sa KL odvija se na kanalu 1, a snimci se čuvaju 30 dana.',
  },
  {
    id: 'q_akl_2',
    question: 'Gdje vozila čekaju prije traženja odobrenja KL za ulazak u prostor nadležnosti AKL?',
    options: ['Na servisnoj cesti ispred pozicije 2', 'Na ulazno-izlaznim pozicijama „EA“ i „EB“', 'Kod glavnog ulaza u terminal', 'Bilo gdje na glavnoj platformi'],
    correctIndex: 1,
    explanation: '„EA“ i „EB“ su ulazno-izlazne pozicije naspram rulnih staza „A“ i „B“, a ne parking pozicije. Po članu 4 vozilo može čekati i na sigurnoj udaljenosti od manevarskih površina.',
  },
  {
    id: 'q_akl_3',
    question: 'Kada je staza 32 u upotrebi, na kojoj rulnoj stazi vozilo „Follow Me“ po pravilu čeka vazduhoplov u dolasku?',
    options: ['Na rulnoj stazi „B“', 'Na rulnoj stazi „A“', 'Na poziciji 7', 'Na pragu 32'],
    correctIndex: 1,
    explanation: 'Kada je PSS 32 u upotrebi, „Follow Me“ čeka na TWY „A“ kako bi „B“ ostala slobodna za odlaske (i obrnuto za PSS 14).',
  },
  {
    id: 'q_akl_4',
    question: 'Šta mora uraditi vozač vozila koji postane svjestan otkaza radio-stanice u zoni AKL?',
    options: [
      'Nastaviti vožnju do kraja zadatka',
      'Ostaviti vozilo nasred rulne staze',
      'Odmah ukloniti vozilo na najbližu zelenu površinu na sigurno odstojanje od PSS i telefonom javiti pretpostavljenima (OC/KL)',
      'Upaliti sva svjetla i čekati na PSS',
    ],
    correctIndex: 2,
    explanation: 'Prema tački 5.2.1.1, vozač se odmah sklanja na zelenu površinu na sigurno odstojanje od PSS i javlja telefonom pretpostavljenima koji odmah obavještavaju OC i KL.',
  },
  {
    id: 'q_akl_5',
    question: 'Kada se, prema Sporazumu, najčešće obavljaju dva redovna dnevna pregleda operativnih površina od strane električara?',
    options: [
      'Samo uveče poslije zatvaranja',
      'Prije otvaranja aerodroma i između 13–15 h',
      'Jednom sedmično',
      'Samo po kiši',
    ],
    correctIndex: 1,
    explanation: 'Član 5.8.1 propisuje 2 redovna pregleda dnevno: prije otvaranja aerodroma i između 13–15 h, uz dostavljanje Obrasca br. 1 (GRF) u ARO.',
  },
  {
    id: 'q_akl_6',
    question: 'Šta predstavlja obavezno pravilo opšte frazeologije (tačka 10.1) za svako izdato odobrenje za kretanje?',
    options: [
      'Dovoljno je kratko kliknuti tasterom mikrofona',
      'Nije potrebno ponavljati poruku ako je signal dobar',
      'Svako odobrenje za kretanje mora biti ponovljeno (READBACK)',
      'Samo piloti rade READBACK, vozila ne',
    ],
    correctIndex: 2,
    explanation: 'Tačka 10.1 Sporazuma nalaže da se svi učesnici predstave, potvrde bitne djelove i obavezno ponove svako odobrenje za kretanje (READBACK).',
  },
];

export const SMATSA_QUIZ_QUESTIONS_EN: QuizQuestion[] = [
  {
    id: 'q_akl_1',
    question: 'Which radio channel is used for two-way communication between vehicles and Tivat ATC?',
    options: ['Channel 1', 'Channel 2', 'Channel 5', 'Mobile phone is primary'],
    correctIndex: 0,
    explanation: 'Per the Coordination Agreement (Ch. 4 & 5.2), official ground-to-tower communication uses Channel 1, recorded for 30 days.',
  },
  {
    id: 'q_akl_2',
    question: 'Where must vehicles hold before requesting ATC clearance to enter the maneuvering area?',
    options: ['On the service road ahead of Stand 2', 'At entry-exit holding points “EA” and “EB”', 'At the main terminal entrance', 'Anywhere on the main apron'],
    correctIndex: 1,
    explanation: 'Points “EA” and “EB” lie at the boundary between the apron taxilane and taxiways “A” and “B”.',
  },
  {
    id: 'q_akl_3',
    question: 'When Runway 32 is active, which taxiway does FOLLOW ME normally wait on for arriving aircraft?',
    options: ['Taxiway “B”', 'Taxiway “A”', 'Stand 7', 'Threshold 32'],
    correctIndex: 1,
    explanation: 'With RWY 32 in use, FOLLOW ME holds on TWY “A” so TWY “B” remains clear for departures (and vice versa for RWY 14).',
  },
  {
    id: 'q_akl_4',
    question: 'What must a driver do upon realizing their vehicle radio has failed inside ATC jurisdiction?',
    options: [
      'Continue driving until the task is complete',
      'Leave the vehicle on the taxiway',
      'Immediately move to the nearest grass area clear of the runway and phone supervisors (who alert OC & ATC)',
      'Flash headlights and stop on the runway',
    ],
    correctIndex: 2,
    explanation: 'Under 5.2.1.1, drivers immediately vacate onto the grass at a safe distance from RWY and phone supervisors to alert OC and ATC.',
  },
  {
    id: 'q_akl_5',
    question: 'When do duty electricians perform the two routine daily inspections of maneuvering surfaces?',
    options: [
      'Only at night after closing',
      'Before airport opening and between 13:00–15:00',
      'Once a week',
      'Only during rain',
    ],
    correctIndex: 1,
    explanation: 'Section 5.8.1 mandates 2 daily inspections (pre-opening and 13:00–15:00) with Form 1 (GRF) submitted to ARO.',
  },
  {
    id: 'q_akl_6',
    question: 'What is mandatory under general phraseology rules (10.1) for every movement clearance issued?',
    options: [
      'A single mic click is enough',
      'No confirmation needed when audio is clear',
      'Every movement clearance must be repeated back (READBACK)',
      'Only pilots perform readback, vehicles do not',
    ],
    correctIndex: 2,
    explanation: 'Section 10.1 requires every participant to identify themselves, confirm key details, and perform mandatory READBACK of every movement clearance.',
  },
];

export function getSmatsaGuideSections(lang: AppLang): ExtendedGuideSection[] {
  return lang === 'en' ? SMATSA_GUIDE_SECTIONS_EN : SMATSA_GUIDE_SECTIONS_CG;
}

export function getSmatsaQuizQuestions(lang: AppLang): QuizQuestion[] {
  return lang === 'en' ? SMATSA_QUIZ_QUESTIONS_EN : SMATSA_QUIZ_QUESTIONS_CG;
}

export interface RadioExample extends PhraseologyExample {
  service: 'vozilo' | 'followme' | 'oc' | 'fto' | 'srpiz';
}

/** Doslovne poruke iz Sporazuma za Brzi vodič: jedan izvor, bez prepisivanja. */
export function agreementLines(exampleId: string, indexes?: number[]): PhraseologyLine[] {
  const ex = SMATSA_PHRASEOLOGY.find((e) => e.id === exampleId);
  if (!ex) throw new Error(`Nepoznat primjer frazeologije: ${exampleId}`);
  return indexes ? indexes.map((i) => ex.lines[i]) : ex.lines;
}

const SERVICE: Record<string, RadioExample['service']> = {
  'FOLLOW ME': 'followme', OC: 'oc', FTO: 'fto', 'SRPIŽ': 'srpiz', VOZILO: 'vozilo',
};
export const RADIO_EXAMPLES: RadioExample[] = SMATSA_PHRASEOLOGY.map((e) => ({
  ...e,
  service: SERVICE[e.lines.find((l) => l.speaker !== 'KL')!.speaker],
}));
