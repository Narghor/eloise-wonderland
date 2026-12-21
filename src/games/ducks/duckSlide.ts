// -----------------------------------------------
// LES CANETONS PRESSÉS: FAMILIES THAT WALK AND STOP
// -----------------------------------------------
// A tapped family walks straight ahead, the ducklings in the mother's steps. If the way to the pond
// is clear, it leaves; otherwise it walks up to the duck in front and stops there. Walking frees
// the cells behind it but takes cells ahead: the order matters, and a meadow can get stuck.
//
// Each family only ever moves along one fixed track: its cells from the last duckling to the
// mother, then straight on to the edge. Its place is how far along the track it has walked, so
// a whole meadow is a list of numbers (-1 for a family gone to the pond).

export interface Track {
  /** Cells from the last duckling to the mother, then straight on to the edge of the meadow. */
  cells: number[];
  /** Ducks in the family. */
  length: number;
}

export const GONE = -1;

export function tracksOf(families: readonly (readonly number[])[], cols: number, rows: number): Track[] {
  return families.map((family) => {
    const cells = [...family].reverse();
    const head = family[0];
    const dx = (head % cols) - (family[1] % cols);
    const dy = Math.floor(head / cols) - Math.floor(family[1] / cols);
    let col = head % cols;
    let row = Math.floor(head / cols);
    for (;;) {
      col += dx;
      row += dy;
      if (col < 0 || row < 0 || col >= cols || row >= rows) break;
      cells.push(row * cols + col);
    }
    return { cells, length: family.length };
  });
}

/** Cell -> family standing there, or -1. */
export function occupancyOf(tracks: readonly Track[], places: readonly number[], cellCount: number): Int16Array {
  const occ = new Int16Array(cellCount).fill(-1);
  places.forEach((place, f) => {
    if (place === GONE) return;
    const { cells, length } = tracks[f];
    for (let i = place; i < place + length; i++) occ[cells[i]] = f;
  });
  return occ;
}

/** What a tap on family `f` does: how many steps it walks, and whether it reaches the pond. */
export function walkOf(tracks: readonly Track[], occ: Int16Array, places: readonly number[], f: number): { steps: number; leaves: boolean; blocker: number } {
  const place = places[f];
  if (place === GONE) return { steps: 0, leaves: false, blocker: -1 };
  const { cells, length } = tracks[f];
  let steps = 0;
  for (;;) {
    const next = place + length + steps;
    if (next >= cells.length) return { steps, leaves: true, blocker: -1 };
    const cell = cells[next];
    const owner = occ[cell];
    // Its own ducklings still standing there block the mother too (the last one moves away as she steps).
    const own = cells.indexOf(cell, place + steps + 1);
    const ownBlocks = own >= 0 && own < next;
    if ((owner >= 0 && owner !== f) || ownBlocks) return { steps, leaves: false, blocker: owner };
    steps++;
  }
}

/** The meadow after tapping `f`, or null when the family cannot take a single step. */
export function afterTap(tracks: readonly Track[], places: readonly number[], f: number, cellCount: number): number[] | null {
  const occ = occupancyOf(tracks, places, cellCount);
  const { steps, leaves } = walkOf(tracks, occ, places, f);
  if (!leaves && steps === 0) return null;
  const next = [...places];
  next[f] = leaves ? GONE : places[f] + steps;
  return next;
}

export interface Solution {
  /** Taps that empty the meadow, or null. */
  taps: number[] | null;
  /** True when every way was tried: no solution means there is none. */
  complete: boolean;
}

