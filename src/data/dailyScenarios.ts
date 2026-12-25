import type { AppLang } from '../utils/progressStore';

export interface DailyScenarioLocale {
  title: string;
  conditionLabel: string;
  situation: string;
  question: string;
  options: [string, string, string, string];
  explanation: string;
}

export interface DailyScenario {
  id: string;
  category: 'PRO.' | 'PRO.03.07' | 'LYTV HS1' | 'FOD' | 'AKL / SMATSA';
  difficulty: 'standard' | 'critical';
  basePoints: number;
  relatedMissionId: string;
  correctIndex: number;
  cg: DailyScenarioLocale;
  en: DailyScenarioLocale;
}

export const DAILY_SCENARIOS: DailyScenario[] = [
  {
    id: 'ds_hs1_clearance',
    category: 'LYTV HS1',
    difficulty: 'critical',
    basePoints: 75,
    relatedMissionId: 'hs1_hotspot',
    correctIndex: 1,
    cg: {
      title: 'Hot Spot HS1 — Prelazak granice AKL',
      conditionLabel: 'Pojačan saobraćaj · TWY B',
      situation:
        'Vazduhoplov sa GA platforme traži izlazak preko rulne staze B prema RWY 14/32 dok A320 prilazi po glavnoj rulnoj stazi prema poziciji 2.',
      question: 'Ko daje odobrenje za ulazak na TWY B unutar Hot Spot HS1 zone?',
      options: [
        'Operativni centar (OC) samostalno bez tornja',
        'AKL Tivat / Kontrolor letenja (KL) na 118.000 MHz',
        'Vozač FOLLOW ME vozila preko kanala 2',
        'Nije potrebno odobrenje ako je vidljivost dobra',
      ],
      explanation:
        'Prema AD 2 LYTV 02.1-1 i PRO., TWY B i RWY 14/32 spadaju u prostor nadležnosti AKL Tivat. Ulazak u Hot Spot HS1 zahtijeva obavezno odobrenje KL na 118.000 MHz i maksimalan oprez svih učesnika.',
    },
    en: {
      title: 'Hot Spot HS1 — Crossing the ATC Boundary',
      conditionLabel: 'Peak Traffic · TWY B',
      situation:
        'An aircraft from the GA apron requests taxiing via TWY B toward RWY 14/32 while an A320 approaches Stand 2 along the main stand taxilane.',
      question: 'Who authorizes entry onto TWY B inside the Hot Spot HS1 junction?',
      options: [
        'Operations Center (OC) alone without the tower',
        'Tivat ATC / Tower Controller (KL) on 118.000 MHz',
        'FOLLOW ME driver via ground channel 2',
        'No clearance is needed during clear visibility',
      ],
      explanation:
        'Per AD 2 LYTV 02.1-1 and PRO., TWY B and RWY 14/32 are under Tivat ATC responsibility. Entering Hot Spot HS1 requires explicit Tower clearance on 118.000 MHz and heightened vigilance.',
    },
  },
  {
    id: 'ds_cat_c_sep',
    category: 'PRO.',
    difficulty: 'standard',
    basePoints: 50,
    relatedMissionId: 'departure_obstacle',
    correctIndex: 2,
    cg: {
      title: 'Cisterna djelimično na rulnoj stazi',
      conditionLabel: 'A320 · Odlazak sa poz. 6 ka B',
      situation:
        'Na zahtjev KL, vozač FOLLOW ME procjenjuje da cisterna kod pozicije 3 zauzima manji dio rulne staze, ali A320 može proći uz bočno razdvajanje od 4,5 m.',
      question: 'Koji je pravilan postupak vozača FOLLOW ME?',
      options: [
        'Odmah odobriti voženje iz kabine FOLLOW ME vozila',
        'Zaustaviti sve operacije na 30 minuta bez javljanja KL',
        'Pozvati parkera-signalistu da fizički stane pored cisterne i obezbijedi prolaz, zatim javiti KL',
        'Naložiti posadi da ubrza pored cisterne',
      ],
      explanation:
        'Prema PRO. §5.2.1, kada je za vazduhoplov kategorije C moguće razdvajanje od 4,5 m, vozač FOLLOW ME mora obezbijediti fizičko prisustvo parkera-signaliste pored vozila. Navođenje iz vozila nije dozvoljeno.',
    },
    en: {
      title: 'Fuel Tanker Partially on the Taxilane',
      conditionLabel: 'A320 · Departing Stand 6 to B',
      situation:
        'When queried by ATC, the FOLLOW ME driver assesses that a fuel tanker at Stand 3 occupies a small edge of the taxilane, leaving 4.5 m lateral separation for an A320.',
      question: 'What is the correct procedure for the FOLLOW ME driver?',
      options: [
        'Immediately clear taxiing from inside the FOLLOW ME cab',
        'Suspend all apron operations for 30 minutes without informing ATC',
        'Position a wing-walker beside the tanker to guide the aircraft safely, then confirm to ATC',
        'Instruct the crew to speed up past the tanker',
      ],
      explanation:
        'Under PRO. §5.2.1, when 4.5 m clearance exists for Code C aircraft, a wing-walker must physically stand beside the vehicle to guide safe passage. Marshalling from inside a vehicle is prohibited.',
    },
  },
  {
    id: 'ds_catering_block',
    category: 'PRO.',
    difficulty: 'standard',
    basePoints: 50,
    relatedMissionId: 'departure_obstacle',
    correctIndex: 0,
    cg: {
      title: 'Ketering blokira rulnu stazu',
      conditionLabel: 'Odlazak · Procijenjeno 5–7 min',
      situation:
        'Vozilo keteringa kod pozicije 3 značajno zauzima rulnu stazu tako da vazduhoplov ne može sigurno proći pored njega.',
      question: 'Šta FOLLOW ME mora prenijeti kontroloru letenja (KL)?',
      options: [
        'Da voženje nije moguće i javiti procijenjeno vrijeme oslobađanja staze nakon provjere sa vozačem',
        'Odobriti voženje uz pojačan oprez posade',
        'Samostalno preusmjeriti vazduhoplov preko trave',
        'Sačekati bez javljanja dok ketering ne završi',
      ],
      explanation:
        'Ako vozilo značajno zauzima rulnu stazu, FOLLOW ME javlja KL da voženje nije moguće, kontaktira vozača keteringa radi procjene (npr. 5–7 min) i prenosi informaciju tornju.',
    },
    en: {
      title: 'Catering Truck Blocking the Taxilane',
      conditionLabel: 'Departure · Est. 5–7 min',
      situation:
        'A catering truck near Stand 3 occupies a major portion of the stand taxilane, making safe aircraft passage impossible.',
      question: 'What must the FOLLOW ME driver report to ATC?',
      options: [
        'That taxiing is not possible, plus the estimated clearance time obtained from the truck driver',
        'Approve taxiing at pilot discretion',
        'Reroute the aircraft off the paved taxilane',
        'Wait silently until catering finishes',
      ],
      explanation:
        'When a vehicle significantly blocks the taxilane, FOLLOW ME advises ATC that taxiing cannot proceed, checks with the driver for an ETA (e.g., 5–7 min), and updates ATC once clear.',
    },
  },
  {
    id: 'ds_all_clear_ban',
    category: 'PRO.',
    difficulty: 'critical',
    basePoints: 75,
    relatedMissionId: 'marshalling',
    correctIndex: 3,
    cg: {
      title: 'Zabrana signala ALL CLEAR prije zaokreta',
      conditionLabel: 'B738 · Raspon krila 33–36 m',
      situation:
        'B738 kreće sa pozicije 3 prema rulnoj stazi B. Parker-signalista obezbjeđuje prolaz pored susjedne pozicije 2 prije nego što avion započne desni zaokret.',
      question: 'Koji znak signalista NE SMIJE pokazati prije početka desnog zaokreta?',
      options: [
        'Signal za desni zaokret',
        'Signal za hitno zaustavljanje ako postoji sumnja na kontakt',
        'Jasno držanje palica radi vidljivosti',
        'Signal ALL CLEAR (slobodan prolaz)',
      ],
      explanation:
        'PRO. §5.2.1 izričito zabranjuje pokazivanje znaka ALL CLEAR prije početka desnog zaokreta jer ga pilot može pogrešno shvatiti kao dozvolu za pravolinijski izlazak sa pozicije i udariti u susjedni vazduhoplov.',
    },
    en: {
      title: 'No ALL CLEAR Before the Right Turn',
      conditionLabel: 'B738 · 33–36 m Wingspan',
      situation:
        'A B738 departs Stand 3 toward TWY B. The wing-walker is protecting the parked aircraft on Stand 2 before the departing jet begins its right turn.',
      question: 'Which signal is strictly prohibited before the right turn starts?',
      options: [
        'Right turn signal',
        'Emergency stop signal if any collision doubt exists',
        'Keeping wands raised clearly for visibility',
        'The ALL CLEAR signal',
      ],
      explanation:
        'PRO. §5.2.1 prohibits showing ALL CLEAR before the right turn begins, because the pilot could interpret it as clearance to taxi straight ahead into the adjacent aircraft.',
    },
  },
  {
    id: 'ds_arrival_road_clear',
    category: 'PRO.',
    difficulty: 'standard',
    basePoints: 50,
    relatedMissionId: 'arrival_road',
    correctIndex: 1,
    cg: {
      title: 'Ulazak A320 na poziciju 2 u dolasku',
      conditionLabel: 'Servisna saobraćajnica · Dolazak',
      situation:
        'A320 (raspon krila 34 m) skreće sa rulne staze ka poziciji 2. Na servisnoj saobraćajnici ispred pozicije 2 zaustavljen je kombi za čišćenje.',
      question: 'Koji je obavezni uslov za siguran ulazak na poziciju 1, 2 ili 3?',
      options: [
        'Kombi smije ostati ako upali sva četiri žmigavca',
        'Servisna saobraćajnica ispred te pozicije mora biti potpuno slobodna do zaustavljanja aviona',
        'Dovoljno je da vozač kombija pomjeri vozilo za pola metra',
        'Samo vatrogasno vozilo mora da se skloni',
      ],
      explanation:
        'Prema PRO. §5.2.2 i karti LYTV, za ulazak vazduhoplova raspona 33–36 m na pozicije 1, 2 i 3 servisna saobraćajnica ispred te pozicije mora biti potpuno slobodna od vozila i osoba do potpunog zaustavljanja.',
    },
    en: {
      title: 'A320 Arriving onto Stand 2',
      conditionLabel: 'Service Road · Arrival',
      situation:
        'An A320 (34 m wingspan) turns off the taxilane toward Stand 2. A cleaning van is stopped on the service road directly ahead of Stand 2.',
      question: 'What is mandatory for safe entry onto Stands 1, 2, or 3?',
      options: [
        'The van may stay if its hazard lights are on',
        'The service road ahead of that stand must be completely free of vehicles and staff until stop',
        'Moving the van half a meter sideways is enough',
        'Only firefighting vehicles must clear the road',
      ],
      explanation:
        'Per PRO. §5.2.2 and the LYTV chart, when 33–36 m wingspan aircraft enter Stands 1–3, the service road in front of that stand must remain clear of vehicles and personnel until the aircraft stops.',
    },
  },
  {
    id: 'ds_ga_tow_rule',
    category: 'PRO.',
    difficulty: 'standard',
    basePoints: 50,
    relatedMissionId: 'ga_combined',
    correctIndex: 0,
    cg: {
      title: 'GA platforma — Raspon krila preko 20 m',
      conditionLabel: 'GA APN · Kombinovani režim',
      situation:
        'Poslovni mlaznjak sa rasponom krila od 23 m treba da se parkira na platformu generalne avijacije (GA APN) tokom špica sezone.',
      question: 'Kako se ovaj vazduhoplov smije kretati na GA platformi?',
      options: [
        'Isključivo uz pomoć avio-traktora (vučom)',
        'Na sopstveni pogon na bilo koju G1–G6 poziciju',
        'Na sopstveni pogon na pozicije GA1–GA12',
        'Samo uz dva FOLLOW ME vozila bez traktora',
      ],
      explanation:
        'Prema PRO. §5.3, parkiranje na sopstveni pogon na GA platformi dozvoljeno je samo za vazduhoplove raspona krila manjeg od 20 m. Sve preko 20 m mora se kretati isključivo pomoću avio-traktora.',
    },
    en: {
      title: 'GA Apron — Wingspan Over 20 m',
      conditionLabel: 'GA APN · Combined Mode',
      situation:
        'A business jet with a 23 m wingspan is scheduled to park on the General Aviation apron during peak traffic.',
      question: 'How is this aircraft allowed to move on the GA apron?',
      options: [
        'Exclusively by tow tractor',
        'Under self-power onto any G1–G6 stand',
        'Under self-power onto stands GA1–GA12',
        'Under self-power if escorted by two FOLLOW ME cars',
      ],
      explanation:
        'Under PRO. §5.3, self-power parking on the GA apron is limited to aircraft with wingspan under 20 m. Aircraft exceeding 20 m must be towed exclusively by tractor.',
    },
  },
  {
    id: 'ds_jet_blast_deflectors',
    category: 'PRO.03.07',
    difficulty: 'standard',
    basePoints: 50,
    relatedMissionId: 'jet_blast',
    correctIndex: 2,
    cg: {
      title: 'Deflektori mlaza i pozicija 1',
      conditionLabel: 'MTOW < 2 t · Izduvni mlaz',
      situation:
        'Dispečer planira parkiranje ultra-lakog aviona (MTOW 1,4 t) na poziciju 1 dok drugi avioni izlaze na PSS preko rulne staze B.',
      question: 'Zašto je ovo parkiranje zabranjeno prema PRO.03.07?',
      options: [
        'Pozicija 1 je rezervisana samo za helikoptere',
        'Na poziciji 1 ne radi napajanje strujom',
        'Pozicija 1 trpi jak jet blast aviona koji izlaze preko TWY B na PSS, pa se MTOW < 2 t tamo ne parkira',
        'Na poziciji 1 postoji visok deflektor koji zaklanja vidik',
      ],
      explanation:
        'Prema PRO.03.07 §5.1.2, deflektori postoje samo na pozicijama 4, 5 i 6. Pozicija 1 je direktno izložena izduvnom mlazu aviona koji preko TWY B izlaze na PSS, pa dispečer tamo ne parkira vazduhoplove sa MTOW < 2 t.',
    },
    en: {
      title: 'Jet Blast Deflectors & Stand 1',
      conditionLabel: 'MTOW < 2 t · Exhaust Blast',
      situation:
        'Dispatch considers parking an ultralight aircraft (MTOW 1.4 t) on Stand 1 while larger jets depart onto the runway via TWY B.',
      question: 'Why is this assignment prohibited under PRO.03.07?',
      options: [
        'Stand 1 is reserved strictly for helicopters',
        'Stand 1 has no ground power unit',
        'Stand 1 is exposed to jet blast from departures entering the runway via TWY B',
        'Stand 1 has a tall blast deflector blocking visibility',
      ],
      explanation:
        'Per PRO.03.07 §5.1.2, jet blast deflectors exist only on Stands 4, 5, and 6. Stand 1 is directly exposed to blast from aircraft entering RWY via TWY B, so MTOW < 2 t aircraft must never park there.',
    },
  },
  {
    id: 'ds_engine_runup_stand7',
    category: 'PRO.03.07',
    difficulty: 'critical',
    basePoints: 75,
    relatedMissionId: 'engine_test',
    correctIndex: 1,
    cg: {
      title: 'Testiranje motora na poziciji 7',
      conditionLabel: 'Povišena snaga · Baza goriva & Prolaz E',
      situation:
        'Posada traži probu motora na povišenoj snazi radi provjere parametara prije polijetanja. Pozicija 7 je slobodna.',
      question: 'Koju mjeru NEOPHODNO preduzima dispečer prije početka testa?',
      options: [
        'Premješta test na poziciju 4 jer je bliža terminalu',
        'Zatvara cestu kod pozicije 7 znakom STOP, obavještava sve na kanalu 2, bazu goriva i Službu bezbjednosti na prolazu E',
        'Dozvoljava prolaz cisterni goriva ako voze sporo',
        'Gasi VHF komunikaciju dok motori rade',
      ],
      explanation:
        'Testiranje motora obavlja se ISKLJUČIVO na poziciji 7. Prije testa zatvara se saobraćajnica znakom STOP, izdaje obavještenje na kanalu 2, obustavlja kretanje cisterni iz baze goriva i evakuiše objekat obezbjeđenja kod prolaza E.',
    },
    en: {
      title: 'High-Power Engine Run-Up on Stand 7',
      conditionLabel: 'High Power · Fuel Depot & Gate E',
      situation:
        'A flight crew requests a high-power engine run-up prior to departure to verify parameters. Stand 7 is clear.',
      question: 'Which mandatory step must Dispatch complete before the run-up starts?',
      options: [
        'Relocate the test to Stand 4 closer to the terminal',
        'Close the road at Stand 7 with a STOP barrier, broadcast on CH 2, hold fuel depot traffic, and clear Security Gate E',
        'Allow fuel tankers to pass slowly behind the stand',
        'Switch off VHF channel 2 while engines run',
      ],
      explanation:
        'Engine run-ups are permitted ONLY on Stand 7. Dispatch must close the service road with a STOP sign, announce on Channel 2, pause fuel depot exits, and evacuate the Security booth near Gate E.',
    },
  },
  {
    id: 'ds_pax_column_priority',
    category: 'PRO.03.07',
    difficulty: 'critical',
    basePoints: 75,
    relatedMissionId: 'passenger_blast',
    correctIndex: 0,
    cg: {
      title: 'Kolona putnika i dolazeći vazduhoplov',
      conditionLabel: 'PRO.03.07 §5.3 · Sigurnosni prioritet',
      situation:
        'Putnici u dolasku već hodaju prema terminalu pored pozicije 3 dok drugi avion prilazi da uđe na tu istu poziciju.',
      question: 'Kako postupaju zemaljska stjuardesa i parker-signalista u FOLLOW ME vozilu?',
      options: [
        'Signalista zaustavlja ulazak aviona na poziciju dok kolona putnika ne bude na sigurnom; sigurnost ljudi ima apsolutni prioritet',
        'Putnici treba da potrče ispred nosa aviona',
        'Avion nastavlja ulazak jer vazduhoplov uvijek ima prednost',
        'Kolona staje neposredno iza motora na praznom hodu',
      ],
      explanation:
        'Prema PRO.03.07 §5.3.1 i §5.3.2, iako vazduhoplov načelno ima prednost, kada se putnici već nalaze ispred ili pored pozicije, FOLLOW ME zaustavlja ulazak aviona jer je sigurnost ljudi apsolutni prioritet.',
    },
    en: {
      title: 'Passenger Column vs. Arriving Aircraft',
      conditionLabel: 'PRO.03.07 §5.3 · Safety Priority',
      situation:
        'Disembarking passengers are already walking toward the terminal beside Stand 3 while another aircraft approaches to turn onto Stand 3.',
      question: 'How must the ground agent and FOLLOW ME marshaller respond?',
      options: [
        'Halt the aircraft entry until passengers are safely clear; human safety overrides general aircraft priority',
        'Ask passengers to run quickly across the stand',
        'Continue aircraft entry because aircraft always have priority',
        'Hold the column directly behind the idling engines',
      ],
      explanation:
        'Per PRO.03.07 §5.3.1–5.3.2, even though aircraft normally hold right-of-way, when passengers are already walking ahead of or beside a stand, FOLLOW ME stops the aircraft because safety is paramount.',
    },
  },
  {
    id: 'ds_beacon_refuel_halt',
    category: 'PRO.03.07',
    difficulty: 'standard',
    basePoints: 50,
    relatedMissionId: 'passenger_blast',
    correctIndex: 3,
    cg: {
      title: 'Anti-collision svjetlo i točenje goriva',
      conditionLabel: 'Susjedna pozicija · Ukrcaj na prednje stepenice',
      situation:
        'Na poziciji 2 odvija se točenje goriva i ukrcaj putnika na prednje stepenice, dok na susjednu poziciju 1 ulazi vazduhoplov.',
      question: 'Šta nalaže kontrolor opsluživanja na poziciji 2?',
      options: [
        'Ubrzava ukrcaj putnika kako bi se završio prije gašenja motora',
        'Ostavlja samo točenje goriva aktivnim',
        'Nastavlja sve normalno bez obzira na mlaz',
        'Odmah prekida točenje goriva i ukrcaj na prednje stepenice dok susjedni avion ne stane',
      ],
      explanation:
        'PRO.03.07 §5.1.2 propisuje da se prilikom ulaska vazduhoplova na susjednu poziciju sa nižim rednim brojem prekidaju točenje goriva i ukrcaj putnika na prednje stepenice sve dok se taj avion ne parkira.',
    },
    en: {
      title: 'Adjacent Entry — Refueling & Boarding Halt',
      conditionLabel: 'Adjacent Stand · Forward Stairs',
      situation:
        'Refueling and forward-stairs boarding are active on Stand 2 while an arriving aircraft turns into the adjacent Stand 1.',
      question: 'What must the turnaround coordinator order on Stand 2?',
      options: [
        'Speed up boarding so passengers finish before engine shutdown',
        'Keep refueling active while pausing boarding only',
        'Continue normally regardless of jet blast',
        'Immediately halt both refueling and forward-stairs boarding until the adjacent aircraft parks',
      ],
      explanation:
        'PRO.03.07 §5.1.2 requires halting refueling and forward-stairs boarding whenever an aircraft enters the lower-numbered adjacent stand until it comes to a complete stop.',
    },
  },
  {
    id: 'ds_fod_stand_walk',
    category: 'FOD',
    difficulty: 'standard',
    basePoints: 50,
    relatedMissionId: 'fod',
    correctIndex: 1,
    cg: {
      title: 'FOD — Vijak i plastični čep na poziciji 2',
      conditionLabel: 'Svo osoblje · Prije dolaska A320',
      situation:
        'Tokom pripreme pozicije 2 uočavaš labav metalni vijak i plastični čep od flaše neposredno pored linije parkiranja. Avion još nije ušao na poziciju.',
      question: 'Koji je ispravan redosljed postupanja?',
      options: [
        'Šutnuti predmete sa linije ka servisnoj cesti',
        'Podići oba predmeta: vijak sačuvati i prijaviti OC, a čep odložiti u FOD kantu i javiti šefu smjene',
        'Ostaviti da ih pokupi služba čišćenja na kraju smjene',
        'Ukloniti samo vijak jer plastika ne može oštetiti motor',
      ],
      explanation:
        'FOD pravilo „Uoči — Osiguraj — Ukloni — Prijavi“ važi za SVO osoblje. I plastični čep i metalni vijak mogu biti usisani u motor ili odbačeni jet blast-om, a metalni predmet se prijavljuje OC. Manji predmeti se prijavljuju šefu smjene.',
    },
    en: {
      title: 'FOD — Loose Bolt & Plastic Cap on Stand 2',
      conditionLabel: 'All Personnel · Pre-Arrival',
      situation:
        'While preparing Stand 2, you notice a loose metal bolt and a plastic bottle cap beside the painted lead-in line before the aircraft arrives.',
      question: 'What is the proper action sequence?',
      options: [
        'Kick both items toward the service road',
        'Pick up both: keep the bolt and report it to OC, bin the cap and tell the shift supervisor',
        'Leave them for the cleaning crew after the shift',
        'Pick up only the bolt because plastic cannot harm a jet engine',
      ],
      explanation:
        'The Spot–Secure–Remove–Report rule applies to ALL apron staff. Both plastic caps and metal bolts pose severe engine ingestion and blast hazards, and metal objects are reported to OC. Smaller objects are reported to the shift supervisor.',
    },
  },
  {
    id: 'ds_toga_zone_danger',
    category: 'PRO.03.07',
    difficulty: 'critical',
    basePoints: 75,
    relatedMissionId: 'toga_blast',
    correctIndex: 2,
    cg: {
      title: 'TO/GA izduvni mlaz iza Code C aviona',
      conditionLabel: 'A320 / B737 · Snaga polijetanja',
      situation:
        'Vozilo opreme se približava iza A320 koji primjenjuje punu snagu polijetanja (TO/GA) na izlasku ka pisti.',
      question: 'Kolika je približna opasna udaljenost izduvnog mlaza iza A320/B737 na TO/GA snazi?',
      options: [
        '15 – 20 m',
        '35 – 40 m',
        '150 – 180 m',
        'Samo 7,5 m bočno od motora',
      ],
      explanation:
        'Prema tabeli iz PRO.03.07 (str. 7/13), za A319/A320 i B737-700/800 zona na IDLE snazi je 35–40 m, dok na TO/GA snazi dostiže čak 150–180 m iza motora (a za A321 i B737 MAX do 180–200 m).',
    },
    en: {
      title: 'TO/GA Jet Blast Behind Code C Aircraft',
      conditionLabel: 'A320 / B737 · Takeoff Power',
      situation:
        'A ground support vehicle is moving near the rear zone of an A320 applying takeoff power (TO/GA) while departing onto the runway.',
      question: 'What is the approximate jet blast hazard distance behind an A320/B737 at TO/GA power?',
      options: [
        '15 – 20 m',
        '35 – 40 m',
        '150 – 180 m',
        'Only 7.5 m beside the engine',
      ],
      explanation:
        'Per the PRO.03.07 table (page 7/13), Code C A319/A320 and B737-700/800 hazard distance is 35–40 m at IDLE, expanding to 150–180 m at TO/GA power (and 180–200 m for A321 / B737 MAX).',
    },
  },
  {
    id: 'ds_smatsa_radio_loss',
    category: 'AKL / SMATSA',
    difficulty: 'critical',
    basePoints: 75,
    relatedMissionId: 'zones',
    correctIndex: 1,
    cg: {
      title: 'Otkaz radio-stanice u vozilu u zoni AKL',
      conditionLabel: 'Kanal 1 · Sporazum v4.0 §5.2.1',
      situation:
        'Dok vršiš obilazak blizu rulne staze u zoni nadležnosti AKL, primjećuješ da radio-stanica u vozilu više ne prima niti predaje signal na kanalu 1.',
      question: 'Šta moraš odmah uraditi?',
      options: [
        'Nastaviti vožnju do kraja obilaska pa javiti na kraju smjene',
        'Odmah skloniti vozilo na najbližu zelenu površinu na sigurno odstojanje od PSS i telefonom javiti pretpostavljenima (OC / KL)',
        'Parkirati se na sredini rulne staze „B“ i upaliti sva svjetla',
        'Preći u zonu PSS da pokušaš bolji prijem signala',
      ],
      explanation:
        'Prema članu 5.2.1.1 Sporazuma o koordinaciji SMATSA–AD Tivat, vozač koji postane svjestan otkaza radija odmah uklanja vozilo na najbližu zelenu površinu na sigurno odstojanje od PSS i telefonom javlja pretpostavljenima koji odmah obavještavaju OC i KL.',
    },
    en: {
      title: 'Vehicle Radio Failure Inside ATC Zone',
      conditionLabel: 'Channel 1 · Agreement v4.0 §5.2.1',
      situation:
        'While inspecting near a taxiway inside ATC jurisdiction, you realize your vehicle radio no longer transmits or receives on Channel 1.',
      question: 'What must you do immediately?',
      options: [
        'Finish the inspection and report at end of shift',
        'Immediately vacate onto the nearest grass area clear of the runway and phone supervisors (who alert OC & ATC)',
        'Stop in the middle of Taxiway “B” with hazard lights on',
        'Drive onto the runway for better signal reception',
      ],
      explanation:
        'Per Section 5.2.1.1 of the SMATSA–AD Tivat Coordination Agreement, a driver aware of radio loss must move onto the nearest grass area safe from the runway and immediately phone supervisors to alert OC and ATC.',
    },
  },
  {
    id: 'ds_smatsa_followme_rwy32',
    category: 'AKL / SMATSA',
    difficulty: 'standard',
    basePoints: 50,
    relatedMissionId: 'hs1_hotspot',
    correctIndex: 0,
    cg: {
      title: 'Pozicija FOLLOW ME kada je staza 32 u upotrebi',
      conditionLabel: 'Dolazak · Sporazum v4.0 §5.5.1',
      situation:
        'U upotrebi je poletno-sletna staza 32. Očekuje se slijetanje aviona dok drugi vazduhoplov ubrzo kreće u odlazak.',
      question: 'Na kojoj rulnoj stazi vozilo „Follow Me“ po pravilu čeka vazduhoplov u dolasku?',
      options: [
        'Na rulnoj stazi „A“ kako bi „B“ ostala slobodna za odlaske',
        'Na rulnoj stazi „B“ neposredno kod HS1',
        'Na pragu 32 na samoj pisti',
        'Ispred ulaza u hangar',
      ],
      explanation:
        'Prema članu 5.5.1 Sporazuma, kada je u upotrebi PSS 32, vozilo „Follow Me“ čeka dolazni avion na TWY „A“ kako bi „B“ ostala slobodna za odlaske (i obrnuto za PSS 14).',
    },
    en: {
      title: 'FOLLOW ME Holding Position (RWY 32 Active)',
      conditionLabel: 'Arrival · Agreement v4.0 §5.5.1',
      situation:
        'Runway 32 is active. An arriving aircraft is approaching to land while another jet prepares to depart.',
      question: 'Which taxiway does FOLLOW ME normally hold on for arriving aircraft?',
      options: [
        'Taxiway “A” so TWY “B” stays clear for departures',
        'Taxiway “B” right inside HS1',
        'Threshold 32 on the active runway',
        'In front of the hangar door',
      ],
      explanation:
        'Under Section 5.5.1 of the Agreement, when RWY 32 is active, FOLLOW ME waits on TWY “A” so TWY “B” remains available for departures (and vice versa for RWY 14).',
    },
  },
  {
    id: 'ds_smatsa_readback_ea',
    category: 'AKL / SMATSA',
    difficulty: 'standard',
    basePoints: 50,
    relatedMissionId: 'zones',
    correctIndex: 2,
    cg: {
      title: 'Ulazak vozila preko pozicije „EA“ i READBACK',
      conditionLabel: 'Frazeologija · Sporazum v4.0 §10.1 / 10.3',
      situation:
        'Vatrogasno vozilo stoji na ulazno-izlaznoj poziciji „EA“ i dobija odobrenje od tornja: „VATROGASNO VOZILO, TORANJ, ODOBREN IZLAZAK NA PSS, JAVITE NAPUŠTANJE PSS.“',
      question: 'Šta je vozač DUŽAN da uradi prije ulaska na PSS?',
      options: [
        'Odmah krenuti bez javljanja kako ne bi zauzimao frekvenciju',
        'Samo dva puta kliknuti tasterom mikrofona',
        'Ponoviti izdato odobrenje (READBACK) na kanalu 1 i potvrditi da će javiti napuštanje',
        'Poslati poruku na kanal 2',
      ],
      explanation:
        'Tačka 10.1 Sporazuma o koordinaciji izričito zahtijeva da svako izdato odobrenje za kretanje bude ponovljeno (READBACK) na kanalu 1.',
    },
    en: {
      title: 'Vehicle Entry at “EA” & Mandatory Readback',
      conditionLabel: 'Phraseology · Agreement v4.0 §10.1 / 10.3',
      situation:
        'A fire truck holds at entry-exit point “EA” and receives Tower clearance: “FIRE TRUCK, TOWER, CLEARED TO ENTER RUNWAY, REPORT RUNWAY VACATED.”',
      question: 'What MUST the driver do before proceeding onto the runway?',
      options: [
        'Drive onto the runway silently to keep frequency clear',
        'Double-click the push-to-talk button only',
        'Perform mandatory READBACK on Channel 1 confirming clearance and vacating report',
        'Confirm on ground Channel 2 instead',
      ],
      explanation:
        'Section 10.1 of the Coordination Agreement strictly requires mandatory READBACK of every movement clearance on Channel 1.',
    },
  },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) - 1);
  return getLocalDateKey(dt);
}

/** Deterministic daily hash so every visitor sees the same safety scenario for a given local date. */
export function getDailyScenario(dateKey: string = getLocalDateKey()): DailyScenario {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = Math.abs(hash) % DAILY_SCENARIOS.length;
  return DAILY_SCENARIOS[index];
}

export function getRandomScenario(excludeId?: string): DailyScenario {
  const pool = excludeId
    ? DAILY_SCENARIOS.filter((s) => s.id !== excludeId)
    : DAILY_SCENARIOS;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx] ?? DAILY_SCENARIOS[0];
}

export function getScenarioCopy(scenario: DailyScenario, lang: AppLang): DailyScenarioLocale {
  return lang === 'en' ? scenario.en : scenario.cg;
}

/** Calculate streak bonus points (+10 per consecutive day, capped at +50). */
export function calculateStreakBonus(streakDay: number): number {
  if (streakDay <= 0) return 0;
  return Math.min(streakDay * 10, 50);
}
