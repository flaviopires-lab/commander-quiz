// Passo 3: transforma os dados brutos em arquivos prontos para o site.
//  data/commanders.json        → índice leve usado pelo quiz (vetores, preço, imagem)
//  data/commanders/<slug>.json → detalhe aberto no resultado (lista barata, curva, melhorias, combos)
import fs from 'node:fs';
import path from 'node:path';
import { getJSON, readJSON, writeJSON, loadOracle, DATA } from './lib.mjs';
import { urls } from './02-fetch.mjs';
import { STRATEGIES, MOTORS, TABLE, TRIBES } from './taxonomy.mjs';

const list = readJSON(path.join(DATA, 'curation.json'));
const oracle = await loadOracle();
const byName = new Map();
for (const c of oracle) {
  if (c.layout === 'token' || c.set_type === 'token') continue;
  byName.set(c.name, c);
  if (c.name.includes(' // ')) byName.set(c.name.split(' // ')[0], c);
}
const byId = new Map(oracle.map((c) => [c.oracle_id, c]));

const usd = (c) => {
  const p = c?.prices || {};
  const v = parseFloat(p.usd ?? p.usd_foil ?? p.usd_etched ?? '');
  return Number.isFinite(v) ? v : null;
};
const img = (c) => {
  const i = c.image_uris || c.card_faces?.[0]?.image_uris || {};
  return { normal: i.normal || null, art: i.art_crop || null, small: i.small || null };
};
const oracleText = (c) => c.oracle_text ?? (c.card_faces || []).map((f) => `${f.name}: ${f.oracle_text}`).join('\n\n');
const round = (x) => Math.round(x * 100) / 100;
const BASICS = new Set(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Wastes', 'Snow-Covered Plains', 'Snow-Covered Island', 'Snow-Covered Swamp', 'Snow-Covered Mountain', 'Snow-Covered Forest']);
const CAT_PT = { Creature: 'Criaturas', Instant: 'Mágicas instantâneas', Sorcery: 'Feitiços', Artifact: 'Artefatos', Enchantment: 'Encantamentos', Planeswalker: 'Planeswalkers', Battle: 'Batalhas', Land: 'Terrenos' };

function scoreDims(dims, tagW) {
  const out = {};
  for (const [k, d] of Object.entries(dims)) {
    const w = Math.max(0, ...d.tags.map((t) => tagW[t] || 0));
    if (w >= 0.05) out[k] = round(w);
  }
  return out;
}

// Pontuação bruta de complexidade; depois vira 1-4 por percentil
function complexityRaw(card, tagW, ncolors) {
  const words = oracleText(card).split(/\s+/).length;
  return words / 40 + ncolors * 0.35 + (card.card_faces?.length > 1 ? 0.8 : 0)
    + (tagW.combo || 0) * 0.8 + (tagW.storm || 0) + (tagW.stax || 0) * 0.8 + (tagW.spellslinger || 0) * 0.4;
}

const index = [];
const problems = [];
fs.mkdirSync(path.join(DATA, 'commanders'), { recursive: true });

for (const cur of list) {
  const card = byId.get(cur.oracle_id);
  const u = urls(cur);
  const page = await getJSON(u.page);
  if (!page || !card) { problems.push(`${cur.name}: sem página no EDHREC`); continue; }
  let deck = null;
  for (const b of u.budget) { const d = await getJSON(b); if (d?.deck?.cards) { deck = d; break; } }
  const combosRaw = await getJSON(u.combos);

  // Tags → pesos normalizados pelo maior
  const tags = page.panels?.taglinks || [];
  const maxT = Math.max(1, ...tags.map((t) => t.count));
  const tagW = Object.fromEntries(tags.map((t) => [t.slug, t.count / maxT]));
  const strategies = scoreDims(STRATEGIES, tagW);
  if (/win the game/i.test(oracleText(card))) strategies.altwin = 1;
  const motors = scoreDims(MOTORS, tagW);
  const table = scoreDims(TABLE, tagW);
  const tribes = {};
  for (const [slug, [, , word]] of Object.entries(TRIBES)) {
    let w = tagW[slug] || 0;
    if (new RegExp(`\\b${word}s?\\b`).test(oracleText(card))) w = Math.max(w, 0.6);
    if (w >= 0.15) tribes[slug] = round(w);
  }

  // Lista barata: preço, curva e tipos
  const budgetCards = [];
  let total = 0, priced = 0;
  const curve = [0, 0, 0, 0, 0, 0, 0, 0]; // 0..6, 7+
  const typeCounts = {};
  if (deck) {
    for (const [cat, entries] of Object.entries(deck.deck.cards)) {
      for (const [name, qty] of entries) {
        const c = byName.get(name);
        const p = BASICS.has(name) ? 0 : usd(c);
        if (p != null) { total += p * qty; priced++; }
        typeCounts[CAT_PT[cat] || cat] = (typeCounts[CAT_PT[cat] || cat] || 0) + qty;
        if (cat !== 'Land' && c && !/Land/.test(c.type_line?.split(' // ')[0] || '')) curve[Math.min(7, Math.round(c.cmc))] += qty;
        budgetCards.push({ name, qty, cat: CAT_PT[cat] || cat, cmc: c?.cmc ?? null, usd: p, id: c?.id || null });
      }
    }
  } else problems.push(`${cur.name}: sem lista média barata`);

  // Melhorias: alta sinergia/inclusão no EDHREC e fora da lista barata
  const inBudget = new Set(budgetCards.map((b) => b.name));
  const seen = new Set();
  const upgrades = [];
  for (const l of page.container?.json_dict?.cardlists || []) {
    if (['newcards'].includes(l.tag)) continue;
    for (const v of l.cardviews || []) {
      if (seen.has(v.name) || inBudget.has(v.name) || BASICS.has(v.name)) continue;
      seen.add(v.name);
      const c = byName.get(v.name);
      if (!c) continue;
      const inclusion = v.potential_decks ? v.num_decks / v.potential_decks : 0;
      upgrades.push({ name: v.name, id: c.id, usd: usd(c), cmc: c.cmc, type: c.type_line, synergy: round(v.synergy || 0), inclusion: round(inclusion),
        gameChanger: !!c.game_changer, list: l.header, score: (v.synergy || 0) * 0.6 + inclusion * 0.4 });
    }
  }
  upgrades.sort((a, b) => b.score - a.score);
  const topUpgrades = [];
  let lands = 0;
  for (const up of upgrades) {
    if (/Land/.test(up.type)) { if (lands >= 1) continue; lands++; }
    topUpgrades.push(up); if (topUpgrades.length === 8) break;
  }

  const ci = card.color_identity;
  const combos = (combosRaw?.results || [])
    .filter((r) => r.identity.split('').every((x) => x === 'C' || ci.includes(x)))
    .map((r) => ({ cards: r.uses.map((x) => x.card.name), results: r.produces.slice(0, 3).map((p) => p.feature.name), id: r.id }));

  const entry = {
    name: card.name, slug: cur.slug, colors: ci, universe: cur.universe, popularity: cur.popularity,
    type: card.type_line, cmc: card.cmc, img: img(card), complexity: complexityRaw(card, tagW, ci.length),
    salt: page.card?.salt ? round(page.card.salt) : null,
    budgetUSD: deck ? Math.round(total) : null, strategies, motors, table, tribes,
    topTags: tags.slice(0, 6).map((t) => t.value),
  };
  index.push(entry);
  writeJSON(path.join(DATA, 'commanders', `${cur.slug}.json`), {
    ...entry, oracle: oracleText(card), manaCost: card.mana_cost || card.card_faces?.[0]?.mana_cost || '',
    scryfall: card.scryfall_uri, edhrec: `https://edhrec.com/commanders/${cur.slug}`,
    decksOnEdhrec: page.card?.num_decks ?? null, similar: page.similar || [],
    budget: { cards: budgetCards, curve, typeCounts, usd: deck ? Math.round(total) : null, priced },
    upgrades: topUpgrades.map(({ score, ...u }) => u), combos,
  });
}

const raws = index.map((e) => e.complexity).sort((a, b) => a - b);
const q = (f) => raws[Math.floor(f * (raws.length - 1))];
// 4 graus: 35% / 30% / 22% / 13%
const [q1, q2, q3] = [q(0.35), q(0.65), q(0.87)];
for (const e of index) {
  e.complexity = e.complexity <= q1 ? 1 : e.complexity <= q2 ? 2 : e.complexity <= q3 ? 3 : 4;
  const f = path.join(DATA, 'commanders', `${e.slug}.json`);
  const det = readJSON(f); det.complexity = e.complexity; writeJSON(f, det);
}
writeJSON(path.join(DATA, 'commanders.json'), index);
console.log('Comandantes no índice:', index.length);
console.log('Problemas:', problems.length); problems.forEach((p) => console.log(' -', p));
