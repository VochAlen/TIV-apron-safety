/**
 * Poredi frazeologiju u aplikaciji sa članom 10 Sporazuma AKL v4.0, riječ po riječ.
 * Pokretanje: npm run check:frazeologija
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AKL_QUICK_GUIDES } from '../src/data/aklQuickGuides';
import { SMATSA_PHRASEOLOGY } from '../src/data/smatsaAgreement';

const here = path.dirname(fileURLToPath(import.meta.url));
const words = (s: string) => s.toUpperCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const source = fs.readFileSync(path.join(here, 'frazeologija-clan-10.txt'), 'utf8').split('\n').filter((l) => l && !l.startsWith('#'))
  .map((l) => { const i = l.indexOf(':'); return { speaker: l.slice(0, i), text: l.slice(i + 1) }; });

// Opcije 2 i 3 ponavljaju uvodni poziv KL iz 10.2.1, koji je u Sporazumu napisan jednom.
const app = SMATSA_PHRASEOLOGY.flatMap((e) => e.lines.slice(/_op[23]$/.test(e.id) ? 2 : 0).map((l) => ({ ...l, id: e.id })));
let bad = 0;
for (let i = 0; i < Math.max(app.length, source.length); i++) {
  const a = app[i];
  const s = source[i];
  if (!a || !s || a.speaker !== s.speaker || words(a.text) !== words(s.text)) {
    bad++;
    console.log(`RAZLIKA ${a?.id ?? '-'}\n  Sporazum:   ${s?.speaker}:${s?.text}\n  Aplikacija: ${a?.speaker}: ${a?.text}`);
  }
}
const official = new Set(source.map((s) => `${s.speaker}|${words(s.text)}`));
AKL_QUICK_GUIDES.forEach((g) => g.phraseology.forEach((l) => {
  if (!official.has(`${l.speaker}|${words(l.text)}`)) {
    bad++;
    console.log(`NIJE IZ SPORAZUMA (Brzi vodič, ${g.id})\n  ${l.speaker}: ${l.text}`);
  }
}));
console.log(`\nPoruka u Sporazumu: ${source.length}. Odstupanja: ${bad}.`);
process.exit(bad ? 1 : 0);
