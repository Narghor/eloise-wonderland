import type { PixelModel } from '../../pictures/pixelModel';
import { findModel } from '../../pictures/pixelModels';
import { findBusModel } from './busModels';

// -----------------------------------------------
// BUS BAZAR: PATTERNS
// -----------------------------------------------
// Besides the drawings, the crowd sometimes makes a pattern: rings, a spiral, a rainbow…
// A pattern is made at the size of the crowd (no blowing up), from its id:
// `motif-<kind>-<size>-<colours>-<variant>`. The variant turns the palette.

/** Bright colours, in the order the patterns take them. */
const PALETTE = ['#ff3d5a', '#ffd60a', '#3a86ff', '#3ed16a', '#ff66c4', '#ff9419', '#9a4dff', '#1fc8c0', '#ffffff'];

interface PatternKind {
  name: string;
  /** Colours the pattern can use. */
  colors: readonly [number, number];
  /** The colour index of the cell (x, y) of an n x n grid, for k colours. */
  cell(x: number, y: number, n: number, k: number): number;
  /** Only for the Expert crowd (tiers with `expertArt`). */
  expert?: boolean;
}

const TAU = Math.PI * 2;

/** Smallest scale of the heart shape that holds the point. */
function heartLevel(x: number, y: number): number {
  let lo = 0;
  let hi = 3;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    const px = x / mid;
    const py = y / mid;
    const inside = (px * px + py * py - 1) ** 3 - px * px * py * py * py <= 0;
    if (inside) hi = mid;
    else lo = mid;
  }
  return hi;
}

export const PATTERN_KINDS: Readonly<Record<string, PatternKind>> = {
  cible: {
    name: 'Cible',
    colors: [3, 6],
    cell: (x, y, n, k) => Math.floor(Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 9)) % k,
  },
  losanges: {
    name: 'Losanges',
    colors: [3, 6],
    cell: (x, y, n, k) => Math.floor((Math.abs(x + 0.5 - n / 2) + Math.abs(y + 0.5 - n / 2)) / (n / 10)) % k,
  },
  carres: {
    name: 'Carrés',
    colors: [3, 6],
    cell: (x, y, n, k) => Math.floor(Math.max(Math.abs(x + 0.5 - n / 2), Math.abs(y + 0.5 - n / 2)) / (n / 10)) % k,
  },
  spirale: {
    name: 'Spirale',
    colors: [3, 5],
    cell: (x, y, n, k) => {
      const dx = x + 0.5 - n / 2;
      const dy = y + 0.5 - n / 2;
      const turn = (Math.atan2(dy, dx) / TAU + 1) % 1;
      return Math.floor(turn * k + Math.hypot(dx, dy) / (n * 0.16)) % k;
    },
  },
  soleil: {
    name: 'Soleil',
    colors: [4, 6],
    cell: (x, y, n, k) => {
      const dx = x + 0.5 - n / 2;
      const dy = y + 0.5 - n / 2;
      const r = Math.hypot(dx, dy) / n;
      if (r < 0.17) return 0;
      if (r < 0.24) return 1;
      const ray = Math.floor(((Math.atan2(dy, dx) / TAU + 1) % 1) * 16);
      return 2 + (ray % (k - 2));
    },
  },
  arcenciel: {
    name: 'Arc-en-ciel',
    colors: [5, 6],
    cell: (x, y, n, k) => {
      const d = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n * 1.02) / n;
      const band = Math.floor((0.95 - d) / (0.55 / (k - 1)));
      return band >= 0 && band < k - 1 ? band : k - 1;
    },
  },
  vagues: {
    name: 'Vagues',
    colors: [3, 6],
    cell: (x, y, n, k) => {
      const wave = Math.sin(((x + 0.5) / n) * TAU * 1.5) * n * 0.07;
      return Math.floor((y + 0.5 + wave + n) / (n / 7)) % k;
    },
  },
  zigzag: {
    name: 'Zigzag',
    colors: [3, 6],
    cell: (x, y, n, k) => {
      const period = n / 3;
      const tooth = Math.abs(((x + 0.5) % period) - period / 2);
      return Math.floor((y + 0.5 + tooth + n) / (n / 8)) % k;
    },
  },
  ecossais: {
    name: 'Écossais',
    colors: [4, 4],
    cell: (x, y, n) => {
      const period = n / 4;
      const across = (x + 0.5) % period < period / 2 ? 1 : 0;
      const down = (y + 0.5) % period < period / 2 ? 2 : 0;
      return across + down;
    },
  },
  mosaique: {
    name: 'Mosaïque',
    colors: [3, 5],
    cell: (x, y, n, k) => {
      const block = n / 5;
      return (Math.floor(x / block) + 2 * Math.floor(y / block)) % k;
    },
  },
  coeur: {
    name: 'Cœurs',
    colors: [3, 5],
    cell: (x, y, n, k) => {
      const px = ((x + 0.5) / n - 0.5) * 2.6;
      const py = (0.5 - (y + 0.5) / n) * 2.6 + 0.15;
      return Math.floor(heartLevel(px, py) / 0.22) % k;
    },
  },
  etoile: {
    name: 'Étoile',
    colors: [3, 5],
    cell: (x, y, n, k) => {
      const dx = x + 0.5 - n / 2;
      const dy = y + 0.5 - n / 2;
      // Distance to the centre measured in star shapes: a five-point star with one point up.
      const fifth = TAU / 5;
      const a = Math.abs(((((Math.atan2(dy, dx) + Math.PI / 2) % fifth) + fifth) % fifth) - fifth / 2);
      const phi = fifth / 2 - a;
      const inner = 0.5;
      const ex = inner * Math.cos(fifth / 2) - 1;
      const ey = inner * Math.sin(fifth / 2);
      const edge = ey / (Math.cos(phi) * ey - Math.sin(phi) * ex);
      return Math.floor(Math.hypot(dx, dy) / edge / (n / 7)) % k;
    },
  },
  fleur: {
    name: 'Fleur',
    colors: [4, 4],
    cell: (x, y, n) => {
      const dx = x + 0.5 - n / 2;
      const dy = y + 0.5 - n / 2;
      const r = Math.hypot(dx, dy) / n;
      if (r < 0.13) return 0;
      const petal = 0.27 + 0.17 * Math.abs(Math.cos(Math.atan2(dy, dx) * 3));
      if (r < petal) return 1;
      if (r < petal + 0.05) return 2;
      return 3;
    },
  },
  // The Expert's own patterns.
  rayures: {
    name: 'Rayures',
    colors: [4, 6],
    expert: true,
    cell: (x, y, n, k) => Math.floor((x + y + 1) / (n / 9)) % k,
  },
  arlequin: {
    name: 'Arlequin',
    colors: [4, 6],
    expert: true,
    cell: (x, y, n, k) => {
      const size = n / 4.5;
      const u = Math.floor((x + y + 1) / size);
      const v = Math.floor((x - y + n) / size);
      return (u + 2 * v) % k;
    },
  },
  kaleido: {
    name: 'Kaléidoscope',
    colors: [4, 6],
    expert: true,
    cell: (x, y, n, k) => {
      const dx = x + 0.5 - n / 2;
      const dy = y + 0.5 - n / 2;
      const slice = Math.floor(((Math.atan2(dy, dx) / TAU + 1) % 1) * 8);
      const ring = Math.floor(Math.hypot(dx, dy) / (n / 8));
      return (slice + ring) % k;
    },
  },
  pois: {
    name: 'Pois',
    colors: [4, 6],
    expert: true,
    cell: (x, y, n, k) => {
      // Dots in rows, every other row shifted by half a dot, each dot of a colour; colour 0 around them.
      const step = n / 5;
      const row = Math.floor((y + 0.5) / step);
      const shift = row % 2 === 1 ? step / 2 : 0;
      const col = Math.floor((x + 0.5 + shift) / step);
      const dx = x + 0.5 + shift - (col + 0.5) * step;
      const dy = y + 0.5 - (row + 0.5) * step;
      return Math.hypot(dx, dy) < step * 0.36 ? 1 + ((col + 2 * row) % (k - 1)) : 0;
    },
  },
  briques: {
    name: 'Briques',
    colors: [4, 6],
    expert: true,
    cell: (x, y, n, k) => {
      // A wall: rows of bricks, every other row shifted by half a brick, the joints in colour 0.
      const high = n / 9;
      const long = n / 4;
      const row = Math.floor(y / high);
      const along = x + (row % 2 === 1 ? long / 2 : 0);
      if (y - row * high < 1 || along % long < 1) return 0;
      return 1 + ((Math.floor(along / long) + 2 * row) % (k - 1));
    },
  },
};

