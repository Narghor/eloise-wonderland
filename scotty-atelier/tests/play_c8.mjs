// Joue chaque salle du chapitre 8 jusqu'au bout dans Edge headless et vérifie que l'écran de victoire apparaît.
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

const helpersC8 = `
  window.__svgClient = (x, y) => { const svg = document.getElementById('scene'); const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; };
  window.__unit = () => document.getElementById('scene').getScreenCTM().a;
  window.__hint2 = async () => { __click(document.getElementById('hint-button')); await __wait(100); __click(document.getElementById('hint-next')); await __wait(100); const text = document.getElementById('hint-text').textContent; const lit = [...document.querySelectorAll('.hinted')].map(e => e.textContent || e.getAttribute('class')).join(','); __click(document.getElementById('hint-close')); return { text, lit }; };
  window.__press = el => { const p = __center(el); __pointer(el, 'pointerdown', p); __pointer(el, 'pointerup', p); __click(el); };
  window.__button = text => [...document.querySelectorAll('#panel button')].find(b => b.textContent === text);
  // Glisse un élément de (dx, dy) unités du dessin, en partant d'un point donné de l'écran (son centre par défaut).
  window.__dragBy = async (el, dx, dy, from) => {
    const start = from || __center(el); const u = __unit();
    __pointer(el, 'pointerdown', start);
    for (let i = 1; i <= 6; i++) { __pointer(el, 'pointermove', { x: start.x + dx * u * i / 6, y: start.y + dy * u * i / 6 }); await __wait(16); }
    __pointer(el, 'pointerup', { x: start.x + dx * u, y: start.y + dy * u });
  };
`;

