import { STORM_REF } from './storm';
import { type BankQuestion, type PermitCard, type RoleId, type Round, shuffle, tx, type Txt } from '../game/types';

/**
 * Izvori: Uputstvo za izdavanje ADP dokumenta (izdanje 01) sa Izjavom zaposlenog (Prilog A87),
 * i nacrti procedura za odobrenje i za pratnju vozila od 26. 6. 2026.
 * Iz njih namjerno nijesu prenijeti detalji bezbjednosnih kontrola na tehničkim prolazima.
 */
export const DRIVER_REF = {
  adp: (p: string) => `Uputstvo za ADP, t. ${p}`,
  statement: 'Izjava zaposlenog, Prilog A87',
  approval: 'Nacrt: Procedura za odobrenje vozila, 26. 6. 2026.',
  escort: 'Nacrt: Procedura za pratnju vozila, 26. 6. 2026.',
  rules: (p: string) => `ADR.OPS.B.027 ${p}`,
  practice: STORM_REF.practice,
};

/** Good practice and drafts are for learning only; the exam uses adopted documents. */
export const inExam = (ref: string) => ref !== STORM_REF.practice && !ref.startsWith('Nacrt') && !ref.startsWith('Obrazac');

const AREAS: { zone?: string; atc: boolean; label: Txt }[] = [
  { zone: 'stands', atc: false, label: tx('parking pozicija 4', 'Stand 4') },
  { zone: 'service_road', atc: false, label: tx('servisna saobraćajnica', 'the service road') },
  { zone: 'stand_taxilane', atc: false, label: tx('rulna staza do parkirnog mjesta', 'the stand taxilane') },
  { zone: 'twy_ab', atc: true, label: tx('rulna staza „A“', 'TWY “A”') },
  { zone: 'runway', atc: true, label: tx('poletno-sletna staza', 'the runway') },
];

type Defect = 'cat' | 'kind' | 'expired' | 'licence' | 'radio';
const REASON: Record<Defect, { label: Txt; why: Txt; ref: string }> = {
  cat: {
    label: tx('Ne smije: CAT 1 ne važi za tu površinu', 'No: CAT 1 does not cover that area'),
    why: tx('CAT 1 važi za platforme, servisne saobraćajnice i betonske površine ispred objekata. Za PSS i rulne staze „A“ i „B“ treba CAT 2.', 'CAT 1 covers the aprons, service roads and paved areas in front of the buildings. The runway and TWY “A” and “B” need CAT 2.'),
    ref: DRIVER_REF.adp('4'),
  },
  kind: {
    label: tx('Ne smije: oznaka V ne važi za sredstva', 'No: V does not cover equipment'),
    why: tx('V je samo za vozila. Za sredstva za opsluživanje, kao što su stepenice, treba oznaka VE.', 'V is for vehicles only. Servicing equipment such as stairs needs VE.'),
    ref: DRIVER_REF.adp('4'),
  },
  expired: {
    label: tx('Ne smije: ADP je istekao', 'No: the ADP has expired'),
    why: tx('Vozi se samo sa važećim ADP dokumentom. Istekli dokument se vraća.', 'You may drive only with a valid ADP. An expired one is returned.'),
    ref: DRIVER_REF.adp('5'),
  },
  licence: {
    label: tx('Ne smije: nema civilnu vozačku kod sebe', 'No: he is not carrying his driving licence'),
    why: tx('ADP važi samo uz važeću civilnu vozačku dozvolu, i oba dokumenta moraju biti kod vozača.', 'The ADP is valid only with a valid driving licence and the driver must carry both.'),
    ref: DRIVER_REF.adp('5'),
  },
  radio: {
    label: tx('Ne smije: nema radio-vezu sa AKL ni pratnju', 'No: no radio contact with ATC and no escort'),
    why: tx('Na manevarske površine ne može vozilo bez dvosmjerne radio-stanice, osim u pratnji vozila koje je ima.', 'A vehicle without a two-way radio may not enter the manoeuvring area unless escorted by one that has it.'),
    ref: DRIVER_REF.statement,
  },
};
const YES = tx('Smije da vozi', 'He may drive');

const month = (offset: number) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};
const pickOne = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

