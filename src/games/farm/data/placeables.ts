import { atLevel, type BuildingId, type CartId, type DecorId, type ItemId, type JoinFamily, type MachineId, type ObstacleId, type PenId, type PlaceableId, type ProjectDecorId, type ProjectId, type TreeId, type Unlock } from './types';

// -----------------------------------------------
// EVERYTHING THAT STANDS ON THE MAP (docs/ferme.md 4.2)
// -----------------------------------------------
// Fields, pens, machines, trees, decorations and the wild share one shape and one code to be bought, placed,
// moved, turned and stored. `size` is the size seen from the front; a quarter turn swaps it.

export type PlaceableKind = 'field' | 'pen' | 'machine' | 'tree' | 'deco' | 'obstacle' | 'mailbox' | 'cart' | 'pond';

export interface Placeable {
  id: PlaceableId;
  name: string;
  kind: PlaceableKind;
  size: [number, number];
  /** Eloisettes; fields and obstacles have their own price rules. */
  price: number;
  unlock: Unlock;
  /** How many may stand on the map at once. */
  maxCount?: number;
  /** Flat on the ground (paths): drawn under everything, walked over. */
  flat?: boolean;
  /** Found first in Gaston's parcels; once in the album, more copies are bought like any decoration. */
  treasure?: boolean;
  /** Joins its neighbours of this family (wearing the same skin, when the family has skins; farmJoins.ts): one tile, never turned. */
  joins?: JoinFamily;
  /** A small decoration may sit on it (farmMap.ts, docs/ferme.md 16): one at a time. */
  carries?: boolean;
  /** Stands on the ground, or sits on a decoration that carries. */
  perches?: boolean;
  /** No longer sold; its id stays for old saves, which turn it into something else on load (farmSave.ts). */
  retired?: boolean;
  /** A big, very dear decoration, one per farm: where the Eloisettes go once everything else is bought (docs/ferme.md 23). */
  showpiece?: boolean;
  /**
   * Takes the same ground whichever way it is turned: a tall piece on its base row (a well, a swing), its drawing
   * rising over the tiles behind, as a tree's foliage does.
   */
  turnsInPlace?: boolean;
}

/** Machines and pens: their copies open with the levels (COPY_LEVELS), not with a fixed count. */
const machine = (id: MachineId, name: string, level: number, price: number): Placeable => ({ id, name, kind: 'machine', size: [2, 2], price, unlock: atLevel(level) });
const pen = (id: PenId, name: string, level: number, price: number): Placeable => ({ id, name, kind: 'pen', size: [3, 3], price, unlock: atLevel(level) });
/** A tree stands on its trunk's tile; its crown spreads over the tiles around, so a path may run behind it. */
const tree = (id: TreeId, name: string, level: number, price: number, maxCount: number): Placeable => ({ id, name, kind: 'tree', size: [1, 1], price, unlock: atLevel(level), maxCount });
const deco = (id: DecorId, name: string, size: [number, number], price: number, level: number, flat = false): Placeable => ({ id, name, kind: 'deco', size, price, unlock: atLevel(level), ...(flat ? { flat } : {}) });
const showpiece = (id: DecorId, name: string, size: [number, number], price: number, level: number): Placeable => ({ ...deco(id, name, size, price, level), maxCount: 1, showpiece: true });
const treasure = (id: DecorId, name: string, size: [number, number], price: number): Placeable => ({ id, name, kind: 'deco', size, price, unlock: atLevel(1), treasure: true });
/** A decoration its great project gives; sold like any other once the project is done. */
const projectDecor = (id: ProjectDecorId, name: string, size: [number, number], price: number, project: ProjectId): Placeable => ({ id, name, kind: 'deco', size, price, unlock: { project } });
const wild = (id: ObstacleId, name: string, size: [number, number]): Placeable => ({ id, name, kind: 'obstacle', size, price: 0, unlock: atLevel(1) });

