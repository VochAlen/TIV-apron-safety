import { SHOW_CONTACTS } from '../config';
import { STORM_REF } from './storm';
import { type BankQuestion, type RoleId, type Round, type ScenePatch, shuffle, tx, type Txt } from '../game/types';

/** Priručnik upravljanja sigurnošću Aerodroma Tivat, PRI.03.01, izdanje 03/00 od 10JUN25. */
export const SMS_REF = (p: string) => `PRI.03.01, ${p}`;

/** Kontakti iz tačke 3.3.1. Ovdje se mijenjaju, a sakrivaju se u src/config.ts. */
export const REPORT_CONTACTS = {
  shift: { phone: SHOW_CONTACTS ? '+382 32 670 934' : '', label: tx('Šef smjene Službe zemaljskog opsluživanja', 'Ground handling shift supervisor') },
  planning: { phone: SHOW_CONTACTS ? '+382 32 670 975' : '', label: tx('Služba za planiranje i upravljanje saobraćajem (OC)', 'Traffic planning and control (OC)') },
  email: SHOW_CONTACTS ? 'airportsafety@apm.co.me' : '',
};

export const MUST_REPORT: Txt[] = [
  tx('Udar ili dodir: avion, vozilo, oprema, prepreka. I kada se šteta ne vidi.', 'A strike or touch: aircraft, vehicle, equipment, obstacle. Even when no damage is visible.'),
  tx('Bliski susret: zamalo je došlo do udara.', 'A near miss: a collision was narrowly avoided.'),
  tx('Avion, vozilo ili osoba na PSS ili rulnoj stazi bez odobrenja.', 'An aircraft, vehicle or person on the runway or a taxiway without clearance.'),
  tx('Izduvni mlaz je pomjerio opremu ili ugrozio ljude.', 'Jet blast moved equipment or endangered people.'),
  tx('Putnici bez nadzora na platformi.', 'Passengers unsupervised on the apron.'),
  tx('Značajno izlivanje goriva, požar ili dim.', 'A significant fuel spill, fire or smoke.'),
  tx('Pogrešno utovaren ili neosiguran prtljag i teret.', 'Baggage or cargo loaded wrongly or not secured.'),
  tx('Opasan teret koji curi, oštećen je ili nije prijavljen.', 'Dangerous goods that leak, are damaged or undeclared.'),
  tx('Udar ptice ili životinja na stazi.', 'A bird strike or an animal on the runway.'),
];
export const MAY_REPORT: Txt[] = [
  tx('Opasnost koju vidiš, a još se ništa nije desilo.', 'A hazard you can see although nothing has happened yet.'),
  tx('Postupak koji je nejasan ili se u praksi ne može primijeniti.', 'A procedure that is unclear or cannot be applied in practice.'),
  tx('Loša navika koja se ponavlja, npr. telefon za volanom.', 'A bad habit that keeps recurring, such as using a phone while driving.'),
  tx('Prijedlog kako da posao bude sigurniji.', 'A suggestion for making the work safer.'),
];
/** Kome se prijavljuje nađeni FOD. */
export const FOD_REPORTING: { what: Txt; whom: Txt; then: Txt }[] = [
  { what: tx('Metalni predmet: vijak, zakovica, žica, komad metala', 'Metal object: bolt, rivet, wire, piece of metal'), whom: tx('Javi OC', 'Tell OC'), then: tx('Sačuvaj ga, može biti dio aviona.', 'Keep it, it may be an aircraft part.') },
  { what: tx('Manji dijelovi i otpad: plastika, trake, etikete, kesa', 'Smaller pieces and litter: plastic, straps, tags, bags'), whom: tx('Javi šefu smjene', 'Tell the shift supervisor'), then: tx('Ukloni ga i odloži u FOD kantu.', 'Remove it and put it in the FOD bin.') },
];
/** Polja obrasca za prijavu. */
export const REPORT_CONTENT: { title: Txt; text: Txt }[] = [
  { title: tx('Gdje i kada', 'Where and when'), text: tx('Pozicija ili staza, datum i tačno vrijeme.', 'Stand or taxiway, date and exact time.') },
  { title: tx('Šta se desilo', 'What happened'), text: tx('Samo ono što si vidio: avion, vozilo, ko je učestvovao.', 'Only what you saw: aircraft, vehicle, who was involved.') },
  { title: tx('Zašto, po tvom mišljenju', 'Why, in your opinion'), text: tx('Gužva, mrak, oprema, nejasan postupak.', 'Crowding, darkness, equipment, unclear procedure.') },
  { title: tx('Kako da se ne ponovi', 'How to prevent it'), text: tx('Tvoj prijedlog.', 'Your suggestion.') },
];

