// Motor de recomendação (v2). O v1 fica em ./v1/engine.js, para links antigos e para comparar.
//
// Caminho: respostas → perfil (P) → filtros (cores, complexidade, preço, tipo) → nota de gosto → 5 com papéis.
// O perfil P tem valores de −1 (não curto) a +1 (adoro) em três grupos:
//   s: estratégias   m: motores   t: ritmo de mesa
// e as restrições: colors (cores escolhidas ou null = "não sei"), colorCount [mín, máx], complexity (1–4, 5 = sem limite),
// budget [mín, máx] em reais, tribe (tipo de criatura ou null), exclude (slugs fora do resultado).
import { STRATEGY_LABEL, MOTOR_LABEL, TABLE_LABEL, TRIBES, COLORS, COLOR_HINT } from './questions.js';
import { L } from './i18n.js';

export const CONFIG = {
  profile: 'prof',          // campo do índice com o perfil do comandante
  fit: 'focus',             // 'coverage' (só cobertura) ou 'focus' (cobertura + foco − rejeição)
  weights: { s: 0.5, m: 0.2, t: 0.15, color: 0.15 },
  minDecks: 150,            // comandantes com menos decks no EDHREC ficam só na busca
  minPool: 15,              // abaixo disso, as restrições são relaxadas
  power: 1,                 // expoente do peso de cada gosto na atração
  roles: true,              // resultado com papéis (melhor escolha, também combina, outras cores, aposta)
};

const GROUPS = ['s', 'm', 't'];
const clamp = (x, a = -1, b = 1) => Math.max(a, Math.min(b, x));
const sum = (a) => a.reduce((x, y) => x + y, 0);
const colorLevel = (n) => Math.min(4, Math.max(1, n));

// ── Perfil ────────────────────────────────────────────────────────────────

export const emptyProfile = () => ({ v: 2, s: {}, m: {}, t: {}, colors: null, colorCount: null, complexity: 5, budget: [0, Infinity], tribe: null, exclude: [] });

// Palpite de cores a partir do gosto (só vale quando a pessoa disse "não sei")
export function colorHint(P) {
  const h = {};
  for (const g of ['s', 'm']) for (const [k, v] of Object.entries(P[g])) if (v > 0) for (const [c, w] of Object.entries(COLOR_HINT[k] || {})) h[c] = (h[c] || 0) + v * w;
  return h;
}

// ── Filtros ───────────────────────────────────────────────────────────────

function colorOK(cc, P, widen) {
  const want = (P.colors || []).filter((c) => c !== 'C');
  let range = P.colorCount ? [...P.colorCount] : null;
  if (range && widen) range = [Math.max(1, range[0] - 1), Math.min(4, range[1] + 1)];
  const lvl = colorLevel(cc.length);
  const inRange = !range || (lvl >= range[0] && lvl <= range[1]);
  if (!P.colors) return inRange;
  if (!want.length) return cc.length === 0 || (widen && cc.length <= 1); // só incolor
  if (range && want.length > range[1]) return inRange && cc.every((c) => want.includes(c)); // pediu mais cores do que o número permite
  return inRange && want.every((c) => cc.includes(c)) && (range || cc.length >= want.length);
}

export const priceOf = (c, rate) => (c.budgetUSD ?? 0) * rate;

const RELAX = [
  {},
  { price: true },
  { price: true, cx: true },
  { price: true, cx: true, colors: true },
];

export function candidates(index, P, rate, cfg = CONFIG) {
  const base = index.filter((c) => (c.decks ?? c.popularity ?? 0) >= cfg.minDecks && !P.exclude?.includes(c.slug)
    && (!P.tribe || (c.tr?.[P.tribe] || 0) >= 0.5) && !P.avoidColors?.includes(ident(c)));
  const min = P.tribe ? 5 : cfg.minPool;
  let pool = [], step = RELAX[0];
  for (step of RELAX) {
    const cap = Number.isFinite(P.budget?.[1]) ? P.budget[1] * (step.price ? 1.5 : 1.15) : Infinity;
    pool = base.filter((c) => colorOK(c.colors, P, step.colors) && c.complexity <= Math.min(5, P.complexity + (step.cx ? 1 : 0)) && priceOf(c, rate) <= cap);
    if (pool.length >= min) break;
  }
  return { pool, relaxed: Object.keys(step), base };
}

