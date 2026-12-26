// Joue chaque salle jusqu'au bout dans Edge headless et vérifie que l'écran de victoire apparaît.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const [edgePath, indexPath, outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });

const helpers = `
  window.__wait = ms => new Promise(r => setTimeout(r, ms));
  window.__click = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  window.__tapIn = text => [...document.querySelectorAll('#scene .tap')].find(g => g.innerHTML.includes(text));
  window.__center = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  window.__pointer = (el, type, p) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: p.x, clientY: p.y, pointerId: 1, isPrimary: true }));
  window.__drag = async (el, to) => {
    const from = __center(el);
    __pointer(el, 'pointerdown', from);
    for (let i = 1; i <= 6; i++) { __pointer(el, 'pointermove', { x: from.x + (to.x - from.x) * i / 6, y: from.y + (to.y - from.y) * i / 6 }); await __wait(20); }
    __pointer(el, 'pointerup', to);
  };
  window.__won = () => document.getElementById('victory').classList.contains('visible');
`;

const tests = {
  'c1-pont-levis': `(async () => { __click(document.querySelector('.bush')); __click(document.querySelector('.lever-handle')); await __wait(3800); return __won(); })()`,
  'c1-herse': `(async () => {
    for (let i = 0; i < 3; i++) {
      const stone = [...document.querySelectorAll('#scene .draggable')][0];
      const bucket = [...document.querySelectorAll('#scene g')].find(g => g.querySelector(':scope > .bucket-stones'));
      await __drag(stone, __center(bucket)); await __wait(500);
    }
    await __wait(3500); return __won(); })()`,
  'c1-parchemin': `(async () => {
    const secret = Game.logic.lock.generate({ digitCount: 4, isHardPick: true, isPruned: true }, Game.createRandom(Game.hashText('c1-parchemin'))).secret;
    const wheels = document.querySelectorAll('.wheel');
    for (let p = 0; p < 4; p++) { for (let k = 0; k < Number(secret[p]); k++) __click(wheels[p].querySelector('.arrow')); }
    __click([...document.querySelectorAll('.lock .button')][0]); await __wait(1500); return secret + ' ' + __won(); })()`,
  'c1-labyrinthe': `(async () => {
    const ball = document.querySelector('#scene circle[fill="url(#marble)"]');
    const x0 = Number(ball.getAttribute('cx'));
    const svg = document.getElementById('scene'); const r = svg.getBoundingClientRect();
    __pointer(svg, 'pointerdown', { x: r.right - 10, y: r.top + r.height / 2 }); await __wait(700);
    __pointer(svg, 'pointerup', { x: r.right - 10, y: r.top + r.height / 2 });
    return 'bille déplacée de ' + Math.round(Number(ball.getAttribute('cx')) - x0); })()`,
  'c1-nuage': `(async () => {
    const cloud = document.querySelector('.cloud'); const c = __center(cloud);
    await __drag(cloud, { x: c.x + 130, y: c.y + 10 }); await __wait(300);
    __click(__tapIn('cx="74"')); await __wait(1500); return __won(); })()`,
  'c1-paves': `(async () => {
    const board = Game.logic.tiles.generate({ width: 4, height: 4, length: 15 }, Game.createRandom(Game.hashText('c1-paves')));
    const cells = document.querySelectorAll('.tile-cell');
    for (const cell of board.path.slice(1)) { __click(cells[cell].querySelector('.tile')); }
    await __wait(1500); return __won(); })()`,
  'c1-chien': `(async () => {
    __click(__tapIn('M118 302')); await __wait(100);
    __click(document.querySelectorAll('.slot')[0]); __click(__tapIn('M142 117')); await __wait(100);
    __click(document.querySelectorAll('.slot')[1]); __click(__tapIn('REX')); await __wait(1300);
    __click(__tapIn('REX')); await __wait(100);
    __click(__tapIn('M220 300')); await __wait(1500); return __won(); })()`,
  'c1-gouttiere': `(async () => {
    const gutter = document.querySelector('.gutter');
    for (let i = 0; i < 6; i++) { __click(gutter); await __wait(60); }
    await __wait(900); __click([...document.querySelectorAll('#scene .tap')].find(g => g.innerHTML.includes('#e2b955'))); await __wait(1900); return __won(); })()`,
  'c1-blasons': `(async () => {
    const shields = [...document.querySelectorAll('#scene .tap')].filter(g => g.querySelector('.symbol'));
    const clicks = [6, 3, 1, 4, 2, 5];
    shields.forEach((s, i) => { for (let k = 0; k < clicks[i]; k++) __click(s); });
    await __wait(1500); return __won(); })()`,
  'c1-hibou': `(async () => {
    const cloud = document.querySelector('.cloud'); const c = __center(cloud);
    await __drag(cloud, { x: c.x + 140, y: c.y + 20 }); await __wait(1200);
    const owlState = document.querySelector('.owl').getAttribute('class');
    const hold = document.querySelector('.hold-button'); const h = __center(hold);
    __pointer(hold, 'pointerdown', h); await __wait(12500); __pointer(hold, 'pointerup', h);
    await __wait(1500); return owlState + ' / ' + __won(); })()`,
  'c2-bocal': `(async () => {
    const jar = document.querySelector('#scene .draggable');
    const sink = __center(__tapIn('#d64541'));
    await __drag(jar, { x: sink.x + 15, y: sink.y + 110 }); await __wait(400);
    __click(__tapIn('#d64541')); await __wait(1300);
    const hit = document.querySelector('#scene circle[r="36"]');
    const c = __center(hit); const radius = 25;
    __pointer(hit, 'pointerdown', { x: c.x + radius, y: c.y });
    for (let i = 1; i <= 80; i++) { const a = -i * Math.PI / 18; __pointer(hit, 'pointermove', { x: c.x + radius * Math.cos(a), y: c.y + radius * Math.sin(a) }); await __wait(10); }
    __pointer(hit, 'pointerup', c);
    await __wait(1500); return __won(); })()`,
  'c2-duel': `(async () => {
    const button = document.querySelector('.hold-button');
    const bowl = document.querySelector('.ladle-bowl');
    const end = Date.now() + 60000;
    while (!__won() && Date.now() < end) {
      if (bowl.classList.contains('glow-white')) { __pointer(button, 'pointerdown', __center(button)); await __wait(150); }
      await __wait(30);
    }
    return document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c2-fromage': `(async () => {
    const word = document.querySelector('.goal-word');
    const plate = __center(__tapIn('rx="34"'));
    __pointer(word, 'pointerdown', __center(word));
    __pointer(document, 'pointermove', plate); await __wait(50);
    __pointer(document, 'pointerup', plate); await __wait(1600);
    __click(__tapIn('r="28"')); await __wait(1500); return __won(); })()`,
  'c2-fourneaux': `(async () => {
    const buttons = [...document.querySelectorAll('.stove-button')];
    const masks = buttons.map(b => Number(b.dataset.mask));
    let state = 0; document.querySelectorAll('.burner').forEach((b, i) => { if (b.classList.contains('on')) state |= 1 << i; });
    let found = -1, count = 0;
    for (let s = 0; s < 64; s++) { let v = 0; for (let i = 0; i < 6; i++) if (s & (1 << i)) v ^= masks[i]; if (v === state) { found = s; count++; } }
    for (let i = 0; i < 6; i++) if (found & (1 << i)) __click(buttons[i]);
    await __wait(1500); return 'solutions ' + count + ' / ' + __won(); })()`,
  'c2-casseroles': `(async () => {
    const pans = [...document.querySelectorAll('#scene .pan')];
    let heard = [];
    const observer = new MutationObserver(records => { for (const r of records) { if (r.target.classList.contains('ringing') && !String(r.oldValue).includes('ringing')) heard.push(pans.indexOf(r.target)); } });
    pans.forEach(p => observer.observe(p, { attributes: true, attributeFilter: ['class'], attributeOldValue: true }));
    __click(document.querySelector('.panel .button'));
    const status = document.querySelector('.duel-status');
    for (let round = 0; round < 5; round++) {
      heard = [];
      while (!/toi|envers/.test(status.textContent)) await __wait(50);
      const sequence = heard.slice();
      const order = /envers/.test(status.textContent) ? sequence.reverse() : sequence;
      for (const index of order) { __click(pans[index]); await __wait(120); }
      await __wait(150);
      if (round < 4) while (/toi|envers/.test(status.textContent)) await __wait(50);
    }
    observer.disconnect(); await __wait(1500); return status.textContent + ' / ' + __won(); })()`,
  'c2-recette': `(async () => {
    const parchment = document.querySelector('#scene .draggable');
    await __drag(parchment, __center(__tapIn('rx="40"'))); await __wait(700);
    const isReadable = !document.querySelector('.recipe').classList.contains('mirrored');
    const [small, big] = document.querySelectorAll('.carafe');
    const pump = __tapIn('M24 150'), bucket = __tapIn('M38 236'), pot = __tapIn('M232 238');
    const steps = [[big, pump], [big, small], [small, bucket], [big, small], [big, pump], [big, small], [big, pot]];
    for (const [a, b] of steps) { __click(a); __click(b); await __wait(60); }
    await __wait(1500); return 'lisible ' + isReadable + ' / ' + __won(); })()`,
  'c2-huile': `(async () => {
    const map = ['#..B...','..#.#O.','...###.','...#...','..#....','.....B#','....#.S']; const N = 7;
    const rocks = [], dirs = { haut: [0, -1], bas: [0, 1], gauche: [-1, 0], droite: [1, 0] };
    let start = 0, goal = 0; const barrels0 = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const ch = map[r][c]; rocks.push(ch === '#'); if (ch === 'B') barrels0.push(r * N + c); if (ch === 'S') start = r * N + c; if (ch === 'O') goal = r * N + c; }
    const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
    function slide(p, bs, d) { const b = bs.slice(); let x = p % N, y = Math.floor(p / N); while (true) { const nx = x + d[0], ny = y + d[1]; if (!inside(nx, ny) || rocks[ny * N + nx]) break; const k = b.indexOf(ny * N + nx); if (k >= 0) { let bx = nx, by = ny; while (true) { const ax = bx + d[0], ay = by + d[1]; if (!inside(ax, ay) || rocks[ay * N + ax] || b.includes(ay * N + ax)) break; bx = ax; by = ay; } b[k] = by * N + bx; break; } x = nx; y = ny; } return { p: y * N + x, b }; }
    const key = (p, b) => p + '|' + b.slice().sort((m, n) => m - n).join(',');
    const seen = new Map([[key(start, barrels0), []]]); const queue = [{ p: start, b: barrels0, path: [] }]; let solution = null;
    for (let i = 0; i < queue.length && !solution; i++) { const s = queue[i]; if (s.p === goal) { solution = s.path; break; } for (const name of Object.keys(dirs)) { const n = slide(s.p, s.b, dirs[name]); const k = key(n.p, n.b); if (seen.has(k)) continue; seen.set(k, 1); queue.push({ p: n.p, b: n.b, path: s.path.concat(name) }); } }
    const pad = { haut: '.pad .up', bas: '.pad .down', gauche: '.pad .left', droite: '.pad .right' };
    for (const name of solution) { __click(document.querySelector(pad[name])); await __wait(480); }
    await __wait(1500); return solution.length + ' glissades / ' + __won(); })()`,
  'c2-faux-fromage': `(async () => {
    const byText = text => [...document.querySelectorAll('.panel .button')].find(b => b.textContent.startsWith(text));
    let hyps = []; for (let c = 1; c <= 12; c++) { hyps.push([c, true]); hyps.push([c, false]); }
    const outcome = (h, L, R) => { const l = L.includes(h[0]), r = R.includes(h[0]); if (!l && !r) return 'equal'; return (l && h[1]) || (r && !h[1]) ? 'left' : 'right'; };
    for (let left = 3; left >= 1; left--) {
      const limit = Math.pow(3, left - 1); let best = null;
      for (let code = 0; code < 531441 && !best; code++) {
        let x = code; const L = [], R = [];
        for (let c = 1; c <= 12; c++) { const d = x % 3; x = Math.floor(x / 3); if (d === 1) L.push(c); if (d === 2) R.push(c); }
        if (L.length === 0 || L.length !== R.length) continue;
        const counts = { left: 0, right: 0, equal: 0 }; for (const h of hyps) counts[outcome(h, L, R)]++;
        if (counts.left <= limit && counts.right <= limit && counts.equal <= limit) best = [L, R];
      }
      const [L, R] = best;
      __click(byText('Tout reposer'));
      const cheeses = document.querySelectorAll('.cheese');
      for (const c of L) __click(cheeses[c - 1]);
      for (const c of R) { __click(cheeses[c - 1]); __click(cheeses[c - 1]); }
      __click(byText('Peser'));
      const text = document.querySelector('.weigh-history').lastChild.textContent;
      const result = text.includes('gauche') ? 'left' : text.includes('droite') ? 'right' : 'equal';
      hyps = hyps.filter(h => outcome(h, L, R) === result);
    }
    if (hyps.length !== 1) return 'reste ' + hyps.length;
    __click(byText('Désigner')); __click(document.querySelectorAll('.cheese')[hyps[0][0] - 1]);
    __click(byText(hyps[0][1] ? 'Il est plus lourd' : 'Il est plus léger'));
    await __wait(1500); return 'n°' + hyps[0][0] + (hyps[0][1] ? ' lourd' : ' léger') + ' / ' + __won(); })()`,
  'c2-lait': `(async () => {
    const svg = document.getElementById('scene'); const r = svg.getBoundingClientRect(); const p = { x: r.left + 50, y: r.top + 50 };
    const milk = [...svg.querySelectorAll('ellipse')].find(e => e.getAttribute('fill') === '#fffdf6');
    __pointer(svg, 'pointerdown', p);
    while (Number(milk.getAttribute('rx')) < 4 + 72 * 0.32) await __wait(16);
    __pointer(svg, 'pointerup', p);
    await __wait(7000); return 'niveau ' + Math.round((Number(milk.getAttribute('rx')) - 4) / 0.32) + ' / ' + __won(); })()`,
  'c2-chef': `(async () => {
    const chef = document.querySelector('.chef');
    const hit = document.querySelector('.key-hit');
    const end = Date.now() + 20000;
    while (!chef.classList.contains('taste') && Date.now() < end) await __wait(40);
    await __wait(200); __click(hit); await __wait(300);
    const spice = name => [...document.querySelectorAll('.spice-button')].find(b => b.textContent === name);
    for (const name of ['Sel', 'Thym', 'Poivre', 'Sel']) __click(spice(name));
    await __wait(1500); return __won(); })()`,

  'c3-noir': `(async () => {
    __click(__tapIn('x="80" y="250"')); await __wait(100);
    __click(document.querySelectorAll('.slot')[0]); __click(__tapIn('candle-flame'));
    await __wait(1600); return __won(); })()`,
  'c3-rangement': `(async () => {
    const CAP = 4;
    const done = s => s === '' || (s.length === CAP && s.split('').every(c => c === s[0]));
    const can = (st, f, t) => f !== t && st[f] !== '' && st[t].length < CAP && (st[t] === '' || st[t].slice(-1) === st[f].slice(-1));
    const mv = (st, f, t) => { const n = st.slice(); n[t] = st[t] + st[f].slice(-1); n[f] = st[f].slice(0, -1); return n; };
    const start = ['BJBR', 'VRBV', 'VBVJ', 'JRJR', ''];
    const seen = new Set([start.join('|')]); const q = [{ st: start, path: [] }]; let sol = null;
    for (let i = 0; i < q.length && !sol; i++) { const { st, path } = q[i]; if (st.every(done)) { sol = path; break; } for (let f = 0; f < 5; f++) for (let t = 0; t < 5; t++) { if (!can(st, f, t)) continue; const n = mv(st, f, t); const k = n.join('|'); if (seen.has(k)) continue; seen.add(k); q.push({ st: n, path: path.concat([[f, t]]) }); } }
    const shelves = document.querySelectorAll('.sort-shelf');
    for (const [f, t] of sol) { __click(shelves[f]); __click(shelves[t]); await __wait(30); }
    await __wait(1500); return sol.length + ' coups / ' + __won(); })()`,
  'c3-vers': `(async () => {
    const poppers = [...document.querySelectorAll('#scene .popper')];
    const worms = poppers.filter(p => !p.querySelector('.mouse'));
    const hits = [...document.querySelectorAll('#scene .tap')].filter(g => g.innerHTML.includes('rx="26"'));
    const end = Date.now() + 60000;
    while (!__won() && Date.now() < end) { worms.forEach((w, k) => { if (w.classList.contains('up')) __click(hits[k]); }); await __wait(120); }
    return document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c3-cavaliers': `(async () => {
    const J = { 0: [5, 7], 1: [6, 8], 2: [3, 7], 3: [2, 8], 4: [], 5: [0, 6], 6: [1, 5], 7: [0, 2], 8: [1, 3] };
    const start = 'w.w...b.b', goal = 'b.b...w.w';
    const seen = new Map([[start, null]]); const q = [start];
    for (let i = 0; i < q.length; i++) { const s = q[i]; if (s === goal) break; for (let c = 0; c < 9; c++) { if (s[c] === '.') continue; for (const t of J[c]) { if (s[t] !== '.') continue; const a = s.split(''); a[t] = a[c]; a[c] = '.'; const k = a.join(''); if (seen.has(k)) continue; seen.set(k, [s, c, t]); q.push(k); } } }
    const path = []; let cur = goal; while (seen.get(cur)) { const [prev, c, t] = seen.get(cur); path.unshift([c, t]); cur = prev; }
    const cells = document.querySelectorAll('.knight-cell');
    for (const [c, t] of path) { __click(cells[c]); __click(cells[t]); await __wait(30); }
    await __wait(1600); return path.length + ' sauts / ' + __won(); })()`,
  'c3-plume': `(async () => {
    const rug = document.querySelector('#scene .draggable'); const r = __center(rug);
    await __drag(rug, { x: r.x + 10, y: r.y - 160 }); await __wait(300);
    __click(__tapIn('#1d1d26')); await __wait(100);
    __click(document.querySelectorAll('.slot')[0]);
    const book = document.querySelector('.grimoire'); const b = __center(book);
    __pointer(book, 'pointerdown', b);
    for (let i = 0; i < 12; i++) { __pointer(book, 'pointermove', { x: b.x + (i % 2 ? -25 : 25), y: b.y }); await __wait(40); }
    __pointer(book, 'pointerup', b);
    await __wait(1600); return __won(); })()`,
  'c3-bustes': `(async () => {
    const names = ['Grimoire', 'Virgule', 'Index', 'Parchemin', 'Reliure'];
    const nums = ['I', 'II', 'III', 'IV', 'V'];
    function atom(t) {
      t = t.trim(); let m;
      if ((m = t.match(/^(\\w+) ment$/i)) && names.includes(m[1])) return w => !w.h[names.indexOf(m[1])];
      if ((m = t.match(/^(\\w+) dit la vérité$/i))) return w => w.h[names.indexOf(m[1])];
      if ((m = t.match(/^la clé n’est pas dans le livre (\\w+)$/i))) return w => w.k !== nums.indexOf(m[1]);
      if ((m = t.match(/^la clé est dans le livre (\\w+)$/i))) return w => w.k === nums.indexOf(m[1]);
      if ((m = t.match(/^(\\w+) et (\\w+) sont pareils$/i))) return w => w.h[names.indexOf(m[1])] === w.h[names.indexOf(m[2])];
      if (/^un seul d’entre nous ment$/i.test(t)) return w => w.h.filter(x => !x).length === 1;
      if ((m = t.match(/^exactement (deux|trois) d’entre nous mentent$/i))) { const n = m[1] === 'deux' ? 2 : 3; return w => w.h.filter(x => !x).length === n; }
      throw new Error('phrase inconnue: ' + t);
    }
    const texts = [...document.querySelectorAll('.clue-text')].map(e => e.textContent.replace(/^« /, '').replace(/\\. »$/, ''));
    const fns = texts.map(t => { if (t.includes(', ou ')) { const [a, b] = t.split(', ou ').map(atom); return w => a(w) || b(w); } if (t.includes(', et ')) { const [a, b] = t.split(', et ').map(atom); return w => a(w) && b(w); } return atom(t); });
    const sols = [];
    for (let m = 0; m < 32; m++) { const h = [0, 1, 2, 3, 4].map(i => Boolean(m >> i & 1)); for (let k = 0; k < 5; k++) { const w = { h, k }; if (fns.every((f, i) => f(w) === h[i])) sols.push(k); } }
    const books = [...document.querySelectorAll('#scene .tap')].filter(g => /font-size="14"/.test(g.innerHTML));
    __click(books[sols[0]]); await __wait(1600);
    return 'solutions ' + sols.length + ' / ' + texts[0] + ' / ' + __won(); })()`,
  'c3-pile': `(async () => {
    const stack = document.querySelector('.book-stack');
    const [left, right] = document.querySelectorAll('.hold-button');
    const angleNow = () => { const m = /rotate\\(([-0-9.e]+)deg\\)/.exec(stack.style.transform); return m ? Number(m[1]) * Math.PI / 180 : 0; };
    let previous = angleNow(); let pressed = null; const end = Date.now() + 30000; let falls = 0;
    while (!__won() && Date.now() < end) {
      await __wait(16);
      const a = angleNow(); const rate = (a - previous) / 0.016; previous = a;
      if (Math.abs(a) > 0.5) { falls++; await __wait(1400); previous = angleNow(); continue; }
      const u = a * 3 + rate * 0.9;
      const want = u > 0.02 ? left : u < -0.02 ? right : null;
      if (want !== pressed) { if (pressed) __pointer(pressed, 'pointerup', __center(pressed)); if (want) __pointer(want, 'pointerdown', __center(want)); pressed = want; }
    }
    if (pressed) __pointer(pressed, 'pointerup', __center(pressed));
    await __wait(1500); return 'chutes ' + falls + ' / ' + __won(); })()`,
  'c3-taquin': `(async () => {
    const tiles = [...document.querySelectorAll('.taquin-tile')];
    const board = new Array(9).fill(8);
    tiles.forEach((t, id) => { const m = /translate\\(([-0-9.]+)px, ([-0-9.]+)px\\)/.exec(t.style.transform); const col = Math.round((Number(m[1]) - 24) / 84), row = Math.round((Number(m[2]) - 14) / 84); board[row * 3 + col] = id; });
    const nb = c => { const l = []; const r = Math.floor(c / 3), k = c % 3; if (r > 0) l.push(c - 3); if (r < 2) l.push(c + 3); if (k > 0) l.push(c - 1); if (k < 2) l.push(c + 1); return l; };
    const start = board.join(''), goal = '012345678';
    const prev = new Map([[start, null]]); const q = [start];
    for (let i = 0; i < q.length; i++) { const s = q[i]; if (s === goal) break; const b = s.indexOf('8'); for (const c of nb(b)) { const a = s.split(''); const tile = a[c]; a[b] = tile; a[c] = '8'; const k = a.join(''); if (prev.has(k)) continue; prev.set(k, [s, Number(tile)]); q.push(k); } }
    const path = []; let cur = goal; while (prev.get(cur)) { const [p, tile] = prev.get(cur); path.unshift(tile); cur = p; }
    for (const id of path) { __click(tiles[id]); await __wait(20); }
    await __wait(1600); return path.length + ' glissements / ' + __won(); })()`,
  'c3-memoire': `(async () => {
    const cards = [...document.querySelectorAll('.memory-card')];
    const groups = {}; cards.forEach((c, i) => { (groups[c.innerHTML] = groups[c.innerHTML] || []).push(i); });
    for (const key of Object.keys(groups)) { const [a, b] = groups[key]; __click(cards[a]); __click(cards[b]); await __wait(40); }
    await __wait(1600); return Object.keys(groups).length + ' paires / ' + __won(); })()`,
  'c3-corbeau': `(async () => {
    const objects = document.querySelectorAll('#scene .library-object');
    __click(objects[0]); await __wait(200);
    const oilAfterWrong = document.querySelector('.progress.oil .progress-fill').style.width;
    for (const index of [5, 1, 8]) { __click(objects[index]); await __wait(300); }
    await __wait(1600); return 'huile après une erreur ' + oilAfterWrong + ' / ' + __won(); })()`,
};

const port = 9334;
const edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + outDir + '/profile', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let targets = null;
for (let i = 0; i < 120 && !targets; i += 1) {
  await sleep(250);
  try { targets = await (await fetch('http://127.0.0.1:' + port + '/json')).json(); } catch (error) { /* attente */ }
}
const socket = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(resolve => socket.addEventListener('open', resolve));
let nextId = 1;
const pending = new Map();
const errors = [];
socket.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
});
const send = (method, params) => { const id = nextId++; socket.send(JSON.stringify({ id, method, params: params || {} })); return new Promise(r => pending.set(id, r)); };

// Attend que le jeu ait démarré (engine.js a dessiné Scotty sur l'accueil), au plus 15 secondes.
const waitForGame = async () => {
  for (let i = 0; i < 150; i += 1) {
    const answer = await send('Runtime.evaluate', { expression: "!!document.getElementById('home-cat') && document.getElementById('home-cat').childElementCount > 0", returnByValue: true });
    if (answer.result?.result?.value === true) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
};
await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

const baseUrl = indexPath.startsWith('http') ? indexPath : pathToFileURL(indexPath).href;
const only = process.argv[5] ? process.argv[5].split(',') : Object.keys(tests);
for (const roomId of only) {
  errors.length = 0;
  await send('Page.navigate', { url: 'about:blank' });
  await sleep(150);
  await send('Page.navigate', { url: baseUrl + '?dev#' + roomId });
  await waitForGame();
  await sleep(1000);
  await send('Runtime.evaluate', { expression: helpers });
  const result = await send('Runtime.evaluate', { expression: tests[roomId], awaitPromise: true, returnByValue: true });
  const value = result.result?.result?.value ?? result.result?.exceptionDetails?.exception?.description;
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(outDir + '/' + roomId + '.png', Buffer.from(shot.result.data, 'base64'));
  console.log(roomId.padEnd(16), '->', value, errors.length ? ' ERREURS: ' + errors.join(' | ') : '');
}
socket.close();
edge.kill();
process.exit(0);
