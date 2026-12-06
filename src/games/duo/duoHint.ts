import { EMPTY, Technique, lineCells, popcount, validLines, type Token } from './duoLogic';

// -----------------------------------------------
// DUO: A HINT THAT EXPLAINS ITSELF (no DOM)
// -----------------------------------------------
// The hint looks at the grid as it is, finds a token with the simplest technique that places
// one (the same order as the solver), and says why in plain words: which line, which cells the
// reason rests on, and what would go wrong with the other token.

export interface DuoHint {
  cell: number;
  value: Token;
  technique: number;
  /** The row or column the reason is read in (as lineCells numbers them: rows, then columns). */
  line: number;
  /** Cells the reason rests on, outlined on the board. */
  marks: number[];
  /** Why, in a few sentences, with the two tokens' names. */
  text: string;
}

/** A line read with every way of finishing it, for any count left (the last resort). */
const AnyLine = 6;

/**
 * The simplest token to find on this grid, with its reason. `names`: the two tokens' names,
 * Eloise first. Null only if no line tells anything (never on a grid made by the generator).
 */
export function findHint(n: number, grid: readonly number[], names: readonly [string, string], random: () => number = Math.random): DuoHint | null {
  const lines = lineCells(n);
  for (let t = Technique.Pairs; t <= AnyLine; t++) {
    const found: DuoHint[] = [];
    for (let l = 0; l < lines.length; l++) found.push(...lineHints(t, n, grid, lines, l, names));
    if (found.length > 0) return found[Math.floor(random() * found.length)];
  }
  return null;
}

// -----------------------------------------------
// WORDS
// -----------------------------------------------

function lineWords(n: number, l: number): { kind: string; kinds: string; ordinal: string } {
  const row = l < n;
  const index = row ? l : l - n;
  return { kind: row ? 'ligne' : 'colonne', kinds: row ? 'lignes' : 'colonnes', ordinal: index === 0 ? '1re' : `${index + 1}e` };
}

// -----------------------------------------------
// ONE LINE
// -----------------------------------------------

