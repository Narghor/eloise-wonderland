import type { AmbianceId } from './data/ambiances';
import { SPRING_LOOK, fernSprite, objectSprite, wildTreeSprite, type GroundLook } from './farmArt';
import { OUTLINE, canvas, cached, type Sprite } from './farmPaint';

// -----------------------------------------------
// THE AMBIANCES' ART (docs/ferme.md 34)
// -----------------------------------------------
// The ground keeps every detail where the spring put it, in other colours (GroundLook). The wild trees, ferns and
// rocks are the spring's drawings with snow laid on whatever faces the sky (snowy), and some firs of the forest's
// edge wear a garland whose bulbs glow at night.

const CHRISTMAS_LOOK: GroundLook = {
  tones: {
    // The farm: packed snow, warm white; the meadow: deeper snow in a bluer shade, so the farm's edge still reads;
    // the forest: snow in the trees' shade.
    mown: [0xf3, 0xf5, 0xf8], mownLight: [0xff, 0xff, 0xff], mownDark: [0xde, 0xe5, 0xee], clover: [0xe8, 0xed, 0xf4],
    meadow: [0xd3, 0xdf, 0xee], meadowLight: [0xe4, 0xec, 0xf6], meadowDark: [0xbc, 0xcb, 0xdf], meadowShade: [0xc8, 0xd6, 0xe8],
    forest: [0xbb, 0xcb, 0xdf], forestLight: [0xcf, 0xdb, 0xea], forestDark: [0xa8, 0xba, 0xd2],
    // The stream frozen: pale ice, snowy banks.
    water: [0xbe, 0xdf, 0xf1], waterDark: [0x9d, 0xc6, 0xe2], mud: [0xd2, 0xdc, 0xe8], mudLight: [0xea, 0xf0, 0xf7],
  },
  road: { base: [0xcf, 0xc3, 0xb3], light: [0xe6, 0xe0, 0xd6], dark: [0xb3, 0xa3, 0x8f], rim: [0xbc, 0xc9, 0xd8] },
  // Ice crystals on the farm, and here and there a sprig of holly with its berry.
  flowers: [['#b4cfeb', '#ffffff'], ['#3f7a35', '#d9534f'], ['#c6dbf1', '#ffffff'], ['#a7c3e6', '#ffffff']],
  meadowFlowers: [['#3f7a35', '#d9534f'], ['#b4cfeb', '#ffffff']],
  specks: ['#c9d5e3', '#b5c4d6'],
  blade: '#d5dfeb',
  // Dry grass poking out of the snow.
  meadowTuft: ['#b3a07a', '#f7f9fc'],
  edgeTuft: ['#bca983', '#c7b690', '#f7f9fc'],
  forestSpecks: ['#8a7660', '#a3b4c9'],
  forestTuft: ['#3f6b45', '#f2f6fa'],
  mushroom: ['#d9534f', '#f3e9d8', '#ffffff'],
  waterStreak: '#e9f5fc',
  waterSpark: '#ffffff',
  pebbles: ['#eef2f7', '#aab6c4'],
  reeds: ['#8c7450', '#f4f7fb'],
  floor: '#bfcde0',
};

export function groundLook(id: AmbianceId): GroundLook {
  return id === 'christmas' ? CHRISTMAS_LOOK : SPRING_LOOK;
}

/** What flies over the farm: butterflies (fireflies at night), or snowflakes. */
export function airOf(id: AmbianceId): 'butterflies' | 'snow' {
  return id === 'christmas' ? 'snow' : 'butterflies';
}

// -----------------------------------------------
// SNOW ON A DRAWING
// -----------------------------------------------

const SNOW = [0xff, 0xff, 0xff];
const SNOW_SHADE = [0xdd, 0xe7, 0xf3];
const OUTLINE_RGB = [parseInt(OUTLINE.slice(1, 3), 16), parseInt(OUTLINE.slice(3, 5), 16), parseInt(OUTLINE.slice(5, 7), 16)];
const snowed = new WeakMap<Sprite, Sprite>();

/**
 * The drawing with snow on whatever faces the sky: under each piece of its top outline, three rows of white and one
 * of shade; and the light greens of the leaves, where the sun falls, turn to snow too. The outline stays, so the
 * shape still reads.
 */
export function snowy(s: Sprite): Sprite {
  const done = snowed.get(s);
  if (done) return done;
  const w = s.width;
  const h = s.height;
  const c = canvas(w, h);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(s, 0, 0);
  const image = g.getImageData(0, 0, w, h);
  const d = image.data;
  const src = d.slice();
  const solid = (x: number, y: number) => y >= 0 && src[(y * w + x) * 4 + 3] > 0;
  const outline = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return src[i + 3] > 0 && src[i] === OUTLINE_RGB[0] && src[i + 1] === OUTLINE_RGB[1] && src[i + 2] === OUTLINE_RGB[2];
  };
  const paint = (x: number, y: number, col: number[]) => {
    const i = (y * w + x) * 4;
    d[i] = col[0];
    d[i + 1] = col[1];
    d[i + 2] = col[2];
  };
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      if (!solid(x, y) || outline(x, y)) continue;
      // A light green: snow resting on the leaves.
      const i = (y * w + x) * 4;
      const [r, g, b] = [src[i], src[i + 1], src[i + 2]];
      if (g > r + 15 && g > b + 15 && (r + g + b) / 3 > 116) paint(x, y, (r + g + b) / 3 > 135 ? SNOW : SNOW_SHADE);
      // A top edge: the outline just above, open sky above that.
      if (y < 1 || !outline(x, y - 1) || solid(x, y - 2)) continue;
      for (let k = 0; k < 4 && y + k < h; k++) {
        if (!solid(x, y + k) || outline(x, y + k)) break;
        paint(x, y + k, k < 3 ? SNOW : SNOW_SHADE);
      }
    }
  }
  g.putImageData(image, 0, 0);
  snowed.set(s, c);
  return c;
}