/** One permit check. A refused case has exactly one defect, so the reason is never ambiguous. */
export function permitRound(defect: Defect | null): Round {
  const area =
    defect === 'cat' || defect === 'radio' ? pickOne(AREAS.filter((a) => a.atc))
    : defect === 'kind' ? pickOne(AREAS.filter((a) => !a.atc))
    : pickOne(AREAS);
  const equipment = defect === 'kind' || (!area.atc && Math.random() < 0.4);
  const cat: 1 | 2 = defect === 'cat' ? 1 : area.atc ? 2 : pickOne([1, 2] as const);
  const permit: PermitCard = {
    cat,
    kind: defect === 'kind' ? 'V' : equipment ? 'VE' : pickOne(['V', 'VE'] as const),
    validThru: month(defect === 'expired' ? -1 - Math.floor(Math.random() * 4) : 1 + Math.floor(Math.random() * 14)),
    licence: defect !== 'licence',
    radio: area.atc ? defect !== 'radio' : undefined,
    task: equipment ? tx('Samohodne stepenice', 'Self-propelled stairs') : tx('Službeno vozilo', 'Service vehicle'),
    area: area.label,
  };
  const others = shuffle((Object.keys(REASON) as Defect[]).filter((d) => d !== defect && (d !== 'radio' || area.atc) && (d !== 'kind' || equipment)));
  const wrong = others.slice(0, defect ? 2 : 3).map((d) => ({ id: d, label: REASON[d].label, ok: false }));
  return {
    id: `permit_${defect ?? 'ok'}_${Math.random().toString(36).slice(2, 7)}`,
    title: tx('Provjera ADP dokumenta', 'ADP check'),
    prompt: tx('Kolega hoće da krene. Uporedi dokument i zadatak: smije li da vozi?', 'A colleague is about to set off. Compare the permit with the task: may he drive?'),
    ref: defect ? REASON[defect].ref : DRIVER_REF.adp('4 i 5'),
    options: [{ id: 'yes', label: YES, ok: !defect }, ...(defect ? [{ id: defect, label: REASON[defect].label, ok: true }] : []), ...wrong],
    why: defect
      ? REASON[defect].why
      : tx('Kategorija, oznaka i rok odgovaraju zadatku, i civilna vozačka je kod njega.', 'The category, the mark and the validity match the task and he carries his driving licence.'),
    scene: { activeZoneId: area.zone ?? null },
    permit,
  };
}

export function permitRounds(): Round[] {
  const defects = shuffle(Object.keys(REASON) as Defect[]).slice(0, 4);
  return shuffle<Defect | null>([...defects, null, null]).map(permitRound);
}

const ROLES: RoleId[] = ['vozac', 'followme', 'parker', 'kontrolor'];