/** Looks for a way to empty the meadow; leaving families are tried first. */
export function solve(tracks: readonly Track[], places: readonly number[], cellCount: number, budget = 20000): Solution {
  const seen = new Set<string>();
  const taps: number[] = [];
  let nodes = 0;
  let cut = false;
  const search = (state: number[]): boolean => {
    if (state.every((place) => place === GONE)) return true;
    const key = state.join(',');
    if (seen.has(key)) return false;
    seen.add(key);
    if (++nodes > budget) {
      cut = true;
      return false;
    }
    const occ = occupancyOf(tracks, state, cellCount);
    const leaving: number[] = [];
    const walking: number[] = [];
    state.forEach((place, f) => {
      if (place === GONE) return;
      const walk = walkOf(tracks, occ, state, f);
      if (walk.leaves) leaving.push(f);
      else if (walk.steps > 0) walking.push(f);
    });
    for (const f of [...leaving, ...walking]) {
      const next = afterTap(tracks, state, f, cellCount)!;
      taps.push(f);
      if (search(next)) return true;
      taps.pop();
    }
    return false;
  };
  const found = search([...places]);
  return { taps: found ? taps : null, complete: found || !cut };
}

/** Families that can do something when tapped. */
export function movable(tracks: readonly Track[], places: readonly number[], cellCount: number): { leaving: number[]; walking: number[] } {
  const occ = occupancyOf(tracks, places, cellCount);
  const leaving: number[] = [];
  const walking: number[] = [];
  places.forEach((place, f) => {
    if (place === GONE) return;
    const walk = walkOf(tracks, occ, places, f);
    if (walk.leaves) leaving.push(f);
    else if (walk.steps > 0) walking.push(f);
  });
  return { leaving, walking };
}


// -----------------------------------------------
// MAKING A LEVEL, BACKWARDS
// -----------------------------------------------
// The meadow is filled by playing a solution backwards from the empty meadow: a family "comes
// back" from the pond (its way to the edge must be clear), or a family steps back along its track
// while someone stands right in front of it (forwards, it walks up to that duck and stops there).
// Among a few possible moves, the one that blocks the most ways out is kept: families end up
// blocking each other in rings that only a well-chosen walk can open.

export interface SlideTier {
  cols: number;
  rows: number;
  minLen: number;
  maxLen: number;
  /** Share of the meadow to fill. */
  fill: number;
  /** Moves looked at before each choice: more is meaner. */
  choices: number;
}

interface Building {
  /** Its whole track: cells from far behind to the edge; the last part is a straight line. */
  path: number[];
  /** Where the straight line starts in `path`. */
  straight: number;
  place: number;
  length: number;
}

interface Move {
  /** A family brought back (-1) or the one stepping back. */
  family: number;
  path: number[];
  straight: number;
  place: number;
  length: number;
  score: number;
}

const STEPS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

