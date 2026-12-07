// Passo 4: encontra as versões mais bonitas (sem borda, full art, showcase, arte estendida) de cada comandante
// e adiciona ao índice e ao detalhe. Usa o arquivo "default cards" da Scryfall (todas as impressões).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { readJSON, writeJSON, DATA, CACHE } from './lib.mjs';

const gz = path.join(CACHE, 'default-cards.jsonl.gz');
if (!fs.existsSync(gz)) {
  const meta = await (await fetch('https://api.scryfall.com/bulk-data/default-cards', { headers: { 'User-Agent': 'quiz-commander/0.1', Accept: 'application/json' } })).json();
  fs.writeFileSync(gz, Buffer.from(await (await fetch(meta.jsonl_download_uri)).arrayBuffer()));
}

const index = readJSON(path.join(DATA, 'commanders.json'));
const curation = readJSON(path.join(DATA, 'curation.json'));
const oidBySlug = Object.fromEntries(curation.map((c) => [c.slug, c.oracle_id]));
const wanted = new Map(index.map((e) => [oidBySlug[e.slug], e.slug]));
const prints = new Map();

const KIND = [
  ['borderless', 'Sem borda', (c) => c.border_color === 'borderless'],
  ['fullart', 'Full art', (c) => c.full_art],
  ['showcase', 'Showcase', (c) => (c.frame_effects || []).includes('showcase')],
  ['extended', 'Arte estendida', (c) => (c.frame_effects || []).includes('extendedart')],
  ['retro', 'Moldura retrô', (c) => c.frame === '1997' || c.frame === '1993'],
  ['normal', 'Padrão', () => true],
];

const rl = readline.createInterface({ input: fs.createReadStream(gz).pipe(zlib.createGunzip()), crlfDelay: Infinity });
for await (const line of rl) {
  if (!line.trim()) continue;
  const m = line.match(/"oracle_id":"([^"]+)"/);
  if (!m || !wanted.has(m[1])) continue;
  const c = JSON.parse(line);
  if (c.digital || c.oversized || c.lang !== 'en' || c.image_status === 'missing' || c.image_status === 'placeholder') continue;
  const faces = c.image_uris ? [c.image_uris] : (c.card_faces || []).map((f) => f.image_uris).filter(Boolean);
  if (!faces.length) continue;
  const [kind, label] = KIND.find(([, , test]) => test(c));
  const p = parseFloat(c.prices?.usd ?? c.prices?.usd_foil ?? '');
  const list = prints.get(c.oracle_id) || [];
  list.push({
    kind, label, set: c.set_name, setCode: c.set, released: c.released_at, artist: c.artist || null,
    illustration: c.illustration_id || c.card_faces?.[0]?.illustration_id || c.id,
    usd: Number.isFinite(p) ? p : null, promo: !!c.promo, scryfall: c.scryfall_uri,
    img: faces.map((f) => ({ normal: f.normal, large: f.large, png: f.png, art: f.art_crop, border: f.border_crop })),
  });
  prints.set(c.oracle_id, list);
}

const RANK = { borderless: 0, fullart: 0, showcase: 1, extended: 2, retro: 3, normal: 4 };
let withSpecial = 0;
for (const e of index) {
  const list = (prints.get(oidBySlug[e.slug]) || []).sort((a, b) =>
    RANK[a.kind] - RANK[b.kind] || (a.promo - b.promo) || b.released.localeCompare(a.released));
  // uma versão por (arte, tipo de moldura), no máximo 10
  const seen = new Set(), variants = [];
  for (const v of list) {
    const k = v.illustration + v.kind;
    if (seen.has(k)) continue;
    seen.add(k); variants.push(v);
    if (variants.length === 10) break;
  }
  const featured = variants.find((v) => v.kind !== 'normal' && v.kind !== 'retro') || null;
  if (featured) withSpecial++;
  e.featured = featured ? { kind: featured.kind, label: featured.label, img: featured.img[0], set: featured.set, artist: featured.artist } : null;
  const f = path.join(DATA, 'commanders', `${e.slug}.json`);
  const det = readJSON(f);
  det.featured = e.featured;
  det.printings = variants;
  writeJSON(f, det);
}
writeJSON(path.join(DATA, 'commanders.json'), index);
console.log(`Comandantes com versão especial: ${withSpecial} de ${index.length}`);
