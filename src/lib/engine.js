// Motor de recomendação: transforma respostas em perfil e pontua cada comandante.
import { QUESTIONS, optionsFor, STRATEGY_LABEL, MOTOR_LABEL, TRIBES, COLORS } from './questions.js';

const add = (target, src, f = 1) => { for (const [k, v] of Object.entries(src || {})) target[k] = (target[k] || 0) + v * f; };
const norm = (o) => { const m = Math.max(0, ...Object.values(o)); if (!m) return {}; return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v / m])); };
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

export function tribeOptionsFactory(index) {
  const counts = {}, best = {};
  for (const c of index) for (const [t, w] of Object.entries(c.tribes)) {
    if (w < 0.5) continue;
    counts[t] = (counts[t] || 0) + 1;
    if (!best[t] || c.popularity > best[t].popularity) best[t] = c;
  }
  return (family) => Object.entries(TRIBES)
    .filter(([t, [f]]) => f === family && counts[t] >= 3)
    .sort((a, b) => counts[b[0]] - counts[a[0]])
    .map(([t, [, label]]) => ({ id: t, label, sub: `${counts[t]} comandantes`, set: { tribe: t }, artOf: best[t] }));
}

export function buildProfile(answers, extra) {
  const P = { colors: {}, strategies: {}, motors: {}, table: {}, family: null, tribe: null, complexity: 2, colorCount: null, budget: [0, Infinity] };
  for (const q of QUESTIONS) {
    const chosen = answers[q.id];
    if (!chosen?.length || (q.when && !q.when(answers))) continue;
    const opts = optionsFor(q, answers, extra);
    for (const id of chosen) {
      const o = opts.find((x) => x.id === id || x.alias?.includes(id));
      if (!o) continue;
      for (const dim of ['colors', 'strategies', 'motors', 'table']) add(P[dim], o.w?.[dim]);
      Object.assign(P, o.set || {});
    }
  }
  return P;
}

// Faixa de cores: incolor e mono contam como 1; 4 e 5 cores ficam juntos
const colorLevel = (n) => Math.min(4, Math.max(1, n));
// O pedido de cores é uma faixa [mín, máx]; aceita também o formato antigo (um número só)
const colorRange = (cc) => (cc == null ? null : Array.isArray(cc) ? cc : [cc, cc]);
const colorGap = (n, cc) => { const r = colorRange(cc); if (!r) return 0; const l = colorLevel(n); return l < r[0] ? r[0] - l : l > r[1] ? l - r[1] : 0; };
// Aceita o formato antigo (teto em número) e o novo ([mín, máx])
const budgetRange = (b) => Array.isArray(b) ? [b[0] || 0, b[1] ?? Infinity] : [0, b ?? Infinity];

function colorFit(cColors, pc, colorCount) {
  if (!cColors.length) return 0.15 + (pc.C || 0) * 0.85;
  const strong = Object.entries(pc).filter(([k, v]) => k !== 'C' && v >= 0.6).map(([k]) => k);
  const cover = strong.length ? strong.filter((c) => cColors.includes(c)).length / strong.length : 0.5;
  // quem pediu 3+ cores escolheu no máximo 2 ferramentas: as cores que faltam para chegar lá não são penalizadas
  const top = colorRange(colorCount)?.[1];
  const allowed = top ? Math.max(0, (top >= 4 ? 5 : top) - strong.length) : 0;
  // a média também ignora essas cores extras: conta só as melhores cores do comandante
  const vals = cColors.map((c) => pc[c] || 0).sort((x, y) => y - x).slice(0, Math.max(1, cColors.length - allowed));
  const avg = vals.reduce((x, y) => x + y, 0) / vals.length;
  const missing = Math.max(0, cColors.filter((c) => (pc[c] || 0) < 0.2).length - allowed);
  return 0.55 * avg + 0.45 * cover - 0.22 * missing;
}
const dimFit = (pv, cv) => { const s = sum(pv); if (!s) return null; let d = 0; for (const [k, v] of Object.entries(pv)) d += v * (cv[k] || 0); return d / s; };

export function scoreOne(c, P, rate) {
  const pc = norm(P.colors);
  const parts = {
    color: colorFit(c.colors, pc, P.colorCount),
    strategy: dimFit(norm(P.strategies), c.strategies),
    motor: dimFit(norm(P.motors), c.motors),
    table: dimFit(norm(P.table), c.table),
    tribe: P.tribe ? c.tribes[P.tribe] || 0 : P.family ? Math.max(0, ...Object.entries(c.tribes).filter(([t]) => TRIBES[t]?.[0] === P.family).map(([, w]) => w)) : null,
  };
  const W = { color: 0.32, strategy: 0.3, motor: 0.1, table: 0.08, tribe: P.tribe ? 0.24 : 0.1 };
  let s = 0, wsum = 0;
  for (const [k, w] of Object.entries(W)) if (parts[k] != null) { s += w * parts[k]; wsum += w; }
  let score = s / wsum;
  // número de cores é uma escolha explícita: pesa mais que as preferências de estilo
  score -= 0.35 * colorGap(c.colors.length, P.colorCount);
  const over = c.complexity - P.complexity;
  if (over > 0) score -= 0.2 * over;
  const price = c.budgetUSD * rate;
  const [bMin, bMax] = budgetRange(P.budget);
  if (Number.isFinite(bMax) && price > bMax) score -= Math.min(0.45, (price / bMax - 1) * 0.6);
  // bem abaixo da faixa pesa pouco: um deck barato ainda serve, só não é o que a pessoa procurava
  if (bMin > 0 && price < bMin) score -= Math.min(0.2, (1 - price / bMin) * 0.35);
  score += 0.04 * Math.log10((c.popularity || 0) + 10) / 5;
  return { score, parts, price };
}

