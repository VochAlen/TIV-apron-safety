import { reportRounds, reportScene } from '../data/reporting';
import { speedRounds } from '../data/vehicles';
import type { SceneObstacle, SceneRoadVehicle, VehicleKind } from '../components/TivatAirport3D';
import {
  DEFLECTOR_STANDS,
  GA_CONFLICT_RULES,
  HS1_SCENARIOS,
  LONG_TYPES,
  PASSENGER_BLAST_SCENARIOS,
  TOGA_AIRCRAFT_SPECS,
  TogaZoneClass,
  ZoneAuthority,
} from '../data/procedureData';
import { getEngineTestSteps, getTogaHazardSubjects, getTogaZoneLabels, getZones } from '../data/procedureDataEn';
import { permitRounds } from '../data/driver';
import { REFUEL_QUESTIONS, STAIRS_QUESTIONS } from '../data/turnaround';
import { FOD_QUESTIONS, FOD_REF } from '../data/fod';
import { STORM_QUESTIONS } from '../data/storm';
import { ADJACENT, blastNeighbour, QUESTION_BANK, roadQuestion } from './bank';
import { BankQuestion, Consequence, oneOf, Round, RoundOption, ScenePatch, shuffle, tx, Txt } from './types';

const P = 'PRO.';
const J = 'PRO.03.07';

const VEH: Record<VehicleKind, Txt> = {
  fuel: tx('Cistijerna', 'Fuel tanker'),
  catering: tx('Vozilo keteringa', 'Catering truck'),
  tug: tx('Traktor', 'Tractor'),
};
const KINDS: VehicleKind[] = ['fuel', 'catering', 'tug'];
const WIDE: [string, string][] = [
  ['A319', '34,1'], ['A320', '34,1'], ['B737', '35,8'], ['B738', '35,8'], ['B38M', '35,9'],
];
const num = (v: number): Txt => ({ cg: v.toFixed(1).replace('.', ','), en: v.toFixed(1) });
const between = (a: number, b: number) => Math.round((a + Math.random() * (b - a)) * 10) / 10;

export function bankRound(b: BankQuestion, title: Txt, scene?: ScenePatch, after?: Round['after']): Round {
  return {
    id: b.id,
    title,
    prompt: b.q,
    ref: b.ref,
    options: b.options.map((label, i) => ({ id: String(i), label, ok: i === 0 })),
    why: b.why,
    scene,
    after,
  };
}

/** Random theory questions of one mission, never two from the same group. */
function extra(mission: string, n: number, title: Txt = tx('Provjera znanja', 'Knowledge check'), skip: string[] = []): Round[] {
  const seen = new Set(skip);
  const out: Round[] = [];
  for (const b of shuffle(QUESTION_BANK.filter((q) => q.mission === mission))) {
    if (seen.has(b.group) || out.length >= n) continue;
    seen.add(b.group);
    out.push(bankRound(b, title));
  }
  return out;
}

/* What a dangerous answer leads to ------------------------------------- */
const hitsVehicle = (o: SceneObstacle, unguarded: SceneObstacle[], cg: string, en: string): Consequence => ({
  text: tx(cg, en),
  scene: { obstacles: unguarded, departAction: 'go', marshallerStand: null, crash: { kind: 'obstacle', stand: o.stand, run: 0 } },
});
const blast = (cg: string, en: string, scene: ScenePatch = {}): Consequence => ({ text: tx(cg, en), scene: { ...scene, crash: { kind: 'blast', run: 0 } } });
/** Bank questions number their options; the first one is the correct answer. */
const picked = (b: BankQuestion, ids: string[]) => (ids.length ? b.options[Number(ids[0])] : undefined);

/* 01 ---------------------------------------------------------------- */
function zones(): Round[] {
  const cg = getZones('cg');
  const en = getZones('en');
  const who = [
    tx('vozilo keteringa', 'a catering truck'), tx('cistijerna', 'a fuel tanker'), tx('radnik pješke', 'a worker on foot'),
    tx('vozilo Tehničke službe', 'a Technical Services vehicle'), tx('vatrogasno vozilo na obilasku', 'a fire vehicle on patrol'),
  ];
  const revealed: Record<string, ZoneAuthority> = {};
  const labels: [ZoneAuthority, Txt][] = [
    ['free', tx('Nije potrebno odobrenje', 'No clearance needed')],
    ['oc', tx('Potrebno odobrenje OC', 'OC clearance')],
    ['kl', tx('Potrebno odobrenje KL', 'ATC clearance')],
  ];
  const main = shuffle(cg.map((z, i) => ({ z, e: en[i] }))).map(({ z, e }, i): Round => {
    const before = { ...revealed };
    revealed[z.id] = z.authority;
    const w = who[i % who.length];
    return {
      id: z.id,
      title: tx('Označena površina', 'Highlighted surface'),
      prompt: tx(`Na površinu „${z.name}“ treba da izađe ${w.cg}. Šta je potrebno?`, `${w.en[0].toUpperCase()}${w.en.slice(1)} needs to enter: ${e.name}. What is required?`),
      ref: `${P} 5.1`,
      ordered: true,
      options: labels.map(([id, label]) => ({ id, label, ok: id === z.authority })),
      why: tx(`${z.name}: ${z.description}`, `${e.name}: ${e.description}`),
      scene: { activeZoneId: z.id, revealedZones: before, reveal: true },
      after: () => ({ revealedZones: { ...before, [z.id]: z.authority } }),
    };
  });
  return [...main, ...extra('zones', 3)];
}