const ALL: RoleId[] = ['vozac', 'parker', 'followme', 'dispecer', 'kontrolor', 'stjuardesa'];

type Kind = 'must' | 'may' | 'no';
const busy: ScenePatch = { sceneAs: 'shift' };
const contact: ScenePatch = {
  sceneAs: 'departure_obstacle', departingStand: '6', targetTwy: 'B', departAction: 'go',
  obstacles: [{ id: 'catering', kind: 'catering', stand: '3', gapM: 1.4 }], crash: { kind: 'obstacle', stand: '3', run: 101 },
};
const blast: ScenePatch = { sceneAs: 'jet_blast', jetBlastFocusStand: '2', roadActor: null, reveal: false, selectedIds: [], crash: { kind: 'blast', run: 102 } };

const CASES: { id: string; kind: Kind; text: Txt; why: Txt; scene?: ScenePatch }[] = [
  { id: 'wing', kind: 'must', scene: contact, text: tx('Krilo aviona je zakačilo vozilo keteringa.', 'An aircraft wing struck a catering truck.'), why: tx('Svaki udar se prijavljuje odmah. Avion ne smije da leti dok se ne pregleda.', 'Every strike is reported at once. The aircraft must not fly until it is inspected.') },
  { id: 'blast', kind: 'must', scene: blast, text: tx('Izduvni mlaz je oborio stepenice pored pozicije 2. Niko nije povrijeđen.', 'Jet blast knocked over stairs beside Stand 2. Nobody was hurt.'), why: tx('To što niko nije povrijeđen ne mijenja obavezu. Događaj je ugrozio sigurnost.', 'The fact that nobody was hurt changes nothing. The event endangered safety.') },
  { id: 'touch', kind: 'must', text: tx('Stepenicama si lagano dodirnuo avion. Ogrebotina se ne vidi i niko te nije vidio.', 'You lightly touched an aircraft with the stairs. No scratch is visible and nobody saw you.'), why: tx('Šteta ispod oplate se ne vidi golim okom. Prijaviš odmah, prije nego što avion krene.', 'Damage under the skin is not visible. Report at once, before the aircraft moves.') },
  { id: 'near', kind: 'must', text: tx('Traktor je zakočio u posljednjem trenutku ispred aviona koji vozi. Nije bilo dodira.', 'A tractor braked at the last moment in front of a taxiing aircraft. There was no contact.'), why: tx('Bliski susret se tretira isto kao i sam događaj.', 'A near miss is treated the same as the event itself.') },
  { id: 'rwy', kind: 'must', text: tx('Vozilo izvođača radova je bez odobrenja izašlo na rulnu stazu „B“.', 'A contractor’s vehicle entered TWY “B” without clearance.'), why: tx('Neodobreni ulazak na PSS ili rulnu stazu je među najozbiljnijim događajima. Za PSS je cilj aerodroma nula.', 'An unauthorised entry onto the runway or a taxiway is among the most serious events. For the runway the airport’s target is zero.') },
  { id: 'load', kind: 'must', text: tx('Poslije polaska shvatiš da je prtljag utovaren u pogrešan magacin.', 'After departure you realise the baggage was loaded into the wrong hold.'), why: tx('Pogrešan utovar mijenja centražu aviona. Posada to mora da sazna što prije.', 'Wrong loading changes the aircraft’s balance. The crew must know as soon as possible.') },
  { id: 'dg', kind: 'must', text: tx('Iz jednog kofera curi tečnost jakog mirisa.', 'A strong-smelling liquid is leaking from a suitcase.'), why: tx('Može biti opasan teret. Javlja se odmah, a kofer ne ide u avion.', 'It may be dangerous goods. Report at once, and the suitcase does not go on board.') },
  { id: 'bird', kind: 'must', text: tx('Na prednjem dijelu motora aviona koji je sletio vidiš tragove ptice.', 'You see traces of a bird on the engine inlet of an aircraft that has landed.'), why: tx('Udar ptice se prijavljuje šefu smjene, a prijavu dalje popunjava tehničar za divlji svijet.', 'A bird strike is reported to the shift supervisor, and the wildlife technician completes the form.') },
  { id: 'pax', kind: 'must', text: tx('Dva putnika su se odvojila od kolone i sama šetaju između aviona.', 'Two passengers left the column and are walking alone between aircraft.'), why: tx('Prvo ih skloni na sigurno, pa odmah prijavi.', 'First bring them to safety, then report at once.') },
  { id: 'phone', kind: 'may', text: tx('Primjećuješ da kolege često koriste telefon dok voze. Ništa se nije desilo.', 'You notice that colleagues often use their phones while driving. Nothing has happened.'), why: tx('To je opasnost koja se može spriječiti. Možeš je prijaviti i anonimno.', 'It is a hazard that can be prevented. You can report it anonymously.') },
  { id: 'unclear', kind: 'may', text: tx('Uputstvo za novu opremu je nejasno i svako ga tumači drugačije.', 'The instructions for new equipment are unclear and everyone reads them differently.'), why: tx('Nejasni postupci su skrivena opasnost. Dobrovoljna prijava pomaže da se isprave.', 'Unclear procedures are a hidden hazard. A voluntary report helps to correct them.') },
  { id: 'idea', kind: 'may', text: tx('Imaš ideju: ogledalo na uglu servisne saobraćajnice bi pomoglo vozačima.', 'You have an idea: a mirror at the corner of the service road would help drivers.'), why: tx('I prijedlog za unapređenje se šalje istim putem kao dobrovoljna prijava.', 'A suggestion for improvement is sent the same way as a voluntary report.') },
  { id: 'roster', kind: 'no', text: tx('Nijesi zadovoljan rasporedom godišnjih odmora.', 'You are unhappy with the holiday roster.'), why: tx('To rješavaš sa svojim rukovodiocem. Nema veze sa sigurnošću vazduhoplova.', 'You settle that with your manager. It has nothing to do with aviation safety.') },
  { id: 'coffee', kind: 'no', text: tx('Aparat za kafu u prostoriji za odmor ne radi.', 'The coffee machine in the break room is out of order.'), why: tx('Nije pitanje sigurnosti. Prijavljuje se kao običan kvar.', 'This is not a safety matter. It is reported as an ordinary fault.') },
];

