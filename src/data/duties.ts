import { type RoleId, tx, type Txt } from '../game/types';
import type { DutyPicture } from '../components/DutyArt';

export interface Duty {
  text: Txt;
  ref: string;
  /** Misija koja vježba baš ovu dužnost. */
  mission: string;
  picture: DutyPicture;
}

const P = 'PRO.';
const V = 'Kretanje vozila';
const J = 'PRO.03.07';
const d = (picture: DutyPicture, mission: string, ref: string, cg: string, en: string): Duty => ({ picture, mission, ref, text: tx(cg, en) });

/** Važi za svakoga, bez obzira na ulogu i firmu. */
export const COMMON_DUTIES: Duty[] = [
  d('phone', 'report', 'PRI.03.01, 3.2.1', 'Događaj koji je ugrozio ili mogao da ugrozi sigurnost odmah prijavi šefu smjene Službe zemaljskog opsluživanja.', 'Report any event that endangered or could have endangered safety at once to the ground handling shift supervisor.'),
  d('phone', 'report', 'PRI.03.01, 0.2', 'Ako se postupak ne može primijeniti, odmah reci nadređenom ili Menadžeru za sigurnost.', 'If a procedure cannot be applied, tell your superior or the Safety Manager at once.'),
];

/** Dužnosti iz procedura, za svaku ulogu na jednoj strani. */
export const DUTIES: Record<RoleId, Duty[]> = {
  vozac: [
    d('road', 'arrival_road', `${P} 6`, 'Ne staj na saobraćajnicu ispred pozicija 1, 2 i 3 dok na njih ulazi A320, B737 ili sličan avion.', 'Do not stop on the road in front of Stands 1, 2 and 3 while an A320, B737 or similar aircraft enters.'),
    d('redline', 'teamwork', `${V}, 5.5.3`, 'Prije crvene linije na glavnoj platformi traži odobrenje OC. Kada napustiš rulnu stazu, odjavi se.', 'Before the red line on the main apron ask OC for clearance. When you leave the taxilane, report it.'),
    d('runway', 'zones', `${V}, 5.4.1`, 'Na PSS, „A“, „B“ i travu uz stazu izlaziš samo uz odobrenje KL.', 'Enter the runway, “A”, “B” and the runway strip only with ATC clearance.'),
    d('speed', 'vehicles', `${V}, 5.3`, 'Poštuj ograničenja: 5 km/h uz avion, 15 na praznoj poziciji, 30 na servisnoj saobraćajnici.', 'Keep to the limits: 5 km/h near an aircraft, 15 on an empty stand, 30 on the service road.'),
    d('blast', 'jet_blast', `${J}, 5.4`, 'Ne prolazi vozilom pored pozicija 1, 2, 3 i 7 dok avion ulazi, startuje ili izlazi.', 'Do not drive past Stands 1, 2, 3 and 7 while an aircraft enters, starts or leaves.'),
    d('cab', 'vehicles', `${V}, 5.2.2`, 'Dok voziš: bez telefona i muzike, a radio-stanica uvijek pojačana.', 'While driving: no phone, no music, and the radio always turned up.'),
    d('noparking', 'vehicles', `${V}, 5.5.2`, 'Ne parkiraj na servisnoj saobraćajnici, ni na kratko.', 'Do not park on the service road, not even briefly.'),
  ],
  parker: [
    d('radio', 'departure_obstacle', `${P} 6`, 'Dođi pored vozila na poziv FOLLOW ME i javi KL da si stigao.', 'Go to the vehicle when FOLLOW ME calls you and tell ATC you have arrived.'),
    d('gap', 'departure_obstacle', `${P} 6`, 'Vodi avion pored vozila i ispravi svako malo odstupanje od linije.', 'Guide the aircraft past the vehicle and correct any small drift off the line.'),
    d('stop', 'marshalling', `${P} 6`, 'Zaustavi avion i na najmanju sumnju da će nešto dodirnuti.', 'Stop the aircraft at the slightest suspicion that it will touch something.'),
    d('neighbour', 'priorities', `${P} 5.2.1`, 'Kada kreće avion raspona krila 33–36 m, čuvaj avion na susjednoj poziciji.', 'When an aircraft with a 33–36 m wingspan leaves, guard the aircraft on the neighbouring stand.'),
    d('turn', 'marshalling', `${P} 5.2.1`, 'Za odlazak ka „B“ pokazuj desni zaokret. ALL CLEAR ne pokazuj prije nego što zaokret počne.', 'For a departure to “B” signal a right turn. Do not show ALL CLEAR before the turn begins.'),
    d('pax', 'passenger_blast', `${J}, 6`, 'Zaustavi avion koji ulazi na poziciju ako su putnici ispred ili pored nje.', 'Stop an aircraft entering a stand if passengers are in front of it or beside it.'),
    d('tow', 'teamwork', `${V}, 5.6`, 'Pri prevlačenju prati krila i rep i zaustavi traktor čim prijeti dodir.', 'During a tow watch the wings and tail and stop the tractor as soon as contact threatens.'),
  ],
  followme: [
    d('radio', 'departure_obstacle', `${P} 5.2.1`, 'Kada KL pita, provjeri cijelu putanju. Ako je staza slobodna, odmah javi.', 'When ATC asks, check the whole route. If the taxilane is clear, report at once.'),
    d('gap', 'departure_obstacle', `${P} 5.2.1`, 'Procijeni razmak. Za avione C kategorije mora ostati najmanje 4,5 m, inače voženje nije moguće.', 'Estimate the gap. For Code C aircraft at least 4.5 m must remain, otherwise taxi is not possible.'),
    d('neighbour', 'priorities', `${P} 6`, 'Pozovi parkera-signalistu pored vozila koje najviše zauzima stazu i kod susjednog aviona kada treba.', 'Call a marshaller to the vehicle that takes up most of the taxilane, and to the neighbouring aircraft when required.'),
    d('car', 'departure_obstacle', `${P} 6`, 'Ne navodi avion iz vozila. Ako ti čuvaš prolaz, izađi i stani pored prepreke.', 'Do not guide an aircraft from the car. If you guard the passage, get out and stand beside the obstacle.'),
    d('clock', 'teamwork', `${P} 5.2.1`, 'Ako je staza zauzeta, javi KL kada će se osloboditi. Kada vozilo ode, posebno potvrdi da je sigurna.', 'If the taxilane is occupied, tell ATC when it will be clear. Once the vehicle leaves, confirm separately that it is safe.'),
    d('ga', 'ga_combined', `${P} 5.3`, 'Ne odobravaj odlazak sa GA platforme ako avion nema slobodnu putanju do „B“.', 'Do not approve a departure from the GA apron if the aircraft has no clear route to “B”.'),
    d('pax', 'passenger_blast', `${J}, 5.3`, 'Zaustavi ulazak aviona ako putnici prolaze ispred ili pored pozicije.', 'Stop an aircraft from entering if passengers are passing in front of or beside the stand.'),
  ],
  dispecer: [
    d('stand', 'ga_dispatch', `${P} 6`, 'Odredi parking poziciju prema dimenzijama aviona i karti iz AIP-a.', 'Assign the stand according to the aircraft’s dimensions and the AIP chart.'),
    d('radio', 'teamwork', `${P} 6`, 'Najavi KL svaku promjenu planirane pozicije za avion u dolasku.', 'Tell ATC about every change of the planned stand for an arriving aircraft.'),
    d('tow', 'ga_dispatch', `${P} 5.3`, 'Na GA platformi na sopstveni pogon pusti samo avione raspona krila ispod 20 m. Veće vuče traktor.', 'On the GA apron allow only aircraft with a wingspan under 20 m to move under own power. Larger ones are towed.'),
    d('ga', 'ga_combined', `${P} 5.3`, 'Prije parkiranja na G1–G4 provjeri koje GA pozicije moraju biti slobodne.', 'Before parking on G1–G4 check which GA bays must be free.'),
    d('redline', 'teamwork', `${V}, 5.5.3`, 'Ne puštaj vozilo iza crvene linije ako se avion već kreće tuda, uskoro slijeće ili je voženje najavljeno.', 'Do not let a vehicle beyond the red line if an aircraft is already moving there, about to land, or its taxi is announced.'),
    d('channel', 'teamwork', `${V}, 5.6`, 'Obavijesti AKL na kanalu 1 prije nego što odobriš prevlačenje preko rulne staze glavne platforme.', 'Inform ATC on channel 1 before clearing a tow across the main apron taxilane.'),
    d('engine', 'engine_test', `${J}, 5.6`, 'Testiranje motora odobri samo na poziciji 7, uz sve propisane mjere.', 'Approve engine tests only on Stand 7, with all the prescribed measures.'),
  ],
  kontrolor: [
    d('road', 'arrival_road', `${P} 6`, 'Naredi da se vozila sklone ispred pozicija 1, 2 i 3 prije nego što uđe A320, B737 ili sličan avion.', 'Have vehicles removed from in front of Stands 1, 2 and 3 before an A320, B737 or similar aircraft enters.'),
    d('fuel', 'jet_blast', `${J}, 6`, 'Prekini točenje goriva i ulazak putnika kada mlaz sa susjedne pozicije prijeti tvojoj.', 'Stop refuelling and boarding when blast from the neighbouring stand threatens yours.'),
    d('pax', 'teamwork', `${J}, 5.3.2`, 'Odluči kada ukrcaj počinje, prema kretanju aviona pored putanje putnika.', 'Decide when boarding starts, based on aircraft movements along the passengers’ route.'),
    d('tow', 'ga_dispatch', `${P} 6`, 'Reci posadi aviona raspona preko 20 m na GA1–GA12 da ne smije da krene na sopstveni pogon.', 'Tell crews of aircraft over 20 m wingspan on GA1–GA12 that they may not move under own power.'),
    d('radio', 'ga_dispatch', `${P} 6`, 'Dogovori sa OC izvlačenje tog aviona na poziciju za startovanje.', 'Arrange with OC to have that aircraft towed to a start-up stand.'),
    d('clock', 'vehicles', `${V}, 5.5.2`, 'Vozilu koje ne može da prođe možeš nakratko zadržati ukrcaj, ako time ne praviš novo kašnjenje.', 'You may briefly hold boarding for a vehicle that cannot pass, if this causes no further delay.'),
  ],
  stjuardesa: [
    d('look', 'passenger_blast', `${J}, 5.3.1`, 'Prije polaska kolone provjeri koji avioni treba da se kreću pored putanje.', 'Before the column sets off check which aircraft are due to move along the route.'),
    d('pax', 'passenger_blast', `${J}, 6`, 'Zaustavi kolonu na sigurnoj udaljenosti kada avion ulazi na poziciju ili izlazi sa nje.', 'Stop the column at a safe distance while an aircraft enters or leaves a stand.'),
    d('clock', 'teamwork', `${J}, 6`, 'Pusti putnike dalje tek kada avion završi ulazak ili izlazak.', 'Let the passengers continue only when the aircraft has finished entering or leaving.'),
    d('walk', 'jet_blast', `${J}, 5.4`, 'Pješke ne prolazi pored pozicije na kojoj avion ulazi, startuje ili izlazi, ni kada ima deflektor.', 'Do not walk past a stand where an aircraft enters, starts or leaves, even if it has a deflector.'),
  ],
};
