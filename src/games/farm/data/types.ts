// -----------------------------------------------
// SHARED SHAPES OF THE FARM CONTENT
// -----------------------------------------------
// Every id below is stored in the save: ids are never renamed nor reused, new ones go at the end of their list.

export type ItemId =
  | 'wheat' | 'corn' | 'carrot' | 'tomato' | 'strawberry' | 'sunflower' | 'pumpkin' | 'cotton'
  | 'egg' | 'milk'
  | 'chickenFeed' | 'cowFeed' | 'flour'
  | 'bread' | 'carrotPie' | 'strawberryCake' | 'pumpkinPie'
  | 'cream' | 'butter' | 'cheese'
  | 'thread' | 'fabric'
  // Lot 2 (docs/ferme.md 18).
  | 'beet' | 'blueberry' | 'lavender'
  | 'sheepFeed' | 'pigFeed' | 'beeFeed' | 'goatFeed' | 'duckFeed' | 'rabbitFeed'
  | 'wool' | 'truffle' | 'honey' | 'goatMilk' | 'feather' | 'angora'
  | 'sugar' | 'carrotJuice' | 'tomatoJuice' | 'strawberryJuice' | 'strawberryJam' | 'blueberryJam'
  | 'yarn' | 'angoraYarn' | 'honeyCandy' | 'lollipop' | 'nougat' | 'giftBasket'
  | 'goatCheese' | 'blueberryPie' | 'pizza' | 'layerCake'
  | 'scarf' | 'cushion' | 'sweater' | 'plushie'
  | 'strawberryIce' | 'honeyIce' | 'blueberryIce' | 'lavenderSoap' | 'honeyCandle'
  | 'crepe' | 'jamCrepe' | 'honeyCrepe' | 'truffleGalette'
  // Fruit trees.
  | 'apple' | 'cherry' | 'appleJuice' | 'applePie' | 'cherryJam' | 'cherryIce'
  // Uses for the eggs and the truffles (docs/ferme.md 28).
  | 'omelette' | 'meringue' | 'truffleOmelette' | 'truffleCheese'
  // A use for the wool (docs/ferme.md 28).
  | 'feltSlippers' | 'feltSheep' | 'woolRug'
  // Caught in the lake's pond, and what they cook into (docs/ferme.md 29).
  | 'perch' | 'trout' | 'crayfish' | 'fishPie' | 'troutGalette' | 'crayfishOmelette'
  // Levels 31 to 50 (docs/ferme.md 30).
  | Lot4ItemId;

/** What levels 31 to 50 grow, raise and make (docs/ferme.md 30). */
export type Lot4ItemId =
  | 'potato' | 'cacao' | 'mint' | 'rose' | 'watermelon' | 'lemon' | 'peach'
  | 'alpacaWool' | 'donkeyMilk' | 'peacockFeather' | 'alpacaFeed' | 'donkeyFeed' | 'peacockFeed'
  | 'sunflowerOil' | 'fries' | 'candyApple' | 'goatMilkSoap' | 'chocolate' | 'chocolateCrepe' | 'alpacaHat' | 'chocolateIce'
  | 'lemonade' | 'hotChocolate' | 'popcorn' | 'fishSticks' | 'alpacaPoncho' | 'mintSyrup' | 'mintIce' | 'fishAndChips'
  | 'honeyRocher' | 'featherHat' | 'tortilla' | 'donkeyMilkSoap' | 'croissant' | 'chocolateBun' | 'truffleMash' | 'lemonTart'
  | 'roseWater' | 'lavenderPerfume' | 'peachSmoothie' | 'eclair' | 'donkeyCream' | 'peachTart' | 'watermelonSorbet' | 'macarons'
  | 'kite' | 'peacockFan' | 'teddyBear' | 'ballGown' | 'flowerPerfume' | 'croquembouche';

/** What bites at the pond; the golden fish is let go for Eloisettes, it never reaches the barn. */
export type FishId = 'perch' | 'trout' | 'crayfish' | 'goldenFish';

