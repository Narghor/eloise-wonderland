// -----------------------------------------------
// THE PLACES, WHAT HIDES UNDER THE LEAVES, WHO WALKS BY, THE UPGRADES
// -----------------------------------------------

export type SceneKind = 'path' | 'deck' | 'orchard' | 'fountain' | 'bench' | 'bridge' | 'garden' | 'forest' | 'school' | 'bandstand' | 'zen' | 'carousel';

export interface Zone {
  id: string;
  name: string;
  scene: SceneKind;
  /** Leaves on the ground when fully covered, at level 1. */
  leaves: number;
  /** Leaf colours of this place's trees. */
  palette: string[];
  /** The snail shows up here (damp places). */
  snails: boolean;
  /** Gold leaves for each level cleared. */
  levelReward: number;
  /** House decoration won when the place is spotless (last level). */
  spotlessDeco: string;
}

export const ZONES: Zone[] = [
  { id: 'path', name: 'L’allée des ginkgos', scene: 'path', leaves: 650, palette: ['#ffd23f', '#f2c94c', '#e8b23a', '#f7dc6f', '#d9a22a'], snails: false, levelReward: 80, spotlessDeco: 'deco-ginkgo-frame' },
  { id: 'deck', name: 'La terrasse aux érables', scene: 'deck', leaves: 800, palette: ['#e8322a', '#c9402e', '#e06a3a', '#f09a3c', '#a83a2a'], snails: false, levelReward: 110, spotlessDeco: 'deco-maple-wreath' },
  { id: 'orchard', name: 'Le verger', scene: 'orchard', leaves: 950, palette: ['#e8a33a', '#d9772b', '#c4532a', '#f2c94c', '#9aa83a'], snails: false, levelReward: 150, spotlessDeco: 'deco-apple-basket' },
  { id: 'fountain', name: 'La fontaine', scene: 'fountain', leaves: 1100, palette: ['#d94f3a', '#e8763a', '#b8402e', '#f0a03c', '#ffd23f'], snails: true, levelReward: 200, spotlessDeco: 'deco-fountain-print' },
  { id: 'bench', name: 'Le banc des amoureux', scene: 'bench', leaves: 1250, palette: ['#e8b23a', '#d98a2c', '#b86a2a', '#f4d36a', '#c9402e'], snails: true, levelReward: 260, spotlessDeco: 'deco-bench-heart' },
  { id: 'bridge', name: 'Le petit pont', scene: 'bridge', leaves: 1400, palette: ['#c9402e', '#e06a3a', '#f09a3c', '#a83a2a', '#8e5ad8'], snails: true, levelReward: 340, spotlessDeco: 'deco-autumn-garland' },
  // Added later, at the end: the order is the chain that opens them.
  { id: 'garden', name: 'Le potager', scene: 'garden', leaves: 1550, palette: ['#c4782e', '#a85a26', '#d9a04a', '#8a5a2a', '#b98a52'], snails: true, levelReward: 430, spotlessDeco: 'deco-garden-crate' },
  { id: 'forest', name: 'Le chemin des champignons', scene: 'forest', leaves: 1700, palette: ['#e8c03a', '#c76a24', '#9a3a1e', '#7a8a2a', '#f2d878'], snails: true, levelReward: 530, spotlessDeco: 'deco-mushroom-lamp' },
  { id: 'school', name: 'La cour de l’école', scene: 'school', leaves: 1850, palette: ['#e8a83a', '#d07a2a', '#b05a26', '#f0c860', '#9aa040'], snails: false, levelReward: 650, spotlessDeco: 'deco-school-slate' },
  { id: 'bandstand', name: 'Le kiosque à musique', scene: 'bandstand', leaves: 2000, palette: ['#d9a85a', '#c8903a', '#a8703a', '#e8c890', '#8a5a32'], snails: false, levelReward: 790, spotlessDeco: 'deco-kiosk-poster' },
  { id: 'zen', name: 'Le jardin japonais', scene: 'zen', leaves: 2150, palette: ['#d8202a', '#ff4a3a', '#b0182e', '#f07a2a', '#e8406a'], snails: true, levelReward: 950, spotlessDeco: 'deco-paper-lantern' },
  { id: 'carousel', name: 'Le manège', scene: 'carousel', leaves: 2300, palette: ['#b0306a', '#7a2a5a', '#e0602a', '#f2b53a', '#8e5ad8'], snails: false, levelReward: 1130, spotlessDeco: 'deco-carousel-horse' },
];

