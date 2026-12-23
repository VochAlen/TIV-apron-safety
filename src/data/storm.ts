import { type BankQuestion, type RoleId, tx, type Txt } from '../game/types';

/**
 * Grmljavina na aerodromu.
 * - rule: obavezujući propis (Regulativa (EU) 139/2014, preuzeta crnogorskim pravilnikom o aerodromima)
 * - agreement: Sporazum o koordinaciji AKL v4.0, tačka 5.3
 * - easa: EASA smjernica (AMC), primjenjuje se od 27. 3. 2028.
 * - practice: dobra praksa u vazduhoplovstvu; treba je potvrditi internom procedurom aerodroma
 */
export type StormBasis = 'rule' | 'agreement' | 'easa' | 'practice';

export const STORM_REF = {
  fuel: 'ADR.OPS.D.060 (b)(8)',
  weather: 'ADR.OPS.B.050',
  sawas: 'Sporazum AKL v4.0, 5.3',
  pax: 'EASA AMC1 GH.OPS.100(b), od 27. 3. 2028.',
  practice: 'Dobra praksa',
};

export const STORM_BASIS_LABEL: Record<StormBasis, Txt> = {
  rule: tx('Propis', 'Regulation'),
  agreement: tx('Sporazum', 'Agreement'),
  easa: tx('EASA od 2028.', 'EASA from 2028'),
  practice: tx('Dobra praksa', 'Good practice'),
};

export interface StormStep {
  basis: StormBasis;
  ref?: string;
  title: Txt;
  body: Txt;
}

export const STORM_STEPS: StormStep[] = [
  {
    basis: 'rule',
    ref: STORM_REF.fuel,
    title: tx('Prekini točenje goriva', 'Stop refuelling'),
    body: tx(
      'Točenje se prekida čim je grmljavina na aerodromu ili u njegovoj blizini. Ne čeka se da se točenje završi.',
      'Refuelling stops as soon as there is a thunderstorm at or near the aerodrome. Do not wait to finish.'
    ),
  },
  {
    basis: 'easa',
    ref: 'AMC1 GH.OPS.100(b)',
    title: tx('Ne vodi putnike pješke preko platforme', 'Do not walk passengers across the apron'),
    body: tx(
      'Ukrcaj i iskrcaj pješke ne počinje dok nepogoda traje ili se očekuje.',
      'Boarding and disembarking on foot do not start while the storm is present or expected.'
    ),
  },
  {
    basis: 'practice',
    title: tx('Prekini opsluživanje i skini slušalice sa kablom', 'Stop servicing and take off wired headsets'),
    body: tx(
      'Obustavi utovar, istovar i rad oko aviona. Ne koristi slušalice povezane kablom sa avionom. Vozila i opremu zakoči i osiguraj.',
      'Stop loading, unloading and work around the aircraft. Do not use a headset wired to the aircraft. Brake and secure vehicles and equipment.'
    ),
  },
  {
    basis: 'practice',
    title: tx('Skloni se u zgradu ili zatvoreno vozilo', 'Shelter in a building or a closed vehicle'),
    body: tx(
      'Ne stoj ispod aviona, krila, reflektorskog stuba ili drveta.',
      'Do not stand under an aircraft, a wing, a floodlight mast or a tree.'
    ),
  },
  {
    basis: 'practice',
    title: tx('Vrati se tek kada OC javi', 'Return only when OC says so'),
    body: tx(
      'To što je kiša stala nije znak da je opasnost prošla.',
      'Rain stopping does not mean the danger has passed.'
    ),
  },
];

export const SAWAS_LEVELS: { code: string; range: Txt; tone: 'amber' | 'red' }[] = [
  { code: 'VCTS', range: tx('Grmljavinski oblaci na 8 do 16 km', 'Thunderstorm clouds 8 to 16 km away'), tone: 'amber' },
  { code: 'TS', range: tx('Grmljavinski oblaci unutar 8 km', 'Thunderstorm clouds within 8 km'), tone: 'red' },
];