export type CropId = 'wheat' | 'corn' | 'carrot' | 'tomato' | 'strawberry' | 'sunflower' | 'pumpkin' | 'cotton' | 'beet' | 'blueberry' | 'lavender'
  | 'potato' | 'cacao' | 'mint' | 'rose' | 'watermelon';

export type AnimalId = 'chicken' | 'cow' | 'sheep' | 'pig' | 'bee' | 'goat' | 'duck' | 'rabbit' | 'alpaca' | 'donkey' | 'peacock';

export type MachineId =
  | 'mill' | 'bakery' | 'dairy' | 'spinning' | 'cookiery'
  | 'refinery' | 'press' | 'jamKitchen' | 'candyShop' | 'sewing' | 'iceCream' | 'soapWorks' | 'creperie'
  | 'omelettery' | 'feltWorks'
  | Lot4MachineId;
export type Lot4MachineId = 'friery' | 'chocolatier' | 'lemonade' | 'patisserie' | 'perfumery' | 'toyWorkshop';
export type PenId = 'coop' | 'cowshed' | 'sheepfold' | 'pigsty' | 'hive' | 'goatShed' | 'duckPond' | 'hutch' | Lot4PenId;
export type Lot4PenId = 'alpacaPen' | 'donkeyStable' | 'peacockAviary';
/** `appleTree` is the old decorative apple tree's id (a DecorId): the fruit tree is `apple`. */
export type TreeId = 'hazel' | 'apple' | 'cherry' | 'lemon' | 'peach';
export type DecorId =
  | 'fence' | 'hedge' | 'flowersPink' | 'flowersYellow' | 'flowersWhite' | 'pathStone' | 'pathDirt'
  | 'bench' | 'well' | 'scarecrow' | 'lantern' | 'wheelbarrow' | 'appleTree' | 'logPile' | 'birdhouse' | 'pond'
  | 'fenceGate' | 'flowerPot'
  // The big decoration lot of 16/11 (docs/ferme.md 23).
  | 'tulips' | 'lavender' | 'sunflowers' | 'hydrangeas' | 'climbingRose' | 'planter'
  | 'pathFlag' | 'pathGravel' | 'pathPlank'
  | 'wateringCan' | 'picnicTable' | 'deckChair' | 'parasol' | 'hammock' | 'porchSwing'
  | 'birdBath' | 'lilyPond' | 'gardenBridge'
  | 'candleJar' | 'lamppost' | 'stringLights'
  | 'flowerBarrel' | 'weathervane' | 'flowerCart'
  // Showpieces: one of each, very dear (data/placeables.ts).
  | 'pergola' | 'bandstand' | 'greenhouse' | 'treehouse' | 'dovecote' | 'carousel' | 'hedgeMaze'
  // Treasures: found first in Gaston's parcels, then bought in the shop.
  | 'gnome' | 'hayBales' | 'teaTable' | 'flowerArch' | 'swing' | 'fountain'
  // Lot 3 (docs/ferme.md 27): now, then the late game.
  | 'torch' | 'steppingStones' | 'stoneWall' | 'topiaryBall' | 'hopscotch' | 'fireflyJar' | 'sundial' | 'wickerSet' | 'sandbox'
  | 'topiaryRabbit' | 'paperLanterns' | 'columnUrn' | 'doeStatue' | 'slide' | 'topiaryHeart' | 'toolShed' | 'tipi'
  | 'moonGate' | 'rockery' | 'roulotte' | 'carriage'
  // Given by the great projects, then sold once theirs is done (docs/ferme.md 29).
  | ProjectDecorId
  // Levels 31 to 50 (docs/ferme.md 30): the shop's, the showpieces, the parcels' treasures.
  | Lot4DecorId | Lot4ShowpieceId | Lot4TreasureId;

