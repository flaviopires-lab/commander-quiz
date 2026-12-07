// Passo 7: junta aos dados a explicação simples da habilidade de cada comandante.
// As explicações ficam escritas à mão em content/abilities/*.json, no formato { "slug": ["o que faz", "como aproveitar"] }.
// Com o argumento "pending", lista os comandantes que ainda não têm explicação (por popularidade), em lotes.
import fs from 'node:fs';
import path from 'node:path';
import { readJSON, writeJSON, DATA, ROOT } from './lib.mjs';

const dir = path.join(ROOT, 'content', 'abilities');
const all = {};
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) Object.assign(all, readJSON(path.join(dir, f)));
const index = readJSON(path.join(DATA, 'commanders.json'));

if (process.argv[2] === 'pending') {
  const size = +process.argv[3] || 50;
  const left = index.filter((e) => !all[e.slug]).sort((a, b) => (b.popularity || 0) - (a.popularity || 0)).slice(0, size);
  for (const e of left) {
    const det = readJSON(path.join(DATA, 'commanders', `${e.slug}.json`));
    const tribe = Object.entries(e.tribes || {}).find(([, w]) => w >= 0.5)?.[0];
    const strat = Object.entries(e.strategies || {}).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k).join('/');
    console.log(`## ${e.slug} | ${e.name} | ${e.manaCost || ''} | ${e.type} | ${strat}${tribe ? ' | ' + tribe : ''}\n${(det.oracle || '').replace(/\n/g, ' ¶ ')}`);
  }
  console.log(`\n(faltam ${index.filter((e) => !all[e.slug]).length} de ${index.length})`);
  process.exit(0);
}

let n = 0;
for (const e of index) {
  const a = all[e.slug];
  if (!a) continue;
  const f = path.join(DATA, 'commanders', `${e.slug}.json`);
  const det = readJSON(f);
  det.about = { ...det.about, ability: { does: a[0], use: a[1] } };
  writeJSON(f, det);
  n++;
}
console.log(`Explicações aplicadas: ${n} de ${index.length}`);
