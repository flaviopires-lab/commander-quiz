// O quiz (v2): cores, escalas, afirmações e "isso ou aquilo". O v1 fica em ./v1/questions.js.
// Cada resposta vira um valor de −1 a +1 com um mapeamento para as dimensões do perfil:
//   p[k] = Σ (resposta × mapeamento) / Σ |mapeamento|   (ver buildProfile)
import { L } from './i18n.js';

export const COLORS = {
  W: { name: L('Branco', 'White'), hex: '#f3e6b5' }, U: { name: L('Azul', 'Blue'), hex: '#5aa0e0' }, B: { name: L('Preto', 'Black'), hex: '#9a88b8' },
  R: { name: L('Vermelho', 'Red'), hex: '#e26a4e' }, G: { name: L('Verde', 'Green'), hex: '#6cc17f' }, C: { name: L('Incolor', 'Colorless'), hex: '#c4c8cc' },
};

export const STRATEGY_LABEL = {
  tokens: L('Exército de criaturas', 'Creature army'), voltron: L('Uma criatura equipada', 'One suited-up creature'), stompy: L('Criaturas enormes', 'Huge creatures'), combat: L('Combates extras', 'Extra combats'), poison: L('Veneno', 'Poison'),
  aristocrats: L('Sacrifício que drena vida', 'Sacrifice and drain'), burn: L('Dano em toda a mesa', 'Damage to the whole table'), mill: L('Esvaziar o grimório', 'Milling'), control: L('Trancar a mesa', 'Locking the table'), theft: L('Cartas dos oponentes', "Opponents' cards"),
  combo: 'Combo', spells: L('Mágicas em sequência', 'Chaining spells'), reanimator: L('Trazer de volta do cemitério', 'Reanimation'), chaos: L('Caos e sorte', 'Chaos and luck'), altwin: L('Vitória alternativa', 'Alternate wins'),
};
export const MOTOR_LABEL = { draw: L('Comprar mais cartas', 'Drawing cards'), landfall: L('Terrenos com efeito', 'Landfall'), blink: L('Repetir efeitos de entrada', 'Blink'), counters: L('Criaturas que crescem', 'Growing creatures'), permanents: L('Artefatos e encantamentos', 'Artifacts and enchantments'), lifegain: L('Ganhar vida', 'Gaining life') };
export const TABLE_LABEL = { aggro: L('Atacar cedo', 'Attacking early'), engine: L('Montar sua estratégia', 'Building your engine'), reactive: L('Jogar no turno dos outros', "Playing on others' turns"), politics: L('Negociar acordos', 'Making deals') };
export const DIM_LABEL = { s: STRATEGY_LABEL, m: MOTOR_LABEL, t: TABLE_LABEL };

export const TRIBES = {
  dragons: ['feras', L('Dragões', 'Dragons')], hydras: ['feras', L('Hidras', 'Hydras')], dinosaurs: ['feras', L('Dinossauros', 'Dinosaurs')], eldrazi: ['feras', 'Eldrazi'],
  zombies: ['sombrios', L('Zumbis', 'Zombies')], vampires: ['sombrios', L('Vampiros', 'Vampires')], spirits: ['sombrios', L('Espíritos', 'Spirits')], demons: ['sombrios', L('Demônios', 'Demons')], horrors: ['sombrios', L('Horrores', 'Horrors')],
  elves: ['povos', L('Elfos', 'Elves')], goblins: ['povos', 'Goblins'], soldiers: ['povos', L('Soldados', 'Soldiers')], humans: ['povos', L('Humanos', 'Humans')], knights: ['povos', L('Cavaleiros', 'Knights')], ninjas: ['povos', 'Ninjas'], samurai: ['povos', L('Samurais', 'Samurai')], warriors: ['povos', L('Guerreiros', 'Warriors')], allies: ['povos', L('Aliados', 'Allies')],
  cats: ['bichinhos', L('Gatos', 'Cats')], birds: ['bichinhos', L('Pássaros', 'Birds')], foxes: ['bichinhos', L('Raposas', 'Foxes')],
  angels: ['misticos', L('Anjos', 'Angels')], sphinxes: ['misticos', L('Esfinges', 'Sphinxes')], faeries: ['misticos', L('Fadas', 'Faeries')], wizards: ['misticos', L('Magos', 'Wizards')], druids: ['misticos', L('Druidas', 'Druids')], clerics: ['misticos', L('Clérigos', 'Clerics')], elementals: ['misticos', L('Elementais', 'Elementals')],
  pirates: ['mar', L('Piratas', 'Pirates')], merfolk: ['mar', L('Tritões', 'Merfolk')], constructs: ['mar', L('Construtos', 'Constructs')],
};

