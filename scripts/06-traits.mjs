// Passo 6: pontos fortes e fracos de cada deck.
// Lê o texto de cada carta da versão barata (arquivo "oracle cards" da Scryfall) e conta quantas cumprem
// cada função: comprar cartas, remover ameaças, limpar a mesa, anular mágicas, usar o cemitério etc.
// Forte = a lista tem bem mais dessa função que a média dos decks; fraco = bem menos, ou um risco do próprio plano.
import path from 'node:path';
import { readJSON, writeJSON, loadOracle, DATA } from './lib.mjs';

// Cada função: como reconhecer no texto da carta (em inglês, como a Scryfall entrega)
const ROLES = {
  draw: /\bdraws? (a|an|one|two|three|four|five|x|that many|cards equal|\d+) (additional )?cards?\b|\bdraw a card\b|\binvestigate\b|\bconnive|exile the top .* you may (play|cast) (it|them|that card|those cards)/i,
  removal: /\b(destroy|exile) (up to (one|two) )?(another )?target (\w+ )?(creature|artifact|enchantment|planeswalker|permanent|nonland)|deals? (\d+|x|damage equal to [^.]*) damage to (any target|target creature|target (\w+ )?permanent|another target)|\bfights? (target|up to one|another)|return target (nonland )?(creature|permanent) to its owner's hand|target (creature|player) sacrifices|gets -\d+\/-\d+ until/i,
  wipe: /\b(destroy|exile) (all|each) (other )?(nonland |nontoken |attacking |non-?\w+ )*(creatures?|permanents?|artifacts|enchantments|nonland)|all creatures get -|each (other )?creature (gets -|deals? damage)|deals? \S+ damage to each creature|return all (nonland )?(creatures|permanents) to (their|its) owners'? hands?|each player sacrifices (all|that many|\w+ creatures)/i,
  counter: /\bcounter target (\w+ )*(spell|ability)|counter (it|that spell) unless/i,
  ramp: /\badd (\{[WUBRGC]\}|one mana|two mana|three mana|mana of|\{C\}\{C\}|x mana|an amount of)|search your library for (a|up to (two|three)|two|x) (basic )?(land|forest|plains|island|swamp|mountain)|put (a|up to one|two) (basic )?land cards? .*onto the battlefield|you may play an additional land/i,
  tutor: /search your library for (a|an|up to one) (\w+ )?(card|creature|instant|sorcery|artifact|enchantment|equipment|aura|legendary|planeswalker)(?! .*land card)(?!s? with mana value \d or less .*land)/i,
  graveyard: /return (target |up to (one|two) target |all |a |another |x target )?[^.]{0,40}cards? from (your|a) graveyard|from (your|a) graveyard (on)?to the battlefield|cast [^.]{0,30} from your graveyard|\b(flashback|escape|unearth|disturb|embalm|eternalize|retrace|jump-start)\b/i,
  selfmill: /\bmill (\w+ )?cards?\b|put the top \w+ cards of your library into your graveyard|\bsurveil\b|\bdredge\b/i,
  extraTurn: /\bextra turn\b/i,
  extraCombat: /\badditional combat phase\b/i,
  protection: /\b(creatures|permanents|other creatures) you control (gain|have|get [^.]*and gain) (hexproof|indestructible|protection|shroud)|\bphases? out\b|(target|each) (creature|permanent) you control gains? (hexproof|indestructible|protection)|\bheroic intervention\b/i,
  stax: /\bcan't (cast|attack|untap|activate|search|draw more)|costs? \{\d\} more|don't untap|\bskip(s)? (their|your|that player's) |each opponent can't|opponents can't|enters? the battlefield tapped\b(?=[^.]*opponent)/i,
  theft: /gain control of target|cast [^.]{0,40}(an opponent|opponents|they) (own|control)|you may cast [^.]{0,30} exiled with|exile [^.]{0,40} an opponent's library/i,
  tokens: /\bcreate (a|an|one|two|three|four|five|x|that many|\d+) [^.]{0,60}tokens?\b|\bpopulate\b|\bamass\b/i,
  lifegain: /\byou gain (\d+|x|that much|life equal)|\blifelink\b/i,
};
// Texto curto pra cada função, quando ela é um ponto forte
const STRONG = {
  draw: ['Compra muitas cartas', (n) => `${n} cartas da lista fazem você comprar mais cartas, então a mão raramente fica vazia.`],
  removal: ['Remove ameaças com facilidade', (n) => `${n} cartas destroem, exilam ou tiram do caminho o que os oponentes jogam.`],
  wipe: ['Pode limpar a mesa', (n) => `${n} cartas varrem o campo de uma vez quando alguém dispara na frente.`],
  counter: ['Anula mágicas', (n) => `${n} cartas impedem que as mágicas dos oponentes funcionem.`],
  ramp: ['Acelera a mana', (n) => `${n} cartas dão mana extra, pra jogar coisas grandes antes de todo mundo.`],
  tutor: ['Busca a carta certa', (n) => `${n} cartas procuram no deck exatamente o que você precisa.`],
  graveyard: ['Usa o cemitério', (n) => `${n} cartas trazem de volta o que já foi usado ou destruído.`],
  extraTurn: ['Turnos extras', (n) => `${n === 1 ? 'Uma carta dá' : `${n} cartas dão`} turnos a mais pra você.`],
  extraCombat: ['Combates extras', (n) => `${n === 1 ? 'Uma carta dá' : `${n} cartas dão`} fases de ataque a mais no mesmo turno.`],
  protection: ['Protege as próprias criaturas', (n) => `${n} cartas deixam seu time difícil de destruir.`],
  stax: ['Trava os oponentes', (n) => `${n} cartas limitam o que os outros podem fazer no turno deles.`],
  theft: ['Usa as cartas dos oponentes', (n) => `${n} cartas roubam ou copiam o que os outros jogam.`],
  tokens: ['Gera muitas criaturas', (n) => `${n} cartas criam fichas de criatura, então o campo enche rápido.`],
  lifegain: ['Ganha muita vida', (n) => `${n} cartas fazem você ganhar vida, o que dá fôlego contra decks agressivos.`],
};
// Por que a força importa (usado quando o próprio comandante cumpre a função)
const STRONG_WHY = {
  draw: 'A mão raramente fica vazia.', removal: 'Ameaças dos oponentes não ficam muito tempo na mesa.', wipe: 'Dá pra recomeçar o jogo quando alguém dispara na frente.',
  counter: 'As mágicas dos oponentes nem sempre funcionam.', ramp: 'Você joga coisas grandes antes de todo mundo.', tutor: 'Você acha a carta certa na hora certa.',
  graveyard: 'O que morre ou é usado volta a ser útil.', extraTurn: 'Turnos a mais valem muito.', extraCombat: 'Você ataca mais de uma vez por turno.',
  protection: 'Seu time é difícil de destruir.', stax: 'Os outros ficam limitados no que podem fazer.', theft: 'Os oponentes viram fonte de recursos pra você.',
  tokens: 'O campo enche rápido.', lifegain: 'Dá fôlego contra decks agressivos.',
};
// Funções básicas que todo deck precisa: a falta delas vira ponto fraco
const WEAK = {
  draw: ['Pouca compra de cartas', 'A mão pode acabar cedo: jogue com calma e escolha bem o que baixar.'],
  removal: ['Pouca remoção', 'Tem poucas respostas pra uma ameaça específica: às vezes vai depender da ajuda da mesa.'],
  wipe: ['Quase não limpa a mesa', 'Se um oponente dominar o campo, há poucas formas de recomeçar o jogo.'],
  ramp: ['Pouca aceleração de mana', 'Depende de baixar terrenos todo turno; uma mão com poucos terrenos atrasa tudo.'],
};
const RISKS = {
  wideWipe: ['Sofre com limpezas de mesa', 'Muitas criaturas no campo significa perder muito de uma vez quando alguém limpa a mesa.'],
  commander: ['Depende do comandante', 'Grande parte do plano passa por ele: se for removido várias vezes, fica caro trazê-lo de volta.'],
  graveyardHate: ['Vulnerável a quem mexe no cemitério', 'Cartas que exilam cemitérios desmontam boa parte do plano.'],
  slow: ['Começa devagar', 'As cartas custam caro em média: os primeiros turnos são mais lentos que os dos outros.'],
  mana: ['Mana mais instável', 'Com tantas cores, às vezes falta a cor certa na hora certa.'],
  target: ['Atrai atenção', 'Travar ou roubar os outros deixa a mesa irritada: espere ser o alvo preferido.'],
  combo: ['Plano frágil se o combo for respondido', 'Se as peças forem removidas ou anuladas, vencer demora bem mais.'],
  noFlyers: ['Dificuldade contra voadores', 'Verde e vermelho têm poucas formas de bloquear criaturas com voar.'],
};

const CMD_WEIGHT = 4;
const oracle = await loadOracle();
const textOf = new Map();
for (const c of oracle) {
  const t = c.oracle_text ?? (c.card_faces || []).map((f) => f.oracle_text || '').join('\n');
  textOf.set(c.name, t);
  if (c.card_faces) textOf.set(c.card_faces[0].name, t);
}

const index = readJSON(path.join(DATA, 'commanders.json'));
const decks = index.map((e) => {
  const det = readJSON(path.join(DATA, 'commanders', `${e.slug}.json`));
  const cards = (det.budget?.cards || []).filter((c) => c.cat !== 'Terrenos');
  const counts = Object.fromEntries(Object.keys(ROLES).map((k) => [k, 0]));
  for (const c of cards) {
    const t = (textOf.get(c.name) || textOf.get(c.name.split(' // ')[0]) || '').replace(/\(.*?\)/g, '');
    for (const [k, re] of Object.entries(ROLES)) if (re.test(t)) counts[k] += c.qty || 1;
  }
  const n = cards.reduce((a, c) => a + (c.qty || 1), 0) || 1;
  const avgCmc = cards.reduce((a, c) => a + (c.cmc || 0) * (c.qty || 1), 0) / n;
  // o comandante está sempre disponível: o que ele faz vale como várias cartas da lista
  const cmdText = (det.oracle || '').replace(/\(.*?\)/g, '');
  const cmdRoles = Object.keys(ROLES).filter((k) => ROLES[k].test(cmdText));
  for (const k of cmdRoles) counts[k] += CMD_WEIGHT;
  return { e, det, counts, avgCmc, cmdText, cmdRoles };
});

// percentis de cada função entre todos os decks
const pct = {};
for (const k of [...Object.keys(ROLES), 'avgCmc']) {
  const v = decks.map((d) => (k === 'avgCmc' ? d.avgCmc : d.counts[k])).sort((a, b) => a - b);
  pct[k] = (p) => v[Math.floor(p * (v.length - 1))];
}
// mínimo absoluto pra uma função contar como forte (as raras, tipo turno extra, valem com 1-2 cartas)
const MIN = { draw: 10, removal: 8, wipe: 3, counter: 4, ramp: 10, tutor: 3, graveyard: 6, extraTurn: 1, extraCombat: 1, protection: 3, stax: 4, theft: 3, tokens: 12, lifegain: 10 };
// funções que não são o "normal" de um deck: forte quando tem bastante, mesmo sem comparar com a média
const RARE = new Set(['extraTurn', 'extraCombat', 'theft', 'stax', 'tutor', 'counter']);

const top = (o) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]);
for (const d of decks) {
  const { e, det, counts } = d;
  const s = e.strategies || {}, m = e.motors || {};
  // forças: quanto acima do percentil 75, com mínimo absoluto
  const strong = Object.keys(ROLES)
    .filter((k) => counts[k] >= MIN[k] && (RARE.has(k) || counts[k] >= pct[k](0.75)))
    .map((k) => ({ k, rank: counts[k] / Math.max(1, pct[k](0.5)) + (RARE.has(k) ? 0.5 : 0) }))
    .sort((a, b) => b.rank - a.rank).slice(0, 4)
    .map(({ k }) => {
      if (!d.cmdRoles.includes(k)) return { id: k, title: STRONG[k][0], text: STRONG[k][1](counts[k]), n: counts[k] };
      const rest = counts[k] - CMD_WEIGHT;
      return { id: k, title: STRONG[k][0], text: `O próprio comandante faz isso${rest ? `, e mais ${rest} ${rest === 1 ? 'carta da lista' : 'cartas da lista'} também` : ''}. ${STRONG_WHY[k]}`, n: counts[k] };
    });

  const weak = [];
  for (const k of Object.keys(WEAK)) if (counts[k] <= pct[k](0.15) && !(k === 'wipe' && (s.tokens || s.voltron || s.stompy || 0) >= 0.5)) weak.push({ id: k, ...pair(WEAK[k]), n: counts[k] });
  const risk = (id, cond) => { if (cond) weak.push({ id, ...pair(RISKS[id]) }); };
  risk('wideWipe', (s.tokens || 0) >= 0.5 || (s.aristocrats || 0) >= 0.6);
  risk('commander', (s.voltron || 0) >= 0.5 || (e.cmc <= 4 && /\bwhenever ~ (attacks|deals combat damage)/i.test(cmd(d))));
  risk('graveyardHate', (s.reanimator || 0) >= 0.5 || counts.graveyard + counts.selfmill >= 14);
  risk('slow', d.avgCmc >= pct.avgCmc(0.85));
  risk('mana', e.colors.length >= 4);
  risk('target', (s.theft || 0) >= 0.5 || counts.stax >= 6 || (s.control || 0) >= 0.6 && counts.stax >= 3);
  risk('combo', (s.combo || 0) >= 0.6);
  risk('noFlyers', e.colors.length && e.colors.every((c) => 'RG'.includes(c)) && (s.stompy || s.tokens || s.combat || 0) < 0.5);

  det.about = { ...det.about, strengths: strong, weaknesses: weak.slice(0, 4), roles: counts };
  writeJSON(path.join(DATA, 'commanders', `${e.slug}.json`), det);
}
function pair([title, text]) { return { title, text }; }
function cmd(d) { return d.cmdText.split(d.e.name.split(' // ')[0]).join('~').split(d.e.name.split(',')[0]).join('~'); }

// resumo: quantos decks ficam sem nenhum ponto forte/fraco e as funções mais comuns
const c = (f) => decks.reduce((m, d) => { for (const x of f(d)) m[x] = (m[x] || 0) + 1; return m; }, {});
console.log('Percentis (p15 / p50 / p75):', Object.fromEntries(Object.keys(ROLES).map((k) => [k, `${pct[k](0.15)}/${pct[k](0.5)}/${pct[k](0.75)}`])));
console.log('Fortes:', top(c((d) => d.det.about.strengths.map((x) => x.id))).map(([k, v]) => `${k} ${v}`).join(', '));
console.log('Fracos:', top(c((d) => d.det.about.weaknesses.map((x) => x.id))).map(([k, v]) => `${k} ${v}`).join(', '));
console.log('Sem forte:', decks.filter((d) => !d.det.about.strengths.length).length, '| sem fraco:', decks.filter((d) => !d.det.about.weaknesses.length).length);