export function buildBackwards(tier: SlideTier, random: () => number): number[][] | null {
  const { cols, rows } = tier;
  const cellCount = cols * rows;
  const occ = new Int16Array(cellCount).fill(-1);
  const families: Building[] = [];
  let filled = 0;
  const inGrid = (col: number, row: number) => col >= 0 && row >= 0 && col < cols && row < rows;
  const cellsOf = (b: { path: number[]; place: number; length: number }) => b.path.slice(b.place, b.place + b.length);
  /** The cells in front of a family, up to the edge. */
  const rayOf = (b: Building) => b.path.slice(b.place + b.length);
  const freeCell = (col: number, row: number) => inGrid(col, row) && occ[row * cols + col] < 0;

  /** How much a move ties the meadow up: ways out it closes, and ways it crosses. */
  const scoreOf = (family: number, taken: number[]): number => {
    const takenSet = new Set(taken);
    let score = 0;
    families.forEach((other, f) => {
      if (f === family) return;
      const ray = rayOf(other);
      if (!ray.some((cell) => takenSet.has(cell))) return;
      const clear = ray.every((cell) => occ[cell] < 0 || occ[cell] === family);
      score += clear ? 3 : 1;
    });
    return score + random() * 1.5;
  };

  const bringBack = (): Move | null => {
    for (let attempt = 0; attempt < 12; attempt++) {
      const head = Math.floor(random() * cellCount);
      if (occ[head] >= 0) continue;
      const dir = Math.floor(random() * 4);
      const [dx, dy] = STEPS[dir];
      const col = head % cols;
      const row = Math.floor(head / cols);
      const ray: number[] = [];
      let clear = true;
      for (let c = col + dx, r = row + dy; inGrid(c, r); c += dx, r += dy) {
        if (occ[r * cols + c] >= 0) {
          clear = false;
          break;
        }
        ray.push(r * cols + c);
      }
      if (!clear || !freeCell(col - dx, row - dy)) continue;
      const length = tier.minLen + Math.floor(random() * (tier.maxLen - tier.minLen + 1));
      const body = [head, (row - dy) * cols + col - dx];
      const used = new Set([...body, ...ray]);
      let d = dir;
      while (body.length < length) {
        const last = body[body.length - 1];
        const lc = last % cols;
        const lr = Math.floor(last / cols);
        const options = [0, 1, 2, 3].filter((k) => freeCell(lc - STEPS[k][0], lr - STEPS[k][1]) && !used.has((lr - STEPS[k][1]) * cols + lc - STEPS[k][0]));
        if (options.length === 0) break;
        d = options.includes(d) && random() < 0.5 ? d : options[Math.floor(random() * options.length)];
        const next = (lr - STEPS[d][1]) * cols + (lc - STEPS[d][0]);
        body.push(next);
        used.add(next);
      }
      const path = [...body].reverse().concat(ray);
      return { family: -1, path, straight: straightStart(path, cols), place: 0, length: body.length, score: scoreOf(-1, body) };
    }
    return null;
  };

  const stepBack = (f: number): Move | null => {
    const family = families[f];
    const front = family.path[family.place + family.length];
    if (front === undefined || occ[front] < 0 || occ[front] === f) return null;
    // The mother must stay on the straight line, her first duckling behind her on it.
    const most = family.place + family.length - 2 - family.straight;
    if (most < 1) return null;
    const steps = 1 + Math.floor(random() * Math.min(most, 3));
    let path = family.path;
    let place = family.place;
    let straight = family.straight;
    for (let i = 0; i < steps; i++) {
      if (place > 0) {
        if (occ[path[place - 1]] >= 0) return null;
        place--;
        continue;
      }
      // Beyond the start of its track: a new bent bit of track behind the last duckling.
      const first = path[0];
      const options = STEPS.map(([ox, oy]) => [(first % cols) + ox, Math.floor(first / cols) + oy]).filter(
        ([c, r]) => freeCell(c, r) && !path.includes(r * cols + c),
      );
      if (options.length === 0) return null;
      const [c, r] = options[Math.floor(random() * options.length)];
      path = [r * cols + c, ...path];
      straight++;
    }
    const taken = cellsOf({ path, place, length: family.length }).filter((cell) => occ[cell] !== f);
    // The best step back closes a ring: its tail lands on the way out of a family that its own
    // blocker is waiting for. Forwards, nobody can leave until this family walks.
    const waiting = waitedFor(occ[front]);
    const takenSet = new Set(taken);
    const ring = families.some((other, g) => g !== f && waiting.has(g) && rayOf(other).some((cell) => takenSet.has(cell)));
    return { family: f, path, straight, place, length: family.length, score: scoreOf(f, taken) + 1 + (ring ? 12 : 0) };
  };

  /** Families that `f` must wait for, near or far: the ones on its way out, the ones they wait for… */
  const waitedFor = (f: number): Set<number> => {
    const seen = new Set<number>([f]);
    const queue = [f];
    while (queue.length > 0) {
      const g = queue.pop()!;
      for (const cell of rayOf(families[g])) {
        const h = occ[cell];
        if (h >= 0 && !seen.has(h)) {
          seen.add(h);
          queue.push(h);
        }
      }
    }
    return seen;
  };

  const apply = (move: Move): void => {
    let f = move.family;
    if (f < 0) {
      f = families.length;
      families.push({ path: move.path, straight: move.straight, place: move.place, length: move.length });
    } else {
      for (const cell of cellsOf(families[f])) {
        occ[cell] = -1;
        filled--;
      }
      Object.assign(families[f], { path: move.path, straight: move.straight, place: move.place });
    }
    for (const cell of cellsOf(families[f])) {
      occ[cell] = f;
      filled++;
    }
  };

  const target = Math.floor(cellCount * tier.fill);
  let idle = 0;
  while (filled < target && idle < 40) {
    const moves: Move[] = [];
    for (let i = 0; i < tier.choices; i++) {
      const back = families.length > 0 && random() < 0.6 ? stepBack(Math.floor(random() * families.length)) : null;
      const move = back ?? bringBack();
      if (move) moves.push(move);
    }
    if (moves.length === 0) {
      idle++;
      continue;
    }
    idle = 0;
    apply(moves.reduce((best, move) => (move.score > best.score ? move : best)));
  }
  if (filled < cellCount * (tier.fill - 0.15)) return null;
  return families.map((family) => cellsOf(family).reverse());
}

