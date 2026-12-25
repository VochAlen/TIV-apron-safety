import { type RoleId, type ScenePatch, shuffle, tx, type Txt } from '../game/types';

/** Učesnici: uloge iz igre, kontrolor letenja i posada aviona. */
export type Actor = RoleId | 'kl' | 'posada';
export const ACTORS: Record<Actor, Txt> = {
  vozac: tx('Vozač vozila', 'Vehicle driver'),
  dispecer: tx('OC, dispečer', 'OC dispatcher'),
  followme: tx('FOLLOW ME', 'FOLLOW ME'),
  parker: tx('Parker-signalista', 'Marshaller'),
  kontrolor: tx('Kontrolor opsluživanja', 'Turnaround coordinator'),
  stjuardesa: tx('Zemaljska stjuardesa', 'Ground stewardess'),
  kl: tx('KL (toranj)', 'ATC (tower)'),
  posada: tx('Posada aviona', 'Flight crew'),
};

export interface TeamStep {
  who: Actor;
  /** Radnja bez imena izvršioca, da se uloga ne odaje. */
  what: Txt;
  why: Txt;
  /** Šta se u 3D prikazu promijeni kada je korak urađen. */
  scene?: ScenePatch;
}
export interface TeamEvent {
  id: string;
  title: Txt;
  intro: Txt;
  ref: string;
  scene: ScenePatch;
  steps: TeamStep[];
}

const tanker = [{ id: 'fuel', kind: 'fuel' as const, stand: '3', gapM: 5.4 }];

