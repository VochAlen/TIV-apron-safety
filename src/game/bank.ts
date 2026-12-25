import { DAILY_SCENARIOS } from '../data/dailyScenarios';
import { getQuizQuestions, getJetBlastTable } from '../data/procedureDataEn';
import { FOD_QUESTIONS } from '../data/fod';
import { REPORT_QUESTIONS } from '../data/reporting';
import { VEHICLE_QUESTIONS } from '../data/vehicles';
import { HANDOVER_QUESTIONS } from '../data/handover';
import { DRIVER_QUESTIONS } from '../data/driver';
import { REFUEL_QUESTIONS, STAIRS_QUESTIONS } from '../data/turnaround';
import { STORM_REF, STORM_QUESTIONS } from '../data/storm';
import { DEFLECTOR_STANDS, GA_CONFLICT_RULES } from '../data/procedureData';
import { BankQuestion, RoleId, same, tx, Txt } from './types';

const ALL: RoleId[] = ['vozac', 'parker', 'followme', 'dispecer', 'kontrolor', 'stjuardesa'];
const P = 'PRO.';
const J = 'PRO.03.07';

/** Which adjacent stand must be guarded for 33–36 m departures (PRO. 5.2.1). */
export const ADJACENT: { from: string; twy: 'A' | 'B'; guard: string }[] = [
  { from: '2', twy: 'B', guard: '1' },
  { from: '3', twy: 'B', guard: '2' },
  { from: '5', twy: 'B', guard: '4' },
  { from: '1', twy: 'A', guard: '2' },
  { from: '2', twy: 'A', guard: '3' },
  { from: '3', twy: 'A', guard: '4' },
];

const stand = (n: string): Txt => tx(`Na poziciji ${n}`, `On Stand ${n}`);