export const PLACEABLES: readonly Placeable[] = [
  { id: 'field', name: 'Champ', kind: 'field', size: [1, 1], price: 0, unlock: atLevel(1) },
  machine('cookiery', 'Cookiterie', 2, 40),
  machine('mill', 'Moulin', 4, 60),
  machine('bakery', 'Fournil', 4, 120),
  machine('dairy', 'Laiterie', 7, 200),
  machine('refinery', 'Sucrerie', 9, 250),
  machine('press', 'Pressoir', 10, 300),
  machine('jamKitchen', 'Confiturerie', 11, 350),
  machine('spinning', 'Filature', 13, 400),
  machine('candyShop', 'Confiserie', 14, 450),
  machine('sewing', 'Atelier de couture', 18, 600),
  machine('iceCream', 'Glacier', 20, 700),
  machine('soapWorks', 'Savonnerie', 22, 800),
  machine('creperie', 'Crêperie', 25, 900),
  pen('coop', 'Poulailler', 2, 60),
  pen('cowshed', 'Étable', 6, 250),
  pen('sheepfold', 'Bergerie', 8, 350),
  pen('pigsty', 'Porcherie', 10, 450),
  pen('hive', 'Rucher', 12, 400),
  pen('goatShed', 'Chèvrerie', 16, 600),
  pen('duckPond', 'Mare aux canards', 19, 700),
  pen('hutch', 'Clapier', 23, 850),
  tree('hazel', 'Noisetier', 5, 150, 3),
  tree('apple', 'Pommier', 9, 120, 4),
  tree('cherry', 'Cerisier', 18, 300, 4),
  // Decorations (docs/ferme.md 7.6): purely decorative in lot 1.
  { ...deco('fence', 'Barrière en bois', [1, 1], 5, 1), joins: 'fence', carries: true },
  { ...deco('fenceGate', 'Portillon', [1, 1], 15, 1), joins: 'fence' },
  { ...deco('pathDirt', 'Chemin de terre', [1, 1], 2, 1, true), joins: 'pathDirt' },
  { ...deco('hedge', 'Haie', [1, 1], 8, 2), joins: 'hedge' },
  deco('flowersPink', 'Parterre de roses', [1, 1], 12, 2),
  { ...deco('pathStone', 'Chemin pavé', [1, 1], 4, 2, true), joins: 'pathStone' },
  deco('flowersYellow', 'Parterre de boutons-d’or', [1, 1], 12, 3),
  { ...deco('flowerPot', 'Pot de fleurs', [1, 1], 15, 3), perches: true },
  deco('scarecrow', 'Épouvantail', [1, 1], 30, 3),
  deco('flowersWhite', 'Parterre de marguerites', [1, 1], 12, 4),
  { ...deco('bench', 'Banc', [2, 1], 40, 4), carries: true },
  { ...deco('well', 'Puits', [2, 1], 120, 5), carries: true, turnsInPlace: true },
  { ...deco('logPile', 'Tas de bûches', [2, 1], 25, 5), carries: true },
  deco('wheelbarrow', 'Brouette', [1, 1], 35, 6),
  // The decorative apple tree became the fruit tree 'apple' (lot 2): placed ones turn into it on load.
  { ...deco('appleTree', 'Pommier', [2, 2], 90, 7), retired: true },
  { ...deco('lantern', 'Lanterne', [1, 1], 60, 8), perches: true },
  { ...deco('birdhouse', 'Nichoir', [1, 1], 45, 9), perches: true },
  deco('pond', 'Petite mare', [2, 2], 150, 10),
  // The big lot of 16/11 (docs/ferme.md 23): something at every level up to 21, cheap enough to place by the dozen.
  deco('tulips', 'Massif de tulipes', [1, 1], 20, 5),
  { ...deco('pathFlag', 'Chemin dallé', [1, 1], 6, 6, true), joins: 'pathFlag' },
  { ...deco('wateringCan', 'Arrosoir', [1, 1], 30, 6), perches: true },
  deco('flowerBarrel', 'Tonneau fleuri', [1, 1], 60, 6),
  deco('lavender', 'Touffe de lavande', [1, 1], 25, 7),
  { ...deco('candleJar', 'Photophore', [1, 1], 40, 7), perches: true },
  deco('picnicTable', 'Table de pique-nique', [2, 1], 300, 8),
  deco('sunflowers', 'Tournesols', [1, 1], 30, 9),
  { ...deco('pathGravel', 'Allée de gravier', [1, 1], 5, 9, true), joins: 'pathGravel' },
  deco('birdBath', 'Bain d’oiseaux', [1, 1], 250, 9),
  deco('lamppost', 'Lampadaire', [1, 1], 350, 10),
  deco('deckChair', 'Chaise longue', [2, 1], 500, 11),
  deco('weathervane', 'Girouette', [1, 1], 400, 11),
  deco('hydrangeas', 'Hortensias', [1, 1], 40, 12),
  { ...deco('pathPlank', 'Chemin de planches', [1, 1], 10, 13, true), joins: 'pathPlank' },
  deco('parasol', 'Parasol', [1, 1], 400, 13),
  deco('lilyPond', 'Bassin aux nénuphars', [2, 2], 2000, 14),
  deco('climbingRose', 'Rosier grimpant', [1, 1], 120, 15),
  deco('stringLights', 'Guirlande lumineuse', [2, 1], 800, 15),
  deco('hammock', 'Hamac', [2, 1], 1500, 16),
  deco('flowerCart', 'Charrette fleurie', [2, 1], 1200, 17),
  deco('planter', 'Jardinière', [2, 1], 200, 18),
  deco('gardenBridge', 'Pont de jardin', [3, 2], 5000, 19),
  deco('porchSwing', 'Balancelle', [2, 1], 3000, 21),
  // Lot 3 (docs/ferme.md 27): half where the player is now, half for levels 22 to 30, which opened nothing.
  { ...deco('torch', 'Torche', [1, 1], 25, 6), perches: true },
  deco('steppingStones', 'Pas japonais', [1, 1], 8, 7, true),
  { ...deco('stoneWall', 'Muret de pierre', [1, 1], 20, 8), joins: 'wall', carries: true },
  deco('topiaryBall', 'Topiaire en boule', [1, 1], 150, 12),
  deco('hopscotch', 'Marelle', [2, 1], 60, 14, true),
  { ...deco('fireflyJar', 'Bocal à lucioles', [1, 1], 300, 16), perches: true },
  deco('sundial', 'Cadran solaire', [1, 1], 600, 17),
  deco('wickerSet', 'Salon en osier', [2, 1], 1500, 19),
  deco('sandbox', 'Bac à sable', [2, 1], 1000, 20),
  deco('topiaryRabbit', 'Topiaire lapin', [1, 1], 1500, 22),
  deco('paperLanterns', 'Lanternes de papier', [2, 1], 2500, 22),
  deco('columnUrn', 'Vasque sur colonne', [1, 1], 2000, 23),
  deco('doeStatue', 'Statue de biche', [1, 1], 3500, 23),
  deco('slide', 'Toboggan', [2, 1], 4000, 24),
  deco('topiaryHeart', 'Topiaire cœur', [1, 1], 2500, 25),
  deco('toolShed', 'Cabane à outils', [2, 2], 6000, 25),
  deco('tipi', 'Tipi', [2, 2], 8000, 26),
  // Two tiles of the wall family: the walls beside it join it; it is never turned, and one walks through it.
  { ...deco('moonGate', 'Porte ronde', [2, 1], 5000, 27), joins: 'wall' },
  deco('rockery', 'Cascade de rocaille', [2, 2], 15000, 28),
  deco('roulotte', 'Roulotte', [3, 2], 25000, 29),
  deco('carriage', 'Carrosse fleuri', [3, 2], 40000, 30),
  // Showpieces: one of each, from two days to two weeks of a regular player's Eloisettes at their level (docs/ferme.md 23).
  showpiece('pergola', 'Pergola fleurie', [3, 2], 10000, 10),
  showpiece('bandstand', 'Kiosque à musique', [3, 3], 40000, 14),
  showpiece('greenhouse', 'Serre', [3, 2], 80000, 17),
  showpiece('treehouse', 'Cabane dans l’arbre', [3, 3], 150000, 20),
  showpiece('dovecote', 'Pigeonnier', [2, 2], 250000, 23),
  showpiece('carousel', 'Manège de chevaux de bois', [3, 3], 400000, 26),
  showpiece('hedgeMaze', 'Labyrinthe de haies', [4, 4], 1000000, 30),
  // The wild, cleared one piece at a time (land.ts).
  wild('bush', 'Buisson', [1, 1]),
  wild('stump', 'Souche', [1, 1]),
  wild('rock', 'Rocher', [1, 1]),
  wild('bigRock', 'Gros rocher', [2, 2]),
  // Gaston's mailbox: every farm has one; it moves like the rest but is never sold nor stored.
  { id: 'mailbox', name: 'Boîte aux lettres', kind: 'mailbox', size: [1, 1], price: 0, unlock: atLevel(1), maxCount: 1 },
  // The market cart (docs/ferme.md 18): given at its level, by the gate; it moves like the rest but is never sold nor stored.
  { id: 'marketCart', name: 'Charrette du marché', kind: 'cart', size: [2, 1], price: 0, unlock: atLevel(7), maxCount: 1 },
  // Treasures from the parcels (data/parcels.ts), with the price of each copy bought after the first one found.
  treasure('gnome', 'Nain de jardin', [1, 1], 60),
  treasure('hayBales', 'Bottes de foin', [2, 1], 60),
  treasure('teaTable', 'Table à thé', [1, 1], 60),
  treasure('flowerArch', 'Arche fleurie', [2, 1], 150),
  { ...treasure('swing', 'Balançoire', [2, 1], 150), turnsInPlace: true },
  { ...treasure('fountain', 'Fontaine dorée', [2, 1], 400), turnsInPlace: true },
  // The eggs' and the truffles' own kitchen (docs/ferme.md 28): new ids go at the end, the shop sorts by level.
  machine('omelettery', 'Omeletterie', 6, 150),
  // The wool's workshop (docs/ferme.md 28).
  machine('feltWorks', 'Feutrerie', 8, 300),
  // The great projects (docs/ferme.md 29): the hall's own cart and the lake's fishing pond are given, like the market cart.
  { id: 'hallCart', name: 'Charrette de la halle', kind: 'cart', size: [2, 1], price: 0, unlock: { project: 'hall' }, maxCount: 1 },
  { id: 'fishingPond', name: 'Étang de pêche', kind: 'pond', size: [3, 3], price: 0, unlock: { project: 'lake' }, maxCount: 1 },
  projectDecor('candyCane', 'Sucre d’orge géant', [1, 1], 60, 'christmas'),
  projectDecor('snowman', 'Bonhomme de neige', [1, 1], 250, 'christmas'),
  projectDecor('christmasTree', 'Sapin de Noël', [1, 1], 800, 'christmas'),
  projectDecor('sleigh', 'Traîneau', [2, 1], 1500, 'christmas'),
  projectDecor('christmasChalet', 'Chalet de Noël', [2, 2], 4000, 'christmas'),
  projectDecor('schoolBell', 'Cloche de l’école', [1, 1], 2500, 'school'),
  // The skating rink (docs/ferme.md 31).
  projectDecor('iceLantern', 'Lanterne de glace', [1, 1], 400, 'rink'),
  projectDecor('igloo', 'Igloo', [2, 2], 6000, 'rink'),
  projectDecor('iceSwan', 'Cygne de glace', [1, 1], 5000, 'rink'),
  projectDecor('skatingRink', 'Petite patinoire', [3, 3], 15000, 'rink'),
  // -----------------------------------------------
  // LEVELS 31 TO 50 (docs/ferme.md 30)
  // -----------------------------------------------
  machine('friery', 'Friterie', 31, 1000),
  machine('chocolatier', 'Chocolaterie', 32, 1100),
  machine('lemonade', 'Limonaderie', 34, 1200),
  machine('patisserie', 'Pâtisserie', 40, 1500),
  machine('perfumery', 'Parfumerie', 42, 1700),
  machine('toyWorkshop', 'Fabrique de jouets', 46, 2000),
  pen('alpacaPen', 'Enclos des alpagas', 33, 1000),
  pen('donkeyStable', 'Écurie des ânesses', 39, 1200),
  pen('peacockAviary', 'Volière des paons', 46, 1500),
  tree('lemon', 'Citronnier', 34, 600, 4),
  tree('peach', 'Pêcher', 43, 1200, 4),
  // The shop's decorations: one or two at every level, from a few dozen Eloisettes to a few hundred thousand.
  deco('peonyBed', 'Parterre de pivoines', [1, 1], 70, 31),
  deco('potatoSacks', 'Sacs de pommes de terre', [1, 1], 300, 31),
  { ...deco('pathBrick', 'Allée de briques roses', [1, 1], 12, 32, true), joins: 'pathBrick' },
  { ...deco('birdFeeder', 'Mangeoire à oiseaux', [1, 1], 800, 32), perches: true },
  deco('hollyhocks', 'Roses trémières', [1, 1], 90, 33),
  deco('topiaryAlpaca', 'Topiaire alpaga', [1, 1], 4000, 33),
  deco('lemonadeStand', 'Stand de limonade', [2, 1], 12000, 34),
  deco('weepingWillow', 'Saule pleureur', [2, 2], 20000, 35),
  deco('pinwheels', 'Moulinets', [1, 1], 400, 35),
  deco('trampoline', 'Trampoline', [2, 2], 25000, 36),
  deco('forgetMeNots', 'Myosotis', [1, 1], 100, 36),
  deco('unicornStatue', 'Statue de licorne', [1, 1], 35000, 37),
  deco('strawSkep', 'Ruche en paille', [1, 1], 1500, 37),
  deco('sakura', 'Cerisier du Japon', [2, 2], 40000, 38),
  deco('stoneLantern', 'Lanterne de pierre', [1, 1], 3000, 38),
  deco('wisteria', 'Tonnelle de glycine', [2, 1], 55000, 39),
  deco('pumpkinPile', 'Tas de citrouilles', [1, 1], 600, 39),
  deco('fairyMushrooms', 'Champignons des fées', [1, 1], 2500, 40),
  deco('frogFountain', 'Fontaine aux grenouilles', [2, 2], 70000, 40),
  deco('fishermansHut', 'Cabane de pêcheur', [2, 2], 60000, 41),
  deco('flowerBicycle', 'Vélo fleuri', [1, 1], 5000, 41),
  deco('bouncyCastle', 'Château gonflable', [2, 2], 80000, 42),
  deco('duckHouse', 'Maison des canards', [1, 1], 4000, 42),
  deco('gazebo', 'Gloriette', [2, 2], 110000, 43),
  deco('catStatue', 'Statue de chat', [1, 1], 15000, 43),
  deco('roseArch', 'Arche de roses lumineuse', [2, 1], 90000, 44),
  deco('bookBox', 'Boîte à livres', [1, 1], 8000, 44),
  deco('swanLake', 'Lac aux cygnes', [3, 3], 200000, 45),
  deco('starLights', 'Guirlande d’étoiles', [2, 1], 12000, 45),
  deco('goldenHenStatue', 'Statue de poule dorée', [1, 1], 150000, 46),
  deco('balloonBunch', 'Bouquet de ballons', [1, 1], 6000, 46),
  deco('iceCreamCart', 'Chariot à glaces', [2, 1], 30000, 47),
  deco('lanternTree', 'Arbre à lanternes', [1, 1], 50000, 48),
  deco('flowerRainbow', 'Arc-en-ciel fleuri', [3, 1], 180000, 49),
  // Four showpieces: where the Eloisettes of the late game go; the last one is still a goal past level 50.
  showpiece('hotAirBalloon', 'Montgolfière', [3, 3], 400000, 33),
  showpiece('ferrisWheel', 'Grande roue', [3, 3], 800000, 38),
  showpiece('fairyCastle', 'Château de conte', [4, 4], 1500000, 44),
  showpiece('fairyTree', 'Arbre des fées', [4, 4], 2500000, 49),
  // Gaston's parcels' new treasures (data/parcels.ts), with the price of each copy bought after the first found.
  treasure('mushroomHouse', 'Maison champignon', [1, 1], 60),
  treasure('hedgehogs', 'Famille hérisson', [1, 1], 60),
  treasure('owlStump', 'Chouette sur sa souche', [1, 1], 60),
  treasure('rockingHorse', 'Cheval à bascule', [1, 1], 150),
  treasure('teddyPicnic', 'Pique-nique des nounours', [2, 1], 150),
  treasure('fairyRing', 'Rond de fées', [2, 2], 150),
  { ...treasure('rainbowFountain', 'Fontaine arc-en-ciel', [2, 1], 400), turnsInPlace: true },
  // What the new great projects give.
  projectDecor('cottonCandyStand', 'Stand de barbe à papa', [2, 1], 6000, 'fair'),
  projectDecor('tinCanAlley', 'Chamboule-tout', [2, 1], 6000, 'fair'),
  projectDecor('duckFishing', 'Pêche aux canards', [2, 2], 12000, 'fair'),
  projectDecor('crepeStand', 'Stand de crêpes', [2, 1], 6000, 'chandeleur'),
  projectDecor('stationClock', 'Horloge de gare', [1, 1], 8000, 'station'),
  projectDecor('giantEgg', 'Œuf de Pâques géant', [1, 1], 3000, 'easter'),
  projectDecor('easterBasket', 'Panier de Pâques', [1, 1], 1500, 'easter'),
  projectDecor('chocolateBunny', 'Lapin en chocolat', [1, 1], 5000, 'easter'),
  projectDecor('castleTurret', 'Tourelle du château', [2, 2], 60000, 'castle'),
  projectDecor('banners', 'Oriflamme', [1, 1], 4000, 'castle'),
  projectDecor('goldenCup', 'Coupe d’or', [1, 1], 100000, 'contest'),
  // The station's little train (docs/ferme.md 30): given by the station's project, like the carts.
  { id: 'train', name: 'Gare du petit train', kind: 'cart', size: [4, 2], price: 0, unlock: { project: 'station' }, maxCount: 1 },
];

