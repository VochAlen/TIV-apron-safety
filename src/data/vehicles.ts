import { type BankQuestion, type RoleId, type Round, shuffle, tx, type Txt } from '../game/types';

/** Procedura o pravilima kretanja vozila i vuči vazduhoplova na aerodromu Tivat, izdanje 01/00. */
export const VEHICLE_REF = (p: string) => `Procedura o kretanju vozila, ${p}`;

/** Ograničenja brzine, tačka 5.3. Jedino mjesto gdje se brojevi mijenjaju. */
export const SPEED = { aircraft: 5, emptyStand: 15, road: 30, taxilane: 30, twy: 40, runway: 60, runwayMax: 80 };

export const SPEED_TABLE: { kmh: number; place: Txt }[] = [
  { kmh: SPEED.aircraft, place: tx('Prilaz avionu ili prolaz u njegovoj blizini', 'Approaching an aircraft or passing close to it') },
  { kmh: SPEED.emptyStand, place: tx('Parking pozicija bez aviona', 'Stand with no aircraft') },
  { kmh: SPEED.road, place: tx('Servisna saobraćajnica', 'Service road') },
  { kmh: SPEED.taxilane, place: tx('Rulna staza do parkirnog mjesta', 'Stand taxilane') },
  { kmh: SPEED.twy, place: tx('Rulne staze „A“ i „B“', 'TWY “A” and “B”') },
  { kmh: SPEED.runway, place: tx('Poletno-sletna staza', 'Runway') },
];

const LIMITS = [...new Set(SPEED_TABLE.map((s) => s.kmh))].sort((a, b) => a - b);

const CASES: { id: string; zone: string; kmh: number; prompt: Txt; why: Txt }[] = [
  { id: 'near', zone: 'stands', kmh: SPEED.aircraft, prompt: tx('Voziš traktor sa kolicima ka avionu na poziciji 4. Kojom najvećom brzinom smiješ da mu priđeš?', 'You are driving a tractor with dollies to the aircraft on Stand 4. What is the highest speed at which you may approach it?'), why: tx('Vozila i sredstva koja prilaze avionu ili prolaze blizu njega voze najviše 5 km/h.', 'Vehicles and equipment approaching an aircraft or passing close to it drive at 5 km/h at most.') },
  { id: 'pass', zone: 'stands', kmh: SPEED.aircraft, prompt: tx('Prolaziš tik pored parkiranog aviona, ali ga ne opslužuješ. Koje ograničenje važi?', 'You pass close to a parked aircraft but are not servicing it. Which limit applies?'), why: tx('Isto ograničenje važi i za prilaz i za prolaz u blizini aviona.', 'The same limit applies to approaching an aircraft and to passing close to it.') },
  { id: 'empty', zone: 'stands', kmh: SPEED.emptyStand, prompt: tx('Prelaziš preko pozicije na kojoj nema aviona. Koje ograničenje važi?', 'You are crossing a stand with no aircraft on it. Which limit applies?'), why: tx('Na praznoj poziciji ograničenje je 15 km/h. Čim si blizu aviona, važi 5 km/h.', 'On an empty stand the limit is 15 km/h. As soon as you are close to an aircraft it is 5 km/h.') },
  { id: 'road', zone: 'service_road', kmh: SPEED.road, prompt: tx('Voziš servisnom saobraćajnicom i put je slobodan. Koje ograničenje važi?', 'You are driving along the service road and it is clear. Which limit applies?'), why: tx('Na servisnoj saobraćajnici ograničenje je 30 km/h, a sporije kada ima putnika i vozila.', 'The service road limit is 30 km/h, and less when there are passengers and vehicles.') },
  { id: 'lane', zone: 'stand_taxilane', kmh: SPEED.taxilane, prompt: tx('OC ti je odobrio prolaz rulnom stazom do parkirnog mjesta. Koje ograničenje važi?', 'OC has cleared you to use the stand taxilane. Which limit applies?'), why: tx('Na rulnoj stazi do parkirnog mjesta ograničenje je 30 km/h, isto kao na servisnoj saobraćajnici.', 'The stand taxilane limit is 30 km/h, the same as on the service road.') },
  { id: 'twy', zone: 'twy_ab', kmh: SPEED.twy, prompt: tx('KL ti je odobrio vožnju rulnom stazom „A“. Koje ograničenje važi?', 'ATC has cleared you onto TWY “A”. Which limit applies?'), why: tx('Na rulnim stazama „A“ i „B“ ograničenje je 40 km/h.', 'The limit on TWY “A” and “B” is 40 km/h.') },
  { id: 'rwy', zone: 'runway', kmh: SPEED.runway, prompt: tx('Obavljaš redovan pregled PSS uz odobrenje KL. Koje ograničenje važi?', 'You are carrying out a routine runway inspection cleared by ATC. Which limit applies?'), why: tx('Na PSS ograničenje je 60 km/h. Do 80 km/h se može samo u posebnim slučajevima, npr. kada KL traži da brzo napustiš stazu.', 'The runway limit is 60 km/h. Up to 80 km/h is possible only in special cases, such as when ATC asks you to vacate quickly.') },
];