/** Clearing this level makes a place spotless (its house decoration); the levels go on after it, with no end. */
export const SPOTLESS_LEVEL = 10;
/** The next place opens when the previous one reaches this level. */
export const OPEN_AT_LEVEL = 3;

/** Each level adds this share of leaves on the ground (plus a part growing with the square of the level) and of leaf value. */
export const LEVEL_LEAVES = 0.25;
export const LEVEL_LEAVES_SQUARED = 0.02;
export const LEVEL_VALUE = 0.1;
/** Leaves on screen at most: a phone stutters past it. Bigger levels then get more carpets, not bigger ones. */
export const MAX_CARPET = 6000;

/** A level is a run of carpets: clean the whole ground, the wind lays the next carpet. */
export const CARPET = (leaves: number, level: number) =>
  Math.min(MAX_CARPET, Math.round(leaves * (1 + LEVEL_LEAVES * (level - 1) + LEVEL_LEAVES_SQUARED * (level - 1) ** 2)));
export const CARPETS = (level: number) => 1 + Math.ceil(level / 2);
export const LEVEL_GOAL = (leaves: number, level: number) => CARPET(leaves, level) * CARPETS(level);

/** Where and when a rare leaf is being looked for. */
export interface RareContext {
  time: string;
  zone: string;
  level: number;
}

export interface RareLeaf {
  id: string;
  name: string;
  color: string;
  note: string;
  /** The second page of the herbarium. */
  page?: 2;
  /** Told in the herbarium before it is found. */
  hint?: string;
  /** Only drawn on a carpet when this says so; never drawn when it always says no (given another way). */
  when?: (c: RareContext) => boolean;
}

export const RARE_CHANCE = 1 / 180;
/** Golden leaves: rare, worth a lot, not for the herbarium. */
export const GOLDEN_CHANCE = 1 / 70;
export const GOLDEN_VALUE = 15;
/**
 * Golden leaves that fill the golden gauge (full, the next carpet falls all golden): this share of a carpet,
 * so the gauge takes the same number of carpets in a small place and a big one. The Clover speeds it up.
 */
export const GOLDEN_GAUGE = (carpet: number) => Math.max(10, Math.round(carpet / 14));
/** The star leaf, hidden under some carpets: finding it fills this share of the golden gauge. */
export const STAR_CHANCE = 0.5;
export const STAR_GAUGE_SHARE = 0.25;
/** The mega star, rarer: finding it fills the golden gauge at once. */
export const MEGA_STAR_CHANCE = 0.12;
/** Chance a squirrel snatches a treasure just found; caught in time, it pays the treasure twice. */
export const THIEF_CHANCE = 0.25;
/** The thief runs this fast (place units per second), toward the far edge, and stays on screen at least this long. */
export const THIEF_SPEED = 210;
export const THIEF_MIN_MS = 1600;
/** TEST: a squirrel thief every ~6 s on the local dev server only, to judge its speed. Set to false once judged. */
export const TEST_THIEF_EVERY_6S = false;
/** The golden butterfly zigzags across fast; touching it fills this share of the golden gauge. */
export const BUTTERFLY_MS = 2600;
export const BUTTERFLY_GAUGE_SHARE = 0.15;
/** Catching the butterfly may also give the rainbow leaf. */
export const RAINBOW_CHANCE = 0.35;
/** A random event is a rare creature (owl, deer, rabbit, by time of day) this often. */
export const RARE_CRITTER_CHANCE = 0.15;
/** Catching a creature fills this share of the golden gauge (worth the same at every level). */
export const CRITTER_GAUGE_SHARE = 0.05;
export const RARE_CRITTER_GAUGE_SHARE = 0.3;
/** A finished collection gives this decoration for the house. */
export const COLLECTION_REWARDS = {
  herbarium: 'deco-herbarium-book',
  herbarium2: 'deco-rainbow-leaf',
  treasures: 'deco-treasure-shelf',
  critters: 'deco-critter-portrait',
} as const;

