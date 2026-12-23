/**
 * Scores a spoken radio call against the wording of the coordination agreement.
 * Handles what browsers really return for Serbian/Croatian/Bosnian: Cyrillic, numbers as words,
 * spelled-out designators ("pe es es", "e a", "bravo") and small recognition errors.
 */
export type RadioStatus = 'pass' | 'partial' | 'retry';

export interface RadioEvaluation {
  score: number;
  status: RadioStatus;
  words: { text: string; ok: boolean }[];
  /** Safety-critical problems: any of them blocks a pass. */
  critical: { kind: 'missing' | 'extra' | 'negation' | 'identity' | 'clearance'; value: string }[];
}

export const RADIO_PASS = 75;

const CYR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm',
  н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's',
};
const LAT: Record<string, string> = { č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj', ś: 's', ź: 'z' };

const UNITS: Record<string, number> = {
  nula: 0, jedan: 1, jedna: 1, jedno: 1, dva: 2, dvije: 2, dve: 2, tri: 3, cetiri: 4, pet: 5, sest: 6, sedam: 7, osam: 8, devet: 9,
};
const TEENS: Record<string, number> = {
  deset: 10, jedanaest: 11, dvanaest: 12, trinaest: 13, cetrnaest: 14, petnaest: 15, sesnaest: 16, sedamnaest: 17, osamnaest: 18, devetnaest: 19,
};
const TENS: Record<string, number> = {
  dvadeset: 20, trideset: 30, cetrdeset: 40, pedeset: 50, sezdeset: 60, sedamdeset: 70, osamdeset: 80, devedeset: 90,
};
const HUNDREDS: Record<string, number> = {
  sto: 100, stotinu: 100, dvjesta: 200, dvesta: 200, dvjesto: 200, trista: 300, tristo: 300, cetiristo: 400, petsto: 500, seststo: 600, sesto: 600,
  sedamsto: 700, osamsto: 800, devetsto: 900,
};

/** "trideset dva" → 32, "tri dva" → 32, "sedam tri sedam" → 737 */
function readNumbers(list: string[]): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < list.length) {
    const w = list[i];
    let value: number | null = null;
    let j = i;
    if (w in HUNDREDS) {
      value = HUNDREDS[w];
      j++;
    }
    if (j < list.length && list[j] in TENS) {
      value = (value ?? 0) + TENS[list[j]];
      j++;
      if (list[j] === 'i' && list[j + 1] in UNITS) j++;
      if (list[j] in UNITS) value += UNITS[list[j++]];
    } else if (j < list.length && list[j] in TEENS) {
      value = (value ?? 0) + TEENS[list[j]];
      j++;
    } else if (value !== null && list[j] in UNITS) {
      value += UNITS[list[j++]];
    }
    if (value !== null) {
      out.push(String(value));
      i = j;
      continue;
    }
    // A run of single digits is read as one designator
    let digits = '';
    while (j < list.length && (list[j] in UNITS || /^\d$/.test(list[j]))) digits += list[j] in UNITS ? UNITS[list[j]] : list[j], j++;
    if (digits) {
      out.push(digits);
      i = j;
      continue;
    }
    out.push(w);
    i++;
  }
  return out;
}

export function radioTokens(raw: string): string[] {
  let s = raw.toLowerCase().replace(/[\u0400-\u04ff]/g, (c) => CYR[c] ?? c).replace(/[čćšžđśź]/g, (c) => LAT[c]);
  s = ` ${s.replace(/[^a-z0-9]+/g, ' ').trim()} `;
  s = s
    .replace(/ (follow|folow|folo|folou|falou|falo|folov|folu) (me|mi) /g, ' followme ')
    .replace(/ (folomi|folovmi|foloumi|followmi|falomi) /g, ' followme ')
    .replace(/ (p s s|pe es es|p es es|pe s s|pss a|pss u|pssa|pssu) /g, ' pss ')
    .replace(/ poletno sletn\w* staz\w* /g, ' pss ')
    .replace(/ (\w+)t c(u|emo) /g, ' $1c$2 ') // Croatian spelling: "javit ću"
    .replace(/ (alfa|alpha) /g, ' a ')
    .replace(/ (bravo|be) /g, ' b ')
    .replace(/ e (a|b) /g, ' e$1 ')
    .replace(/ (o c|oce|o ce) /g, ' oc ')
    .replace(/ (min|minut|minuta|minute|minuti) /g, ' min ');
  let list = readNumbers(s.split(' ').filter(Boolean));
  s = ` ${list.join(' ')} `
    .replace(/ (g a|ge a|ga) (\d+) /g, ' ga$2 ')
    .replace(/ (b|boing|boeing|boinga|boingu) ?737 /g, ' b737 ')
    .replace(/ 737 /g, ' b737 ')
    .replace(/ (a|erbas|airbus) ?320 /g, ' a320 ');
  list = s.split(' ').filter(Boolean);
  // "a" is a taxiway only after a place word or at the end; otherwise it is a conjunction
  return list.filter((w, i) => w !== 'a' || i === list.length - 1 || /^(staz\w*|do|na|preko|sa|kod|poziciji|tackoj?)$/.test(list[i - 1] ?? ''));
}

