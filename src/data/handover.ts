import { STORM_REF } from './storm';
import { type BankQuestion, type RoleId, shuffle, tx, type Txt } from '../game/types';

export const HANDOVER_REF = {
  rule: 'ADR.OPS.B.003',
  form: 'Obrazac primopredaje aktivnosti, v. 1.0',
  practice: STORM_REF.practice,
};

/** Polja obrasca. `fine` je odgovor kada se nema šta upisati. */
export type HandoverField = 'continue' | 'safety' | 'incident' | 'equipment' | 'stock';
export const HANDOVER_FIELDS: { id: HandoverField; short: Txt; question: Txt; fine: 'DA' | 'NE' }[] = [
  { id: 'continue', short: tx('Nastaviti u sljedećoj smjeni', 'To be continued'), question: tx('Treba li nastaviti započete aktivnosti koje nisu završene?', 'Must the next shift continue unfinished activities?'), fine: 'NE' },
  { id: 'safety', short: tx('Bitna sigurnosna ili operativna informacija', 'Safety or operational information'), question: tx('Bitne sigurnosne ili operativne informacije za rad', 'Important safety or operational information'), fine: 'NE' },
  { id: 'incident', short: tx('Incident ili problem', 'Incident or problem'), question: tx('Je li bilo incidenata ili problema tokom smjene?', 'Were there incidents or problems during the shift?'), fine: 'NE' },
  { id: 'equipment', short: tx('Neispravna oprema', 'Faulty equipment'), question: tx('Jesu li sva potrebna oprema i sredstva za rad ispravni?', 'Is all required equipment serviceable?'), fine: 'DA' },
  { id: 'stock', short: tx('Zalihe materijala', 'Stock of supplies'), question: tx('Je li stanje zaliha potrošnog materijala zadovoljavajuće?', 'Is the stock of supplies satisfactory?'), fine: 'DA' },
];

export interface HandoverNote {
  id: string;
  /** null = ne upisuje se */
  field: HandoverField | null;
  text: Txt;
  /** Primjer dobrog upisa. */
  entry?: Txt;
}