export const RARE_LEAVES: RareLeaf[] = [
  { id: 'maple', name: 'Érable rouge', color: '#ff2a3a', note: 'Rouge comme une joue qui a froid.' },
  { id: 'ginkgo', name: 'Ginkgo d’or', color: '#ffe14a', note: 'Elle a la forme d’un petit éventail.' },
  { id: 'frost', name: 'Feuille de givre', color: '#d8f0ff', note: 'Elle fond presque quand on la touche.' },
  { id: 'heart', name: 'Feuille-cœur', color: '#ff7fae', note: 'Un cœur parfait, comme dessiné exprès.' },
  { id: 'violet', name: 'Liquidambar violet', color: '#9b5de5', note: 'Les plus belles couleurs de l’automne.' },
  { id: 'silver', name: 'Bouleau argenté', color: '#e4e8ee', note: 'Elle brille comme une pièce.' },
  { id: 'clover', name: 'Trèfle à quatre feuilles', color: '#3fbf5a', note: 'Égaré parmi les feuilles. Porte-bonheur !' },
  { id: 'sun', name: 'Feuille de soleil', color: '#ff9e2c', note: 'Elle garde la chaleur de l’été.' },
  { id: 'sakura', name: 'Pétale de cerisier', color: '#ffc4dd', note: 'Venu du printemps, on ne sait comment.' },
  { id: 'night', name: 'Feuille de nuit', color: '#3a4a8a', note: 'On ne la trouve qu’une fois le soleil couché.', when: (c) => c.time === 'night' },
  { id: 'moon', page: 2, name: 'Feuille de lune', color: '#c9d4ff', note: 'Pâle et argentée, elle brille dans le noir.', hint: 'Seulement la nuit', when: (c) => c.time === 'night' },
  { id: 'dawn', page: 2, name: 'Feuille d’aube', color: '#ffb38a', note: 'Encore rose de la lumière du matin.', hint: 'Seulement au lever du soleil', when: (c) => c.time === 'dawn' },
  { id: 'lily', page: 2, name: 'Feuille de nénuphar', color: '#5fc7a8', note: 'Elle a flotté jusqu’ici, toute ronde.', hint: 'Près de l’eau : la fontaine, le petit pont ou le jardin japonais', when: (c) => c.zone === 'fountain' || c.zone === 'bridge' || c.zone === 'zen' },
  { id: 'blossom', page: 2, name: 'Feuille de pommier en fleur', color: '#ffd1e6', note: 'Une feuille avec une fleur encore accrochée.', hint: 'Au verger', when: (c) => c.zone === 'orchard' },
  { id: 'ancient', page: 2, name: 'Feuille ancienne', color: '#a08060', note: 'Elle a vu passer cent automnes.', hint: 'À partir du niveau 8', when: (c) => c.level >= 8 },
  { id: 'goldbar', page: 2, name: 'Feuille d’or massif', color: '#ffb000', note: 'Lourde comme un lingot, elle ne s’envole jamais.', hint: 'Cachée dans un tapis doré', when: () => false },
  { id: 'rainbow', page: 2, name: 'Feuille arc-en-ciel', color: '#ff7fae', note: 'Le papillon doré l’a laissée tomber.', hint: 'Parfois, en attrapant le papillon doré', when: () => false },
  { id: 'crystal', page: 2, name: 'Feuille de cristal', color: '#bff3ff', note: 'Transparente, elle fait des arcs-en-ciel au soleil.', hint: 'Sous une méga feuille étoile', when: () => false },
];

// -----------------------------------------------
// TREASURES UNDER THE LEAVES
// -----------------------------------------------

