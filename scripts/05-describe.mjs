// Passo 5: escreve em PT-BR um resumo e um plano de jogo em 3 passos para cada comandante,
// a partir do perfil (estratégias, motor, tribo) e das cartas de maior sinergia da lista barata.
import path from 'node:path';
import { readJSON, writeJSON, getJSON, DATA } from './lib.mjs';
import { STRATEGIES, MOTORS, TRIBES } from './taxonomy.mjs';

const COLOR = { W: 'branco', U: 'azul', B: 'preto', R: 'vermelho', G: 'verde' };
const GUILD = { WU: 'Azorius', UB: 'Dimir', BR: 'Rakdos', RG: 'Gruul', WG: 'Selesnya', WB: 'Orzhov', UR: 'Izzet', BG: 'Golgari', WR: 'Boros', UG: 'Simic',
  WUB: 'Esper', UBR: 'Grixis', BRG: 'Jund', WRG: 'Naya', WUG: 'Bant', WBG: 'Abzan', WUR: 'Jeskai', UBG: 'Sultai', WBR: 'Mardu', URG: 'Temur' };
function colorPhrase(ci) {
  if (!ci.length) return 'incolor';
  if (ci.length === 1) return `mono-${COLOR[ci[0]]}`;
  if (ci.length >= 4) return ci.length === 5 ? 'de cinco cores' : `de quatro cores (sem ${COLOR['WUBRG'.split('').find((c) => !ci.includes(c))]})`;
  const k = 'WUBRG'.split('').filter((c) => ci.includes(c)).join('');
  const names = k.split('').map((c) => COLOR[c]);
  return `${names.slice(0, -1).join(', ')} e ${names.at(-1)} (${GUILD[k]})`;
}

const WIN = {
  tokens: ['vencer com um exército de criaturas', 'vence com um exército de criaturas', 'Encha a mesa de criaturas, turno após turno.', 'Fortaleça o exército inteiro de uma vez e ataque com tudo.'],
  voltron: ['transformar o comandante num campeão imbatível', 'transforma o próprio comandante num campeão imbatível', 'Equipe e encante o comandante pra deixá-lo enorme e protegido.', 'Vença com 21 pontos de dano de comandante ou atacando sem parar.'],
  stompy: ['passar por cima da mesa com monstros enormes', 'coloca em campo monstros que ninguém segura', 'Acelere a mana e baixe criaturas enormes antes de todo mundo.', 'Passe por cima dos bloqueadores com os maiores corpos da mesa.'],
  combat: ['atacar mais de uma vez por turno', 'ganha valor a cada ataque e ataca mais de uma vez por turno', 'Monte um time que ganha recompensas toda vez que ataca.', 'Ganhe fases de combate extras e ataque várias vezes no mesmo turno.'],
  poison: ['envenenar os oponentes', 'envenena os oponentes até eles caírem', 'Espalhe marcadores de veneno e use proliferar pra acelerar.', 'Quem chegar a 10 marcadores de veneno está fora do jogo.'],
  aristocrats: ['drenar a vida dos outros sacrificando criaturas', 'sacrifica as próprias criaturas pra drenar a vida dos outros', 'Gere criaturas descartáveis e sacrifique-as pra ganhar valor.', 'Cada morte drena a vida dos oponentes até zerar a mesa.'],
  burn: ['causar dano a todos ao mesmo tempo', 'causa dano a todos os oponentes ao mesmo tempo', 'Cause dano a todos aos poucos, sem precisar atacar.', 'Termine com dano direto que atinge a mesa toda de uma vez.'],
  mill: ['esvaziar o grimório dos oponentes', 'esvazia o grimório dos oponentes', 'Mande cartas do grimório dos oponentes direto pro cemitério.', 'Quem não tiver carta pra comprar perde o jogo.'],
  control: ['controlar a mesa', 'controla a mesa e deixa os outros sem saída', 'Responda às ameaças e tire recursos de quem está na frente.', 'Feche o jogo quando ninguém mais tiver como reagir.'],
  theft: ['usar as cartas dos oponentes contra eles', 'usa as cartas dos próprios oponentes contra eles', 'Roube ou copie as melhores criaturas e mágicas da mesa.', 'Vença com as armas dos seus adversários.'],
  combo: ['vencer de uma vez com um combo', 'monta uma combinação de cartas que vence de uma vez', 'Procure as peças do combo enquanto se protege.', 'Encaixe a sequência infinita e vença no mesmo turno.'],
  spells: ['conjurar uma tempestade de mágicas', 'conjura uma tempestade de mágicas', 'Conjure muitas mágicas baratas e copie as melhores.', 'Encadeie mágicas num turno explosivo.'],
  reanimator: ['trazer criaturas poderosas de volta do cemitério', 'traz criaturas poderosas de volta do cemitério', 'Encha o cemitério com criaturas grandes de propósito.', 'Ressuscite ameaças enormes repetidamente.'],
  chaos: ['deixar o caos decidir a partida', 'deixa o caos e a sorte decidirem a partida', 'Espalhe efeitos aleatórios e embaralhe os planos de todo mundo.', 'Aproveite a confusão quando a sorte virar a seu favor.'],
  altwin: ['vencer cumprindo uma condição especial', 'vence cumprindo uma condição especial', 'Construa as condições que a carta pede.', 'Cumpra a condição e vença na hora.'],
};
const MOTOR = {
  draw: 'comprando muitas cartas', landfall: 'jogando terrenos que disparam efeitos', blink: 'fazendo criaturas saírem e voltarem do campo',
  counters: 'fazendo as criaturas crescerem a cada turno', permanents: 'acumulando artefatos e encantamentos', lifegain: 'ganhando vida a cada turno',
};
const STAPLES = new Set(['Sol Ring', 'Arcane Signet', 'Command Tower', 'Swiftfoot Boots', 'Lightning Greaves', 'Commander\'s Sphere', 'Mind Stone', 'Fellwar Stone', 'Thought Vessel', 'Wayfarer\'s Bauble', 'Cultivate', 'Kodama\'s Reach', 'Rampant Growth', 'Exotic Orchard', 'Path of Ancestry', 'Evolving Wilds', 'Terramorphic Expanse']);
const top = (o) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]);