export const TEAM_EVENTS: TeamEvent[] = [
  {
    id: 'tanker',
    title: tx('Cistijerna mora iza crvene linije', 'A fuel tanker must go beyond the red line'),
    intro: tx('Avion na poziciji 3 se toči. Cistijerna mora dijelom da stane na rulnu stazu. Ubrzo A320 sa pozicije 6 hoće ka „B“.', 'The aircraft on Stand 3 is being refuelled. The tanker must stand partly on the taxilane. Soon an A320 on Stand 6 wants to go to “B”.'),
    ref: 'Procedura o kretanju vozila, 5.5.3; PRO. 5.2.1',
    scene: { sceneAs: 'departure_obstacle', departingStand: '6', targetTwy: 'B', departAction: 'parked', obstacles: [] },
    steps: [
      { who: 'vozac', what: tx('Traži odobrenje i kaže: ko je, uz koju poziciju, koliko staze zauzima i koliko dugo', 'Asks for clearance and says who, at which stand, how much of the taxilane and for how long'), why: tx('Niko ne prelazi crvenu liniju prije odobrenja.', 'Nobody crosses the red line before clearance.') },
      { who: 'dispecer', what: tx('Provjerava dolaske, odlaske i najave KL, pa odobrava', 'Checks arrivals, departures and ATC notices, then clears it'), why: tx('Odobrenje se ne daje ako se avion već kreće tuda, uskoro slijeće ili je voženje najavljeno.', 'It is refused if an aircraft is already moving there, about to land, or its taxi is announced.'), scene: { obstacles: tanker } },
      { who: 'kl', what: tx('Pita da li je staza sigurna za voženje aviona sa pozicije 6', 'Asks whether the taxilane is safe for the aircraft on Stand 6'), why: tx('To se pita čim posada zatraži startovanje, prije nego što avion krene.', 'This is asked as soon as the crew requests start-up, before the aircraft moves.') },
      { who: 'followme', what: tx('Procjenjuje da ostaje bar 4,5 m, javlja da je moguće uz signalistu i poziva ga', 'Judges that at least 4.5 m remains, reports it is possible with a marshaller and calls him'), why: tx('Bez te procjene se ne zna da li signalista uopšte može da pomogne.', 'Without this estimate nobody knows whether a marshaller can help at all.') },
      { who: 'parker', what: tx('Staje pored cistijerne i javlja tornju da je na mjestu', 'Stands beside the tanker and tells the tower he is in place'), why: tx('Poziv nije dovoljan. Mora da stigne i da se javi.', 'The call is not enough. He must arrive and report.'), scene: { obstacles: tanker.map((o) => ({ ...o, guarded: true })) } },
      { who: 'kl', what: tx('Odobrava voženje', 'Approves taxi'), why: tx('Tek poslije javljanja da je signalista na mjestu.', 'Only after the report that the marshaller is in place.'), scene: { departAction: 'go' } },
      { who: 'vozac', what: tx('Napušta rulnu stazu i odjavljuje se', 'Leaves the taxilane and reports it clear'), why: tx('Dok se ne odjavi, za OC je staza i dalje zauzeta.', 'Until he reports, OC still considers the taxilane occupied.'), scene: { obstacles: [] } },
    ],
  },
  {
    id: 'blocked',
    title: tx('Vozilo keteringa blokira stazu', 'A catering truck blocks the taxilane'),
    intro: tx('Ketering kod pozicije 2 duboko zauzima rulnu stazu. A320 sa pozicije 6 je spreman i ide ka „B“.', 'The catering truck at Stand 2 is deep into the taxilane. An A320 on Stand 6 is ready to go to “B”.'),
    ref: 'PRO. 5.2.1',
    scene: { sceneAs: 'departure_obstacle', departingStand: '6', targetTwy: 'B', departAction: 'parked', obstacles: [{ id: 'catering', kind: 'catering', stand: '2', gapM: 1.2 }] },
    steps: [
      { who: 'kl', what: tx('Pita da li je staza sigurna za voženje aviona sa pozicije 6', 'Asks whether the taxilane is safe for the aircraft on Stand 6'), why: tx('Sve počinje pitanjem tornja.', 'Everything starts with the tower’s question.') },
      { who: 'followme', what: tx('Procjenjuje da nema 4,5 m i javlja da voženje nije moguće', 'Judges that 4.5 m is not available and reports that taxi is not possible'), why: tx('Kada nema razmaka, ni signalista ne pomaže.', 'Without the gap, not even a marshaller helps.') },
      { who: 'followme', what: tx('Pita kada će vozilo napustiti stazu', 'Asks when the vehicle will leave the taxilane'), why: tx('Toranj mora da zna koliko avion čeka.', 'The tower must know how long the aircraft will wait.') },
      { who: 'vozac', what: tx('Javlja koliko mu još treba: 5–7 minuta', 'Says how long he still needs: 5–7 minutes'), why: tx('Samo onaj ko opslužuje zna kada završava.', 'Only the person servicing knows when he finishes.') },
      { who: 'followme', what: tx('Prenosi to vrijeme tornju', 'Passes that time to the tower'), why: tx('Vrijeme je samo informacija, još nije odobrenje.', 'The time is only information, not yet an approval.') },
      { who: 'vozac', what: tx('Napušta rulnu stazu i odjavljuje se OC', 'Leaves the taxilane and reports to OC'), why: tx('Staza mora stvarno da se oslobodi prije potvrde.', 'The taxilane must really be vacated before it is confirmed.'), scene: { obstacles: [] } },
      { who: 'followme', what: tx('Potvrđuje tornju da je staza slobodna i sigurna', 'Confirms to the tower that the taxilane is clear and safe'), why: tx('Najavljenih 5–7 minuta ne zamjenjuje ovu potvrdu.', 'The announced 5–7 minutes does not replace this confirmation.') },
      { who: 'kl', what: tx('Odobrava voženje', 'Approves taxi'), why: tx('Posljednji korak, kada je staza potvrđena.', 'The last step, once the taxilane is confirmed.'), scene: { departAction: 'go' } },
    ],
  },
  {
    id: 'slot',
    title: tx('Avion ima SLOT, a staza je zauzeta', 'The aircraft has a SLOT but the taxilane is blocked'),
    intro: tx('Cistijerna kod pozicije 3 blokira stazu. Avion sa pozicije 6 ima SLOT, a druge putanje nema.', 'The tanker at Stand 3 blocks the taxilane. The aircraft on Stand 6 has a SLOT and there is no other route.'),
    ref: 'PRO. 5.2.1',
    scene: { sceneAs: 'departure_obstacle', departingStand: '6', targetTwy: 'B', departAction: 'parked', obstacles: [{ id: 'fuel', kind: 'fuel', stand: '3', gapM: 1.6 }] },
    steps: [
      { who: 'followme', what: tx('Javlja tornju da voženje nije moguće', 'Tells the tower that taxi is not possible'), why: tx('SLOT ne mijenja pravilo o razmaku.', 'A SLOT does not change the clearance rule.') },
      { who: 'kl', what: tx('Traži od dispečera da se opsluživanje prekine', 'Asks the dispatcher to have servicing interrupted'), why: tx('Zahtjev ne ide direktno vozaču, nego preko dispečera.', 'The request does not go straight to the driver but through the dispatcher.') },
      { who: 'dispecer', what: tx('Nalaže da se prekine opsluživanje i oslobodi staza', 'Orders servicing to stop and the taxilane to be cleared'), why: tx('Rulna staza do parkirnog mjesta je u nadležnosti aerodroma.', 'The stand taxilane is the airport’s responsibility.') },
      { who: 'vozac', what: tx('Prekida opsluživanje, napušta stazu i odjavljuje se', 'Stops servicing, leaves the taxilane and reports it clear'), why: tx('Pomjeranje za pola metra nije oslobađanje staze.', 'Moving half a metre does not clear the taxilane.'), scene: { obstacles: [] } },
      { who: 'followme', what: tx('Potvrđuje tornju da je staza slobodna i sigurna', 'Confirms to the tower that the taxilane is clear and safe'), why: tx('Potvrda je obavezna i kada se žuri.', 'The confirmation is mandatory even in a hurry.') },
      { who: 'kl', what: tx('Odobrava voženje', 'Approves taxi'), why: tx('Tek poslije potvrde.', 'Only after the confirmation.'), scene: { departAction: 'go' } },
    ],
  },
  {
    id: 'arrival',
    title: tx('A320 ulazi na poziciju 2', 'An A320 enters Stand 2'),
    intro: tx('Avion u dolasku je umjesto na 4 dobio poziciju 2. Ispred pozicije 2, na servisnoj saobraćajnici, stoji traktor.', 'The arriving aircraft was given Stand 2 instead of 4. A tractor stands on the service road in front of Stand 2.'),
    ref: 'PRO. 5.2.2 i 6',
    scene: { sceneAs: 'arrival_road', arrivalStand: '2', arrivalGo: false, clearedVehicleIds: [], roadVehicles: [{ id: 'tug', kind: 'tug', stand: '2' }, { id: 'catering', kind: 'catering', stand: '5' }] },
    steps: [
      { who: 'dispecer', what: tx('Najavljuje tornju promjenu parking pozicije', 'Tells the tower about the change of stand'), why: tx('Svaka promjena plana za avion u dolasku se najavljuje KL.', 'Every change of plan for an arriving aircraft is announced to ATC.') },
      { who: 'kontrolor', what: tx('Vidi vozilo ispred pozicije i nalaže da se skloni', 'Sees the vehicle in front of the stand and orders it moved'), why: tx('Kod raspona 33–36 m ta saobraćajnica mora biti prazna prije ulaska.', 'For a 33–36 m wingspan that road must be empty before entry.') },
      { who: 'vozac', what: tx('Sklanja traktor sa saobraćajnice ispred pozicije', 'Moves the tractor off the road in front of the stand'), why: tx('Prvo prazna saobraćajnica, pa ulazak aviona.', 'First the empty road, then the aircraft.'), scene: { clearedVehicleIds: ['tug'] } },
      { who: 'posada', what: tx('Ulazi na poziciju i potpuno se zaustavlja', 'Enters the stand and stops completely'), why: tx('Do tog trenutka niko ne prilazi.', 'Until that moment nobody approaches.'), scene: { arrivalGo: true } },
      { who: 'vozac', what: tx('Tek sada ponovo prolazi ispred pozicije', 'Only now passes in front of the stand again'), why: tx('Zabrana prestaje kada se avion konačno zaustavi.', 'The restriction ends once the aircraft has finally stopped.') },
    ],
  },
  {
    id: 'tow',
    title: tx('Prevlačenje sa pozicije 2 na GA platformu', 'Towing from Stand 2 to the GA apron'),
    intro: tx('Poslovni avion raspona 28 m ostaje više dana. Putnici su izašli. Avion se vuče preko rulne staze glavne platforme.', 'A business jet with a 28 m wingspan stays for several days. The passengers have left. It is towed across the main apron taxilane.'),
    ref: 'Procedura o kretanju vozila, 5.6',
    scene: { sceneAs: 'vehicles', activeZoneId: 'stand_taxilane' },
    steps: [
      { who: 'vozac', what: tx('Poziva parkere-signaliste koji će pratiti prevlačenje', 'Calls the marshallers who will watch the tow'), why: tx('Vozač aviotraktora sam ne vidi krila i rep.', 'The tractor driver cannot see the wings and tail himself.') },
      { who: 'vozac', what: tx('Spaja aviotraktor sa avionom', 'Connects the tractor to the aircraft'), why: tx('Odobrenje se traži kada je sve spremno za polazak.', 'Clearance is requested when everything is ready to go.') },
      { who: 'vozac', what: tx('Traži odobrenje za prevlačenje', 'Requests clearance for the tow'), why: tx('Prevlačenje odobrava OC.', 'OC clears the tow.') },
      { who: 'dispecer', what: tx('Obavještava toranj na kanalu 1 o prevlačenju preko rulne staze', 'Informs the tower on channel 1 about the tow across the taxilane'), why: tx('Toranj se obavještava prije odobrenja, ne poslije.', 'The tower is informed before the clearance, not after.') },
      { who: 'dispecer', what: tx('Odobrava prevlačenje', 'Clears the tow'), why: tx('Samo ako tom stazom nije već odobreno voženje drugog aviona.', 'Only if no other aircraft has been cleared on that taxilane.') },
      { who: 'parker', what: tx('Prati krila i rep i zaustavlja na najmanju opasnost od sudara', 'Watches the wings and tail and stops the tow at the slightest risk'), why: tx('Prepreke su drugi avioni, vozila i reflektori.', 'The obstacles are other aircraft, vehicles and floodlights.') },
      { who: 'vozac', what: tx('Javlja OC da je prevlačenje završeno', 'Tells OC that the tow is finished'), why: tx('Tek tada OC zna da je rulna staza slobodna.', 'Only then does OC know the taxilane is free.') },
    ],
  },
  {
    id: 'pax',
    title: tx('Kolona putnika i avion koji ulazi', 'A passenger column and an arriving aircraft'),
    intro: tx('Putnici idu pješke na ukrcaj na poziciju 4. Na poziciju 3, pored njihove putanje, treba da uđe avion.', 'Passengers walk to board on Stand 4. An aircraft is about to enter Stand 3, beside their route.'),
    ref: 'PRO.03.07, 5.3.2',
    scene: { sceneAs: 'passenger_blast', paxTargetStand: '4', paxScenarioId: 'pax_arrival', paxHalted: true, paxClear: false, arrivalStand: '3' },
    steps: [
      { who: 'kontrolor', what: tx('Provjerava kretanje aviona pored putanje i odlučuje da ukrcaj počne', 'Checks aircraft movements along the route and decides that boarding starts'), why: tx('On planira početak ukrcaja prema saobraćaju na platformi.', 'He plans the start of boarding around the apron traffic.'), scene: { paxHalted: false } },
      { who: 'stjuardesa', what: tx('Zaustavlja kolonu na sigurnoj udaljenosti od pozicije 3', 'Stops the column at a safe distance from Stand 3'), why: tx('Kolona staje prije nego što avion skrene na poziciju.', 'The column stops before the aircraft turns onto the stand.'), scene: { paxHalted: true } },
      { who: 'posada', what: tx('Ulazi na poziciju 3 i zaustavlja se', 'Enters Stand 3 and stops'), why: tx('Mlaz pri ulasku prelazi preko putanje putnika.', 'On entry the blast sweeps over the passengers’ route.'), scene: { paxHalted: false, paxClear: true } },
      { who: 'stjuardesa', what: tx('Pušta kolonu da nastavi', 'Lets the column continue'), why: tx('Tek kada avion završi ulazak.', 'Only when the aircraft has finished entering.') },
    ],
  },
];

/** The tanker event always comes up; two of the others are added. */
export function buildTeamwork(): TeamEvent[] {
  return [TEAM_EVENTS[0], ...shuffle(TEAM_EVENTS.slice(1)).slice(0, 2)];
}
