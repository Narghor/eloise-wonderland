import type { Difficulty } from '../../difficulty';
import { mulberry32, shuffled } from '../../random';

// -----------------------------------------------
// PELOTES EMMÊLÉES: THE RULES
// -----------------------------------------------
// Balls of yarn joined by strands. The player drags the balls until no strand crosses another.
// The strands always come from a drawing that has a neat answer: a few straight lines crossing
// each other, a ball at every crossing, a strand between two crossings next to each other on a
// line. The balls are then put in a ring in a random order, which tangles everything.

export interface Point {
  x: number;
  y: number;
}

export interface YarnLevel {
  /** Where each ball starts, in [0, 1] across the board. */
  start: Point[];
  edges: [number, number][];
  /** The colour set of this level (yarnArt.ts). */
  palette: number;
}

export interface YarnTier {
  /** Straight lines drawn: n lines give n(n-1)/2 balls and n(n-2) strands. */
  lines: number;
}

export const YARN_TIERS: Record<Difficulty, YarnTier> = {
  0: { lines: 4 },
  1: { lines: 5 },
  2: { lines: 6 },
  3: { lines: 7 },
  4: { lines: 8 },
};

export function ballCount(tier: YarnTier): number {
  return (tier.lines * (tier.lines - 1)) / 2;
}

/** The answer's shape: random lines in general position (no two parallel, no three through one point). */
export function lineGraph(lines: number, random: () => number): { points: Point[]; edges: [number, number][] } | null {
  const drawn = Array.from({ length: lines }, () => {
    const angle = random() * Math.PI;
    return { px: 0.2 + random() * 0.6, py: 0.2 + random() * 0.6, dx: Math.cos(angle), dy: Math.sin(angle) };
  });
  const points: Point[] = [];
  const onLine: { t: number; point: number }[][] = drawn.map(() => []);
  for (let a = 0; a < lines; a++) {
    for (let b = a + 1; b < lines; b++) {
      const la = drawn[a];
      const lb = drawn[b];
      const det = la.dx * lb.dy - la.dy * lb.dx;
      if (Math.abs(det) < 0.15) return null;
      const t = ((lb.px - la.px) * lb.dy - (lb.py - la.py) * lb.dx) / det;
      const u = ((lb.px - la.px) * la.dy - (lb.py - la.py) * la.dx) / det;
      const point = { x: la.px + la.dx * t, y: la.py + la.dy * t };
      if (points.some((other) => Math.hypot(other.x - point.x, other.y - point.y) < 0.02)) return null;
      onLine[a].push({ t, point: points.length });
      onLine[b].push({ t: u, point: points.length });
      points.push(point);
    }
  }
  const edges: [number, number][] = [];
  for (const stops of onLine) {
    stops.sort((p, q) => p.t - q.t);
    for (let i = 1; i < stops.length; i++) edges.push([stops[i - 1].point, stops[i].point]);
  }
  return { points, edges };
}

export function generateYarn(tier: YarnTier, seed: number): YarnLevel {
  const random = mulberry32(seed);
  let edges: [number, number][] | null = null;
  while (!edges) edges = lineGraph(tier.lines, random)?.edges ?? null;
  const balls = ballCount(tier);
  // Balls in a ring, in the order that tangles the most strands among a few tries.
  let best: { start: Point[]; crossings: number } | null = null;
  for (let attempt = 0; attempt < 8; attempt++) {
    const order = shuffled([...Array(balls).keys()], random);
    const turn = random() * Math.PI * 2;
    const start: Point[] = new Array(balls);
    order.forEach((ball, i) => {
      const a = turn + (i / balls) * Math.PI * 2;
      start[ball] = { x: 0.5 + Math.cos(a) * 0.47, y: 0.5 + Math.sin(a) * 0.47 };
    });
    const crossings = tangles(start, edges, 0).crossings.length;
    if (!best || crossings > best.crossings) best = { start, crossings };
  }
  // Rename the balls so the numbers say nothing about the answer.
  const rename = shuffled([...Array(balls).keys()], random);
  const start: Point[] = new Array(balls);
  best!.start.forEach((point, ball) => (start[rename[ball]] = point));
  return {
    start,
    edges: shuffled(edges.map(([a, b]): [number, number] => [rename[a], rename[b]]), random),
    palette: Math.floor(random() * 1000),
  };
}

