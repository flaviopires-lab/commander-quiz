// As perguntas do quiz. Cada opção soma pesos ao perfil (w) ou define uma preferência (set).
// "when" decide se a pergunta aparece, a partir das respostas anteriores.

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
export const TABLE_LABEL = { aggro: 'Atacar cedo', engine: 'Montar sua estratégia', reactive: 'Punir quem está ganhando', politics: 'Negociar acordos' };

export const TRIBES = {
  dragons: ['feras', 'Dragões'], hydras: ['feras', 'Hidras'], dinosaurs: ['feras', 'Dinossauros'], eldrazi: ['feras', 'Eldrazi'],
  zombies: ['sombrios', 'Zumbis'], vampires: ['sombrios', 'Vampiros'], spirits: ['sombrios', 'Espíritos'], demons: ['sombrios', 'Demônios'], horrors: ['sombrios', 'Horrores'],
  elves: ['povos', 'Elfos'], goblins: ['povos', 'Goblins'], soldiers: ['povos', 'Soldados'], humans: ['povos', 'Humanos'], knights: ['povos', 'Cavaleiros'], ninjas: ['povos', 'Ninjas'], samurai: ['povos', 'Samurais'], warriors: ['povos', 'Guerreiros'], allies: ['povos', 'Aliados'],
  cats: ['bichinhos', 'Gatos'], birds: ['bichinhos', 'Pássaros'], foxes: ['bichinhos', 'Raposas'],
  angels: ['misticos', 'Anjos'], sphinxes: ['misticos', 'Esfinges'], faeries: ['misticos', 'Fadas'], wizards: ['misticos', 'Magos'], druids: ['misticos', 'Druidas'], clerics: ['misticos', 'Clérigos'], elementals: ['misticos', 'Elementais'],
  pirates: ['mar', 'Piratas'], merfolk: ['mar', 'Tritões'], constructs: ['mar', 'Construtos'],
};
export const FAMILIES = {
  feras: ['Feras lendárias', 'Dragões, dinossauros, Eldrazi'],
  sombrios: ['Criaturas sombrias', 'Zumbis, vampiros, demônios'],
  povos: ['Povos e guerreiros', 'Elfos, goblins, cavaleiros, ninjas'],
  bichinhos: ['Bichinhos', 'Gatos, pássaros, raposas'],
  misticos: ['Seres místicos', 'Anjos, fadas, magos, elementais'],
  mar: ['Mar e máquinas', 'Piratas, tritões, construtos'],
};

const strat = (k, sub, colors = {}, more = {}) => ({ id: k, label: STRATEGY_LABEL[k], sub, w: { strategies: { [k]: 1, ...more }, colors } });
const motor = (k, label, sub, colors) => ({ id: k, label, sub, w: { motors: { [k]: 1 }, colors } });

