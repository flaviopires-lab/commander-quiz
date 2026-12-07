// O quiz (v2): cores, escalas, afirmações e "isso ou aquilo". O v1 fica em ./v1/questions.js.
// Cada resposta vira um valor de −1 a +1 com um mapeamento para as dimensões do perfil:
//   p[k] = Σ (resposta × mapeamento) / Σ |mapeamento|   (ver buildProfile)

export const COLORS = {
  W: { name: 'Branco', hex: '#f3e6b5' }, U: { name: 'Azul', hex: '#5aa0e0' }, B: { name: 'Preto', hex: '#9a88b8' },
  R: { name: 'Vermelho', hex: '#e26a4e' }, G: { name: 'Verde', hex: '#6cc17f' }, C: { name: 'Incolor', hex: '#c4c8cc' },
};

export const STRATEGY_LABEL = {
  tokens: 'Exército de criaturas', voltron: 'Uma criatura equipada', stompy: 'Criaturas enormes', combat: 'Combates extras', poison: 'Veneno',
  aristocrats: 'Sacrifício que drena vida', burn: 'Dano em toda a mesa', mill: 'Esvaziar o grimório', control: 'Trancar a mesa', theft: 'Cartas dos oponentes',
  combo: 'Combo', spells: 'Mágicas em sequência', reanimator: 'Trazer de volta do cemitério', chaos: 'Caos e sorte', altwin: 'Vitória alternativa',
};
export const MOTOR_LABEL = { draw: 'Comprar mais cartas', landfall: 'Terrenos com efeito', blink: 'Repetir efeitos de entrada', counters: 'Criaturas que crescem', permanents: 'Artefatos e encantamentos', lifegain: 'Ganhar vida' };
export const TABLE_LABEL = { aggro: 'Atacar cedo', engine: 'Montar sua estratégia', reactive: 'Jogar no turno dos outros', politics: 'Negociar acordos' };
export const DIM_LABEL = { s: STRATEGY_LABEL, m: MOTOR_LABEL, t: TABLE_LABEL };

export const TRIBES = {
  dragons: ['feras', 'Dragões'], hydras: ['feras', 'Hidras'], dinosaurs: ['feras', 'Dinossauros'], eldrazi: ['feras', 'Eldrazi'],
  zombies: ['sombrios', 'Zumbis'], vampires: ['sombrios', 'Vampiros'], spirits: ['sombrios', 'Espíritos'], demons: ['sombrios', 'Demônios'], horrors: ['sombrios', 'Horrores'],
  elves: ['povos', 'Elfos'], goblins: ['povos', 'Goblins'], soldiers: ['povos', 'Soldados'], humans: ['povos', 'Humanos'], knights: ['povos', 'Cavaleiros'], ninjas: ['povos', 'Ninjas'], samurai: ['povos', 'Samurais'], warriors: ['povos', 'Guerreiros'], allies: ['povos', 'Aliados'],
  cats: ['bichinhos', 'Gatos'], birds: ['bichinhos', 'Pássaros'], foxes: ['bichinhos', 'Raposas'],
  angels: ['misticos', 'Anjos'], sphinxes: ['misticos', 'Esfinges'], faeries: ['misticos', 'Fadas'], wizards: ['misticos', 'Magos'], druids: ['misticos', 'Druidas'], clerics: ['misticos', 'Clérigos'], elementals: ['misticos', 'Elementais'],
  pirates: ['mar', 'Piratas'], merfolk: ['mar', 'Tritões'], constructs: ['mar', 'Construtos'],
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
  { id: 'W', label: 'Branco', sub: 'Proteger as suas criaturas, encher a mesa delas e limpar o campo de uma vez' },
  { id: 'U', label: 'Azul', sub: 'Comprar cartas, anular e copiar mágicas' },
  { id: 'B', label: 'Preto', sub: 'Destruir criaturas, buscar a carta que precisa e reaproveitar o cemitério' },
  { id: 'R', label: 'Vermelho', sub: 'Dano direto, velocidade e jogar cartas do topo do grimório' },
  { id: 'G', label: 'Verde', sub: 'Mais mana mais cedo, criaturas enormes e destruir artefatos e encantamentos' },
  { id: 'C', label: 'Incolor', sub: 'Artefatos que funcionam em qualquer deck' },
];
export const COUNT_OPTIONS = [
  { id: '1', label: '1', sub: 'Quase sempre você tem a cor certa na hora certa, e os terrenos são baratos', range: [1, 1] },
  { id: '23', label: '2 ou 3', sub: 'Mais opções, e na maior parte do tempo dá para ter a cor certa', range: [2, 3] },
  { id: '45', label: '4 ou 5', sub: 'Quase tudo é possível, mas os terrenos custam mais e falta cor com frequência', range: [4, 4] },
  { id: 'tanto', label: 'Tanto faz', sub: 'Quero o que combinar comigo', range: null },
];

