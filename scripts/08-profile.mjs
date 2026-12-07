// Passo 8: perfil do motor novo. Lê as páginas do EDHREC já em cache e acrescenta ao índice:
//   prof  → estratégias (s), motores (m) e ritmo de mesa (t), pela participação das tags (fase 2 da proposta)
//   tr    → tipos de criatura, com a regra do texto que só aceita sinergia
//   decks → decks no EDHREC
//   sig   → 3 cartas típicas (as de maior sinergia entre as mais jogadas)
// Também grava .cache/profile-base.json, que os scripts de avaliação usam.
import fs from 'node:fs';
import path from 'node:path';
import { getJSON, readJSON, writeJSON, loadOracle, DATA, CACHE } from './lib.mjs';
import { dimsShareFactory, tribes } from './profile-lib.mjs';

const list = readJSON(path.join(DATA, 'curation.json'));
const index = readJSON(path.join(DATA, 'commanders.json'));
const bySlug = new Map(index.map((c) => [c.slug, c]));
const oracle = await loadOracle();
const idByName = new Map();
for (const c of oracle) { if (c.layout === 'token') continue; idByName.set(c.name, c.id); if (c.name.includes(' // ')) idByName.set(c.name.split(' // ')[0], c.id); }

const base = {};
for (const cur of list) {
  const c = bySlug.get(cur.slug);
  if (!c) continue;
  const page = await getJSON(`https://json.edhrec.com/pages/commanders/${cur.slug}.json`);
  if (!page) continue;
  const tags = (page.panels?.taglinks || []).map((t) => ({ slug: t.slug, count: t.count }));
  const lists = page.container?.json_dict?.cardlists || [];
  const potential = Math.max(0, ...lists.flatMap((l) => l.cardviews || []).map((v) => v.potential_decks || 0));
  const decks = Math.max(potential, cur.popularity || 0, ...tags.map((t) => t.count));
  const text = readJSON(path.join(DATA, 'commanders', `${cur.slug}.json`)).oracle || '';
  const top = lists.find((l) => l.tag === 'topcards')?.cardviews || [];
  const sig = [...top].filter((v) => !/Land/.test(v.type || '') && idByName.has(v.name))
    .sort((a, b) => (b.synergy || 0) - (a.synergy || 0)).slice(0, 3).map((v) => ({ name: v.name, id: idByName.get(v.name) }));
  base[cur.slug] = { tags, decks, text, sig };
}
writeJSON(path.join(CACHE, 'profile-base.json'), base);

const share = dimsShareFactory(Object.values(base));
let n = 0;
for (const c of index) {
  const b = base[c.slug];
  if (!b) continue;
  const p = share(b);
  if (/\byou win the game\b/i.test(b.text)) p.s.altwin = 1;
  c.prof = p; c.tr = tribes(b.tags, b.text); c.decks = b.decks; c.sig = b.sig; n++;
}
writeJSON(path.join(DATA, 'commanders.json'), index);
console.log('Perfis novos:', n, 'de', index.length);
