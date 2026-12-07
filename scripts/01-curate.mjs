// Passo 1: escolhe cerca de 1.600 comandantes por grupo de cor, mais uma cota para tipos de criatura com poucas opções.
// Fontes: Scryfall (cartas, legalidade, set) + EDHREC (popularidade por grupo de cor).
import path from 'node:path';
import { loadOracle, getJSON, edhrecSlug, writeJSON, DATA } from './lib.mjs';

// Universos expandidos permitidos
const UNIVERSE = { fin: 'final-fantasy', fic: 'final-fantasy', fca: 'final-fantasy', tla: 'avatar', tle: 'avatar' };
// Outros universos expandidos (e Secret Lair, que mistura vários) ficam de fora
const BLOCKED_SETS = new Set(['ltr','ltc','who','pip','acr','40k','bot','rex','clu','sld','msh','msc','spm','spe','mar','lmar',
  'trk','trc','sds','tmt','tmc','hob','hoc','pw25','pmei','pza','pf24','pf25','slp','sch']);

// Quanto de cada grupo pode ir para FF/Avatar
const UB_SHARE = 8 / 30;
// Comandantes por grupo de cor
const PER_MONO = 80, PER_TWO = 70, PER_THREE = 60, PER_FOUR = 4, FOUR_FIVE = 40, COLORLESS = 40;
// Tipos de criatura com poucas opções: garante ao menos TRIBE_MIN comandantes que citam o tipo no texto
// (o mesmo critério que o passo 3 usa para marcar a tribo)
const TRIBE_FILL = { Samurai: 'samurai', Merfolk: 'merfolk', Hydra: 'hydras', Cleric: 'clerics', Soldier: 'soldiers', Knight: 'knights',
  Ninja: 'ninjas', Horror: 'horrors', Faerie: 'faeries', Sphinx: 'sphinxes', Druid: 'druids', Fox: 'foxes', Construct: 'constructs' };
const TRIBE_MIN = 8;

const COLOR_ORDER = 'WUBRG';
const key = (ci) => COLOR_ORDER.split('').filter((c) => ci.includes(c)).join('');
const GROUPS = [
  ['W','mono-white'],['U','mono-blue'],['B','mono-black'],['R','mono-red'],['G','mono-green'],
  ['WU','azorius'],['UB','dimir'],['BR','rakdos'],['RG','gruul'],['WG','selesnya'],['WB','orzhov'],['UR','izzet'],['BG','golgari'],['WR','boros'],['UG','simic'],
  ['WUB','esper'],['UBR','grixis'],['BRG','jund'],['WRG','naya'],['WUG','bant'],['WBG','abzan'],['WUR','jeskai'],['UBG','sultai'],['WBR','mardu'],['URG','temur'],
  ['WUBR','yore-tiller'],['UBRG','glint-eye'],['WBRG','dune-brood'],['WURG','ink-treader'],['WUBG','witch-maw'],['WUBRG','five-color'],
  ['','colorless'],
];

const text = (c) => [c.oracle_text || '', ...(c.card_faces || []).map((f) => f.oracle_text || '')].join('\n');
const typeLine = (c) => c.type_line || (c.card_faces || []).map((f) => f.type_line).join(' // ');
function isCommander(c) {
  if (c.legalities?.commander !== 'legal') return false;
  if (['funny', 'memorabilia', 'token', 'alchemy'].includes(c.set_type)) return false;
  const t = typeLine(c).split(' // ')[0];
  return (t.includes('Legendary') && t.includes('Creature')) || /can be your commander/.test(text(c));
}

const oracle = await loadOracle();
const pool = new Map();
for (const c of oracle) {
  if (!isCommander(c) || BLOCKED_SETS.has(c.set)) continue;
  pool.set(c.name, { c, universe: UNIVERSE[c.set] || 'magic', group: key(c.color_identity), pop: 0 });
}
console.log('Comandantes elegíveis:', pool.size);

// Popularidade: listas do EDHREC por grupo de cor (2 primeiras páginas)
for (const [, slug] of GROUPS) {
  const first = await getJSON(`https://json.edhrec.com/pages/commanders/${slug}.json`, { maxAgeDays: 30 });
  const lists = first?.container?.json_dict?.cardlists || [];
  let views = lists.flatMap((l) => l.cardviews);
  const more = lists[0]?.more;
  if (more) {
    const p2 = await getJSON(`https://json.edhrec.com/pages/${more}`, { maxAgeDays: 30 });
    views = views.concat(p2?.cardviews || []);
  }
  for (const v of views) {
    if (v.cards && v.cards.length > 1) continue; // pares de partner ficam de fora
    const e = pool.get(v.name) || [...pool.values()].find((p) => p.c.name.split(' // ')[0] === v.name);
    if (e) { e.pop = Math.max(e.pop, v.num_decks || 0); e.slug = v.sanitized; }
  }
}