/* 02 ---------------------------------------------------------------- */
function obstacleSet(kind: 'clear' | 'minor' | 'major' | 'slot'): Round[] {
  const from = oneOf(['5', '6']);
  const at = oneOf(from === '6' ? ['2', '3', '4'] : ['2', '3']);
  const v = oneOf(KINDS);
  const gap = kind === 'minor' ? between(4.6, 7) : between(0.6, 3.9);
  const [type] = oneOf(WIDE);
  const obs: SceneObstacle[] = kind === 'clear' ? [] : [{ id: v, kind: v, stand: at, gapM: gap }];
  const guarded = obs.map((o) => ({ ...o, guarded: true }));
  const scene: ScenePatch = { departingStand: from, targetTwy: 'B', departAction: 'parked', obstacles: obs };
  const gapTxt = kind === 'clear'
    ? tx('Pogledaj putanju na 3D prikazu.', 'Check the route in the 3D view.')
    : tx(`Tvoja procjena: krilo bi prošlo ${num(gap).cg} m od vozila kod pozicije ${at}.`, `Your estimate: the wing would pass ${num(gap).en} m from the vehicle near Stand ${at}.`);
  const call = tx(`KL traži sigurno voženje za ${type} sa pozicije ${from} do „B“.`, `ATC asks for safe taxi for a ${type} from Stand ${from} to “B”.`);
  const answer = kind === 'clear' ? 'clear' : kind === 'minor' ? 'guard' : 'no';

  if (kind === 'slot') {
    return [{
      id: 'slot',
      title: tx('Avion ima SLOT', 'The aircraft has a SLOT'),
      prompt: tx(`${call.cg} ${VEH[v].cg} je kod pozicije ${at} i blokira stazu, opsluživanje traje. Avion ima SLOT, a druge putanje nema. Kako se staza oslobađa?`,
        `${call.en} The ${VEH[v].en.toLowerCase()} near Stand ${at} blocks the taxilane during servicing. The aircraft has a SLOT and there is no other route. How is the taxilane cleared?`),
      ref: `${P} 5.2.1`,
      options: [
        { id: 'a', ok: true, label: tx('KL preko dispečera traži prekid opsluživanja, pa FOLLOW ME potvrđuje da je staza sigurna', 'ATC asks via the dispatcher to pause servicing, then FOLLOW ME confirms the taxilane is safe') },
        { id: 'b', ok: false, label: tx('FOLLOW ME odobrava prolaz uz signalistu, jer SLOT ima prednost', 'FOLLOW ME approves the pass with a marshaller, because the SLOT has priority') },
        { id: 'c', ok: false, label: tx('Pilot sam procjenjuje da li može da prođe', 'The pilot judges whether he can pass') },
        { id: 'd', ok: false, label: tx('Vozač pomjeri vozilo pola metra i avion odmah kreće', 'The driver moves half a metre and the aircraft goes at once') },
      ],
      why: tx('SLOT ne mijenja pravilo o razmaku. Mijenja se samo to što se opsluživanje prekida na zahtjev KL preko dispečera.', 'A SLOT does not change the clearance rule. Servicing is simply interrupted at ATC’s request via the dispatcher.'),
      scene,
      after: (ok) => (ok ? { obstacles: [], departAction: 'go' } : {}),
      fail: () => hitsVehicle(obs[0], obs,
        `Staza nije bila slobodna, a avion je krenuo. Krilo je zakačilo vozilo kod pozicije ${at}. SLOT je svakako propao.`,
        `The taxilane was not clear and the aircraft moved. The wing struck the vehicle at Stand ${at}. The SLOT was lost anyway.`),
    }];
  }

  const assess: Round = {
    id: `assess_${kind}`,
    title: tx('Procjena rulne staze', 'Taxilane assessment'),
    prompt: tx(`${call.cg} ${gapTxt.cg} Šta javljaš?`, `${call.en} ${gapTxt.en} What do you report?`),
    ref: `${P} 5.2.1`,
    options: [
      { id: 'clear', label: tx('Rulna staza je slobodna, može odmah', 'The taxilane is clear, go ahead'), ok: answer === 'clear' },
      { id: 'guard', label: tx('Moguće je uz parkera-signalistu pored vozila', 'Possible with a marshaller beside the vehicle'), ok: answer === 'guard' },
      { id: 'no', label: tx('Nije moguće dok se staza ne oslobodi', 'Not possible until the taxilane is vacated'), ok: answer === 'no' },
      { id: 'car', label: tx('Moguće je, navodim ga iz vozila FOLLOW ME', 'Possible, I will guide it from the FOLLOW ME car'), ok: false },
    ],
    why: kind === 'clear'
      ? tx('Na putanji nema vozila, pa vozač FOLLOW ME to odmah javlja KL.', 'There is no vehicle on the route, so FOLLOW ME reports it to ATC at once.')
      : kind === 'minor'
      ? tx(`${num(gap).cg} m je više od propisanih 4,5 m. Pošto je vozilo ipak na stazi, signalista mora stajati pored njega.`, `${num(gap).en} m exceeds the required 4.5 m. A vehicle is still on the taxilane, so a marshaller must stand beside it.`)
      : tx(`${num(gap).cg} m je manje od propisanih 4,5 m. Voženje nije moguće ni uz signalistu.`, `${num(gap).en} m is less than the required 4.5 m. Taxi is not possible, even with a marshaller.`),
    scene,
    after: (ok) => (kind === 'clear' && ok ? { departAction: 'go' } : {}),
    fail: ([id]) => {
      if (kind === 'clear' || !id || id === 'no') return undefined;
      return kind === 'major'
        ? hitsVehicle(obs[0], obs, `Ostalo je samo ${num(gap).cg} m. Dovoljno je malo odstupanje od linije i krilo udara u vozilo.`, `Only ${num(gap).en} m remained. A small drift off the line is enough and the wing strikes the vehicle.`)
        : hitsVehicle(obs[0], obs, 'Avion je malo odstupio od linije. Pored vozila nije bilo parkera-signaliste da ga zaustavi, i krilo je udarilo u vozilo.', 'The aircraft drifted slightly off the line. No marshaller stood beside the vehicle to stop it, and the wing struck the vehicle.');
    },
  };
  if (kind === 'clear') return [assess];

  const follow: Round = kind === 'minor'
    ? {
        id: 'follow_minor',
        title: tx('Ko, gdje i kome javlja', 'Who, where and to whom'),
        prompt: tx('Pozvao si parkera-signalistu. Kada KL smije da odobri voženje?', 'You have called the marshaller. When may ATC approve taxi?'),
        ref: `${P} 5.2.1`,
        options: [
          { id: 'a', ok: true, label: tx('Kada signalista stigne pored vozila i to javi KL', 'When the marshaller is beside the vehicle and has reported to ATC') },
          { id: 'b', ok: false, label: tx('Čim FOLLOW ME pozove signalistu', 'As soon as FOLLOW ME calls the marshaller') },
          { id: 'c', ok: false, label: tx('Kada signalista krene ka vozilu', 'When the marshaller sets off toward the vehicle') },
          { id: 'd', ok: false, label: tx('Kada vozač vozila izađe iz kabine', 'When the vehicle driver leaves the cab') },
        ],
        why: tx('Signalista po dolasku javlja KL direktno ili preko FOLLOW ME, i tek poslije toga KL može odobriti voženje.', 'On arrival the marshaller reports to ATC directly or via FOLLOW ME, and only then may ATC approve taxi.'),
        scene,
        after: (ok) => (ok ? { obstacles: guarded, departAction: 'go' } : {}),
        fail: () => hitsVehicle(obs[0], obs, 'Avion je krenuo prije nego što je signalista stigao do vozila. Odstupio je od linije i niko nije mogao da ga zaustavi.', 'The aircraft moved before the marshaller reached the vehicle. It drifted off the line and nobody could stop it.'),
      }
    : {
        id: 'follow_major',
        title: tx('Vozač javlja: još 5–7 minuta', 'The driver says: 5–7 more minutes'),
        prompt: tx(`${VEH[v].cg} završava za 5–7 minuta. Šta radi FOLLOW ME?`, `The ${VEH[v].en.toLowerCase()} finishes in 5–7 minutes. What does FOLLOW ME do?`),
        ref: `${P} 5.2.1`,
        options: [
          { id: 'a', ok: true, label: tx('Javlja KL vrijeme, a kada vozilo ode potvrđuje da je staza sigurna', 'Reports the time to ATC, then confirms the taxilane is safe once the vehicle has left') },
          { id: 'b', ok: false, label: tx('Javlja KL da avion krene za 5 minuta', 'Tells ATC the aircraft may go in 5 minutes') },
          { id: 'c', ok: false, label: tx('Ne javlja ništa dok vozilo ne ode', 'Says nothing until the vehicle has left') },
          { id: 'd', ok: false, label: tx('Traži od pilota da sam prati vozilo', 'Asks the pilot to watch the vehicle himself') },
        ],
        why: tx('Procijenjeno vrijeme nije odobrenje. KL čeka posebnu potvrdu da je staza slobodna.', 'An estimated time is not an approval. ATC waits for a separate confirmation that the taxilane is clear.'),
        scene,
        after: (ok) => (ok ? { obstacles: [], departAction: 'go' } : {}),
        fail: ([id]) => (id === 'b' || id === 'd'
          ? hitsVehicle(obs[0], obs, 'Procijenjeno vrijeme je prošlo, a vozilo je još bilo na stazi. Avion je krenuo i krilo je udarilo u vozilo.', 'The estimated time had passed but the vehicle was still on the taxilane. The aircraft moved and the wing struck the vehicle.')
          : undefined),
      };
  return [assess, follow];
}
function departureObstacle(): Round[] {
  return [...shuffle(['clear', 'minor', 'major', 'slot'] as const).flatMap(obstacleSet), ...extra('departure_obstacle', 2, undefined, ['slot', 'gap'])];
}