// Palpite de cor de cada dimensão: só é usado quando a pessoa responde "Não sei" nas cores
export const COLOR_HINT = {
  tokens: { W: 0.3, G: 0.2 }, voltron: { W: 0.3, R: 0.2 }, combat: { R: 0.4 }, poison: { G: 0.3, B: 0.2 }, stompy: { G: 0.4 },
  aristocrats: { B: 0.4, W: 0.1 }, reanimator: { B: 0.4 }, theft: { U: 0.3, B: 0.2 }, control: { U: 0.3, W: 0.2 }, mill: { U: 0.4, B: 0.1 },
  burn: { R: 0.4, B: 0.1 }, combo: { U: 0.2, B: 0.2, G: 0.1 }, spells: { U: 0.3, R: 0.3 }, chaos: { R: 0.4 }, altwin: { W: 0.1, U: 0.1, B: 0.1 },
  draw: { U: 0.3 }, landfall: { G: 0.4 }, blink: { W: 0.2, U: 0.2 }, counters: { G: 0.3, W: 0.1 }, permanents: { W: 0.1, C: 0.3 }, lifegain: { W: 0.3, B: 0.1 },
};

// ── Bloco 1: cores ────────────────────────────────────────────────────────
export const COLOR_OPTIONS = [
  { id: 'W', label: L('Branco', 'White'), sub: L('Proteger as suas criaturas, encher a mesa delas e limpar o campo de uma vez', 'Protecting your creatures, going wide and wiping the board') },
  { id: 'U', label: L('Azul', 'Blue'), sub: L('Comprar cartas, anular e copiar mágicas', 'Drawing cards, countering and copying spells') },
  { id: 'B', label: L('Preto', 'Black'), sub: L('Destruir criaturas, buscar a carta que precisa e reaproveitar o cemitério', 'Killing creatures, tutoring and using the graveyard') },
  { id: 'R', label: L('Vermelho', 'Red'), sub: L('Dano direto, velocidade e jogar cartas do topo do grimório', 'Direct damage, speed and playing cards off the top of your library') },
  { id: 'G', label: L('Verde', 'Green'), sub: L('Mais mana mais cedo, criaturas enormes e destruir artefatos e encantamentos', 'Early extra mana, huge creatures and destroying artifacts and enchantments') },
  { id: 'C', label: L('Incolor', 'Colorless'), sub: L('Artefatos que funcionam em qualquer deck', 'Artifacts that work in any deck') },
];
export const COUNT_OPTIONS = [
  { id: '1', label: '1', sub: L('Quase sempre você tem a cor certa na hora certa, e os terrenos são baratos', 'You almost always have the right color, and lands are cheap'), range: [1, 1] },
  { id: '23', label: L('2 ou 3', '2 or 3'), sub: L('Mais opções, e na maior parte do tempo dá para ter a cor certa', 'More options, and most of the time you have the right color'), range: [2, 3] },
  { id: '45', label: L('4 ou 5', '4 or 5'), sub: L('Quase tudo é possível, mas os terrenos custam mais e falta cor com frequência', 'Almost anything goes, but lands cost more and you often miss a color'), range: [4, 4] },
  { id: 'tanto', label: L('Tanto faz', 'No preference'), sub: L('Quero o que combinar comigo', 'Whatever fits me'), range: null },
];

// ── Bloco 2: escalas de 1 a 5 ─────────────────────────────────────────────
// Cada ponta tem o seu mapeamento, aplicado com força |v − 3| / 2. As pontas não são opostas exatas:
// quem quer vencer rápido não está rejeitando o que o EDHREC chama de midrange/ramp (que inclui decks de criaturas grandes).
export const SCALES = [
  { id: 'complexidade', title: L('Quanta decisão por turno você quer?', 'How many decisions per turn do you want?'), low: L('Poucas decisões, plano claro', 'Few decisions, a clear plan'), high: L('Muitas decisões, cada jogada importa', 'Lots of decisions, every play matters') },
  { id: 'ritmo', title: L('Como você prefere vencer?', 'How do you prefer to win?'), low: L('Rápido, atacando desde cedo', 'Fast, attacking from the start'), high: L('Com calma, construindo para o fim', 'Slowly, building toward the late game'),
    lowMap: { t: { aggro: 1 } }, highMap: { t: { engine: 1 } } },
  { id: 'interacao', title: L('Durante a partida, você prefere…', 'During the game, you prefer to…'), low: L('Focar no meu próprio plano', 'Focus on my own plan'), high: L('Atrapalhar o plano dos outros', "Disrupt everyone else's plans"),
    lowMap: { s: { control: -0.5 } }, highMap: { t: { reactive: 1 }, s: { control: 0.5 } } },
];
export const COMPLEXITY_OF = (v) => (v >= 5 ? 5 : v);

