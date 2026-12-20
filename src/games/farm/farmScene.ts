import { prefersReducedMotion } from '../casino/fx/effects';
import { PLAYER_AWAY_MS } from '../../wakeLock';
import { MAP_H, MAP_W, OPEN_ROWS, PARCEL, PARCELS_W, isWater } from './data/land';
import { isTree, placeable } from './data/placeables';
import { LOT2_CROP_COLOURS } from './farmArtItems';
import { LOT4_CROP_COLOURS } from './farmArtLot4Items';
import type { AnimalId, CropId, ItemId, ObjectStyleId, PlaceableId, SkinId } from './data/types';
import { joinIndex, joinKey, joinMask, skinOf, type JoinCell } from './farmJoins';
import { JOIN_CARRIES } from './data/skins';
import {
  GROUND_MARGIN,
  GROUND_SIDE,
  OUTLINE,
  TILE,
  animalSprite,
  breedSprite,
  butterflySprite,
  chimneyOf,
  cropSprite,
  joinedSprite,
  fieldSprite,
  fishIcon,
  glowsOf,
  treeSprite,
  heartSprite,
  itemIcon,
  mailboxSprite,
  stationSprite,
  millHub,
  millSails,
  objectSprite,
  animationOf,
  penAreaOf,
  perchedSprite,
  seatOf,
  type PercherId,
  paintGround,
  readyBubble,
  signSprite,
  soilTile,
  swingFrameSprite,
  uiIcon,
  type Sprite,
} from './farmArt';
import { airOf, bulbGlow, groundLook, snowy, wildFern, wildRock, wildTree, type Bulb } from './farmArtAmbiance';
import { currentAmbiance } from './farmAmbiance';
import type { AmbianceId } from './data/ambiances';
import { footprint, gateTile, isOpenLand, isOwned, isRoad, openBottom, type ParcelOffer } from './farmMap';
import { FarmStrollers } from './farmStrollers';
import { FarmVillage } from './farmVillage';
import { fieldState, hungryAnimals, penAnimal, pendingJobs, readyOn } from './farmProduction';
import { have } from './farmProgress';
import { cartOf, type FarmSave, type PlacedObject, type Rotation } from './farmSave';
import { mulberry32 } from '../../random';
import { TREASURES } from './data/parcels';

/** Treasures of the legendary rarity, decorations and looks: they twinkle on the farm. */
const LEGENDARY: ReadonlySet<string> = new Set(TREASURES.filter((t) => t.rarity === 'legendary').map((t) => t.id));

// -----------------------------------------------
// THE FARM ON A CANVAS: camera, drawing, touch
// -----------------------------------------------
// Sprites are drawn once into small canvases (farmArt) then stamped at an integer scale, so the pixels stay
// crisp. The overlay (HUD, bubbles) is plain HTML placed with `toScreen`.

/** A thing being placed or moved: drawn see-through, green where it fits, red where it does not. */
export interface Ghost {
  type: PlaceableId;
  x: number;
  y: number;
  rot: Rotation;
  /** The object being moved, or undefined for a new one. */
  uid?: number;
  /** A piece that joins: the skin it wears. */
  skin?: SkinId;
  /** A machine, a pen or a decoration: the style it wears. */
  style?: ObjectStyleId;
  /** A decoration sitting on a support: the support's uid (the support, not the ghost's tile, says where it is). */
  on?: number;
}

export interface SceneEvents {
  /** A tap on an object, a sign, or bare ground. */
  tap(target: PlacedObject | { parcel: number } | null, tile: [number, number]): void;
  /** A ripe field under the finger of a harvest swipe. */
  harvest(field: PlacedObject): void;
  /** The ghost was dragged to a new tile. */
  ghostMoved(ghost: Ghost): void;
  /** A finger held still on an object: true when it was taken to be moved (it is then the ghost, under the finger). */
  longPress(target: PlacedObject): boolean;
  /** Whether the ghost fits where it is. */
  ghostFits(ghost: Ghost): boolean;
  /** A tap on a villager waiting at the gate for their order. */
  visitor(orderId: number): void;
  /** A tap on a stroller: `first` the first time (a tip is due), `at` over their head, in screen pixels. */
  stroller(first: boolean, at: { x: number; y: number }): void;
}

interface Actor {
  x: number;
  y: number;
  tx: number;
  ty: number;
  wait: number;
  face: 1 | -1;
  peck: number;
}

interface WildThing {
  sprite: Sprite;
  x: number;
  y: number;
  shadow: boolean;
  /** A fir's garland (the Christmas ambiance): its bulbs glow at night. */
  bulbs?: readonly Bulb[];
}

/** A short-lived speck: grains bursting from a harvest, or a heart above a petted animal. */
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Milliseconds left, and at the start. */
  life: number;
  max: number;
  color: string;
  sprite?: Sprite;
}

/** The colours of the light, laid over the map by multiplying: [red, green, blue, strength]. */
const NIGHT_LIGHT = [60, 80, 160, 0.55] as const;
const DUSK_LIGHT = [130, 105, 185, 0.42] as const;
const GOLDEN_LIGHT = [255, 175, 100, 0.34] as const;
const DAWN_LIGHT = [255, 175, 170, 0.22] as const;
const DAY_LIGHT = [255, 240, 220, 0] as const;

/**
 * Sunrise and sunset (local hours) over the year, for France: about 17 h 15 in December, 21 h 50 in June. A plain
 * sine is close enough for a light; summer time is in the numbers already.
 */
function sunHours(date: Date): { rise: number; set: number } {
  const start = new Date(date.getFullYear(), 0, 0);
  const day = (date.getTime() - start.getTime()) / 86_400_000;
  const season = Math.sin((2 * Math.PI * (day - 80)) / 365);
  return { rise: 7.0 - 1.6 * season, set: 19.5 + 2.3 * season };
}

/**
 * The light of the hour, following the season: golden before sunset, dusk, then blue at night, pink at dawn;
 * nothing in the day. Keys are [hour, light]; the interface stays as it is.
 */
function daylightKeys(date: Date): [number, readonly [number, number, number, number]][] {
  const { rise, set } = sunHours(date);
  return [
    [0, NIGHT_LIGHT],
    [rise - 1, NIGHT_LIGHT],
    [rise, DAWN_LIGHT],
    [rise + 1.2, DAY_LIGHT],
    [set - 1.5, DAY_LIGHT],
    [set - 0.2, GOLDEN_LIGHT],
    [set + 0.6, DUSK_LIGHT],
    [set + 1.4, NIGHT_LIGHT],
    [24, NIGHT_LIGHT],
  ];
}

/**
 * How each animal moves in its yard: speed against the hen's, how long its idle gesture (frame 1) lasts in ms, and
 * whether it flies (it flaps and bobs all the time and hardly rests).
 */
const GAIT: Record<AnimalId, { pace: number; gesture: number; flies?: boolean }> = {
  chicken: { pace: 1, gesture: 500 },
  cow: { pace: 0.5, gesture: 1400 },
  sheep: { pace: 0.55, gesture: 1300 },
  pig: { pace: 0.65, gesture: 1100 },
  bee: { pace: 1.6, gesture: 0, flies: true },
  goat: { pace: 1, gesture: 900 },
  duck: { pace: 0.75, gesture: 700 },
  rabbit: { pace: 1.2, gesture: 600 },
  alpaca: { pace: 0.6, gesture: 1200 },
  donkey: { pace: 0.5, gesture: 1300 },
  peacock: { pace: 0.7, gesture: 1600 },
};

/** The grains that fly off each crop when it is picked. */
const CROP_COLOURS: Record<CropId, string[]> = {
  wheat: ['#f2c94c', '#fbe38a', '#d9a339'],
  corn: ['#f5d342', '#fff1a0', '#7cc456'],
  carrot: ['#f08a4b', '#ffb27c', '#7cc456'],
  tomato: ['#e0475b', '#ff8a96', '#7cc456'],
  strawberry: ['#e0475b', '#ffd0d8', '#7cc456'],
  sunflower: ['#f5c518', '#8a5a2b', '#7cc456'],
  pumpkin: ['#f08a3c', '#ffb066', '#7cc456'],
  cotton: ['#ffffff', '#f3eee4', '#9ccc65'],
  ...LOT2_CROP_COLOURS,
  ...LOT4_CROP_COLOURS,
};

interface Butterfly {
  x: number;
  y: number;
  tx: number;
  ty: number;
  colour: 0 | 1 | 2;
  phase: number;
}

const DRAG_START_PX = 7;
/** Holding a finger this long on an object takes it to be moved (the arrange mode). */
const LONG_PRESS_MS = 450;
/**
 * Tiles shown along the short side of the screen: the close and far views of the button, and the pinch limits. The
 * farthest went from 26 to 34 with the bigger farm (docs/ferme.md 33): a whole farm of 72 rows fits on a phone.
 */
const ZOOM_TILES = { near: 12, far: 26, closest: 7, farthest: 34 };
const WALK_SPEED = 0.012;
/**
 * Frame pacing, for the battery (each image repaints the whole screen): full speed while the player touches the farm or
 * something flies, 15 images a second while the farm just lives (animals, butterflies), 8 after half a minute without
 * a touch, 2 once the player is away (PLAYER_AWAY_MS, when the screen may sleep again), none while the page is hidden.
 * While a villager walks (and the player is there), every screen refresh is looked at but an image is drawn only when
 * a walker moves by a whole pixel: even steps, about 20 to 30 images a second instead of 8 to 15 uneven ones.
 */
const BUSY_AFTER_INPUT_MS = 3000;
const CALM_FRAME_MS = 66;
const ASLEEP_AFTER_MS = 30_000;
const ASLEEP_FRAME_MS = 125;
const AWAY_FRAME_MS = 500;
/** A rest image is due a little early rather than one screen refresh late. */
const VSYNC_SLACK_MS = 8;
/** After a pinch or the wheel, the zoom settles on the nearest scale where art pixels fall on whole screen pixels. */
const SETTLE_AFTER_WHEEL_MS = 250;
/** Snowflakes (the Christmas ambiance): one for this many square tiles of the view. */
const TILES_PER_FLAKE = 7;
/** The front lip of a tilled patch. */
const SOIL_LIP = '#7a4c30';
const BUTTERFLIES = 3;
/** A bird's shadow crosses the screen this long, once in this many milliseconds. */
const BIRD_FLIGHT_MS = 5000;
const BIRD_EVERY_MS = 26000;