/* Priorities -------------------------------------------------------- */
function priorities(): Round[] {
  const cases = shuffle([
    { from: '5', twy: 'B' as const, at: ['3', '2', '1'], wide: true },
    { from: '1', twy: 'A' as const, at: ['3', '4', '5'], wide: true },
    { from: '2', twy: 'A' as const, at: ['4', '5', '6'], wide: true },
    { from: '3', twy: 'A' as const, at: ['5', '6', '7'], wide: true },
    { from: '5', twy: 'B' as const, at: ['3', '2', '1'], wide: false },
    { from: '2', twy: 'A' as const, at: ['4', '5', '6'], wide: false },
  ]);
  // Always the long aircraft from Stand 5 towards “B”, and one aircraft outside the 33–36 m rule
  const isLong = (c: { from: string; wide: boolean }) => c.from === '5' && c.wide;
  const chosen = shuffle([cases.find(isLong)!, ...cases.filter((c) => c.wide && !isLong(c)).slice(0, 2), cases.find((c) => !c.wide)!]);
  const main = chosen.map((c, i): Round => {
    const guard = ADJACENT.find((a) => a.from === c.from && a.twy === c.twy)!.guard;
    const long = isLong(c) ? oneOf(LONG_TYPES) : null;
    const [type, span] = long
      ? [long.name, long.span]
      : c.wide
        ? oneOf(WIDE)
        : oneOf([['E190', '28,7'], ['E195 (prva generacija)', '28,7'], ['ATR 72', '27,1']] as [string, string][]);
    const typeEn = type.replace('prva generacija', 'first generation');
    const gaps = shuffle([between(4.6, 5.0), between(5.6, 6.4), between(7, 8)]);
    const kinds = shuffle(KINDS);
    const obstacles: SceneObstacle[] = c.at.map((s, k) => ({ id: kinds[k], kind: kinds[k], stand: s, gapM: gaps[k] }));
    const worst = obstacles.reduce((a, b) => (b.gapM < a.gapM ? b : a));
    const otherSide = String(Number(c.from) + (c.twy === 'B' ? 1 : -1));
    const options: RoundOption[] = [
      { id: `stand:${guard}`, label: tx(`Avion na poziciji ${guard}`, `Aircraft on Stand ${guard}`), ok: c.wide },
      ...(Number(otherSide) >= 1 ? [{ id: `stand:${otherSide}`, label: tx(`Avion na poziciji ${otherSide}`, `Aircraft on Stand ${otherSide}`), ok: false }] : []),
      ...obstacles.map((o) => ({
        id: o.id,
        label: tx(`${VEH[o.kind].cg} kod poz. ${o.stand}, razmak ${num(o.gapM).cg} m`, `${VEH[o.kind].en} at Stand ${o.stand}, gap ${num(o.gapM).en} m`),
        ok: o === worst,
      })),
    ];
    return {
      id: `prio_${i}`,
      title: tx(`${type} (${span} m): poz. ${c.from} → „${c.twy}“`, `${typeEn} (${span.replace(',', '.')} m): Stand ${c.from} → “${c.twy}”`),
      prompt: tx('Gdje moraš obezbijediti parkera-signalistu? Označi sve što je potrebno, i ništa više.', 'Where must a marshaller be positioned? Tick everything required, and nothing more.'),
      ref: `${P} 5.2.1`,
      multi: true,
      options,
      why: c.wide
        ? tx(`${long ? `Avion je dugačak ${long.length} m, pa mu rep u zaokretu opisuje širi luk. ` : ''}Prvo avion na poziciji ${guard}, pa samo vozilo koje najviše zauzima stazu (${VEH[worst.kind].cg.toLowerCase()}, ${num(worst.gapM).cg} m). Ostala vozila se ne obezbjeđuju.`,
          `${long ? `The aircraft is ${long.length.replace(',', '.')} m long, so its tail swings wider in the turn. ` : ''}First the aircraft on Stand ${guard}, then only the most intruding vehicle (${VEH[worst.kind].en.toLowerCase()}, ${num(worst.gapM).en} m). The others are not guarded.`)
        : tx(`Raspon ${span} m nije u grupi 33–36 m, pa se susjedni avion ne obezbjeđuje. Ostaje samo vozilo koje najviše zauzima stazu.`,
          `A ${span.replace(',', '.')} m wingspan is outside the 33–36 m group, so the adjacent aircraft is not guarded. Only the most intruding vehicle remains.`),
      scene: { departingStand: c.from, targetTwy: c.twy, departAction: 'parked', obstacles, marshallerStand: null },
      after: (ok) => ({
        obstacles: obstacles.map((o) => ({ ...o, guarded: o === worst })),
        marshallerStand: c.wide ? guard : null,
        marshallerPose: 'idle',
        selectedIds: [],
        departAction: ok ? 'go' : 'parked',
      }),
      fail: (ids) => {
        if (!ids.includes(worst.id)) {
          return hitsVehicle(worst, obstacles,
            `Vozilo kod pozicije ${worst.stand} najviše zauzima stazu, a pored njega nije bilo nikoga. Avion je odstupio od linije i zakačio ga krilom.`,
            `The vehicle at Stand ${worst.stand} takes up most of the taxilane and nobody stood beside it. The aircraft drifted off the line and struck it with the wing.`);
        }
        if (c.wide && c.twy === 'B' && !ids.includes(`stand:${guard}`)) {
          return {
            text: tx(`Avion je krenuo pravo umjesto u desni zaokret. Kod pozicije ${guard} nije bilo signaliste da ga zaustavi, i krila su se dodirnula.`, `The aircraft went straight instead of turning right. No marshaller was at Stand ${guard} to stop it, and the wings touched.`),
            scene: { departAction: 'straight', marshallerStand: null, crash: { kind: 'neighbour', stand: guard, run: 0 } },
          };
        }
        return undefined;
      },
    };
  });
  return [...main, ...extra('priorities', 2)];
}

