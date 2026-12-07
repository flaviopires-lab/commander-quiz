// Dicionário que traduz as tags do EDHREC para as dimensões do quiz.
// Cada dimensão recebe as tags que a representam; o peso final é o maior peso entre elas.

export const STRATEGIES = {
  tokens:      { label: 'Exército de fichas',       tags: ['tokens', 'go-wide', 'populate', 'anthems', 'weenies', 'hare-apparent', 'saprolings', 'amass', 'myriad', 'convoke'] },
  voltron:     { label: 'Campeão equipado',          tags: ['voltron', 'equipment', 'auras', 'stoneblade', 'commander-matters', 'exalted', 'heroic'] },
  stompy:      { label: 'Monstros enormes',          tags: ['stompy', 'big-mana', 'ramp', 'power-matters', 'power', 'eldrazi', 'annihilator', 'tron', 'x-spells'] },
  combat:      { label: 'Combates extras',           tags: ['extra-combats', 'attack-triggers', 'forced-combat'] },
  poison:      { label: 'Veneno',                    tags: ['infect', 'toxic', 'poison', 'poison-counters'] },
  aristocrats: { label: 'Drenar sacrificando',       tags: ['aristocrats', 'sacrifice', 'lifedrain', 'death-triggers'] },
  burn:        { label: 'Queimar a mesa',            tags: ['burn', 'group-slug', 'pingers', 'self-damage'] },
  mill:        { label: 'Moer o grimório',           tags: ['mill'] },
  control:     { label: 'Trancar a mesa',            tags: ['control', 'stax', 'prison', 'pillow-fort', 'hatebears', 'counterspells', 'land-destruction', 'turbo-fog'] },
  theft:       { label: 'Roubar dos outros',         tags: ['theft', 'clones', 'donate', 'steal'] },
  combo:       { label: 'Combo infinito',            tags: ['combo', 'rube-goldberg', 'ad-nauseam', 'birthing-pod', 'infinite'] },
  spells:      { label: 'Tempestade de mágicas',     tags: ['spellslinger', 'storm', 'spell-copy', 'cantrips', 'all-spells', 'prowess'] },
  reanimator:  { label: 'Ressuscitar mortos',        tags: ['reanimator', 'graveyard', 'self-mill', 'dredge', 'flashback'] },
  altwin:      { label: 'Vitória alternativa',       tags: ['alt-win', 'alternate-win-conditions', 'alternate-win'] },
  chaos:       { label: 'Caos',                      tags: ['chaos', 'coin-flip', 'dice', 'random'] },
};

export const MOTORS = {
  draw:       { label: 'Comprar muitas cartas',      tags: ['card-draw', 'wheels', 'cantrips', 'impulse-draw', 'topdeck', 'draw'] },
  landfall:   { label: 'Terrenos com efeito',        tags: ['landfall', 'lands-matter', 'land-animation'] },
  blink:      { label: 'Entrar e sair do campo',     tags: ['blink', 'etb', 'ltb-effects', 'flicker'] },
  counters:   { label: 'Contadores +1/+1',           tags: ['plus-1-plus-1-counters', 'counters-matter', 'proliferate', 'modified-creatures', 'experience-counters'] },
  permanents: { label: 'Artefatos e encantamentos',  tags: ['artifacts', 'enchantress', 'sagas', 'equipment', 'vehicles', 'treasure', 'affinity', 'historic', 'auras'] },
  lifegain:   { label: 'Ganhar vida',                tags: ['lifegain', 'lifedrain'] },
};

export const TABLE = {
  aggro:    { label: 'Atacar cedo',          tags: ['aggro', 'tempo', 'zoo', 'haste', 'weenies', 'glass-cannon'] },
  engine:   { label: 'Montar uma máquina',   tags: ['midrange', 'good-stuff', 'toolbox', 'triggered-abilities', 'activated-abilities', 'ramp'] },
  reactive: { label: 'Punir quem lidera',    tags: ['control', 'stax', 'pillow-fort', 'counterspells', 'hatebears'] },
  politics: { label: 'Negociar alianças',    tags: ['group-hug', 'politics', 'monarch', 'forced-combat', 'donate', 'goad'] },
};

