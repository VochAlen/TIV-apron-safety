import { STORM_REF } from './storm';
import { type BankQuestion, type RoleId, tx, type Txt } from '../game/types';

const FUEL = 'ADR.OPS.D.060';
const PRACTICE = STORM_REF.practice;

/* ------------------------------------------------------------------ */
/* Točenje goriva: ADR.OPS.D.060 (b)(1)–(8)                             */
/* ------------------------------------------------------------------ */
export type RefuelSpot = 'sparks' | 'gpu' | 'path' | 'bond' | 'spill' | 'exit' | 'extinguisher';

/** Stanja koja mogu biti pogrešna. Aparat za gašenje je uvijek ispravan. */
export const REFUEL_HAZARDS: RefuelSpot[] = ['sparks', 'gpu', 'path', 'bond', 'spill', 'exit'];

export const REFUEL_INFO: Record<RefuelSpot, { ref: string; bad: Txt; why: Txt; fine: Txt }> = {
  sparks: {
    ref: `${FUEL} (b)(1)`,
    bad: tx('Alat koji varniči', 'Tool making sparks'),
    why: tx('U zoni točenja su zabranjeni otvoreni plamen i alat koji varniči. Rad se odmah prekida.', 'Open flames and sparking tools are banned in the refuelling zone. The work stops at once.'),
    fine: tx('Radnik samo nadgleda, to je u redu.', 'The worker is only watching, that is fine.'),
  },
  gpu: {
    ref: `${FUEL} (b)(2)`,
    bad: tx('Startovanje GPU-a', 'GPU being started'),
    why: tx('Agregat se ne pokreće dok traje točenje.', 'A ground power unit must not be started during refuelling.'),
    fine: tx('GPU je isključen, to je u redu.', 'The GPU is off, that is fine.'),
  },
  path: {
    ref: `${FUEL} (b)(3)`,
    bad: tx('Vozilo ispred cistijerne', 'Vehicle in front of the tanker'),
    why: tx('Cistijerna mora imati slobodan put da se brzo skloni od aviona.', 'The tanker needs a clear path to leave the aircraft quickly.'),
    fine: tx('Traktor ne smeta cistijerni, to je u redu.', 'The tractor is not in the way, that is fine.'),
  },
  bond: {
    ref: `${FUEL} (b)(4)`,
    bad: tx('Kabl za izjednačenje potencijala nije spojen', 'Bonding cable not connected'),
    why: tx('Avion i cistijerna moraju biti pravilno povezani, inače statički elektricitet može napraviti varnicu.', 'The aircraft and the tanker must be bonded correctly, otherwise static electricity can cause a spark.'),
    fine: tx('Kabl spaja cistijernu i avion, to je u redu.', 'The cable connects the tanker and the aircraft, that is fine.'),
  },
  spill: {
    ref: `${FUEL} (b)(5)`,
    bad: tx('Izliveno gorivo', 'Fuel spill'),
    why: tx('Točenje se zaustavlja i odmah se obavještava lice koje nadgleda točenje.', 'Refuelling stops and the refuelling supervisor is told at once.'),
    fine: tx('Površina je čista.', 'The surface is clean.'),
  },
  exit: {
    ref: `${FUEL} (b)(6)`,
    bad: tx('Oprema ispred izlaza', 'Equipment in front of an exit'),
    why: tx('Putnici su u avionu, pa prostor ispod izlaza mora biti slobodan za evakuaciju.', 'Passengers are on board, so the area below the exits must be clear for evacuation.'),
    fine: tx('Kolica ne zatvaraju izlaz, to je u redu.', 'The cart does not block an exit, that is fine.'),
  },
  extinguisher: {
    ref: `${FUEL} (b)(7)`,
    bad: tx('Aparat za gašenje', 'Fire extinguisher'),
    why: tx('', ''),
    fine: tx('Aparat za gašenje je pri ruci, tako treba.', 'The fire extinguisher is at hand, as it should be.'),
  },
};

const FUEL_ROLES: RoleId[] = ['vozac', 'kontrolor', 'dispecer', 'parker'];