/* ------------------------------------------------------------------ */
/* Hand-written questions                                              */
/* ------------------------------------------------------------------ */
type Raw = [string, string, string, RoleId[], string, Txt, Txt[], Txt];
const RAW: Raw[] = [
  // Zones
  ['z_catering', 'zone', 'zones', ['vozac', 'followme', 'dispecer'], `${P} 5.1`,
    tx('Vozač keteringa mora dijelom vozila zauzeti rulnu stazu do parkirnog mjesta. Čije odobrenje mu treba?', 'A catering driver must occupy part of the stand taxilane. Whose clearance is needed?'),
    [tx('Odobrenje OC', 'OC clearance'), tx('Nije potrebno odobrenje', 'No clearance needed'), tx('Odobrenje KL', 'ATC clearance'), tx('Odobrenje kapetana vazduhoplova', 'Clearance from the aircraft captain')],
    tx('Rulna staza do parkirnog mjesta glavne platforme je u nadležnosti AD Tivat i za izlazak je potrebno odobrenje OC.', 'The main apron stand taxilane belongs to AD Tivat and OC clearance is required.')],
  ['z_taxiA', 'zone', 'zones', ['vozac', 'followme'], `${P} 5.1`,
    tx('Vozilo treba da pređe preko rulne staze „A“. Šta je tačno?', 'A vehicle needs to cross TWY “A”. What is correct?'),
    [tx('Potrebno je odobrenje KL', 'ATC clearance is required'), tx('Dovoljno je odobrenje OC', 'OC clearance is enough'), tx('Dovoljno je upaliti rotaciono svjetlo', 'Turning on the beacon is enough'), tx('Dozvoljeno je ako nema aviona na vidiku', 'Allowed if no aircraft is in sight')],
    tx('Rulne staze „A“ i „B“ i poletno-sletna staza su u nadležnosti AKL Tivat.', 'TWY “A”, TWY “B” and the runway are under Tivat ATC.')],
  ['z_road', 'zone', 'zones', ['vozac', 'kontrolor'], `${P} 5.1`,
    tx('Za koje dvije površine NIJE potrebno odobrenje?', 'Which two surfaces require NO clearance?'),
    [tx('Servisna saobraćajnica i parking pozicije', 'Service road and parking stands'), tx('Servisna saobraćajnica i rulna staza do parkirnog mjesta', 'Service road and stand taxilane'), tx('Parking pozicije i rulna staza „B“', 'Parking stands and TWY “B”'), tx('Rulne staze „A“ i „B“', 'TWY “A” and “B”')],
    tx('Obje površine su u nadležnosti AD Tivat i po tabeli iz tačke 5.1 ne traže odobrenje.', 'Both belong to AD Tivat and need no clearance per the table in 5.1.')],
  ['z_owner', 'zone', 'zones', ['dispecer', 'followme'], `${P} 5.1`,
    tx('Koja površina je u nadležnosti AKL Tivat?', 'Which surface is under Tivat ATC?'),
    [tx('Rulna staza „B“', 'TWY “B”'), tx('Rulna staza do parkirnog mjesta', 'Stand taxilane'), tx('Parking pozicija 7', 'Stand 7'), tx('Servisna saobraćajnica', 'Service road')],
    tx('AKL je nadležna za PSS i rulne staze „A“ i „B“.', 'ATC is responsible for the runway and TWY “A” and “B”.')],
  // Safe taxi, obstacles
  ['o_def', 'safe', 'departure_obstacle', ['followme', 'parker', 'dispecer'], `${P} 3`,
    tx('Kada se voženje smatra sigurnim iako je vozilo parkirano na rulnoj stazi?', 'When is taxiing considered safe although a vehicle stands on the taxilane?'),
    [tx('Kada je odobreno i parker-signalista navodi avion pored vozila', 'When approved and a marshaller beside the vehicle guides the aircraft'), tx('Kada vozač ostane u kabini', 'When the driver stays in the cab'), tx('Kada pilot potvrdi da vidi vozilo', 'When the pilot confirms the vehicle in sight'), tx('Kada vozilo ima upaljena sva četiri žmigavca', 'When the vehicle has its hazard lights on')],
    tx('Po definiciji iz tačke 3, staza je ili slobodna ili je voženje odobreno uz obavezno navođenje parkera-signaliste pored vozila.', 'By definition the taxilane is either clear, or taxiing is approved with a marshaller beside the vehicle.')],
  ['o_car', 'fmcar', 'departure_obstacle', ['followme', 'parker'], `${P} 5.2.1 / 6`,
    tx('Signalista iz „FOLLOW ME“ sam obezbjeđuje prolaz pored cistijerne. Kako to smije da uradi?', 'The FOLLOW ME marshaller safeguards the pass by himself. How may he do it?'),
    [tx('Izađe iz vozila i stane pored cistijerne', 'Get out and stand beside the tanker'), tx('Navodi avion kroz prozor vozila', 'Guide the aircraft through the car window'), tx('Vozi ispred aviona i daje znak žmigavcem', 'Drive ahead and signal with the indicator'), tx('Javi KL da je prolaz siguran na osnovu procjene', 'Report the pass as safe based on his estimate')],
    tx('Navođenje iz vozila i odobravanje samo na osnovu procjene izričito nijesu dozvoljeni.', 'Marshalling from the car, or approving on an estimate alone, is explicitly prohibited.')],
  ['o_who', 'fmcar', 'departure_obstacle', ['parker', 'followme'], `${P} 5.2.1`,
    tx('Parker-signalista je stigao pored vozila na rulnoj stazi. Šta slijedi prije nego što KL odobri voženje?', 'The marshaller has reached the vehicle. What must happen before ATC approves taxi?'),
    [tx('Javlja KL da je na mjestu, direktno ili preko „FOLLOW ME“', 'He reports in position to ATC, directly or via FOLLOW ME'), tx('Čeka da avion krene pa mu maše', 'He waits for the aircraft to move and waves'), tx('Javlja vozaču cistijerne da je sve u redu', 'He tells the tanker driver all is well'), tx('Ništa, KL to vidi sa tornja', 'Nothing, ATC sees it from the tower')],
    tx('Tek poslije te informacije KL može odobriti voženje.', 'Only after this report may ATC approve taxi.')],
  ['o_doubt', 'doubt', 'marshalling', ['parker'], `${P} 5.2.1`,
    tx('Avion prolazi pored vozila i nisi siguran da li će krilo proći. Šta radiš?', 'An aircraft is passing a vehicle and you are not sure the wing will clear. What do you do?'),
    [tx('Odmah ga zaustavljaš', 'Stop it immediately'), tx('Puštaš ga polako dok ne postane jasno', 'Let it roll slowly until it becomes clear'), tx('Pitaš KL šta da radiš', 'Ask ATC what to do'), tx('Pokazuješ ALL CLEAR, jer pilot vidi krilo', 'Show ALL CLEAR because the pilot sees the wing')],
    tx('Dovoljna je i najmanja sumnja na kontakt da zaustaviš vazduhoplov.', 'The slightest doubt about contact is enough to stop the aircraft.')],
  ['o_slot', 'slot', 'departure_obstacle', ['followme', 'dispecer', 'kontrolor'], `${P} 5.2.1`,
    tx('Vozilo blokira stazu, avion ima SLOT i nema druge putanje. Kako se traži prekid opsluživanja?', 'A vehicle blocks the taxilane, the aircraft has a SLOT and there is no other route. How is the servicing pause requested?'),
    [tx('KL ga traži preko dispečera saobraćaja', 'ATC requests it through the traffic dispatcher'), tx('Pilot ga traži od vozača', 'The pilot asks the driver'), tx('Vozač odlučuje sam', 'The driver decides alone'), tx('Prekid opsluživanja nikad nije dozvoljen', 'Servicing may never be interrupted')],
    tx('To je izuzetak za SLOT, nedostatak pozicije i slično. Kada vozilo ode, „FOLLOW ME“ potvrđuje KL da je staza sigurna.', 'This is the exception for a SLOT, stand shortage, etc. Once the vehicle leaves, FOLLOW ME confirms to ATC.')],
  ['o_eta', 'eta', 'departure_obstacle', ['vozac', 'followme'], `${P} 5.2.1`,
    tx('Voziš ketering i blokiraš stazu. „FOLLOW ME“ te pita kada završavaš. Zašto je tačan odgovor važan?', 'You drive catering and block the taxilane. FOLLOW ME asks when you finish. Why does an accurate answer matter?'),
    [tx('Prenosi se KL kao vrijeme oslobađanja staze', 'It is relayed to ATC as the time the taxilane clears'), tx('Upisuje se u tvoj radni nalog', 'It goes into your work order'), tx('Od toga zavisi redoslijed keteringa', 'It sets the catering order'), tx('Nije važan, avion svakako čeka', 'It does not matter, the aircraft waits anyway')],
    tx('„FOLLOW ME“ na osnovu razgovora sa vozačem javlja KL koliko će staza biti zauzeta.', 'FOLLOW ME tells ATC how long the taxilane stays blocked based on the driver’s answer.')],
  // Signals
  ['s_right', 'signal', 'marshalling', ['parker'], `${P} 5.2.1 (str. 11)`,
    tx('Kako signalista pokazuje DESNI ZAOKRET pilotu ispred sebe?', 'How does a marshaller signal RIGHT TURN to the pilot facing him?'),
    [tx('Lijeva ruka ispružena u stranu, desna maše', 'Left arm straight out, right arm beckoning'), tx('Desna ruka ispružena u stranu, lijeva maše', 'Right arm straight out, left arm beckoning'), tx('Obje ruke ukrštene iznad glave', 'Both arms crossed overhead'), tx('Podignut palac', 'Thumb up')],
    tx('Na skici sa strane 11 signalista pruža svoju lijevu ruku. Pilotu to pokazuje na njegovu desnu stranu.', 'On page 11 the marshaller extends his own left arm, which points to the pilot’s right.')],
  ['s_stop', 'signal', 'marshalling', ['parker', 'vozac', 'followme'], `${P} 5.2.1 (str. 11)`,
    tx('Koji znak znači HITNO ZAUSTAVLJANJE?', 'Which signal means EMERGENCY STOP?'),
    [tx('Palice ukrštene iznad glave', 'Wands crossed overhead'), tx('Obje ruke raširene', 'Both arms spread'), tx('Podignut palac', 'Thumb up'), tx('Jedna ruka ispružena, druga maše', 'One arm out, the other beckoning')],
    tx('Ukrštene palice iznad glave koriste se kod opasnosti od kolizije.', 'Crossed wands overhead are used when there is a collision risk.')],
  ['s_when', 'signal', 'marshalling', ['parker'], `${P} 5.2.1`,
    tx('Do kada pokazuješ desni zaokret avionu koji ide prema „B“?', 'How long do you keep signalling right turn to an aircraft going to “B”?'),
    [tx('Dok ne bude očigledno da nema kontakta sa parkiranim avionom', 'Until it is obvious there will be no contact with the parked aircraft'), tx('Dok pilot ne potvrdi preko radija', 'Until the pilot confirms by radio'), tx('Samo prije nego što avion krene', 'Only before the aircraft moves'), tx('Dok avion ne stigne do „B“', 'Until the aircraft reaches “B”')],
    tx('Znak počinje neposredno prije voženja i traje do trenutka kada je očigledno da kontakta ne može biti.', 'It starts just before taxi and lasts until contact is obviously impossible.')],
  ['s_why', 'allclear', 'marshalling', ['parker'], `${P} 5.2.1`,
    tx('Zašto se ALL CLEAR ne pokazuje prije desnog zaokreta?', 'Why is ALL CLEAR not shown before the right turn?'),
    [tx('Pilot ga može shvatiti kao dozvolu da krene pravo', 'The pilot may take it as approval to go straight ahead'), tx('Zato što ga smije dati samo KL', 'Because only ATC may give it'), tx('Zato što ga pilot ne vidi od nosa aviona', 'Because the nose hides it from the pilot'), tx('Zato što se koristi samo na GA platformi', 'Because it is only used on the GA apron')],
    tx('Pravolinijski izlazak vodi krilo ka susjednom parkiranom avionu, a to je ono što se želi izbjeći.', 'Going straight sends the wing toward the parked neighbour, which is exactly what must be avoided.')],
  // Priorities
  ['p_three', 'prio', 'priorities', ['parker', 'followme'], `${P} 5.2.1`,
    tx('Na rulnoj stazi su tri vozila, a A320 kreće sa pozicije 5 ka „B“. Koliko mjesta se obezbjeđuje signalistom?', 'Three vehicles are on the taxilane and an A320 leaves Stand 5 for “B”. How many places are guarded?'),
    [tx('Dva: susjedni avion i vozilo koje najviše zauzima stazu', 'Two: the adjacent aircraft and the most intruding vehicle'), tx('Četiri: avion i sva tri vozila', 'Four: the aircraft and all three vehicles'), tx('Jedno: samo najbliže vozilo', 'One: only the nearest vehicle'), tx('Tri: sva vozila', 'Three: all vehicles')],
    tx('Prvi prioritet je parkirani avion, drugi je samo jedno vozilo koje je najviše zauzelo stazu.', 'First priority is the parked aircraft, second is only the single most intruding vehicle.')],
  ['p_small', 'prio', 'priorities', ['parker', 'followme'], `${P} 5.2.1`,
    tx('Za koji avion se obezbjeđuje i vazduhoplov na susjednoj poziciji?', 'For which departing aircraft is the neighbouring aircraft guarded too?'),
    [same('B738'), same('ATR 72'), same('Embraer E190'), same('Citation CJ2')],
    tx('Pravilo važi za raspon krila 33–36 m: na primjer B737, B738, B739, B38M, B39M, B3XM, A319, A320, A321 i E195-E2.', 'It applies to 33–36 m wingspans: for example B737, B738, B739, B38M, B39M, B3XM, A319, A320, A321 and E195-E2.')],
  // Long aircraft from Stand 5 towards “B”
  ['lg_a321', 'long', 'priorities', ['parker', 'followme', 'dispecer'], `${P} 5.2.1`,
    tx('A321 kreće sa pozicije 5 ka „B“. Na rulnoj stazi nema vozila, a na poziciji 4 je parkiran avion. Treba li parker-signalista?', 'An A321 leaves Stand 5 for “B”. The taxilane is clear of vehicles and an aircraft is parked on Stand 4. Is a marshaller needed?'),
    [tx('Da, kod aviona na poziciji 4', 'Yes, at the aircraft on Stand 4'), tx('Ne, jer na stazi nema vozila', 'No, because there are no vehicles on the taxilane'), tx('Da, kod pozicije 6', 'Yes, at Stand 6'), tx('Samo ako to pilot zatraži', 'Only if the pilot asks')],
    tx('Raspon 33–36 m je dovoljan razlog, i kada je staza slobodna.', 'A 33–36 m wingspan is reason enough, even when the taxilane is clear.')],
  ['lg_e195', 'e195', 'priorities', ['parker', 'followme', 'dispecer'], `${P} 5.2.1 (raspon krila 33–36 m)`,
    tx('Sa pozicije 5 ka „B“ kreće „E195“. Šta prvo provjeravaš?', 'An “E195” is leaving Stand 5 for “B”. What do you check first?'),
    [tx('Da li je to E195 ili E195-E2', 'Whether it is an E195 or an E195-E2'), tx('Koliko putnika je u avionu', 'How many passengers are on board'), tx('Da li je avion prazan ili pun', 'Whether the aircraft is empty or full'), tx('Ništa, svi E195 su isti', 'Nothing, all E195s are the same')],
    tx('Stari E195 ima raspon 28,7 m i za njega se susjedni avion ne obezbjeđuje. E195-E2 ima raspon 35,1 m i dužinu 41,5 m, pa na poziciji 4 treba wingman.', 'The older E195 has a 28.7 m wingspan and the neighbour is not guarded for it. The E195-E2 has a 35.1 m wingspan and is 41.5 m long, so a wingman is needed on Stand 4.')],
  ['lg_tail', 'tail', 'priorities', ['parker', 'followme'], STORM_REF.practice,
    tx('Zašto na A321, B737-900 i E195-E2 paziš više nego na kraće avione istog raspona krila?', 'Why do you watch an A321, B737-900 or E195-E2 more closely than shorter aircraft with the same wingspan?'),
    [tx('U zaokretu im rep opisuje širi luk', 'Their tail swings wider in a turn'), tx('Motori su im glasniji', 'Their engines are louder'), tx('Piloti ih voze brže', 'Pilots taxi them faster'), tx('Krila su im niže', 'Their wings are lower')],
    tx('Dok nos skreće desno, dugačak rep ide na suprotnu stranu. Zato pratiš i krilo i rep, dok avion ne prođe susjedni.', 'While the nose turns right, the long tail moves the other way. Watch both the wing and the tail until the aircraft is past its neighbour.')],
  ['lg_max10', 'max10', 'priorities', ['parker', 'followme', 'dispecer'], `${P} 5.2.1 (raspon krila 33–36 m)`,
    tx('B737 MAX 10 kreće sa pozicije 5 ka „B“, a na poziciji 4 je parkiran avion. Šta radiš?', 'A B737 MAX 10 leaves Stand 5 for “B” and an aircraft is parked on Stand 4. What do you do?'),
    [tx('Obezbjeđujem avion na poziciji 4, jer je raspon 35,9 m', 'Guard the aircraft on Stand 4, because the wingspan is 35.9 m'), tx('Ništa, jer pravilo važi samo za Airbus A320 i A321', 'Nothing, because the rule covers only the Airbus A320 and A321'), tx('Tražim od pilota da izađe pravo', 'Ask the pilot to go straight out'), tx('Obezbjeđujem avion na poziciji 6', 'Guard the aircraft on Stand 6')],
    tx('Raspon krila je isti kao kod MAX 8 i MAX 9, a avion je duži od oba.', 'The wingspan is the same as on the MAX 8 and MAX 9, and the aircraft is longer than both.')],
  // Arrival
  ['a_until', 'arrival', 'arrival_road', ['vozac', 'kontrolor'], `${P} 5.2.2`,
    tx('Do kada servisna saobraćajnica ispred pozicije 2 mora biti slobodna dok ulazi A320?', 'Until when must the service road in front of Stand 2 stay clear while an A320 enters?'),
    [tx('Do zaustavljanja vazduhoplova', 'Until the aircraft has stopped'), tx('Dok avion ne skrene sa „B“', 'Until the aircraft turns off “B”'), tx('Dok se motori ne ugase i ne iskrcaju putnici', 'Until engines are off and passengers have disembarked'), tx('Samo dok je avion na PSS', 'Only while the aircraft is on the runway')],
    tx('Uslov važi sve dok se vazduhoplov ne zaustavi na poziciji.', 'The condition applies until the aircraft stops on the stand.')],
  ['a_resp', 'arrival', 'arrival_road', ['vozac', 'kontrolor'], `${P} 5.2.2 / 6`,
    tx('Ko upozorava vozača čije vozilo stoji ispred pozicije na koju ulazi B738?', 'Who warns the driver whose vehicle stands in front of the stand a B738 is entering?'),
    [tx('Kontrolor opsluživanja', 'The turnaround coordinator'), tx('Pilot', 'The pilot'), tx('Kontrolor letenja', 'The air traffic controller'), tx('Zemaljska stjuardesa', 'The ground stewardess')],
    tx('Svaki vozač sam vodi računa, a kontrolor opsluživanja ga dodatno upozorava i nalaže uklanjanje vozila.', 'Each driver is responsible, and the turnaround coordinator additionally warns and orders removal.')],
  ['a_stands', 'arrival', 'arrival_road', ['vozac', 'kontrolor', 'dispecer'], `${P} 5.2.2`,
    tx('Na kojim pozicijama je slobodna servisna saobraćajnica uslov za ulazak aviona raspona 33–36 m?', 'On which stands is a clear service road a condition for 33–36 m arrivals?'),
    [tx('1, 2 i 3', '1, 2 and 3'), tx('4, 5 i 6', '4, 5 and 6'), tx('Samo 7', 'Only 7'), tx('5A i 7', '5A and 7')],
    tx('Parkiranje aviona raspona 33–36 m na 1, 2 i 3 dozvoljeno je samo pod tim uslovom.', 'Parking 33–36 m aircraft on 1, 2 and 3 is allowed only on that condition.')],
  ['a_change', 'plan', 'arrival_road', ['dispecer', 'followme'], `${P} 5.2.2`,
    tx('Mijenja se planirana pozicija za avion koji slijeće. Šta je dužnost dispečera?', 'The planned stand for a landing aircraft changes. What must the dispatcher do?'),
    [tx('Najaviti promjenu KL prilikom najave slijetanja', 'Announce the change to ATC when announcing the landing'), tx('Javiti samo vozaču cistijerne', 'Tell only the tanker driver'), tx('Sačekati da pilot sam pita', 'Wait for the pilot to ask'), tx('Promijeniti plan bez javljanja', 'Change the plan without telling anyone')],
    tx('Tako promjenu čuje i vozač „FOLLOW ME“, koji je na slušanju na kanalu 1.', 'FOLLOW ME hears it too, listening on channel 1.')],
  ['a_aip', 'plan', 'ga_dispatch', ['dispecer'], `${P} 5.2.2 / 6`,
    tx('Po čemu dispečer određuje da li avion smije na određenu poziciju?', 'What does the dispatcher use to decide whether an aircraft fits a stand?'),
    [tx('Dimenzije aviona i AIP karta (Aircraft Parking/Docking Chart)', 'Aircraft dimensions and the AIP Parking/Docking Chart'), tx('Želja avio-kompanije', 'The airline’s preference'), tx('Prva slobodna pozicija po redu', 'The first free stand in order'), tx('Udaljenost od terminala', 'Distance to the terminal')],
    tx('Svi avioni se parkiraju prema dimenzijama objavljenim u AIP-u, za što odgovara dispečer.', 'All aircraft park according to dimensions published in the AIP; the dispatcher is responsible.')],
  // GA
  ['g_big', 'ga', 'ga_dispatch', ['kontrolor', 'dispecer'], `${P} 5.3`,
    tx('Posada mlaznjaka raspona 28 m na GA8 želi da startuje i sama izađe. Šta joj kažeš?', 'The crew of a 28 m jet on GA8 wants to start up and taxi out. What do you tell them?'),
    [tx('Nije dozvoljeno, prvo vuča traktorom na poziciju za startovanje', 'Not allowed, first a tow to a start-up stand'), tx('Dozvoljeno uz parkera-signalistu', 'Allowed with a marshaller'), tx('Dozvoljeno ako je GA7 prazna', 'Allowed if GA7 is empty'), tx('Dozvoljeno samo noću', 'Allowed only at night')],
    tx('Avioni raspona preko 20 m sa GA1–GA12 ne smiju se kretati na sopstveni pogon.', 'Aircraft over 20 m on GA1–GA12 must not move under own power.')],
  ['g_light', 'ga', 'ga_dispatch', ['dispecer'], `${P} 5.3`,
    tx('Koji avion smije na sopstveni pogon da se parkira na GA4?', 'Which aircraft may park on GA4 under its own power?'),
    [tx('MTOW 1,1 t, a susjedne pozicije su slobodne', 'MTOW 1.1 t with the adjacent bays free'), tx('MTOW 1,1 t, a GA5 je zauzeta', 'MTOW 1.1 t while GA5 is occupied'), tx('MTOW 8 t, raspon 16 m', 'MTOW 8 t, wingspan 16 m'), tx('MTOW 40 t, raspon 28 m', 'MTOW 40 t, wingspan 28 m')],
    tx('Izuzetak važi samo za laku i ultralaku avijaciju ispod 2 t MTOW i samo ako su susjedne pozicije slobodne.', 'The exception covers only light aircraft below 2 t MTOW with free adjacent bays.')],
  ['g_exit', 'ga', 'ga_dispatch', ['followme', 'dispecer'], `${P} 5.3`,
    tx('KL traži sigurno voženje za avion sa GA platforme, a put do „B“ mu je zatvoren. Šta radi „FOLLOW ME“?', 'ATC asks for safe taxi for a GA aircraft whose way to “B” is blocked. What does FOLLOW ME do?'),
    [tx('Ne odobrava dok nema slobodnu putanju do „B“', 'Does not approve until the path to “B” is clear'), tx('Odobrava, pilot će sam zaobići', 'Approves, the pilot will steer around'), tx('Odobrava ako je raspon manji od 20 m', 'Approves if the wingspan is below 20 m'), tx('Prosljeđuje odluku kontroloru opsluživanja', 'Leaves it to the turnaround coordinator')],
    tx('Bez slobodne putanje do rulne staze „B“ nema odobrenja za odlazak.', 'Without a clear path to TWY “B” there is no departure approval.')],
  ['g_modes', 'ga', 'ga_dispatch', ['dispecer'], `${P} 5.3`,
    tx('U koliko režima radi platforma generalne avijacije?', 'How many modes does the GA apron operate in?'),
    [tx('Tri: sopstveni pogon, avio-traktor i kombinovani', 'Three: own power, tow tractor and combined'), tx('Dva: dnevni i noćni', 'Two: day and night'), tx('Jedan: samo avio-traktor', 'One: tow tractor only'), tx('Četiri, po godišnjim dobima', 'Four, by season')],
    tx('Dispečer odobrava parkiranje u skladu sa režimom iz tačke 5.3.', 'The dispatcher approves parking according to the mode in 5.3.')],
  // Jet blast
  ['j_beacon', 'beacon', 'jet_blast', ['vozac', 'parker', 'stjuardesa'], `${J} 5.4`,
    tx('Prilaziš parkiranom avionu na kojem radi anti-collision svjetlo. Šta to znači za tebe?', 'You approach a parked aircraft with its anti-collision light on. What does it mean for you?'),
    [tx('Motori startuju ili rade, prilagodi kretanje', 'Engines are starting or running, adapt your movement'), tx('Avion je ugašen i siguran', 'The aircraft is shut down and safe'), tx('Počinje ukrcaj putnika', 'Boarding is starting'), tx('Avion čeka gorivo', 'The aircraft is waiting for fuel')],
    tx('Osoblje i vozači moraju pratiti kretanje aviona i anti-collision svjetlo na parkiranim avionima.', 'Staff and drivers must watch aircraft movement and the anti-collision light.')],
  ['j_uld', 'gse', 'jet_blast', ['vozac', 'kontrolor'], `${J} 5.5`,
    tx('Šta je posebno opasno ostaviti neosigurano u zoni izduvnog mlaza?', 'What is especially dangerous to leave unsecured in the blast zone?'),
    [tx('Prazne kontejnere za prtljag', 'Empty baggage containers'), tx('Punu cistijernu', 'A full fuel tanker'), tx('Avio-traktor', 'A tow tractor'), tx('Vozilo „FOLLOW ME“', 'The FOLLOW ME car')],
    tx('Oprema male težine, kao prazni kontejneri, sklona je nekontrolisanom pomjeranju.', 'Light equipment such as empty containers can move uncontrollably.')],
  ['j_park', 'gse', 'jet_blast', ['vozac'], `${J} 5.5`,
    tx('Gdje se vozila za opsluživanje prvenstveno parkiraju?', 'Where are service vehicles primarily parked?'),
    [tx('Iza servisne saobraćajnice kod pozicija 6 i 7', 'Behind the service road near Stands 6 and 7'), tx('Na servisnoj saobraćajnici ispred pozicije 1', 'On the service road in front of Stand 1'), tx('Na rulnoj stazi do parkirnog mjesta', 'On the stand taxilane'), tx('Pored pozicije GA1', 'Next to GA1')],
    tx('Manji dio može i kod pozicije 2, za opsluživanje na bliskim pozicijama. Na samoj saobraćajnici nije dozvoljeno.', 'A smaller area is near Stand 2 for nearby servicing. Parking on the road itself is prohibited.')],
  ['j_brake', 'gse', 'jet_blast', ['vozac'], `${J} 5.5`,
    tx('Šta svako parkirano vozilo na platformi mora da ima?', 'What must every parked vehicle on the apron have?'),
    [tx('Aktiviranu ručnu kočnicu', 'Parking brake applied'), tx('Upaljen motor', 'Engine running'), tx('Vozača u kabini', 'A driver in the cab'), tx('Otvorena vrata', 'Open doors')],
    tx('Uz ručnu kočnicu, kod opsluživanja se dodaju i stabilizatori ili podmetači kada je to propisano.', 'During servicing, stabilisers or chocks are added where prescribed.')],
  ['j_orient', 'layout', 'jet_blast', ['vozac', 'parker', 'kontrolor'], `${J} 5.1.1`,
    tx('Zašto je izduvni mlaz u Tivtu veći problem nego na aerodromima sa „push-out“ parkiranjem?', 'Why is jet blast a bigger issue in Tivat than at push-out airports?'),
    [tx('Avioni se parkiraju nosem ka rulnoj stazi, pa mlaz ide na servisnu saobraćajnicu', 'Aircraft park nose toward the taxilane, so the blast hits the service road'), tx('Avioni u Tivtu imaju jače motore', 'Aircraft in Tivat have stronger engines'), tx('Pista je kraća', 'The runway is shorter'), tx('Nema službe za upravljanje platformom', 'There is no apron management')],
    tx('Mlaz djeluje pri ulasku, startovanju i izlasku sa pozicije.', 'Blast acts during entry, engine start and exit.')],
  // Engine test
  ['e_info', 'engine', 'engine_test', ['dispecer', 'kontrolor'], `${J} 5.6`,
    tx('Šta posada mora navesti da bi testiranje motora bilo odobreno?', 'What must the crew state for an engine test to be approved?'),
    [tx('Približno trajanje testiranja', 'The approximate duration'), tx('Broj putnika', 'The number of passengers'), tx('Količinu goriva', 'The fuel quantity'), tx('Ime mehaničara', 'The mechanic’s name')],
    tx('Bez približnog vremena postupak se ne može odobriti.', 'Without an approximate time the request cannot be approved.')],
  ['e_who', 'engine', 'engine_test', ['dispecer', 'kontrolor'], `${J} 5.6`,
    tx('Ko odobrava testiranje motora na poziciji 7?', 'Who approves an engine test on Stand 7?'),
    [tx('Dispečer saobraćaja', 'The traffic dispatcher'), tx('Parker-signalista', 'The marshaller'), tx('Vozač cistijerne', 'The tanker driver'), tx('Zemaljska stjuardesa', 'The ground stewardess')],
    tx('Zahtjev ide preko kontrolora opsluživanja ili KL, a odobrava ga dispečer ako je pozicija 7 slobodna.', 'The request goes via the coordinator or ATC; the dispatcher approves it if Stand 7 is free.')],
  ['e_end', 'engine', 'engine_test', ['dispecer', 'vozac'], `${J} 5.6`,
    tx('Test motora je završen. Kada se uklanja znak „STOP“?', 'The engine test has ended. When is the STOP sign removed?'),
    [tx('Nakon obavještenja dispečera na kanalu 2', 'After the dispatcher’s announcement on channel 2'), tx('Čim se motori utišaju', 'As soon as the engines quieten'), tx('Kada prvi vozač treba da prođe', 'When the first driver needs to pass'), tx('Na kraju smjene', 'At the end of the shift')],
    tx('Dispečer preko kanala 2 javlja da je test završen, pa se tek onda uklanja znak.', 'The dispatcher announces the end on channel 2, and only then is the sign removed.')],
  // Passengers
  ['x_start', 'pax', 'passenger_blast', ['parker', 'stjuardesa'], `${J} 5.3.2`,
    tx('Avion je spreman za startovanje, a iza njega ide kolona putnika. Šta radi parker-signalista?', 'An aircraft is ready to start but passengers walk behind it. What does the marshaller do?'),
    [tx('Ne počinje startovanje dok se putnici ne zaustave ili ne prođu', 'Does not begin start-up until passengers are stopped or have passed'), tx('Startuje samo jedan motor', 'Starts only one engine'), tx('Startuje, ali na IDLE snazi', 'Starts, but at IDLE'), tx('Prepušta odluku pilotu', 'Leaves the decision to the pilot')],
    tx('Traži da se putnici zaustave ili čeka da kolona prođe, ako za to treba malo vremena.', 'He asks for the column to stop, or waits for it to pass if that takes little time.')],
  ['x_plan', 'pax', 'passenger_blast', ['stjuardesa'], `${J} 5.3.1`,
    tx('Šta stjuardesa provjerava prije nego što kolona putnika krene od aviona ka terminalu?', 'What does the stewardess check before the column leaves the aircraft for the terminal?'),
    [tx('Da li je planirano kretanje drugih aviona blizu putanje', 'Whether other aircraft movements are planned near the route'), tx('Da li su svi putnici preuzeli prtljag', 'Whether everyone has their baggage'), tx('Da li je terminal prazan', 'Whether the terminal is empty'), tx('Da li je cistijerna stigla', 'Whether the tanker has arrived')],
    tx('Na osnovu toga planira kretanje kolone.', 'She plans the column’s movement on that basis.')],
  ['x_order', 'pax', 'passenger_blast', ['kontrolor', 'stjuardesa'], `${J} 5.3.2`,
    tx('Ko odlučuje kada počinje ukrcaj putnika i planira njihovo kretanje u odnosu na saobraćaj?', 'Who decides when boarding starts and plans passenger movement against traffic?'),
    [tx('Kontrolor opsluživanja', 'The turnaround coordinator'), tx('Kontrolor letenja', 'The air traffic controller'), tx('Vozač „FOLLOW ME“', 'The FOLLOW ME driver'), tx('Kapetan aviona', 'The captain')],
    tx('Kontrolor opsluživanja vazduhoplova odlučuje o početku ukrcaja i planira kretanje putnika.', 'The turnaround coordinator decides on boarding and plans the movement.')],
  ['x_priority', 'pax', 'passenger_blast', ['followme', 'stjuardesa', 'parker'], `${J} 5.3.1`,
    tx('Avion ulazi na poziciju, kolona nije zaustavljena i prolazi pored nje. Šta radi „FOLLOW ME“?', 'An aircraft is entering a stand, the column was not stopped and is passing by. What does FOLLOW ME do?'),
    [tx('Zaustavlja ulazak aviona', 'Stops the aircraft from entering'), tx('Pušta avion, jer načelno ima prednost', 'Lets it in, as aircraft normally have priority'), tx('Signalizira putnicima da potrče', 'Signals passengers to run'), tx('Čeka instrukciju KL', 'Waits for ATC instructions')],
    tx('Avion načelno ima prednost, ali kada prethodne mjere nijesu sprovedene, sigurnost putnika je prioritet.', 'Aircraft normally have priority, but when earlier measures were not taken, passenger safety comes first.')],
];

