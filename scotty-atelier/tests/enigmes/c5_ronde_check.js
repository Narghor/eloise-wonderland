// Vérifie la ronde : longueur minimale, nombre de solutions minimales et leurs débuts.
const N = 8;
const MAP = ['....#...','#......#','#...###.','..#...#.','.......#','.##.#.#.','...#...#','........'];
const GUARDS = [[34,35,36,35],[59,60,61,62,63,62,61,60],[2,10,18,10]];
const wall = c => MAP[Math.floor(c / N)][c % N] === '#';
function lit(t) { const cells = []; for (const p of GUARDS) { const c = p[t % p.length], n = p[(t + 1) % p.length]; const dx = n % N - c % N, dy = Math.floor(n / N) - Math.floor(c / N); cells.push(c); let x = c % N, y = Math.floor(c / N); for (let s = 0; s < 3; s++) { x += dx; y += dy; if (x < 0 || y < 0 || x >= N || y >= N || wall(y * N + x)) break; cells.push(y * N + x); } } return cells; }
const moves = { U: [0,-1], D: [0,1], L: [-1,0], R: [1,0], W: [0,0] };
function step(c, m) { const x = c % N + moves[m][0], y = Math.floor(c / N) + moves[m][1]; if (x < 0 || y < 0 || x >= N || y >= N) return null; const n = y * N + x; return wall(n) ? null : n; }
// BFS en couches en gardant tous les chemins (comptés)
let layer = new Map([[56 * 100 + 0, { cell: 56, t: 0, paths: [''] }]]); const seen = new Set([5600]);
for (let depth = 1; depth < 40; depth++) {
  const next = new Map(); const wins = [];
  for (const s of layer.values()) for (const m of Object.keys(moves)) { const n = step(s.cell, m); if (n === null || lit(s.t).includes(n)) continue; if (n === 7) { for (const p of s.paths) wins.push(p + m); continue; } if (lit(s.t + 1).includes(n)) continue; const k = n * 100 + (s.t + 1) % 8; if (seen.has(k)) continue; if (!next.has(k)) next.set(k, { cell: n, t: s.t + 1, paths: [] }); const e = next.get(k); for (const p of s.paths) if (e.paths.length < 50) e.paths.push(p + m); }
  if (wins.length) { console.log('min', depth, 'solutions', wins.length); console.log(wins.slice(0, 10).join('\n')); break; }
  for (const k of next.keys()) seen.add(k); layer = next;
}