// ── Nota de gosto ─────────────────────────────────────────────────────────

// atração: quanto o comandante tem do que a pessoa quer; foco: quanto dele é sobre isso; rejeição: o que ela não quer
export function fitGroup(p, c, mode) {
  const pos = Object.entries(p).filter(([, v]) => v > 0), neg = Object.entries(p).filter(([, v]) => v < 0);
  if (!pos.length && !neg.length) return null;
  // no modo novo, o que a pessoa mais quer pesa mais (p²): um perfil com muitos 'gosto um pouco' não dilui o 'adoro'
  const pw = (v) => (mode === 'coverage' ? v : v ** (CONFIG.power ?? 2));
  const attr = pos.length ? sum(pos.map(([k, v]) => pw(v) * (c[k] || 0))) / sum(pos.map(([, v]) => pw(v))) : 0;
  if (mode === 'coverage') return pos.length ? attr : null;
  if (mode === 'table') return attr - 0.5 * (neg.length ? sum(neg.map(([k, v]) => -v * (c[k] || 0))) / sum(neg.map(([, v]) => -v)) : 0);
  const total = sum(Object.values(c));
  const focus = total ? sum(pos.map(([k]) => c[k] || 0)) / total : 0;
  const rej = neg.length ? sum(neg.map(([k, v]) => -v * (c[k] || 0))) / sum(neg.map(([, v]) => -v)) : 0;
  return (pos.length ? 0.7 * attr + 0.3 * focus : 0) - 0.5 * rej;
}

function colorFit(cc, hint) {
  const max = Math.max(0, ...Object.values(hint));
  if (!max) return null;
  if (!cc.length) return (hint.C || 0) / max;
  return sum(cc.map((c) => (hint[c] || 0) / max)) / cc.length;
}

export function scoreOne(c, P, cfg = CONFIG) {
  const prof = c[cfg.profile] || { s: {}, m: {}, t: {} };
  const parts = {
    s: fitGroup(P.s, prof.s || {}, cfg.fit),
    m: fitGroup(P.m, prof.m || {}, cfg.fit),
    // ritmo de mesa: só atração e rejeição (o foco não faz sentido com 4 dimensões que se misturam)
    t: fitGroup(P.t, prof.t || {}, cfg.fit === 'focus' ? 'table' : 'coverage'),
    color: P.colors ? null : colorFit(c.colors, colorHint(P)),
  };
  let s = 0, w = 0;
  for (const [k, v] of Object.entries(parts)) if (v != null) { s += cfg.weights[k] * v; w += cfg.weights[k]; }
  const taste = w ? s / w : 0;
  const pop = 0.04 * Math.log10((c.decks ?? c.popularity ?? 0) + 10) / 5;
  return { score: taste + pop, taste, parts, pop };
}

// ── Rótulo honesto ────────────────────────────────────────────────────────

// Posição entre todos os comandantes (com decks suficientes), só pelo gosto, sem filtros
export function percentiles(index, P, cfg = CONFIG) {
  const all = index.filter((c) => (c.decks ?? c.popularity ?? 0) >= cfg.minDecks).map((c) => scoreOne(c, P, cfg).score).sort((a, b) => a - b);
  return (score) => {
    let lo = 0, hi = all.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (all[mid] < score) lo = mid + 1; else hi = mid; }
    return lo / Math.max(1, all.length - 1);
  };
}
export function matchLabel(pct) {
  if (pct >= 0.99) return L('Encaixe excelente', 'Excellent fit');
  if (pct >= 0.95) return L('Encaixe muito bom', 'Very good fit');
  if (pct >= 0.85) return L('Bom encaixe', 'Good fit');
  return L('Vale conhecer', 'Worth a look');
}

// ── Os 5 ──────────────────────────────────────────────────────────────────

const topKey = (o = {}) => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
const ident = (c) => c.colors.join('');

export function rank(index, P, rate, cfg = CONFIG) {
  const { pool, relaxed } = candidates(index, P, rate, cfg);
  const scored = pool.map((c) => ({ c, ...scoreOne(c, P, cfg), price: priceOf(c, rate) })).sort((a, b) => b.score - a.score);
  return { scored, relaxed };
}