/* 04 ---------------------------------------------------------------- */
function arrival(): Round[] {
  const stands = shuffle(['1', '2', '3', oneOf(['1', '2', '3'])]);
  const emptyAt = Math.floor(Math.random() * 4);
  const main = stands.map((target, i): Round => {
    const [type, span] = oneOf(WIDE.filter((w) => w[0] !== 'B737'));
    const kinds = shuffle(KINDS);
    const others = shuffle(['1', '2', '3', '4', '5', '6'].filter((s) => s !== target));
    const spots = i === emptyAt ? others.slice(0, 3) : [target, ...others.slice(0, 2)];
    const vehicles: SceneRoadVehicle[] = kinds.map((k, n) => ({ id: k, kind: k, stand: spots[n] }));
    const blocking = vehicles.filter((v) => v.stand === target).map((v) => v.id);
    return {
      id: `arr_${i}`,
      title: tx(`${type} (${span} m) ulazi na poziciju ${target}`, `${type} (${span.replace(',', '.')} m) entering Stand ${target}`),
      prompt: tx('Šta mora da se skloni sa servisne saobraćajnice prije ulaska? Pogledaj gdje stoje vozila na 3D prikazu.', 'What must leave the service road before entry? Check the vehicles in the 3D view.'),
      ref: `${P} 5.2.2`,
      multi: true,
      seconds: 35,
      clickPrefix: 'road:',
      options: [
        ...vehicles.map((v) => ({ id: v.id, label: VEH[v.kind], ok: blocking.includes(v.id) })),
        { id: 'none', label: tx('Ništa, saobraćajnica ispred te pozicije je slobodna', 'Nothing, the road in front of that stand is clear'), ok: blocking.length === 0 },
      ],
      why: blocking.length
        ? tx(`Ispred pozicije ${target} mora biti slobodno do zaustavljanja aviona. Vozila kod drugih pozicija ne sprečavaju ovaj ulazak.`, `The road in front of Stand ${target} must stay clear until the aircraft stops. Vehicles at other stands do not block this entry.`)
        : tx(`Nijedno vozilo nije ispred pozicije ${target}, pa je uslov za ulazak ispunjen.`, `No vehicle is in front of Stand ${target}, so the entry condition is met.`),
      scene: { arrivalStand: target, roadVehicles: vehicles, clearedVehicleIds: [], arrivalGo: false },
      after: (ok) => ({ clearedVehicleIds: ok ? blocking : [], arrivalGo: ok, selectedIds: [] }),
      fail: (ids) => (blocking.length && !ids.includes(blocking[0])
        ? {
            text: tx(`Vozilo je ostalo ispred pozicije ${target}. Pri ulasku je krilo prešlo preko servisne saobraćajnice i udarilo u njega.`, `The vehicle stayed in front of Stand ${target}. During entry the wing swept over the service road and struck it.`),
            scene: { arrivalGo: true, clearedVehicleIds: [], crash: { kind: 'road', stand: target, run: 0 } },
          }
        : undefined),
    };
  });
  return [...main, ...extra('arrival_road', 2)];
}