/** The correct option is always first; options are shuffled when shown. */
export const REFUEL_QUESTIONS: BankQuestion[] = (
  [
    ['rf_tool', 'rf_tool', `${FUEL} (b)(1)`,
      tx('Mehaničar hoće da koristi električnu brusilicu pored aviona koji toči gorivo. Šta kažeš?', 'A mechanic wants to use an electric grinder next to an aircraft being refuelled. What do you say?'),
      [tx('Nije dozvoljeno dok se točenje ne završi', 'Not allowed until refuelling is finished'), tx('Može, ako stoji uz vjetar', 'Allowed if he stands upwind'), tx('Može, ako ima rukavice', 'Allowed if he wears gloves'), tx('Može, ako u avionu nema putnika', 'Allowed if no passengers are on board')],
      tx('Alat koji može da varniči zabranjen je u zoni točenja, bez izuzetka.', 'Tools that can spark are banned in the refuelling zone, without exception.')],
    ['rf_gpu', 'rf_gpu', `${FUEL} (b)(2)`,
      tx('Točenje je u toku, a posada traži struju sa GPU-a koji još nije pokrenut. Šta radiš?', 'Refuelling is under way and the crew asks for power from a GPU that is not running yet. What do you do?'),
      [tx('Čekam kraj točenja, pa ga pokrećem', 'Wait until refuelling ends, then start it'), tx('Pokrećem ga odmah, posada odlučuje', 'Start it now, the crew decides'), tx('Pokrećem ga iza cistijerne', 'Start it behind the tanker'), tx('Pokrećem ga uz aparat za gašenje', 'Start it with an extinguisher at hand')],
      tx('Pokretanje agregata tokom točenja je zabranjeno.', 'Starting a ground power unit during refuelling is prohibited.')],
    ['rf_path', 'rf_path', `${FUEL} (b)(3)`,
      tx('Gdje ne smiješ da ostaviš vozilo dok cistijerna toči gorivo?', 'Where must you not leave a vehicle while the tanker is refuelling?'),
      [tx('Na putu kojim cistijerna izlazi', 'On the path the tanker leaves by'), tx('Na obilježenom mjestu za opremu', 'In the marked equipment area'), tx('Iza servisne saobraćajnice', 'Behind the service road'), tx('Na susjednoj praznoj poziciji', 'On the empty adjacent stand')],
      tx('U opasnosti cistijerna i ljudi moraju brzo da se udalje od aviona.', 'In an emergency the tanker and people must get away from the aircraft quickly.')],
    ['rf_spill', 'rf_spill', `${FUEL} (b)(5)`,
      tx('Vidiš da gorivo curi na platformu ispod krila. Šta je prvo?', 'You see fuel leaking onto the apron under the wing. What comes first?'),
      [tx('Zaustaviti točenje i obavijestiti lice koje ga nadgleda', 'Stop refuelling and tell the person supervising it'), tx('Oprati mrlju vodom', 'Wash the spill with water'), tx('Skloniti cistijernu u bazu', 'Drive the tanker back to base'), tx('Završiti točenje, pa prijaviti', 'Finish refuelling, then report')],
      tx('Prvo se zaustavlja dotok goriva, a informacija mora brzo stići do lica koje nadgleda točenje.', 'The flow of fuel stops first and the supervisor must be told quickly.')],
    ['rf_exit', 'rf_exit', `${FUEL} (b)(6)`,
      tx('Avion toči gorivo dok su putnici u njemu. Šta mora biti slobodno oko aviona?', 'An aircraft is refuelled with passengers on board. What must be clear around it?'),
      [tx('Prostor ispred izlaza za evakuaciju', 'The area in front of the evacuation exits'), tx('Samo prostor ispred nosa', 'Only the area in front of the nose'), tx('Samo prostor iza repa', 'Only the area behind the tail'), tx('Ništa posebno, putnici ostaju u avionu', 'Nothing special, passengers stay on board')],
      tx('Oprema ne smije zatvoriti izlaze dok putnici ulaze, izlaze ili su u avionu.', 'Equipment must not block exits while passengers board, disembark or remain on board.')],
    ['rf_ext', 'rf_ext', `${FUEL} (b)(7)`,
      tx('Cistijerna je na poziciji, ali aparata za gašenje nema. Može li točenje da počne?', 'The tanker is in position but there is no fire extinguisher. May refuelling start?'),
      [tx('Ne, odgovarajući aparat mora biti pri ruci', 'No, a suitable extinguisher must be at hand'), tx('Da, vatrogasna stanica je blizu', 'Yes, the fire station is close'), tx('Da, ako se toči manje od 1000 litara', 'Yes, if it is less than 1000 litres'), tx('Da, ako pada kiša', 'Yes, if it is raining')],
      tx('Aparat služi za prvu intervenciju, prije dolaska vatrogasaca.', 'The extinguisher is for first response, before the fire service arrives.')],
    ['rf_spill_start', 'rf_spill2', PRACTICE,
      tx('Gorivo se izlilo i došlo do tvog parkiranog vozila. Šta radiš?', 'Spilled fuel has reached your parked vehicle. What do you do?'),
      [tx('Ne palim motor, udaljavam se i sačekam VSS', 'Do not start the engine, move away and wait for the fire service'), tx('Palim motor i brzo odlazim', 'Start the engine and leave quickly'), tx('Palim motor da provjerim da li radi', 'Start the engine to check it works'), tx('Prevozim ga preko mrlje polako', 'Drive slowly over the spill')],
      tx('Varnica pri paljenju motora može zapaliti pare goriva.', 'A spark when starting the engine can ignite fuel vapour.')],
  ] as [string, string, string, Txt, Txt[], Txt][]
).map(([id, group, ref, q, options, why]) => ({ id, group, mission: 'refuel', roles: FUEL_ROLES, ref, q, options, why }));