export function recommend(index, P, rate, cfg = CONFIG, n = 5) {
  const { scored, relaxed } = rank(index, P, rate, cfg);
  const picks = cfg.roles ? withRoles(scored, P, cfg) : diverse(scored, n, cfg);
  const pctOf = percentiles(index, P, cfg);
  const out = picks.slice(0, n).map((p) => {
    const pct = pctOf(p.score);
    return { ...p, pct, label: matchLabel(pct) };
  });
  return { picks: out, relaxed, ranked: scored };
}

function diverse(scored, n, cfg) {
  const pool = scored.slice(0, 80), picks = [];
  while (picks.length < n && pool.length) {
    let bi = 0, bv = -Infinity;
    pool.forEach((x, i) => {
      const sameId = picks.filter((p) => ident(p.c) === ident(x.c)).length;
      const ts = topKey(x.c[cfg.profile]?.s);
      const sameS = picks.filter((p) => topKey(p.c[cfg.profile]?.s) === ts).length;
      const v = x.score - 0.09 * sameId - 0.04 * sameS;
      if (v > bv) { bv = v; bi = i; }
    });
    picks.push(pool.splice(bi, 1)[0]);
  }
  return picks.map((p) => ({ ...p, role: null }));
}

export const ROLES = {
  best: L('Sua melhor escolha', 'Your best pick'),
  also: L('Também combina', 'Also a fit'),
  colors: L('Mesma ideia, outras cores', 'Same idea, other colors'),
  bet: L('Aposta', 'Wild card'),
};

function withRoles(scored, P, cfg) {
  if (!scored.length) return [];
  const S = (x) => topKey(x.c[cfg.profile]?.s);
  const M = (x) => topKey(x.c[cfg.profile]?.m);
  const first = scored[0];
  const picks = [{ ...first, role: 'best' }];
  const used = new Set([first.c.slug]);
  const take = (pred, role) => {
    const x = scored.find((y) => !used.has(y.c.slug) && pred(y)) || scored.find((y) => !used.has(y.c.slug));
    if (x) { used.add(x.c.slug); picks.push({ ...x, role }); }
  };
  // 2 e 3: também combinam, mas com cor ou estratégia principal diferente da 1ª
  const differs = (y) => ident(y.c) !== ident(first.c) || S(y) !== S(first);
  take(differs, 'also');
  take((y) => differs(y) && (ident(y.c) !== ident(picks[1]?.c) || S(y) !== S(picks[1])), 'also');
  // 4: a mesma ideia em outras cores
  take((y) => S(y) === S(first) && ident(y.c) !== ident(first.c) && !picks.some((p) => ident(p.c) === ident(y.c)), 'colors');
  // 5: aposta — boa nota na estratégia, mas motor diferente ou menos conhecido
  const medianDecks = [...scored.slice(0, 30)].map((x) => x.c.decks ?? 0).sort((a, b) => a - b)[15] ?? 0;
  const sBest = first.parts.s ?? 0;
  take((y) => (y.parts.s ?? 0) >= 0.8 * sBest && (M(y) !== M(first) || (y.c.decks ?? 0) < medianDecks), 'bet');
  return picks;
}

// ── Motivos e ponto de atenção ────────────────────────────────────────────

const listPT = (arr) => (arr.length <= 1 ? arr.join('') : `${arr.slice(0, -1).join(', ')} ${L('e', 'and')} ${arr.at(-1)}`);
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

