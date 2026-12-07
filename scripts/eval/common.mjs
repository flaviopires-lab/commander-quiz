// Peças comuns dos scripts de avaliação: índice, personas e os motores de cada fase.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, CACHE } from '../lib.mjs';
import { dimsMax } from '../profile-lib.mjs';
import * as V1 from '../../src/lib/v1/engine.js';
import { QUESTIONS as Q1 } from '../../src/lib/v1/questions.js';
import * as E from '../../src/lib/engine.js';
import { buildProfile, BROAD, SPECIFIC, PAIR_ROUNDS } from '../../src/lib/questions.js';
import { pickSpecific, pickPair, applyPair, topSlugs } from '../../src/lib/quiz.js';

export const RATE = 5.4; // cotação fixa, para os resultados serem comparáveis entre rodadas
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
export const index = read(path.join(ROOT, 'data', 'commanders.json'));
export const personas = read(path.join(ROOT, 'scripts', 'eval', 'personas.json'));
const base = read(path.join(CACHE, 'profile-base.json'));
// perfil da fase 1 (taxonomia limpa, conta antiga) ao lado do perfil novo
for (const c of index) if (base[c.slug]) c.p1 = dimsMax(base[c.slug].tags);
export const bySlug = new Map(index.map((c) => [c.slug, c]));
export const byName = new Map(index.map((c) => [c.name.split(' // ')[0], c]));

// respostas no formato do quiz v1 (listas)
export const v1Answers = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Array.isArray(v) ? v : [v]]));

// v1 → perfil v2 (fases 1 e 2: o quiz ainda é o antigo; só o motor muda)
export function profileFromV1(r) {
  const a = v1Answers(r);
  const P = E.emptyProfile();
  const acc = { s: {}, m: {}, t: {} };
  const map = { strategies: 's', motors: 'm', table: 't' };
  const tribeOpts = { tribeOptions: () => [] };
  for (const q of Q1) {
    if (q.when && !q.when(a)) continue;
    const opts = q.optionsBy ? q.optionsBy(a) : q.options || [];
    for (const id of a[q.id] || []) {
      const o = opts.find((x) => x.id === id || x.alias?.includes(id));
      for (const [dim, g] of Object.entries(map)) for (const [k, v] of Object.entries(o?.w?.[dim] || {})) acc[g][k] = (acc[g][k] || 0) + v;
    }
  }
  for (const g of ['s', 'm', 't']) { const m = Math.max(0, ...Object.values(acc[g])); for (const [k, v] of Object.entries(acc[g])) if (m) P[g][k] = v / m; }
  const tools = a.ferramentas || [];
  P.colors = tools.length ? tools : null;
  P.colorCount = { 1: [1, 1], 23: [2, 3], 2: [2, 3], 3: [2, 3], 45: [4, 4] }[a.cores?.[0]] || null;
  P.complexity = Number(a.complexidade?.[0] || 5);
  P.budget = { economico: [0, 150], intermediario: [150, 300], investimento: [300, Infinity] }[a.orcamento?.[0]] || [0, Infinity];
  P.tribe = a.tribo?.[0] || null;
  return P;
}

export const PHASE_CFG = {
  f1: { ...E.CONFIG, profile: 'p1', fit: 'coverage', weights: { s: 0.3, m: 0.1, t: 0.08, color: 0.32 }, roles: false },
  f2: { ...E.CONFIG, roles: false },
  // fase 2 com o resultado em papéis (mostra o efeito só dos papéis, com as respostas do quiz antigo)
  f2p: { ...E.CONFIG },
  f3: { ...E.CONFIG, ...(process.env.ROLES === "0" ? { roles: false } : {}) },
};

// Fase 3: simula o quiz novo. A persona responde as afirmações que o quiz escolher; no "isso ou aquilo",
// escolhe pelo gosto completo dela (todas as afirmações), que o quiz não conhece.
// gosta / nao_gosta → +1 / −1; o resto é tanto faz
export const afirmacoesOf = (r) => Object.fromEntries([...BROAD, ...SPECIFIC].map((s) => [s.id, r.gosta?.includes(s.id) ? 1 : r.nao_gosta?.includes(s.id) ? -1 : 0]));
export function simulateV3(p, cfg = PHASE_CFG.f3) {
  const r = { ...p.respostas3, afirmacoes: afirmacoesOf(p.respostas3) };
  const truth = buildProfile({ ...r, afirmacoes: r.afirmacoes });
  const asked = Object.fromEntries(Object.entries(r.afirmacoes).filter(([id]) => BROAD.some((b) => b.id === id)));
  let P = buildProfile({ ...r, afirmacoes: asked });
  const spec = pickSpecific(P, asked, index, RATE, cfg);
  for (const id of spec) asked[id] = r.afirmacoes[id] ?? 0;
  P = buildProfile({ ...r, afirmacoes: asked });
  P.tribe = r.tribo || null;
  const shown = [], log = [];
  let prev = topSlugs(P, index, RATE, cfg).join(), same = 0;
  for (let i = 0; i < (process.env.PAIRS != null ? Number(process.env.PAIRS) : PAIR_ROUNDS); i++) {
    const pair = pickPair(P, index, RATE, shown, cfg);
    if (!pair) break;
    shown.push(pair.a.slug, pair.b.slug);
    const ta = E.scoreOne(pair.a, truth, cfg).taste, tb = E.scoreOne(pair.b, truth, cfg).taste;
    const choice = Math.max(ta, tb) < 0.15 ? 'none' : ta >= tb ? 'a' : 'b';
    log.push({ guess: pair.guess, chosen: choice === 'a' ? pair.a.slug : choice === 'b' ? pair.b.slug : null });
    P = applyPair(P, pair, choice, cfg);
    const now = topSlugs(P, index, RATE, cfg).join();
    same = now === prev ? same + 1 : 0; prev = now;
    if (same >= 2) break; // parada antecipada
  }
  return { P, asked: Object.keys(asked).length, rounds: log };
}

// Roda uma persona num motor e devolve top 5 e top 20
export function run(engine, p) {
  if (engine === 'v1') {
    const a = v1Answers(p.respostas);
    const extra = { tribeOptions: V1.tribeOptionsFactory(index) };
    const P = V1.buildProfile(a, extra);
    const top5 = V1.recommend(index, P, RATE).map((x) => x.c);
    const top20 = index.map((c) => ({ c, s: V1.scoreOne(c, P, RATE).score })).sort((x, y) => y.s - x.s).slice(0, 20).map((x) => x.c);
    return { top5, top20, tribe: a.tribo?.[0] || null, colors: a.ferramentas || [] };
  }
  const cfg = PHASE_CFG[engine];
  let P, extra = {};
  if (engine === 'f3') { const sim = simulateV3(p, cfg); P = sim.P; extra = sim; }
  else P = profileFromV1(p.respostas);
  const { picks, ranked } = E.recommend(index, P, RATE, cfg);
  return { top5: picks.map((x) => x.c), top20: ranked.slice(0, 20).map((x) => x.c), tribe: P.tribe, colors: P.colors || [], P, ...extra };
}
