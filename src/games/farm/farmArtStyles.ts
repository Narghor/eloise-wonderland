import { mulberry32 } from '../../random';
import type { BuildingStyle } from './data/styles';
import type { DecorStyleId } from './data/types';
import type { Glow } from './farmArtDecor';
import { C, IRON, IRON_LIGHT, OUTLINE, ROOF_RED, ROOF_TONES, WARM_STONE, canvas, type Sprite, type View } from './farmPaint';
// The level 31-50 decorations' styles, drawn next to their decorations (those files import only types from here).
import { LOT4A_STYLE_RECIPES } from './farmArtLot4Decor';
import { LOT4B_STYLE_RECIPES } from './farmArtLot4Decor2';
import { LOT4_SPECIAL_STYLE_RECIPES } from './farmArtLot4Special';

// -----------------------------------------------
// BUILDING STYLES: a drawing repainted with other materials (docs/ferme.md 26)
// -----------------------------------------------
// Every roof is painted with one of the tones of ROOF_TONES, the wood with C.wood*, the stone with WARM_STONE: a
// style swaps those colours pixel for pixel, then paints its touch over the roofs it found. The building's own
// drawing never changes, so a new building wears every style at once.

const SNOW = '#ffffff';
const SNOW_SHADE = '#e6f0fa';
const ICICLE = '#cfe6f7';
const ICING = '#fffaf2';
const SPRINKLES = ['#e0475b', '#5aa54a', '#5c9fd6'];
const PETALS = ['#ffffff', '#f06a96'];
const SPARKLE = '#fff6c8';
const IVY = ['#468a3b', '#5aa54a', '#7cc456', '#5aa54a'];
/** Light, base, dark of each band, red to violet. */
const RAINBOW_ROOF = [
  ['#ffb3b3', '#f06a6a', '#c94a4a'], ['#ffd2a0', '#f5a04a', '#d07a2a'], ['#fff1a0', '#ffd84a', '#e0ae2a'],
  ['#c8efb0', '#7cc456', '#5aa54a'], ['#b9d0f7', '#6a98cc', '#4f78ab'], ['#dccaf2', '#ab8fd8', '#8a6dbb'],
] as const;

const rgb = (hex: string): number => parseInt(hex.slice(1), 16);
/** Every roof colour, with its rank in its tones (light 0 to deep 3): the rainbow keeps the drawing's light and shade. */
const ROOF_RANK = new Map<number, number>();
for (const tones of ROOF_TONES) tones.forEach((col, rank) => {
  if (!ROOF_RANK.has(rgb(col))) ROOF_RANK.set(rgb(col), rank);
});
const WOOD: readonly string[] = [C.woodLight, C.wood, C.woodDark];

/** The colours a style swaps: from each roof's tone to the style's tone of the same rank, likewise wood and stone. */
function swapsOf(s: BuildingStyle): Map<number, number> {
  const swaps = new Map<number, number>();
  const add = (from: readonly string[], to: readonly string[] | undefined) => {
    if (to) from.forEach((col, i) => swaps.set(rgb(col), rgb(to[i])));
  };
  for (const roof of ROOF_TONES) add(roof, s.roof);
  add(WOOD, s.wood);
  add(WARM_STONE, s.stone);
  return swaps;
}

/** A copy of `base` in the style: the source sprite (cached by farmArt) is never touched. */
export function styledSprite(base: Sprite, s: BuildingStyle): Sprite {
  const out = canvas(base.width, base.height);
  const g = out.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(base, 0, 0);
  const W = out.width;
  const H = out.height;
  const image = g.getImageData(0, 0, W, H);
  const d = image.data;
  const swaps = swapsOf(s);
  // The roof pixels, found before the swap, with their rank plus one: the touch is painted on them.
  const roof = new Uint8Array(W * H);
  // Every pixel's own colour before the swap, -1 where transparent: the walls are found with them.
  const orig = new Int32Array(W * H).fill(-1);
  for (let p = 0; p < W * H; p++) {
    const i = p * 4;
    if (d[i + 3] < 255) continue;
    const col = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    orig[p] = col;
    const rank = ROOF_RANK.get(col);
    if (rank !== undefined) roof[p] = rank + 1;
    const to = swaps.get(col);
    if (to !== undefined) setRgb(d, i, to);
  }
  const walls = s.wall ? findWalls(orig, roof, W, H) : null;
  if (walls && s.wall) {
    for (let p = 0; p < W * H; p++) if (walls[p]) setRgb(d, p * 4, rgb(s.wall[walls[p] - 1]));
  }
  if (s.touch) paintTouch(s.touch, { d, roof, orig, walls, W, H, wall: s.wall });
  g.putImageData(image, 0, 0);
  return out;
}

function setRgb(d: Uint8ClampedArray, i: number, col: number): void {
  d[i] = col >> 16;
  d[i + 1] = (col >> 8) & 0xff;
  d[i + 2] = col & 0xff;
}

