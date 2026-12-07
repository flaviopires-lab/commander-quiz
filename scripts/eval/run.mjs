// Avaliação: roda todas as personas em cada motor e imprime as métricas.
// Uso: node scripts/eval/run.mjs [motores...]   (padrão: v1 f1 f2 f3)   --detalhe mostra o top 5 de cada persona
import { personas, run, index } from './common.mjs';

const args = process.argv.slice(2);
const detail = args.includes('--detalhe');
const engines = args.filter((a) => !a.startsWith('--'));
const list = engines.length ? engines : ['v1', 'f1', 'f2', 'f3'];
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const pct = (x) => `${Math.round(x * 100)}%`;

const rows = {};
for (const eng of list) {
  const ps = personas.filter((p) => eng !== 'f3' || p.respostas3);
  let hit5 = 0, hit20 = 0, forb = 0, div = 0, tribeBad = 0, tribeSlots = 0, colorMiss = 0, colorSlots = 0, inter = 0, swaps = 0, guesses = 0;
  const pops = [];
  for (const p of ps) {
    const r = run(eng, p);
    const names5 = r.top5.map((c) => c.name.split(' // ')[0]), names20 = r.top20.map((c) => c.name.split(' // ')[0]);
    if (p.esperados.some((e) => names5.includes(e))) hit5++;
    if (p.esperados.some((e) => names20.includes(e))) hit20++;
    forb += (p.proibidos || []).filter((e) => names5.includes(e)).length;
    div += new Set(r.top5.map((c) => c.colors.join(''))).size;
    pops.push(median(r.top5.map((c) => c.decks ?? 0)));
    if (!r.tribe) { tribeSlots += r.top5.length; tribeBad += r.top5.filter((c) => Object.values(c.tr || {}).some((w) => w >= 0.5)).length; }
    const want = r.colors.filter((x) => x !== 'C');
    if (want.length) { colorSlots += r.top5.length; colorMiss += r.top5.filter((c) => !want.every((x) => c.colors.includes(x)) && !c.colors.every((x) => want.includes(x))).length; }
    if (eng === 'f3') { inter += 2 + 3 + 9 + 4 + r.rounds.length; for (const x of r.rounds) if (x.chosen) { guesses++; if (x.chosen !== x.guess) swaps++; } }
    if (detail) console.log(`${eng.padEnd(3)} ${p.id.padEnd(22)} ${p.esperados.some((e) => names5.includes(e)) ? '✓' : '·'} ${names5.join(' | ')}`);
  }
  rows[eng] = {
    personas: ps.length, 'acerto@5': pct(hit5 / ps.length), 'acerto@20': pct(hit20 / ps.length), proibidos: forb,
    diversidade: (div / ps.length).toFixed(1), 'tribo indevida': tribeSlots ? pct(tribeBad / tribeSlots) : '—',
    'cor fora do pedido': colorSlots ? pct(colorMiss / colorSlots) : '—', popularidade: median(pops),
    ...(eng === 'f3' ? { interações: (inter / ps.length).toFixed(1), 'troca do palpite': guesses ? pct(swaps / guesses) : '—' } : {}),
  };
}
console.table(rows);
console.log(`Índice: ${index.length} comandantes.`);

// Sensibilidade: cada afirmação do banco precisa mover o top 20 de pelo menos uma persona.
// Para cada persona, compara o top 20 com a afirmação respondida "gosto" e "não gosto".
if (args.includes('--sensibilidade')) {
  const { buildProfile, BROAD, SPECIFIC } = await import('../../src/lib/questions.js');
  const E = await import('../../src/lib/engine.js');
  const { afirmacoesOf, RATE, PHASE_CFG } = await import('./common.mjs');
  const out = [];
  for (const s of [...BROAD, ...SPECIFIC]) {
    let moved = 0;
    for (const p of personas) {
      const r = p.respostas3; const base = afirmacoesOf(r);
      const top = (v) => { const P = buildProfile({ ...r, afirmacoes: { ...base, [s.id]: v } }); P.tribe = r.tribo || null; return E.rank(index, P, RATE, PHASE_CFG.f3).scored.slice(0, 20).map((x) => x.c.slug).join(); };
      if (top(1) !== top(-1)) moved++;
    }
    out.push({ afirmação: s.id, texto: s.text.slice(0, 60), 'personas com top 20 diferente': moved });
  }
  console.table(out);
}