function lineHints(t: number, n: number, grid: readonly number[], lines: number[][], l: number, names: readonly [string, string]): DuoHint[] {
  const line = lines[l];
  const words = lineWords(n, l);
  const hints: DuoHint[] = [];
  const hint = (k: number, value: Token, marks: number[], text: string) =>
    hints.push({ cell: line[k], value, technique: t, line: l, marks, text });

  if (t === Technique.Pairs) {
    const at = (i: number) => (i >= 0 && i < n ? grid[line[i]] : EMPTY);
    for (let k = 0; k < n; k++) {
      if (grid[line[k]] !== EMPTY) continue;
      let pair: [number, number] | null = null;
      if (at(k - 1) !== EMPTY && at(k - 1) === at(k - 2)) pair = [k - 1, k - 2];
      else if (at(k + 1) !== EMPTY && at(k + 1) === at(k + 2)) pair = [k + 1, k + 2];
      if (pair) {
        const a = at(pair[0]) as Token;
        hint(k, (1 - a) as Token, pair.map((i) => line[i]), `Dans cette ${words.kind}, deux jetons ${names[a]} se suivent. Un 3e jeton ${names[a]} juste à côté ferait trois à la suite : ici, c’est donc ${names[1 - a]}.`);
      } else if (at(k - 1) !== EMPTY && at(k - 1) === at(k + 1)) {
        const a = at(k - 1) as Token;
        hint(k, (1 - a) as Token, [line[k - 1], line[k + 1]], `Dans cette ${words.kind}, cette case est coincée entre deux jetons ${names[a]}. Un jeton ${names[a]} au milieu ferait trois à la suite : ici, c’est donc ${names[1 - a]}.`);
      }
    }
    return hints;
  }

  const half = n / 2;
  const state = readLine(n, grid, line);
  if (state.known === state.full) return hints;
  const counts = [half - (popcount(state.known) - popcount(state.value)), half - popcount(state.value)];

  if (t === Technique.Count) {
    for (const a of [0, 1] as const) {
      if (counts[a] !== 0) continue;
      const b = (1 - a) as Token;
      const marks = line.filter((cell) => grid[cell] === a);
      const empties = line.filter((cell) => grid[cell] === EMPTY).length;
      line.forEach((cell, k) => {
        if (grid[cell] !== EMPTY) return;
        hint(k, b, marks, `Cette ${words.kind} a déjà ses ${half} jetons ${names[a]} : le compte est bon. Toutes ses cases vides sont donc des jetons ${names[b]}${empties > 1 ? ', celle-ci et les autres' : ''}.`);
      });
    }
    return hints;
  }

  // Counting a line: every valid way of finishing it that agrees with what is there.
  const fewest = Math.min(counts[0], counts[1]);
  if (t === Technique.LastOne || t === Technique.Twins) {
    if (fewest !== 1) return hints;
  } else if (t === Technique.LastTwo) {
    if (fewest !== 2) return hints;
  }
  const twins = t === Technique.Twins || t === AnyLine ? fullParallels(n, grid, lines, l) : [];
  if (t === Technique.Twins && twins.length === 0) return hints;
  const ways = validLines(n).filter((mask) => (mask & state.known) === state.value && !twins.some((twin) => twin.mask === mask));
  if (ways.length === 0) return hints;
  const all = ways.reduce((acc, mask) => acc & mask, state.full);
  const any = ways.reduce((acc, mask) => acc | mask, 0);
  // Without the twins rule, which cells already follow: Twins only keeps what that rule adds.
  const plain = t === Technique.Twins ? validLines(n).filter((mask) => (mask & state.known) === state.value) : ways;
  const plainAll = plain.reduce((acc, mask) => acc & mask, state.full);
  const plainAny = plain.reduce((acc, mask) => acc | mask, 0);
  const rare = (counts[0] <= counts[1] ? 0 : 1) as Token;
  const common = (1 - rare) as Token;

  for (let k = 0; k < n; k++) {
    if (state.known & (1 << k)) continue;
    const bit = 1 << k;
    const value: Token | null = all & bit ? 1 : !(any & bit) ? 0 : null;
    if (value === null) continue;
    if (t === Technique.Twins && (plainAll & bit || !(plainAny & bit))) continue;
    const other = (1 - value) as Token;
    // The ways of finishing the line with the other token here, counts kept: all of them fail.
    const tries = finishes(n, state, k, other);
    if (t === Technique.LastOne) {
      hint(k, value, ...lastOneReason(n, line, state, k, value, rare, common, tries, names, words.kind));
    } else if (t === Technique.LastTwo) {
      const triples = tries.map((mask) => tripleOf(mask, n));
      const onlyCommon = triples.every((triple) => triple?.token === common);
      const run = onlyCommon ? `trois jetons ${names[common]} se suivent` : 'trois jetons pareils se suivent';
      const marks = triples[0] ? triples[0].at.map((i) => line[i]).filter((cell) => grid[cell] !== EMPTY) : [];
      if (value === common) {
        hint(k, value, marks, `Dans cette ${words.kind}, il reste deux jetons ${names[rare]} à placer. Si l’un d’eux allait ici, essaie de placer l’autre : où qu’il aille, ${run}. Ici, c’est donc ${names[common]}.`);
      } else {
        hint(k, value, marks, `Dans cette ${words.kind}, il reste deux jetons ${names[rare]} à placer. Essaie de les mettre tous les deux ailleurs : quelle que soit la façon, ${run}. L’un des deux va donc ici.`);
      }
    } else if (t === Technique.Twins) {
      const copied = twins.find((twin) => tries.includes(twin.mask)) ?? twins[0];
      const twinWords = lineWords(n, copied.line);
      hint(
        k,
        value,
        lines[copied.line],
        `Dans cette ${words.kind}, il ne reste qu’un seul jeton ${names[rare]} à placer. Avec ${names[other]} ici, elle finirait exactement comme la ${twinWords.ordinal} ${words.kind} (entourée), et deux ${words.kinds} ne sont jamais pareilles. Ici, c’est donc ${names[value]}.`,
      );
    } else {
      hint(k, value, [], `Dans cette ${words.kind}, essaie toutes les façons de la finir : jamais trois pareils à la suite, autant de chaque, et pas pareille qu’une ${words.kind} déjà pleine. Dans toutes, cette case est ${names[value]}.`);
    }
  }
  return hints;
}

