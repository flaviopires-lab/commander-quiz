// Passo 2: baixa (com cache) a página do EDHREC, a lista média barata e os combos de cada comandante.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { getJSON, readJSON, DATA } from './lib.mjs';

export const urls = (c) => ({
  page: `https://json.edhrec.com/pages/commanders/${c.slug}.json`,
  budget: [`https://json.edhrec.com/pages/average-decks/${c.slug}/core/budget.json`,
           `https://json.edhrec.com/pages/average-decks/${c.slug}/budget.json`,
           `https://json.edhrec.com/pages/average-decks/${c.slug}.json`],
  combos: `https://backend.commanderspellbook.com/variants/?q=${encodeURIComponent(`card="${c.name.split(' // ')[0]}"`)}&ordering=-popularity&limit=3`,
});

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const list = readJSON(path.join(DATA, 'curation.json'));
  let i = 0, missing = [];
  const only = process.argv[2]; // 'edhrec' ou 'combos' para rodar em paralelo
  for (const c of list) {
    const u = urls(c);
    if (only !== 'combos') {
      const page = await getJSON(u.page);
      if (!page) missing.push(c.name);
      for (const b of u.budget) { if (await getJSON(b)) break; }
    }
    if (only !== 'edhrec') await getJSON(u.combos);
    if (++i % 25 === 0) console.log(new Date().toISOString().slice(11, 19), only || 'tudo', i, '/', list.length);
  }
  console.log('FIM. Sem página no EDHREC:', missing.length, missing.join(' | '));
}