const KINDS: { id: Kind; label: Txt }[] = [
  { id: 'must', label: tx('Obavezno, odmah šefu smjene', 'Mandatory, at once to the shift supervisor') },
  { id: 'may', label: tx('Dobrovoljna prijava', 'Voluntary report') },
  { id: 'no', label: tx('Nije za prijavu sigurnosti', 'Not a safety report') },
];

const clean: ScenePatch = { sceneAs: undefined, crash: undefined, obstacles: [], departAction: 'parked', reveal: false };

export function reportRounds(): Round[] {
  const of = (k: Kind, n: number) => shuffle(CASES.filter((c) => c.kind === k)).slice(0, n);
  // The unnoticed touch and one near miss always come up: these are the ones people keep quiet about
  const fixed = CASES.filter((c) => c.id === 'touch' || c.id === 'near');
  const must = shuffle(CASES.filter((c) => c.kind === 'must' && !fixed.includes(c))).slice(0, 2);
  return shuffle([...fixed, ...must, ...of('may', 2), ...of('no', 1)]).map((c): Round => ({
    id: `rep_${c.id}`,
    title: tx('Prijaviti ili ne?', 'Report it or not?'),
    prompt: c.text,
    ref: SMS_REF(c.kind === 'must' ? '3.2.1' : '3.3'),
    ordered: true,
    options: KINDS.map((k) => ({ id: k.id, label: k.label, ok: k.id === c.kind })),
    why: c.why,
    scene: { ...clean, ...(c.scene ?? busy) },
  }));
}

