// Passo 9: versão em inglês dos textos gerados nos passos 5 e 6 (resumo, pontos fortes e fracos).
// Usa os mesmos dados (estratégias, motor, tribo, contagem de cada função) com frases em inglês.
// Grava summaryEn no índice e about.en no detalhe de cada comandante. Rode depois dos passos 5 e 6.
// A explicação da habilidade (passo 7) só existe em português: no site em inglês aparece o texto da carta.
import path from 'node:path';
import { readJSON, writeJSON, DATA } from './lib.mjs';
import { TRIBES } from './taxonomy.mjs';

const COLOR = { W: 'white', U: 'blue', B: 'black', R: 'red', G: 'green' };
const GUILD = { WU: 'Azorius', UB: 'Dimir', BR: 'Rakdos', RG: 'Gruul', WG: 'Selesnya', WB: 'Orzhov', UR: 'Izzet', BG: 'Golgari', WR: 'Boros', UG: 'Simic',
  WUB: 'Esper', UBR: 'Grixis', BRG: 'Jund', WRG: 'Naya', WUG: 'Bant', WBG: 'Abzan', WUR: 'Jeskai', UBG: 'Sultai', WBR: 'Mardu', URG: 'Temur' };
function colorPhrase(ci) {
  if (!ci.length) return 'colorless';
  if (ci.length === 1) return `mono-${COLOR[ci[0]]}`;
  if (ci.length >= 4) return ci.length === 5 ? 'five-color' : `four-color (no ${COLOR['WUBRG'.split('').find((c) => !ci.includes(c))]})`;
  const k = 'WUBRG'.split('').filter((c) => ci.includes(c)).join('');
  const names = k.split('').map((c) => COLOR[c]);
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)} (${GUILD[k]})`;
}

// [como o deck vence (3ª pessoa), o mesmo no infinitivo para "It can also …"]
const WIN = {
  tokens: ['wins with an army of creatures', 'win with an army of creatures'],
  voltron: ['turns its commander into an unstoppable champion', 'turn its commander into an unstoppable champion'],
  stompy: ['drops monsters nobody can stop', 'overrun the table with huge monsters'],
  combat: ['gets value from every attack and attacks more than once a turn', 'attack more than once a turn'],
  poison: ['poisons opponents until they drop', 'poison its opponents'],
  aristocrats: ['sacrifices its own creatures to drain everyone else', 'drain the table by sacrificing creatures'],
  burn: ['damages every opponent at once', 'damage everyone at the same time'],
  mill: ["empties its opponents' libraries", "empty its opponents' libraries"],
  control: ['controls the table and leaves everyone else stuck', 'control the table'],
  theft: ["turns its opponents' own cards against them", "use its opponents' cards against them"],
  combo: ['assembles a card combination that wins on the spot', 'win all at once with a combo'],
  spells: ['casts a storm of spells', 'cast a storm of spells'],
  reanimator: ['brings powerful creatures back from the graveyard', 'bring powerful creatures back from the graveyard'],
  chaos: ['lets chaos and luck decide the game', 'let chaos decide the game'],
  altwin: ['wins by meeting a special condition', 'win by meeting a special condition'],
};
const MOTOR = {
  draw: 'drawing lots of cards', landfall: 'playing lands that trigger effects', blink: 'flickering creatures in and out',
  counters: 'growing its creatures every turn', permanents: 'piling up artifacts and enchantments', lifegain: 'gaining life every turn',
};

const cards = (n) => (n === 1 ? 'One card' : `${n} cards`);
const STRONG = {
  draw: ['Draws lots of cards', (n) => `${cards(n)} in the list draw you more cards, so your hand rarely runs dry.`],
  removal: ['Removes threats easily', (n) => `${cards(n)} destroy, exile or get rid of what opponents play.`],
  wipe: ['Can wipe the board', (n) => `${cards(n)} clear the battlefield when someone pulls ahead.`],
  counter: ['Counters spells', (n) => `${cards(n)} stop opponents' spells from working.`],
  ramp: ['Ramps its mana', (n) => `${cards(n)} give extra mana, so you play big things before everyone else.`],
  tutor: ['Finds the right card', (n) => `${cards(n)} search your deck for exactly what you need.`],
  graveyard: ['Uses the graveyard', (n) => `${cards(n)} bring back what was already used or destroyed.`],
  extraTurn: ['Extra turns', (n) => `${cards(n)} give you extra turns.`],
  extraCombat: ['Extra combats', (n) => `${cards(n)} give you extra combat phases in the same turn.`],
  protection: ['Protects its creatures', (n) => `${cards(n)} make your team hard to destroy.`],
  stax: ['Locks down opponents', (n) => `${cards(n)} limit what others can do on their turns.`],
  theft: ["Uses opponents' cards", (n) => `${cards(n)} steal or copy what others play.`],
  tokens: ['Makes lots of creatures', (n) => `${cards(n)} create creature tokens, so the board fills up fast.`],
  lifegain: ['Gains lots of life', (n) => `${cards(n)} gain you life, which buys time against aggressive decks.`],
};
const STRONG_WHY = {
  draw: 'Your hand rarely runs dry.', removal: "Opponents' threats don't stay around for long.", wipe: 'You can reset the game when someone pulls ahead.',
  counter: "Opponents' spells don't always resolve.", ramp: 'You play big things before everyone else.', tutor: 'You find the right card at the right time.',
  graveyard: 'What dies or gets used becomes useful again.', extraTurn: 'Extra turns are worth a lot.', extraCombat: 'You attack more than once a turn.',
  protection: 'Your team is hard to destroy.', stax: 'Everyone else is limited in what they can do.', theft: 'Your opponents become a source of resources.',
  tokens: 'The board fills up fast.', lifegain: 'It buys time against aggressive decks.',
};
const WEAK = {
  draw: ['Little card draw', 'Your hand can run out early: play patiently and choose carefully what to cast.'],
  removal: ['Little removal', "It has few answers to a specific threat: sometimes you'll rely on the table's help."],
  wipe: ['Rarely wipes the board', 'If an opponent takes over the battlefield, there are few ways to reset the game.'],
  ramp: ['Little ramp', 'It depends on making a land drop every turn; a hand with few lands slows everything down.'],
  wideWipe: ['Suffers from board wipes', 'Lots of creatures on the battlefield means losing a lot at once when someone wipes the board.'],
  commander: ['Depends on the commander', 'Much of the plan goes through it: if it gets removed several times, recasting it gets expensive.'],
  graveyardHate: ['Vulnerable to graveyard hate', 'Cards that exile graveyards take apart a good part of the plan.'],
  slow: ['Starts slowly', 'Its cards cost a lot on average: the first turns are slower than everyone else\'s.'],
  mana: ['Shakier mana', 'With so many colors, you sometimes miss the right color at the right time.'],
  target: ['Draws attention', 'Locking down or stealing from others annoys the table: expect to be the favorite target.'],
  combo: ['Fragile plan if the combo gets answered', 'If the pieces are removed or countered, winning takes much longer.'],
  noFlyers: ['Struggles against flyers', 'Green and red have few ways to block creatures with flying.'],
};
const CMD_WEIGHT = 4; // igual ao passo 6: o comandante vale por 4 cartas da lista