const HAND: BankQuestion[] = RAW.map(([id, group, mission, roles, ref, q, options, why]) => ({
  id, group, mission, roles, ref, q, options, why,
}));

/* ------------------------------------------------------------------ */
/* Generated families: same rule, different aircraft / stand / numbers */
/* ------------------------------------------------------------------ */
const WIDE = ['A319', 'A320', 'A321', 'B737', 'B738', 'B38M'];

const adj: BankQuestion[] = ADJACENT.flatMap((c, i) =>
  [0, 1].map((k) => {
    const type = WIDE[(i * 2 + k * 3) % WIDE.length];
    const others = ['1', '2', '3', '4', '5'].filter((s) => s !== c.guard && s !== c.from).slice(0, 3);
    return {
      id: `adj_${c.from}${c.twy}_${k}`,
      group: 'adj',
      mission: 'marshalling',
      roles: ['parker', 'followme'] as RoleId[],
      ref: `${P} 5.2.1`,
      q: tx(`${type} kreće sa pozicije ${c.from} ka rulnoj stazi „${c.twy}“. Na kojoj poziciji parker-signalista obezbjeđuje parkirani avion?`,
        `A ${type} leaves Stand ${c.from} for TWY “${c.twy}”. On which stand does the marshaller guard the parked aircraft?`),
      options: [c.guard, ...others].map(stand),
      why: tx(`Za raspon 33–36 m: ${c.from} → „${c.twy}“ znači signalista na poziciji ${c.guard}.`,
        `For 33–36 m wingspans: ${c.from} → “${c.twy}” means a marshaller on Stand ${c.guard}.`),
    };
  })
);