// ── Blocos 3 e 4: afirmações ──────────────────────────────────────────────
export const BROAD = [
  { id: 'A1', text: L('Gosto de vencer atacando com criaturas.', 'I like winning by attacking with creatures.'), map: { s: { tokens: 0.5, voltron: 0.5, stompy: 0.5, combat: 0.5, poison: 0.3 }, t: { aggro: 0.4 } } },
  { id: 'A2', text: L('Gosto de usar o cemitério como recurso.', 'I like using my graveyard as a resource.'), map: { s: { reanimator: 0.7, aristocrats: 0.5 } } },
  { id: 'A3', text: L('Gosto de impedir que os outros façam o que querem.', 'I like stopping others from doing what they want.'), map: { s: { control: 0.8 }, t: { reactive: 0.6 } } },
  { id: 'A4', text: L('Gosto de montar uma sequência de jogadas que vence de uma vez.', 'I like setting up a sequence of plays that wins all at once.'), map: { s: { combo: 0.8, spells: 0.5 } } },
  { id: 'A5', text: L('Gosto de vencer de um jeito inesperado.', 'I like winning in unexpected ways.'), map: { s: { altwin: 0.6, mill: 0.5, poison: 0.4, chaos: 0.4 } } },
  { id: 'A6', text: L('Gosto de negociar e fazer acordos com a mesa.', 'I like negotiating and making deals with the table.'), map: { t: { politics: 1 }, s: { theft: 0.3 } } },
  { id: 'A7', text: L('Gosto de ter muitas cartas na mão.', 'I like having lots of cards in hand.'), map: { m: { draw: 1 } } },
  { id: 'A8', text: L('Gosto de causar dano a todo mundo ao mesmo tempo.', 'I like damaging everyone at the same time.'), map: { s: { burn: 0.8, aristocrats: 0.3 } } },
  // escrita no negativo: quebra o hábito de concordar com tudo
  { id: 'N1', text: L('Não gosto de depender de criaturas para vencer.', "I don't like relying on creatures to win."), map: { s: { tokens: -0.4, voltron: -0.4, stompy: -0.4, combat: -0.4 } } },
];
export const SPECIFIC = [
  { id: 'E1', text: L('Gosto de encher a mesa com dezenas de criaturas pequenas.', 'I like filling the board with dozens of small creatures.'), map: { s: { tokens: 1 } }, by: ['A1'] },
  { id: 'E2', text: L('Gosto de apostar tudo em uma criatura só, cheia de equipamentos.', 'I like betting everything on a single creature loaded with equipment.'), map: { s: { voltron: 1 } }, by: ['A1'] },
  { id: 'E3', text: L('Gosto de jogar criaturas enormes, maiores que as de todo mundo.', "I like playing huge creatures, bigger than everyone else's."), map: { s: { stompy: 1 } }, by: ['A1'] },
  { id: 'E4', text: L('Gosto de ter mais de uma fase de combate no mesmo turno.', 'I like having more than one combat phase in a turn.'), map: { s: { combat: 1 } }, by: ['A1'] },
  { id: 'E5', text: L('Gosto de vencer com veneno: 10 marcadores e o jogador perde.', 'I like winning with poison: 10 counters and the player loses.'), map: { s: { poison: 1 } }, by: ['A1', 'A5'] },
  { id: 'E6', text: L('Gosto de sacrificar minhas criaturas para drenar a vida dos outros.', 'I like sacrificing my creatures to drain everyone else.'), map: { s: { aristocrats: 1 } }, by: ['A2', 'A8'] },
  { id: 'E7', text: L('Gosto de trazer de volta criaturas poderosas do cemitério.', 'I like bringing powerful creatures back from the graveyard.'), map: { s: { reanimator: 1 } }, by: ['A2'] },
  { id: 'E8', text: L('Gosto de roubar e copiar as cartas dos oponentes.', "I like stealing and copying my opponents' cards."), map: { s: { theft: 1 } }, by: ['A6'] },
  { id: 'E9', text: L('Gosto de esvaziar o grimório dos oponentes.', "I like emptying my opponents' libraries."), map: { s: { mill: 1 } }, by: ['A5'] },
  { id: 'E10', text: L('Gosto de travar a mesa com cartas que limitam o que todos podem fazer.', 'I like locking the table with cards that limit what everyone can do.'), map: { s: { control: 1 }, t: { reactive: 0.3 } }, by: ['A3'] },
  { id: 'E11', text: L('Gosto de lançar muitas mágicas no mesmo turno.', 'I like casting lots of spells in the same turn.'), map: { s: { spells: 1 } }, by: ['A4'] },
  { id: 'E12', text: L('Gosto quando moedas e dados decidem o que acontece.', 'I like when coins and dice decide what happens.'), map: { s: { chaos: 1 } }, by: ['A5'] },
  { id: 'E13', text: L('Gosto de cartas que dizem "você vence o jogo".', 'I like cards that say "you win the game".'), map: { s: { altwin: 1 } }, by: ['A5'] },
  { id: 'E14', text: L('Gosto quando cada terreno que eu jogo faz alguma coisa.', 'I like when every land I play does something.'), map: { m: { landfall: 1 } }, motor: true },
  { id: 'E15', text: L('Gosto de reaproveitar o efeito de quando uma criatura entra.', "I like reusing a creature's enter-the-battlefield effect."), map: { m: { blink: 1 } }, motor: true },
  { id: 'E16', text: L('Gosto de ver minhas criaturas crescendo com marcadores.', 'I like watching my creatures grow with counters.'), map: { m: { counters: 1 } }, motor: true },
  { id: 'E17', text: L('Gosto de decks cheios de artefatos ou encantamentos.', 'I like decks full of artifacts or enchantments.'), map: { m: { permanents: 1 } }, motor: true },
  { id: 'E18', text: L('Gosto de ganhar vida e transformar isso em vantagem.', 'I like gaining life and turning it into an advantage.'), map: { m: { lifegain: 1 } }, motor: true },
];
export const STATEMENTS = Object.fromEntries([...BROAD, ...SPECIFIC].map((s) => [s.id, s]));
export const SPECIFIC_COUNT = 4;
export const PAIR_ROUNDS = 3;

