// Mostra por que um comandante entrou ou saiu: nota quebrada por dimensão, filtros e bônus.
// Uso: node scripts/eval/explain.mjs <persona> "<comandante>" [motor=f3]
import { personas, byName, index, RATE, PHASE_CFG, profileFromV1, simulateV3, v1Answers } from './common.mjs';
import * as E from '../../src/lib/engine.js';
import * as V1 from '../../src/lib/v1/engine.js';

const [pid, name, eng = 'f3'] = process.argv.slice(2);
const p = personas.find((x) => x.id === pid);
const c = byName.get(name) || index.find((x) => x.name.toLowerCase().includes((name || '').toLowerCase()));
if (!p || !c) { console.log('Uso: explain.mjs <persona> "<comandante>" [v1|f1|f2|f3]'); console.log('Personas:', personas.map((x) => x.id).join(', ')); process.exit(1); }
console.log(`${c.name} (${c.colors.join('') || 'incolor'}, complexidade ${c.complexity}, ${c.decks} decks, R$ ${Math.round(c.budgetUSD * RATE)})`);
if (eng === 'v1') {
  const P = V1.buildProfile(v1Answers(p.respostas), { tribeOptions: V1.tribeOptionsFactory(index) });
  const r = V1.scoreOne(c, P, RATE);
  console.log('Perfil da pessoa:', JSON.stringify({ colors: P.colors, strategies: P.strategies, motors: P.motors, table: P.table }));
  console.log('Partes:', r.parts, '\nNota final:', r.score.toFixed(3), '→', V1.matchPct(r.score) + '%');
  const all = index.map((x) => V1.scoreOne(x, P, RATE).score).sort((a, b) => b - a);
  console.log('Posição:', all.indexOf(r.score) + 1, 'de', all.length);
} else {
  const cfg = PHASE_CFG[eng];
  const P = eng === 'f3' ? simulateV3(p, cfg).P : profileFromV1(p.respostas);
  console.log('Perfil da pessoa:', JSON.stringify(P, (k, v) => (v === Infinity ? '∞' : v)));
  console.log('Perfil do comandante:', JSON.stringify(c[cfg.profile]), 'tipos:', JSON.stringify(c.tr));
  const { pool, relaxed } = E.candidates(index, P, RATE, cfg);
  console.log('Passa nos filtros:', pool.includes(c) ? 'sim' : 'não', relaxed.length ? `(relaxado: ${relaxed.join(', ')})` : '', `· ${pool.length} candidatos`);
  const r = E.scoreOne(c, P, cfg);
  console.log('Partes:', Object.fromEntries(Object.entries(r.parts).map(([k, v]) => [k, v == null ? '—' : v.toFixed(3)])), 'pesos', cfg.weights);
  console.log('Gosto:', r.taste.toFixed(3), '+ popularidade', r.pop.toFixed(3), '=', r.score.toFixed(3));
  const pctOf = E.percentiles(index, P, cfg); const pc = pctOf(r.score);
  console.log('Melhor que', Math.round(pc * 100) + '% dos comandantes →', E.matchLabel(pc));
  const ranked = E.rank(index, P, RATE, cfg).scored;
  const pos = ranked.findIndex((x) => x.c === c);
  console.log('Posição entre os candidatos:', pos >= 0 ? pos + 1 : '—', 'de', ranked.length);
}