// -----------------------------------------------
// WALLS: what stands under the roofs (plaster, boards, a shed's planks), so a style may repaint and dress them
// -----------------------------------------------

const WOOD_RGB = new Set(WOOD.map(rgb));
const STONE_RGB = new Set(WARM_STONE.map(rgb));
const OUTLINE_RGB = rgb(OUTLINE);
const luma = (c: number) => 0.3 * (c >> 16) + 0.59 * ((c >> 8) & 0xff) + 0.11 * (c & 0xff);
function closeTo(a: number, b: number): boolean {
  const dr = (a >> 16) - (b >> 16);
  const dg = ((a >> 8) & 0xff) - ((b >> 8) & 0xff);
  const db = (a & 0xff) - (b & 0xff);
  return dr * dr + dg * dg + db * db < 34 * 34;
}
/** A pale, warm, unsaturated colour: plaster, whitewash, pale stone (not the blue of a window, not a white glint). */
function plaster(c: number): boolean {
  const r = c >> 16;
  const g = (c >> 8) & 0xff;
  const b = c & 0xff;
  return c !== 0xffffff && Math.min(r, g, b) >= 0x98 && Math.max(r, g, b) - Math.min(r, g, b) <= 0x45 && b <= g + 6;
}
function mostFrequent(orig: Int32Array, keep: (p: number) => boolean): number {
  const count = new Map<number, number>();
  let best = -1;
  let most = 0;
  for (let p = 0; p < orig.length; p++) {
    const c = orig[p];
    if (c < 0 || c === OUTLINE_RGB || !keep(p)) continue;
    const n = (count.get(c) ?? 0) + 1;
    count.set(c, n);
    if (n > most) {
      most = n;
      best = c;
    }
  }
  return best;
}

/**
 * The walls of a drawing: under each column of roof, down to the yard of a pen or the bottom of the drawing, the
 * pixels of the wall's own colour and its shades (the planks when the wall is a shed's). Each gets its tone plus one,
 * by its light against the wall's main colour: 1 light, 2 base, 3 dark. Doors, windows and signs are left alone.
 */
function findWalls(orig: Int32Array, roof: Uint8Array, W: number, H: number): Uint8Array {
  const ground = mostFrequent(orig, (p) => !roof[p]);
  const pen = W > 40 && !plaster(ground);
  const region = new Uint8Array(W * H);
  for (let x = 0; x < W; x++) {
    let b = -1;
    for (let y = H - 1; y >= 0 && b < 0; y--) if (roof[y * W + x]) b = y;
    if (b < 0) continue;
    for (let y = b + 1; y < H; y++) {
      const p = y * W + x;
      if (orig[p] < 0 || (pen && orig[p] === ground)) break;
      if (!roof[p]) region[p] = 1;
    }
  }
  const main = mostFrequent(orig, (p) => region[p] === 1);
  const walls = new Uint8Array(W * H);
  if (main < 0) return walls;
  const planked = WOOD_RGB.has(main);
  const light = luma(main);
  const isWall = (c: number) => (planked ? WOOD_RGB.has(c) : !STONE_RGB.has(c) && !WOOD_RGB.has(c) && (c === main || closeTo(c, main) || (!pen && plaster(c))));
  const tone = (c: number) => {
    const dl = luma(c) - light;
    return dl > 6 ? 1 : dl < -8 ? 3 : 2;
  };
  const queue: number[] = [];
  for (let p = 0; p < W * H; p++) {
    const c = orig[p];
    if (!region[p] || c < 0 || !isWall(c)) continue;
    walls[p] = tone(c);
    queue.push(p);
  }
  // A building's wall reaching past its roof (the mill's foot) is a wall too; a pen's planks stop under the roof.
  if (!pen) {
    while (queue.length) {
      const p = queue.pop()!;
      const x = p % W;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) {
        if (q < 0 || q >= W * H || walls[q] || roof[q] || orig[q] < 0 || !isWall(orig[q])) continue;
        walls[q] = tone(orig[q]);
        queue.push(q);
      }
    }
  }
  return walls;
}

// -----------------------------------------------
// TOUCHES: what a style paints over the repainted drawing
// -----------------------------------------------

interface TouchCanvas {
  d: Uint8ClampedArray;
  /** Roof rank plus one, 0 off the roofs. */
  roof: Uint8Array;
  orig: Int32Array;
  /** Wall tone plus one, 0 off the walls; null when the style keeps the walls. */
  walls: Uint8Array | null;
  W: number;
  H: number;
  wall?: readonly [string, string, string];
}

const GOLD = ['#fff1b0', '#f2c94c', '#d9a339', '#b07d22'];
const ROYAL_DRAPE = ['#c79af0', '#9a5fd0', '#7440ad'];
const BEAM = '#5a3524';
const BEAM_LIGHT = '#7d4f35';
/** A fleur-de-lys, 5 x 5: g gold, l its light. */
const LYS = ['..l..', '.lgg.', 'lgggg', '..g..', '.ggg.'];
/** A little crown, 7 x 5: g gold, l light, r a ruby, b a sapphire. */
const CROWN = ['l..l..l', 'g..g..g', 'gglgggg', 'grgbgrg', 'ggggggg'];
/** A crescent moon, 4 x 5. */
const MOON = ['.ll.', 'll..', 'lm..', 'mm..', '.mm.'];