const gaps = ([['5,2', 5.2], ['3,1', 3.1], ['4,8', 4.8], ['2,4', 2.4], ['6,0', 6], ['4,1', 4.1]] as [string, number][]).map(([label, v], i): BankQuestion => {
  const ok = v >= 4.5;
  const a = tx('Voženje je moguće uz parkera-signalistu pored vozila', 'Taxi possible with a marshaller beside the vehicle');
  const b = tx('Voženje nije moguće dok vozilo ne napusti stazu', 'Taxi not possible until the vehicle leaves');
  const veh = [tx('cistijerne', 'fuel tanker'), tx('vozila keteringa', 'catering truck'), tx('traktora', 'tractor')][i % 3];
  return {
    id: `gap_${v}`,
    group: 'gap',
    mission: 'departure_obstacle',
    roles: ['followme', 'parker'],
    ref: `${P} 5.2.1`,
    q: tx(`Procjenjuješ da krilo aviona C kategorije prolazi na ${label} m od ${veh.cg}. Šta javljaš KL?`,
      `You estimate a Code C wing will pass ${label.replace(',', '.')} m from the ${veh.en}. What do you report to ATC?`),
    options: [ok ? a : b, ok ? b : a, tx('Staza je slobodna, signalista nije potreban', 'Taxilane clear, no marshaller needed'), tx('Avion može proći uz navođenje iz vozila „FOLLOW ME“', 'The aircraft can pass guided from the FOLLOW ME car')],
    why: ok
      ? tx(`${label} m je najmanje propisanih 4,5 m, ali je vozilo na stazi, pa je signalista obavezan.`, `${label.replace(',', '.')} m meets the 4.5 m minimum, but a vehicle is on the taxilane, so a marshaller is mandatory.`)
      : tx(`${label} m je manje od propisanih 4,5 m. Javi KL da voženje nije moguće i provjeri vrijeme oslobađanja.`, `${label.replace(',', '.')} m is below the required 4.5 m. Report taxi not possible and check when it clears.`),
  };
});