const PATTERN_ID = /^motif-([a-z]+)-(\d+)-(\d)-(\d)$/;

export function patternId(kind: string, size: number, colors: number, variant: number): string {
  return `motif-${kind}-${size}-${colors}-${variant}`;
}

const patterns = new Map<string, PixelModel>();

/** The pattern of this id, or undefined. */
export function patternModel(id: string): PixelModel | undefined {
  const cached = patterns.get(id);
  if (cached) return cached;
  const match = PATTERN_ID.exec(id);
  if (!match) return undefined;
  const kind = PATTERN_KINDS[match[1]];
  const size = Number(match[2]);
  const k = Number(match[3]);
  const variant = Number(match[4]);
  if (!kind || size < 6 || size > 60 || k < kind.colors[0] || k > kind.colors[1] || variant >= PALETTE.length) return undefined;
  const colors = Array.from({ length: k }, (_, i) => PALETTE[(i + variant) % PALETTE.length]);
  const rows = Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => String(kind.cell(x, y, size, k))).join(''));
  // Colours the grid does not use are dropped, so every colour of a level has people.
  const used = colors.map((_, i) => rows.some((row) => row.includes(String(i))));
  const renumber = used.map((_, i) => used.slice(0, i).filter(Boolean).length);
  const model: PixelModel = {
    id,
    name: kind.name,
    colors: colors.filter((_, i) => used[i]),
    rows: rows.map((row) => [...row].map((char) => String(renumber[Number(char)])).join('')),
  };
  patterns.set(id, model);
  return model;
}

export function isPattern(model: PixelModel): boolean {
  return PATTERN_ID.test(model.id);
}

/** A drawing (shared, or the bus's own) or a pattern. */
export function busModel(id: string): PixelModel | undefined {
  return findModel(id) ?? findBusModel(id) ?? patternModel(id);
}