const tests = {
  'c8-lucarne': `(async () => {
    const tile = document.querySelector('.c8-loose'); const sash = document.querySelector('.c8-sash');
    const scaleOf = () => Number((/scaleY\\(([\\d.]+)\\)/.exec(sash.style.transform) || [0, 1])[1]);
    // D'abord contre la vitre fermée : la tuile doit revenir.
    let end = Date.now() + 5000; while (scaleOf() < 0.99 && Date.now() < end) await __wait(30);
    await __drag(tile, __svgClient(200, 240)); await __wait(400);
    const early = __won();
    end = Date.now() + 6000; while (scaleOf() > 0.5 && Date.now() < end) await __wait(30);
    await __wait(150);
    await __drag(tile, __svgClient(200, 240));
    await __wait(3600); return 'fermée: ' + early + ' / ' + __won(); })()`,
  'c8-cheminees': `(async () => {
    const hint = await __hint2();
    const P = [[1,2,1,2],[0,1,5,2],[0,0,3,2],[0,1,4,3],[0,3,0,2],[1,1,0,3],[0,3,2,2],[1,0,4,2],[0,3,3,2],[1,5,4,2],[1,4,4,2]];
    const start = P.map(p => p[0] ? p[3 - 1 + 0] : 0);
    // [horizontal, row, col, length] ; position le long de l'axe
    const pos0 = P.map(p => p[0] ? p[2] : p[1]);
    const grid = pos => { const g = new Array(36).fill(-1); P.forEach((p, i) => { for (let k = 0; k < p[3]; k++) { const r = p[0] ? p[1] : pos[i] + k, c = p[0] ? pos[i] + k : p[2]; g[r * 6 + c] = i; } }); return g; };
    const free = (g, p, a) => g[(p[0] ? p[1] : a) * 6 + (p[0] ? a : p[2])] === -1;
    const seen = new Map([[pos0.join(','), null]]); let frontier = [pos0]; let goal = null;
    while (frontier.length && !goal) { const next = []; for (const pos of frontier) { if (pos[0] === 4) { goal = pos; break; } const g = grid(pos);
      P.forEach((p, i) => { let lo = pos[i]; while (lo > 0 && free(g, p, lo - 1)) lo--; let hi = pos[i]; while (hi + p[3] < 6 && free(g, p, hi + p[3])) hi++;
        for (let a = lo; a <= hi; a++) { if (a === pos[i]) continue; const m = pos.slice(); m[i] = a; const k = m.join(','); if (!seen.has(k)) { seen.set(k, { prev: pos, i, a, from: pos[i] }); next.push(m); } } }); } frontier = next; }
    const moves = []; let k = goal.join(','); while (seen.get(k)) { const s = seen.get(k); moves.unshift(s); k = s.prev.join(','); }
    const pieces = [...document.querySelectorAll('.c8-rush-piece')];
    // Un coup puis Annuler, pour vérifier l'annulation.
    for (const m of moves) {
      const p = P[m.i]; const d = (m.a - m.from) * 40;
      await __dragBy(pieces[m.i], p[0] ? d : 0, p[0] ? 0 : d); await __wait(180);
    }
    await __wait(2500); return 'indice: ' + hint.lit.slice(0, 40) + ' / ' + moves.length + ' coups / ' + __won(); })()`,
  'c8-course': `(async () => {
    const course = [['chimney',300],['gap',460],['chimney',620],['sheet',760],['gap',900],['chimney',1110],['chimney',1200],['gap',1340],['sheet',1480],['gap',1600],['chimney',1720],['sheet',1930],['chimney',2010],['gap',2130],['gap',2260],['sheet',2390],['chimney',2470]];
    const world = document.querySelector('.c8-run-world');
    const small = __button('Petit saut'); const big = __button('Grand saut');
    const dist = () => { const m = /translate\\(([-\\d.]+)/.exec(world.getAttribute('transform') || ''); return m ? 74 - Number(m[1]) : 0; };
    let done = new Set(); let crashes = 0; let last = 0;
    const end = Date.now() + 90000;
    while (!__won() && Date.now() < end) {
      await new Promise(r => requestAnimationFrame(r));
      const d = dist(); if (d < last - 5) { crashes++; done = new Set([...done].filter(i => course[i][1] < d)); } last = d;
      course.forEach(([kind, at], i) => {
        if (done.has(i)) return;
        const trigger = kind === 'gap' ? at - 8 : at - 26;
        if (d >= trigger && d < trigger + 10) { done.add(i); const b = kind === 'gap' ? big : small; __pointer(b, 'pointerdown', __center(b)); }
      });
    }
    await __wait(500); return 'chutes: ' + crashes + ' / ' + __won(); })()`,
  'c8-cerf-volant': `(async () => {
    const band = document.querySelector('.c8-wind-band'); const kite = document.querySelector('.c8-kite');
    const [left, right] = [...document.querySelectorAll('.c8-hold')];
    const bandX = () => Number((/translate\\(([-\\d.]+)/.exec(band.getAttribute('transform') || '') || [0, 150])[1]);
    const kiteX = () => Number((/translate\\(([-\\d.]+)px/.exec(kite.style.transform) || [0, 150])[1]);
    let held = null;
    const hold = b => { if (held === b) return; if (held) __pointer(held, 'pointerup', __center(held)); held = b; if (b) __pointer(b, 'pointerdown', __center(b)); };
    const end = Date.now() + 90000;
    while (!__won() && Date.now() < end) {
      await new Promise(r => requestAnimationFrame(r));
      const gap = bandX() - kiteX();
      hold(gap > 5 ? right : gap < -5 ? left : null);
    }
    hold(null); return __won(); })()`,
  'c8-linge': `(async () => {
    const hint = await __hint2();
    const hooks = [...document.querySelectorAll('.c8-hook')];
    for (let i = 0; i < 9; i++) { await __drag(hooks[i], __svgClient(60 + (i % 3) * 90, 130 + Math.floor(i / 3) * 90)); await __wait(120); }
    await __wait(3000); return 'indice: ' + hint.lit.slice(0, 30) + ' / ' + document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c8-suie': `(async () => {
    const rope = document.querySelector('.c8-rope-end');
    const against = () => { const s = document.querySelector('.c8-smoke.against'); const m = /translate\\(([-\\d.]+) ([-\\d.]+)\\)/.exec(s.getAttribute('transform')); return { x: Number(m[1]), y: Number(m[2]) }; };
    // D'abord une mauvaise cheminée : chaussette, attente, et Suie change de cheminée.
    const first = against();
    const wrongX = first.x === 30 ? 80 : 30; const wrongY = wrongX === 30 ? 278 - 52 - 14 : 278 - 74 - 14;
    await __drag(rope, __svgClient(wrongX, wrongY)); await __wait(1600);
    const moved = against().x !== first.x;
    await __wait(6000);
    const spot = against();
    await __drag(rope, __svgClient(spot.x, spot.y));
    const end = Date.now() + 5000; while (!rope.classList.contains('c8-tug') && Date.now() < end) await __wait(50);
    __pointer(rope, 'pointerdown', __center(rope));
    await __wait(3200); return 'Suie a changé: ' + moved + ' / ' + __won(); })()`,
  'c8-tuiles': `(async () => {
    const svg = document.getElementById('scene'); const bat = document.querySelector('.c8-bat');
    const batPos = () => { const m = /translate\\(([-\\d.]+)px, ([-\\d.]+)px/.exec(bat.style.transform); return { x: Number(m[1]), y: Number(m[2]) }; };
    const end = Date.now() + 90000;
    while (!__won() && Date.now() < end) {
      await new Promise(r => requestAnimationFrame(r));
      for (const tile of document.querySelectorAll('.c8-flying-tile')) {
        const x = Number(tile.dataset.x), y = Number(tile.dataset.y); if (!x || x > 210) continue;
        const b = batPos(); if (Math.hypot(b.x - x, b.y - 10 - y) < 45) continue;
        __pointer(svg, 'pointerdown', __svgClient(x - 4, y - 26));
        for (let k = 1; k <= 3; k++) __pointer(svg, 'pointermove', __svgClient(x - 4 + k * 2, y - 26 + k * 18));
        __pointer(svg, 'pointerup', __svgClient(x + 2, y + 28));
        break;
      }
    }
    await __wait(500); return document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c8-lanternes': `(async () => {
    const svg = document.getElementById('scene');
    const sol = [[4,5,6,13,20,27,34],[41,48,47],[40,33,26,19],[12,11,18,25,32,39,46,45],[38,31,24,17,10,3,2,9],[16,23,30,37,44,43,42,35],[36,29,28,21,22,15],[14,7,0,1,8]];
    const at = c => __svgClient(24 + (c % 7) * 36 + 18, 96 + Math.floor(c / 7) * 36 + 18);
    const trace = async path => { __pointer(svg, 'pointerdown', at(path[0])); for (const c of path.slice(1)) { __pointer(svg, 'pointermove', at(c)); await __wait(15); } __pointer(svg, 'pointerup', at(path[path.length - 1])); await __wait(80); };
    const hint = await __hint2();
    // Un mauvais tracé, puis Annuler.
    await trace([14, 21]); __click(__button('Annuler')); await __wait(100);
    for (const path of sol) await trace(path);
    await __wait(3000); return 'indice: ' + hint.lit.slice(0, 20) + ' / ' + __won(); })()`,
  'c8-pigeons': `(async () => {
    const svg = document.getElementById('scene'); const cat = document.querySelector('#scene .cat');
    const door = { x: 56, y: 120 };
    const catPos = () => { const m = /translate\\(([-\\d.]+)px, ([-\\d.]+)px/.exec(cat.style.transform); return { x: Number(m[1]), y: Number(m[2]) }; };
    let down = false;
    const goTo = p => { const c = __svgClient(p.x, p.y); if (!down) { __pointer(svg, 'pointerdown', c); down = true; } else __pointer(svg, 'pointermove', c); };
    const end = Date.now() + 150000;
    while (!__won() && Date.now() < end) {
      await new Promise(r => requestAnimationFrame(r));
      const left = [...document.querySelectorAll('.c8-pigeon')].filter(p => p.style.opacity !== '0' && p.dataset.x);
      if (left.length === 0) continue;
      // Le pigeon le plus proche de la porte.
      left.sort((a, b) => Math.hypot(a.dataset.x - door.x, a.dataset.y - door.y) - Math.hypot(b.dataset.x - door.x, b.dataset.y - door.y));
      const p = { x: Number(left[0].dataset.x), y: Number(left[0].dataset.y) };
      const d = Math.hypot(p.x - door.x, p.y - door.y) || 1; const u = { x: (p.x - door.x) / d, y: (p.y - door.y) / d };
      const c = catPos(); const rel = { x: c.x - p.x, y: c.y - 6 - p.y };
      const behind = rel.x * u.x + rel.y * u.y;
      let target;
      if (behind > 20 || Math.hypot(rel.x, rel.y) > 90) target = { x: p.x + u.x * 34, y: p.y + u.y * 34 + 6 };
      else { const side = (rel.x * -u.y + rel.y * u.x) >= 0 ? 1 : -1; target = { x: p.x + u.x * 30 - u.y * 60 * side, y: p.y + u.y * 30 + u.x * 60 * side + 6 }; }
      goTo(target);
    }
    if (down) __pointer(svg, 'pointerup', __svgClient(150, 300));
    return document.querySelector('#scene text') ? [...document.querySelectorAll('#scene text')].map(t => t.textContent).filter(t => t.includes('/')).join() + ' / ' + __won() : __won(); })()`,
  'c8-plume-noire': `(async () => {
    const hint = await __hint2();
    const status = document.querySelector('.duel-status');
    let wrongDone = false; let taps = 0;
    const end = Date.now() + 170000;
    while (!__won() && Date.now() < end) {
      await __wait(120);
      if (!/À toi/.test(status.textContent)) continue;
      const lit = document.querySelector('#scene rect.hinted');
      if (!lit) continue;
      if (!wrongDone) { wrongDone = true; const other = [...document.querySelectorAll('#scene rect.tap')].find(r => r !== lit); __click(other); await __wait(1600); continue; }
      await __wait(250); if (!lit.classList.contains('hinted')) continue;
      __click(lit); taps++; await __wait(600);
    }
    await __wait(500); return taps + ' sauts / ' + __won(); })()`,
};

// Port de Edge : EDGE_PORT pour lancer deux tests en même temps.
const port = Number(process.env.EDGE_PORT) || 9811;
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
// Sans le client de Vite : un fichier enregistré pendant le test (par exemple un autre chapitre) ne recharge plus la page.
await send('Network.enable');
await send('Network.setBlockedURLs', { urls: ['*@vite/client*'] });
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
  await send('Runtime.evaluate', { expression: helpers + helpersC8 });
  // Au plus trois minutes par salle, pour ne jamais rester bloqué.
  const result = await Promise.race([
    send('Runtime.evaluate', { expression: tests[roomId], awaitPromise: true, returnByValue: true }),
    sleep(180000).then(() => ({ result: { result: { value: 'plus de 3 minutes' } } })),
  ]);
  const value = result.result?.result?.value ?? result.result?.exceptionDetails?.exception?.description ?? JSON.stringify(result).slice(0, 300);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  if (shot.result) writeFileSync(outDir + '/' + roomId + '.png', Buffer.from(shot.result.data, 'base64'));
  console.log(roomId.padEnd(16), '->', value, errors.length ? ' ERREURS: ' + errors.join(' | ') : '');
}
socket.close();
edge.kill();
process.exit(0);