// ── Bloco 2: escalas de 1 a 5 ─────────────────────────────────────────────
// Cada ponta tem o seu mapeamento, aplicado com força |v − 3| / 2. As pontas não são opostas exatas:
// quem quer vencer rápido não está rejeitando o que o EDHREC chama de midrange/ramp (que inclui decks de criaturas grandes).
export const SCALES = [
  { id: 'complexidade', title: 'Quanta decisão por turno você quer?', low: 'Poucas decisões, plano claro', high: 'Muitas decisões, cada jogada importa' },
  { id: 'ritmo', title: 'Como você prefere vencer?', low: 'Rápido, atacando desde cedo', high: 'Com calma, construindo para o fim',
    lowMap: { t: { aggro: 1 } }, highMap: { t: { engine: 1 } } },
  { id: 'interacao', title: 'Durante a partida, você prefere…', low: 'Focar no meu próprio plano', high: 'Atrapalhar o plano dos outros',
    lowMap: { s: { control: -0.5 } }, highMap: { t: { reactive: 1 }, s: { control: 0.5 } } },
];
export const COMPLEXITY_OF = (v) => (v >= 5 ? 5 : v);

// ── Blocos 3 e 4: afirmações ──────────────────────────────────────────────
export const BROAD = [
  { id: 'A1', text: 'Gosto de vencer atacando com criaturas.', map: { s: { tokens: 0.5, voltron: 0.5, stompy: 0.5, combat: 0.5, poison: 0.3 }, t: { aggro: 0.4 } } },
  { id: 'A2', text: 'Gosto de usar o cemitério como recurso.', map: { s: { reanimator: 0.7, aristocrats: 0.5 } } },
  { id: 'A3', text: 'Gosto de impedir que os outros façam o que querem.', map: { s: { control: 0.8 }, t: { reactive: 0.6 } } },
  { id: 'A4', text: 'Gosto de montar uma sequência de jogadas que vence de uma vez.', map: { s: { combo: 0.8, spells: 0.5 } } },
  { id: 'A5', text: 'Gosto de vencer de um jeito inesperado.', map: { s: { altwin: 0.6, mill: 0.5, poison: 0.4, chaos: 0.4 } } },
  { id: 'A6', text: 'Gosto de negociar e fazer acordos com a mesa.', map: { t: { politics: 1 }, s: { theft: 0.3 } } },
  { id: 'A7', text: 'Gosto de ter muitas cartas na mão.', map: { m: { draw: 1 } } },
  { id: 'A8', text: 'Gosto de causar dano a todo mundo ao mesmo tempo.', map: { s: { burn: 0.8, aristocrats: 0.3 } } },
  // escrita no negativo: quebra o hábito de concordar com tudo
  { id: 'N1', text: 'Não gosto de depender de criaturas para vencer.', map: { s: { tokens: -0.4, voltron: -0.4, stompy: -0.4, combat: -0.4 } } },
];
export const SPECIFIC = [
  { id: 'E1', text: 'Gosto de encher a mesa com dezenas de criaturas pequenas.', map: { s: { tokens: 1 } }, by: ['A1'] },
  { id: 'E2', text: 'Gosto de apostar tudo em uma criatura só, cheia de equipamentos.', map: { s: { voltron: 1 } }, by: ['A1'] },
  { id: 'E3', text: 'Gosto de jogar criaturas enormes, maiores que as de todo mundo.', map: { s: { stompy: 1 } }, by: ['A1'] },
  { id: 'E4', text: 'Gosto de ter mais de uma fase de combate no mesmo turno.', map: { s: { combat: 1 } }, by: ['A1'] },
  { id: 'E5', text: 'Gosto de vencer com veneno: 10 marcadores e o jogador perde.', map: { s: { poison: 1 } }, by: ['A1', 'A5'] },
  { id: 'E6', text: 'Gosto de sacrificar minhas criaturas para drenar a vida dos outros.', map: { s: { aristocrats: 1 } }, by: ['A2', 'A8'] },
  { id: 'E7', text: 'Gosto de trazer de volta criaturas poderosas do cemitério.', map: { s: { reanimator: 1 } }, by: ['A2'] },
  { id: 'E8', text: 'Gosto de roubar e copiar as cartas dos oponentes.', map: { s: { theft: 1 } }, by: ['A6'] },
  { id: 'E9', text: 'Gosto de esvaziar o grimório dos oponentes.', map: { s: { mill: 1 } }, by: ['A5'] },
  { id: 'E10', text: 'Gosto de travar a mesa com cartas que limitam o que todos podem fazer.', map: { s: { control: 1 }, t: { reactive: 0.3 } }, by: ['A3'] },
  { id: 'E11', text: 'Gosto de lançar muitas mágicas no mesmo turno.', map: { s: { spells: 1 } }, by: ['A4'] },
  { id: 'E12', text: 'Gosto quando moedas e dados decidem o que acontece.', map: { s: { chaos: 1 } }, by: ['A5'] },
  { id: 'E13', text: 'Gosto de cartas que dizem "você vence o jogo".', map: { s: { altwin: 1 } }, by: ['A5'] },
  { id: 'E14', text: 'Gosto quando cada terreno que eu jogo faz alguma coisa.', map: { m: { landfall: 1 } }, motor: true },
  { id: 'E15', text: 'Gosto de reaproveitar o efeito de quando uma criatura entra.', map: { m: { blink: 1 } }, motor: true },
  { id: 'E16', text: 'Gosto de ver minhas criaturas crescendo com marcadores.', map: { m: { counters: 1 } }, motor: true },
  { id: 'E17', text: 'Gosto de decks cheios de artefatos ou encantamentos.', map: { m: { permanents: 1 } }, motor: true },
  { id: 'E18', text: 'Gosto de ganhar vida e transformar isso em vantagem.', map: { m: { lifegain: 1 } }, motor: true },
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