function paintTouch(touch: NonNullable<BuildingStyle['touch']>, k: TouchCanvas): void {
  const { d, roof, walls, W, H } = k;
  /** Paints over the drawing only, never on the transparent margin or past the outline. */
  const put = (x: number, y: number, hex: string) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    if (d[i + 3] === 255) setRgb(d, i, rgb(hex));
  };
  const onRoof = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && roof[y * W + x] > 0;
  const onWall = (x: number, y: number) => !!walls && x >= 0 && y >= 0 && x < W && y < H && walls[y * W + x] > 0;
  const wallTone = (x: number, y: number) => (walls ? walls[y * W + x] : 0);
  const top = (x: number) => {
    for (let y = 0; y < H; y++) if (roof[y * W + x]) return y;
    return -1;
  };
  const bottom = (x: number) => {
    for (let y = H - 1; y >= 0; y--) if (roof[y * W + x]) return y;
    return -1;
  };
  /** Paints a small picture on the roof where all of it fits, its top left at (x, y); false when it does not fit. */
  const stampOnRoof = (rows: readonly string[], x: number, y: number, pal: Record<string, string>, need = true) => {
    if (need && !rows.every((row, j) => [...row].every((ch, i) => ch === '.' || onRoof(x + i, y + j)))) return false;
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch !== '.') put(x + i, y + j, pal[ch]);
    }));
    return true;
  };
  /** The first wall row under each roof column, -1 where none. */
  const wallTop = (x: number) => {
    const b = bottom(x);
    if (b < 0) return -1;
    for (let y = b + 1; y < Math.min(H, b + 4); y++) if (onWall(x, y)) return y;
    return -1;
  };
  const random = mulberry32(W * 131 + H);
  const wallCol = (tone: number) => k.wall![tone];

  // The walls first, the roof's touch over them.
  if (walls && touch === 'falu') {
    // Falu red boards, white trims around every wall's edge: under the eave, at the corners, round the windows.
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (!onWall(x, y)) continue;
        const edge = !onWall(x - 1, y) || !onWall(x + 1, y) || !onWall(x, y - 1);
        if (edge) put(x, y, !onWall(x + 1, y) && onWall(x - 1, y) ? '#dfe3e8' : '#ffffff');
        else if (x % 3 === 0) put(x, y, wallCol(2));
        else if (x % 3 === 1 && wallTone(x, y) === 2) put(x, y, wallCol(0));
      }
    }
  }
  if (walls && touch === 'timber') {
    // Dark oak beams on the plaster: a plate under the eave, posts, a rail, a brace across each panel.
    for (let x = 0; x < W; x++) {
      const t = wallTop(x);
      if (t < 0) continue;
      for (let y = t; y < H; y++) {
        if (!onWall(x, y)) continue;
        const px = (((x - 2) % 7) + 7) % 7;
        const py = (y - t) % 8;
        const panel = Math.floor((x - 2) / 7) + Math.floor((y - t) / 8);
        const side = !onWall(x - 1, y) || !onWall(x + 1, y);
        const beam = y === t || side || px === 0 || py === 7 || (py > 0 && (panel % 2 === 0 ? px === py : px === 7 - py));
        if (beam) put(x, y, px === 0 && !side && py !== 7 && y !== t ? BEAM_LIGHT : BEAM);
      }
    }
  }
  if (walls && touch === 'ivy') {
    // Honey-coloured stone in courses, each block lit on its top.
    for (let x = 0; x < W; x++) {
      const t = wallTop(x);
      if (t < 0) continue;
      for (let y = t; y < H; y++) {
        if (!onWall(x, y)) continue;
        const row = Math.floor((y - t) / 3);
        const joint = (y - t) % 3 === 2 || (x + (row % 2) * 3) % 6 === 0;
        if (joint) put(x, y, wallCol(2));
        else if ((y - t) % 3 === 0 && (x + (row % 2) * 3) % 6 === 1) put(x, y, wallCol(0));
      }
    }
  }
  if (walls && touch === 'stripes') {
    // White clapboards, a thin mint shadow under each.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (onWall(x, y) && y % 3 === 2) put(x, y, wallCol(2));
  }
  if (walls && touch === 'rainbow') {
    // The wood in rainbow bands across the drawing, each keeping its light and shade.
    for (let p = 0; p < W * H; p++) {
      const rank = WOOD.findIndex((c) => rgb(c) === k.orig[p]);
      if (rank < 0 || walls[p]) continue;
      const band = Math.min(5, Math.floor(((p % W) / W) * 6));
      put(p % W, Math.floor(p / W), RAINBOW_ROOF[band][rank]);
    }
  }

  for (let x = 0; x < W; x++) {
    const t = top(x);
    if (t < 0) continue;
    const b = bottom(x);
    if (touch === 'snow') {
      // A thick cap on the ridge, a lip on the eave, icicles here and there.
      put(x, t, SNOW);
      put(x, t + 1, SNOW);
      if ((x * 7) % 5 < 3) put(x, t + 2, SNOW_SHADE);
      if (b > t + 3 && x % 3 === 1) put(x, b, SNOW);
      if (b > t + 3 && x % 4 === 2) put(x, b + 1, ICICLE);
    } else if (touch === 'icing') {
      // Icing dripping off the eave, sprinkles on the roof.
      const drip = [0, 1, 2, 1, 0, 0, 1, 0][x % 8];
      for (let k2 = 0; k2 <= drip; k2++) put(x, b + 1 + k2, ICING);
      if (x % 4 === 1) put(x, t + 3, SPRINKLES[(x >> 2) % SPRINKLES.length]);
    } else if (touch === 'ivy') {
      // Strands of ivy hanging from the eave down the walls, a rose at the end of the long ones.
      const strand = [0, 2, 4, 1, 0, 3, 6, 2, 0, 0, 3, 1][x % 12];
      for (let k2 = 1; k2 <= strand; k2++) put(x, b + k2, IVY[(x + k2) % IVY.length]);
      if (strand >= 3) {
        put(x, b + strand + 1, '#e8577a');
        put(x + 1, b + strand + 1, '#ff9ab8');
        put(x, b + strand, '#ff9ab8');
      }
      if (strand >= 2) put(x + 1, b + 2, IVY[2]);
      if (x % 5 === 0) put(x, b, IVY[1]);
      if (x % 5 === 2) put(x, b - 1, IVY[2]);
    } else if (touch === 'rainbow') {
      // The roof in six bands from its ridge to its eave, each in the drawing's own shade.
      for (let y = t; y <= b; y++) {
        const r = roof[y * W + x];
        if (!r) continue;
        const band = Math.min(RAINBOW_ROOF.length - 1, Math.floor(((y - t) / (b - t + 1)) * RAINBOW_ROOF.length));
        put(x, y, RAINBOW_ROOF[band][Math.min(2, r - 1)]);
      }
      put(x, t, '#ffffff');
      // A fluffy cloud under the eave, its puffs shaded lilac underneath.
      const puff = [2, 3, 3, 2, 1][x % 5];
      for (let k2 = 1; k2 <= puff + 1; k2++) if (onWall(x, b + k2)) put(x, b + k2, k2 === puff + 1 ? '#cfc4ee' : k2 === 1 && x % 5 === 1 ? '#f3f0ff' : '#ffffff');
    } else if (touch === 'lace') {
      // A cream lace edging under the eave, a scallop with a hole every four pixels.
      const depth = [1, 2, 3, 2][x % 4];
      for (let k2 = 1; k2 <= depth; k2++) if (onWall(x, b + k2)) put(x, b + k2, x % 4 === 2 && k2 === 1 ? '#f2c9ae' : '#fffaf4');
      put(x, b, x % 2 ? '#fffaf4' : '#ffdcc6');
      put(x, t, '#fff4ea');
      // Rounded fish-scale tiles, each lit on its left.
      for (let y = t + 1; y < b; y++) {
        const r = roof[y * W + x];
        if (!r || r > 3) continue;
        const v = (y - t) % 4;
        const u = (x + Math.floor((y - t) / 4) * 2) % 4;
        if (v === 0 && u !== 1) put(x, y, '#e88a68');
        else if (v === 1 && u === 2) put(x, y, '#ffe6d6');
        else if (v === 2 && u === 1) put(x, y, '#ffcaa8');
      }
    } else if (touch === 'stripes') {
      // The roof striped mint and white like an awning, its edge cut in tongues.
      const white = Math.floor(x / 3) % 2 === 0;
      if (white) {
        for (let y = t; y <= b; y++) {
          const r = roof[y * W + x];
          if (r) put(x, y, ['#ffffff', '#f4fbf8', '#dcefe6', '#c2ded2'][r - 1]);
        }
      }
      if (x % 3 !== 0 && onWall(x, b + 1)) put(x, b + 1, white ? '#f4fbf8' : '#8fdcbc');
      if (x % 3 === 1 && onWall(x, b + 2)) put(x, b + 2, white ? '#dcefe6' : '#62c09c');
    } else if (touch === 'hearts') {
      // A candy-cane edge along the eave.
      put(x, b, x % 4 < 2 ? '#ffffff' : '#e8578f');
    } else if (touch === 'royal') {
      // A gold ridge and a gold eave; a purple drape under it, a gold tassel where its swags meet.
      put(x, t, GOLD[0]);
      put(x, b, GOLD[1]);
      if (b - 1 > t && roof[(b - 1) * W + x]) put(x, b - 1, GOLD[2]);
      const depth = [1, 2, 3, 3, 2][x % 5];
      for (let k2 = 1; k2 <= depth; k2++) if (onWall(x, b + k2)) put(x, b + k2, ROYAL_DRAPE[k2 === 1 ? 0 : k2 === depth ? 2 : 1]);
      if (x % 5 === 0 && onWall(x, b + 2)) {
        put(x, b + 1, GOLD[1]);
        put(x, b + 2, GOLD[1]);
        if (onWall(x, b + 3)) put(x, b + 3, GOLD[2]);
      }
    }
  }
  if (touch === 'hearts') {
    // Little hearts in rows on the roof, white and red by turns.
    const heart = [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]] as const;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if ((x + 3 * (Math.floor(y / 5) % 2)) % 6 !== 0 || y % 5 !== 1) continue;
        if (!heart.every(([dx, dy]) => roof[(y + dy) * W + x + dx] && x + dx < W)) continue;
        const col = (x + y) % 12 < 6 ? '#ffffff' : '#e0475b';
        for (const [dx, dy] of heart) put(x + dx, y + dy, col);
        if (col === '#e0475b') put(x, y, '#ff8a96');
      }
    }
  }
  if (touch === 'stars') {
    // A starry sky on the roof: pin-point stars, a few twinkling crosses, and the moon.
    for (let p = 0; p < W * H; p++) {
      if (!roof[p]) continue;
      const x = p % W;
      const y = Math.floor(p / W);
      const roll = random();
      const cross = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => roof[(y + dy) * W + x + dx]);
      if (cross && roll < 0.02) {
        put(x, y, '#ffffff');
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + dx, y + dy, '#ffe9a0');
      } else if (roll < 0.06) put(x, y, random() < 0.5 ? SPARKLE : '#c9d6ff');
    }
    moon: for (let y = 0; y < H; y++) {
      for (let x = 0; x < W / 2; x++) {
        if (stampOnRoof(MOON, x + 1, y + 1, { l: '#fff3b8', m: '#f2c94c' }) && onRoof(x, y + 3)) break moon;
      }
    }
  }
  if (touch === 'royal') {
    // Gold fleurs-de-lys across the roof, a little crown near the top.
    const lys = { g: GOLD[1], l: GOLD[0] };
    for (let y = 0; y < H; y += 7) {
      for (let x = (Math.floor(y / 7) % 2) * 5; x < W; x += 10) {
        // Clear of the gold ridge and eave.
        if ([[-1, -1], [5, -1], [-1, 5], [5, 5]].every(([dx, dy]) => onRoof(x + dx, y + dy))) stampOnRoof(LYS, x, y, lys);
      }
    }
    // The crown on the middle of the highest roof wide enough for it.
    const crown = { g: GOLD[1], l: GOLD[0], r: '#e0475b', b: '#5b86b8' };
    crown: for (let y = 1; y < H - 5; y++) {
      let x0 = W;
      let x1 = -1;
      for (let x = 0; x < W; x++) {
        if (!onRoof(x, y)) continue;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
      }
      if (x1 - x0 < 8) continue;
      const mid = Math.round((x0 + x1) / 2) - 3;
      for (const x of [mid, mid - 1, mid + 1, mid - 2, mid + 2]) if (stampOnRoof(CROWN, x, y, crown)) break crown;
    }
  }
  if (touch === 'rainbow') {
    // Three twinkles on the rainbow.
    let made = 0;
    for (let p = 0; p < W * H && made < 3; p++) {
      const x = p % W;
      const y = Math.floor(p / W);
      if (random() > 0.03 || !onRoof(x - 1, y) || !onRoof(x + 1, y) || !onRoof(x, y - 1) || !onRoof(x, y + 1)) continue;
      put(x, y, '#ffffff');
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + dx, y + dy, '#fff6c8');
      made++;
    }
  }
  if (touch === 'petals' || touch === 'sparkle') {
    const share = touch === 'petals' ? 0.09 : 0.04;
    for (let p = 0; p < W * H; p++) {
      if (!roof[p] || random() >= share) continue;
      put(p % W, Math.floor(p / W), touch === 'petals' ? PETALS[random() < 0.5 ? 0 : 1] : SPARKLE);
    }
  }
}