/** The shop's decorations of levels 31 to 50 (docs/ferme.md 30). */
export type Lot4DecorId =
  | 'peonyBed' | 'potatoSacks' | 'pathBrick' | 'birdFeeder' | 'hollyhocks' | 'topiaryAlpaca' | 'lemonadeStand'
  | 'weepingWillow' | 'pinwheels' | 'trampoline' | 'forgetMeNots' | 'unicornStatue' | 'strawSkep' | 'sakura' | 'stoneLantern'
  | 'wisteria' | 'pumpkinPile' | 'fairyMushrooms' | 'frogFountain' | 'fishermansHut' | 'flowerBicycle' | 'bouncyCastle'
  | 'duckHouse' | 'gazebo' | 'catStatue' | 'roseArch' | 'bookBox' | 'swanLake' | 'starLights' | 'goldenHenStatue'
  | 'balloonBunch' | 'iceCreamCart' | 'lanternTree' | 'flowerRainbow';
/** One of each, very dear (docs/ferme.md 30). */
export type Lot4ShowpieceId = 'hotAirBalloon' | 'ferrisWheel' | 'fairyCastle' | 'fairyTree';
/** Found first in Gaston's parcels (docs/ferme.md 30). */
export type Lot4TreasureId = 'mushroomHouse' | 'hedgehogs' | 'owlStump' | 'rockingHorse' | 'teddyPicnic' | 'fairyRing' | 'rainbowFountain';

export type ProjectDecorId = 'candyCane' | 'snowman' | 'christmasTree' | 'sleigh' | 'christmasChalet' | 'schoolBell'
  // The skating rink (docs/ferme.md 31).
  | 'iceLantern' | 'igloo' | 'iceSwan' | 'skatingRink'
  // Levels 31 to 50 (docs/ferme.md 30).
  | 'cottonCandyStand' | 'tinCanAlley' | 'duckFishing' | 'crepeStand' | 'stationClock' | 'giantEgg' | 'easterBasket'
  | 'chocolateBunny' | 'castleTurret' | 'banners' | 'goldenCup';

/** Pieces that join their neighbours of the same family: a fence and its gate, a hedge, each kind of path, a wall. */
export type JoinFamily = 'fence' | 'hedge' | 'pathDirt' | 'pathStone' | 'pathFlag' | 'pathGravel' | 'pathPlank' | 'wall' | 'pathBrick';

/** The looks a joined piece can wear (data/skins.ts). */
export type SkinId = 'fenceRanch' | 'fencePicket' | 'fenceWattle';

/** What wears a building style: the machines and the pens. */
export type BuildingId = MachineId | PenId;
/** The looks a building can wear (data/styles.ts). */
export type StyleId = 'thatch' | 'provence' | 'seaside' | 'forest' | 'chalet' | 'cherry' | 'icing' | 'winter' | 'golden'
  // Levels 31 to 50 (docs/ferme.md 30): three in the shop, five in the parcels, the castle's.
  | 'scandinavian' | 'halfTimber' | 'cottage' | 'peach' | 'mint' | 'candy' | 'starry' | 'rainbow' | 'royal';
/** The rare looks of one decoration, found in parcels (data/styles.ts DECOR_STYLES). */
export type DecorStyleId =
  | 'blueRoses' | 'faiencePot' | 'parrotTulips' | 'gingerbreadBirdhouse' | 'moonHydrangeas' | 'rainbowParasol'
  | 'lovebirdBench' | 'fairyLantern' | 'pinkMarbleBirdBath' | 'flowerSwing'
  | 'wishingWell' | 'lotusPond'
  // Levels 31 to 50 (docs/ferme.md 30).
  | 'rainbowUnicorn' | 'starTrampoline' | 'whiteWisteria' | 'goldenFrogs' | 'whiteSakura' | 'blackSwans' | 'rainbowBouncy'
  | 'rainbowHammock' | 'pumpkinCarriage' | 'circusRoulotte' | 'fairyTreehouse' | 'autumnWillow';