/** Five speed limits; the one next to an aircraft always comes up. */
export function speedRounds(): Round[] {
  const near = shuffle(CASES.filter((c) => c.kmh === SPEED.aircraft))[0];
  const others = shuffle(CASES.filter((c) => c.kmh !== SPEED.aircraft)).slice(0, 4);
  return shuffle([near, ...others]).map((c): Round => ({
    id: `speed_${c.id}`,
    title: tx('Ograničenje brzine', 'Speed limit'),
    prompt: c.prompt,
    ref: VEHICLE_REF('5.3'),
    ordered: true,
    options: LIMITS.map((k) => ({ id: `s${k}`, label: tx(`${k} km/h`, `${k} km/h`), ok: k === c.kmh })),
    why: c.why,
    scene: { activeZoneId: c.zone },
  }));
}

const DRIVERS: RoleId[] = ['vozac', 'followme', 'parker', 'kontrolor'];
const ALL: RoleId[] = [...DRIVERS, 'dispecer'];
const TOW: RoleId[] = ['parker', 'followme', 'dispecer', 'vozac'];

/** The correct option is always first; options are shuffled when shown. */
export const VEHICLE_QUESTIONS: BankQuestion[] = (
  [
    ['ve_near', 've_speed', DRIVERS, '5.3',
      tx('Koja je najveća brzina vozila koje prilazi avionu?', 'What is the highest speed of a vehicle approaching an aircraft?'),
      [tx('5 km/h', '5 km/h'), tx('10 km/h', '10 km/h'), tx('15 km/h', '15 km/h'), tx('30 km/h', '30 km/h')],
      tx('Isto važi i kada samo prolaziš blizu aviona.', 'The same applies when you are only passing close to it.')],
    ['ve_road', 've_speed', DRIVERS, '5.3',
      tx('Koje je ograničenje brzine na servisnoj saobraćajnici?', 'What is the speed limit on the service road?'),
      [tx('30 km/h', '30 km/h'), tx('15 km/h', '15 km/h'), tx('40 km/h', '40 km/h'), tx('50 km/h', '50 km/h')],
      tx('Na poziciji bez aviona je 15 km/h, a u blizini aviona 5 km/h.', 'On a stand with no aircraft it is 15 km/h, and close to an aircraft 5 km/h.')],
    ['ve_emerg', 've_speed', DRIVERS, '5.3',
      tx('Za koga ograničenja brzine ne važe?', 'To whom do the speed limits not apply?'),
      [tx('Za hitne službe na putu ka avionu u nevolji', 'Emergency services going to an aircraft in distress'), tx('Za cistijerne kada avion kasni', 'Fuel tankers when the aircraft is late'), tx('Za „FOLLOW ME“ u svakoj situaciji', 'FOLLOW ME in every situation'), tx('Za vozila sa uključenim rotacionim svjetlom', 'Vehicles with the beacon switched on')],
      tx('Kašnjenje aviona nije razlog za bržu vožnju.', 'A delayed aircraft is no reason to drive faster.')],
    ['ve_right', 've_right', DRIVERS, '5.5.1',
      tx('Dva vozila istog prioriteta sreću se na parking poziciji. Ko propušta?', 'Two vehicles of equal priority meet on a stand. Who gives way?'),
      [tx('Ono kojem drugo vozilo dolazi sa desne strane', 'The one that has the other vehicle on its right'), tx('Ono kojem drugo vozilo dolazi sa lijeve strane', 'The one that has the other vehicle on its left'), tx('Manje vozilo propušta veće vozilo', 'The smaller vehicle gives way to the larger one'), tx('Ono koje vozi bez tereta', 'The one driving without a load')],
      tx('Važi pravilo desne ruke, kao i na putu.', 'The right-hand rule applies, as on public roads.')],
    ['ve_join', 've_right', DRIVERS, '5.5.1',
      tx('Sa pozicije izlaziš na servisnu saobraćajnicu, a sa lijeve strane dolazi vozilo. Ko ima prednost?', 'You leave a stand and join the service road while a vehicle comes from the left. Who has priority?'),
      [tx('Vozilo koje već vozi saobraćajnicom', 'The vehicle already on the road'), tx('Ja, jer sam sa njegove desne strane', 'I do, because I am on its right'), tx('Ja, jer sam opsluživao avion', 'I do, because I was servicing an aircraft'), tx('Ko prvi zatrubi', 'Whoever sounds the horn first')],
      tx('Ko se uključuje na saobraćajnicu, propušta onoga ko je već na njoj. Pravilo desne ruke tu ne važi.', 'Whoever joins the road gives way to those already on it. The right-hand rule does not apply there.')],
    ['ve_park', 've_park', DRIVERS, '5.5.2',
      tx('Treba ti pet minuta u terminalu. Smiješ li da ostaviš vozilo na servisnoj saobraćajnici?', 'You need five minutes in the terminal. May you leave the vehicle on the service road?'),
      [tx('Ne, tu je parkiranje zabranjeno', 'No, parking there is prohibited'), tx('Da, uz uključena četiri pokazivača', 'Yes, with the hazard lights on'), tx('Da, ako nema aviona na poziciji', 'Yes, if there is no aircraft on the stand'), tx('Da, do deset minuta', 'Yes, for up to ten minutes')],
      tx('Parkira se samo na mjestima koja su za to određena.', 'Park only in the places designated for it.')],
    ['ve_cab', 've_cab', DRIVERS, '5.2.2',
      tx('Voziš, a zbog buke stišavaš radio-stanicu da bi lakše razgovarao sa suvozačem. Šta je tu pogrešno?', 'While driving you turn the radio down to talk to your passenger more easily. What is wrong?'),
      [tx('I stišavanje radija i nepotreban razgovor', 'Both turning the radio down and the needless talk'), tx('Samo stišavanje radija', 'Only turning the radio down'), tx('Samo razgovor sa suvozačem', 'Only talking to the passenger'), tx('Ništa, ako voziš sporo', 'Nothing, if you drive slowly')],
      tx('U kabini se tokom vožnje radi samo ono što je potrebno za vožnju („sterile cab“). Zabranjeni su i telefon i muzika.', 'While driving, only what the driving needs is done in the cab (“sterile cab”). The phone and music are prohibited too.')],
    ['ve_flow', 've_flow', DRIVERS, '5.5.2',
      tx('Putnici prelaze preko servisne saobraćajnice i ne možeš da prođeš. Šta prvo radiš?', 'Passengers are crossing the service road and you cannot get through. What do you do first?'),
      [tx('Čekam da se saobraćajnica oslobodi', 'Wait until the road is clear'), tx('Obilazim rulnom stazom do parkirnog mjesta', 'Go around on the stand taxilane'), tx('Prolazim polako između putnika', 'Drive slowly between the passengers'), tx('Trubim da se sklone', 'Sound the horn so they move')],
      tx('Ako bi čekanje izazvalo kašnjenje, kontrolor opsluživanja može nakratko da zaustavi ukrcaj. Rulna staza je posljednja mogućnost i traži odobrenje OC.', 'If waiting would cause a delay, the turnaround coordinator may briefly hold boarding. The taxilane is the last resort and needs OC clearance.')],
    ['ve_lane', 've_lane', ALL, '5.5.3',
      tx('Zbog opsluživanja moraš da staneš iza crvene linije, na rulnoj stazi. Šta javljaš OC?', 'To service the aircraft you must stop beyond the red line, on the taxilane. What do you tell OC?'),
      [tx('Ko sam, uz koju poziciju, koliko staze zauzimam i koliko dugo', 'Who I am, at which stand, how much of the taxilane I take and for how long'), tx('Samo broj leta i vrijeme polaska aviona', 'Only the flight number and departure time'), tx('Ništa, ako je avion već parkiran', 'Nothing, if the aircraft is already parked'), tx('Samo svoje ime i firmu', 'Only my name and company')],
      tx('OC na osnovu toga procjenjuje da li avioni mogu da prođu. Kada se skloniš, obavezno se odjavi.', 'OC uses this to judge whether aircraft can pass. When you clear the taxilane you must report it.')],
    ['ve_refuse', 've_lane', ALL, '5.5.3',
      tx('KL je upravo najavio voženje aviona pored pozicije 5, a ketering traži da stane na rulnu stazu kod te pozicije. Šta radi dispečer?', 'ATC has just announced an aircraft taxiing past Stand 5, and catering asks to stop on the taxilane there. What does the dispatcher do?'),
      [tx('Ne daje odobrenje', 'Refuses the clearance'), tx('Odobrava na pet minuta', 'Clears it for five minutes'), tx('Upućuje ketering da pita KL', 'Tells catering to ask ATC'), tx('Odobrava ako vozilo upali rotaciono svjetlo', 'Clears it if the vehicle has its beacon on')],
      tx('Odobrenje se ne daje ni kada se avion već kreće stazom, ni kada uskoro slijeće avion koji treba tuda da prođe.', 'It is also refused when an aircraft is already on the taxilane or one that will pass there is about to land.')],
    ['ve_report', 've_report', ALL, '5.5.3',
      tx('Primijetio si vozilo druge firme na rulnoj stazi do parkirnog mjesta i sumnjaš da nema odobrenje. Šta radiš?', 'You notice another company’s vehicle on the stand taxilane and suspect it has no clearance. What do you do?'),
      [tx('Javljam OC', 'Tell OC'), tx('Ništa, nije moje vozilo', 'Nothing, it is not my vehicle'), tx('Sam ga pomjeram', 'Move it myself'), tx('Upisujem na kraju smjene', 'Write it down at the end of the shift')],
      tx('To je dužnost svih učesnika u saobraćaju na platformi, da bi se vozilo uklonilo prije nego što naiđe avion.', 'This is the duty of everyone on the apron, so the vehicle is removed before an aircraft comes.')],
    ['ve_new', 've_new', ['vozac', 'followme'], '5.4.1',
      tx('Sa odobrenjem KL kosiš travu u osnovnoj stazi i sada hoćeš da se vratiš preko „A“. Šta ti treba?', 'Cleared by ATC, you are mowing grass in the runway strip and now want to return via “A”. What do you need?'),
      [tx('Novo odobrenje KL', 'A new ATC clearance'), tx('Ništa, prvo odobrenje i dalje važi', 'Nothing, the first clearance still applies'), tx('Odobrenje OC', 'An OC clearance'), tx('Samo da provjerim da nema aviona', 'Only to check that there is no aircraft')],
      tx('Odobrenje važi za lokaciju i putanju za koje si ga tražio. Za svaku promjenu tražiš novo.', 'A clearance covers the location and route you asked for. Every change needs a new one.')],
    ['ve_strip', 've_new', ['vozac', 'followme'], '5.4.1',
      tx('Radiš na travi u osnovnoj stazi, a avion treba da sleti. Gdje moraš biti?', 'You are working on the grass in the runway strip and an aircraft is about to land. Where must you be?'),
      [tx('Van osnovne staze i RESA', 'Outside the runway strip and RESA'), tx('Na travi, uz ugašen motor', 'On the grass with the engine off'), tx('Na ivici PSS, da me pilot vidi', 'At the runway edge so the pilot can see me'), tx('Na rulnoj stazi „B“', 'On TWY “B”')],
      tx('Najbliže sigurno mjesto je patrolni put sa zapadne strane PSS, odnosno pored odvodnog kanala sa istočne strane.', 'The nearest safe place is the patrol road west of the runway, or beside the drainage channel on the east side.')],
    ['ve_after', 've_after', ['vozac', 'followme'], '5.4.2',
      tx('Izgubio si orijentaciju na manevarskoj površini, sklonio si se i stao. Kada smiješ da nastaviš?', 'You lost your bearings on the manoeuvring area, moved clear and stopped. When may you continue?'),
      [tx('Kada dobijem jasnu instrukciju KL', 'When I get a clear instruction from ATC'), tx('Čim prepoznam mjesto', 'As soon as I recognise the place'), tx('Kada prođe pet minuta', 'After five minutes'), tx('Kada mi se javi kolega', 'When a colleague calls me')],
      tx('Takav događaj se obavezno prijavljuje.', 'Such an event must be reported.')],
    ['ve_tow_ok', 've_tow', TOW, '5.6',
      tx('Aviotraktor je spojen sa avionom na GA platformi. Ko odobrava prevlačenje?', 'The tow tractor is connected to an aircraft on the GA apron. Who clears the tow?'),
      [tx('Dispečer saobraćaja u OC', 'The traffic dispatcher in OC'), tx('Vozač traktora sam odlučuje', 'The tractor driver decides'), tx('Pilot aviona', 'The pilot'), tx('Parker-signalista', 'The marshaller')],
      tx('Kada je prevlačenje gotovo, vozač to javlja OC.', 'When the tow is finished, the driver reports it to OC.')],
    ['ve_tow_kl', 've_tow', TOW, '5.6',
      tx('Avion se prevlači sa pozicije 2 na GA platformu, preko rulne staze glavne platforme. Ko o tome obavještava AKL?', 'An aircraft is towed from Stand 2 to the GA apron across the main taxilane. Who informs ATC?'),
      [tx('OC, prije nego što odobri prevlačenje', 'OC, before it clears the tow'), tx('Vozač traktora, kada završi', 'The tractor driver, when finished'), tx('Pilot aviona, na svojoj frekvenciji', 'The pilot, on the aircraft frequency'), tx('Niko, to je platforma aerodroma', 'Nobody, it is the airport’s apron')],
      tx('Dispečer javlja AKL na kanalu 1, i odobrava samo ako istom stazom nije odobreno voženje drugog aviona.', 'The dispatcher informs ATC on channel 1, and clears the tow only if no other aircraft has been cleared on that taxilane.')],
    ['ve_tow_wing', 've_tow2', TOW, '5.6',
      tx('Pratiš krilo aviona koji se prevlači i nisi siguran da će proći pored reflektora. Šta radiš?', 'You are watching the wing of an aircraft under tow and are not sure it will clear a floodlight mast. What do you do?'),
      [tx('Odmah dajem znak za zaustavljanje', 'Signal stop at once'), tx('Čekam da vidim hoće li proći', 'Wait to see whether it clears'), tx('Dajem znak da uspori', 'Signal to slow down'), tx('Zovem OC da odluči', 'Call OC to decide')],
      tx('Zaustavlja se i na najmanju mogućnost sudara. Na GA platformi su najčešće prepreke drugi avioni, vozila i reflektori.', 'Stop at the slightest possibility of a collision. On the GA apron the usual obstacles are other aircraft, vehicles and floodlights.')],
  ] as [string, string, RoleId[], string, Txt, Txt[], Txt][]
).map(([id, group, roles, p, q, options, why]) => ({ id, group, mission: 'vehicles', roles, ref: VEHICLE_REF(p), q, options, why }));