// -----------------------------------------------
// DECORATION STYLES: one decoration recoloured, a touch, sometimes a drawing on top (docs/ferme.md 27)
// -----------------------------------------------
// Each recipe swaps colours of its decoration's own drawing (exact colours, read in farmArt / farmArtDecor), paints
// its touch on some of them, and the face may get an extra drawing (the lotus flowers, the coins of the well): the
// profile keeps the colours and the touch only, its pixels being elsewhere.

export type Put = (x: number, y: number, col: string) => void;
export type DecorTouch = 'sparkle' | 'petals' | 'icing' | 'veins' | 'dots' | 'rainbow' | 'blooms';

export interface DecorRecipe {
  swaps: readonly (readonly [string, string])[];
  touch?: DecorTouch;
  /** The colours, before the swap, the touch is painted on; all the swapped ones when absent. */
  touchOn?: readonly string[];
  /** Drawn over the face, in the sprite's pixels (margin included); what it draws outside gets the outline. */
  extra?: (put: Put) => void;
  /** Lights at night on the face, when the decoration has none of its own or they move. */
  glows?: readonly Glow[];
  /** The colour of its lights, "r, g, b". */
  glowTint?: string;
}

const pairs = (from: readonly string[], to: readonly string[]): (readonly [string, string])[] => from.map((f, i) => [f, to[i]] as const);
const ICING_ROOF = ['#fffaf2', '#f6efe4', '#e6dccd', '#cfc3b1'];
const GOLD_ROOF = ['#fff1b0', '#f2c94c', '#d9a339', '#b07d22'];
const WHITE_MARBLE = ['#ffffff', '#efe9f2', '#d6cfe0'];
const RAINBOW = [
  ['#ffb3b3', '#f06a6a', '#c94a4a'], ['#ffd2a0', '#f5a04a', '#d07a2a'], ['#fff1a0', '#ffd84a', '#e0ae2a'],
  ['#c8efb0', '#7cc456', '#5aa54a'], ['#b9d0f7', '#6a98cc', '#4f78ab'], ['#dccaf2', '#ab8fd8', '#8a6dbb'],
];
/** The parasol's canvas, by tone rank: the rainbow keeps the light and shade of the drawing. */
const PARASOL_RANK: Record<string, number> = { '#ffb0a3': 0, '#ef7a6d': 1, '#cf5f55': 2, '#b04a45': 2, '#ffffff': 0, '#fff6e0': 1, '#ecdcc0': 2, '#d8c6a6': 2 };