/** The carts, in the order they open; the train is one too, with its wagons. */
export const CART_IDS: readonly CartId[] = ['marketCart', 'hallCart', 'train'];

/** Given to the farm as soon as they open, parked or dug on their own (farmMap.ensureGifts). */
export const GIFT_IDS = ['marketCart', 'hallCart', 'fishingPond', 'train'] as const;

export const PLACEABLE_IDS = PLACEABLES.map((p) => p.id);

export function placeable(id: PlaceableId): Placeable {
  return PLACEABLES.find((p) => p.id === id)!;
}

/**
 * Levels after a machine's or a pen's own when its 1st, 2nd and 3rd copies open (docs/ferme.md 18-19); copy n costs
 * n times its price.
 */
export const COPY_LEVELS = [0, 6, 12] as const;

/** Machines and pens come in copies (COPY_LEVELS); the rest has a fixed count or none. */
export function hasCopies(p: Placeable): boolean {
  return p.kind === 'machine' || p.kind === 'pen';
}

/**
 * Copies past the third, at these levels: the Cookiterie feeds the larger pens (docs/ferme.md 30), its 4th copy opens
 * with the first pen step, its 5th with the second. The 4th Bergerie (docs/ferme.md 35) at level 26: wool was the one
 * product always short between levels 20 and 33 (rink, hall, fair, spinning wheel, felt), 15 sheep at most.
 */