const NOTES: HandoverNote[] = [
  { id: 'n_clean', field: 'continue', text: tx('Poslije radova je očišćena samo polovina pozicije 5.', 'Only half of Stand 5 was cleaned after the works.'), entry: tx('Pozicija 5: očišćena zapadna polovina. Ostatak očistiti i pregledati prije prvog dolaska.', 'Stand 5: west half cleaned. Clean and inspect the rest before the first arrival.') },
  { id: 'n_bags', field: 'continue', text: tx('Utovar aviona na poziciji 3 je na pola.', 'Loading of the aircraft on Stand 3 is half done.'), entry: tx('Pozicija 3: prednji magacin utovaren, zadnji nije započet.', 'Stand 3: forward hold loaded, aft hold not started.') },
  { id: 'n_works', field: 'safety', text: tx('Od 22 h počinju radovi pored rulne staze „B“.', 'Works beside TWY “B” start at 22:00.'), entry: tx('Radovi pored „B“ od 22:00 do 05:00. Izvođač se kreće samo uz pratnju.', 'Works beside “B” from 22:00 to 05:00. The contractor moves only with an escort.') },
  { id: 'n_bura', field: 'safety', text: tx('Stiglo je upozorenje na buru preko 35 čvorova.', 'A warning of bura above 35 knots has arrived.'), entry: tx('Upozorenje: bura preko 35 kts od 21:00. Opremu zakočiti i osigurati.', 'Warning: bura above 35 kts from 21:00. Brake and secure equipment.') },
  { id: 'n_st7', field: 'safety', text: tx('Na poziciji 7 je odobreno testiranje motora u 23 h.', 'An engine test on Stand 7 is approved for 23:00.'), entry: tx('Testiranje motora na poz. 7 u 23:00. Zatvoriti servisnu saobraćajnicu iza pozicije.', 'Engine test on Stand 7 at 23:00. Close the service road behind the stand.') },
  { id: 'n_touch', field: 'incident', text: tx('Stepenice su okrznule oplatu aviona na poziciji 2.', 'The stairs grazed the skin of the aircraft on Stand 2.'), entry: tx('16:40, poz. 2: stepenice dodirnule oplatu kod L1. Prijavljeno OC i posadi odmah.', '16:40, Stand 2: stairs touched the skin at L1. Reported to OC and the crew at once.') },
  { id: 'n_bolt', field: 'incident', text: tx('Na poziciji 4 je nađen vijak nepoznatog porijekla.', 'A bolt of unknown origin was found on Stand 4.'), entry: tx('18:10, poz. 4: nađen vijak, predat OC radi provjere sa operatorom aviona.', '18:10, Stand 4: bolt found, handed to OC to check with the aircraft operator.') },
  { id: 'n_spill', field: 'incident', text: tx('Izlilo se gorivo na poziciji 6 i VSS je intervenisala.', 'Fuel was spilled on Stand 6 and the fire service responded.'), entry: tx('15:05, poz. 6: izliveno gorivo, točenje prekinuto, VSS sanirala do 15:40.', '15:05, Stand 6: fuel spill, refuelling stopped, cleaned by the fire service by 15:40.') },
  { id: 'n_leak', field: 'equipment', text: tx('Na stepenicama br. 2 curi hidraulično ulje.', 'Stairs no. 2 are leaking hydraulic oil.'), entry: tx('Stepenice br. 2: curi hidraulika, van upotrebe od 14:20, kvar prijavljen.', 'Stairs no. 2: hydraulic leak, out of use since 14:20, fault reported.') },
  { id: 'n_beacon', field: 'equipment', text: tx('Na traktoru br. 4 ne radi rotaciono svjetlo.', 'The beacon on tractor no. 4 does not work.'), entry: tx('Traktor br. 4: ne radi rotaciono svjetlo, ne koristiti do popravke.', 'Tractor no. 4: beacon out, do not use until repaired.') },
  { id: 'n_pads', field: 'stock', text: tx('Potrošen je upijač za izliveno gorivo.', 'The absorbent for fuel spills has run out.'), entry: tx('Nabaviti: upijač za gorivo (stanje 0).', 'To order: fuel absorbent (stock 0).') },
  { id: 'n_gloves', field: 'stock', text: tx('Ostao je jedan paket zaštitnih rukavica.', 'One pack of protective gloves is left.'), entry: tx('Nabaviti: zaštitne rukavice (ostao 1 paket).', 'To order: protective gloves (1 pack left).') },
  { id: 'n_ontime', field: null, text: tx('Avion iz Beograda je stigao i otišao po planu.', 'The aircraft from Belgrade arrived and left on schedule.') },
  { id: 'n_coffee', field: null, text: tx('Aparat za kafu u kancelariji je zamijenjen.', 'The coffee machine in the office was replaced.') },
  { id: 'n_roster', field: null, text: tx('Kolega je pitao za raspored godišnjih odmora.', 'A colleague asked about the holiday roster.') },
];

/** Four events from different fields and one that does not belong in the form. */
export function buildHandover(): HandoverNote[] {
  const fields = shuffle(HANDOVER_FIELDS).slice(0, 4).map((f) => f.id);
  const one = (f: HandoverField | null) => shuffle(NOTES.filter((n) => n.field === f))[0];
  return shuffle([...fields.map(one), one(null)]);
}

const ALL: RoleId[] = ['vozac', 'parker', 'followme', 'dispecer', 'kontrolor', 'stjuardesa'];