/** The single rare token left: either it cannot go here, or it must. */
function lastOneReason(
  n: number,
  line: number[],
  state: LineState,
  k: number,
  value: Token,
  rare: Token,
  common: Token,
  tries: number[],
  names: readonly [string, string],
  kind: string,
): [number[], string] {
  if (value === common) {
    // The rare token here: every other empty cell gets the common one, and three of them follow.
    const triple = tries.length > 0 ? tripleOf(tries[0], n) : null;
    const marks = triple ? triple.at.map((i) => line[i]) : [];
    const run = triple && triple.token === rare ? `trois jetons ${names[rare]} se suivraient` : `trois jetons ${names[common]} se suivraient (cases entourées)`;
    return [marks, `Dans cette ${kind}, il ne reste qu’un seul jeton ${names[rare]} à placer. S’il allait ici, toutes les autres cases vides seraient des jetons ${names[common]}, et ${run}. Ici, c’est donc ${names[common]}.`];
  }
  // The rare token must come here: three cells around it, without it, would be three of the common one.
  let best: number[] = [];
  let bestKnown = -1;
  for (let s = Math.max(0, k - 2); s <= Math.min(n - 3, k); s++) {
    const window = [s, s + 1, s + 2];
    if (window.some((i) => state.known & (1 << i) && ((state.value >> i) & 1) === rare)) continue;
    const knownCount = window.filter((i) => state.known & (1 << i)).length;
    if (knownCount > bestKnown) {
      bestKnown = knownCount;
      best = window.map((i) => line[i]);
    }
  }
  return [best, `Dans cette ${kind}, il ne reste qu’un seul jeton ${names[rare]} à placer, et il doit casser une suite de jetons ${names[common]}. Mets-le n’importe où ailleurs : trois jetons ${names[common]} se suivraient toujours quelque part${best.length ? ', par exemple dans les cases entourées' : ''}. Il va donc ici.`];
}

// -----------------------------------------------
// LINE TOOLS
// -----------------------------------------------

interface LineState {
  /** Bit k set: the k-th cell has a token. */
  known: number;
  /** Bit k set: the k-th cell has token 1. */
  value: number;
  full: number;
}

function readLine(n: number, grid: readonly number[], line: number[]): LineState {
  let known = 0;
  let value = 0;
  for (let k = 0; k < n; k++) {
    const v = grid[line[k]];
    if (v === EMPTY) continue;
    known |= 1 << k;
    if (v === 1) value |= 1 << k;
  }
  return { known, value, full: (1 << n) - 1 };
}

/** Every way of finishing the line with `token` at k and as many of each token (rows of three allowed). */
function finishes(n: number, state: LineState, k: number, token: Token): number[] {
  const known = state.known | (1 << k);
  const value = state.value | (token << k);
  const masks: number[] = [];
  for (let mask = 0; mask <= state.full; mask++) {
    if ((mask & known) === value && popcount(mask) === n / 2) masks.push(mask);
  }
  return masks;
}

/** The first three alike in a row in a full line, if any. */
function tripleOf(mask: number, n: number): { token: Token; at: number[] } | null {
  for (let s = 0; s + 2 < n; s++) {
    const a = (mask >> s) & 1;
    if (((mask >> (s + 1)) & 1) === a && ((mask >> (s + 2)) & 1) === a) return { token: a as Token, at: [s, s + 1, s + 2] };
  }
  return null;
}

/** The full lines parallel to line l, with their masks. */
function fullParallels(n: number, grid: readonly number[], lines: number[][], l: number): { line: number; mask: number }[] {
  const found: { line: number; mask: number }[] = [];
  const from = l < n ? 0 : n;
  for (let o = from; o < from + n; o++) {
    if (o === l) continue;
    const state = readLine(n, grid, lines[o]);
    if (state.known === state.full) found.push({ line: o, mask: state.value });
  }
  return found;
}