// The lotus pond (choice A of 18/11): big lotus flowers stand on their pads over the pond.
const LOTUS_ROWS = ['....a....', '...aba...', 'c..aba..c', 'cb.aba.bc', 'cbbbhbbbc', '.cbbbbbc.', 'LLLLlLLLL'];
const SMALL_LOTUS_ROWS = ['...a...', '..aba..', 'c.aba.c', 'cbbhbbc', '.cbbbc.', '.LLlLL.'];
const LOTUS_PINK = { a: '#ffe0ea', b: '#ff8fb8', c: '#e0608f', h: '#ffd84a', L: C.leafDark, l: C.leafLight };
const LOTUS_WHITE = { a: '#ffffff', b: '#fff0f6', c: '#e6c3d4', h: '#ffd84a', L: C.leafDark, l: C.leafLight };
const POND_WATER = ['#3f7fb3', '#4f93c8', '#5ea6db'];

/** A small picture centred on x, its last row on row y. */
function stamp(put: Put, rows: readonly string[], pal: Record<string, string>, x: number, y: number): void {
  const half = rows[0].length >> 1;
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== '.') put(x - half + i, y - rows.length + 1 + j, pal[ch]);
  }));
}

const DECOR_RECIPES: Record<DecorStyleId, DecorRecipe> = {
  blueRoses: { swaps: pairs(['#ff8fb8', '#ffc0d6', '#e8789e'], ['#7ea4e6', '#b9d0f7', '#5d80c4']) },
  faiencePot: {
    swaps: pairs([C.brick, '#e08a6a', '#d4764f', C.brickDark], ['#dfe9f5', '#ffffff', '#f4f8fc', '#c4d5ea']),
    touch: 'dots', touchOn: ['#d4764f'],
  },
  parrotTulips: {
    swaps: pairs(['#ff8a96', '#b4353f', '#ff8fb8', '#e8789e', '#f2b632', '#a77fd6', '#c9a8f0', '#8460b4'], ['#ffd84a', '#ffd84a', '#ffffff', '#ff4f8a', '#e0475b', '#fff6e0', '#ffffff', '#7d4fc0']),
  },
  gingerbreadBirdhouse: {
    swaps: [...pairs(['#6a9fd8', '#8fbbe8', '#5385bd', '#5c8fc8', '#4d7fb0'], ['#c98a4a', '#e3ab66', '#a86a3a', '#b9773f', '#94552a']), ...pairs(ROOF_RED, ICING_ROOF)],
    touch: 'icing', touchOn: ROOF_RED,
  },
  moonHydrangeas: {
    swaps: [
      ...pairs(['#7ea4e6', '#b9d0f7', '#5d80c4'], ['#eef3ff', '#ffffff', '#c9d6f0']),
      ...pairs(['#c49ae0', '#e6caf5', '#9d72bf'], ['#f1ecff', '#ffffff', '#d3c8ee']),
      ...pairs(['#f2a0c4', '#ffd0e4', '#d27aa3'], ['#fff0f6', '#ffffff', '#ecc9da']),
    ],
    touch: 'sparkle',
  },
  rainbowParasol: { swaps: [], touch: 'rainbow' },
  lovebirdBench: {
    swaps: [...pairs([C.woodLight, C.wood, C.woodDark, '#ecc08a'], ['#fff6f8', '#f6e6ea', '#e3c9d0', '#ffffff']), ...pairs([IRON, IRON_LIGHT], ['#c94a76', '#f06a96'])],
    touch: 'petals', touchOn: [C.woodLight, C.wood, '#ecc08a'],
    extra: (put) => {
      // A heart carved in the back.
      for (const [x, y] of [[13, 1], [15, 1], [12, 2], [13, 2], [14, 2], [15, 2], [16, 2], [13, 3], [14, 3], [15, 3], [14, 4]] as const) put(x, y, '#f06a96');
      put(13, 2, '#ffb3cc');
    },
  },
  fairyLantern: {
    swaps: pairs([IRON, '#3f3331', C.glow, '#fff3c4'], ['#b8b2d8', '#8f86bf', '#9fe3ff', '#e6fbff']),
    touch: 'sparkle', glowTint: '140, 220, 255',
  },
  pinkMarbleBirdBath: {
    swaps: [...pairs([C.stone, C.stoneDark, '#ffffff', '#f6f1e8'], ['#f6d6dc', '#e0aeb8', '#fff0f3', '#fbe4e8']), ...pairs(['#8a5a3b', '#f08a4b', '#6f4630'], ['#ffffff', '#e8e8f0', '#dfe3ea'])],
    touch: 'veins', touchOn: [C.stone, '#f6f1e8'],
  },
  flowerSwing: {
    swaps: pairs(['#c9f0de', '#8fd6b8', '#62b394', '#46917a'], ['#ffe0ea', '#fbc4d2', '#ec94ac', '#cc6e8a']),
    touch: 'blooms', touchOn: ['#c9f0de', '#8fd6b8', '#62b394', '#ffffff', '#fff6e0', '#ecdcc0'],
  },
  wishingWell: {
    swaps: [...pairs(ROOF_RED, GOLD_ROOF), ...pairs([C.greyLight, C.grey, C.greyDark], WHITE_MARBLE), ...pairs(['#4d7fb0', '#5c9fd6', '#bfe2f7', '#8ec6e8'], ['#2f9a9a', '#4fc4bc', '#d8fff6', '#9fe8de'])],
    touch: 'sparkle', touchOn: [...ROOF_RED, '#4d7fb0', '#5c9fd6'],
    extra: (put) => {
      for (const [x, y] of [[9, 22], [15, 23], [17, 22]] as const) put(x, y, C.gold);
    },
    glows: [{ x: 13, y: 22, r: 18 }],
    glowTint: '255, 220, 120',
  },
  lotusPond: {
    swaps: [
      ...pairs(WARM_STONE, WHITE_MARBLE),
      ...pairs(POND_WATER, ['#2f8f9a', '#3fb0b0', '#62cfc6']),
      ...pairs(['#ff9e4a', '#ffc58a'], [C.gold, '#fff1b0']),
      // The small flowers of the pond become plain pads: only the lotus flower.
      ...pairs(['#ff9ec4', '#ffd0e4', '#fff1a0'], [C.leaf, C.leafLight, C.leaf]),
    ],
    touch: 'sparkle', touchOn: POND_WATER,
    extra: (put) => {
      // Gold specks on every other stone of the rim, then the lotus flowers.
      for (let i = 0; i < 20; i += 2) {
        const a = (i / 20) * Math.PI * 2;
        put(Math.round(16 + Math.cos(a) * 13), Math.round(14 + Math.sin(a) * 6.5), C.gold);
      }
      stamp(put, LOTUS_ROWS, LOTUS_PINK, 10, 17);
      stamp(put, LOTUS_ROWS, LOTUS_PINK, 22, 19);
      stamp(put, SMALL_LOTUS_ROWS, LOTUS_WHITE, 22, 12);
    },
    glows: [{ x: 16, y: 15, r: 20 }],
    glowTint: '255, 190, 220',
  },
  ...LOT4A_STYLE_RECIPES,
  ...LOT4B_STYLE_RECIPES,
  ...LOT4_SPECIAL_STYLE_RECIPES,
};

