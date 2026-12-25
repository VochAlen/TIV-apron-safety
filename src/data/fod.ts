import { MAIN_STANDS } from './procedureData';
import { STORM_REF } from './storm';
import { type BankQuestion, type RoleId, shuffle, tx, type Txt } from '../game/types';

/** Propisi: Regulativa (EU) 139/2014, preuzeta crnogorskim pravilnikom o aerodromima. */
export const FOD_REF = {
  programme: 'ADR.OPS.B.016',
  stand: 'ADR.OPS.D.035(f)',
  exit: 'ADR.OPS.D.040(c)',
  akl: 'Sporazum AKL v4.0, čl. 4',
  practice: STORM_REF.practice,
};

export type FodType = 'bolt' | 'cap' | 'bottle' | 'strap' | 'stones' | 'bag' | 'glove' | 'metal' | 'tag' | 'wire';
export type DecoyType = 'cone' | 'chock';

export const FOD_INFO: Record<FodType, { label: Txt; tip: Txt }> = {
  bolt: { label: tx('Vijak', 'Bolt'), tip: tx('Može biti dio aviona. Sačuvaj ga i prijavi OC.', 'It may be an aircraft part. Keep it and report it to OC.') },
  metal: { label: tx('Komad metala', 'Piece of metal'), tip: tx('Može probušiti gumu. Prijavi OC, možda je dio aviona ili opreme.', 'It can puncture a tyre. Report it to OC, it may come from an aircraft or equipment.') },
  wire: { label: tx('Žica', 'Wire'), tip: tx('Teško se vidi, a motor je lako usisa. Prijavi OC.', 'Hard to see and easily ingested. Report it to OC.') },
  cap: { label: tx('Plastični čep', 'Plastic cap'), tip: tx('I lagan predmet može oštetiti motor. U FOD kantu i javi šefu smjene.', 'Even a light object can damage an engine. Into the FOD bin and tell the shift supervisor.') },
  bottle: { label: tx('Plastična flaša', 'Plastic bottle'), tip: tx('Vjetar je nosi po platformi. U FOD kantu i javi šefu smjene.', 'The wind carries it across the apron. Into the FOD bin and tell the shift supervisor.') },
  bag: { label: tx('Najlon kesa', 'Plastic bag'), tip: tx('Prvi udar bure je podiže ka motoru. U FOD kantu i javi šefu smjene.', 'The first gust lifts it toward an engine. Into the FOD bin and tell the shift supervisor.') },
  strap: { label: tx('Traka od prtljaga', 'Baggage strap'), tip: tx('Često ostane poslije istovara. U FOD kantu i javi šefu smjene.', 'Often left behind after unloading. Into the FOD bin and tell the shift supervisor.') },
  tag: { label: tx('Etiketa prtljaga', 'Baggage tag'), tip: tx('Pogledaj poziciju i poslije istovara. U FOD kantu i javi šefu smjene.', 'Check the stand after unloading too. Into the FOD bin and tell the shift supervisor.') },
  glove: { label: tx('Rukavica', 'Glove'), tip: tx('Lična oprema je FOD čim ispadne. Ukloni je i javi šefu smjene.', 'Personal gear is FOD the moment it is dropped. Remove it and tell the shift supervisor.') },
  stones: { label: tx('Kamenčići', 'Stones'), tip: tx('Donose ih točkovi sa neasfaltirane površine. Javi šefu smjene. Za veću površinu traži službu Tehnike sa FOD BOSS prostirkom.', 'Tyres bring them from unpaved ground. Tell the shift supervisor. For a larger area ask Technical Services for the FOD BOSS mat.') },
};

export const DECOY_TIP: Record<DecoyType, Txt> = {
  cone: tx('Čunj je na mjestu za opremu, to nije FOD.', 'The cone is in the equipment area, it is not FOD.'),
  chock: tx('Podmetači su na mjestu za opremu, to nije FOD.', 'The chocks are in the equipment area, they are not FOD.'),
};

export interface FodItem {
  id: string;
  type: FodType | DecoyType;
  fod: boolean;
  x: number;
  z: number;
  rot: number;
}

const FOD_STANDS = ['1', '2', '3', '4', '5', '6'];
/** Equipment area of a stand in the hunt, right of the lead-out line. */
export const FOD_EQUIPMENT = { dx: 6.6, z: -11.2 };