/* 05 ---------------------------------------------------------------- */
const BAYS = Array.from({ length: 12 }, (_, i) => `GA${i + 1}`);
function gaCombined(): Round[] {
  const rules = shuffle(GA_CONFLICT_RULES).map((r): Round => ({
    id: `ga_${r.stand}`,
    title: tx(`Parkiranje na ${r.stand}, sopstveni pogon`, `Self-powered parking on ${r.stand}`),
    prompt: tx(`Označi sve GA pozicije koje moraju biti slobodne da bi avion raspona ispod 20 m ušao na ${r.stand}.`, `Tick every GA bay that must be free for an aircraft under 20 m to enter ${r.stand}.`),
    ref: `${P} 5.3`,
    multi: true,
    ordered: true,
    clickPrefix: 'ga:',
    options: BAYS.map((b) => ({ id: b, label: { cg: b, en: b }, ok: r.blockedBy.includes(b) })),
    why: tx(r.description, `${r.stand} is available only when ${r.blockedBy.join(', ')} are free.`),
    scene: { gaTargetStand: r.stand, gaSelectedBays: [], gaCorrectBays: [], gaWrongBays: [] },
    after: () => ({ gaCorrectBays: r.blockedBy }),
  }));
  return [...rules, ...extra('ga_combined', 2)];
}

/* GA dispatcher ----------------------------------------------------- */
const JETS: [string, number, number][] = [['Citation CJ2', 15.2, 5.7], ['Phenom 300', 15.9, 8.2], ['PC-12', 16.3, 4.7], ['Citation XLS', 17.2, 9.2]];
const BIG: [string, number, number][] = [['Falcon 7X', 26.2, 31.8], ['Global 6000', 28.7, 45.1], ['Gulfstream G550', 28.5, 41.3], ['Falcon 2000', 21.4, 19.4]];
const LIGHT: [string, number, number][] = [['Cessna 172', 11, 1.1], ['Diamond DA40', 11.9, 1.2], ['Cirrus SR22', 11.7, 1.6]];
const neighbours = (n: number) => (n <= 6 ? [n - 1, n + 1].filter((k) => k >= 1 && k <= 6) : [n - 1, n + 1].filter((k) => k >= 7 && k <= 12));

function gaDispatch(): Round[] {
  const mk = (kind: 'free' | 'blocked' | 'big' | 'light_ok' | 'light_no' | 'jet_bay' | 'cleared'): Round => {
    const rule = oneOf(GA_CONFLICT_RULES);
    const notBlocking = BAYS.filter((b) => !rule.blockedBy.includes(b));
    const bay = 1 + Math.floor(Math.random() * 12);
    const nb = neighbours(bay).map((n) => `GA${n}`);
    let craft = oneOf(JETS);
    let target: string = rule.stand;
    let occupied: string[] = shuffle(notBlocking).slice(0, 2);
    let ok = 'own';
    let note: Txt = { cg: '', en: '' };
    let why = tx(`Raspon je ispod 20 m, a pozicije koje blokiraju ${rule.stand} su slobodne.`, `The wingspan is under 20 m and the bays that block ${rule.stand} are free.`);
    if (kind === 'blocked') {
      const b = oneOf(rule.blockedBy);
      occupied = [b, ...occupied.slice(0, 1)];
      ok = 'blocked';
      why = tx(`${b} je zauzeta. ${rule.description}`, `${b} is occupied. ${rule.stand} requires ${rule.blockedBy.join(', ')} to be free.`);
    } else if (kind === 'big') {
      craft = oneOf(BIG);
      target = `GA${bay}`;
      occupied = shuffle(BAYS.filter((b) => b !== target)).slice(0, 3);
      ok = 'tow';
      why = tx('Raspon je veći od 20 m, pa je na GA platformi dozvoljeno kretanje isključivo uz avio-traktor.', 'The wingspan exceeds 20 m, so only a tow tractor may move it on the GA apron.');
    } else if (kind === 'jet_bay') {
      target = `GA${bay}`;
      occupied = shuffle(BAYS.filter((b) => b !== target && !nb.includes(b))).slice(0, 2);
      ok = 'tow';
      why = tx('Raspon je ispod 20 m, ali GA1–GA12 su namijenjene vuči. Izuzetak važi samo za MTOW ispod 2 t.', 'The wingspan is under 20 m, but GA1–GA12 are tow bays. The exception covers only MTOW below 2 t.');
    } else if (kind === 'light_ok' || kind === 'light_no') {
      craft = oneOf(LIGHT);
      target = `GA${bay}`;
      const far = shuffle(BAYS.filter((b) => b !== target && !nb.includes(b))).slice(0, 2);
      occupied = kind === 'light_ok' ? far : [oneOf(nb), far[0]];
      ok = kind === 'light_ok' ? 'own' : 'blocked';
      why = kind === 'light_ok'
        ? tx('MTOW je ispod 2 t i susjedne pozicije su slobodne, pa važi izuzetak.', 'MTOW is below 2 t and the adjacent bays are free, so the exception applies.')
        : tx(`MTOW je ispod 2 t, ali je susjedna pozicija ${occupied[0]} zauzeta.`, `MTOW is below 2 t, but the adjacent bay ${occupied[0]} is occupied.`);
    } else if (kind === 'cleared') {
      // KL ne odobrava startovanje sa GA1–GA6 (Sporazum 5.3.2.1), pa odlazak može biti odobren samo sa GA7–GA12
      const out = oneOf(notBlocking.filter((b) => Number(b.slice(2)) >= 7));
      occupied = [out];
      ok = 'coord';
      note = tx(` FOLLOW ME je već odobrio sigurno voženje u odlasku avionu sa ${out}.`, ` FOLLOW ME has already approved a departure from ${out}.`);
      why = tx('Kada je odlazak sa GA1–GA12 već odobren, dispečer mijenja planiranu poziciju ili koordiniše oba aviona sa KL.', 'When a departure from GA1–GA12 is already approved, the dispatcher changes the planned stand or coordinates both aircraft with ATC.');
    }
    const [name, span, mtow] = craft;
    return {
      id: `gd_${kind}`,
      title: { cg: `${name} → ${target}`, en: `${name} → ${target}` },
      prompt: tx(
        `Raspon ${num(span).cg} m, MTOW ${num(mtow).cg} t. Posada želi na ${target} na sopstveni pogon. Zauzeto: ${occupied.join(', ')}.${note.cg} Šta odlučuješ kao dispečer?`,
        `Wingspan ${num(span).en} m, MTOW ${num(mtow).en} t. The crew wants ${target} under own power. Occupied: ${occupied.join(', ')}.${note.en} What do you decide as dispatcher?`),
      ref: `${P} 5.3`,
      options: [
        { id: 'own', label: tx('Odobravam na sopstveni pogon', 'Approve under own power'), ok: ok === 'own' },
        { id: 'tow', label: tx('Samo uz avio-traktor', 'Tow tractor only'), ok: ok === 'tow' },
        { id: 'blocked', label: tx('Ne odobravam, smeta zauzeta pozicija', 'Refuse, an occupied bay prevents it'), ok: ok === 'blocked' },
        { id: 'coord', label: tx('Mijenjam poziciju ili koordinišem oba aviona sa KL', 'Change the stand or coordinate both aircraft with ATC'), ok: ok === 'coord' },
      ],
      why,
      scene: { gaTargetStand: target, gaOccupied: occupied, gaSelectedBays: [], gaCorrectBays: [], gaWrongBays: [] },
      after: () => (ok === 'blocked' ? { gaWrongBays: [occupied[0]] } : {}),
    };
  };
  return [...shuffle(['free', 'blocked', 'big', 'light_ok', 'light_no', 'jet_bay', 'cleared'] as const).map(mk), ...extra('ga_dispatch', 1, undefined, ['span'])];
}

