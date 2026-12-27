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


const helpersC5 = `
  window.__svgClient = (x, y) => { const svg = document.getElementById('scene'); const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; };
  window.__hint2 = async () => { __click(document.getElementById('hint-button')); await __wait(100); __click(document.getElementById('hint-next')); await __wait(100); const text = document.getElementById('hint-text').textContent; const lit = [...document.querySelectorAll('.hinted')].map(e => e.textContent || e.getAttribute('class')).join(','); __click(document.getElementById('hint-close')); return { text, lit }; };
`;
const tests = {
  'c5-torches': `(async () => {
    const svg = document.getElementById('scene');
    const legs = [[214, 234], [150, 190], [262, 108], [150, 190], [36, 146]];
    let from = [150, 290];
    for (const leg of legs) {
      __pointer(svg, 'pointerdown', __svgClient(leg[0], leg[1]));
      await __wait(Math.hypot(leg[0] - from[0], leg[1] - from[1]) / 75 * 1000 + 500);
      from = leg;
    }
    await __wait(2500); return __won(); })()`,
  'c5-crochet': `(async () => {
    const button = document.querySelector('.hold-button');
    const tolerances = [6.5, 6, 5.5, 5, 4.5];
    const end = Date.now() + 40000; let misses = 0;
    while (!__won() && Date.now() < end) {
      await new Promise(r => requestAnimationFrame(r));
      const active = document.querySelector('.c5-pin.active .c5-key-pin');
      if (!active) continue;
      const index = [...document.querySelectorAll('.c5-pin')].indexOf(active.parentNode);
      const y = Number(active.getAttribute('y'));
      if (Math.abs(y - 264) <= tolerances[index] * 0.5) { __pointer(button, 'pointerdown', __center(button)); await __wait(120); }
    }
    return document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c5-courant-air': `(async () => {
    const wrong = document.querySelectorAll('.c5-stone')[0]; __click(wrong); await __wait(200);
    const web = document.querySelector('.c5-flutter path');
    const m = /M([-0-9.]+) ([-0-9.]+)/.exec(web.getAttribute('d'));
    const sx = Number(m[1]) - 4 + 2, sy = Number(m[2]) - 4 + 2;
    const stone = [...document.querySelectorAll('.c5-stone')].find(g => Number(g.querySelector('rect').getAttribute('x')) === sx && Number(g.querySelector('rect').getAttribute('y')) === sy);
    for (let i = 0; i < 3; i++) { __click(stone); await __wait(400); }
    await __wait(2500); return __won(); })()`,
  'c5-ronde': `(async () => {
    const hint = await __hint2();
    const names = { '0,0': '.pad .wait', '1,0': '.pad .right', '0,-1': '.pad .up', '0,1': '.pad .down', '-1,0': '.pad .left' };
    const solution = [[0,0],[0,0],[0,0],[0,0],[0,0],[1,0],[0,-1],[1,0],[0,1],[1,0],[1,0],[0,-1],[1,0],[0,-1],[0,-1],[0,-1],[-1,0],[-1,0],[0,-1],[0,-1],[1,0],[1,0],[1,0],[0,-1],[1,0]];
    for (const step of solution) { __click(document.querySelector(names[step.join(',')])); await __wait(260); }
    await __wait(1800); return 'indice: ' + hint.lit + ' / ' + solution.length + ' tours / ' + __won(); })()`,
  'c5-coups': `(async () => {
    await __wait(2000);
    const letters = [...document.querySelectorAll('.c5-letter')];
    for (const ch of 'CAROTTE') { __click(letters.find(b => b.textContent === ch)); await __wait(80); }
    await __wait(1800); return __won(); })()`,
  'c5-treuil': `(async () => {
    const hit = [...document.querySelectorAll('#scene circle')].find(c => c.getAttribute('r') === '50');
    const c = __center(hit); const radius = 40;
    __pointer(hit, 'pointerdown', { x: c.x + radius, y: c.y });
    for (let i = 1; i <= 200; i++) { const a = i * Math.PI / 18; __pointer(hit, 'pointermove', { x: c.x + radius * Math.cos(a), y: c.y + radius * Math.sin(a) }); await __wait(8); }
    __pointer(hit, 'pointerup', c);
    await __wait(2200); return __won(); })()`,
  'c5-caisses': `(async () => {
    const hint = await __hint2();
    const map = ['#######','#..#..#','#..$.o#','#@..#.#','#.$.#o#','#.#...#','#######']; const N = 7;
    const walls = [], bales0 = [], plates = []; let start = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const ch = map[r][c]; const cell = r * N + c; walls.push(ch === '#'); if (ch === '$') bales0.push(cell); if (ch === 'o') plates.push(cell); if (ch === '@') start = cell; }
    const dirs = { up: -N, down: N, left: -1, right: 1 };
    const key = (p, b) => p + '|' + b.slice().sort((x, y) => x - y).join(',');
    const seen = new Set([key(start, bales0)]); const queue = [{ p: start, b: bales0, path: [] }]; let solution = null;
    for (let i = 0; i < queue.length && !solution; i++) { const s = queue[i]; if (s.b.every(c => plates.includes(c))) { solution = s.path; break; }
      for (const name of Object.keys(dirs)) { const d = dirs[name]; const n = s.p + d; if (walls[n]) continue; let b = s.b; const k = b.indexOf(n); if (k >= 0) { const beyond = n + d; if (walls[beyond] || b.includes(beyond)) continue; b = b.slice(); b[k] = beyond; } const kk = key(n, b); if (seen.has(kk)) continue; seen.add(kk); queue.push({ p: n, b, path: s.path.concat(name) }); } }
    for (const name of solution) { __click(document.querySelector('.pad .' + name)); await __wait(150); }
    await __wait(1800); const st1 = __won(); await __wait(2500); return 'indice: ' + hint.lit + ' / ' + solution.length + ' pas / ' + document.querySelector('.stats').textContent + ' / ' + st1 + ' puis ' + __won() + ' modal ' + document.getElementById('hint-modal').className + ' grille ' + document.querySelector('.c5-grille').getAttribute('class'); })()`,
  'c5-rats': `(async () => {
    const lanes = [{ y: 268, s: 48, d: 1, r: 22 }, { y: 224, s: 66, d: -1, r: 20 }, { y: 180, s: 84, d: 1, r: 22 }, { y: 136, s: 58, d: -1, r: 20 }, { y: 92, s: 100, d: 1, r: 22 }];
    const svg = document.getElementById('scene');
    const cat = svg.querySelector('.cat');
    const forward = document.querySelector('.hold-button'); const back = document.querySelectorAll('.row .button')[0];
    const holders = [...svg.children].filter(g => g.tagName === 'g' && !g.getAttribute('class') && g.children.length === 1 && g.style.transform);
    const pos = el => { const m = /translate\\(([-0-9.]+)px, ([-0-9.]+)px\\)/.exec(el.style.transform); return { x: Number(m[1]), y: Number(m[2]) }; };
    const crossing = () => Number(/(\\d) \\//.exec(document.querySelector('.duel-status').textContent)[1]);
    function isSafe(index, horizon) {
      if (index < 0 || index >= lanes.length) return true;
      const lane = lanes[index]; const speed = lane.s * (1 + crossing() * 0.15);
      for (const h of holders) { const p = pos(h); if (Math.abs(p.y - lane.y) > 1) continue;
        const ahead = (150 - p.x) * lane.d; if (ahead > -lane.r - 4 && ahead < lane.r + 4 + speed * horizon) return false; }
      return true;
    }
    const laneOf = () => { const y = pos(cat).y; const i = lanes.findIndex(l => Math.abs(l.y - y) < 2); return i >= 0 ? i : (y > 300 ? -1 : 5); };
    const end = Date.now() + 90000; let bumps = 0;
    // Un choc fait monter l'icône 💫 (Game.emote) : on les compte au moment où elles apparaissent.
    const bumpObserver = new MutationObserver(records => { for (const r of records) for (const n of r.addedNodes) if (n.classList && n.classList.contains('emote') && n.textContent === '💫') bumps++; });
    bumpObserver.observe(document.getElementById('scene'), { childList: true, subtree: true });
    while (!__won() && Date.now() < end) {
      await __wait(40);
      const lane = laneOf();
      if (lane === 5) continue;
      if (isSafe(lane + 1, 0.4)) { __pointer(forward, 'pointerdown', __center(forward)); await __wait(160); continue; }
      if (!isSafe(lane, 0.2) && isSafe(lane - 1, 0.3)) { __click(back); await __wait(160); }
    }
    await __wait(1500); return 'chocs ' + bumps + ' / ' + __won(); })()`,
  'c5-pattes': `(async () => {
    const paws = [...document.querySelectorAll('#room-difficulty .paw.on')];
    const sockets = [[118, 148], [150, 140], [182, 148]];
    for (let i = 0; i < 3; i++) {
      const from = __center(paws[i]); const to = __svgClient(sockets[i][0], sockets[i][1]);
      __pointer(paws[i], 'pointerdown', from);
      for (let k = 1; k <= 5; k++) { __pointer(document, 'pointermove', { x: from.x + (to.x - from.x) * k / 5, y: from.y + (to.y - from.y) * k / 5 }); await __wait(20); }
      __pointer(document, 'pointerup', to); await __wait(300);
    }
    await __wait(3000); return paws.length + ' pattes / ' + __won(); })()`,
  'c5-crouton': `(async () => {
    const status = document.querySelector('.duel-status');
    const end = Date.now() + 90000;
    while (!__won() && Date.now() < end) {
      await __wait(100);
      if (!/toi/.test(status.textContent)) continue;
      const buttons = [...document.querySelectorAll('.c5-take')];
      const n = Number(/(\\d+)/.exec(status.textContent)[1]); const m = buttons.length;
      let take = (n - 1) % (m + 1); if (take === 0) take = 1;
      __click(buttons[take - 1]); await __wait(1300);
    }
    await __wait(1500); return __won(); })()`,
};

// Port de Edge : EDGE_PORT pour lancer deux tests en même temps.
const port = Number(process.env.EDGE_PORT) || 9551;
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
  await send('Runtime.evaluate', { expression: helpers + helpersC5 });
  const result = await send('Runtime.evaluate', { expression: tests[roomId], awaitPromise: true, returnByValue: true });
  const value = result.result?.result?.value ?? result.result?.exceptionDetails?.exception?.description;
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(outDir + '/' + roomId + '.png', Buffer.from(shot.result.data, 'base64'));
  console.log(roomId.padEnd(16), '->', value, errors.length ? ' ERREURS: ' + errors.join(' | ') : '');
}
socket.close();
edge.kill();
process.exit(0);