export class FarmScene {
  readonly canvas = document.createElement('canvas');
  editMode = false;
  ghost: Ghost | null = null;
  /** The object chosen in edit mode. */
  selected: number | null = null;
  /** Where the joined pieces stand this frame, the ghost included: each piece's shape comes from it. */
  private joins = new Map<string, JoinCell>();
  /** What sits on each support this frame (carriedNow). */
  private carried = new Map<number, PlacedObject>();
  /** Called after each frame: the HTML overlay follows the camera. */
  onFrame: (() => void) | null = null;
  /** The villagers and Gaston on the road. */
  readonly village: FarmVillage;
  /** The villagers visiting the farm (docs/ferme.md 22). */
  readonly strollers: FarmStrollers;

  private readonly ctx: CanvasRenderingContext2D;
  private readonly host: HTMLElement;
  private readonly save: FarmSave;
  private readonly events: SceneEvents;
  private readonly reduced = prefersReducedMotion();
  private ground: HTMLCanvasElement | null = null;
  /** The ambiance the land was painted in (docs/ferme.md 34), and the flat colour past the painted ground. */
  private ambiance: AmbianceId = 'spring';
  private floor = groundLook('spring').floor;
  private wild: WildThing[] = [];
  private signs: { parcel: number; x: number; y: number }[] = [];
  private readonly actors = new Map<number, Actor[]>();
  private readonly butterflies: Butterfly[] = [];
  private particles: Particle[] = [];
  /** TEST-BUTTONS: hours added to the clock, to see the evening without waiting for it. */
  hourOffset = 0;
  private cam = { x: 0, y: 0 };
  /** The zoom, as tiles across the short side of the screen: continuous, so pinching follows the fingers. */
  private viewTiles = ZOOM_TILES.near;
  /** Where the zoom button glides to, a few frames at a time. */
  private zoomGoal: number | null = null;
  /** Where the camera glides to (its top-left corner, in world pixels), a few frames at a time. */
  private panGoal: { x: number; y: number } | null = null;
  private dpr = 1;
  private scale = 2;
  private pixel = 2;
  private width = 0;
  private height = 0;
  private frameId = 0;
  private sleepTimer = 0;
  private sleeping = false;
  private lastInput = performance.now();
  /** When the last image was drawn, and where the walkers stood in it (stepKey). */
  private lastDraw = 0;
  private drawnSteps = '';
  /** The rest timer woke the farm: this image is drawn whatever the clock says (a frame's time can lag the timer). */
  private restDue = false;
  private wheelTimer = 0;
  private last = performance.now();
  private readonly resizer: ResizeObserver;
  private pointers = new Map<number, { x: number; y: number }>();
  private holdTimer: number | null = null;
  private gesture:
    | { mode: 'pending' | 'pan' | 'harvest' | 'ghost'; x: number; y: number; last: { x: number; y: number }; camX: number; camY: number; target: PlacedObject | { parcel: number } | null; grab: [number, number] }
    | { mode: 'pinch'; distance: number; tiles: number; anchor: { x: number; y: number } }
    | null = null;
  private centred = false;

  constructor(host: HTMLElement, save: FarmSave, events: SceneEvents) {
    this.host = host;
    this.save = save;
    this.events = events;
    this.strollers = new FarmStrollers(save, this.reduced, (who) => this.village.isOnMap(who));
    this.village = new FarmVillage(save, this.reduced, (who) => this.strollers.release(who));
    this.canvas.className = 'farm-canvas';
    this.canvas.setAttribute('aria-label', 'La ferme, vue de dessus');
    this.ctx = this.canvas.getContext('2d')!;
    host.prepend(this.canvas);
    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(host);
    this.listen();
    document.addEventListener('visibilitychange', this.onVisible);
    this.frameId = requestAnimationFrame((t) => this.frame(t));
  }

  /** Back on the page: images again, at full speed for a moment. */
  private readonly onVisible = (): void => {
    if (!document.hidden) this.wake();
  };