/* ------------------------------------------------------------------ */
/* Stepenice i prilaz avionu                                           */
/* ------------------------------------------------------------------ */
export const STAIRS_REF = {
  practice: PRACTICE,
  guide: 'EASA AMC2 GH.OPS.305, od 27. 3. 2028.',
  stand: 'EASA AMC1 GH.OPS.405, od 27. 3. 2028.',
  brake: 'PRO.03.07, 5.5',
};

/** Metres between the bumper and the fuselage. Industry guideline (IATA IGOM): 5 cm, about two fingers. */
export const STAIRS_GAP = { min: 0.03, max: 0.08 };
/** Full stop as a brake check, not closer than 5 m to the aircraft. */
export const BRAKE_ZONE = { near: 5, far: 7.5 };

const STAIR_ROLES: RoleId[] = ['vozac', 'parker', 'kontrolor', 'stjuardesa'];

export const STAIRS_QUESTIONS: BankQuestion[] = (
  [
    ['sr_gap', 'sr_gap', STAIRS_REF.practice,
      tx('Koliki razmak ostavljaš između odbojnika stepenica i oplate aviona?', 'What gap do you leave between the stairs bumper and the aircraft skin?'),
      [tx('Oko 5 cm, širina dva prsta', 'About 5 cm, two fingers wide'), tx('Nikakav, odbojnik se priljubi', 'None, the bumper is pressed on'), tx('Oko pola metra', 'About half a metre'), tx('Koliko god, važno je da vrata mogu da se otvore', 'Any, as long as the door opens')],
      tx('Dodir može oštetiti oplatu, a prevelik razmak je opasnost od pada. Naše AVIOGEI stepenice nemaju senzor blizine, pa razmak procjenjuješ sam.', 'Contact can damage the skin and too wide a gap is a fall hazard. Our AVIOGEI stairs have no proximity sensor, so you judge the gap yourself.')],
    ['sr_move', 'sr_gap', STAIRS_REF.practice,
      tx('Zašto stepenice ne smiju biti priljubljene uz avion?', 'Why must the stairs not be pressed against the aircraft?'),
      [tx('Avion se spušta i podiže tokom utovara i točenja', 'The aircraft sinks and rises during loading and refuelling'), tx('Da putnici imaju više vazduha', 'So passengers get more air'), tx('Da bi se čuo motor', 'So the engine can be heard'), tx('Zbog lakšeg pranja aviona', 'To make washing the aircraft easier')],
      tx('Priljubljena oprema tada struže ili pritiska oplatu. Oštećenje se nekad i ne vidi, pa se svaki dodir prijavljuje.', 'Equipment pressed on then scrapes or pushes the skin. The damage may not be visible, so every contact is reported.')],
    ['sr_guide', 'sr_guide', STAIRS_REF.practice,
      tx('Odvajaš samohodne stepenice od aviona i ideš unazad. Ko te navodi?', 'You are moving self-propelled stairs away from the aircraft in reverse. Who guides you?'),
      [tx('Wingman, koga vidim cijelo vrijeme', 'A wingman I can see the whole time'), tx('Niko, dovoljni su retrovizori', 'Nobody, the mirrors are enough'), tx('Putnik sa stepenica', 'A passenger from the stairs'), tx('Pilot iz kabine', 'The pilot from the cockpit')],
      tx('Vozač slabo vidi iza sebe, a platforma je mala i uska. Ljeti je na njoj mnogo vozila i putnika, zato se preporučuje wingman.', 'The driver sees little behind him and the apron is small and narrow. In summer it is full of vehicles and passengers, so a wingman is recommended.')],
    ['sr_lost', 'sr_guide', STAIRS_REF.guide,
      tx('Voziš unazad i odjednom više ne vidiš wingmana. Šta radiš?', 'You are reversing and suddenly cannot see the wingman. What do you do?'),
      [tx('Odmah stajem dok ga ponovo ne vidim', 'Stop at once until I see him again'), tx('Nastavljam sporije', 'Carry on more slowly'), tx('Trubim i nastavljam', 'Sound the horn and carry on'), tx('Skrećem da ga pronađem', 'Turn to look for him')],
      tx('Kada se izgubi vizuelni kontakt sa licem koje navodi, kretanje se odmah prekida.', 'When visual contact with the guide person is lost, movement stops immediately.')],
    ['sr_side', 'sr_side', STAIRS_REF.practice,
      tx('Ti si wingman. Gdje stojiš dok stepenice idu unazad?', 'You are the wingman. Where do you stand while the stairs reverse?'),
      [tx('Sa strane, gdje me vozač vidi', 'To the side, where the driver can see me'), tx('Tačno iza stepenica', 'Directly behind the stairs'), tx('Između stepenica i aviona', 'Between the stairs and the aircraft'), tx('Na platformi stepenica', 'On the stairs platform')],
      tx('Iza vozila ili između vozila i aviona možeš biti prignječen.', 'Behind the vehicle or between it and the aircraft you can be crushed.')],
    ['sr_door', 'sr_door', STAIRS_REF.practice,
      tx('Šta moraš provjeriti prije nego što odmakneš stepenice od aviona?', 'What must you check before moving the stairs away from the aircraft?'),
      [tx('Da su vrata zatvorena i da na stepenicama nema nikoga', 'That the door is closed and nobody is on the stairs'), tx('Da je prtljag utovaren', 'That the baggage is loaded'), tx('Da je cistijerna otišla', 'That the tanker has left'), tx('Da je kapetan mahnuo', 'That the captain has waved')],
      tx('Iz istrage AAIB o Boeingu 737 G-TAWB: stepenice su odmaknute dok su vrata bila otvorena i radnica je pala na platformu.', 'From the AAIB investigation of Boeing 737 G-TAWB: the stairs were moved with the door open and a dispatcher fell to the apron.')],
    ['sr_pre', 'sr_pre', STAIRS_REF.practice,
      tx('Kada pregledaš vozilo ili opremu za opsluživanje?', 'When do you check a servicing vehicle or equipment?'),
      [tx('Prije nego što krenem ka parking poziciji', 'Before setting off to the stand'), tx('Kada stignem do aviona', 'When I reach the aircraft'), tx('Na kraju smjene', 'At the end of the shift'), tx('Samo kada nešto čudno zazvuči', 'Only when something sounds odd')],
      tx('Kvar kočnica ili upravljača mora se otkriti dok je vozilo daleko od aviona i putnika.', 'A brake or steering fault must be found while the vehicle is far from the aircraft and passengers.')],
    ['sr_pre_leak', 'sr_pre', STAIRS_REF.practice,
      tx('Ispod stepenica je svježa mrlja hidrauličnog ulja, a avion čeka. Šta radiš?', 'There is a fresh patch of hydraulic oil under the stairs and an aircraft is waiting. What do you do?'),
      [tx('Ne koristim ih, prijavljujem kvar i uzimam druge', 'Do not use them, report the fault and take another set'), tx('Odvezem se polako do aviona', 'Drive slowly to the aircraft'), tx('Dolijem ulje i krenem', 'Top up the oil and go'), tx('Prijavim poslije leta', 'Report it after the flight')],
      tx('Hidraulika podiže stepenice, a često i koči. Curenje je uz to FOD i klizava površina.', 'Hydraulics raise the stairs and often brake them too. A leak is also contamination and a slippery surface.')],
    ['sr_pre_ext', 'sr_pre', STAIRS_REF.practice,
      tx('Na vozilu nema protivpožarnog aparata. Sve ostalo je ispravno. Može li na platformu?', 'The vehicle has no fire extinguisher. Everything else works. May it go on the apron?'),
      [tx('Ne, dok aparat ne bude na mjestu', 'No, until the extinguisher is in place'), tx('Da, na poziciji ima drugih aparata', 'Yes, there are others at the stand'), tx('Da, ako se ne toči gorivo', 'Yes, if there is no refuelling'), tx('Da, samo jednu vožnju', 'Yes, for one trip only')],
      tx('Aparat je dio pregleda prije kretanja, kao i kočnice i svjetla.', 'The extinguisher is part of the check before setting off, like the brakes and lights.')],
    ['sr_brake', 'sr_brake', STAIRS_REF.practice,
      tx('Voziš stepenice ka avionu. Šta radiš na najmanje 5 metara od njega?', 'You are driving the stairs to the aircraft. What do you do at least 5 metres from it?'),
      [tx('Potpuno stanem i provjerim kočnice', 'Come to a full stop and check the brakes'), tx('Ubrzam da završim ranije', 'Speed up to finish sooner'), tx('Ugasim motor i pustim da se dokotrlja', 'Switch off and let it roll'), tx('Podignem platformu u vožnji', 'Raise the platform while moving')],
      tx('Ako kočnice ne rade ili je podloga klizava, to moraš saznati prije aviona.', 'If the brakes fail or the surface is slippery, you must find out before you reach the aircraft.')],
    ['sr_beacon', 'sr_beacon', STAIRS_REF.practice,
      tx('Avion je stao na poziciji, ali anti-collision svjetlo još radi. Kada prilaziš stepenicama?', 'The aircraft has stopped on the stand but the anti-collision light is still on. When do you approach with the stairs?'),
      [tx('Kada se motori i svjetlo ugase', 'When the engines and the light are off'), tx('Odmah, avion više ne ide', 'At once, the aircraft is no longer moving'), tx('Kada se otvore vrata', 'When the door opens'), tx('Kada prvi putnik mahne', 'When the first passenger waves')],
      tx('Upaljeno svjetlo znači da motori mogu još da rade.', 'The light on means the engines may still be running.')],
    ['sr_stand', 'sr_stand', STAIRS_REF.stand,
      tx('Avion ulazi na poziciju. Gdje čekaju stepenice?', 'An aircraft is entering the stand. Where do the stairs wait?'),
      [tx('Van pozicije, dalje od putanje aviona', 'Off the stand, clear of the aircraft path'), tx('Uz mjesto gdje će biti vrata', 'Next to where the door will be'), tx('Na liniji vodilji', 'On the lead-in line'), tx('Ispod očekivanog položaja krila', 'Under the expected wing position')],
      tx('Prije dolaska na poziciji ne smije biti opreme ni ljudi, osim onih koji učestvuju u prihvatu.', 'Before arrival there must be no equipment or people on the stand except those assisting the arrival.')],
    ['sr_hand', 'sr_hand', STAIRS_REF.brake,
      tx('Stepenice su na mjestu i izlaziš iz kabine. Šta prvo aktiviraš?', 'The stairs are in place and you leave the cab. What do you set first?'),
      [tx('Ručnu kočnicu', 'The parking brake'), tx('Rotaciono svjetlo', 'The rotating beacon'), tx('Sirenu', 'The horn'), tx('Brisače', 'The wipers')],
      tx('Vozila u opsluživanju moraju imati aktiviranu ručnu kočnicu, a stabilizatore ili podmetače kada to traži procedura ili proizvođač.', 'Vehicles in servicing must have the parking brake set, plus stabilisers or chocks when the procedure or manufacturer requires them.')],
    ['sr_chock', 'sr_chock', STAIRS_REF.practice,
      tx('Kada prilaziš nosnom točku da postaviš podmetače?', 'When do you approach the nose wheel to place the chocks?'),
      [tx('Tek kada avion potpuno stane', 'Only once the aircraft has fully stopped'), tx('Dok se avion još polako kreće', 'While the aircraft is still moving slowly'), tx('Prije dolaska aviona', 'Before the aircraft arrives'), tx('Kada izađu svi putnici', 'After all passengers have left')],
      tx('Poslije postavljanja obavijesti posadu da su podmetači na mjestu.', 'Once they are in place, tell the crew that the chocks are in.')],
  ] as [string, string, string, Txt, Txt[], Txt][]
).map(([id, group, ref, q, options, why]) => ({ id, group, mission: 'stairs', roles: STAIR_ROLES, ref, q, options, why }));