const tableCg = getJetBlastTable('cg');
const tableEn = getJetBlastTable('en');
const table: BankQuestion[] = tableCg.flatMap((row, i) =>
  (['idleRange', 'togaRange'] as const).map((k) => {
    const others = [...new Set(tableCg.map((r) => r[k]).filter((v) => v !== row[k]))].slice(0, 3);
    const other = k === 'idleRange' ? 'togaRange' : 'idleRange';
    const distract = [...others.slice(0, 2), row[other]];
    return {
      id: `tab_${i}_${k}`,
      group: k === 'idleRange' ? 'tab_idle' : 'tab_toga',
      mission: 'toga_blast',
      roles: ['parker', 'vozac', 'dispecer'] as RoleId[],
      ref: `${J} 5.1.1 (str. 7)`,
      q: k === 'idleRange'
        ? tx(`Koja je sigurnosna udaljenost iza motora na IDLE snazi: ${row.aircraft}?`, `What is the safety distance behind the engines at IDLE: ${tableEn[i].aircraft}?`)
        : tx(`Koja je sigurnosna udaljenost iza motora na TO/GA snazi: ${row.aircraft}?`, `What is the safety distance behind the engines at TO/GA: ${tableEn[i].aircraft}?`),
      options: [row[k], ...distract].map(same),
      why: tx(`Po tabeli za ${row.aircraft}: IDLE ${row.idleRange}, TO/GA ${row.togaRange}.`, `Table values for ${tableEn[i].aircraft}: IDLE ${row.idleRange}, TO/GA ${row.togaRange}.`),
    };
  })
);