// Tribos (slug da tag do EDHREC → [família, rótulo, palavra no tipo da carta])
export const TRIBES = {
  dragons: ['feras', 'Dragões', 'Dragon'], hydras: ['feras', 'Hidras', 'Hydra'], dinosaurs: ['feras', 'Dinossauros', 'Dinosaur'], eldrazi: ['feras', 'Eldrazi', 'Eldrazi'],
  zombies: ['sombrios', 'Zumbis', 'Zombie'], vampires: ['sombrios', 'Vampiros', 'Vampire'], spirits: ['sombrios', 'Espíritos', 'Spirit'], demons: ['sombrios', 'Demônios', 'Demon'], horrors: ['sombrios', 'Horrores', 'Horror'],
  elves: ['povos', 'Elfos', 'Elf'], goblins: ['povos', 'Goblins', 'Goblin'], soldiers: ['povos', 'Soldados', 'Soldier'], humans: ['povos', 'Humanos', 'Human'], knights: ['povos', 'Cavaleiros', 'Knight'], ninjas: ['povos', 'Ninjas', 'Ninja'], samurai: ['povos', 'Samurais', 'Samurai'], warriors: ['povos', 'Guerreiros', 'Warrior'], allies: ['povos', 'Aliados', 'Ally'],
  cats: ['bichinhos', 'Gatos', 'Cat'], birds: ['bichinhos', 'Pássaros', 'Bird'], foxes: ['bichinhos', 'Raposas', 'Fox'],
  angels: ['misticos', 'Anjos', 'Angel'], sphinxes: ['misticos', 'Esfinges', 'Sphinx'], faeries: ['misticos', 'Fadas', 'Faerie'], wizards: ['misticos', 'Magos', 'Wizard'], druids: ['misticos', 'Druidas', 'Druid'], clerics: ['misticos', 'Clérigos', 'Cleric'], elementals: ['misticos', 'Elementais', 'Elemental'],
  pirates: ['mar-maquinas', 'Piratas', 'Pirate'], merfolk: ['mar-maquinas', 'Tritões', 'Merfolk'], constructs: ['mar-maquinas', 'Construtos', 'Construct'],
};
export const TRIBE_FAMILIES = { feras: 'Feras lendárias', sombrios: 'Sombrios', povos: 'Povos e guerreiros', bichinhos: 'Bichinhos', misticos: 'Místicos', 'mar-maquinas': 'Mar e máquinas' };

// ── Versão 2 (motor novo) ──────────────────────────────────────────────────
// Cada tag pertence a uma dimensão só. Antes, tags como "equipment", "ramp" e "control"
// contavam em duas dimensões ao mesmo tempo.
export const STRATEGIES_V2 = {
  tokens:      ['tokens', 'go-wide', 'populate', 'anthems', 'weenies', 'hare-apparent', 'saprolings', 'amass', 'myriad', 'convoke'],
  voltron:     ['voltron', 'equipment', 'auras', 'stoneblade', 'commander-matters', 'exalted', 'heroic'],
  stompy:      ['stompy', 'big-mana', 'power-matters', 'power', 'eldrazi', 'annihilator', 'tron', 'x-spells'],
  combat:      ['extra-combats', 'attack-triggers'],
  poison:      ['infect', 'toxic', 'poison', 'poison-counters'],
  aristocrats: ['aristocrats', 'sacrifice', 'lifedrain', 'death-triggers'],
  burn:        ['burn', 'group-slug', 'pingers', 'self-damage'],
  mill:        ['mill'],
  control:     ['control', 'stax', 'prison', 'pillow-fort', 'hatebears', 'counterspells', 'land-destruction', 'turbo-fog'],
  theft:       ['theft', 'clones', 'steal'],
  combo:       ['combo', 'rube-goldberg', 'ad-nauseam', 'birthing-pod', 'infinite'],
  spells:      ['spellslinger', 'storm', 'spell-copy', 'cantrips', 'all-spells', 'prowess'],
  reanimator:  ['reanimator', 'graveyard', 'self-mill', 'dredge', 'flashback'],
  altwin:      ['alt-win', 'alternate-win-conditions', 'alternate-win'],
  chaos:       ['chaos', 'coin-flip', 'dice', 'random'],
};
export const MOTORS_V2 = {
  draw:       ['card-draw', 'wheels', 'impulse-draw', 'topdeck', 'draw'],
  landfall:   ['landfall', 'lands-matter', 'land-animation'],
  blink:      ['blink', 'etb', 'ltb-effects', 'flicker'],
  counters:   ['plus-1-plus-1-counters', 'counters-matter', 'proliferate', 'modified-creatures', 'experience-counters'],
  permanents: ['artifacts', 'enchantress', 'sagas', 'vehicles', 'treasure', 'affinity', 'historic'],
  lifegain:   ['lifegain'],
};
// "reactive" agora vem de jogar no turno dos outros (flash, tempo); control/stax ficam só na estratégia control
export const TABLE_V2 = {
  aggro:    ['aggro', 'zoo', 'haste', 'glass-cannon'],
  engine:   ['midrange', 'good-stuff', 'toolbox', 'triggered-abilities', 'activated-abilities', 'ramp'],
  reactive: ['flash', 'tempo'],
  politics: ['group-hug', 'politics', 'monarch', 'forced-combat', 'donate', 'goad'],
};
// Plural de cada tipo, para a regra do texto da carta
export const TRIBE_PLURAL = { Elf: 'Elves', Ally: 'Allies', Fox: 'Foxes', Sphinx: 'Sphinxes', Samurai: 'Samurai', Merfolk: 'Merfolk', Eldrazi: 'Eldrazi' };