/** A new walk every time: one free stand, five to seven objects and two pieces of equipment that belong there. */
export function buildFodWalk(): { stand: string; items: FodItem[] } {
  const stand = shuffle(FOD_STANDS)[0];
  const x0 = MAIN_STANDS.find((s) => s.id === stand)!.x;
  const count = 5 + Math.floor(Math.random() * 3);
  const spots: { x: number; z: number }[] = [];
  for (let tries = 0; spots.length < count && tries < 4000; tries++) {
    const p = { x: x0 - 9 + Math.random() * 17, z: -12 + Math.random() * 14.5 };
    const nearEquipment = Math.hypot(p.x - x0 - FOD_EQUIPMENT.dx, p.z - FOD_EQUIPMENT.z) < 4.5;
    if (!nearEquipment && spots.every((s) => Math.hypot(s.x - p.x, s.z - p.z) > 3)) spots.push(p);
  }
  const types = shuffle(Object.keys(FOD_INFO) as FodType[]);
  const items: FodItem[] = spots.map((p, i) => ({ id: `f${i}`, type: types[i], fod: true, rot: Math.random() * Math.PI * 2, ...p }));
  (['cone', 'chock'] as DecoyType[]).forEach((type, i) =>
    items.push({ id: `d${i}`, type, fod: false, x: x0 + FOD_EQUIPMENT.dx - 1.1 + i * 2.2, z: FOD_EQUIPMENT.z, rot: 0 })
  );
  return { stand, items };
}

const ALL: RoleId[] = ['vozac', 'parker', 'followme', 'dispecer', 'kontrolor', 'stjuardesa'];