const PHASES = [tx('startuje motore', 'is starting engines'), tx('ulazi na poziciju', 'is entering the stand'), tx('izlazi sa pozicije', 'is leaving the stand')];
export function roadQuestion(s: string, who: 'vehicle' | 'person', phase: number): BankQuestion {
  const has = DEFLECTOR_STANDS.includes(s);
  const allowed = tx('Smije, jer ta pozicija ima deflektore', 'Yes, that stand has deflectors');
  const noDef = tx('Ne smije, jer ta pozicija nema deflektore', 'No, that stand has no deflectors');
  const never = tx('Ne smije, pješacima je u tim fazama prolaz uvijek zabranjen', 'No, pedestrians may never pass during these phases');
  const hurry = tx('Smije ako brzo prođe', 'Yes, if passing quickly');
  const correct = who === 'person' ? never : has ? allowed : noDef;
  const ph = PHASES[phase];
  return {
    id: `road_${s}_${who}_${phase}`,
    group: `road_${who}`,
    mission: 'jet_blast',
    roles: who === 'person' ? ALL : ['vozac', 'kontrolor'],
    ref: `${J} 5.4`,
    q: who === 'person'
      ? tx(`Avion na poziciji ${s} ${ph.cg}. Smije li radnik pješke proći servisnom saobraćajnicom pored te pozicije?`, `The aircraft on Stand ${s} ${ph.en}. May a worker on foot pass along the service road by that stand?`)
      : tx(`Avion na poziciji ${s} ${ph.cg}. Smije li vozilo proći servisnom saobraćajnicom pored te pozicije?`, `The aircraft on Stand ${s} ${ph.en}. May a vehicle pass along the service road by that stand?`),
    options: [correct, ...[allowed, noDef, never, hurry].filter((o) => o !== correct && !(who === 'vehicle' && o === never) && !(who === 'person' && o === noDef && !has))],
    why: tx('Osoblju je prolaz zabranjen kod svih pozicija dok avion ulazi, startuje ili izlazi. Vozilima je zabranjen kod pozicija bez deflektora: 1, 2, 3 i 7.',
      'Staff may not pass any stand while an aircraft enters, starts or leaves. Vehicles may not pass stands without deflectors: 1, 2, 3 and 7.'),
  };
}
const road = [
  roadQuestion('1', 'vehicle', 0), roadQuestion('2', 'vehicle', 1), roadQuestion('3', 'vehicle', 2), roadQuestion('7', 'vehicle', 0),
  roadQuestion('4', 'vehicle', 2), roadQuestion('5', 'vehicle', 0), roadQuestion('6', 'vehicle', 1),
  roadQuestion('4', 'person', 0), roadQuestion('5', 'person', 1), roadQuestion('6', 'person', 2),
];