/** The correct option is always first; options are shuffled when shown. */
export const REPORT_QUESTIONS: BankQuestion[] = (
  [
    ['rp_who', 'rp_who', SMS_REF('3.2.1'),
      tx('Vidio si događaj koji je ugrozio sigurnost. Kome prvo javljaš?', 'You saw an event that endangered safety. Whom do you tell first?'),
      [tx('Dežurnom šefu smjene Službe zemaljskog opsluživanja', 'The duty ground handling shift supervisor'), tx('Direktno Agenciji za civilno vazduhoplovstvo', 'The Civil Aviation Agency directly'), tx('Kolegi iz sljedeće smjene pri primopredaji', 'A colleague from the next shift at handover'), tx('Posadi aviona, a ona dalje obavještava aerodrom', 'The flight crew, who then inform the airport')],
      tx('On popunjava prijavu i odmah obavještava Direktora aerodroma i Menadžera za sigurnost.', 'He completes the report and at once informs the Airport Director and the Safety Manager.')],
    ['rp_when', 'rp_when', SMS_REF('3.2.1'),
      tx('Kada prijavljuješ događaj koji je ugrozio sigurnost?', 'When do you report an event that endangered safety?'),
      [tx('Odmah', 'At once'), tx('Na kraju smjene', 'At the end of the shift'), tx('U roku od 72 sata', 'Within 72 hours'), tx('Kada pokupiš sve podatke', 'Once you have collected all the facts')],
      tx('Rokovi od 24 i 72 sata važe za šefa smjene i Menadžera za sigurnost, a ne za tebe.', 'The 24 and 72 hour deadlines apply to the shift supervisor and the Safety Manager, not to you.')],
    ['rp_24', 'rp_24', SMS_REF('3.2.1'),
      tx('U kom roku šef smjene dostavlja izvještaj o ugrožavanju sigurnosti Menadžeru za sigurnost?', 'Within what time does the shift supervisor send the report to the Safety Manager?'),
      [tx('24 sata', '24 hours'), tx('72 sata', '72 hours'), tx('7 dana', '7 days'), tx('Do kraja mjeseca', 'By the end of the month')],
      tx('Menadžer za sigurnost zatim ima najviše 72 sata da događaj prijavi nadležnim vlastima.', 'The Safety Manager then has 72 hours at most to report the event to the authorities.'), ['dispecer', 'kontrolor']],
    ['rp_anon', 'rp_anon', SMS_REF('3.3.1'),
      tx('Želiš da prijaviš opasnost, ali ne želiš da se zna tvoje ime. Šta je tačno?', 'You want to report a hazard without giving your name. What is true?'),
      [tx('Mogu, npr. preko QR koda za Galiot, uz opciju da sakrijem identitet', 'I can, for example via the Galiot QR code with the option to hide my identity'), tx('Ne mogu, svaka prijava mora imati ime i potpis podnosioca', 'I cannot, every report must carry the reporter’s name and signature'), tx('Mogu, ali se anonimne prijave ne razmatraju', 'I can, but anonymous reports are not considered'), tx('Mogu samo ako mi to odobri šef službe', 'Only if my head of service approves')],
      tx('Anonimne prijave se analiziraju kao i ostale. Kontakt je koristan samo ako treba nešto pojasniti.', 'Anonymous reports are analysed like any other. A contact only helps if something needs clarifying.')],
    ['rp_just', 'rp_just', SMS_REF('5.4.1'),
      tx('Slučajno si pogriješio i sam prijavio događaj. Šta slijedi po Kulturi povjerenja i pravičnosti?', 'You made an honest mistake and reported the event yourself. What follows under Just Culture?'),
      [tx('Traži se uzrok, a za slučajnu grešku se ne kažnjava', 'The cause is sought and an honest mistake is not punished'), tx('Kazna je manja, ali je uvijek obavezna', 'The penalty is lower but always mandatory'), tx('Prijava se briše da se ne bi znalo', 'The report is deleted so nobody knows'), tx('Oduzima se ADP do kraja godine', 'The ADP is withdrawn until the end of the year')],
      tx('Cilj istrage je da se nađe propust u sistemu, a ne krivac.', 'The aim of the investigation is to find the flaw in the system, not someone to blame.')],
    ['rp_limit', 'rp_just', SMS_REF('5.4.1'),
      tx('Šta Kultura povjerenja i pravičnosti NE štiti?', 'What does Just Culture NOT protect?'),
      [tx('Grubu nemarnost i namjerno kršenje pravila', 'Gross negligence and deliberate violations'), tx('Slučajnu grešku tokom gužve', 'An honest mistake during a rush'), tx('Pogrešnu procjenu novog radnika', 'A new employee’s misjudgement'), tx('Prijavu sopstvenog propusta', 'Reporting your own omission')],
      tx('Granica je jasna: greška se razumije, a namjera i gruba nemarnost se ne tolerišu.', 'The line is clear: mistakes are understood, intent and gross negligence are not tolerated.')],
    ['rp_impossible', 'rp_impossible', SMS_REF('0.2'),
      tx('Procedura kaže jedno, a na terenu je to danas neizvodljivo. Šta radiš?', 'The procedure says one thing, but today it cannot be done in the field. What do you do?'),
      [tx('Odmah obavještavam nadređenog ili Menadžera za sigurnost', 'Tell my superior or the Safety Manager at once'), tx('Radim po svom iskustvu i nikome ne govorim', 'Work from my own experience and tell nobody'), tx('Dogovorim se sa kolegom da preskočimo korak', 'Agree with a colleague to skip the step'), tx('Čekam sljedeću obuku da pitam', 'Wait for the next training to ask')],
      tx('Osoblje mora odmah da javi kada se postupak ne može primijeniti, da se nađe sigurno rješenje.', 'Staff must report at once when a procedure cannot be applied so that a safe solution is found.')],
    ['rp_firm', 'rp_firm', SMS_REF('3.1.1'),
      tx('Radiš za firmu koja pruža usluge na aerodromu, a nijesi zaposlen u Aerodromima Crne Gore. Važi li obaveza prijavljivanja i za tebe?', 'You work for a company providing services at the airport, not for Airports of Montenegro. Does the duty to report apply to you too?'),
      [tx('Da, važi za sve koji rade na aerodromu', 'Yes, it applies to everyone working at the airport'), tx('Ne, ja prijavljujem samo svojoj firmi', 'No, I report only to my own company'), tx('Samo ako je oštećen avion moje firme', 'Only if my company’s aircraft is damaged'), tx('Samo ako to piše u mom ugovoru', 'Only if my contract says so')],
      tx('Obaveza važi za zaposlene operatora aerodroma i svih firmi koje na njemu rade.', 'The duty covers the airport operator’s staff and those of every company working there.')],
    ['rp_photo', 'rp_photo', SMS_REF('3.3.1'),
      tx('Šta najviše pomaže uz dobrovoljnu prijavu?', 'What helps most with a voluntary report?'),
      [tx('Fotografija ili snimak onoga što si uočio', 'A photo or video of what you noticed'), tx('Imena svih koji su krivi', 'The names of everyone to blame'), tx('Potpisi najmanje dva svjedoka', 'The signatures of at least two witnesses'), tx('Pečat službe', 'The department’s stamp')],
      tx('Priručnik posebno ohrabruje slanje slika i video zapisa.', 'The manual especially encourages sending photos and videos.')],
    ['rp_good', 'rp_good', STORM_REF.practice,
      tx('Koja prijava je najkorisnija?', 'Which report is the most useful?'),
      [tx('„14:20, pozicija 3: stepenice br. 2 dodirnule avion ispod vrata L1. Avion zadržan.“', '“14:20, Stand 3: stairs no. 2 touched the aircraft below door L1. Aircraft held.”'), tx('„Danas je kod trojke bio neki problem sa stepenicama, ali je sve prošlo u redu.“', '“Today there was some problem with the stairs at three, but all went well.”'), tx('„Kolega je opet bio nepažljiv i udario avion, trebalo bi ga kazniti.“', '“A colleague was careless again and hit an aircraft, he should be punished.”'), tx('„Moguće oštećenje na jednom avionu, provjeriti kada bude vremena.“', '“Possible damage on one aircraft, check when there is time.”')],
      tx('Kada, gdje, šta i šta je preduzeto. Bez nagađanja i bez optužbi.', 'When, where, what and what was done. No guessing and no blame.')],
    ['rp_cert', 'rp_cert', SMS_REF('1.3.1.8'),
      tx('Kolega je bolestan i traže da uradiš posao za koji nemaš važeću potvrdu o obučenosti. Šta je ispravno?', 'A colleague is ill and you are asked to do a job for which you hold no valid training certificate. What is right?'),
      [tx('Ne radim ga i to odmah kažem šefu smjene', 'I do not do it and tell the shift supervisor at once'), tx('Radim ga ako sam ga ranije gledao', 'I do it if I have watched it before'), tx('Radim ga uz pomoć telefona', 'I do it with help over the phone'), tx('Radim ga samo ako nema mnogo saobraćaja', 'I do it only if traffic is light')],
      tx('Poslove od značaja za sigurnost obavlja samo osoba sa važećom potvrdom.', 'Safety-relevant work is done only by a person with a valid certificate.')],
  ] as [string, string, string, Txt, Txt[], Txt, RoleId[]?][]
).map(([id, group, ref, q, options, why, roles]) => ({ id, group, mission: 'report', roles: roles ?? ALL, ref, q, options, why }));

export const reportScene: ScenePatch = { ...clean, ...busy };