/** Pregled prije kretanja ka poziciji. `bad` je nalaz sa kojim se sredstvo ne koristi. */
export const PRECHECK: { id: string; label: Txt; good: Txt; bad: Txt }[] = [
  { id: 'brakes', label: tx('Kočnice', 'Brakes'), good: tx('Pedala je čvrsta, ručna drži vozilo.', 'The pedal is firm and the parking brake holds.'), bad: tx('Pedala propada do poda.', 'The pedal sinks to the floor.') },
  { id: 'lights', label: tx('Svjetla', 'Lights'), good: tx('Farovi, stop i rotaciono svjetlo rade.', 'Headlights, brake lights and beacon work.'), bad: tx('Rotaciono svjetlo ne radi.', 'The beacon does not work.') },
  { id: 'steering', label: tx('Upravljač', 'Steering'), good: tx('Točkovi prate volan bez praznog hoda.', 'The wheels follow the steering without play.'), bad: tx('Volan ima veliki prazan hod.', 'The steering has a lot of play.') },
  { id: 'fluids', label: tx('Nivo fluida', 'Fluid levels'), good: tx('Motorno i hidraulično ulje i rashladna tečnost su između oznaka.', 'Engine oil, hydraulic oil and coolant are between the marks.'), bad: tx('Hidraulično ulje je ispod oznake MIN.', 'The hydraulic oil is below the MIN mark.') },
  { id: 'leaks', label: tx('Curenje', 'Leaks'), good: tx('Podloga ispod vozila je suva.', 'The ground below the vehicle is dry.'), bad: tx('Ispod vozila je svježa masna mrlja.', 'There is a fresh oily patch below the vehicle.') },
  { id: 'ext', label: tx('PP aparat', 'Fire extinguisher'), good: tx('Na mjestu je, plomba je cijela, kazaljka u zelenom polju.', 'In place, seal intact, needle in the green.'), bad: tx('Kazaljka je u crvenom polju.', 'The needle is in the red.') },
  { id: 'tyres', label: tx('Gume', 'Tyres'), good: tx('Nema oštećenja, blata ni kamenčića.', 'No damage, mud or stones.'), bad: tx('Na prednjoj gumi je duboka posjekotina.', 'The front tyre has a deep cut.') },
  { id: 'bumper', label: tx('Odbojnici i ograda', 'Bumpers and rails'), good: tx('Guma odbojnika je cijela, ograda je čvrsta.', 'The bumper rubber is intact and the rails are firm.'), bad: tx('Guma odbojnika je otpala i vidi se metal.', 'The bumper rubber is missing and bare metal shows.') },
];

/** Live state of the stairs drill. The panel writes it, the 3D scene reads it every frame. */
export interface StairsSim {
  /** Metres from the bumper to the fuselage. */
  gap: number;
  beacon: boolean;
  doorOpen: boolean;
  /** Somebody still on the platform. */
  person: boolean;
  wingman: 'none' | 'come' | 'stop' | 'gone';
  crossing: boolean;
}