export function blastNeighbour(from: string, kind: 'enter' | 'exitA'): BankQuestion {
  const n = Number(from);
  const hit = String(kind === 'enter' ? n + 1 : n - 1);
  const pool = ['1', '2', '3', '4', '5', '6'].filter((s) => s !== hit && s !== from);
  const near = String(kind === 'enter' ? n - 1 : n + 1);
  const wrong = [...pool.filter((s) => s === near), ...pool.filter((s) => s !== near)].slice(0, 3);
  return {
    id: `nb_${kind}_${from}`,
    group: `nb_${kind}`,
    mission: 'jet_blast',
    roles: ['kontrolor', 'vozac', 'parker'],
    ref: `${J} 5.1.2`,
    q: kind === 'enter'
      ? tx(`Avion ulazi na poziciju ${from}. Na kojoj susjednoj poziciji se prekida točenje goriva i ukrcaj na prednje stepenice?`, `An aircraft enters Stand ${from}. On which adjacent stand do refuelling and forward-stairs boarding stop?`)
      : tx(`Avion izlazi sa pozicije ${from} i ide na PSS preko „A“. Na kojoj poziciji je zabranjeno točenje goriva?`, `An aircraft leaves Stand ${from} for the runway via “A”. On which stand is refuelling prohibited?`),
    options: [hit, ...wrong].map(stand),
    why: kind === 'enter'
      ? tx('Pri ulasku mlaz pogađa susjednu poziciju sa većim brojem.', 'On entry the blast hits the adjacent stand with the higher number.')
      : tx('Pri izlasku preko „A“ mlaz pogađa susjednu poziciju sa manjim brojem.', 'On exit via “A” the blast hits the adjacent stand with the lower number.'),
  };
}
const nb = [...['1', '2', '3', '4'].map((s) => blastNeighbour(s, 'enter')), ...['2', '3', '4', '5'].map((s) => blastNeighbour(s, 'exitA'))];