/** A copy of a decoration's drawing in one of its styles: the source sprite (cached by farmArt) is never touched. */
export function decorStyledSprite(base: Sprite, id: DecorStyleId, view: View): Sprite {
  const recipe = DECOR_RECIPES[id];
  const out = canvas(base.width, base.height);
  const g = out.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(base, 0, 0);
  const W = out.width;
  const H = out.height;
  const image = g.getImageData(0, 0, W, H);
  const d = image.data;
  const swaps = new Map(recipe.swaps.map(([from, to]) => [rgb(from), rgb(to)]));
  const touchOn = new Set((recipe.touchOn ?? recipe.swaps.map(([from]) => from)).map(rgb));
  const ranks = new Map(Object.entries(PARASOL_RANK).map(([col, rank]) => [rgb(col), rank]));
  const marked = new Uint8Array(W * H);
  const rankAt = new Int8Array(W * H).fill(-1);
  for (let p = 0; p < W * H; p++) {
    const i = p * 4;
    if (d[i + 3] < 255) continue;
    const col = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    if (touchOn.has(col)) marked[p] = 1;
    if (ranks.has(col)) rankAt[p] = ranks.get(col)!;
    const to = swaps.get(col);
    if (to !== undefined) setRgb(d, i, to);
  }
  const added: number[] = [];
  const put = (x: number, y: number, hex: string, overTransparent = false) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    if (d[i + 3] < 255) {
      if (!overTransparent) return;
      added.push(y * W + x);
      d[i + 3] = 255;
    }
    setRgb(d, i, rgb(hex));
  };
  if (recipe.touch) paintDecorTouch(recipe.touch, put, marked, rankAt, W, H);
  if (recipe.extra && view === 'face') recipe.extra((x, y, col) => put(x, y, col, true));
  // What was drawn outside the drawing gets the same dark outline as the rest.
  for (const p of added) {
    const x = p % W;
    const y = Math.floor(p / W);
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const i = (ny * W + nx) * 4;
      if (d[i + 3] === 255) continue;
      setRgb(d, i, rgb(OUTLINE));
      d[i + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
  return out;
}

/** The lights of a decoration wearing a style: its own, or the style's on the face, in the style's colour. */
export function decorStyleGlows(own: readonly Glow[], id: DecorStyleId, view: View): Glow[] {
  const recipe = DECOR_RECIPES[id];
  const glows = view === 'face' && recipe.glows ? recipe.glows : own;
  return glows.map((g) => (recipe.glowTint ? { ...g, tint: recipe.glowTint } : { ...g }));
}

function paintDecorTouch(touch: DecorTouch, put: (x: number, y: number, hex: string, over?: boolean) => void, marked: Uint8Array, rankAt: Int8Array, W: number, H: number): void {
  const random = mulberry32(W * 131 + H);
  const top = (x: number) => {
    for (let y = 0; y < H; y++) if (marked[y * W + x]) return y;
    return -1;
  };
  const bottom = (x: number) => {
    for (let y = H - 1; y >= 0; y--) if (marked[y * W + x]) return y;
    return -1;
  };
  if (touch === 'icing') {
    for (let x = 0; x < W; x++) {
      const t = top(x);
      if (t < 0) continue;
      const drip = [0, 1, 2, 1, 0, 0, 1, 0][x % 8];
      for (let k = 0; k <= drip; k++) put(x, bottom(x) + 1 + k, ICING);
      if (x % 3 === 1) put(x, t + 2, SPRINKLES[Math.floor(x / 3) % SPRINKLES.length]);
    }
  } else if (touch === 'rainbow') {
    // Six bands across the canvas, each keeping the light and shade of the pixel it repaints.
    let x0 = W;
    let x1 = 0;
    for (let p = 0; p < W * H; p++) {
      if (rankAt[p] < 0 || Math.floor(p / W) >= 12) continue;
      x0 = Math.min(x0, p % W);
      x1 = Math.max(x1, p % W);
    }
    for (let p = 0; p < W * H; p++) {
      if (rankAt[p] < 0 || Math.floor(p / W) >= 12) continue;
      const band = Math.min(5, Math.floor(((p % W) - x0) / ((x1 - x0 + 1) / 6)));
      put(p % W, Math.floor(p / W), RAINBOW[band][rankAt[p]]);
    }
  } else if (touch === 'blooms') {
    // Flowers along the top, wisteria hanging under it.
    for (let x = 1; x < W - 1; x += 3) {
      const t = top(x);
      if (t < 0 || t > 3) continue;
      const col = ['#ff8fb8', '#ffffff', '#ffd84a', '#d6b8f5'][Math.floor(x / 3) % 4];
      put(x, t, col, true);
      put(x - 1, t + 1, col, true);
      put(x + 1, t + 1, col, true);
      put(x, t + 1, C.gold, true);
      put(x, t + 2, col, true);
    }
    for (let x = 2; x < W; x += 5) {
      const b = bottom(x);
      if (b < 0 || b > 10) continue;
      for (let k = 1; k <= 2 + (x % 3); k++) put(x, b + k, k % 2 ? '#b58ee0' : '#d6b8f5', true);
    }
  } else {
    for (let p = 0; p < W * H; p++) {
      if (!marked[p]) continue;
      const x = p % W;
      const y = Math.floor(p / W);
      if (touch === 'petals' && random() < 0.12) put(x, y, random() < 0.5 ? '#ffffff' : '#f06a96');
      if (touch === 'sparkle' && random() < 0.07) put(x, y, SPARKLE);
      if (touch === 'veins' && (x * 2 + y) % 7 === 0 && random() < 0.6) put(x, y, '#d998a6');
      if (touch === 'dots' && x % 2 === 0 && y % 2 === 0) put(x, y, '#4f78ab');
    }
  }
}