const index = readJSON(path.join(DATA, 'commanders.json'));
for (const e of index) {
  const f = path.join(DATA, 'commanders', `${e.slug}.json`);
  const det = readJSON(f);
  const short = e.name.split(' // ')[0].split(',')[0];
  const [s1, s2] = top(e.strategies).map(([k]) => k);
  const motor = top(e.motors)[0]?.[0];
  const tribe = top(e.tribes).find(([, w]) => w >= 0.5)?.[0];
  const win = (WIN[s1] || ['','gera vantagem aos poucos até dominar a mesa', 'Desenvolva o campo e gere vantagem a cada turno.', 'Use a vantagem acumulada pra fechar o jogo.']).slice(1);

  // cartas-chave: maior sinergia no EDHREC que já estão na lista barata
  const page = await getJSON(`https://json.edhrec.com/pages/commanders/${e.slug}.json`);
  const inBudget = new Set((det.budget?.cards || []).filter((c) => c.cat !== 'Terrenos').map((c) => c.name));
  const key = (page?.container?.json_dict?.cardlists || []).flatMap((l) => l.cardviews || [])
    .filter((v) => inBudget.has(v.name) && !STAPLES.has(v.name))
    .sort((a, b) => (b.synergy || 0) - (a.synergy || 0)).map((v) => v.name)
    .filter((n, i, a) => a.indexOf(n) === i).slice(0, 4);

  const tribeTxt = tribe ? ` de ${TRIBES[tribe][1]}` : '';
  const summary = `${short} lidera um deck ${colorPhrase(e.colors)}${tribeTxt} que ${win[0]}` +
    (motor ? `, ${MOTOR[motor]}.` : '.') + (s2 && WIN[s2] && s2 !== s1 ? ` Também pode ${WIN[s2][0]}.` : '');
  const start = e.cmc >= 6
    ? `${short} custa ${e.cmc} de mana: use os primeiros turnos acelerando a mana pra chegar nele cedo.`
    : `${short} custa ${e.cmc} de mana: entra cedo em campo e já começa a gerar vantagem.`;
  const mid = win[1] + (key.length ? ` Cartas que brilham aqui: ${key.slice(0, 3).join(', ')}.` : '');
  // mantém o que os passos 6 e 7 acrescentam (pontos fortes e fracos, explicação da habilidade)
  det.about = {
    ...det.about,
    summary,
    steps: [{ title: 'Começo', text: start }, { title: 'Meio', text: mid }, { title: 'Como fecha', text: win[2] }],
    keyCards: key,
    generated: true,
  };
  e.summary = summary;
  writeJSON(f, det);
}
writeJSON(path.join(DATA, 'commanders.json'), index);
console.log('Descrições geradas:', index.length);