export function reasons(c, P, price, cfg = CONFIG) {
  const prof = c[cfg.profile] || {};
  const out = [];
  const best = (g, labels, min) => {
    const e = Object.entries(prof[g] || {}).map(([k, v]) => [k, v * Math.max(0, P[g][k] || 0)]).sort((a, b) => b[1] - a[1])[0];
    return e && e[1] >= min ? labels[e[0]] : null;
  };
  const st = best('s', STRATEGY_LABEL, 0.15);
  if (st) out.push(L(`Vence com ${lower(st)}`, `Win plan: ${lower(st)}`));
  const mo = best('m', MOTOR_LABEL, 0.15);
  if (mo) out.push(L(`Ganha força com ${lower(mo)}`, `Powered by ${lower(mo)}`));
  const tb = best('t', TABLE_LABEL, 0.2);
  if (tb && out.length < 2) out.push(L(`Estilo de mesa: ${lower(tb)}`, `Table style: ${lower(tb)}`));
  const want = (P.colors || []).filter((x) => x !== 'C');
  if (!c.colors.length && P.colors?.includes('C')) out.push(L('É incolor, como você pediu', "It's colorless, as you asked"));
  else if (want.length) out.push(L(`Joga com ${listPT(want.map((x) => COLORS[x].name.toLowerCase()))}, como você pediu`, `Plays ${listPT(want.map((x) => COLORS[x].name.toLowerCase()))}, as you asked`));
  else if (!P.colors && c.colors.length) out.push(`${L('Cores sugeridas pelo seu estilo', 'Colors suggested by your style')}: ${listPT(c.colors.map((x) => COLORS[x].name.toLowerCase()))}`);
  if (P.tribe && (c.tr?.[P.tribe] || 0) >= 0.5) out.push(L(`Deck de ${TRIBES[P.tribe][1]}`, `${TRIBES[P.tribe][1]} deck`));
  if (Number.isFinite(P.budget?.[1]) && price <= P.budget[1]) out.push(L('Cabe no seu orçamento', 'Fits your budget'));
  if (c.universe === 'avatar') out.push(L('Do universo de Avatar', 'From the Avatar universe'));
  if (c.universe === 'final-fantasy') out.push(L('Do universo de Final Fantasy', 'From the Final Fantasy universe'));
  return out.slice(0, 4);
}

export function attention(c, P, price, cfg = CONFIG) {
  if (Number.isFinite(P.budget?.[1]) && price > P.budget[1]) return L('Ficou um pouco acima do orçamento', 'A bit over your budget');
  if (c.complexity > P.complexity) return L('Mais complexo do que o limite que você deu', 'More complex than the limit you set');
  if ((c[cfg.profile]?.s?.combo || 0) >= 0.6) return L('Precisa de muitas peças juntas para funcionar', 'Needs many pieces together to work');
  if (c.complexity >= 4) return L('Exige bastante decisão por turno', 'Asks for lots of decisions each turn');
  if ((c[cfg.profile]?.s?.control || 0) >= 0.7) return L('Trava a mesa: nem todo grupo gosta', 'Locks the table: not every group enjoys that');
  return null;
}

// ── Perfil em linguagem de jogador ────────────────────────────────────────

const TABLE_PERSONA = { aggro: L('Agressivo', 'Aggressive player'), engine: L('Construtor de motor', 'Engine builder'), reactive: L('Jogador reativo', 'Reactive player'), politics: L('Político da mesa', 'Table politician') };
export function profileSentence(P) {
  const parts = [];
  const tk = topKey(Object.fromEntries(Object.entries(P.t).filter(([, v]) => v > 0)));
  parts.push(tk ? TABLE_PERSONA[tk] : L('Jogador versátil', 'Versatile player'));
  const sk = Object.entries(P.s).filter(([, v]) => v > 0.15).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => lower(STRATEGY_LABEL[k]));
  if (sk.length) parts.push(L(`gosta de vencer com ${listPT(sk)}`, `likes winning with ${listPT(sk)}`));
  const no = Object.entries(P.s).filter(([, v]) => v < -0.2).sort((a, b) => a[1] - b[1]).slice(0, 1).map(([k]) => lower(STRATEGY_LABEL[k]));
  if (no.length) parts.push(L(`foge de ${no[0]}`, `avoids ${no[0]}`));
  const want = (P.colors || []).filter((x) => x !== 'C').map((x) => COLORS[x].name.toLowerCase());
  if (want.length) parts.push(L(`prefere ${listPT(want)}`, `prefers ${listPT(want)}`));
  else if (P.colors?.includes('C')) parts.push(L('prefere incolor', 'prefers colorless'));
  return parts.join(', ');
}

// Cores para a barra de cores: as escolhidas, ou o palpite
export function colorShare(P) {
  const src = P.colors ? Object.fromEntries(P.colors.map((c) => [c, 1])) : colorHint(P);
  const t = sum(Object.values(src)) || 1;
  return Object.fromEntries(Object.keys(COLORS).map((k) => [k, (src[k] || 0) / t]));
}

// ── Atualizações (isso ou aquilo, 👍/👎, refino) ──────────────────────────