/* 06 ---------------------------------------------------------------- */
function jetBlast(): Round[] {
  const t = tx('Servisna saobraćajnica', 'Service road');
  const roadRound = (who: 'vehicle' | 'person', stand: string): Round =>
  {
    const b = roadQuestion(stand, who, Math.floor(Math.random() * 3));
    return {
      ...bankRound(b, t, { jetBlastFocusStand: stand, roadActor: who, selectedIds: [], reveal: false }, () => ({ reveal: true })),
      // Shown only where there is no deflector between the engines and the road
      fail: (ids) => (picked(b, ids) && !DEFLECTOR_STANDS.includes(stand)
        ? blast(`Pozicija ${stand} nema deflektor. Mlaz je oborio stepenice koje su stajale na tom mjestu i razbacao čunjeve po saobraćajnici.`, `Stand ${stand} has no deflector. The blast knocked over the stairs standing there and scattered cones across the road.`)
        : undefined),
    };
  };
  const enter = oneOf(['1', '2', '3', '4']);
  const exit = oneOf(['2', '3', '4', '5']);
  const nbT = tx('Susjedna pozicija', 'Adjacent stand');
  const nbFail = (stand: string) => () => (DEFLECTOR_STANDS.includes(stand)
    ? undefined
    : blast('Na poziciji koju pogađa mlaz ukrcaj nije prekinut. Mlaz je oborio stepenice.', 'Boarding was not stopped on the stand hit by the blast. The blast knocked over the stairs.'));
  const refuel = bankRound({
    id: 'jb_refuel', group: 'jb', mission: 'jet_blast', roles: [], ref: `${J} 5.1.2`,
    q: tx('Avion ulazi na susjednu poziciju i mlaz pogađa tvoju. Šta kontrolor opsluživanja prekida?', 'An aircraft enters the adjacent stand and its blast hits yours. What does the coordinator stop?'),
    options: [
      tx('Točenje goriva i ulazak putnika na prednje stepenice', 'Refuelling and boarding via the forward stairs'),
      tx('Samo točenje goriva', 'Refuelling only'),
      tx('Samo ukrcaj putnika', 'Boarding only'),
      tx('Ništa, ako radi anti-collision svjetlo', 'Nothing, if the anti-collision light is on'),
    ],
    why: tx('Obje aktivnosti staju dok se avion ne parkira.', 'Both stop until the aircraft has parked.'),
  }, nbT, { jetBlastFocusStand: enter, roadActor: null, reveal: true });
  const defl: Round = {
    id: 'jb_defl',
    title: tx('Deflektori', 'Deflectors'),
    prompt: tx('Označi sve pozicije koje imaju deflektore izduvnog mlaza.', 'Tick all stands that have jet blast deflectors.'),
    ref: `${J} 5.1.1`,
    multi: true,
    ordered: true,
    clickPrefix: 'stand:',
    options: ['1', '2', '3', '4', '5', '6', '7'].map((s) => ({ id: s, label: { cg: s, en: s }, ok: DEFLECTOR_STANDS.includes(s) })),
    why: tx('Deflektori su na 4, 5 i 6. Na 1, 2 i 3 bi smetali krilima raspona 33–36 m, a ni pozicija 7 ih nema.', 'Deflectors are on 4, 5 and 6. On 1, 2 and 3 they would obstruct 33–36 m wings, and Stand 7 has none either.'),
    scene: { jetBlastFocusStand: '2', roadActor: null, reveal: false },
    after: () => ({ reveal: true, selectedIds: [] }),
  };
  return [
    defl,
    ...shuffle([
      roadRound('vehicle', oneOf(['1', '2', '3'])),
      roadRound('vehicle', oneOf(['4', '5', '6'])),
      roadRound('person', oneOf(['4', '5', '6'])),
      { ...bankRound(blastNeighbour(enter, 'enter'), nbT, { jetBlastFocusStand: enter, roadActor: null, reveal: false }, () => ({ reveal: true })), fail: nbFail(enter) },
      { ...bankRound(blastNeighbour(exit, 'exitA'), nbT, { jetBlastFocusStand: exit, roadActor: null, reveal: false }, () => ({ reveal: true })), fail: nbFail(exit) },
      refuel,
    ]),
    ...extra('jet_blast', 2, undefined, ['road_vehicle', 'road_person', 'nb_enter', 'nb_exitA', 'defl']),
  ];
}