export interface Treasure {
  id: string;
  name: string;
  icon: string;
  /** Relative chance among the treasures. */
  weight: number;
  /** Gold leaves it gives. */
  gold: number;
  note: string;
  /** Only buried from this level on. */
  minLevel?: number;
}

export const TREASURES: Treasure[] = [
  { id: 'acorn', name: 'Gland', icon: '🌰', weight: 30, gold: 5, note: 'Un écureuil l’a sûrement oublié.' },
  { id: 'mushroom', name: 'Champignon', icon: '🍄', weight: 18, gold: 8, note: 'Tout rond, tout rouge, à ne pas manger !' },
  { id: 'feather', name: 'Plume', icon: '🪶', weight: 14, gold: 10, note: 'Une plume douce comme un nuage.' },
  { id: 'pinecone', name: 'Pomme de pin', icon: '🌲', weight: 14, gold: 8, note: 'Parfaite pour décorer une table.' },
  { id: 'marble', name: 'Bille', icon: '🔮', weight: 8, gold: 20, note: 'Perdue par un enfant il y a longtemps.' },
  { id: 'coin', name: 'Vieille pièce', icon: '🪙', weight: 7, gold: 30, note: 'Elle date d’une autre époque.' },
  { id: 'key', name: 'Petite clé', icon: '🗝️', weight: 4, gold: 40, note: 'Elle ouvre sûrement quelque chose…' },
  { id: 'ring', name: 'Bague', icon: '💍', weight: 2, gold: 80, note: 'Quelqu’un doit la chercher partout.' },
  { id: 'gem', name: 'Pierre précieuse', icon: '💎', weight: 1, gold: 150, note: 'Elle scintille même sous les feuilles.' },
  { id: 'compass', name: 'Boussole', icon: '🧭', weight: 3, gold: 200, note: 'Elle indique toujours le plus gros tas.', minLevel: 4 },
  { id: 'letter', name: 'Vieille lettre', icon: '💌', weight: 3, gold: 220, note: 'Une lettre d’amour jamais envoyée.', minLevel: 5 },
  { id: 'musicbox', name: 'Boîte à musique', icon: '🎶', weight: 2, gold: 350, note: 'Elle joue encore une petite valse.', minLevel: 6 },
  { id: 'locket', name: 'Médaillon', icon: '📿', weight: 2, gold: 400, note: 'Il y a une minuscule photo dedans.', minLevel: 7 },
  { id: 'telescope', name: 'Longue-vue', icon: '🔭', weight: 1, gold: 600, note: 'Pour regarder les étoiles depuis le banc.', minLevel: 8 },
  { id: 'crown', name: 'Couronne de feuilles', icon: '👑', weight: 1, gold: 1000, note: 'La reine de l’automne l’a laissée là.', minLevel: 9 },
  { id: 'goldenacorn', name: 'Gland d’or', icon: '🌰', weight: 2, gold: 1500, note: 'L’écureuil le plus riche du parc l’a perdu.', minLevel: 8 },
  { id: 'pocketwatch', name: 'Montre à gousset', icon: '⏱️', weight: 2, gold: 1800, note: 'Elle fait encore tic-tac, tout doucement.', minLevel: 9 },
  { id: 'bottle', name: 'Bouteille à message', icon: '🍾', weight: 1, gold: 2500, note: '« À qui trouvera ceci : bel automne ! »', minLevel: 10 },
  { id: 'goldenegg', name: 'Œuf doré', icon: '🥚', weight: 1, gold: 3000, note: 'Personne ne sait quel oiseau l’a pondu.', minLevel: 10 },
];

// -----------------------------------------------
// ORNAMENTS: bought with gold leaves, they decorate a place and make its leaves worth more
// -----------------------------------------------

export interface Ornament {
  id: string;
  name: string;
  icon: string;
  /** Where it stands in the scene, in canvas pixels. */
  x: number;
  y: number;
  /** Price in the first place; later places cost more. */
  price: number;
}