function straightStart(path: readonly number[], cols: number): number {
  const n = path.length;
  if (n < 2) return 0;
  const step = path[n - 1] - path[n - 2];
  let start = n - 2;
  while (start > 0 && path[start] - path[start - 1] === step && Math.abs((path[start] % cols) - (path[start - 1] % cols)) <= 1) start--;
  return start;
}

// -----------------------------------------------
// MAKING IT TRICKY
// -----------------------------------------------
// A built meadow is often easy. It is then turned around, one family at a time, keeping the
// changes that leave it solvable and trap more often a player who leaves whenever possible and
// otherwise walks any family. That player's failure rate is the meadow's difficulty.

export interface TrickyTier extends SlideTier {
  /** Wanted failure rate of the hasty player. */
  target: number;
  /** Turns tried at most. */
  turns: number;
  /** The player measured is a little wiser: when nobody can leave, it walks a family that lets another one leave, if there is one. */
  wise?: boolean;
  /**
   * Expert: a meadow that clicking does not empty, but thinking does. It is hardened against two
   * players who do not think (the hasty one, and one who taps anybody who can move), and kept only
   * if those win at most `maxHasty` of their games while a reader (see readerWins) wins at least
   * `minReader`; else another is made, `tries` at most, and the closest is kept. After `seconds`
   * (a phone is slower), no new one is started.
   */
  human?: { tries: number; turns: number; maxHasty: number; minReader: number; seconds: number };
}

/** Families still stuck when only leaving is allowed: how many walks the meadow asks for, roughly. */
export function stuckWithoutWalking(tracks: readonly Track[], cellCount: number): number {
  let places = tracks.map(() => 0);
  for (;;) {
    const { leaving } = movable(tracks, places, cellCount);
    if (leaving.length === 0) return places.filter((place) => place !== GONE).length;
    places = places.map((place, f) => (leaving.includes(f) ? GONE : place));
  }
}

function hastyFailures(tracks: readonly Track[], cellCount: number, random: () => number, tries: number, wise = false, anybody = false): number {
  let failures = 0;
  for (let k = 0; k < tries; k++) {
    let places = tracks.map(() => 0);
    for (;;) {
      if (places.every((place) => place === GONE)) break;
      const { leaving, walking } = movable(tracks, places, cellCount);
      let pool = anybody ? [...leaving, ...walking] : leaving.length > 0 ? leaving : walking;
      if (wise && leaving.length === 0) {
        const opening = walking.filter((f) => movable(tracks, afterTap(tracks, places, f, cellCount)!, cellCount).leaving.length > 0);
        if (opening.length > 0) pool = opening;
      }
      if (pool.length === 0) {
        failures++;
        break;
      }
      places = afterTap(tracks, places, pool[Math.floor(random() * pool.length)], cellCount)!;
    }
  }
  return failures / tries;
}