const byPop = (a, b) => b.pop - a.pop || (a.c.edhrec_rank ?? 1e9) - (b.c.edhrec_rank ?? 1e9);
function pick(cands, n) {
  const ub = cands.filter((e) => e.universe !== 'magic').sort(byPop);
  const ff = ub.filter((e) => e.universe === 'final-fantasy'), av = ub.filter((e) => e.universe === 'avatar');
  const ubOrdered = []; // intercala FF e Avatar para os dois aparecerem
  while (ff.length || av.length) { if (ff.length) ubOrdered.push(ff.shift()); if (av.length) ubOrdered.push(av.shift()); }
  const magic = cands.filter((e) => e.universe === 'magic').sort(byPop);
  const ubCap = Math.round(n * UB_SHARE);
  const chosen = ubOrdered.slice(0, ubCap);
  chosen.push(...magic.slice(0, n - chosen.length));
  if (chosen.length < n) chosen.push(...ubOrdered.slice(ubCap, ubCap + n - chosen.length));
  return chosen;
}

const all = [...pool.values()];
const report = [];
const selected = [];
const take = (label, list, n) => { const s = pick(list, n); report.push([label, s.length, n, s.filter((e) => e.universe !== 'magic').length]); selected.push(...s); };

for (const [g, slug] of GROUPS) {
  if (g.length >= 4 || g === '') continue;
  take(slug, all.filter((e) => e.group === g), [0, PER_MONO, PER_TWO, PER_THREE][g.length]);
}
// 4+ cores: até PER_FOUR por combinação de 4 cores, o resto de 5 cores
{
  const four = GROUPS.filter(([g]) => g.length === 4).flatMap(([g]) => pick(all.filter((e) => e.group === g), PER_FOUR));
  const five = pick(all.filter((e) => e.group === 'WUBRG'), FOUR_FIVE - four.length);
  const s = [...four, ...five];
  report.push(['4-5 cores', s.length, FOUR_FIVE, s.filter((e) => e.universe !== 'magic').length]);
  selected.push(...s);
}
take('incolor', all.filter((e) => e.group === ''), COLORLESS);

// Cota de tipos de criatura. Fontes: os "Top Commanders" da tag da tribo no EDHREC e, de reserva,
// comandantes que citam o tipo no texto (o mesmo critério que o passo 3 usa para marcar a tribo).
{
  const mentions = (e, word) => new RegExp(`\\b${word}s?\\b`).test(text(e.c));
  const find = (name) => pool.get(name) || [...pool.values()].find((p) => p.c.name.split(' // ')[0] === name);
  for (const [word, slug] of Object.entries(TRIBE_FILL)) {
    const tag = await getJSON(`https://json.edhrec.com/pages/tags/${slug}.json`, { maxAgeDays: 30 });
    const tagDecks = new Map();
    for (const l of tag?.container?.json_dict?.cardlists || []) {
      if (!/commanders/i.test(l.header)) continue;
      for (const v of l.cardviews) {
        if (v.cards && v.cards.length > 1) continue;
        const e = find(v.name);
        if (e) { tagDecks.set(e, Math.max(tagDecks.get(e) || 0, v.num_decks || 0)); e.slug ||= v.sanitized; }
      }
    }
    // a tag só conta quando é uma parte real dos decks do comandante (Atraxa aparece em Hidras com 16 de milhares)
    const tagged = (e) => (tagDecks.get(e) || 0) >= Math.max(5, 0.15 * e.pop);
    const isTribe = (e) => tagged(e) || mentions(e, word);
    const have = selected.filter(isTribe).length;
    const fromTag = [...tagDecks.entries()].filter(([e]) => !selected.includes(e) && tagged(e)).sort((a, b) => b[1] - a[1]).map(([e]) => e);
    const fromText = all.filter((e) => !selected.includes(e) && !tagged(e) && e.pop > 0 && mentions(e, word)).sort(byPop);
    const extra = [...fromTag, ...fromText].slice(0, Math.max(0, TRIBE_MIN - have));
    selected.push(...extra);
    report.push([`tipo: ${slug}`, have + extra.length, TRIBE_MIN, extra.length]);
    console.log(slug + ':', selected.filter(isTribe).map((e) => e.c.name.split(',')[0]).join(' · '));
  }
}

const out = selected.map((e) => ({
  name: e.c.name, slug: e.slug || edhrecSlug(e.c.name), oracle_id: e.c.oracle_id, scryfall_id: e.c.id,
  group: e.group || 'C', universe: e.universe, popularity: e.pop, edhrec_rank: e.c.edhrec_rank ?? null,
}));
writeJSON(path.join(DATA, 'curation.json'), out);
console.table(report.map(([g, got, want, ub]) => ({ grupo: g, escolhidos: got, meta: want, 'FF/Avatar': ub })));
console.log('Total:', out.length, '| FF:', out.filter((o) => o.universe === 'final-fantasy').length, '| Avatar:', out.filter((o) => o.universe === 'avatar').length);