export function recommend(index, P, rate, n = 5) {
  const scored = index.map((c) => ({ c, ...scoreOne(c, P, rate) })).sort((a, b) => b.score - a.score);
  const pool = scored.slice(0, 80);
  const picks = [];
  while (picks.length < n && pool.length) {
    let bi = 0, bv = -Infinity;
    pool.forEach((x, i) => {
      const sameId = picks.filter((p) => p.c.colors.join('') === x.c.colors.join('')).length;
      const topS = Object.entries(x.c.strategies).sort((a, b) => b[1] - a[1])[0]?.[0];
      const sameS = picks.filter((p) => Object.entries(p.c.strategies).sort((a, b) => b[1] - a[1])[0]?.[0] === topS).length;
      const v = x.score - 0.09 * sameId - 0.04 * sameS;
      if (v > bv) { bv = v; bi = i; }
    });
    picks.push(pool.splice(bi, 1)[0]);
  }
  // quem escolheu um tipo de criatura recebe pelo menos 3 comandantes desse tipo (quando existem)
  if (P.tribe) {
    const isTribe = (x) => (x.c.tribes[P.tribe] || 0) >= 0.5;
    const cands = scored.filter((x) => isTribe(x) && !picks.includes(x));
    while (picks.filter(isTribe).length < 3 && cands.length) {
      const victim = [...picks].reverse().find((p) => !isTribe(p));
      if (!victim) break;
      picks.splice(picks.indexOf(victim), 1, cands.shift());
    }
  }
  return picks.sort((a, b) => b.score - a.score).map((p) => ({ ...p, match: matchPct(p.score) }));
}

// Pontuação → porcentagem de compatibilidade para mostrar.
// Acima de 0.3 a reta é suave (cada 0.1 de pontuação vale ~5 pontos), pra as opções do topo não empatarem
// todas no teto; o máximo é 97%, que só um encaixe quase perfeito alcança. Abaixo de 0.3 cai mais rápido.
export const matchPct = (score) => {
  const pct = score >= 0.3 ? 60 + 50 * (score - 0.3) : 60 + 100 * (score - 0.3);
  return Math.round(Math.min(97, Math.max(15, pct)));
};

const listPT = (arr) => arr.length <= 1 ? arr.join('') : `${arr.slice(0, -1).join(', ')} e ${arr.at(-1)}`;
export function reasons(c, P, price) {
  const out = [];
  const pc = norm(P.colors);
  const shared = c.colors.filter((x) => (pc[x] || 0) >= 0.4).map((x) => COLORS[x].name.toLowerCase());
  if (!c.colors.length && (pc.C || 0) > 0.5) out.push({ w: 1, text: 'É incolor, como você pediu' });
  else if (shared.length) out.push({ w: 0.9, text: `Joga com ${listPT(shared)}, ${shared.length > 1 ? 'as cores' : 'a cor'} das suas respostas` });
  const ps = norm(P.strategies);
  const st = Object.entries(c.strategies).map(([k, v]) => [k, v * (ps[k] || 0)]).sort((a, b) => b[1] - a[1])[0];
  if (st && st[1] >= 0.3) out.push({ w: st[1], text: `Vence com ${STRATEGY_LABEL[st[0]].toLowerCase()}` });
  if (P.tribe && (c.tribes[P.tribe] || 0) >= 0.5) out.push({ w: 1.1, text: `Deck de ${TRIBES[P.tribe][1]}` });
  const pm = norm(P.motors);
  const mo = Object.entries(c.motors).map(([k, v]) => [k, v * (pm[k] || 0)]).sort((a, b) => b[1] - a[1])[0];
  if (mo && mo[1] >= 0.35) out.push({ w: mo[1] * 0.8, text: `Motor: ${MOTOR_LABEL[mo[0]].toLowerCase()}` });
  if (P.colorCount && !colorGap(c.colors.length, P.colorCount)) { const n = c.colors.length; out.push({ w: 0.6, text: n ? `Joga com ${n} ${n > 1 ? 'cores' : 'cor'}, como você pediu` : 'Incolor: sem dor de cabeça com cores' }); }
  if (c.universe === 'avatar') out.push({ w: 0.4, text: 'Do universo de Avatar' });
  if (c.universe === 'final-fantasy') out.push({ w: 0.4, text: 'Do universo de Final Fantasy' });
  const [bMin, bMax] = budgetRange(P.budget);
  if (Number.isFinite(bMax) && price <= bMax && price >= bMin * 0.85) out.push({ w: 0.5, text: 'Cabe na sua faixa de investimento' });
  if (c.complexity < P.complexity) out.push({ w: 0.3, text: 'Mais simples do que o limite que você deu' });
  return out.sort((a, b) => b.w - a.w).slice(0, 4).map((r) => r.text);
}

// Perfil de cores em % para mostrar na tela
export function colorShare(P) {
  const t = sum(P.colors) || 1;
  return Object.fromEntries(Object.keys(COLORS).map((k) => [k, (P.colors[k] || 0) / t]));
}

// Link compartilhável: respostas codificadas
export const encodeAnswers = (a) => btoa(unescape(encodeURIComponent(JSON.stringify(a)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function decodeAnswers(s) {
  try { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); } catch { return null; }
}