const gaRules: BankQuestion[] = GA_CONFLICT_RULES.flatMap((r) => {
  const all = Array.from({ length: 12 }, (_, i) => `GA${i + 1}`);
  const free = all.filter((b) => !r.blockedBy.includes(b));
  return [0, 1].map((k): BankQuestion => {
    const bad = r.blockedBy[(k * 2) % r.blockedBy.length];
    const ok = [free[k % free.length], free[(k + 1) % free.length], free[free.length - 1]].filter((v, i, a) => a.indexOf(v) === i);
    return {
      id: `garule_${r.stand}_${k}`,
      group: 'garule',
      mission: 'ga_combined',
      roles: ['dispecer'],
      ref: `${P} 5.3`,
      q: tx(`Kombinovani režim: zauzeta je samo jedna GA pozicija. Koja sprečava parkiranje na ${r.stand} na sopstveni pogon?`, `Combined mode: only one GA bay is occupied. Which one prevents self-powered parking on ${r.stand}?`),
      options: [bad, ...ok].map(same),
      why: tx(r.description, `${r.stand} is available only when ${r.blockedBy.join(', ')} are free.`),
    };
  });
});

const spans = ([['15,2', 0], ['17,2', 0], ['19,6', 0], ['21,4', 1], ['26,2', 1], ['28,7', 1]] as [string, number][]).map(([sp, big]): BankQuestion => {
  const a = tx('Na sopstveni pogon, na poziciju G1–G6 ako uslovi to dozvoljavaju', 'Under own power, to G1–G6 if conditions allow');
  const b = tx('Isključivo uz pomoć avio-traktora', 'Only with a tow tractor');
  return {
    id: `span_${sp}`,
    group: 'span',
    mission: 'ga_dispatch',
    roles: ['dispecer', 'kontrolor', 'followme'],
    ref: `${P} 5.3`,
    q: tx(`Biznis avion raspona krila ${sp} m dolazi na GA platformu. Kako smije da se kreće na njoj?`, `A business aircraft with a ${sp.replace(',', '.')} m wingspan arrives at the GA apron. How may it move there?`),
    options: [big ? b : a, big ? a : b, tx('Na sopstveni pogon na bilo koju GA1–GA12 poziciju', 'Under own power to any GA1–GA12 bay'), tx('Kako posada odluči', 'As the crew decides')],
    why: tx('Granica je 20 m: ispod je dozvoljen sopstveni pogon na G1–G6, a iznad isključivo avio-traktor.', 'The limit is 20 m: below it own power is allowed on G1–G6, above it only a tow tractor.'),
  };
});

/* ------------------------------------------------------------------ */
/* Existing quiz and daily scenarios join the same bank                */
/* ------------------------------------------------------------------ */
const LEGACY_META: Record<string, [string, string, RoleId[], string]> = {
  q1: ['zone', 'zones', ['vozac', 'followme'], `${P} 5.1`],
  q2: ['gap', 'departure_obstacle', ['followme', 'parker'], `${P} 5.2.1`],
  q3: ['allclear', 'marshalling', ['parker'], `${P} 5.2.1`],
  q4: ['adj', 'marshalling', ['parker', 'followme'], `${P} 5.2.1`],
  q5: ['prio', 'priorities', ['parker', 'followme'], `${P} 5.2.1`],
  q6: ['arrival', 'arrival_road', ['vozac', 'kontrolor'], `${P} 5.2.2`],
  q7: ['span', 'ga_dispatch', ['dispecer', 'kontrolor'], `${P} 5.3`],
  q8: ['garule', 'ga_combined', ['dispecer'], `${P} 5.3`],
  q9: ['defl', 'jet_blast', ['vozac', 'parker', 'kontrolor'], `${J} 5.1.1`],
  q10: ['hazard', 'toga_blast', ALL, `${J} 5.1.1 (str. 8)`],
  q11: ['engine', 'engine_test', ['dispecer', 'kontrolor'], `${J} 5.6`],
  q12: ['mtow', 'jet_blast', ['dispecer'], `${J} 5.1.2`],
};
const first = <T,>(list: readonly T[], i: number): T[] => [list[i], ...list.filter((_, k) => k !== i)];
const enQuiz = getQuizQuestions('en');
const legacy: BankQuestion[] = getQuizQuestions('cg').map((q, i) => {
  // Anything outside the table comes from the SMATSA coordination agreement
  const [group, mission, roles, ref] =
    LEGACY_META[q.id] ?? [`akl_${q.id}`, 'hs1_hotspot', ['vozac', 'followme', 'dispecer'] as RoleId[], 'Sporazum AKL v4.0'];
  const en = enQuiz[i];
  return {
    id: q.id, group, mission, roles, ref,
    q: tx(q.question, en.question),
    options: first(q.options.map((o, k) => tx(o, en.options[k])), q.correctIndex),
    why: tx(q.explanation, en.explanation),
  };
});

const DAILY_ROLES: Record<string, RoleId[]> = {
  ds_ga_tow_rule: ['dispecer', 'kontrolor'],
  ds_jet_blast_deflectors: ['dispecer'],
  ds_engine_runup_stand7: ['dispecer', 'kontrolor'],
  ds_beacon_refuel_halt: ['kontrolor', 'vozac'],
  ds_pax_column_priority: ['stjuardesa', 'followme', 'parker'],
  ds_fod_stand_walk: ALL,
  ds_all_clear_ban: ['parker'],
};
const daily: BankQuestion[] = DAILY_SCENARIOS.map((d) => ({
  id: d.id,
  group: d.id,
  mission: d.relatedMissionId,
  roles: DAILY_ROLES[d.id] ?? ['vozac', 'followme'],
  ref: d.category,
  q: tx(`${d.cg.situation} ${d.cg.question}`, `${d.en.situation} ${d.en.question}`),
  options: first(d.cg.options.map((o, k) => tx(o, d.en.options[k])), d.correctIndex),
  why: tx(d.cg.explanation, d.en.explanation),
}));

export const QUESTION_BANK: BankQuestion[] = [
  ...HAND, ...adj, ...gaps, ...table, ...road, ...nb, ...gaRules, ...spans, ...legacy, ...daily, ...STORM_QUESTIONS, ...FOD_QUESTIONS, ...REFUEL_QUESTIONS, ...STAIRS_QUESTIONS, ...DRIVER_QUESTIONS, ...HANDOVER_QUESTIONS, ...VEHICLE_QUESTIONS, ...REPORT_QUESTIONS,
];