export const EXTRA_COPIES: Partial<Record<PlaceableId, readonly number[]>> = { cookiery: [33, 41], sheepfold: [26] };

/** How many copies of a machine or a pen there may be in all. */
export function copyCount(p: Placeable): number {
  return COPY_LEVELS.length + (EXTRA_COPIES[p.id]?.length ?? 0);
}

/** Level from which copy `n` (1, 2, 3...) of a machine or a pen may be built, or null past the last one. */
export function copyLevel(p: Placeable, n: number): number | null {
  const after = COPY_LEVELS[n - 1];
  if (after === undefined) return EXTRA_COPIES[p.id]?.[n - 1 - COPY_LEVELS.length] ?? null;
  return ('level' in p.unlock ? p.unlock.level : 1) + after;
}

/** Machines and pens: what wears a building style (data/styles.ts). */
export function isBuilding(id: PlaceableId): id is BuildingId {
  const kind = placeable(id).kind;
  return kind === 'machine' || kind === 'pen';
}

export function isTree(id: PlaceableId): id is TreeId {
  return placeable(id).kind === 'tree';
}

export const DECOR = PLACEABLES.filter((p) => p.kind === 'deco' && !p.treasure && !p.retired);

/**
 * What a tree gives every `minutes`, never replanted: fruit, or Eloisettes (the hazel) worth `orderPercent` of an
 * average order at the farm's level, so a pick never becomes pocket change as the farm grows.
 */
export interface TreeYield {
  minutes: number;
  xp: number;
  gives: { orderPercent: number } | { item: ItemId; count: number };
}

export const TREE_YIELDS: Record<TreeId, TreeYield> = {
  hazel: { minutes: 240, xp: 1, gives: { orderPercent: 35 } },
  apple: { minutes: 180, xp: 2, gives: { item: 'apple', count: 4 } },
  cherry: { minutes: 300, xp: 3, gives: { item: 'cherry', count: 4 } },
  lemon: { minutes: 240, xp: 3, gives: { item: 'lemon', count: 4 } },
  peach: { minutes: 300, xp: 3, gives: { item: 'peach', count: 4 } },
};