/** The correct option is always first; options are shuffled when shown. */
export const FOD_QUESTIONS: BankQuestion[] = (
  [
    ['fod_stand', 'fod_stand', FOD_REF.stand,
      tx('Avion rula ka tvojoj poziciji, a na njoj vidiš komad plastike. Šta radiš?', 'An aircraft is taxiing to your stand and you see a piece of plastic on it. What do you do?'),
      [tx('Avion ne ulazi dok pozicija nije čista', 'The aircraft does not enter until the stand is clear'), tx('Uklonim ga kada se avion parkira', 'Remove it once the aircraft is parked'), tx('Plastika nije opasna, samo metal jeste', 'Plastic is harmless, only metal is a hazard'), tx('Javim čistačima za kraj smjene', 'Tell the cleaners for the end of the shift')],
      tx('Na parking poziciji ne smije biti FOD-a koji može uticati na sigurnost.', 'The stand must be free of FOD that could affect safety.')],
    ['fod_exit', 'fod_exit', FOD_REF.exit,
      tx('Avion je spreman za izlazak sa pozicije. Šta još mora biti čisto od FOD-a, osim same pozicije?', 'An aircraft is ready to leave the stand. What else must be free of FOD besides the stand?'),
      [tx('Putanja kojom avion izlazi', 'The route the aircraft leaves by'), tx('Samo prostor ispod krila', 'Only the area under the wings'), tx('Ulaz u terminal', 'The terminal entrance'), tx('Ništa više, dovoljna je pozicija', 'Nothing else, the stand is enough')],
      tx('Pravilo za odlazak traži da na ruti izlaska nema FOD-a.', 'The departure rule requires the exit route to be free of FOD.')],
    ['fod_part', 'fod_part', `${FOD_REF.programme} (b)(3)(iii)`,
      tx('Na praznoj poziciji nalaziš zakovicu koja liči na dio aviona. Šta je ispravno?', 'On an empty stand you find a rivet that looks like an aircraft part. What is right?'),
      [tx('Sačuvam je i odmah javim OC, da se obavijesti operator aviona', 'Keep it and tell OC at once so the aircraft operator is informed'), tx('Bacim je u FOD kantu i nastavim', 'Drop it in the FOD bin and carry on'), tx('Ostavim je na mjestu za sljedeću smjenu', 'Leave it there for the next shift'), tx('Prijavim je na kraju mjeseca', 'Report it at the end of the month')],
      tx('Kada se nađe dio aviona, operator vazduhoplova mora biti obaviješten što prije. Avion možda već leti bez tog dijela.', 'When an aircraft part is found, the operator must be told as soon as possible. The aircraft may already be flying without it.')],
    ['fod_who', 'fod_who', `${FOD_REF.programme} (a)`,
      tx('Ko mora da učestvuje u FOD programu aerodroma?', 'Who must take part in the aerodrome FOD programme?'),
      [tx('Sve službe i firme koje rade na aerodromu', 'Every service and company working at the aerodrome'), tx('Samo služba čišćenja', 'Only the cleaning service'), tx('Samo zaposleni aerodroma, ne i druge firme', 'Only aerodrome staff, not other companies'), tx('Samo vatrogasci tokom obilaska PSS', 'Only firefighters during runway inspections')],
      tx('Aerodrom vodi program, a organizacije koje na njemu rade ili pružaju usluge moraju da učestvuju.', 'The aerodrome runs the programme and the organisations working or providing services there must take part.')],
    ['fod_when', 'fod_when', `${FOD_REF.programme} (b)(3)(i)`,
      tx('Noću je bila jaka bura, a redovan pregled je tek poslije podne. Kada se provjerava FOD?', 'There was a strong bura overnight and the scheduled inspection is only in the afternoon. When is FOD checked?'),
      [tx('Odmah, vremenske prilike traže vanredan pregled', 'Right away, the weather calls for an extra inspection'), tx('Tek u redovnom terminu', 'Only at the scheduled time'), tx('Kada pilot prijavi predmet', 'When a pilot reports an object'), tx('Samo ako padne grana', 'Only if a branch falls')],
      tx('Pregledi se rade po rasporedu i kad god to traže aktivnosti, vrijeme ili događaj.', 'Inspections follow a schedule and are added whenever activities, weather or an event require it.')],
    ['fod_data', 'fod_data', `${FOD_REF.programme} (b)(4)`,
      tx('Već treći put ove sedmice nalaziš trake od prtljaga na istoj poziciji. Zašto da to prijaviš, kad si ih već uklonio?', 'For the third time this week you find baggage straps on the same stand. Why report it if you already removed them?'),
      [tx('Da se otkrije izvor i da se spriječi ponavljanje', 'So the source is found and it stops happening'), tx('Ne treba, važno je samo da su uklonjene', 'No need, only the removal matters'), tx('Da bi se kaznila druga smjena', 'So the other shift gets punished'), tx('Da bi se naručile nove trake', 'So new straps are ordered')],
      tx('Podaci o FOD-u se prikupljaju da bi se vidjeli izvori i ponavljanja.', 'FOD data is collected to show sources and trends.')],
    ['fod_small', 'fod_report', 'PRI.03.01, 4.2.1.2',
      tx('Na poziciji si našao plastični čep i traku od prtljaga i uklonio si ih. Kome javljaš?', 'You found a plastic cap and a baggage strap on the stand and removed them. Whom do you tell?'),
      [tx('Dežurnom šefu smjene Službe zemaljskog opsluživanja', 'The duty ground handling shift supervisor'), tx('Nikome, jer su predmeti već u FOD kanti', 'Nobody, the objects are already in the FOD bin'), tx('Tornju na kanalu 1', 'The tower on channel 1'), tx('Službi čišćenja na kraju mjeseca', 'The cleaning service at the end of the month')],
      tx('Manji predmeti se uklone i prijave šefu smjene. Metalni predmet se prijavljuje OC.', 'Smaller objects are removed and reported to the shift supervisor. A metal object is reported to OC.')],
    ['fod_metal', 'fod_report', FOD_REF.practice,
      tx('Našao si vijak i plastičnu flašu na istoj poziciji. Kome šta prijavljuješ?', 'You found a bolt and a plastic bottle on the same stand. What do you report to whom?'),
      [tx('Vijak OC, flašu šefu smjene', 'The bolt to OC, the bottle to the shift supervisor'), tx('Vijak šefu smjene, flašu OC', 'The bolt to the shift supervisor, the bottle to OC'), tx('Samo vijak, i to službi Tehnike', 'Only the bolt, to Technical Services'), tx('Ništa, dovoljno je da ih uklonim', 'Nothing, removing them is enough')],
      tx('Metalni predmet može biti dio aviona, pa ide OC. Ostali manji predmeti se prijavljuju šefu smjene.', 'A metal object may be an aircraft part, so it goes to OC. Other small objects are reported to the shift supervisor.')],
    ['fod_akl', 'fod_akl', FOD_REF.akl,
      tx('Na odobrenom si obilasku i na rulnoj stazi „A“ vidiš šaraf. Koga obavještavaš?', 'On an approved patrol you see a screw on TWY “A”. Whom do you inform?'),
      [tx('Odmah KL, OC i šefa smjene prihvata i otpreme', 'At once ATC, OC and the ground handling shift supervisor'), tx('Samo kolegu u vozilu', 'Only the colleague in the vehicle'), tx('Samo KL, i to poslije smjene', 'Only ATC, and after the shift'), tx('Nikoga, ako je predmet mali', 'Nobody, if the object is small')],
      tx('Sporazum traži da se FOD na površinama AKL odmah javi svima trima.', 'The Agreement requires FOD on ATC surfaces to be reported at once to all three.')],
    ['fod_boss', 'fod_boss', FOD_REF.practice,
      tx('Poslije radova je sitan šljunak rasut po cijeloj poziciji. Šta je najbolje rješenje?', 'After works, fine gravel is spread over the whole stand. What is the best solution?'),
      [tx('Tražim da služba Tehnike prevuče FOD BOSS preko prazne pozicije', 'Ask Technical Services to tow the FOD BOSS over the empty stand'), tx('Skupljam ručno, kamen po kamen', 'Collect it by hand, stone by stone'), tx('Čekam da ga kiša spere', 'Wait for the rain to wash it away'), tx('Puštam da ga oduva mlaz prvog aviona', 'Let the jet blast of the first aircraft blow it away')],
      tx('FOD BOSS koristi služba Tehnike. Prostirka se vuče za vozilom i skuplja sitan FOD sa veće površine. Jedan predmet podigni rukom.', 'Technical Services operate the FOD BOSS. The mat is towed behind a vehicle and collects small FOD over a larger area. Pick up a single object by hand.')],
    ['fod_boss_empty', 'fod_boss', FOD_REF.practice,
      tx('Služba Tehnike je završila vuču FOD BOSS prostirke. Šta se radi prije nego što se odloži?', 'Technical Services have finished towing the FOD BOSS mat. What is done before it is stored?'),
      [tx('Mreža se isprazni u FOD kantu i pogleda se šta je skupljeno', 'Empty the net into the FOD bin and look at what was collected'), tx('Smota se puna', 'Roll it up full and store it'), tx('Istrese se na travu', 'Shake it out onto the grass'), tx('Ostavi se na servisnoj saobraćajnici', 'Leave it on the service road')],
      tx('Puna mreža može da vrati FOD na platformu. Sadržaj pokazuje odakle FOD dolazi.', 'A full net can drop FOD back on the apron. The contents show where the FOD comes from.')],
    ['fod_bin', 'fod_bin', FOD_REF.practice,
      tx('FOD kanta je prepuna i poklopac ne može da se zatvori, a najavljena je bura. Šta radiš?', 'The FOD bin is overflowing, the lid will not close and a bura is forecast. What do you do?'),
      [tx('Tražim da se odmah isprazni i zatvorim je', 'Have it emptied at once and close it'), tx('Stavim otpad pored kante', 'Put the waste next to the bin'), tx('Ostavim otvorenu do jutra', 'Leave it open until morning'), tx('Prebacim otpad u kolica za prtljag', 'Move the waste to a baggage cart')],
      tx('Prepuna kanta i sama postaje izvor FOD-a, posebno po vjetru.', 'An overflowing bin becomes a FOD source itself, especially in wind.')],
    ['fod_beacon', 'fod_beacon', FOD_REF.practice,
      tx('Vidiš čep ispred motora aviona na kojem radi anti-collision svjetlo. Šta radiš?', 'You see a cap in front of the engine of an aircraft with its anti-collision light on. What do you do?'),
      [tx('Ne prilazim, odmah javljam da posada zaustavi startovanje', 'Stay away and report at once so the crew stops the start-up'), tx('Brzo pritrčim i uzmem čep', 'Run in quickly and grab the cap'), tx('Odgurnem ga nogom dalje od motora', 'Kick it away from the engine'), tx('Ne radim ništa, čep je mali', 'Do nothing, the cap is small')],
      tx('Upaljeno svjetlo znači da motori rade ili startuju. Nijedan predmet nije vrijedan ulaska u zonu usisavanja.', 'The light means engines are running or starting. No object is worth entering the intake zone.')],
    ['fod_tyres', 'fod_tyres', FOD_REF.practice,
      tx('Vozilom si sišao na travu i vraćaš se na platformu. Šta provjeravaš prije ulaska?', 'You drove onto the grass and are returning to the apron. What do you check first?'),
      [tx('Da u gumama nema blata i kamenčića', 'That the tyres carry no mud or stones'), tx('Da je prtljažnik zaključan', 'That the boot is locked'), tx('Da je radio utišan', 'That the radio is turned down'), tx('Ništa, trava čisti gume', 'Nothing, grass cleans the tyres')],
      tx('Točkovi unose kamenčiće i zemlju na poziciju.', 'Tyres carry stones and soil onto the stand.')],
  ] as [string, string, string, Txt, Txt[], Txt][]
).map(([id, group, ref, q, options, why]) => ({ id, group, mission: 'fod', roles: ALL, ref, q, options, why }));