/** The correct option is always first; options are shuffled when shown. */
export const DRIVER_QUESTIONS: BankQuestion[] = (
  [
    ['dr_cat1', 'dr_cat', DRIVER_REF.adp('4'),
      tx('Imaš ADP dokument CAT 1. Gdje smiješ da voziš?', 'You hold a CAT 1 ADP. Where may you drive?'),
      [tx('Po platformama i servisnim saobraćajnicama', 'On the aprons and service roads'), tx('Svuda unutar ograde', 'Anywhere inside the fence'), tx('Po rulnoj stazi „A“, ali ne i po PSS', 'On TWY “A” but not on the runway'), tx('Duž zaštitne ograde i oko PSS', 'Along the fence and around the runway')],
      tx('CAT 1 ne važi za manevarske površine, prostor oko njih ni put duž ograde. Za to treba CAT 2.', 'CAT 1 does not cover the manoeuvring area, its surroundings or the fence road. Those need CAT 2.')],
    ['dr_ve', 'dr_cat', DRIVER_REF.adp('4'),
      tx('Šta znači oznaka VE na ADP dokumentu?', 'What does VE on the ADP mean?'),
      [tx('Smiješ upravljati vozilima i sredstvima', 'You may operate vehicles and equipment'), tx('Smiješ voziti samo električna vozila', 'You may drive electric vehicles only'), tx('Smiješ voziti samo uz pratnju', 'You may drive only with an escort'), tx('Smiješ voziti i po PSS', 'You may also drive on the runway')],
      tx('V je vozilo, a E oprema. Gdje smiješ da voziš određuje kategorija, a ne ova oznaka.', 'V is vehicle and E is equipment. Where you may drive depends on the category, not on this mark.')],
    ['dr_docs', 'dr_docs', DRIVER_REF.adp('5'),
      tx('Koja dva dokumenta moraju biti kod tebe dok voziš na platformi?', 'Which two documents must you carry while driving on the apron?'),
      [tx('ADP i civilna vozačka dozvola', 'The ADP and your driving licence'), tx('ADP i lična karta', 'The ADP and an identity card'), tx('Vozačka dozvola i radni nalog', 'Your driving licence and a work order'), tx('Samo ADP, on mijenja vozačku', 'Only the ADP, it replaces the licence')],
      tx('Ako bilo koji od njih nije kod tebe, ne smiješ upravljati vozilom.', 'If you do not have either one with you, you may not drive.')],
    ['dr_valid', 'dr_valid', DRIVER_REF.adp('7'),
      tx('ID kartica ti važi do marta, a potvrda ADT do januara. Ostalo važi duže. Do kada važi ADP?', 'Your ID card is valid until March and your ADT certificate until January. The rest lasts longer. How long is the ADP valid?'),
      [tx('Do januara', 'Until January'), tx('Do marta', 'Until March'), tx('Godinu dana od izdavanja', 'One year from issue'), tx('Dok traje radni odnos', 'As long as you are employed')],
      tx('Rok ADP-a određuje dokument koji prvi ističe.', 'The ADP runs until the first of the underlying documents expires.')],
    ['dr_radio', 'dr_radio', DRIVER_REF.statement,
      tx('Na manevarskoj si površini i izgubiš radio-vezu sa AKL. Šta radiš?', 'You are on the manoeuvring area and lose radio contact with ATC. What do you do?'),
      [tx('Najkraćim putem se sklanjam na sigurnu udaljenost', 'Take the shortest way to a safe distance'), tx('Ostajem u mjestu dok se veza ne vrati', 'Stay where I am until contact returns'), tx('Završavam posao, pa javljam', 'Finish the job, then report'), tx('Vozim do PSS da me vide iz tornja', 'Drive to the runway so the tower can see me')],
      tx('Van manevarskih površina ostaješ dok sa AKL ne stupiš u kontakt na drugi način.', 'Stay off the manoeuvring area until you reach ATC by other means.')],
    ['dr_alcohol', 'dr_alcohol', DRIVER_REF.statement,
      tx('Služba bezbjednosti traži da se testiraš na alkohol prije vožnje. Šta je tvoja obaveza?', 'The Security Service asks you to take an alcohol test before driving. What is your obligation?'),
      [tx('Da se podvrgnem testiranju', 'To take the test'), tx('Da odbijem ako nijesam pio', 'To refuse if I have not been drinking'), tx('Da tražim odlaganje do kraja smjene', 'To ask for it after the shift'), tx('Da pozovem poslodavca da odluči', 'To let my employer decide')],
      tx('Na to pristaješ potpisom na Izjavi. Pod uticajem alkohola ili opojnih sredstava ne smije se upravljati.', 'You agree to this when signing the statement. Nobody may drive under the influence of alcohol or drugs.')],
    ['dr_loose', 'dr_loose', DRIVER_REF.statement,
      tx('Na prikolici su nevezane trake i prazna ambalaža, a treba da kreneš ka manevarskoj površini. Šta je ispravno?', 'There are loose straps and empty packaging on the trailer and you are heading for the manoeuvring area. What is right?'),
      [tx('Sklanjam sve što može da otpadne, pa krećem', 'Remove everything that could fall off, then go'), tx('Vozim sporije da ne odleti', 'Drive more slowly so it stays on'), tx('Pokupim ako nešto padne', 'Pick it up if something falls'), tx('Pokrijem ceradom bez vezivanja', 'Cover it with an untied sheet')],
      tx('Vozilo mora biti ispravno i bez slobodnih djelova koji mogu postati FOD.', 'The vehicle must be serviceable and free of loose parts that could become FOD.')],
    ['dr_return', 'dr_return', DRIVER_REF.statement,
      tx('Prelaziš na radno mjesto gdje ti vožnja više ne treba. Šta je sa ADP dokumentom?', 'You move to a job where you no longer need to drive. What happens to the ADP?'),
      [tx('Odmah ga vraćam Službi bezbjednosti', 'I return it to the Security Service at once'), tx('Zadržavam ga dok ne istekne', 'I keep it until it expires'), tx('Predajem ga kolegi koji me mijenja', 'I hand it to my replacement'), tx('Uništavam ga', 'I destroy it')],
      tx('Isto važi i kada prestane radni odnos.', 'The same applies when employment ends.')],
    ['dr_lost', 'dr_return', DRIVER_REF.statement,
      tx('Izgubio si ADP dokument. Koga obavještavaš i kada?', 'You have lost your ADP. Whom do you tell and when?'),
      [tx('Službu bezbjednosti, odmah', 'The Security Service, at once'), tx('Šefa, na kraju mjeseca', 'My supervisor, at the end of the month'), tx('AKL, preko kanala 1', 'ATC, on channel 1'), tx('Nikoga, dok ne istekne', 'Nobody, until it expires')],
      tx('Dok ne dobiješ novi dokument, ne smiješ da voziš.', 'You may not drive until you receive a new one.')],
    ['dr_escort', 'dr_escort', DRIVER_REF.escort,
      tx('Kamion izvođača ima karticu „PRAĆENO VOZILO“. Kako se kreće po platformi?', 'A contractor’s truck has a “PRAĆENO VOZILO” (escorted vehicle) card. How does it move on the apron?'),
      [tx('Stalno u pratnji odobrenog vozila', 'Always escorted by an approved vehicle'), tx('Samostalno, ako poznaje put', 'On its own if the driver knows the way'), tx('Samostalno, ali sporije', 'On its own but slowly'), tx('Uz pratnju samo pri ulasku', 'Escorted only on entry')],
      tx('Vozač vozila koje prati mora imati odobrenje za površine kojima se kreću.', 'The driver of the escorting vehicle must be authorised for the areas they use.')],
    ['dr_defect', 'dr_defect', DRIVER_REF.approval,
      tx('Na vozilu sa odobrenjem za manevarske površine otkazala je radio-stanica. Šta slijedi?', 'The radio has failed on a vehicle approved for the manoeuvring area. What follows?'),
      [tx('Obavještava se operator aerodroma, a vozilo tamo može samo uz pratnju', 'The aerodrome operator is told and the vehicle may go there only with an escort'), tx('Vozilo nastavlja uz mobilni telefon', 'The vehicle carries on with a mobile phone'), tx('Odobrenje važi do kraja godine bez izmjena', 'The approval stays valid until the end of the year'), tx('Vozi se samo noću', 'It is driven only at night')],
      tx('Uslovi za odobrenje moraju biti ispunjeni sve vrijeme, ne samo na dan izdavanja.', 'The conditions for approval must be met all the time, not only on the day of issue.')],
    ['dr_priority', 'dr_priority', DRIVER_REF.rules('(b)'),
      tx('Vatrogasna vozila idu ka avionu u nevolji i nailaze na tebe. Ko ima prednost?', 'Fire vehicles are heading for an aircraft in distress and come towards you. Who has priority?'),
      [tx('Vatrogasna vozila, nad svim vozilima na zemlji', 'The fire vehicles, over all vehicles on the ground'), tx('Ko prvi stigne do raskrsnice', 'Whoever reaches the junction first'), tx('Vozilo koje dolazi sa desne strane', 'The vehicle coming from the right'), tx('Cistijerna, zbog tereta', 'The tanker, because of its load')],
      tx('Vozilima hitnih službi koja idu u pomoć vazduhoplovu osigurava se prednost nad svim ostalim vozilima.', 'Emergency vehicles going to help an aircraft are given priority over all other vehicles.')],
    ['dr_phone', 'dr_phone', DRIVER_REF.rules('(h)(2)'),
      tx('Voziš po servisnoj saobraćajnici i zvoni ti telefon. Šta radiš?', 'You are driving on the service road and your phone rings. What do you do?'),
      [tx('Ne javljam se dok ne stanem na sigurnom mjestu', 'I do not answer until I have stopped in a safe place'), tx('Javljam se kratko', 'I answer briefly'), tx('Gledam ko zove i nastavljam', 'I check who is calling and drive on'), tx('Usporim i pišem poruku', 'I slow down and send a message')],
      tx('Vozač ne smije biti ometan dok vozi. Na maloj platformi punoj ljudi i vozila dovoljna je sekunda nepažnje.', 'The driver must not be distracted while driving. On a small apron full of people and vehicles one second of inattention is enough.')],
    ['dr_apron', 'dr_yield', DRIVER_REF.rules('(g)'),
      tx('Voziš po platformi, a avion upravo izguravaju sa pozicije. Ko čeka?', 'You are driving on the apron while an aircraft is being pushed back. Who waits?'),
      [tx('Ja, avion ima prednost', 'I do, the aircraft has priority'), tx('Avion, ja sam već na saobraćajnici', 'The aircraft, I am already on the road'), tx('Niko, ima mjesta za oboje', 'Nobody, there is room for both'), tx('Ko ima veću brzinu, prolazi prvi', 'Whoever is faster goes first')],
      tx('Na platformi se propuštaju vozila hitnih službi i avioni koji voze, spremaju se za voženje, ili ih guraju ili vuku.', 'On the apron you give way to emergency vehicles and to aircraft that are taxiing, about to taxi, or being pushed or towed.')],
    ['dr_tow', 'dr_yield', DRIVER_REF.rules('(b)'),
      tx('Na manevarskoj si površini u službenom vozilu i nailaziš na traktor koji vuče avion. Ko propušta?', 'You are in a service vehicle on the manoeuvring area and meet a tractor towing an aircraft. Who gives way?'),
      [tx('Ja propuštam traktor sa avionom', 'I give way to the tractor with the aircraft'), tx('Traktor propušta mene', 'The tractor gives way to me'), tx('Propušta onaj ko dolazi sa lijeve strane', 'Whoever comes from the left gives way'), tx('Oboje stajemo dok se ne dogovorimo rukom', 'We both stop and settle it by hand signals')],
      tx('Vozilo koje ne vuče propušta vozilo koje vuče avion. Uputstva KL uvijek imaju prednost.', 'A vehicle that is not towing gives way to one towing an aircraft. ATC instructions always come first.')],
    ['dr_lost_way', 'dr_lost_way', DRIVER_REF.rules('(d)'),
      tx('Na manevarskoj si površini po magli i više nisi siguran gdje se nalaziš. Šta radiš?', 'You are on the manoeuvring area in fog and no longer sure where you are. What do you do?'),
      [tx('Javim KL posljednju poznatu poziciju i sklonim se sa staze', 'Tell ATC my last known position and leave the runway or taxiway'), tx('Vozim polako dok ne prepoznam mjesto', 'Drive slowly until I recognise the place'), tx('Pozovem kolegu telefonom', 'Phone a colleague'), tx('Stanem gdje sam i ugasim svjetla', 'Stop where I am and switch off the lights')],
      tx('Odmah napusti PSS ili rulnu stazu na sigurnu udaljenost, osim ako KL kaže drugačije, i tamo stani.', 'Leave the runway or taxiway at once to a safe distance unless ATC says otherwise, and stop there.')],
    ['dr_tired', 'dr_tired', DRIVER_REF.practice,
      tx('Kraj je duge ljetnje smjene i primjećuješ da ti pada koncentracija. Treba još da voziš stepenice. Šta je ispravno?', 'It is the end of a long summer shift and you notice your concentration slipping. You still have to drive the stairs. What is right?'),
      [tx('Kažem šefu smjene prije nego što sjednem za volan', 'Tell the shift supervisor before getting behind the wheel'), tx('Vozim brže da završim', 'Drive faster to finish'), tx('Popijem kafu i nikome ne kažem', 'Have a coffee and tell nobody'), tx('Vozim bez wingmana da uštedim vrijeme', 'Drive without a wingman to save time')],
      tx('Umor usporava reakciju i procjenu razmaka. Bolje je zamijeniti vozača nego prijaviti štetu.', 'Fatigue slows your reactions and your judgement of distance. It is better to swap drivers than to report damage.')],
  ] as [string, string, string, Txt, Txt[], Txt][]
).map(([id, group, ref, q, options, why]) => ({ id, group, mission: 'driver', roles: ROLES, ref, q, options, why }));