/** The correct option is always first; options are shuffled when shown. */
export const HANDOVER_QUESTIONS: BankQuestion[] = (
  [
    ['ho_rule', 'ho_rule', `${HANDOVER_REF.rule} (a)`,
      tx('Preuzimaš smjenu. Na šta imaš pravo prije nego što počneš da radiš?', 'You are taking over a shift. What are you entitled to before you start?'),
      [tx('Na operativne informacije važne za moj posao', 'The operational information relevant to my work'), tx('Samo na ključeve i radio-stanicu', 'Only the keys and the radio'), tx('Na pola sata pripreme', 'Half an hour of preparation'), tx('Ni na šta, sve se sazna u toku rada', 'Nothing, everything becomes clear during work')],
      tx('Aerodrom mora imati postupak primopredaje, da novo osoblje dobije informacije koje se tiču njegovog posla.', 'The aerodrome must have a handover procedure so that new staff get the information that concerns their work.')],
    ['ho_firms', 'ho_firms', `${HANDOVER_REF.rule} (b)`,
      tx('Dio platforme je zatvoren zbog radova. Koga aerodrom mora da obavijesti?', 'Part of the apron is closed for works. Whom must the aerodrome inform?'),
      [tx('I druge firme čije osoblje tu radi', 'Other companies whose staff work there too'), tx('Samo svoje zaposlene', 'Only its own employees'), tx('Samo toranj', 'Only the tower'), tx('Samo vozače', 'Only drivers')],
      tx('Operativne informacije koje mogu uticati na njihovo osoblje moraju dobiti i ketering, snabdjevač gorivom i ostale firme.', 'Caterers, the fuel supplier and other companies must also get operational information that could affect their staff.')],
    ['ho_sign', 'ho_sign', HANDOVER_REF.form,
      tx('Ko potpisuje obrazac primopredaje?', 'Who signs the handover form?'),
      [tx('Osoba koja predaje i osoba koja preuzima smjenu', 'The person handing over and the person taking over'), tx('Samo osoba koja predaje', 'Only the person handing over'), tx('Samo osoba koja preuzima', 'Only the person taking over'), tx('Niko, dovoljan je datum', 'Nobody, the date is enough')],
      tx('Potpis onoga ko preuzima znači da je informacije dobio i razumio.', 'The signature of the person taking over means the information was received and understood.')],
    ['ho_entry', 'ho_entry', HANDOVER_REF.practice,
      tx('Koji upis je najkorisniji smjeni koja dolazi?', 'Which entry is most useful to the incoming shift?'),
      [tx('„Stepenice br. 2: curi hidraulika, van upotrebe od 14:20, prijavljeno.“', '“Stairs no. 2: hydraulic leak, out of use since 14:20, reported.”'), tx('„Stepenice ne valjaju, ima nešto sa njima od danas popodne.“', '“The stairs are no good, something is wrong since this afternoon.”'), tx('„Problem sa opremom, vidjeti sa kolegama iz prethodne smjene.“', '“Problem with equipment, check with the previous shift.”'), tx('„Sve u redu osim jednih stepenica koje su malo prokapale.“', '“All fine except one set of stairs that dripped a little.”')],
      tx('Dobar upis kaže šta, gdje, od kada i šta je preduzeto.', 'A good entry says what, where, since when and what was done.')],
    ['ho_none', 'ho_entry', HANDOVER_REF.practice,
      tx('U smjeni se nije desilo ništa posebno. Šta radiš sa obrascem?', 'Nothing special happened during the shift. What do you do with the form?'),
      [tx('Popunim ga i označim da nema incidenata i nedostataka', 'Fill it in and mark that there are no incidents or shortages'), tx('Preskočim ga', 'Skip it'), tx('Potpišem ga prazan', 'Sign it blank'), tx('Prepišem jučerašnji', 'Copy yesterday’s')],
      tx('Prazan obrazac ne govori da li je sve u redu ili je neko zaboravio da upiše.', 'A blank form does not show whether all is well or somebody forgot to write.')],
    ['ho_late', 'ho_late', HANDOVER_REF.practice,
      tx('Kolega koji te mijenja kasni, a na poziciji 6 se upravo čisti izliveno gorivo. Šta je ispravno?', 'Your relief is late and a fuel spill is being cleaned up on Stand 6. What is right?'),
      [tx('Ostajem dok ne predam informacije njemu ili šefu smjene', 'Stay until I hand over to him or to the shift supervisor'), tx('Ostavim obrazac na stolu i odem', 'Leave the form on the desk and go'), tx('Pošaljem mu poruku „pazi na 6“', 'Text him “watch out for 6”'), tx('Odem, vidjeće sam', 'Leave, he will see it himself')],
      tx('Opasnost koja traje predaje se lično, uz potvrdu da je shvaćena.', 'An ongoing hazard is handed over in person, with confirmation that it was understood.')],
  ] as [string, string, string, Txt, Txt[], Txt][]
).map(([id, group, ref, q, options, why]) => ({ id, group, mission: 'handover', roles: ALL, ref, q, options, why }));