/** What an object may wear: a building style on a machine or a pen, a decoration style on its decoration. */
export type ObjectStyleId = StyleId | DecorStyleId;
export type ObstacleId = 'bush' | 'stump' | 'rock' | 'bigRock';

/** The carts that bring big orders: the market's from level 7, the hall's once the hall is restored (docs/ferme.md 29). */
export type CartId = 'marketCart' | 'hallCart' | 'train';

/** Everything that stands on the map. The mailbox is Gaston's: one per farm, given, moved like the rest. */
export type PlaceableId = 'field' | MachineId | PenId | TreeId | DecorId | ObstacleId | 'mailbox' | CartId | 'fishingPond';

/** Rare animals, found in parcels: they live in their kind's pen and sometimes give one product more. */
export type BreedId =
  | 'redHen' | 'goldenHen' | 'pinkCow'
  | 'blackSheep' | 'spottedPig' | 'queenBee' | 'snowGoat' | 'mandarinDuck' | 'lopRabbit'
  // Given by the Christmas market (docs/ferme.md 29).
  | 'christmasSheep'
  // Given by the skating rink (docs/ferme.md 31).
  | 'bonnetHen'
  // Levels 31 to 50 (docs/ferme.md 30): the parcels' nine, then the castle's and Easter's.
  | 'silkieHen' | 'highlandCow' | 'rainbowSheep' | 'woollyPig' | 'chamoisGoat' | 'blueDuck' | 'pinkAlpaca' | 'provenceDonkey'
  | 'greenPeacock' | 'whitePeacock' | 'easterBunny';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type BoosterId = 'fertilizer' | 'wateringCan' | 'hourglass' | 'helpingHand';

export type PersonId = 'marthe' | 'leon' | 'rosalie' | 'basile' | 'jules' | 'capucine' | 'gaston' | 'pivoine' | 'hortense';

export type QuestId = string;
export type ProjectId = 'bridge' | 'christmas' | 'school' | 'rink' | 'hall' | 'lake' | 'fair' | 'chandeleur' | 'station' | 'easter' | 'castle' | 'contest';

/** What opens a content line: the one rule read by `isUnlocked`. */
export type Unlock = { level: number } | { quest: QuestId } | { project: ProjectId };

export const atLevel = (level: number): Unlock => ({ level });

/** What the player gets: always a plain list of amounts, so one function pays every reward. */
export interface Reward {
  nuts?: number;
  xp?: number;
  boosters?: Partial<Record<BoosterId, number>>;
  decor?: Partial<Record<DecorId, number>>;
  /** Gaston's parcels, straight to the mailbox. */
  parcels?: number;
  /** Pieces of land given: each makes the next parcel next to the farm free, whatever its level (docs/ferme.md 29). */
  land?: number;
  /** Rare animals, waiting to be worn or settled like the parcels' ones. */
  breeds?: BreedId[];
  /** Treasure building styles, straight to the album (docs/ferme.md 30: the castle's Royal). */
  styles?: StyleId[];
}

/**
 * What the logic announces. Counters are kept per `type`, `type:target` and `type:kind`:
 * quests, daily tasks and medals are written with those keys.
 */
export type EventType =
  | 'sow' | 'harvest' | 'feed' | 'collect' | 'produce' | 'order' | 'deliver' | 'sell'
  | 'clear' | 'place' | 'buy' | 'project' | 'earn';

export interface FarmEvent {
  type: EventType;
  /** An item, a placeable, an animal, 'parcel'... */
  target?: string;
  /** A family: 'crop', 'animal', 'deco', 'machine'... */
  kind?: string;
  count: number;
}

/** One line of a quest or a daily task. */
export type Objective =
  /** Counted from the moment the quest opens. `key` is a counter key: 'harvest', 'harvest:wheat', 'place:deco'... */
  | { key: string; count: number; text: string }
  /** A state checked at any time: placeables on the map, or animals in their pens. */
  | { own: PlaceableId | AnimalId; count: number; text: string };
