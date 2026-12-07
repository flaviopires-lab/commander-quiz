// Perfil dos comandantes para o motor novo (fases 1 e 2 da proposta).
// Usado pelo passo 8 (data/commanders.json) e pelos scripts de avaliação.
import { STRATEGIES_V2, MOTORS_V2, TABLE_V2, TRIBES, TRIBE_PLURAL } from './taxonomy.mjs';

const round = (x) => Math.round(x * 100) / 100;
export const DIMS = { s: STRATEGIES_V2, m: MOTORS_V2, t: TABLE_V2 };

// Tipo de criatura pelo texto: só padrões que indicam sinergia ("Elves you control", "other Goblin",
// "Dragon spells", "create ... Zombie"). "non-Human" e "target Dragon" não contam.
export function tribeFromText(text) {
  const out = {};
  for (const [slug, [, , word]] of Object.entries(TRIBES)) {
    const forms = [word, word + 's', TRIBE_PLURAL[word]].filter(Boolean).join('|');
    const T = `(?<!non-)\\b(?:${forms})\\b`;
    const pats = [
      `${T}(?: creatures?| permanents?| cards?)? you control`,
      `\\b(?:other|another|each other) (?:\\S+ )?(?:${forms})\\b`,
      `${T} (?:spells?|creature spells?)`,
      `\\bcreate[^.]*${T}`,
      `\\bfor each ${T}`,
    ];
    if (pats.some((p) => new RegExp(p).test(text))) out[slug] = 1;
  }
  return out;
}

// Pesos dos tipos: tag do EDHREC (relativa à tag principal, como antes) ou texto com sinergia (mínimo 0.6)
export function tribes(tags, text) {
  const maxT = Math.max(1, ...tags.map((t) => t.count));
  const fromText = tribeFromText(text);
  const out = {};
  for (const slug of Object.keys(TRIBES)) {
    let w = (tags.find((t) => t.slug === slug)?.count || 0) / maxT;
    if (fromText[slug]) w = Math.max(w, 0.6);
    if (w >= 0.15) out[slug] = round(w);
  }
  return out;
}

// Fase 1: mesma conta de antes (relativa à tag principal, maior peso da dimensão), com a taxonomia limpa
export function dimsMax(tags) {
  const maxT = Math.max(1, ...tags.map((t) => t.count));
  const w = Object.fromEntries(tags.map((t) => [t.slug, t.count / maxT]));
  const out = {};
  for (const [d, dims] of Object.entries(DIMS)) {
    out[d] = {};
    for (const [k, list] of Object.entries(dims)) {
      const v = Math.max(0, ...list.map((t) => w[t] || 0));
      if (v >= 0.05) out[d][k] = round(v);
    }
  }
  return out;
}

// Fase 2. pages = [{ tags, decks }] de todos os comandantes (para a raridade e a escala).
// participação = decks com a tag / (decks + 50); peso = participação × raridade;
// dimensão = 1 − Π(1 − peso) ("OU" entre as tags); escala global por dimensão.
export function dimsShareFactory(pages, { shrink = 50, presence = 0.02, scaleQ = 0.95 } = {}) {
  const N = pages.length;
  // raridade: em quantos comandantes a tag é uma parte real dos decks (≥ 2% deles).
  // Contar qualquer presença não serve: quase todo comandante tem quase toda tag com poucos decks.
  const df = {};
  for (const p of pages) for (const t of p.tags) if (t.count / Math.max(1, p.decks) >= presence) df[t.slug] = (df[t.slug] || 0) + 1;
  const rarity = (slug) => Math.log(N / Math.max(1, df[slug] || 1));
  const raw = (p) => {
    const share = Object.fromEntries(p.tags.map((t) => [t.slug, (t.count / (p.decks + shrink)) * rarity(t.slug)]));
    const out = {};
    for (const [d, dims] of Object.entries(DIMS)) {
      out[d] = {};
      for (const [k, list] of Object.entries(dims)) out[d][k] = 1 - list.reduce((acc, t) => acc * (1 - Math.min(0.95, share[t] || 0)), 1);
    }
    return out;
  };
  // escala global (e não por comandante): o percentil 95 de cada dimensão vira 1.
  // Normalizar por comandante desfaria o encolhimento acima: todo comandante voltaria a ter um 1.0.
  const all = pages.map(raw);
  const scale = {};
  for (const [d, dims] of Object.entries(DIMS)) {
    scale[d] = {};
    for (const k of Object.keys(dims)) {
      const vals = all.map((x) => x[d][k]).filter((v) => v > 0).sort((a, b) => a - b);
      scale[d][k] = vals[Math.floor(scaleQ * (vals.length - 1))] || 1;
    }
  }
  return (p) => {
    const r = raw(p), out = {};
    for (const d of Object.keys(DIMS)) {
      out[d] = {};
      for (const [k, v] of Object.entries(r[d])) { const x = Math.min(1, v / scale[d][k]); if (x >= 0.03) out[d][k] = round(x); }
    }
    return out;
  };
}