const avgProfile = (list, cfg) => {
  const o = { s: {}, m: {}, t: {} };
  for (const c of list) for (const g of GROUPS) for (const [k, v] of Object.entries(c[cfg.profile]?.[g] || {})) o[g][k] = (o[g][k] || 0) + v / list.length;
  return o;
};

// Escolheu A em vez de B: p += 0.3 × (A − B)
export function preferOver(P, a, b, cfg = CONFIG, rate = 0.3) {
  const A = a[cfg.profile] || {}, B = (b?.[cfg.profile] ? b[cfg.profile] : b) || {};
  const out = { ...P };
  for (const g of GROUPS) {
    out[g] = { ...P[g] };
    for (const k of new Set([...Object.keys(A[g] || {}), ...Object.keys(B[g] || {})])) {
      const v = clamp((out[g][k] || 0) + rate * ((A[g]?.[k] || 0) - (B[g]?.[k] || 0)));
      if (Math.abs(v) >= 0.01) out[g][k] = Math.round(v * 100) / 100; else delete out[g][k];
    }
  }
  return out;
}
// "Nenhum dos dois": nas dimensões em que os dois são fortes, p −= 0.2 × média
export function rejectBoth(P, a, b, cfg = CONFIG) {
  const A = a[cfg.profile] || {}, B = b[cfg.profile] || {};
  const out = { ...P };
  for (const g of GROUPS) {
    out[g] = { ...P[g] };
    for (const k of Object.keys(A[g] || {})) if ((A[g][k] || 0) >= 0.5 && (B[g]?.[k] || 0) >= 0.5) out[g][k] = clamp((out[g][k] || 0) - 0.2 * (A[g][k] + B[g][k]) / 2);
  }
  return out;
}
// 👍 / 👎 num comandante do resultado: a mesma atualização, em relação à média dos outros
export function thumb(P, c, others, up, cfg = CONFIG) {
  const avg = avgProfile(others, cfg);
  const next = up ? preferOver(P, c, avg, cfg) : preferOver(P, { [cfg.profile]: avg }, c[cfg.profile], cfg);
  return up ? next : { ...next, exclude: [...(P.exclude || []), c.slug] };
}

export const REFINE = {
  aggro: { label: L('Mais agressivo', 'More aggressive'), apply: (P) => ({ ...P, t: { ...P.t, aggro: clamp((P.t.aggro || 0) + 0.4), engine: clamp((P.t.engine || 0) - 0.2) } }) },
  simple: { label: L('Mais simples', 'Simpler'), apply: (P) => ({ ...P, complexity: Math.max(1, Math.min(P.complexity, 4) - 1) }) },
  cheap: { label: L('Mais barato', 'Cheaper'), apply: (P, ctx) => ({ ...P, budget: [0, Math.max(80, Math.round(((Number.isFinite(P.budget[1]) ? P.budget[1] : ctx.avgPrice) * 0.6) / 10) * 10)] }) },
  colors: { label: L('Outras cores', 'Other colors'), apply: (P, ctx) => ({ ...P, colors: null, colorCount: P.colorCount, exclude: [...(P.exclude || []), ...ctx.picks.map((p) => p.c.slug)], avoidColors: [...new Set([...(P.avoidColors || []), ...ctx.picks.map((p) => ident(p.c))])] }) },
};

// Tipos de criatura com comandantes suficientes para virar filtro
export function tribeChoices(index, min = 8) {
  const counts = {};
  for (const c of index) for (const [t, w] of Object.entries(c.tr || {})) if (w >= 0.5 && (c.decks ?? 0) >= CONFIG.minDecks) counts[t] = (counts[t] || 0) + 1;
  return Object.entries(counts).filter(([t, n]) => n >= min && TRIBES[t]).sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ id: t, label: TRIBES[t][1], n }));
}

// ── Links compartilháveis ─────────────────────────────────────────────────

export const encodeAnswers = (a) => btoa(unescape(encodeURIComponent(JSON.stringify(a)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function decodeAnswers(s) {
  try { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); } catch { return null; }
}
// Infinity não passa pelo JSON
export const packProfile = (P) => ({ ...P, budget: [P.budget[0], Number.isFinite(P.budget[1]) ? P.budget[1] : null] });
export const unpackProfile = (P) => ({ ...emptyProfile(), ...P, budget: [P.budget?.[0] || 0, P.budget?.[1] ?? Infinity] });