export const ORNAMENTS: Ornament[] = [
  { id: 'flowers', name: 'Pot de fleurs', icon: '🌻', x: 30, y: 452, price: 8000 },
  { id: 'lantern', name: 'Lanterne', icon: '🏮', x: 334, y: 140, price: 20000 },
  { id: 'pumpkin', name: 'Citrouille', icon: '🎃', x: 326, y: 458, price: 45000 },
  { id: 'birdhouse', name: 'Mangeoire à oiseaux', icon: '🐦', x: 26, y: 132, price: 90000 },
];
/** Each place costs this much more than the one before. */
export const ORNAMENT_PLACE_FACTOR = 1.5;
/** Leaf value bonus per ornament in its place. */
export const ORNAMENT_VALUE = 0.05;
export const ornamentPrice = (o: Ornament, placeIndex: number) => Math.round(o.price * ORNAMENT_PLACE_FACTOR ** placeIndex);

/** Hidden treasures per place: this many, plus one per level, up to MAX_TREASURES. */
export const TREASURES_PER_ZONE = 4;
export const MAX_TREASURES = 20;
/** Chance a hidden treasure is a decoration for the house instead. */
export const DECO_CHANCE = 0.06;

// -----------------------------------------------
// LITTLE CREATURES
// -----------------------------------------------

export type CritterId = 'squirrel' | 'hedgehog' | 'robin' | 'ladybug' | 'cat' | 'snail' | 'fox' | 'firefly' | 'butterfly' | 'owl' | 'deer' | 'rabbit';

export interface Critter {
  id: CritterId;
  name: string;
  icon: string;
  note: string;
  /** How to meet it, told in the album before it is met. */
  hint: string;
}

export const CRITTERS: Critter[] = [
  { id: 'squirrel', name: 'Écureuil', icon: '🐿️', note: 'Il file avec sa noisette… et la lâche si on le surprend.', hint: 'Il traverse le parc en courant.' },
  { id: 'hedgehog', name: 'Hérisson', icon: '🦔', note: 'Il dormait bien au chaud sous les feuilles.', hint: 'Il dort sous un gros tas de feuilles.' },
  { id: 'robin', name: 'Rouge-gorge', icon: '🐦', note: 'Il vient voir s’il y a des vers.', hint: 'Il se pose un instant pour picorer.' },
  { id: 'ladybug', name: 'Coccinelle', icon: '🐞', note: 'Sept points. Elle porte bonheur.', hint: 'Elle se promène sur les feuilles.' },
  { id: 'snail', name: 'Escargot', icon: '🐌', note: 'Il prend son temps. Lui aussi.', hint: 'Il vit près de l’eau et des endroits humides.' },
  { id: 'cat', name: 'Chat du voisin', icon: '🐈', note: 'Il vient toujours fêter les grands ménages.', hint: 'Il vient quand un lieu monte de niveau.' },
  { id: 'fox', name: 'Renardeau', icon: '🦊', note: 'Il saute dans les tas de feuilles. Comme nous.', hint: 'Il passe parfois au crépuscule.' },
  { id: 'firefly', name: 'Luciole', icon: '✨', note: 'Une petite lumière dans la nuit.', hint: 'Elle danse la nuit au-dessus des feuilles.' },
  { id: 'butterfly', name: 'Papillon doré', icon: '🦋', note: 'Il ne tient pas en place. L’attraper fait briller la jauge dorée.', hint: 'Il traverse le parc en zigzag, très vite.' },
  { id: 'owl', name: 'Chouette', icon: '🦉', note: 'Elle a cligné de l’œil, puis s’est envolée.', hint: 'Très rare, la nuit : elle ne reste qu’un instant.' },
  { id: 'deer', name: 'Biche', icon: '🦌', note: 'Elle a bondi entre les arbres sans un bruit.', hint: 'Très rare, à l’aube ou au crépuscule : elle passe en courant.' },
  { id: 'rabbit', name: 'Lapin blanc', icon: '🐇', note: 'Toujours pressé, comme celui du conte.', hint: 'Très rare, en journée : il file en zigzag.' },
];

