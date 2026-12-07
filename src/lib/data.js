// Carregamento dos dados estáticos, câmbio e preços ao vivo (Scryfall).
import { EN } from './i18n.js';
const BASE = `${import.meta.env.BASE_URL}data`;
let indexPromise;
// Em inglês, os textos gerados em inglês (summaryEn, about.en) substituem os em português
const enIndex = (list) => (EN ? list.map((c) => (c.summaryEn ? { ...c, summary: c.summaryEn } : c)) : list);
const enDetail = (d) => {
  if (!EN || !d) return d;
  const { en, ability, ...about } = d.about || {};
  return { ...d, about: { ...about, ...en } }; // a explicação da habilidade só existe em português: em inglês mostra o texto da carta
};
export const loadIndex = () => (indexPromise ||= fetch(`${BASE}/commanders.json`).then((r) => r.json()).then(enIndex));
const detailCache = new Map();
export function loadDetail(slug) {
  if (!detailCache.has(slug)) detailCache.set(slug, fetch(`${BASE}/commanders/${slug}.json`).then((r) => (r.ok ? r.json() : null)).then(enDetail));
  return detailCache.get(slug);
}

const store = {
  get(k) { try { const v = JSON.parse(localStorage.getItem(k)); return v && (!v.exp || v.exp > Date.now()) ? v.val : null; } catch { return null; } },
  set(k, val, ttlMs) { try { localStorage.setItem(k, JSON.stringify({ val, exp: ttlMs ? Date.now() + ttlMs : 0 })); } catch {} },
};
export { store };

const FALLBACK_RATE = 5.4;
let ratePromise;
export function loadRate() {
  return (ratePromise ||= (async () => {
    const cached = store.get('qc.rate');
    if (cached) return cached;
    try {
      const r = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL');
      const d = await r.json();
      const v = { value: parseFloat(d.USDBRL.bid), live: true };
      store.set('qc.rate', v, 12 * 3600e3);
      return v;
    } catch {
      return { value: FALLBACK_RATE, live: false };
    }
  })());
}

// Fila educada para a API da Scryfall (máx. ~2 req/s nas rotas de busca)
let last = 0;
async function scry(url, opts) {
  const wait = last + 550 - Date.now();
  last = Math.max(Date.now(), last + 550);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  const r = await fetch(url, { ...opts, headers: { Accept: 'application/json', ...(opts?.body ? { 'Content-Type': 'application/json' } : {}) } });
  return r.json();
}
export { scry };

// Preço ao vivo de uma lista de cartas (por nome), com cache de 1 dia
export async function livePrices(names, cacheKey) {
  const cached = cacheKey && store.get(cacheKey);
  if (cached) return cached;
  const prices = {};
  for (let i = 0; i < names.length; i += 75) {
    const chunk = names.slice(i, i + 75).map((name) => ({ name }));
    const d = await scry('https://api.scryfall.com/cards/collection', { method: 'POST', body: JSON.stringify({ identifiers: chunk }) });
    for (const c of d.data || []) {
      const p = parseFloat(c.prices?.usd ?? c.prices?.usd_foil ?? '');
      const name = c.name;
      if (Number.isFinite(p)) { prices[name] = p; prices[name.split(' // ')[0]] = p; }
    }
  }
  if (cacheKey) store.set(cacheKey, prices, 24 * 3600e3);
  return prices;
}

export const cardImg = (id, size = 'normal') => id ? `https://cards.scryfall.io/${size}/front/${id[0]}/${id[1]}/${id}.jpg` : null;
// Preço: em reais no site em português, em dólares no site em inglês
export const brl = (usd, rate) => usd == null ? '—' : EN
  ? usd.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
  : (usd * rate).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
// Loja para ver o preço: LigaMagic no Brasil, TCGplayer em inglês
export const ligaMagic = (name) => EN
  ? `https://www.tcgplayer.com/search/magic/product?productLineName=magic&q=${encodeURIComponent(name.split(' // ')[0])}`
  : `https://www.ligamagic.com.br/?view=cards/card&card=${encodeURIComponent(name.split(' // ')[0])}`;
export const storeName = EN ? 'TCGplayer' : 'LigaMagic';