/* 07 ---------------------------------------------------------------- */
function engineTest(): Round[] {
  const cg = getEngineTestSteps('cg');
  const en = getEngineTestSteps('en');
  const wrong: Txt[] = [
    tx('Isključiti rasvjetu platforme', 'Switch off the apron lighting'),
    tx('Zatvoriti rulnu stazu „B“', 'Close TWY “B”'),
    tx('Evakuisati terminal', 'Evacuate the terminal'),
  ];
  return [
    {
      id: 'et_stand',
      title: tx('Gdje?', 'Where?'),
      prompt: tx('Posada traži testiranje motora. Na kojoj poziciji ga možeš odobriti?', 'The crew requests an engine test. On which stand can you approve it?'),
      ref: `${J} 5.6`,
      ordered: true,
      clickPrefix: 'stand:',
      options: ['1', '3', '5', '6', '7'].map((s) => ({ id: s, label: tx(`Pozicija ${s}`, `Stand ${s}`), ok: s === '7' })),
      why: tx('Zbog orijentacije pozicija i okolnih objekata test je moguć samo na poziciji 7.', 'Because of stand orientation and nearby buildings the test is only possible on Stand 7.'),
      scene: { engineTestStepsDone: [], engineTestActive: false, reveal: false },
      after: () => ({ reveal: true }),
    },
    {
      id: 'et_steps',
      title: tx('Prije početka testa', 'Before the test starts'),
      prompt: tx('Označi sve što dispečer mora da uradi, i ništa više.', 'Tick everything the dispatcher must do, and nothing more.'),
      ref: `${J} 5.6`,
      multi: true,
      options: [
        ...cg.map((s, i) => ({ id: s.id, label: tx(s.title, en[i].title), ok: true })),
        ...wrong.map((label, i) => ({ id: `w${i}`, label, ok: false })),
      ],
      why: tx(cg.map((s) => s.title).join('; ') + '.', en.map((s) => s.title).join('; ') + '.'),
      scene: { engineTestStepsDone: [], engineTestActive: false, reveal: true },
      after: (ok) => (ok ? { engineTestStepsDone: cg.map((s) => s.id), engineTestActive: true } : {}),
    },
    ...shuffle(QUESTION_BANK.filter((q) => ['e_info', 'e_who', 'e_end'].includes(q.id))).map((b) =>
      bankRound(b, tx('Testiranje motora', 'Engine test'), { engineTestStepsDone: cg.map((s) => s.id), engineTestActive: b.id !== 'e_end', reveal: true })
    ),
  ];
}

/* 08 ---------------------------------------------------------------- */
function togaBlast(): Round[] {
  const cg = shuffle(getTogaHazardSubjects('cg'));
  const en = getTogaHazardSubjects('en');
  const zc = getTogaZoneLabels('cg');
  const ze = getTogaZoneLabels('en');
  const spec = TOGA_AIRCRAFT_SPECS[oneOf(['a320', 'b737'] as const)];
  const cleared: string[] = [];
  const main = cg.map((s): Round => {
    const e = en.find((x) => x.id === s.id)!;
    const before = [...cleared];
    if (s.mustClearForToga) cleared.push(s.id);
    return {
      id: `toga_${s.id}`,
      title: tx(`${s.label}, ${s.distanceLabel}`, `${e.label}, ${e.distanceLabel}`),
      prompt: tx(`${spec.name} ide na TO/GA snagu. U kojoj je zoni označeni objekat?`, `${spec.name} goes to TO/GA power. Which zone is the marked object in?`),
      ref: `${J} 5.1.1 (str. 7–8)`,
      ordered: true,
      options: (['intake', 'side', 'high_risk', 'caution', 'toga_zone', 'safe'] as TogaZoneClass[]).map((z) => ({
        id: z, label: tx(zc[z].label, ze[z].label), ok: z === s.correctZone,
      })),
      why: tx(s.explanation, e.explanation),
      scene: { togaThrottle: 'half', togaSelectedId: s.id, togaClearedIds: before, togaBlastTestActive: false, reveal: false },
      after: () => ({ togaClearedIds: [...before, ...(s.mustClearForToga ? [s.id] : [])], reveal: true }),
      fail: ([id]) => (id === 'safe' && s.mustClearForToga && s.distanceM > 0
        ? {
            text: tx('Smatrao si da je na sigurnom. Na snazi TO/GA mlaz ga nosi sa mjesta.', 'You considered it safe. At TO/GA power the blast carries it away.'),
            scene: { togaClearedIds: before, togaThrottle: 'toga', togaBlastTestActive: true },
          }
        : undefined),
    };
  });
  return [...main, ...extra('toga_blast', 2, undefined, ['hazard']).map((r) => ({ ...r, scene: { togaThrottle: 'toga', togaSelectedId: null, togaClearedIds: [...cleared], togaBlastTestActive: true, reveal: false } as ScenePatch }))];
}