// -----------------------------------------------
// THE WILD: trees, ferns, rocks
// -----------------------------------------------

/** A bulb of a garland, in the sprite's pixels. */
export interface Bulb {
  x: number;
  y: number;
  colour: string;
}

const BULB_COLOURS = ['#ff5a5a', '#ffd84a', '#6ab8ff', '#ff9ad8'];

/** The garland of a fir (wildTreeSprite variant 1): a string of bulbs across its three lower tiers. */
const FIR_BULBS: readonly Bulb[] = (() => {
  const bulbs: Bulb[] = [];
  for (let tier = 1; tier < 4; tier++) {
    const i = 7;
    const half = 3 + Math.round(i * (0.6 + tier * 0.12));
    const y = 2 + tier * 8 + i;
    for (let x = 15 - half + 2, k = 0; x <= 15 + half - 2; x += 3, k++) {
      // +1: the sprite's margin around the painter's pixels.
      bulbs.push({ x: x + 1, y: y + 1 + (k % 2), colour: BULB_COLOURS[(k + tier) % BULB_COLOURS.length] });
    }
  }
  return bulbs;
})();

/** A wild tree in the ambiance; `garland` (a fir of the forest's edge at Christmas) gets its bulbs. */
export function wildTree(id: AmbianceId, variant: number, garland: boolean): { sprite: Sprite; bulbs?: readonly Bulb[] } {
  const base = wildTreeSprite(variant);
  if (id !== 'christmas') return { sprite: base };
  const v = ((variant % 3) + 3) % 3;
  if (!garland || v !== 1) return { sprite: snowy(base) };
  const sprite = cached('wild-1-garland', () => {
    const c = canvas(base.width, base.height);
    const g = c.getContext('2d')!;
    g.drawImage(snowy(base), 0, 0);
    // The wire, then the bulbs on it.
    for (const b of FIR_BULBS) {
      g.fillStyle = '#2f5c30';
      g.fillRect(b.x - 1, b.y, 1, 1);
      g.fillStyle = b.colour;
      g.fillRect(b.x, b.y, 1, 1);
    }
    return c;
  });
  return { sprite, bulbs: FIR_BULBS };
}

export function wildFern(id: AmbianceId, variant: number): Sprite {
  const s = fernSprite(variant);
  return id === 'christmas' ? snowy(s) : s;
}

export function wildRock(id: AmbianceId): Sprite {
  const s = objectSprite('rock', 'face');
  return id === 'christmas' ? snowy(s) : s;
}

/** The soft light of a bulb at night, drawn added to the dark (farmScene.drawLight). */
export function bulbGlow(colour: string): Sprite {
  return cached(`bulb-glow-${colour}`, () => {
    const r = 5;
    const c = canvas(2 * r + 1, 2 * r + 1);
    const g = c.getContext('2d')!;
    const n = parseInt(colour.slice(1), 16);
    const rgb = `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
    const glow = g.createRadialGradient(r + 0.5, r + 0.5, 0, r + 0.5, r + 0.5, r);
    glow.addColorStop(0, `rgba(${rgb}, 0.9)`);
    glow.addColorStop(0.35, `rgba(${rgb}, 0.35)`);
    glow.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = glow;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  });
}

// -----------------------------------------------
// THE PICKER'S LITTLE PICTURE
// -----------------------------------------------

/** A corner of land in the ambiance: farm grass, meadow, a tree and a fern, a few details. */
export function ambiancePreview(id: AmbianceId): Sprite {
  return cached(`ambiance-preview-${id}`, () => {
    const look = groundLook(id);
    const w = 80;
    const h = 52;
    const c = canvas(w, h);
    const g = c.getContext('2d')!;
    const image = g.createImageData(w, h);
    let seed = 7;
    const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        // The farm's grass at the bottom left, the meadow behind, under a wobbling line.
        const farm = y > 30 + Math.round(Math.sin(x / 5) * 2) && x < 58 + Math.round(Math.sin(y / 4) * 2);
        const k = rand();
        const t = look.tones;
        const col = farm ? (k < 0.06 ? t.mownLight : k > 0.95 ? t.mownDark : t.mown) : k < 0.07 ? t.meadowLight : k > 0.92 ? t.meadowDark : t.meadow;
        const i = (y * w + x) * 4;
        image.data[i] = col[0];
        image.data[i + 1] = col[1];
        image.data[i + 2] = col[2];
        image.data[i + 3] = 255;
      }
    }
    g.putImageData(image, 0, 0);
    const dot = (x: number, y: number, col: string) => {
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    };
    for (const [x, y, f] of [[8, 44, 0], [26, 47, 1], [44, 42, 2], [36, 49, 3]] as const) {
      const [petal, heart] = look.flowers[f];
      dot(x, y - 1, petal);
      dot(x - 1, y, petal);
      dot(x + 1, y, petal);
      dot(x, y + 1, petal);
      dot(x, y, heart);
    }
    g.drawImage(wildTree(id, 0, false).sprite, -2, -6);
    g.drawImage(wildTree(id, 1, true).sprite, 46, 2);
    g.drawImage(wildFern(id, 0), 30, 30);
    return c;
  });
}