const ALL: RoleId[] = ['vozac', 'parker', 'followme', 'dispecer', 'kontrolor', 'stjuardesa'];

/** The correct option is always first; options are shuffled when shown. */
export const STORM_QUESTIONS: BankQuestion[] = (
  [
    ['st_fuel_now', 'storm_fuel', STORM_REF.fuel,
      tx('Cistijerna toči gorivo na poziciji 2, a iznad aerodroma počinje grmljavina. Šta se radi?', 'A tanker is refuelling on Stand 2 and a thunderstorm starts over the aerodrome. What happens?'),
      [tx('Točenje se odmah prekida', 'Refuelling stops immediately'), tx('Točenje se nastavlja uz vatrogasno vozilo', 'Refuelling continues with a fire vehicle present'), tx('Točenje se nastavlja ako u avionu nema putnika', 'Refuelling continues if no passengers are on board'), tx('Prekida se samo ako pada jaka kiša', 'It stops only in heavy rain')],
      tx('Propis traži prekid točenja kada je grmljavina na aerodromu ili u blizini. Nema izuzetka za praznu kabinu ili prisustvo vatrogasaca.', 'The regulation requires refuelling to stop with a thunderstorm at or near the aerodrome. There is no exception for an empty cabin or a fire crew.')],
    ['st_fuel_finish', 'storm_fuel', STORM_REF.fuel,
      tx('Do kraja točenja su ostala dva minuta, a grmi u blizini. Posada žuri zbog SLOT-a. Šta radiš?', 'Two minutes of refuelling remain and there is thunder nearby. The crew is in a hurry for a SLOT. What do you do?'),
      [tx('Prekidam točenje, SLOT nije razlog da se nastavi', 'Stop refuelling, a SLOT is no reason to continue'), tx('Završavam točenje pa se sklanjam', 'Finish refuelling, then shelter'), tx('Nastavljam ako kapetan potpiše', 'Continue if the captain signs'), tx('Usporavam protok i nastavljam', 'Reduce the flow and continue')],
      tx('Pravilo ne predviđa završavanje započetog točenja.', 'The rule does not allow finishing a refuelling already under way.')],
    ['st_fuel_near', 'storm_fuel', STORM_REF.fuel,
      tx('Grmljavina je u blizini, ali još nije stigla nad aerodrom. Može li točenje da počne?', 'A thunderstorm is nearby but not yet over the aerodrome. May refuelling start?'),
      [tx('Ne, pravilo važi i za blizinu aerodroma', 'No, the rule also covers the vicinity'), tx('Da, dok ne stigne nad aerodrom', 'Yes, until it is over the aerodrome'), tx('Da, ako je avion uzemljen', 'Yes, if the aircraft is bonded'), tx('Da, ali samo na pozicijama 4, 5 i 6', 'Yes, but only on Stands 4, 5 and 6')],
      tx('Dovoljno je da je grmljavina u blizini. Kiša i uzemljenje ne mijenjaju pravilo.', 'A thunderstorm in the vicinity is enough. Rain and bonding do not change the rule.')],
    ['st_ts', 'storm_sawas', STORM_REF.sawas,
      tx('Na SAWAS prikazu u polju WX stoji „TS“. Šta to znači?', 'The WX field on SAWAS shows “TS”. What does it mean?'),
      [tx('Grmljavinski oblaci su unutar 8 km', 'Thunderstorm clouds are within 8 km'), tx('Grmljavinski oblaci su na 8 do 16 km', 'Thunderstorm clouds are 8 to 16 km away'), tx('Grmljavina je prošla', 'The thunderstorm has passed'), tx('Očekuje se jak vjetar bez grmljavine', 'Strong wind without thunder is expected')],
      tx('TS je bliži stepen: krug poluprečnika 8 km.', 'TS is the closer level: a circle with an 8 km radius.')],
    ['st_vcts', 'storm_sawas', STORM_REF.sawas,
      tx('Na SAWAS prikazu stoji „VCTS“. Gdje su grmljavinski oblaci?', 'SAWAS shows “VCTS”. Where are the thunderstorm clouds?'),
      [tx('Na 8 do 16 km od aerodroma', '8 to 16 km from the aerodrome'), tx('Unutar 8 km', 'Within 8 km'), tx('Tačno iznad PSS', 'Directly above the runway'), tx('Na više od 50 km', 'More than 50 km away')],
      tx('VC znači „u blizini“. Nepogoda se može približiti za nekoliko minuta.', 'VC means “in the vicinity”. The storm can get closer within minutes.')],
    ['st_pax', 'storm_pax', STORM_REF.pax,
      tx('Kolona putnika treba pješke od terminala do aviona, a grmi nad aerodromom. Šta je ispravno?', 'Passengers are about to walk from the terminal to the aircraft and there is thunder over the aerodrome. What is right?'),
      [tx('Putnici ostaju u terminalu dok nepogoda ne prođe', 'Passengers stay in the terminal until the storm passes'), tx('Putnici idu brže i u manjim grupama', 'Passengers walk faster in smaller groups'), tx('Putnici idu sa kišobranima', 'Passengers walk with umbrellas'), tx('Putnici čekaju ispod krila aviona', 'Passengers wait under the wing')],
      tx('Po EASA smjernici kretanje putnika pješke se ne sprovodi kada je grmljavina prisutna ili se očekuje.', 'Under EASA guidance, passengers are not walked across the apron when a thunderstorm is present or expected.')],
    ['st_shelter', 'storm_shelter', STORM_REF.practice,
      tx('Grmljavina te je zatekla pored aviona. Gdje se sklanjaš?', 'A thunderstorm catches you next to an aircraft. Where do you shelter?'),
      [tx('U zgradu ili vozilo sa zatvorenom kabinom', 'In a building or a vehicle with a closed cab'), tx('Ispod krila', 'Under the wing'), tx('Pored reflektorskog stuba', 'Beside a floodlight mast'), tx('Ispod trupa, između točkova', 'Under the fuselage, between the wheels')],
      tx('Avion i stub su visoki metalni objekti i nijesu zaklon.', 'An aircraft and a mast are tall metal objects, not shelter.')],
    ['st_headset', 'storm_headset', STORM_REF.practice,
      tx('Povezan si slušalicama preko kabla sa avionom i počinje da grmi. Šta radiš?', 'You are connected to the aircraft by a wired headset and thunder starts. What do you do?'),
      [tx('Prekidam vezu preko kabla i udaljavam se', 'Disconnect the wired headset and move away'), tx('Ostajem na vezi do kraja opsluživanja', 'Stay connected until servicing ends'), tx('Skidam rukavice i nastavljam', 'Take off my gloves and continue'), tx('Držim kabl dalje od zemlje', 'Keep the cable off the ground')],
      tx('Udar groma u avion može preko kabla doći do tebe.', 'A strike on the aircraft can reach you through the cable.')],
    ['st_resume', 'storm_resume', STORM_REF.practice,
      tx('Kiša je stala, ali nema javljanja da je opasnost prošla. Da li nastavljaš opsluživanje?', 'The rain has stopped but nobody has announced that the danger is over. Do you resume servicing?'),
      [tx('Ne, čekam da OC javi nastavak rada', 'No, I wait for OC to announce that work resumes'), tx('Da, čim prestane kiša', 'Yes, as soon as the rain stops'), tx('Da, ako se vidi plavo nebo', 'Yes, if blue sky is visible'), tx('Da, ako i ostali nastavljaju', 'Yes, if the others are resuming')],
      tx('Grom može udariti i kada kiša ne pada. Nastavak određuje jedno mjesto za sve.', 'Lightning can strike without rain. One place decides for everyone when work resumes.')],
  ] as [string, string, string, Txt, Txt[], Txt][]
).map(([id, group, ref, q, options, why]) => ({ id, group, mission: 'storm', roles: ALL, ref, q, options, why }));