/* 09 ---------------------------------------------------------------- */
function hs1(): Round[] {
  const main = shuffle(HS1_SCENARIOS).map((s): Round => ({
    id: s.id,
    title: tx(s.title, s.titleEn),
    prompt: tx(s.prompt, s.promptEn),
    ref: 'AD 2 LYTV 02.1-1',
    options: s.options.map((o) => ({ id: o.id, label: tx(o.label, o.labelEn), ok: o.id === s.correctId })),
    why: tx(s.explanation, s.explanationEn),
    scene: { hs1ScenarioId: s.id, hs1Cleared: false, reveal: false },
    after: (ok) => ({ hs1Cleared: ok, reveal: true }),
  }));
  return [...main, ...extra('hs1_hotspot', 3, tx('Komunikacija sa AKL', 'Communication with ATC'))];
}

/* 10 ---------------------------------------------------------------- */
function passengers(): Round[] {
  const main = shuffle(PASSENGER_BLAST_SCENARIOS).map((s): Round => ({
    id: s.id,
    title: tx(s.title, s.titleEn),
    prompt: tx(s.prompt, s.promptEn),
    ref: J,
    options: s.options.map((o) => ({ id: o.id, label: tx(o.label, o.labelEn), ok: o.id === s.correctId })),
    why: tx(s.explanation, s.explanationEn),
    scene: { paxScenarioId: s.id, paxHalted: false, paxClear: false, arrivalStand: '3' },
    after: (ok) => (ok ? { paxHalted: true } : {}),
    fail: () => (s.id === 'pax_departure'
      ? blast('Motori su startovani dok je kolona prolazila. Mlaz je oborio opremu tačno na mjestu gdje su hodali putnici.', 'The engines were started while the column was passing. The blast knocked equipment over exactly where the passengers were walking.', { paxHalted: true })
      : undefined),
  }));
  const more = shuffle(QUESTION_BANK.filter((q) => q.group === 'pax' && q.id !== 'x_start')).slice(0, 3)
    .map((b) => bankRound(b, tx('Zaštita putnika', 'Passenger protection'), { paxScenarioId: 'pax_arrival', paxHalted: true, arrivalStand: '3' }));
  return [...main, ...more];
}

/* 13 ---------------------------------------------------------------- */
function stormMission(): Round[] {
  const of = (group: string) => shuffle(STORM_QUESTIONS.filter((q) => q.group === group));
  const t = tx('Grmljavina', 'Thunderstorm');
  const list = [...of('storm_fuel'), ...of('storm_sawas'), ...of('storm_pax'), ...of('storm_headset'), ...of('storm_shelter'), ...of('storm_resume')];
  return list.map((b) => bankRound(b, t, { weatherMode: 'storm', reveal: b.group !== 'storm_fuel' }, () => ({ reveal: true })));
}

/* 14: questions after the walk ---------------------------------------- */
function fodMission(): Round[] {
  const t = tx('FOD', 'FOD');
  const rules = shuffle(FOD_QUESTIONS.filter((q) => q.ref !== FOD_REF.practice)).slice(0, 4);
  const habits = shuffle(FOD_QUESTIONS.filter((q) => q.ref === FOD_REF.practice)).slice(0, 3);
  return shuffle([...rules, ...habits]).map((b) => bankRound(b, t));
}

/* 16: questions after the stairs drill --------------------------------- */
function stairsQuestions(): Round[] {
  const t = tx('Stepenice i prilaz avionu', 'Stairs and approaching the aircraft');
  const of = (group: string) => oneOf(STAIRS_QUESTIONS.filter((q) => q.group === group));
  const rest = shuffle(STAIRS_QUESTIONS.filter((q) => !['sr_gap', 'sr_guide', 'sr_door', 'sr_pre'].includes(q.group))).slice(0, 3);
  return shuffle([of('sr_pre'), of('sr_gap'), of('sr_guide'), of('sr_door'), ...rest]).map((b) => bankRound(b, t));
}

/* Shift ------------------------------------------------------------- */
function shift(): Round[] {
  const seen = new Set<string>();
  const missions = new Map<string, number>();
  const out: Round[] = [];
  // Every shift has one thunderstorm; the other events use the weather chosen in settings
  const storm = oneOf(STORM_QUESTIONS.filter((q) => q.group === 'storm_fuel'));
  for (const b of shuffle(QUESTION_BANK.filter((q) => q.mission !== 'storm'))) {
    const n = missions.get(b.mission) ?? 0;
    if (seen.has(b.group) || n >= 2) continue;
    seen.add(b.group);
    missions.set(b.mission, n + 1);
    out.push(bankRound(b, tx('Događaj u smjeni', 'Shift event'), { weatherMode: undefined }));
    if (out.length === 11) break;
  }
  out.splice(Math.floor(Math.random() * 12), 0, bankRound(storm, tx('Događaj u smjeni', 'Shift event'), { weatherMode: 'storm' }));
  return out;
}

export const MISSION_BUILDERS: Record<string, () => Round[]> = {
  zones,
  departure_obstacle: departureObstacle,
  priorities,
  arrival_road: arrival,
  ga_combined: gaCombined,
  ga_dispatch: gaDispatch,
  jet_blast: jetBlast,
  engine_test: engineTest,
  toga_blast: togaBlast,
  hs1_hotspot: hs1,
  passenger_blast: passengers,
  storm: stormMission,
  fod: fodMission,
  refuel: () => shuffle(REFUEL_QUESTIONS).slice(0, 6).map((b) => bankRound(b, tx('Točenje goriva', 'Refuelling'))),
  stairs: stairsQuestions,
  report: () => [...reportRounds(), ...extra('report', 6, tx('Kome, kada i kako', 'To whom, when and how')).map((r) => ({ ...r, scene: reportScene }))],
  handover: () => extra('handover', 5, tx('Primopredaja smjene', 'Shift handover')),
  vehicles: () => [...speedRounds(), ...extra('vehicles', 7, tx('Pravila kretanja i vuče', 'Movement and towing rules'), ['ve_speed'])],
  driver: () => [...permitRounds(), ...extra('driver', 6, tx('Pravila za vozače', 'Rules for drivers'))],
  shift,
};

/** Whole-mission time limit in seconds. */
export const MISSION_TIME: Record<string, number> = { shift: 300 };