  dispose(): void {
    document.removeEventListener('visibilitychange', this.onVisible);
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.sleepTimer);
    window.clearTimeout(this.wheelTimer);
    this.resizer.disconnect();
    this.canvas.width = this.canvas.height = 0;
  }

  // -----------------------------------------------
  // LAND: ground, the wild outside the farm, the signs of parcels for sale
  // -----------------------------------------------

  refreshLand(offers: ParcelOffer[]): void {
    this.ambiance = currentAmbiance(this.save);
    const look = groundLook(this.ambiance);
    this.floor = look.floor;
    this.ground = paintGround((x, y) => isOwned(this.save, x, y), (x, y) => isOpenLand(this.save, x, y), this.save.projectsDone.includes('bridge'), gateTile(this.save), look);
    this.signs = offers.map((o) => {
      const px = (o.parcel % PARCELS_W) * PARCEL;
      const py = Math.floor(o.parcel / PARCELS_W) * PARCEL;
      // On the parcel's side facing the farm, so it can be seen from the farm.
      const x = px + (isOwned(this.save, px + PARCEL, py + 2) ? PARCEL - 2 : isOwned(this.save, px - 1, py + 2) ? 1 : 2);
      const y = py + (isOwned(this.save, px + 2, py + PARCEL) ? PARCEL - 1 : isOwned(this.save, px + 2, py - 1) ? 1 : 3);
      return { parcel: o.parcel, x: isWater(x, y) ? x + 1 : x, y };
    });
    this.wild = [];
    const inMap = (x: number, y: number) => isOpenLand(this.save, x, y);
    const free = (x: number, y: number) =>
      !isWater(x, y) && (inMap(x, y) ? !isOwned(this.save, x, y) && !this.signs.some((s) => Math.abs(s.x - x) <= 1 && Math.abs(s.y - y) <= 1) : Math.abs(x - MAP_W / 2) <= MAP_W / 2 + GROUND_SIDE);
    // The road and the gate stay clear, and no tree stands just below a waiting place (its crown would hide it).
    const onRoad = (x: number, y: number, below: number) => isRoad(this.save, x, y) || (below > 0 && isRoad(this.save, x, y - 1));
    const taken = new Set<string>();
    // Lot 1's ground first, with its own seed, so it stays as it always was; then the rows of the south (docs/ferme.md 28).
    const lot1End = OPEN_ROWS + GROUND_MARGIN;
    for (const [random, y0, y1] of [[mulberry32(77), -GROUND_MARGIN, lot1End], [mulberry32(78), lot1End, MAP_H + GROUND_MARGIN]] as const) {
      const span = (visit: (x: number, y: number) => void) => {
        for (let y = y0; y < y1; y++) for (let x = -GROUND_MARGIN; x < MAP_W + GROUND_MARGIN; x++) visit(x, y);
      };
      this.growWild(random, span, inMap, free, onRoad, taken);
    }
    // The wider forest of the sides last, with its own seed (docs/ferme.md 33): the woods nearer the farm stay as they were.
    const sides = (visit: (x: number, y: number) => void) => {
      for (let y = -GROUND_MARGIN; y < MAP_H + GROUND_MARGIN; y++) {
        for (let x = -GROUND_SIDE; x < MAP_W + GROUND_SIDE; x++) if (x < -GROUND_MARGIN || x >= MAP_W + GROUND_MARGIN) visit(x, y);
      }
    };
    this.growWild(mulberry32(79), sides, inMap, free, onRoad, taken);
  }

  private growWild(
    random: () => number,
    span: (visit: (x: number, y: number) => void) => void,
    inMap: (x: number, y: number) => boolean,
    free: (x: number, y: number) => boolean,
    onRoad: (x: number, y: number, below: number) => boolean,
    taken: Set<string>,
  ): void {
    // Trees first, so the undergrowth never sits under a trunk: a dense forest past the map, a few in the meadow.
    span((x, y) => {
      const roll = random();
      const forest = !inMap(x, y);
      // A positive modulo: the forest also grows left of and above the map, where x and y are negative.
      const mod = (n: number, m: number) => ((n % m) + m) % m;
      const onGrid = forest ? mod(x + (mod(y, 4) === 1 ? 1 : 0), 2) === 0 && mod(y, 2) === 1 : mod(x, 2) === 0 && mod(y, 2) === 1;
      if (!onGrid || roll >= (forest ? 0.85 : 0.14)) return;
      const tiles = [[0, 0], [1, 0], [0, -1], [1, -1]].map(([dx, dy]) => [x + dx, y + dy]);
      if (!tiles.every(([tx, ty]) => free(tx, ty) && !onRoad(tx, ty, 1) && !taken.has(`${tx},${ty}`))) return;
      for (const [tx, ty] of tiles) taken.add(`${tx},${ty}`);
      // At Christmas, two firs in three along the forest's edge wear a garland (no draw of the seed: the woods stay put).
      let edge = false;
      for (let dy = -3; dy <= 2 && forest && !edge; dy++) for (let dx = -2; dx <= 3 && !edge; dx++) edge = inMap(x + dx, y + dy);
      const tree = wildTree(this.ambiance, Math.floor(random() * 3), edge && (x * 7 + y * 13) % 3 !== 0);
      this.wild.push({ ...this.placeWild(tree.sprite, x, y - 1, 2, 2, true), bulbs: tree.bulbs });
    });
    // Then a light undergrowth and a few stones: enough to feel wild, not a grid of weeds.
    span((x, y) => {
      const roll = random();
      if (!free(x, y) || onRoad(x, y, 0) || taken.has(`${x},${y}`)) return;
      const forest = !inMap(x, y);
      if (roll < (forest ? 0.3 : 0.07)) this.wild.push(this.placeWild(wildFern(this.ambiance, Math.floor(random() * 3)), x, y, 1, 1, false));
      else if (!forest && roll < 0.1) this.wild.push(this.placeWild(wildRock(this.ambiance), x, y, 1, 1, true));
    });
  }

  private placeWild(sprite: Sprite, x: number, y: number, w: number, h: number, shadow: boolean): WildThing {
    return { sprite, x: x * TILE + Math.floor((w * TILE - sprite.width) / 2), y: (y + h) * TILE - sprite.height + 1, shadow };
  }

  // -----------------------------------------------
  // CAMERA
  // -----------------------------------------------

  private resize(): void {
    const box = this.host.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    this.dpr = window.devicePixelRatio || 1;
    this.width = box.width;
    this.height = box.height;
    this.canvas.width = Math.round(box.width * this.dpr);
    this.canvas.height = Math.round(box.height * this.dpr);
    this.applyZoom();
    if (!this.centred) {
      this.viewTiles = this.crispTiles(this.viewTiles);
      this.applyZoom();
      this.centreOn(MAP_W / 2, OPEN_ROWS / 2);
      this.centred = true;
    }
  }

  /**
   * The drawing scale follows the zoom continuously. Pixel art stays sharp: sprites are drawn without smoothing, and
   * at a phone's 2 to 3 screen pixels per point the uneven pixel widths do not show.
   */
  private applyZoom(): void {
    const short = Math.min(this.width, this.height);
    this.viewTiles = Math.min(this.farthestTiles(), Math.max(ZOOM_TILES.closest, this.viewTiles));
    this.pixel = (short / (this.viewTiles * TILE)) * this.dpr;
    this.scale = this.pixel / this.dpr;
    this.clampCamera();
  }

  /** The farthest view whose long side still ends inside the painted forest, never past it. */
  private farthestTiles(): number {
    const long = Math.max(this.width, this.height);
    const short = Math.min(this.width, this.height);
    // The forest is painted GROUND_SIDE tiles left and right of the map, GROUND_MARGIN above and below, but past the open
    // land it is all forest: the land seen stops there (openBottom), as the camera does.
    const portrait = this.height >= this.width;
    const wide = MAP_W + 2 * GROUND_SIDE - 2;
    const tall = openBottom(this.save) + 2 * GROUND_MARGIN - 2;
    const across = portrait ? wide : tall;
    const along = portrait ? tall : wide;
    return Math.min(ZOOM_TILES.farthest, across, (along * short) / long);
  }

  /** Zooms keeping the world point under (clientX, clientY) where it is on the screen. */
  private zoomAround(tiles: number, clientX: number, clientY: number): void {
    const box = this.canvas.getBoundingClientRect();
    const world = this.toWorld(clientX, clientY);
    this.viewTiles = tiles;
    this.applyZoom();
    this.cam.x = world.x - (clientX - box.left) / this.scale;
    this.cam.y = world.y - (clientY - box.top) / this.scale;
    this.clampCamera();
  }

  /** Keyboard: moves the view by some tiles. */
  panBy(tilesX: number, tilesY: number): void {
    this.cam.x += tilesX * TILE;
    this.cam.y += tilesY * TILE;
    this.clampCamera();
    this.wake();
  }

  /** Keyboard: one step closer (1) or farther (-1), settling on a crisp scale. */
  zoomStep(direction: 1 | -1): void {
    this.zoomGoal = this.crispTiles((this.zoomGoal ?? this.viewTiles) * (direction > 0 ? 0.8 : 1.25));
    this.wake();
  }

  /** Glides between the close and the far view, around the middle of the screen. */
  toggleZoom(): void {
    this.zoomGoal = this.crispTiles(this.isFar ? ZOOM_TILES.near : Math.min(ZOOM_TILES.far, this.farthestTiles()));
    this.wake();
  }

  get isFar(): boolean {
    return (this.zoomGoal ?? this.viewTiles) > (ZOOM_TILES.near + ZOOM_TILES.far) / 2;
  }

  private glideZoom(dt: number): void {
    if (this.zoomGoal === null) return;
    const box = this.canvas.getBoundingClientRect();
    const left = this.zoomGoal - this.viewTiles;
    const tiles = Math.abs(left) < 0.03 || this.reduced ? this.zoomGoal : this.viewTiles + left * Math.min(1, dt / 90);
    if (tiles === this.zoomGoal) this.zoomGoal = null;
    this.zoomAround(tiles, box.left + this.width / 2, box.top + this.height / 2);
  }

  /** The tile at the middle of the screen. */
  viewCentre(): [number, number] {
    return [(this.cam.x + this.width / this.scale / 2) / TILE, (this.cam.y + this.height / this.scale / 2) / TILE];
  }

  centreOn(tx: number, ty: number): void {
    this.cam.x = tx * TILE - this.width / this.scale / 2;
    this.cam.y = ty * TILE - this.height / this.scale / 2;
    this.clampCamera();
  }

  /** Glides the view until the world point (wx, wy) sits at (screenX, screenY), or as close as the edges allow. */
  glideTo(wx: number, wy: number, screenX: number, screenY: number): void {
    this.glideCamera({ x: wx - screenX / this.scale, y: wy - screenY / this.scale });
  }

  /** Glides the view so that what is on the screen moves by (dx, dy) pixels, or as far as the edges allow. */
  glideBy(dx: number, dy: number): void {
    const from = this.panGoal ?? this.cam;
    this.glideCamera({ x: from.x - dx / this.scale, y: from.y - dy / this.scale });
  }

  private glideCamera(goal: { x: number; y: number }): void {
    this.panGoal = this.clamped(goal);
    if (this.reduced) {
      this.cam = this.panGoal;
      this.panGoal = null;
    }
    this.wake();
  }

  private glidePan(dt: number): void {
    if (this.panGoal === null) return;
    const dx = this.panGoal.x - this.cam.x;
    const dy = this.panGoal.y - this.cam.y;
    if (Math.hypot(dx, dy) < 0.5) {
      this.cam = this.panGoal;
      this.panGoal = null;
      return;
    }
    const share = Math.min(1, dt / 120);
    this.cam.x += dx * share;
    this.cam.y += dy * share;
  }

  private clampCamera(): void {
    this.cam = this.clamped(this.cam);
  }

  /** A camera corner kept near the map: a few tiles of forest at most around it. */
  private clamped(cam: { x: number; y: number }): { x: number; y: number } {
    const margin = 4 * TILE;
    const vw = this.width / this.scale;
    const vh = this.height / this.scale;
    const width = MAP_W * TILE;
    const height = openBottom(this.save) * TILE;
    return {
      x: vw >= width + 2 * margin ? (width - vw) / 2 : Math.min(Math.max(cam.x, -margin), width + margin - vw),
      y: vh >= height + 2 * margin ? (height - vh) / 2 : Math.min(Math.max(cam.y, -margin - 2 * TILE), height + margin - vh),
    };
  }

  /** A world pixel on the screen, in CSS pixels from the host's corner. */
  toScreen(wx: number, wy: number): { x: number; y: number } {
    return { x: (wx - this.cam.x) * this.scale, y: (wy - this.cam.y) * this.scale };
  }

  private toWorld(clientX: number, clientY: number): { x: number; y: number } {
    const box = this.canvas.getBoundingClientRect();
    return { x: this.cam.x + (clientX - box.left) / this.scale, y: this.cam.y + (clientY - box.top) / this.scale };
  }

  /** Screen points of an object: the top of its drawing and the bottom of its footprint, both centred. */
  anchorOf(o: { type: PlaceableId; x: number; y: number; rot: Rotation }): { x: number; top: number; bottom: number } {
    const [w, h] = footprint(o);
    const sprite = this.spriteOf(o as PlacedObject, performance.now());
    const bottom = (o.y + h) * TILE;
    const top = this.toScreen(0, bottom - sprite.height + 2).y;
    const p = this.toScreen((o.x + w / 2) * TILE, bottom);
    return { x: p.x, top, bottom: p.y };
  }

  signAnchor(parcel: number): { x: number; y: number } | null {
    const sign = this.signs.find((s) => s.parcel === parcel);
    return sign ? this.toScreen((sign.x + 0.5) * TILE, sign.y * TILE - 6) : null;
  }

  // -----------------------------------------------
  // DRAWING
  // -----------------------------------------------

  private frame(now: number): void {
    const dt = Math.min(200, now - this.last);
    this.last = now;
    if (this.width > 0) {
      this.walk(dt);
      this.village.update(dt);
      this.strollers.update(dt, now - this.lastInput > PLAYER_AWAY_MS);
      this.glideZoom(dt);
      this.glidePan(dt);
      this.flutter(dt);
      this.updateParticles(dt);
      const steps = `${this.village.stepKey}|${this.strollers.stepKey}`;
      if (this.restDue || this.isBusy(now) || steps !== this.drawnSteps || now - this.lastDraw >= this.restDelay(now) - VSYNC_SLACK_MS) {
        this.draw(now);
        this.onFrame?.();
        this.lastDraw = now;
        this.drawnSteps = steps;
      }
      this.restDue = false;
    }
    this.schedule(now);
  }

  /** The next image: at once while busy or while someone walks, later when calm, the slower the longer nobody touches the farm. */
  private schedule(now: number): void {
    // Hidden: no image at all until the page shows again (onVisible).
    if (document.hidden) {
      this.sleeping = true;
      return;
    }
    if (this.isBusy(now) || this.followsSteps(now)) {
      this.frameId = requestAnimationFrame((t) => this.frame(t));
      return;
    }
    this.sleeping = true;
    this.sleepTimer = window.setTimeout(() => {
      this.sleeping = false;
      this.restDue = true;
      this.frameId = requestAnimationFrame((t) => this.frame(t));
    }, this.restDelay(now));
  }

  private isBusy(now: number): boolean {
    return this.gesture !== null || this.zoomGoal !== null || this.panGoal !== null || this.particles.length > 0 || now - this.lastInput < BUSY_AFTER_INPUT_MS;
  }

  /** Someone walks while the player is there: every screen refresh is looked at, and an image drawn on each step. */
  private followsSteps(now: number): boolean {
    return now - this.lastInput <= PLAYER_AWAY_MS && (this.village.isMoving || this.strollers.isMoving);
  }

  /** How long the farm waits between two images when nothing walks. */
  private restDelay(now: number): number {
    const idle = now - this.lastInput;
    return idle > PLAYER_AWAY_MS ? AWAY_FRAME_MS : idle > ASLEEP_AFTER_MS ? ASLEEP_FRAME_MS : CALM_FRAME_MS;
  }

  /** Something happened (a touch, an action, a new state): back to full speed at once. */
  wake(): void {
    this.lastInput = performance.now();
    if (!this.sleeping) return;
    window.clearTimeout(this.sleepTimer);
    this.sleeping = false;
    this.frameId = requestAnimationFrame((t) => this.frame(t));
  }

  /**
   * The nearest zoom where one art pixel covers a whole number of screen pixels: crisp at rest. Past the farthest crisp
   * zoom (on a screen of 1 or 1.5 pixels per point, two screen pixels an art pixel stop well before the farthest view),
   * the view stays where it was put, a little less sharp: it would otherwise come back closer than asked.
   */
  private crispTiles(tiles: number): number {
    const short = Math.min(this.width, this.height);
    const crispAt = (pixel: number) => (short * this.dpr) / (pixel * TILE);
    const pixel = Math.max(1, Math.round((short / (tiles * TILE)) * this.dpr));
    const crisp = crispAt(pixel);
    const farthest = this.farthestTiles();
    if (crisp < tiles && pixel > 1 && crispAt(pixel - 1) > farthest) return tiles;
    return crisp >= ZOOM_TILES.closest && crisp <= farthest ? crisp : tiles;
  }

  private settleZoom(): void {
    this.zoomGoal = this.crispTiles(this.viewTiles);
    this.wake();
  }

  private spriteOf(o: PlacedObject, now: number): Sprite {
    if (o.type === 'field') {
      const state = fieldState(o, Date.now());
      return state === 'empty' ? soilTile() : cropSprite(o.crop!, state, 0);
    }
    if (isTree(o.type)) return treeSprite(o.type, readyOn(o, Date.now()) !== null);
    if (o.type === 'mailbox') return mailboxSprite(this.save.mail.waiting > 0, o.rot % 2 === 1 ? 'profile' : 'face');
    if (o.type === 'train') return stationSprite(this.save.train.order !== null, o.rot % 2 === 1 ? 'profile' : 'face');
    const key = joinKey(o);
    if (key) {
      const carries = this.carried.has(o.uid) || this.ghost?.on === o.uid;
      return joinedSprite(o.type, skinOf(o), joinMask(this.joins, o.x, o.y, key) | (carries ? JOIN_CARRIES : 0));
    }
    const view = o.rot % 2 === 1 ? 'profile' : 'face';
    // Someone on the swing: its seat is drawn with them, where it has swung to (farmStrollerActs).
    if (o.type === 'swing' && this.strollers.isSwinging(o.uid)) return swingFrameSprite(view);
    // A moving decoration: its frame from the clock, each copy a little out of step with the others.
    const moves = this.reduced ? null : animationOf(o.type);
    const frame = moves ? Math.floor(now / moves.ms + o.uid * 0.37) % moves.frames : 0;
    const drawn = objectSprite(o.type, view, o.style, frame);
    // The wild left on the farm (brambles, stumps, rocks) wears the ambiance's snow like the wild around it.
    return this.ambiance === 'christmas' && placeable(o.type).kind === 'obstacle' ? snowy(drawn) : drawn;
  }

  /** What sits on each support this frame, by the support's uid; the one being moved is the ghost's to draw. */
  private carriedNow(): Map<number, PlacedObject> {
    const carried = new Map<number, PlacedObject>();
    for (const o of this.save.objects) if (o.on !== undefined && o.uid !== this.ghost?.uid) carried.set(o.on, o);
    return carried;
  }

  /** The decoration sitting on `support`, drawn right after it. */
  private drawCarried(support: PlacedObject): void {
    const top = this.carried.get(support.uid);
    if (!top) return;
    const place = this.perchedPlace(top, support);
    this.stamp(place.sprite, place.x, place.y, top.rot === 3);
  }

  /** A decoration sitting on `support` (an object, or the ghost moving it): its drawing and top-left world pixel. */
  private perchedPlace({ type, rot, style }: { type: PlaceableId; rot: Rotation; style?: ObjectStyleId }, support: PlacedObject): { sprite: Sprite; x: number; y: number } {
    const base = this.spriteOf(support, 0);
    const at = this.origin(support, base);
    const seat = seatOf(support.type, support.rot % 2 === 1 ? 'profile' : 'face', skinOf(support));
    const seatX = support.rot === 3 ? base.width - 1 - seat.x : seat.x;
    const sprite = perchedSprite(type as PercherId, rot % 2 === 1 ? 'profile' : 'face', style);
    return { sprite, x: at.x + seatX - Math.floor(sprite.width / 2), y: at.y + seat.y - sprite.height + 1 };
  }

  /** An object's drawing and top-left world pixel, on the ground or sitting on its support. */
  private drawnPlace(o: PlacedObject): { sprite: Sprite; x: number; y: number } {
    const support = this.supportOf(o);
    if (support) return this.perchedPlace(o, support);
    const sprite = this.spriteOf(o, 0);
    return { sprite, ...this.origin(o, sprite) };
  }

  /** The support a decoration sits on, where it is drawn this frame: the ghost when it is being moved. */
  private supportOf(o: { on?: number }): PlacedObject | undefined {
    if (o.on === undefined) return undefined;
    if (this.ghost?.uid === o.on) return this.ghost as PlacedObject;
    return this.save.objects.find((s) => s.uid === o.on);
  }

  /** Top-left world pixel of an object's drawing: centred on its footprint, standing on its bottom edge. */
  private origin(o: { x: number; y: number; type: PlaceableId; rot: Rotation }, sprite: Sprite): { x: number; y: number } {
    const [w, h] = footprint(o);
    // A flat piece (a path) lies exactly on its tile; the others stand one pixel lower, on their outline.
    const lower = placeable(o.type).flat ? 0 : 1;
    return { x: o.x * TILE + Math.floor((w * TILE - sprite.width) / 2), y: (o.y + h) * TILE - sprite.height + lower };
  }

  private stamp(sprite: Sprite, x: number, y: number, mirrored: boolean): void {
    if (!mirrored) {
      this.ctx.drawImage(sprite, x, y);
      return;
    }
    this.ctx.save();
    this.ctx.translate(x + sprite.width, y);
    this.ctx.scale(-1, 1);
    this.ctx.drawImage(sprite, 0, 0);
    this.ctx.restore();
  }

  private draw(now: number): void {
    const ctx = this.ctx;
    const camX = Math.round(this.cam.x * this.pixel) / this.pixel;
    const camY = Math.round(this.cam.y * this.pixel) / this.pixel;
    ctx.setTransform(this.pixel, 0, 0, this.pixel, -camX * this.pixel, -camY * this.pixel);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = this.floor;
    ctx.fillRect(camX - 2, camY - 2, this.width / this.scale + 4, this.height / this.scale + 4);
    if (this.ground) ctx.drawImage(this.ground, -GROUND_SIDE * TILE, -GROUND_MARGIN * TILE);
    this.drawWater(now);
    this.joins = joinIndex(this.save.objects, this.ghost);
    this.carried = this.carriedNow();

    const clock = Date.now();
    const view = { x0: camX - 3 * TILE, y0: camY - 3 * TILE, x1: camX + this.width / this.scale + 3 * TILE, y1: camY + this.height / this.scale + 5 * TILE };
    const visible = (x: number, y: number, w: number, h: number) => x + w > view.x0 && x < view.x1 && y + h > view.y0 && y < view.y1;

    // Fields first, as one tilled patch: their soil joins, the edge is drawn only where the patch ends.
    const fields = new Set<string>();
    for (const o of this.save.objects) if (o.type === 'field' && this.ghost?.uid !== o.uid) fields.add(`${o.x},${o.y}`);
    for (const o of this.save.objects) {
      if (o.type !== 'field' || this.ghost?.uid === o.uid || !visible(o.x * TILE, o.y * TILE, TILE, TILE)) continue;
      this.drawSoil(o.x, o.y, fields);
    }
    if (this.editMode || this.ghost) this.drawGrid();
    this.drawBirdShadow(now, view);

    type Drawable = { base: number; draw: () => void };
    const flat: (() => void)[] = [];
    const list: Drawable[] = [];
    for (const w of this.wild) {
      if (!visible(w.x, w.y, w.sprite.width, w.sprite.height)) continue;
      list.push({
        base: w.y + w.sprite.height,
        draw: () => {
          if (w.shadow) this.shadow(w.x + 3, w.y + w.sprite.height - 2, w.sprite.width - 6);
          ctx.drawImage(w.sprite, w.x, w.y);
        },
      });
    }
    const sign = signSprite();
    for (const s of this.signs) {
      const x = s.x * TILE + Math.floor((TILE - sign.width) / 2);
      const y = (s.y + 1) * TILE - sign.height + 1;
      list.push({ base: y + sign.height, draw: () => (this.shadow(x + 3, y + sign.height - 2, sign.width - 6), ctx.drawImage(sign, x, y)) });
    }
    for (const o of this.save.objects) {
      // A decoration sitting on another is drawn by its support, right after it.
      if (this.ghost?.uid === o.uid || o.on !== undefined) continue;
      const kind = placeable(o.type).kind;
      if (kind === 'field') {
        const state = fieldState(o, clock);
        if (state === 'empty') continue;
        const sway = state === 'ripe' && !this.reduced ? (Math.floor(now / 650 + o.x * 0.37 + o.y * 0.71) % 2 as 0 | 1) : 0;
        const plants = cropSprite(o.crop!, state, sway);
        const at = this.origin(o, plants);
        list.push({ base: at.y + plants.height, draw: () => this.drawFieldPlants(o, plants, at, now) });
        continue;
      }
      const sprite = this.spriteOf(o, now);
      const at = this.origin(o, sprite);
      if (!visible(at.x, at.y, sprite.width, sprite.height)) continue;
      const paint = () => {
        const chosen = this.selected === o.uid;
        if (chosen) ctx.globalAlpha = 0.75 + 0.2 * Math.sin(now / 180);
        this.shadow(at.x + 3, at.y + sprite.height - 2, sprite.width - 6);
        this.stamp(sprite, at.x, at.y, o.rot === 3);
        if (o.type === 'mill') this.drawSails(o, at, now);
        ctx.globalAlpha = 1;
        if (chosen) this.outline(o, '#fff6c8');
        this.drawSmoke(o, sprite, at, now);
        if (!this.reduced && (LEGENDARY.has(o.type) || (o.style !== undefined && LEGENDARY.has(o.style)))) this.drawTwinkles(sprite, at, now, o.uid);
        this.drawCarried(o);
      };
      if (placeable(o.type).flat) flat.push(paint);
      else list.push({ base: at.y + sprite.height, draw: paint });
      if (kind === 'pen') this.queueAnimals(o, list, at.y + sprite.height);
    }
    const painter = { stamp: (s: Sprite, x: number, y: number, mirrored: boolean) => this.stamp(s, x, y, mirrored), shadow: (x: number, y: number, w: number) => this.shadow(x, y, w) };
    this.village.queue(list, painter);
    this.strollers.queue(list, painter, ctx);
    if (this.ghost) list.push({ base: Infinity, draw: () => this.drawGhost(this.ghost!) });
    for (const paint of flat) paint();
    list.sort((a, b) => a.base - b.base);
    for (const d of list) d.draw();
    const light = this.daylight();
    this.drawLight(light, view, now);
    if (airOf(this.ambiance) === 'snow') this.drawSnow(now, view, light.night);
    else this.drawButterflies(now, light.night);
    this.drawParticles();

    // On top of everything: what is ready, and the ripe fields' sparkles.
    if (!this.editMode) {
      for (const o of this.save.objects) this.drawReady(o, clock, now);
      this.village.drawBubbles(ctx, now);
      this.strollers.drawHearts(ctx);
    }
  }

  // -----------------------------------------------
  // FIELDS AS ONE PATCH
  // -----------------------------------------------

  private drawSoil(x: number, y: number, fields: Set<string>): void {
    const ctx = this.ctx;
    const px = x * TILE;
    const py = y * TILE;
    ctx.drawImage(soilTile(), px, py);
    const has = (dx: number, dy: number) => fields.has(`${x + dx},${y + dy}`);
    ctx.fillStyle = OUTLINE;
    if (!has(0, -1)) ctx.fillRect(px, py, TILE, 1);
    if (!has(-1, 0)) ctx.fillRect(px, py, 1, TILE);
    if (!has(1, 0)) ctx.fillRect(px + TILE - 1, py, 1, TILE);
    if (!has(0, 1)) {
      // The patch's front edge: a darker lip of earth, so it sits in the ground instead of on it.
      ctx.fillStyle = SOIL_LIP;
      ctx.fillRect(px, py + TILE - 3, TILE, 2);
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(px, py + TILE - 1, TILE, 1);
    }
  }

  private drawFieldPlants(field: PlacedObject, plants: Sprite, at: { x: number; y: number }, now: number): void {
    const chosen = this.selected === field.uid;
    if (chosen) this.ctx.globalAlpha = 0.75 + 0.2 * Math.sin(now / 180);
    this.ctx.drawImage(plants, at.x, at.y);
    this.ctx.globalAlpha = 1;
    if (chosen) this.outline(field, '#fff6c8');
  }

  // -----------------------------------------------
  // LIFE: butterflies, a bird passing, chimney smoke, the stream glinting
  // -----------------------------------------------

  /** The hour's tint and how much of the night there is (0 by day, 1 deep at night). */
  private daylight(): { r: number; g: number; b: number; alpha: number; night: number } {
    const d = new Date();
    const hour = (d.getHours() + d.getMinutes() / 60 + this.hourOffset + 24) % 24;
    const keys = daylightKeys(d);
    let i = 0;
    while (i < keys.length - 2 && hour >= keys[i + 1][0]) i++;
    const [h0, [r0, g0, b0, a0]] = keys[i];
    const [h1, [r1, g1, b1, a1]] = keys[i + 1];
    const k = Math.min(1, Math.max(0, (hour - h0) / (h1 - h0)));
    const mix = (x: number, y: number) => x + (y - x) * k;
    // How deep in the night: lanterns and fireflies follow it.
    const { rise, set } = sunHours(d);
    const night = hour >= set ? Math.min(1, (hour - set) / 1.4) : hour < rise ? Math.min(1, (rise - hour) / 1) : 0;
    return { r: mix(r0, r1), g: mix(g0, g1), b: mix(b0, b1), alpha: mix(a0, a1), night };
  }

  private drawLight(light: ReturnType<FarmScene['daylight']>, view: { x0: number; y0: number; x1: number; y1: number }, now: number): void {
    if (light.alpha <= 0.01) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgba(${Math.round(light.r)}, ${Math.round(light.g)}, ${Math.round(light.b)}, ${light.alpha})`;
    ctx.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
    if (light.night > 0) {
      // Lanterns, lampposts, candles and bulbs glow once the evening comes.
      ctx.globalCompositeOperation = 'lighter';
      for (const o of this.save.objects) {
        if (o.uid === this.ghost?.uid) continue;
        const glows = glowsOf(o.type, o.rot % 2 === 1 ? 'profile' : 'face', o.style);
        if (glows.length === 0) continue;
        const { sprite, ...at } = this.drawnPlace(o);
        for (const g of glows) {
          const x = at.x + (o.rot === 3 ? sprite.width - g.x : g.x);
          const y = at.y + g.y;
          const glow = ctx.createRadialGradient(x, y, 1, x, y, g.r);
          const tint = g.tint ?? '255, 205, 120';
          glow.addColorStop(0, `rgba(${tint}, ${0.55 * light.night})`);
          glow.addColorStop(1, `rgba(${tint}, 0)`);
          ctx.fillStyle = glow;
          ctx.fillRect(x - g.r, y - g.r, 2 * g.r, 2 * g.r);
        }
      }
      this.drawGarlands(light.night, view, now);
    }
    ctx.restore();
  }

  /** The garlands of the forest's edge at night: each bulb glows, slowly brighter and softer (one breath in ~6 s). */
  private drawGarlands(night: number, view: { x0: number; y0: number; x1: number; y1: number }, now: number): void {
    const ctx = this.ctx;
    for (const w of this.wild) {
      if (!w.bulbs || w.x + w.sprite.width < view.x0 || w.x > view.x1 || w.y + w.sprite.height < view.y0 || w.y > view.y1) continue;
      for (const [k, b] of w.bulbs.entries()) {
        const breath = this.reduced ? 0.8 : 0.6 + 0.4 * Math.sin(now / 950 + k * 1.7 + w.x * 0.13);
        const glow = bulbGlow(b.colour);
        ctx.globalAlpha = night * breath;
        ctx.drawImage(glow, w.x + b.x - (glow.width >> 1), w.y + b.y - (glow.height >> 1));
      }
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Snow falling over the whole view (the Christmas ambiance): flakes of one or two pixels drifting down and sideways,
   * worked out from the clock alone (nothing to keep), slower and fewer with reduced motion: none.
   */
  private drawSnow(now: number, view: { x0: number; y0: number; x1: number; y1: number }, night: number): void {
    if (this.reduced) return;
    const ctx = this.ctx;
    const w = view.x1 - view.x0;
    const h = view.y1 - view.y0;
    const count = Math.round((w * h) / (TILES_PER_FLAKE * TILE * TILE));
    // Flakes live in a field fixed to the world, so they do not slide when the camera moves.
    const fieldW = 40 * TILE;
    const fieldH = 30 * TILE;
    const random = mulberry32(19);
    ctx.fillStyle = night > 0.4 ? 'rgba(235, 242, 255, 0.85)' : 'rgba(255, 255, 255, 0.95)';
    const shown = Math.min(count, 600);
    for (let i = 0; i < shown; i++) {
      const fall = 0.006 + random() * 0.008;
      const size = random() < 0.3 ? 2 : 1;
      const sway = random() * Math.PI * 2;
      const fx = random() * fieldW + Math.sin(now / 1400 + sway) * 5 + now * 0.0015;
      const fy = random() * fieldH + now * fall;
      // Wrapped into the field, then the copy of the field that falls on the view.
      const lx = ((fx % fieldW) + fieldW) % fieldW;
      const ly = ((fy % fieldH) + fieldH) % fieldH;
      const x = view.x0 + ((((lx - view.x0) % fieldW) + fieldW) % fieldW);
      const y = view.y0 + ((((ly - view.y0) % fieldH) + fieldH) % fieldH);
      if (x > view.x1 || y > view.y1) continue;
      ctx.fillRect(Math.round(x), Math.round(y), size, size);
    }
  }

  /** Butterflies by day; at night the same little flights become fireflies. */
  private drawButterflies(now: number, night: number): void {
    if (this.reduced) return;
    if (night > 0.4) {
      const ctx = this.ctx;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const b of this.butterflies) {
        const blink = 0.5 + 0.5 * Math.sin(now / 420 + b.phase * 9);
        ctx.fillStyle = `rgba(255, 240, 140, ${0.35 + 0.65 * blink})`;
        ctx.fillRect(Math.round(b.x) + 2, Math.round(b.y) + 2, 2, 2);
        ctx.fillStyle = `rgba(255, 230, 120, ${0.15 * blink})`;
        ctx.fillRect(Math.round(b.x), Math.round(b.y), 6, 6);
      }
      ctx.restore();
      return;
    }
    for (const b of this.butterflies) {
      const frame = (Math.floor(now / 140 + b.phase * 7) % 2) as 0 | 1;
      const bob = Math.round(Math.sin(now / 300 + b.phase * 6) * 2);
      this.ctx.drawImage(butterflySprite(b.colour, frame), Math.round(b.x), Math.round(b.y) + bob);
    }
  }

  private flutter(dt: number): void {
    if (this.reduced) return;
    const owned = this.ownedBox();
    if (!owned) return;
    while (this.butterflies.length < BUTTERFLIES) {
      const x = owned.x0 + Math.random() * (owned.x1 - owned.x0);
      const y = owned.y0 + Math.random() * (owned.y1 - owned.y0);
      this.butterflies.push({ x, y, tx: x, ty: y, colour: (this.butterflies.length % 3) as 0 | 1 | 2, phase: Math.random() });
    }
    for (const b of this.butterflies) {
      const dx = b.tx - b.x;
      const dy = b.ty - b.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 2) {
        b.tx = Math.min(Math.max(b.x + (Math.random() - 0.5) * 120, owned.x0), owned.x1);
        b.ty = Math.min(Math.max(b.y + (Math.random() - 0.5) * 90, owned.y0), owned.y1);
        continue;
      }
      const step = Math.min(distance, dt * 0.02);
      b.x += (dx / distance) * step;
      b.y += (dy / distance) * step;
    }
  }

  /** The owned land's bounding box in world pixels, where butterflies stay. */
  private ownedBox(): { x0: number; y0: number; x1: number; y1: number } | null {
    if (this.save.parcels.length === 0) return null;
    const xs = this.save.parcels.map((p) => (p % PARCELS_W) * PARCEL);
    const ys = this.save.parcels.map((p) => Math.floor(p / PARCELS_W) * PARCEL);
    return { x0: Math.min(...xs) * TILE, y0: Math.min(...ys) * TILE, x1: (Math.max(...xs) + PARCEL) * TILE - 8, y1: (Math.max(...ys) + PARCEL) * TILE - 8 };
  }

  /** Now and then the shadow of a bird glides over the farm. */
  private drawBirdShadow(now: number, view: { x0: number; y0: number; x1: number; y1: number }): void {
    if (this.reduced) return;
    const cycle = (now % BIRD_EVERY_MS) / BIRD_FLIGHT_MS;
    if (cycle > 1) return;
    const run = Math.floor(now / BIRD_EVERY_MS);
    const lane = mulberry32(run)();
    const x = view.x0 + (view.x1 - view.x0) * cycle;
    const y = view.y0 + (view.y1 - view.y0) * (0.2 + 0.6 * lane) - cycle * 40;
    const flap = Math.floor(now / 220) % 2 === 0 ? 7 : 5;
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(40, 55, 30, 0.13)';
    ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 2);
    ctx.fillRect(Math.round(x) - flap, Math.round(y) - 1, flap - 1, 1);
    ctx.fillRect(Math.round(x) + 2, Math.round(y) - 1, flap - 1, 1);
  }

  private drawSmoke(o: PlacedObject, sprite: Sprite, at: { x: number; y: number }, now: number): void {
    if (this.reduced || pendingJobs(o, Date.now()) === 0) return;
    const chimney = chimneyOf(o.type, o.rot % 2 === 1 ? 'profile' : 'face');
    if (!chimney) return;
    const cx = at.x + (o.rot === 3 ? sprite.width - chimney.x : chimney.x);
    const ctx = this.ctx;
    for (let i = 0; i < 3; i++) {
      const k = ((now / 1700 + i / 3) % 1);
      ctx.globalAlpha = 0.85 * (1 - k);
      ctx.fillStyle = '#fffaf2';
      const sx = Math.round(cx + Math.sin(k * 5 + i) * 2 + k * 3);
      const sy = Math.round(at.y + chimney.y - 2 - k * 16);
      const size = k < 0.4 ? 2 : 3;
      ctx.fillRect(sx - 1, sy, size, size - 1);
    }
    ctx.globalAlpha = 1;
  }

  /** Little glints running down the stream. */
  private drawWater(now: number): void {
    // Frozen at Christmas: no ripples.
    if (this.reduced || this.ambiance === 'christmas') return;
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    const x0 = Math.floor(this.cam.x / TILE) - 1;
    const y0 = Math.floor(this.cam.y / TILE) - 1;
    const x1 = x0 + Math.ceil(this.width / this.scale / TILE) + 2;
    const y1 = y0 + Math.ceil(this.height / this.scale / TILE) + 2;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!isWater(tx, ty) || (tx === 18 && (ty === 11 || ty === 12))) continue;
        const seed = (tx * 73 + ty * 151) % 97;
        const k = ((now / 2600 + seed / 97) % 1);
        if (k > 0.5) continue;
        const along = tx === 18 ? 'y' : 'x';
        const gx = tx * TILE + (along === 'x' ? Math.floor(k * 2 * TILE) : 4 + (seed % 8));
        const gy = ty * TILE + (along === 'y' ? Math.floor(k * 2 * TILE) : 5 + (seed % 6));
        ctx.fillRect(gx, gy, 2, 1);
      }
    }
  }

  private drawGrid(): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    const line = 1 / this.pixel;
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        if (!isOwned(this.save, x, y) || isWater(x, y)) continue;
        ctx.fillRect(x * TILE, y * TILE, TILE, line);
        ctx.fillRect(x * TILE, y * TILE, line, TILE);
      }
    }
  }

  private shadow(x: number, y: number, w: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(52, 70, 40, 0.22)';
    const rx = w / 2;
    for (let dy = -2; dy <= 2; dy++) {
      const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / 9));
      ctx.fillRect(Math.round(x + rx - half), y + dy, half * 2, 1);
    }
  }

  private outline(o: PlacedObject | Ghost, color: string): void {
    const [w, h] = footprint(o);
    const ctx = this.ctx;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 / this.pixel;
    ctx.strokeRect(o.x * TILE + 0.5, o.y * TILE + 0.5, w * TILE - 1, h * TILE - 1);
  }

  private drawSails(mill: PlacedObject, at: { x: number; y: number }, now: number): void {
    const view = mill.rot % 2 === 1 ? 'profile' : 'face';
    const working = pendingJobs(mill, Date.now()) > 0 && !this.reduced;
    const sails = millSails(view, working ? (Math.floor(now / 380) % 2 as 0 | 1) : 0);
    const hub = millHub(view);
    const body = objectSprite('mill', view);
    const hubX = mill.rot === 3 ? body.width - hub.x : hub.x;
    this.ctx.drawImage(sails, Math.round(at.x + hubX - sails.width / 2), Math.round(at.y + hub.y - sails.height / 2));
  }

  private drawGhost(ghost: Ghost): void {
    const ctx = this.ctx;
    const fits = this.events.ghostFits(ghost);
    const support = this.supportOf(ghost);
    if (support) {
      // Sitting on a support: drawn on it, the support's footprint tinted.
      const place = this.perchedPlace(ghost, support);
      ctx.globalAlpha = 0.85;
      this.stamp(place.sprite, place.x, place.y, ghost.rot === 3);
      ctx.globalAlpha = 1;
      const [sw, sh] = footprint(support);
      ctx.fillStyle = fits ? 'rgba(120, 220, 110, 0.35)' : 'rgba(235, 70, 70, 0.5)';
      ctx.fillRect(support.x * TILE, support.y * TILE, sw * TILE, sh * TILE);
      this.outline(support, fits ? '#e9ffd9' : '#ffd6d6');
      return;
    }
    const [w, h] = footprint(ghost);
    const key = joinKey(ghost);
    const sprite = ghost.type === 'field' ? fieldSprite(null, 'empty')
      : isTree(ghost.type) ? treeSprite(ghost.type, false)
      : key ? joinedSprite(ghost.type, skinOf(ghost), joinMask(this.joins, ghost.x, ghost.y, key))
      : objectSprite(ghost.type, ghost.rot % 2 === 1 ? 'profile' : 'face', ghost.style);
    const at = this.origin(ghost, sprite);
    ctx.globalAlpha = 0.8;
    this.stamp(sprite, at.x, at.y, ghost.rot === 3);
    // A support being moved takes what sits on it along.
    if (ghost.uid !== undefined) this.drawCarried(ghost as PlacedObject);
    ctx.globalAlpha = 1;
    // The tint goes over the drawing, so a red footprint shows even under a tall building.
    ctx.fillStyle = fits ? 'rgba(120, 220, 110, 0.35)' : 'rgba(235, 70, 70, 0.5)';
    ctx.fillRect(ghost.x * TILE, ghost.y * TILE, w * TILE, h * TILE);
    this.outline(ghost, fits ? '#e9ffd9' : '#ffd6d6');
  }

  /** A legendary treasure (or one wearing a legendary look) twinkles: three small stars come and go around it. */
  private drawTwinkles(sprite: Sprite, at: { x: number; y: number }, now: number, uid: number): void {
    const ctx = this.ctx;
    for (let k = 0; k < 3; k++) {
      const t = now / 1500 + k / 3 + uid * 0.13;
      const phase = t % 1;
      if (phase >= 0.45) continue;
      const cycle = Math.floor(t);
      const hash = (Math.imul(cycle, 73856093) ^ Math.imul(k + 1, 19349663) ^ Math.imul(uid + 1, 83492791)) >>> 0;
      const x = Math.round(at.x + 2 + (hash % Math.max(1, sprite.width - 4)));
      const y = Math.round(at.y + 2 + ((hash >>> 8) % Math.max(1, Math.floor(sprite.height * 0.7))));
      ctx.fillStyle = k === 1 ? '#fff6b0' : '#ffffff';
      if (phase > 0.1 && phase < 0.32) {
        ctx.fillRect(x, y - 1, 1, 3);
        ctx.fillRect(x - 1, y, 3, 1);
      } else ctx.fillRect(x, y, 1, 1);
    }
  }

  private drawReady(o: PlacedObject, clock: number, now: number): void {
    const ctx = this.ctx;
    if (o.type === 'field') {
      if (this.reduced || fieldState(o, clock) !== 'ripe') return;
      const phase = (now / 900 + o.x * 0.37 + o.y * 0.61) % 1;
      if (phase >= 0.35) return;
      const x = o.x * TILE + 3 + ((o.x * 7 + o.y * 3) % 10);
      const y = o.y * TILE + 1 + ((o.x * 5) % 6);
      ctx.fillStyle = '#fffbe0';
      ctx.fillRect(x, y - 1, 1, 3);
      ctx.fillRect(x - 1, y, 3, 1);
      return;
    }
    const shown = this.readyIcon(o, clock);
    if (!shown) return;
    const { icon, alpha } = shown;
    const bubble = readyBubble();
    const place = this.readyBubblePlace(o, now);
    const bob = this.reduced ? 0 : Math.round(Math.sin(now / 260 + o.x) * 1.5);
    const bx = place.x;
    const by = place.y + bob;
    ctx.globalAlpha = alpha;
    ctx.drawImage(bubble, bx, by);
    ctx.drawImage(icon, Math.round(bx + bubble.width / 2 - icon.width / 2), Math.round(by + (bubble.height - 2) / 2 - icon.height / 2));
    ctx.globalAlpha = 1;
  }

  /** The icon of the small bubble over an object (something to collect, a parcel, food to give), if it shows one. */
  private readyIcon(o: PlacedObject, clock: number): { icon: Sprite; alpha: number } | null {
    if (o.type === 'field') return null;
    if (o.type === 'mailbox') return this.save.mail.waiting > 0 ? { icon: uiIcon('gift'), alpha: 1 } : null;
    if (o.type === 'fishingPond') return this.save.pond.fish > 0 ? { icon: fishIcon('perch'), alpha: 1 } : null;
    if (o.type === 'marketCart' || o.type === 'hallCart' || o.type === 'train') {
      // The cart's order: plain when it can be delivered (a wagon of the train, loaded), faded while goods are missing.
      const order = cartOf(this.save, o.type).order;
      if (!order) return null;
      const wanted = Object.entries(order.items).filter(([id]) => !order.loaded?.includes(id as ItemId));
      const complete = o.type === 'train' ? wanted.some(([id, n]) => have(this.save, id as ItemId) >= (n ?? 0)) : wanted.every(([id, n]) => have(this.save, id as ItemId) >= (n ?? 0));
      return { icon: uiIcon('orders'), alpha: complete ? 1 : 0.6 };
    }
    const ready = readyOn(o, clock);
    if (ready === 'nuts') return { icon: uiIcon('nut'), alpha: 1 };
    if (ready) return { icon: itemIcon(ready), alpha: 1 };
    if (placeable(o.type).kind === 'pen') {
      const animal = penAnimal(o);
      if (hungryAnimals(o) > 0 && have(this.save, animal.feed) > 0) return { icon: itemIcon(animal.feed), alpha: 0.8 };
    }
    return null;
  }

  /** Where an object's ready bubble is drawn: its top-left in the world, before it bobs. */
  private readyBubblePlace(o: PlacedObject, now: number): { x: number; y: number } {
    const sprite = this.spriteOf(o, now);
    const at = this.origin(o, sprite);
    const bubble = readyBubble();
    return { x: Math.round(at.x + sprite.width / 2 - bubble.width / 2), y: at.y - bubble.height + 4 };
  }

  /** The object whose ready bubble is under a world point: the bubbles are drawn over everything, so they are touched first. */
  private readyBubbleAt(w: { x: number; y: number }): PlacedObject | null {
    if (this.editMode || this.ghost) return null;
    const now = Date.now();
    const bubble = readyBubble();
    // Two pixels of margin all round cover the bob.
    for (const o of this.save.objects) {
      if (!this.readyIcon(o, now)) continue;
      const place = this.readyBubblePlace(o, now);
      if (w.x >= place.x - 2 && w.x < place.x + bubble.width + 2 && w.y >= place.y - 2 && w.y < place.y + bubble.height + 2) return o;
    }
    return null;
  }

  // -----------------------------------------------
  // ANIMALS: wander in their pen's yard
  // -----------------------------------------------

  /** Where the pen's animals may stand (their sprite's top-left): the drawing's own area when it has one, else the lower half. */
  private yard(pen: PlacedObject): { x0: number; y0: number; x1: number; y1: number } {
    const [w, h] = footprint(pen);
    const sprite = animalSprite(penAnimal(pen).id, 0);
    const view = pen.rot % 2 === 1 ? 'profile' : 'face';
    const area = penAreaOf(pen.type, view);
    if (area) {
      const body = objectSprite(pen.type as Parameters<typeof objectSprite>[0], view);
      const at = this.origin(pen, body);
      // A profile turned the other way is drawn mirrored: so is its area.
      const mirrored = pen.rot === 3;
      return {
        x0: at.x + (mirrored ? body.width - area.x1 - sprite.width : area.x0),
        x1: at.x + (mirrored ? body.width - area.x0 - sprite.width : area.x1),
        y0: at.y + area.y0,
        y1: at.y + area.y1,
      };
    }
    return { x0: pen.x * TILE + 5, y0: pen.y * TILE + Math.round(h * TILE * 0.5), x1: (pen.x + w) * TILE - 5 - sprite.width, y1: (pen.y + h) * TILE - 6 - sprite.height };
  }

  private actorsOf(pen: PlacedObject): Actor[] {
    let actors = this.actors.get(pen.uid);
    const count = pen.animals?.length ?? 0;
    if (!actors) this.actors.set(pen.uid, (actors = []));
    const yard = this.yard(pen);
    while (actors.length < count) {
      const x = yard.x0 + Math.random() * (yard.x1 - yard.x0);
      const y = yard.y0 + Math.random() * (yard.y1 - yard.y0);
      actors.push({ x, y, tx: x, ty: y, wait: Math.random() * 2000, face: Math.random() < 0.5 ? 1 : -1, peck: 0 });
    }
    actors.length = count;
    // A moved pen takes its animals along.
    for (const a of actors) {
      if (a.x < yard.x0 - 2 || a.x > yard.x1 + 2 || a.y < yard.y0 - 2 || a.y > yard.y1 + 2) {
        a.x = a.tx = yard.x0 + Math.random() * (yard.x1 - yard.x0);
        a.y = a.ty = yard.y0 + Math.random() * (yard.y1 - yard.y0);
      }
    }
    return actors;
  }

  /** Animals stand in the yard, so they are drawn right after their pen, front ones last. */
  private queueAnimals(pen: PlacedObject, list: { base: number; draw: () => void }[], penBase: number): void {
    const id = penAnimal(pen).id;
    const breeds = pen.animals ?? [];
    const flies = GAIT[id].flies;
    const now = performance.now();
    this.actorsOf(pen).forEach((a, i) => {
      // A flying animal flaps all the time (frame 1 = wings up) and bobs in the air; the others show frame 1 when idle.
      const frame = flies ? ((Math.floor(now / 120 + i * 3) % 2) as 0 | 1) : a.peck > 0 ? 1 : 0;
      const bob = flies && !this.reduced ? Math.round(Math.sin(now / 280 + i * 1.7) * 1.5) : 0;
      const rare = breeds[i];
      const sprite = rare ? breedSprite(rare, frame) : animalSprite(id, frame);
      // Flyers are drawn over the whole pen, its hives included.
      const base = flies ? penBase + 0.5 : penBase + 0.01 + a.y / 10000;
      const shines = !!rare && LEGENDARY.has(rare) && !this.reduced;
      list.push({
        base,
        draw: () => {
          this.stamp(sprite, Math.round(a.x), Math.round(a.y) + bob, a.face < 0);
          if (shines) this.drawTwinkles(sprite, { x: Math.round(a.x), y: Math.round(a.y) + bob }, now, pen.uid * 7 + i);
        },
      });
    });
  }

  // -----------------------------------------------
  // PARTICLES
  // -----------------------------------------------

  /** Grains bursting out of a field that was just picked. */
  burstCrop(field: { x: number; y: number }, crop: CropId): void {
    if (this.reduced) return;
    const colours = CROP_COLOURS[crop];
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const speed = 0.04 + Math.random() * 0.05;
      const life = 450 + Math.random() * 300;
      this.particles.push({
        x: field.x * TILE + 4 + Math.random() * 8,
        y: field.y * TILE + 6 + Math.random() * 4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        max: life,
        color: colours[i % colours.length],
      });
    }
  }

  /** A heart above one animal of the pen. */
  cheer(pen: PlacedObject): void {
    const actors = this.actorsOf(pen);
    const a = actors[Math.floor(Math.random() * actors.length)];
    if (!a) return;
    this.particles.push({ x: a.x + 1, y: a.y - 6, vx: 0, vy: -0.012, life: 1000, max: 1000, color: '', sprite: heartSprite() });
    a.peck = 0;
    a.wait = 900;
  }

  private updateParticles(dt: number): void {
    if (this.particles.length === 0) return;
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (!p.sprite) p.vy += 0.00018 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  private drawParticles(): void {
    const ctx = this.ctx;
    for (const p of this.particles) {
      ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.6);
      if (p.sprite) ctx.drawImage(p.sprite, Math.round(p.x), Math.round(p.y));
      else {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  private walk(dt: number): void {
    if (this.reduced) return;
    for (const pen of this.save.objects) {
      if (placeable(pen.type).kind !== 'pen') continue;
      const yard = this.yard(pen);
      const gait = GAIT[penAnimal(pen).id];
      for (const a of this.actorsOf(pen)) {
        if (a.peck > 0) a.peck -= dt;
        if (a.wait > 0) {
          a.wait -= dt;
          if (a.wait <= 0) {
            a.tx = yard.x0 + Math.random() * (yard.x1 - yard.x0);
            a.ty = yard.y0 + Math.random() * (yard.y1 - yard.y0);
          }
          continue;
        }
        const dx = a.tx - a.x;
        const dy = a.ty - a.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 1) {
          a.wait = gait.flies ? 150 + Math.random() * 500 : 800 + Math.random() * 2600;
          if (!gait.flies && Math.random() < 0.6) a.peck = gait.gesture;
          continue;
        }
        const step = Math.min(distance, dt * WALK_SPEED * gait.pace);
        a.x += (dx / distance) * step;
        a.y += (dy / distance) * step;
        a.face = dx >= 0 ? 1 : -1;
      }
    }
  }

  // -----------------------------------------------
  // TOUCH: tap, drag to look around, swipe to harvest, drag the ghost, pinch to zoom
  // -----------------------------------------------

  /** What stands under a screen point: an object's ready bubble, an object (its footprint first, then its drawing), or a sign. */
  targetAtClient(clientX: number, clientY: number): PlacedObject | { parcel: number } | null {
    const w = this.toWorld(clientX, clientY);
    return this.readyBubbleAt(w) ?? this.objectAtWorld(w);
  }

  /** The object or sign under a world point, ready bubbles left aside. */
  private objectAtWorld(w: { x: number; y: number }): PlacedObject | { parcel: number } | null {
    const tx = Math.floor(w.x / TILE);
    const ty = Math.floor(w.y / TILE);
    const sign = this.signs.find((s) => s.x === tx && (s.y === ty || s.y - 1 === ty));
    if (sign) return { parcel: sign.parcel };
    // A decoration sitting on another is on top: touching its drawing picks it, not its support.
    for (const o of this.save.objects) {
      if (o.on === undefined) continue;
      const { sprite, x, y } = this.drawnPlace(o);
      if (w.x >= x && w.x < x + sprite.width && w.y >= y && w.y < y + sprite.height) return o;
    }
    const byDepth = this.save.objects.filter((o) => o.on === undefined).sort((a, b) => footprintBottom(b) - footprintBottom(a));
    const onFootprint = (o: PlacedObject) => {
      const [fw, fh] = footprint(o);
      return tx >= o.x && tx < o.x + fw && ty >= o.y && ty < o.y + fh;
    };
    const standing = byDepth.find((o) => !placeable(o.type).flat && onFootprint(o));
    if (standing) return standing;
    for (const o of byDepth) {
      const kind = placeable(o.type).kind;
      if (kind !== 'machine' && kind !== 'pen' && kind !== 'tree') continue;
      const sprite = this.spriteOf(o, 0);
      const at = this.origin(o, sprite);
      if (w.x >= at.x + 2 && w.x < at.x + sprite.width - 2 && w.y >= at.y + 2 && w.y < at.y + sprite.height) return o;
    }
    // A path lies under everything: a crown or a roof drawn over it is touched first.
    return byDepth.find((o) => placeable(o.type).flat && onFootprint(o)) ?? null;
  }

  /** The order of a villager waiting under a screen point; none while arranging the farm. */
  private visitorAtClient(clientX: number, clientY: number): number | null {
    if (this.editMode || this.ghost) return null;
    const w = this.toWorld(clientX, clientY);
    return this.village.hit(w.x, w.y);
  }

  /** Whether a stroller is under a screen point; none while arranging the farm. */
  private strollerAtClient(clientX: number, clientY: number): boolean {
    if (this.editMode || this.ghost) return false;
    const w = this.toWorld(clientX, clientY);
    return this.strollers.isAt(w.x, w.y);
  }

  /** The field under a screen point; a bubble floating over it does not hide it from a sowing or harvesting swipe. */
  fieldAtClient(clientX: number, clientY: number): PlacedObject | null {
    const target = this.objectAtWorld(this.toWorld(clientX, clientY));
    return target && 'uid' in target && target.type === 'field' ? target : null;
  }

  /** Fields under a finger's path between two events: a quick swipe skips none. */
  fieldsAlong(from: { x: number; y: number }, to: { x: number; y: number }): PlacedObject[] {
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 5));
    const found: PlacedObject[] = [];
    for (let i = 1; i <= steps; i++) {
      const field = this.fieldAtClient(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
      if (field && !found.includes(field)) found.push(field);
    }
    return found;
  }

  private isOnGhost(clientX: number, clientY: number): boolean {
    if (!this.ghost) return false;
    const w = this.toWorld(clientX, clientY);
    const [gw, gh] = footprint(this.ghost);
    return w.x >= this.ghost.x * TILE - 4 && w.x < (this.ghost.x + gw) * TILE + 4 && w.y >= this.ghost.y * TILE - 20 && w.y < (this.ghost.y + gh) * TILE + 4;
  }

  /** A finger still held on the object it touched: it becomes the ghost, and the same finger drags it on. */
  private hold(gesture: NonNullable<FarmScene['gesture']>, target: PlacedObject): void {
    this.holdTimer = null;
    if (this.gesture !== gesture || gesture.mode !== 'pending' || this.pointers.size !== 1) return;
    if (!this.events.longPress(target) || !this.ghost) return;
    navigator.vibrate?.(12);
    const w = this.toWorld(gesture.x, gesture.y);
    gesture.mode = 'ghost';
    gesture.grab = [Math.floor(w.x / TILE) - this.ghost.x, Math.floor(w.y / TILE) - this.ghost.y];
    this.wake();
  }

  private cancelHold(): void {
    if (this.holdTimer !== null) window.clearTimeout(this.holdTimer);
    this.holdTimer = null;
  }

  private listen(): void {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      this.wake();
      this.cancelHold();
      // A finger takes the view back from a glide.
      this.panGoal = null;
      c.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.zoomGoal = null;
        // The world point between the two fingers stays under them: pinching zooms and pans at once.
        this.gesture = { mode: 'pinch', distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), tiles: this.viewTiles, anchor: this.toWorld((a.x + b.x) / 2, (a.y + b.y) / 2) };
        return;
      }
      if (this.pointers.size > 2) return;
      const target = this.targetAtClient(e.clientX, e.clientY);
      const onGhost = this.isOnGhost(e.clientX, e.clientY);
      const w = this.toWorld(e.clientX, e.clientY);
      const grab: [number, number] = this.ghost ? [Math.floor(w.x / TILE) - this.ghost.x, Math.floor(w.y / TILE) - this.ghost.y] : [0, 0];
      const gesture = { mode: onGhost ? 'ghost' as const : 'pending' as const, x: e.clientX, y: e.clientY, last: { x: e.clientX, y: e.clientY }, camX: this.cam.x, camY: this.cam.y, target, grab };
      this.gesture = gesture;
      if (!this.editMode && !this.ghost && target && 'uid' in target) this.holdTimer = window.setTimeout(() => this.hold(gesture, target), LONG_PRESS_MS);
    });
    c.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' && e.buttons === 0) c.classList.toggle('is-pointing', this.targetAtClient(e.clientX, e.clientY) !== null || this.visitorAtClient(e.clientX, e.clientY) !== null || this.strollerAtClient(e.clientX, e.clientY));
      if (!this.pointers.has(e.pointerId)) return;
      this.wake();
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const g = this.gesture;
      if (!g) return;
      if (g.mode === 'pinch') {
        const [a, b] = [...this.pointers.values()];
        if (!a || !b) return;
        const box = this.canvas.getBoundingClientRect();
        this.viewTiles = (g.tiles * g.distance) / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
        this.applyZoom();
        this.cam.x = g.anchor.x - ((a.x + b.x) / 2 - box.left) / this.scale;
        this.cam.y = g.anchor.y - ((a.y + b.y) / 2 - box.top) / this.scale;
        this.clampCamera();
        return;
      }
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      if (g.mode === 'pending') {
        if (Math.hypot(dx, dy) < DRAG_START_PX) return;
        this.cancelHold();
        const ripe = g.target && 'uid' in g.target && g.target.type === 'field' && fieldState(g.target, Date.now()) === 'ripe';
        g.mode = ripe && !this.editMode && !this.ghost ? 'harvest' : 'pan';
        if (g.mode === 'harvest') this.events.harvest(g.target as PlacedObject);
      }
      if (g.mode === 'pan') {
        c.classList.add('is-dragging');
        this.cam.x = g.camX - dx / this.scale;
        this.cam.y = g.camY - dy / this.scale;
        this.clampCamera();
      } else if (g.mode === 'harvest') {
        for (const field of this.fieldsAlong(g.last, { x: e.clientX, y: e.clientY })) if (fieldState(field, Date.now()) === 'ripe') this.events.harvest(field);
        g.last = { x: e.clientX, y: e.clientY };
      } else if (g.mode === 'ghost' && this.ghost) {
        const w = this.toWorld(e.clientX, e.clientY);
        const x = Math.floor(w.x / TILE) - g.grab[0];
        const y = Math.floor(w.y / TILE) - g.grab[1];
        const [gw, gh] = footprint(this.ghost);
        const nx = Math.min(Math.max(x, 0), MAP_W - gw);
        const ny = Math.min(Math.max(y, 0), MAP_H - gh);
        if (nx !== this.ghost.x || ny !== this.ghost.y) {
          this.ghost.x = nx;
          this.ghost.y = ny;
          this.events.ghostMoved(this.ghost);
        }
      }
    });
    const end = (e: PointerEvent) => {
      if (!this.pointers.delete(e.pointerId)) return;
      this.cancelHold();
      const g = this.gesture;
      if (this.pointers.size > 0) return;
      this.gesture = null;
      c.classList.remove('is-dragging');
      this.wake();
      if (g?.mode === 'pinch') this.settleZoom();
      if (g && g.mode === 'pending' && e.type === 'pointerup') {
        const visitor = this.visitorAtClient(g.x, g.y);
        const w = this.toWorld(g.x, g.y);
        const stroller = visitor === null && !this.editMode && !this.ghost ? this.strollers.touch(w.x, w.y) : null;
        if (visitor !== null) this.events.visitor(visitor);
        else if (stroller) this.events.stroller(stroller.first, this.toScreen(stroller.head.x, stroller.head.y));
        else this.events.tap(g.target, [Math.floor(w.x / TILE), Math.floor(w.y / TILE)]);
      }
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    c.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoomGoal = null;
        this.zoomAround(this.viewTiles * Math.exp(e.deltaY * 0.0015), e.clientX, e.clientY);
        this.wake();
        window.clearTimeout(this.wheelTimer);
        this.wheelTimer = window.setTimeout(() => this.settleZoom(), SETTLE_AFTER_WHEEL_MS);
      },
      { passive: false },
    );
  }
}

function footprintBottom(o: PlacedObject): number {
  return o.y + footprint(o)[1];
}
