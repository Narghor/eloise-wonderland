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
  'c4-toile': `(async () => {
    const leaf = document.querySelector('.c4-big-leaf'); const c = __center(leaf);
    await __drag(leaf, { x: c.x + 120, y: c.y - 60 }); await __wait(200);
    __click(document.querySelector('.c4-valve')); await __wait(1500);
    const early = document.querySelector('.c4-spray').getAttribute('class');
    await __wait(1600);
    __click(document.querySelector('.lumignon')); await __wait(2200); return early + ' / ' + __won(); })()`,
  'c4-tuyaux': `(async () => {
    const tiles = [...document.querySelectorAll('#scene .pipe-tile')];
    const N = 1, E = 2, S = 4, W = 8;
    const rot = (o, t) => { let r = o; for (let i = 0; i < ((t % 4) + 4) % 4; i++) r = ((r << 1) | (r >> 3)) & 15; return r; };
    const info = tiles.map(tile => {
      let base = 0;
      for (const r of tile.querySelectorAll('.pipe-turn rect[fill="url(#c4-copper)"]')) {
        const x = Number(r.getAttribute('x')), y = Number(r.getAttribute('y')), w = Number(r.getAttribute('width'));
        if (w === 24) base |= x === 0 ? E : W; else base |= y === 0 ? S : N;
      }
      const m = /rotate\\((-?\\d+)deg\\)/.exec(tile.querySelector('.pipe-turn').style.transform);
      return { base, turns: Number(m[1]) / 90 };
    });
    const steps = [[N, 0, -1, S], [E, 1, 0, W], [S, 0, 1, N], [W, -1, 0, E]];
    const chosen = new Map();
    function dfs(cell, entry, visited) {
      for (let r = 0; r < 4; r++) {
        const o = rot(info[cell].base, r);
        if ((o & entry) === 0) continue;
        chosen.set(cell, r);
        for (const [bit, dx, dy, opp] of steps) {
          if (bit === entry || (o & bit) === 0) continue;
          if (cell === 24 && bit === E) return true;
          const x = cell % 5 + dx, y = Math.floor(cell / 5) + dy;
          if (x < 0 || y < 0 || x > 4 || y > 4) continue;
          const next = y * 5 + x;
          if (visited.has(next)) continue;
          visited.add(next);
          if (dfs(next, opp, visited)) return true;
          visited.delete(next);
        }
        chosen.delete(cell);
      }
      return false;
    }
    const found = dfs(0, W, new Set([0]));
    let clicks = 0;
    for (const [cell, r] of chosen) {
      const need = ((r - info[cell].turns) % 4 + 4) % 4;
      for (let k = 0; k < need; k++) { if (__won()) break; __click(tiles[cell]); clicks++; await __wait(30); }
    }
    await __wait(2000); return 'chemin ' + found + ', ' + clicks + ' clics / ' + __won(); })()`,
  'c4-gouttes': `(async () => {
    const svg = document.getElementById('scene');
    const toClient = x => { const p = svg.createSVGPoint(); p.x = x; p.y = 200; const q = p.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; };
    const move = x => { const p = toClient(x); svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: p.x, clientY: p.y, pointerId: 1, pointerType: 'mouse' })); };
    const pos = el => { const m = /translate\\(([-0-9.]+) ([-0-9.]+)\\)/.exec(el.getAttribute('transform') || ''); return m ? { x: Number(m[1]), y: Number(m[2]) } : null; };
    const end = Date.now() + 90000;
    while (!__won() && Date.now() < end) {
      await __wait(16);
      const drops = [...document.querySelectorAll('.c4-drop')].map(el => ({ p: pos(el), bad: el.classList.contains('fertilizer') })).filter(d => d.p && d.p.y < 298);
      const good = drops.filter(d => !d.bad).sort((a, b) => b.p.y - a.p.y);
      if (good.length === 0) continue;
      let x = good[0].p.x;
      for (const bad of drops.filter(d => d.bad && d.p.y > 230)) { if (Math.abs(bad.p.x - x) < 30) x = bad.p.x > x ? bad.p.x - 32 : bad.p.x + 32; }
      move(Math.max(24, Math.min(276, x)));
    }
    await __wait(1800); return document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c4-nenuphars': `(async () => {
    const map = ['.o.o.o', 'oo.o..', 'o.o...', '.ooo..', '..o.o.', 'S..o..'];
    const cells = []; let cur = 0;
    map.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') cells.push(r * 6 + c); if (ch === 'S') cur = r * 6 + c; }));
    const pads = new Set(cells); const lilies = [...document.querySelectorAll('#scene .lily')];
    const dirs = { H: [0, -1], B: [0, 1], G: [-1, 0], D: [1, 0] };
    for (const letter of 'HHDDBBHDGBDHBD') {
      const [dx, dy] = dirs[letter]; let x = cur % 6, y = Math.floor(cur / 6), target = -1;
      while (true) { x += dx; y += dy; if (x < 0 || y < 0 || x > 5 || y > 5) break; if (pads.has(y * 6 + x) && y * 6 + x !== cur) { target = y * 6 + x; break; } }
      if (target < 0) return 'saut impossible ' + letter;
      __click(lilies[cells.indexOf(target)]); pads.delete(cur); cur = target; await __wait(450);
    }
    await __wait(2000); return document.querySelector('.stats').textContent + ' / ' + __won(); })()`,
  'c4-papillon': `(async () => {
    __click(document.querySelector('.c4-butterfly')); document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await __wait(12500); return __won(); })()`,
  'c4-barque': `(async () => {
    const svg = document.getElementById('scene');
    const lanes = [90, 150, 210];
    const toClient = x => { const p = svg.createSVGPoint(); p.x = x; p.y = 250; const q = p.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; };
    const ty = el => { const m = /translate\\(0 ([-0-9.]+)\\)/.exec(el.getAttribute('transform') || ''); return m ? Number(m[1]) : null; };
    const boatX = () => Number(/translate\\(([-0-9.]+)/.exec(document.querySelector('.c4-boat').getAttribute('transform'))[1]);
    let p = toClient(150); svg.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: p.x, clientY: p.y, pointerId: 1 }));
    const end = Date.now() + 45000; let maxHits = 0;
    while (!__won() && Date.now() < end) {
      await __wait(16);
      const rows = [...document.querySelectorAll('.canal-row')].map(el => ({ y: ty(el), free: el.dataset.free.split(',').map(Number) })).filter(r => r.y !== null && r.y < 300 && r.y > -200);
      if (rows.length === 0) continue;
      rows.sort((a, b) => b.y - a.y);
      const bx = boatX();
      const lane = rows[0].free.map(i => lanes[i]).sort((a, b) => Math.abs(a - bx) - Math.abs(b - bx))[0];
      p = toClient(lane); svg.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: p.x, clientY: p.y, pointerId: 1 }));
    }
    svg.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
    await __wait(1800); return document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c4-pots': `(async () => {
    const map = ['.o..#..', '..#.P..', '.S..P..', '..o.#..', '#.#.#P.', '....#.o', '.#.....'];
    const walls = [], goals = [], pots0 = []; let start = 0;
    map.forEach((row, r) => [...row].forEach((ch, c) => { const i = r * 7 + c; walls.push(ch === '#'); if (ch === 'P') pots0.push(i); if (ch === 'o') goals.push(i); if (ch === 'S') start = i; }));
    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const step = (pl, pots, d) => { const [dx, dy] = dirs[d]; const x = pl % 7 + dx, y = Math.floor(pl / 7) + dy; if (x < 0 || y < 0 || x > 6 || y > 6) return null; const c = y * 7 + x; if (walls[c]) return null; const k = pots.indexOf(c); if (k < 0) return [c, pots]; const px = x + dx, py = y + dy; if (px < 0 || py < 0 || px > 6 || py > 6) return null; const pc = py * 7 + px; if (walls[pc] || pots.includes(pc)) return null; const np = pots.slice(); np[k] = pc; return [c, np]; };
    const key = (pl, pots) => pl + '|' + pots.slice().sort((a, b) => a - b).join(',');
    const prev = new Map([[key(start, pots0), null]]); const q = [[start, pots0]]; let goalKey = null;
    for (let i = 0; i < q.length; i++) { const [pl, pots] = q[i]; const k = key(pl, pots); if (pots.every(p => goals.includes(p))) { goalKey = k; break; } for (const d of Object.keys(dirs)) { const n = step(pl, pots, d); if (!n) continue; const nk = key(n[0], n[1]); if (prev.has(nk)) continue; prev.set(nk, [k, d]); q.push(n); } }
    const path = []; let cur = goalKey; while (prev.get(cur)) { const [pk, d] = prev.get(cur); path.unshift(d); cur = pk; }
    for (const d of path) { __click(document.querySelector('.pad .' + d)); await __wait(25); }
    await __wait(2000); return path.length + ' pas / ' + __won(); })()`,
  'c4-graines': `(async () => {
    const [left, right] = document.querySelectorAll('.hold-button');
    const sent = new WeakSet(); const end = Date.now() + 90000;
    while (!__won() && Date.now() < end) {
      await __wait(40);
      const seed = [...document.querySelectorAll('.c4-seed')].find(el => !sent.has(el) && el.style.transition === '');
      if (!seed) continue;
      if (seed.dataset.kind === 'gland') continue;
      sent.add(seed); __click(seed.dataset.kind === 'tournesol' ? left : right);
    }
    await __wait(1800); return document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c4-reflet': `(async () => {
    __click(__tapIn('cx="82" cy="292"')); await __wait(2000);
    const wheels = document.querySelectorAll('.wheel'); const code = '2585';
    for (let p = 0; p < 4; p++) { for (let k = 0; k < Number(code[p]); k++) __click(wheels[p].querySelector('.arrow')); }
    __click(document.querySelector('.lock .button')); await __wait(2000); return __won(); })()`,
  'c4-gourmande': `(async () => {
    const tiles = document.querySelectorAll('#scene .pipe-tile');
    __click(tiles[0]); await __wait(100); __click(tiles[2]); await __wait(1800);
    const svg = document.getElementById('scene'); const foods = ['fraise', 'mouche', 'champignon'];
    const heads = [...document.querySelectorAll('.gourmande-head')];
    const end = Date.now() + 60000; let feeds = 0;
    while (svg.dataset.phase === 'repas' && Date.now() < end) {
      await __wait(60);
      const open = heads.findIndex(h => h.classList.contains('open'));
      if (open < 0) continue;
      __click(document.querySelector('.c4-food[data-food="' + foods[open] + '"]')); feeds++; await __wait(120);
    }
    const phase = svg.dataset.phase;
    await __wait(7500); return phase + ', ' + feeds + ' repas / ' + __won(); })()`,
};

// Port de Edge : EDGE_PORT pour lancer deux tests en même temps.
const port = Number(process.env.EDGE_PORT) || 9441;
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