export const QUESTIONS = [
  {
    id: 'estilo', title: 'Em TCG, qual estilo de deck você costuma jogar?', hint: 'Vale o que você joga em Magic, Pokémon, Yu-Gi-Oh! ou qualquer outro.',
    options: [
      { id: 'agressivo', label: 'Agressivo', sub: 'Pressão desde cedo, vencer antes de a mesa se organizar', w: { table: { aggro: 1 }, colors: { R: 0.3, W: 0.2 } } },
      { id: 'equilibrado', label: 'Equilibrado', sub: 'Criaturas fortes e trocas que te deixam em vantagem', w: { table: { engine: 0.4 }, colors: { G: 0.3, B: 0.2 } } },
      { id: 'controle', label: 'Controle', sub: 'Responder ao que os outros fazem e vencer no fim', w: { table: { reactive: 1 }, colors: { U: 0.3, W: 0.2 } } },
      { id: 'combo', label: 'Combo', sub: 'Juntar peças específicas e vencer de uma vez', w: { table: { engine: 1 }, colors: { U: 0.2, B: 0.2 } } },
      { id: 'fora', label: 'Fora da curva', sub: 'Sorte, caos e jeitos inusitados de vencer', w: { table: { politics: 0.5 }, colors: { R: 0.3 } } },
    ],
  },
  {
    id: 'vitoria', title: 'Como você quer vencer?', when: (a) => a.estilo?.[0],
    optionsBy: (a) => ({
      agressivo: [
        strat('tokens', 'Encher a mesa de criaturas, fortalecer todas de uma vez e atacar em massa', { W: 0.3, G: 0.2 }),
        strat('voltron', 'Uma única criatura cheia de equipamentos e encantamentos', { W: 0.3, R: 0.2 }),
        strat('combat', 'Atacar duas ou três vezes no mesmo turno', { R: 0.4 }),
        strat('poison', 'Marcadores de veneno: com dez, o jogador perde', { G: 0.3, B: 0.2 }),
      ],
      equilibrado: [
        strat('stompy', 'Criaturas tão grandes que ninguém consegue bloquear', { G: 0.4 }),
        strat('aristocrats', 'Sacrificar suas criaturas para tirar vida dos oponentes', { B: 0.4, W: 0.1 }),
        strat('reanimator', 'Trazer criaturas de volta do cemitério', { B: 0.4 }),
        strat('theft', 'Usar as cartas dos oponentes contra eles', { U: 0.3, B: 0.2 }),
      ],
      controle: [
        strat('control', 'Impedir que os oponentes joguem direito', { U: 0.3, W: 0.2 }),
        strat('mill', 'Descartar o grimório dos oponentes até acabar', { U: 0.4, B: 0.1 }),
        strat('burn', 'Causar dano em todos os oponentes de uma vez', { R: 0.4, B: 0.1 }),
      ],
      combo: [
        strat('combo', 'Duas ou três cartas que juntas vencem na hora', { U: 0.2, B: 0.2, G: 0.1 }),
        strat('spells', 'Jogar muitas mágicas seguidas no mesmo turno', { U: 0.3, R: 0.3 }),
      ],
      fora: [
        strat('chaos', 'Moedas, dados e efeitos aleatórios', { R: 0.4 }, { altwin: 0.3 }),
        strat('altwin', 'Cartas que dizem "você vence o jogo"', { W: 0.1, U: 0.1, B: 0.1 }, { chaos: 0.3 }),
      ],
    })[a.estilo[0]] || [],
  },
  {
    id: 'ferramentas', title: 'Quais ferramentas você quer ter à disposição?', hint: 'Escolha até duas. Cada grupo é o que uma cor de Magic faz melhor.', max: 2,
    options: [
      { id: 'W', label: 'Branco', sub: 'Destruir todas as criaturas de uma vez, proteger as suas, encher a mesa de criaturas', w: { colors: { W: 1 } } },
      { id: 'U', label: 'Azul', sub: 'Anular mágicas dos oponentes, comprar mais cartas, devolver cartas para a mão', w: { colors: { U: 1 } } },
      { id: 'B', label: 'Preto', sub: 'Destruir criaturas específicas, buscar a carta que você precisa no grimório, reaproveitar o cemitério', w: { colors: { B: 1 } } },
      { id: 'R', label: 'Vermelho', sub: 'Dano direto, velocidade, jogar cartas direto do topo do grimório', w: { colors: { R: 1 } } },
      { id: 'G', label: 'Verde', sub: 'Ter mais mana mais cedo, criaturas enormes, destruir artefatos e encantamentos', w: { colors: { G: 1 } } },
      { id: 'C', label: 'Incolor', sub: 'Artefatos que funcionam em qualquer deck', w: { colors: { C: 1 }, motors: { permanents: 0.4 } } },
    ],
  },
  {
    id: 'cores', title: 'Quantas cores no deck?', hint: 'O comandante define as cores que o deck pode usar.',
    options: [
      { id: '1', label: '1', sub: 'Quase sempre você tem a cor certa na hora certa, e os terrenos são baratos', set: { colorCount: [1, 1] } },
      // alias: links antigos tinham 2 e 3 separados
      { id: '23', alias: ['2', '3'], label: '2 ou 3', sub: 'Mais opções, e na maior parte do tempo dá para ter a cor certa', set: { colorCount: [2, 3] } },
      { id: '45', label: '4 ou 5', sub: 'Quase tudo é possível, mas os terrenos custam mais e falta cor com frequência', set: { colorCount: [4, 4] } },
      { id: 'tanto', label: 'Tanto faz', sub: 'Quero o que combinar comigo', set: { colorCount: null } },
    ],
  },
  {
    id: 'motor', title: 'O que faz seu deck ganhar força ao longo da partida?',
    options: [
      motor('draw', 'Comprar mais cartas', 'Ter mais cartas na mão que os outros', { U: 0.2 }),
      motor('landfall', 'Terrenos com efeito', 'Cada terreno que você joga faz alguma coisa a mais', { G: 0.3 }),
      motor('blink', 'Repetir efeitos de entrada', 'Criaturas com efeito ao entrar em campo, que você tira e põe de volta para repetir', { W: 0.15, U: 0.15 }),
      motor('counters', 'Criaturas que crescem', 'Elas ficam um pouco maiores a cada turno, e o crescimento é permanente', { G: 0.2, W: 0.1 }),
      motor('permanents', 'Artefatos e encantamentos', 'Peças na mesa que se combinam entre si', { W: 0.1 }),
      motor('lifegain', 'Ganhar vida', 'Ganhar vida e usar isso a seu favor', { W: 0.2, B: 0.1 }),
      { id: 'tanto', label: 'Tanto faz', sub: 'Qualquer coisa que funcione', w: {} },
    ],
  },
  {
    id: 'mesa', title: 'Numa partida de quatro pessoas, você costuma…', hint: 'No Commander todo mundo joga contra todo mundo, e vence quem sobrar.',
    options: [
      { id: 'aggro', label: 'Atacar quem está mais fraco desde cedo', w: { table: { aggro: 1 } } },
      { id: 'engine', label: 'Ignorar os outros e montar sua estratégia', w: { table: { engine: 1 } } },
      { id: 'reactive', label: 'Guardar respostas e punir quem está ganhando', w: { table: { reactive: 1 } } },
      { id: 'politics', label: 'Negociar e fazer acordos', w: { table: { politics: 1 } } },
    ],
  },
  {
    id: 'familia', title: 'Quer um deck focado num tipo de criatura?', hint: 'Elfos, dragões, zumbis… Criaturas do mesmo tipo se fortalecem juntas.',
    options: [
      ...Object.entries(FAMILIES).map(([id, [label, sub]]) => ({ id, label, sub, set: { family: id } })),
      { id: 'nenhuma', label: 'Não, prefiro misturar', sub: 'Sem foco em um tipo de criatura', set: { family: null } },
    ],
  },
  { id: 'tribo', title: 'Qual tipo?', hint: 'Mostramos só tipos com comandantes suficientes.', when: (a) => a.familia?.[0] && a.familia[0] !== 'nenhuma', dynamic: 'tribes' },
  {
    id: 'complexidade', title: 'Quanta decisão por turno você quer?',
    options: [
      { id: '1', label: 'Pouca', sub: 'Plano claro, poucas escolhas', set: { complexity: 1 } },
      { id: '2', label: 'Média', sub: 'Algumas decisões e efeitos para acompanhar', set: { complexity: 2 } },
      { id: '3', label: 'Bastante', sub: 'Vários efeitos acontecendo, a ordem das jogadas importa', set: { complexity: 3 } },
      { id: '4', label: 'Muita', sub: 'Adoro calcular cada jogada e cada interação', set: { complexity: 4 } },
    ],
  },
  {
    id: 'orcamento', title: 'Quanto você quer investir no deck?', hint: 'Preço da versão barata do deck, carta por carta, em reais aproximados.',
    options: [
      { id: 'economico', label: 'Econômico', sub: 'Até R$ 150', set: { budget: [0, 150] } },
      { id: 'intermediario', label: 'Intermediário', sub: 'De R$ 150 a R$ 300', set: { budget: [150, 300] } },
      { id: 'investimento', label: 'Investimento', sub: 'Acima de R$ 300', set: { budget: [300, Infinity] } },
      { id: 'livre', label: 'Sem limite', sub: 'Só quero saber qual é o meu', set: { budget: [0, Infinity] } },
    ],
  },
];

export const visibleQuestions = (answers) => QUESTIONS.filter((q) => !q.when || q.when(answers));
export function optionsFor(q, answers, extra) {
  if (q.optionsBy) return q.optionsBy(answers);
  if (q.dynamic === 'tribes') return extra.tribeOptions(answers.familia?.[0]);
  return q.options;
}