/** A few meadows are hardened; the first close enough to the target is kept, else the trickiest. */
export function trickyMeadow(tier: TrickyTier, random: () => number): number[][] {
  if (tier.human) return humanMeadow(tier, tier.human, random);
  let best: { families: number[][]; score: number; stuck: number } | null = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    const made = harden(tier, random);
    const better = !best || (made.stuck > 0 && best.stuck === 0) || ((made.stuck > 0) === (best.stuck > 0) && made.score > best.score);
    if (better) best = made;
    if (best!.stuck > 0 && best!.score >= tier.target * (tier.wise ? 1 : 0.6)) break;
  }
  return best!.families;
}

function harden(tier: TrickyTier, random: () => number): { families: number[][]; score: number; stuck: number } {
  const { cols, rows } = tier;
  const cellCount = cols * rows;
  let built: number[][] | null = null;
  while (!built) built = buildBackwards(tier, random);
  let families: number[][] = built;
  let tracks = tracksOf(families, cols, rows);
  let score = hastyFailures(tracks, cellCount, random, 24, tier.wise);
  let stuck = stuckWithoutWalking(tracks, cellCount);
  for (let turn = 0; turn < tier.turns && (score < tier.target || stuck === 0); turn++) {
    const next = families.map((family) => [...family]);
    next[Math.floor(random() * next.length)].reverse();
    const nextTracks = tracksOf(next, cols, rows);
    if (!solve(nextTracks, nextTracks.map(() => 0), cellCount, 4000).taps) continue;
    const nextScore = hastyFailures(nextTracks, cellCount, random, 24, tier.wise);
    const nextStuck = stuckWithoutWalking(nextTracks, cellCount);
    // A meadow that needs no walk at all is never kept over one that does.
    if ((nextStuck > 0) < (stuck > 0)) continue;
    if (nextScore >= score || (stuck === 0 && nextStuck > 0)) {
      families = next;
      tracks = nextTracks;
      score = nextScore;
      stuck = nextStuck;
    }
  }
  return { families, score: hastyFailures(tracks, cellCount, random, 48, tier.wise), stuck };
}

// -----------------------------------------------
// EXPERT: CLICKING IS NOT ENOUGH
// -----------------------------------------------
// Eloise emptied Expert meadows in 30 to 40 seconds. Measured, the meadows were a matter of luck,
// not of thought: the hasty player won 39 % of them, and looking further ahead hardly helped, but a
// player who checks before each tap that nobody is left who can never get out won 88 %. Most
// walks were harmless, the others showed at once.
//
// Expert meadows are now hardened against clicking: they keep the turns that trap the hasty
// player and the one who taps anybody who can move. A meadow is kept only if a reader still wins
// most of the time: thinking is what empties it, not luck.

/**
 * True when some family can never reach the pond, read from the meadow as it stands: each family
 * walks as far as it could ever get, a cell being passable when the duck on it could one day walk
 * off it. It forgets about timing, so when it says "never", it is never.
 */
export function doomed(tracks: readonly Track[], places: readonly number[], cellCount: number): boolean {
  const occ = occupancyOf(tracks, places, cellCount);
  // How far each family could get, Infinity once it can reach the pond.
  const reach = [...places];
  /** Where `cell` is along family g's track, under g as it stands. */
  const under = (g: number, cell: number): number => {
    const { cells, length } = tracks[g];
    for (let i = places[g]; i < places[g] + length; i++) if (cells[i] === cell) return i;
    return -1;
  };
  let changed = true;
  while (changed) {
    changed = false;
    places.forEach((place, f) => {
      if (place === GONE || reach[f] === Infinity) return;
      const { cells, length } = tracks[f];
      for (;;) {
        const next = reach[f] + length;
        if (next >= cells.length) {
          reach[f] = Infinity;
          changed = true;
          return;
        }
        const cell = cells[next];
        // Its own ducklings would still stand there.
        const own = cells.indexOf(cell, reach[f] + 1);
        if (own >= 0 && own < next) return;
        const g = occ[cell];
        if (g >= 0 && g !== f && reach[g] !== Infinity && reach[g] <= under(g, cell)) return;
        reach[f]++;
        changed = true;
      }
    });
  }
  return places.some((place, f) => place !== GONE && reach[f] !== Infinity);
}

