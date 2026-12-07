// Utilitários compartilhados do pipeline de dados: fetch com cache em disco e ritmo educado por host.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CACHE = path.join(ROOT, '.cache');
export const DATA = path.join(ROOT, 'data');
fs.mkdirSync(path.join(CACHE, 'http'), { recursive: true });
fs.mkdirSync(DATA, { recursive: true });

const HEADERS = { 'User-Agent': 'quiz-commander/0.1 (projeto pessoal, sem fins lucrativos)', Accept: 'application/json' };
// Intervalo mínimo entre requisições por host (ms)
const PACE = { 'json.edhrec.com': 700, 'backend.commanderspellbook.com': 1500, 'api.scryfall.com': 120 };
const last = {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function getJSON(url, { maxAgeDays = 365 } = {}) {
  const key = crypto.createHash('sha1').update(url).digest('hex');
  const file = path.join(CACHE, 'http', key + '.json');
  if (fs.existsSync(file)) {
    const age = (Date.now() - fs.statSync(file).mtimeMs) / 864e5;
    if (age < maxAgeDays) {
      const c = JSON.parse(fs.readFileSync(file, 'utf8'));
      return c.status === 200 ? c.body : null;
    }
  }
  const host = new URL(url).host;
  const wait = (last[host] || 0) + (PACE[host] || 300) - Date.now();
  if (wait > 0) await sleep(wait);
  last[host] = Date.now();
  let res;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
      if (res.status === 429 || res.status >= 500) { await sleep(2000 * (attempt + 1)); continue; }
      break;
    } catch (e) { await sleep(2000 * (attempt + 1)); }
  }
  const status = res ? res.status : 0;
  let body = null;
  if (status === 200) body = await res.json();
  if (status === 200 || status === 404) fs.writeFileSync(file, JSON.stringify({ url, status, body }));
  return body;
}

// Lê o arquivo diário "oracle cards" da Scryfall (uma carta por oracle id).
export async function loadOracle() {
  const gz = path.join(CACHE, 'oracle-cards.jsonl.gz');
  const fresh = fs.existsSync(gz) && (Date.now() - fs.statSync(gz).mtimeMs) / 864e5 < 7;
  if (!fresh) {
    const meta = await getJSON('https://api.scryfall.com/bulk-data/oracle-cards', { maxAgeDays: 0 });
    console.log('Baixando', meta.jsonl_download_uri);
    const r = await fetch(meta.jsonl_download_uri, { headers: HEADERS });
    fs.writeFileSync(gz, Buffer.from(await r.arrayBuffer()));
  }
  const lines = zlib.gunzipSync(fs.readFileSync(gz)).toString('utf8').split('\n');
  const cards = [];
  for (const l of lines) if (l.trim()) cards.push(JSON.parse(l));
  return cards;
}

export function edhrecSlug(name) {
  const front = name.split(' // ')[0];
  return front.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/['’,.!?"]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export const readJSON = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
export const writeJSON = (f, d) => fs.writeFileSync(f, JSON.stringify(d, null, 1));