// -----------------------------------------------
// UPGRADES
// -----------------------------------------------

export type UpgradeId = 'basket' | 'rake' | 'value' | 'luck';

export interface Upgrade {
  id: UpgradeId;
  name: string;
  icon: string;
  max: number;
  cost(level: number): number;
  describe(level: number): string;
  /** Past `max`, the upgrade keeps going forever, under this name. */
  endless?: { name: string; icon: string };
}

/** Past an upgrade's classic levels, each step multiplies by `step`. */
const beyond = (level: number, max: number, atMax: number, step: number) => atMax * step ** (level - max);

export const BASKET_SIZE = (level: number) => (level <= 10 ? 250 + level * 150 : Math.round(beyond(level, 10, 1750, 1.3)));
/** Leaves picked by one tap: the touched leaf, then its nearest neighbours. Past the gloves, the leaf blower. */
export const GRAB = (level: number) => (level <= 8 ? [1, 3, 5, 8, 12, 16, 20, 25, 30][level] : Math.round(beyond(level, 8, 30, 1.3)));
/** How far from the finger a tap still finds a leaf, and how far its neighbours may be. */
export const TOUCH_REACH = 12;
/** The blower's reach grows with the square root of its leaves: the leaves it promises are always within reach. */
export const GRAB_REACH = (level: number) => (level <= 8 ? 18 + level * 6 : Math.round(66 * Math.sqrt(GRAB(level) / 30)));
/** Below this many leaves left on a carpet, the last ones shine so nobody hunts for them. */
export const LAST_LEAVES = 25;
/** Leaves in each small pile of a carpet. */
export const PILE_SIZE = 20;
export const LEAF_VALUE = (level: number) => (level <= 8 ? 1 + level * 0.25 : Math.round(beyond(level, 8, 3, 1.15) * 100) / 100);
/** Multiplier on rare leaves, golden leaves and treasures. */
export const LUCK = (level: number) => 1 + level * 0.25;

export const UPGRADES: Upgrade[] = [
  {
    id: 'basket', name: 'Panier', icon: '🧺', max: 10, endless: { name: 'Panier', icon: '🧺' },
    cost: (l) => Math.round(l < 10 ? 1200 * 1.85 ** l : beyond(l, 9, 1200 * 1.85 ** 9, 1.35)),
    describe: (l) => `${BASKET_SIZE(l).toLocaleString('fr-FR')} feuilles`,
  },
  // Kept as 'rake' in saves: the gloves, then the leaf blower.
  {
    id: 'rake', name: 'Gants', icon: '🧤', max: 8, endless: { name: 'Souffleur', icon: '🌬️' },
    cost: (l) => (l === 0 ? 500 : Math.round(l < 8 ? 2100 * 2.08 ** l : beyond(l, 7, 2100 * 2.08 ** 7, 1.35))),
    describe: (l) => `${GRAB(l).toLocaleString('fr-FR')} feuille${GRAB(l) > 1 ? 's' : ''} par toucher`,
  },
  {
    id: 'value', name: 'Compost', icon: '🌱', max: 8, endless: { name: 'Compost', icon: '🌱' },
    cost: (l) => Math.round(l < 8 ? 4500 * 1.95 ** l : beyond(l, 7, 4500 * 1.95 ** 7, 1.4)),
    describe: (l) => `×${LEAF_VALUE(l).toLocaleString('fr-FR')} feuille d’or par feuille`,
  },
  { id: 'luck', name: 'Trèfle', icon: '🍀', max: 6, cost: (l) => Math.round(9000 * 2.2 ** l), describe: (l) => `chance ×${LUCK(l).toLocaleString('fr-FR')} (raretés, trésors)` },
];

/** Leaves drifting down from the trees each second: scenery only, they never land on the heap. */
export const FALL_RATE = 0.6;
/** Gold leaves for one coin, and the coins a day can give. */
export const GOLD_PER_COIN = 80;
export const DAILY_COINS = 40;
