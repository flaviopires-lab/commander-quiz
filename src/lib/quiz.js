// Partes do quiz que dependem da nota atual: escolha das afirmações específicas,
// pares do "isso ou aquilo".
import { BROAD, SPECIFIC, SPECIFIC_COUNT } from './questions.js';
import { rank, preferOver, rejectBoth, CONFIG } from './engine.js';

const topDim = (map) => Object.entries(map).flatMap(([g, d]) => Object.entries(d).map(([k, w]) => [g, k, w])).sort((a, b) => Math.abs(b[2]) - Math.abs(a[2]))[0];

// Bloco 4: até 3 vagas puxadas pelas afirmações amplas com like, pelo menos 1 de motor, o resto com motores
export function pickSpecific(P, answers, index, rate, cfg = CONFIG) {
  const { scored } = rank(index, P, rate, cfg);
  const top30 = scored.slice(0, 30).map((x) => x.c), top20 = top30.slice(0, 20);
  const weightIn = (list, [g, k]) => list.reduce((a, c) => a + (c[cfg.profile]?.[g]?.[k] || 0), 0);
  const countIn = (list, [g, k]) => list.filter((c) => (c[cfg.profile]?.[g]?.[k] || 0) >= 0.3).length;
  const chosen = [];
  const liked = BROAD.filter((b) => (answers[b.id] || 0) > 0 && !b.id.startsWith('N'));
  for (const b of liked) {
    if (chosen.length >= 3) break;
    const opts = SPECIFIC.filter((e) => e.by?.includes(b.id) && !chosen.includes(e.id));
    if (!opts.length) continue;
    opts.sort((x, y) => countIn(top30, topDim(y.map)) - countIn(top30, topDim(x.map)) || weightIn(top30, topDim(y.map)) - weightIn(top30, topDim(x.map)));
    chosen.push(opts[0].id);
  }
  const motors = SPECIFIC.filter((e) => e.motor && !chosen.includes(e.id))
    .sort((x, y) => weightIn(top20, topDim(y.map)) - weightIn(top20, topDim(x.map)));
  while (chosen.length < SPECIFIC_COUNT && motors.length) chosen.push(motors.shift().id);
  return chosen;
}

const dist = (a, b, cfg) => ['s', 'm', 't'].reduce((acc, g) => {
  const A = a[cfg.profile]?.[g] || {}, B = b[cfg.profile]?.[g] || {};
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) acc += Math.abs((A[k] || 0) - (B[k] || 0));
  return acc;
}, 0);

// Entre os 15 melhores com nota ≥ 80% da primeira, os dois com perfis mais diferentes
export function pickPair(P, index, rate, shown = [], cfg = CONFIG) {
  const { scored } = rank(index, P, rate, cfg);
  const fresh = scored.filter((x) => !shown.includes(x.c.slug));
  const top = fresh[0];
  if (!top) return null;
  const near = fresh.slice(0, 15).filter((x) => x.score >= (top.score > 0 ? 0.8 * top.score : top.score - 0.1));
  let best = null;
  for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
    const d = dist(near[i].c, near[j].c, cfg);
    if (!best || d > best.d) best = { a: near[i], b: near[j], d };
  }
  if (!best) best = { a: fresh[0], b: fresh[1] };
  if (!best.b) return null;
  // o palpite é o de nota maior; a ordem na tela é aleatória para não entregar o palpite
  const guess = best.a.score >= best.b.score ? best.a.c.slug : best.b.c.slug;
  return { a: best.a.c, b: best.b.c, guess };
}

// choice: 'a' | 'b' | 'none'
export function applyPair(P, pair, choice, cfg = CONFIG) {
  if (choice === 'a') return preferOver(P, pair.a, pair.b, cfg);
  if (choice === 'b') return preferOver(P, pair.b, pair.a, cfg);
  return rejectBoth(P, pair.a, pair.b, cfg);
}

export const topSlugs = (P, index, rate, cfg = CONFIG, n = 5) => rank(index, P, rate, cfg).scored.slice(0, n).map((x) => x.c.slug);