const DESIGNATOR = /^(\d+|a|b|ea|eb|ga\d+|b737|a320)$/;
const NEGATION = /^(ne|nije|nijesmo|nijesam|nismo|nisam|nema|nemoguce|nemojte|nemoj)$/;
const SMALL = new Set(['na', 'se', 'je', 'i', 'u', 'sa', 'do', 'za', 'od', 'ce', 'cu', 'iz', 'po', 'bi', 'kod']);
/** Alternative ways an identity may be recognised. */
const IDENTITY: [RegExp, string, RegExp][] = [
  [/TORANJ, FOLLOW ME/, 'FOLLOW ME', /^followme$/],
  [/TORANJ, OC/, 'OC', /^(oc|operativni)$/],
  [/TORANJ, VATROGASNO/, 'VATROGASNO VOZILO', /^vatrog/],
  [/TORANJ, TEHNIČKO/, 'TEHNIČKO VOZILO', /^tehni/],
  [/TORANJ, KOSAČI/, 'KOSAČI', /^kosac/],
  [/TORANJ, PATROLA/, 'PATROLA', /^patrol/],
  [/TORANJ, SLUŽBA/, 'SLUŽBA ZA RASTJERIVANJE PTICA', /^(sluzb|rast|srpiz)/],
];

function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = t;
    }
  }
  return row[b.length];
}

function similar(a: string, b: string): boolean {
  if (a === b) return true;
  if (DESIGNATOR.test(a) || DESIGNATOR.test(b) || a.length < 4 || b.length < 4) return false;
  if (a.length >= 6 && b.length >= 6 && a.slice(0, 5) === b.slice(0, 5)) return true;
  return distance(a, b) <= (Math.min(a.length, b.length) >= 7 ? 2 : 1);
}

const label = (d: string) => (d === 'b737' ? 'B 737' : d === 'a320' ? 'A-320' : d.toUpperCase());

export function evaluateRadioCall(expected: string, spoken: string): RadioEvaluation {
  const want = radioTokens(expected);
  const got = radioTokens(spoken);
  const critical: RadioEvaluation['critical'] = [];
  if (!got.length) return { score: 0, status: 'retry', words: [], critical };

  const wantD = [...new Set(want.filter((w) => DESIGNATOR.test(w)))];
  const gotD = [...new Set(got.filter((w) => DESIGNATOR.test(w)))];
  wantD.filter((d) => !gotD.includes(d)).forEach((d) => critical.push({ kind: 'missing', value: label(d) }));
  gotD.filter((d) => !wantD.includes(d)).forEach((d) => critical.push({ kind: 'extra', value: label(d) }));

  const negWant = want.some((w) => NEGATION.test(w));
  const negGot = got.some((w) => NEGATION.test(w));
  if (negWant !== negGot) critical.push({ kind: 'negation', value: 'NE / NIJE' });

  // 10.1: whoever initiates the call must address the tower and identify themselves
  const id = IDENTITY.find(([re]) => re.test(expected));
  if (id) {
    if (!got.some((w) => similar(w, 'toranj'))) critical.push({ kind: 'identity', value: 'TORANJ' });
    if (!got.some((w) => id[2].test(w))) critical.push({ kind: 'identity', value: id[1] });
  }
  // A readback must contain the clearance itself
  if (/^U REDU, ODOBREN/.test(expected) && !got.some((w) => /^odob/.test(w))) critical.push({ kind: 'clearance', value: 'ODOBRENO' });

  // Content words: each spoken word can satisfy one expected word
  const pool = [...got];
  const words: RadioEvaluation['words'] = [];
  let total = 0;
  let hit = 0;
  want.forEach((w) => {
    if (SMALL.has(w)) return;
    const weight = w === 'pss' || DESIGNATOR.test(w) ? 2 : 1;
    const k = pool.findIndex((g) => similar(w, g));
    total += weight;
    if (k >= 0) {
      hit += weight;
      pool.splice(k, 1);
    }
    words.push({ text: w === 'followme' ? 'FOLLOW ME' : label(w), ok: k >= 0 });
  });
  // "U REDU" consists of a small word and "redu"; short acknowledgements still need it
  const score = total ? Math.round((hit / total) * 100) : 0;
  const status: RadioStatus = critical.length ? 'retry' : score >= RADIO_PASS ? 'pass' : score >= 50 ? 'partial' : 'retry';
  return { score, status, words, critical };
}

/** The agreement prints both options ("„A“ ili „B“"); on the radio exactly one is spoken. */
export function chooseTaxiway<T extends { text: string; textEn: string }>(lines: T[], twy: 'A' | 'B'): T[] {
  return lines.map((l) => ({ ...l, text: l.text.replace(/„A“ ili „B“/g, `„${twy}“`), textEn: l.textEn.replace(/“A” OR “B”/g, `“${twy}”`) }));
}