// -----------------------------------------------
// WHAT IS TANGLED
// -----------------------------------------------

export interface Tangles {
  /** Where two strands cross, or where a strand runs under a ball that is not its own. */
  crossings: Point[];
  /** Per strand: caught in a crossing. */
  caught: boolean[];
  /** Per ball: one of its strands is caught, or a strand runs under it. */
  worried: boolean[];
}

function side(a: Point, b: Point, c: Point): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/** Distance from `p` to the segment a-b, and the closest point on it. */
function toSegment(p: Point, a: Point, b: Point): { distance: number; at: Point } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length));
  const at = { x: a.x + dx * t, y: a.y + dy * t };
  return { distance: Math.hypot(p.x - at.x, p.y - at.y), at };
}

/**
 * Strands crossing, in the units of `points`. A strand passing closer than `touch` to a ball other
 * than its two ends counts as tangled too: stacking the balls or lining them up does not cheat.
 */
export function tangles(points: readonly Point[], edges: readonly [number, number][], touch: number): Tangles {
  const crossings: Point[] = [];
  const caught = edges.map(() => false);
  const worried = points.map(() => false);
  for (let i = 0; i < edges.length; i++) {
    const [a, b] = edges[i];
    const pa = points[a];
    const pb = points[b];
    for (let j = i + 1; j < edges.length; j++) {
      const [c, d] = edges[j];
      if (c === a || c === b || d === a || d === b) continue;
      const pc = points[c];
      const pd = points[d];
      const s1 = side(pa, pb, pc);
      const s2 = side(pa, pb, pd);
      const s3 = side(pc, pd, pa);
      const s4 = side(pc, pd, pb);
      if (s1 * s2 < 0 && s3 * s4 < 0) {
        const t = s3 / (s3 - s4);
        crossings.push({ x: pa.x + (pb.x - pa.x) * t, y: pa.y + (pb.y - pa.y) * t });
        caught[i] = caught[j] = true;
        worried[a] = worried[b] = worried[c] = worried[d] = true;
      }
    }
    if (touch <= 0) continue;
    points.forEach((p, ball) => {
      if (ball === a || ball === b) return;
      const { distance, at } = toSegment(p, pa, pb);
      if (distance >= touch) return;
      crossings.push(at);
      caught[i] = true;
      worried[a] = worried[b] = worried[ball] = true;
    });
  }
  return { crossings, caught, worried };
}

function isPoint(value: unknown): value is Point {
  if (typeof value !== 'object' || value === null) return false;
  const point = value as Record<string, unknown>;
  return typeof point.x === 'number' && typeof point.y === 'number' && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1;
}

export function isPoints(value: unknown, count: number): value is Point[] {
  return Array.isArray(value) && value.length === count && value.every(isPoint);
}

export function isYarnLevel(value: unknown): value is YarnLevel {
  if (typeof value !== 'object' || value === null) return false;
  const level = value as Record<string, unknown>;
  if (!Array.isArray(level.start) || level.start.length < 3 || level.start.length > 60 || !isPoints(level.start, level.start.length)) return false;
  const balls = level.start.length;
  return (
    Number.isInteger(level.palette) &&
    Array.isArray(level.edges) &&
    level.edges.length > 0 &&
    level.edges.every(
      (edge) => Array.isArray(edge) && edge.length === 2 && edge.every((ball) => Number.isInteger(ball) && ball >= 0 && ball < balls) && edge[0] !== edge[1],
    )
  );
}