/**
 * The reader: before each tap, it checks that the meadow does not get doomed, now or with the walk
 * that comes after (sending families to the pond on the way costs it nothing to foresee). Among
 * the taps that look fine, it sends a family to the pond by reflex, three times out of four.
 */
function readerWins(tracks: readonly Track[], cellCount: number, random: () => number, tries: number): number {
  const memo = new Map<string, boolean>();
  /** No doom in sight: leaving as many families as wanted, then `walks` more walks. */
  const fine = (places: number[], walks: number): boolean => {
    if (places.every((place) => place === GONE)) return true;
    if (doomed(tracks, places, cellCount)) return false;
    if (walks < 0) return true;
    const key = `${places.join(',')}|${walks}`;
    const known = memo.get(key);
    if (known !== undefined) return known;
    if (memo.size > 50000) memo.clear();
    memo.set(key, false);
    const { leaving, walking } = movable(tracks, places, cellCount);
    const result =
      leaving.some((f) => fine(afterTap(tracks, places, f, cellCount)!, walks)) ||
      walking.some((f) => fine(afterTap(tracks, places, f, cellCount)!, walks - 1));
    memo.set(key, result);
    return result;
  };
  let wins = 0;
  for (let k = 0; k < tries; k++) {
    let places = tracks.map(() => 0);
    for (;;) {
      if (places.every((place) => place === GONE)) {
        wins++;
        break;
      }
      const { leaving, walking } = movable(tracks, places, cellCount);
      if (leaving.length === 0 && walking.length === 0) break;
      const looksFine = (f: number) => fine(afterTap(tracks, places, f, cellCount)!, 0);
      const leave = leaving.filter(looksFine);
      const walk = walking.filter(looksFine);
      const pool = leave.length > 0 && (random() < 0.75 || walk.length === 0) ? leave : walk.length > 0 ? walk : [...leaving, ...walking];
      places = afterTap(tracks, places, pool[Math.floor(random() * pool.length)], cellCount)!;
    }
  }
  return wins / tries;
}

function humanMeadow(tier: TrickyTier, human: NonNullable<TrickyTier['human']>, random: () => number): number[][] {
  const { cols, rows } = tier;
  const cellCount = cols * rows;
  const base: TrickyTier = { ...tier, human: undefined };
  /** How often clicking loses: the hasty player, and half the one who taps anybody. */
  const value = (tracks: readonly Track[]) => hastyFailures(tracks, cellCount, random, 16) + 0.5 * hastyFailures(tracks, cellCount, random, 16, false, true);
  const start = Date.now();
  let best: { families: number[][]; miss: number } | null = null;
  for (let attempt = 0; attempt < human.tries && (attempt === 0 || Date.now() - start < human.seconds * 1000); attempt++) {
    let families = trickyMeadow(base, random);
    let current = value(tracksOf(families, cols, rows));
    for (let turn = 0; turn < human.turns; turn++) {
      const next = families.map((family) => [...family]);
      next[Math.floor(random() * next.length)].reverse();
      const nextTracks = tracksOf(next, cols, rows);
      if (stuckWithoutWalking(nextTracks, cellCount) === 0) continue;
      const nextValue = value(nextTracks);
      if (nextValue < current) continue;
      if (!solve(nextTracks, nextTracks.map(() => 0), cellCount, 4000).taps) continue;
      families = next;
      current = nextValue;
    }
    const tracks = tracksOf(families, cols, rows);
    const hasty = 1 - hastyFailures(tracks, cellCount, random, 40);
    const reader = readerWins(tracks, cellCount, random, 16);
    const miss = Math.max(0, hasty - human.maxHasty) + Math.max(0, human.minReader - reader);
    if (!best || miss < best.miss) best = { families, miss };
    if (miss === 0) break;
  }
  return best!.families;
}