const top = (o) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]);
const index = readJSON(path.join(DATA, 'commanders.json'));
for (const e of index) {
  const f = path.join(DATA, 'commanders', `${e.slug}.json`);
  const det = readJSON(f);
  const short = e.name.split(' // ')[0].split(',')[0];
  const [s1, s2] = top(e.strategies).map(([k]) => k);
  const motor = top(e.motors)[0]?.[0];
  const tribe = top(e.tribes).find(([, w]) => w >= 0.5)?.[0];
  const win = WIN[s1]?.[0] || 'builds advantage little by little until it rules the table';
  // nomes de dupla ("Inga and Esika") pedem o verbo no plural
  const summary = `${short} ${/ and | & /.test(short) ? 'lead' : 'leads'} a ${colorPhrase(e.colors)}${tribe ? ` ${TRIBES[tribe][2]}` : ''} deck that ${win}` +
    (motor ? `, ${MOTOR[motor]}.` : '.') + (s2 && WIN[s2] && s2 !== s1 ? ` It can also ${WIN[s2][1]}.` : '');

  const about = det.about || {};
  const strengths = (about.strengths || []).map((s) => {
    const [title, text] = STRONG[s.id] || [s.title, () => s.text];
    // o passo 6 marca com essa frase quando o próprio comandante cumpre a função
    if (!s.text.startsWith('O próprio comandante')) return { ...s, title, text: text(s.n) };
    const rest = s.n - CMD_WEIGHT;
    return { ...s, title, text: `The commander itself does this${rest ? `, and so ${rest === 1 ? 'does 1 more card' : `do ${rest} more cards`} in the list` : ''}. ${STRONG_WHY[s.id]}` };
  });
  const weaknesses = (about.weaknesses || []).map((w) => (WEAK[w.id] ? { ...w, title: WEAK[w.id][0], text: WEAK[w.id][1] } : w));

  det.about = { ...about, en: { summary, strengths, weaknesses } };
  e.summaryEn = summary;
  writeJSON(f, det);
}
writeJSON(path.join(DATA, 'commanders.json'), index);
console.log('Textos em inglês gerados:', index.length);