// ── Respostas → perfil ────────────────────────────────────────────────────
// ans = { cores: ['U','G'] | 'nao-sei', ncores: '23', escalas: { complexidade: 3, ritmo: 2, interacao: 4 },
//         afirmacoes: { A1: 1, A2: -1, E3: 0, ... } }
export function buildProfile(ans) {
  const P = { v: 2, s: {}, m: {}, t: {}, colors: null, colorCount: null, complexity: 5, budget: [0, Infinity], tribe: null, exclude: [] };
  if (Array.isArray(ans.cores) && ans.cores.length) P.colors = [...ans.cores];
  P.colorCount = COUNT_OPTIONS.find((o) => o.id === ans.ncores)?.range ?? null;
  if (ans.escalas?.complexidade) P.complexity = COMPLEXITY_OF(ans.escalas.complexidade);

  const responses = []; // [valor, mapeamento]
  const aff = Object.entries(ans.afirmacoes || {}).filter(([id]) => STATEMENTS[id]);
  // correção do "like em tudo": se a média passa de 0.5, desconta (média − 0.25) de cada resposta
  const mean = aff.length ? aff.reduce((a, [, v]) => a + v, 0) / aff.length : 0;
  const shift = mean > 0.5 ? mean - 0.25 : 0;
  for (const [id, v] of aff) responses.push([v - shift, STATEMENTS[id].map]);
  for (const sc of SCALES) {
    const v = ans.escalas?.[sc.id];
    if (v > 3 && sc.highMap) responses.push([(v - 3) / 2, sc.highMap]);
    if (v < 3 && sc.lowMap) responses.push([(3 - v) / 2, sc.lowMap]);
  }
  const num = { s: {}, m: {}, t: {} }, den = { s: {}, m: {}, t: {} };
  for (const [r, map] of responses) for (const [g, dims] of Object.entries(map)) for (const [k, w] of Object.entries(dims)) {
    num[g][k] = (num[g][k] || 0) + r * w;
    den[g][k] = (den[g][k] || 0) + Math.abs(w);
  }
  for (const g of ['s', 'm', 't']) for (const k of Object.keys(num[g])) {
    // piso de 1 no denominador: uma afirmação ampla sozinha (peso 0.5) não deve virar um "adoro" (1.0)
    const v = num[g][k] / Math.max(1, den[g][k]);
    if (Math.abs(v) >= 0.01) P[g][k] = Math.round(Math.max(-1, Math.min(1, v)) * 100) / 100;
  }
  return P;
}
