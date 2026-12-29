// Chapitre 6 (la salle d'armes) : joue chaque salle jusqu'au bout dans Edge headless et vérifie que l'écran de victoire apparaît.
// Usage : node play_c6.mjs <edge.exe> <adresse de tous-les-niveaux.html> <dossier de sortie absolu> [c6-xxx,c6-yyy]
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

const helpersC6 = `
  window.__svgClient = (x, y) => { const svg = document.getElementById('scene'); const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; };
  window.__key = key => window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
`;

const tests = {
  'c6-boulon': `(async () => {
    const slot = () => document.querySelector('#bag .slot');
    __click(document.querySelector('.c6-boulon')); await __wait(300);
    __click(__tapIn('c6-visor')); await __wait(400);
    __click(__tapIn('M49 252')); await __wait(300);
    // Le piège d'abord : la burette remplie au seau, versée sur Boulon, revient vide.
    __click(slot()); await __wait(200);
    __click(__tapIn('ripple')); await __wait(300);
    __click(slot()); await __wait(200);
    __click(document.querySelector('.c6-boulon')); await __wait(500);
    const afterWater = slot().getAttribute('aria-label') + ' / ' + __won();
    __click(slot()); await __wait(200);
    __click(__tapIn('M238 158')); await __wait(300);
    __click(slot()); await __wait(200);
    __click(document.querySelector('.c6-boulon'));
    await __wait(3800); return afterWater + ' / ' + __won(); })()`,
  'c6-tir': `(async () => {
    const svg = document.getElementById('scene');
    const fire = [...document.querySelectorAll('#panel button')].find(b => /Tirer|recharge/.test(b.textContent));
    const end = Date.now() + 90000; let shots = 0;
    while (!__won() && Date.now() < end) {
      await new Promise(r => requestAnimationFrame(r));
      if (fire.disabled) continue;
      const aim = Number(svg.dataset.sight) + Number(svg.dataset.wind) * 8;
      if (Math.abs(aim) < 2.5) { __click(fire); shots++; await __wait(450); }
    }
    await __wait(2500); return shots + ' tirs / ' + __won(); })()`,
  'c6-reflets': `(async () => {
    // Chaque bouclier part une position après la bonne : deux touches chacun.
    for (const mirror of document.querySelectorAll('.c6-mirror')) { __click(mirror); await __wait(120); __click(mirror); await __wait(120); }
    const lit = document.querySelectorAll('.c6-gem.lit').length;
    await __wait(2500); return lit + ' gemmes / ' + __won(); })()`,
  'c6-horloge': `(async () => {
    const svg = document.getElementById('scene');
    const dial = document.querySelector('.c6-dial');
    const hands = () => svg.dataset.hands.split(' ').map(Number);
    const at = degrees => { const r = degrees * Math.PI / 180; return __svgClient(150 + Math.sin(r) * 40, 112 - Math.cos(r) * 40); };
    const diff = (a, b) => { const d = Math.abs(((a - b) % 360 + 360) % 360); return Math.min(d, 360 - d); };
    async function turn(from, to) {
      __pointer(dial, 'pointerdown', at(from));
      for (let i = 1; i <= 8; i++) { __pointer(dial, 'pointermove', at(from + (to - from) * i / 8)); await __wait(20); }
      __pointer(dial, 'pointerup', at(to)); await __wait(100);
    }
    const ring = () => __click([...document.querySelectorAll('#panel button')][0]);
    // Sans grande aiguille, l'horloge ne fait que tousser.
    ring(); await __wait(300);
    // L'aiguille est sur le râtelier : dans le sac, puis sur le cadran.
    __click(document.querySelector('.c6-minute-spare')); await __wait(300);
    __click(document.querySelector('#bag .slot')); await __wait(200);
    __pointer(dial, 'pointerdown', at(90)); __pointer(dial, 'pointerup', at(90)); await __wait(300);
    const placed = svg.dataset.minuteHand;
    // Un mauvais coup : la scène tremble, le coffre reste fermé, l'horloge se remonte 3 secondes.
    ring(); await __wait(400);
    const wrongWon = __won();
    await __wait(3000);
    const now = new Date();
    const minuteTarget = now.getMinutes() * 6;
    const hourTarget = ((now.getHours() % 12) + now.getMinutes() / 60) * 30;
    // Les deux aiguilles trop proches : on écarte la grande le temps de prendre la petite.
    if (diff(hands()[0], hands()[1]) < 20) await turn(hands()[1], hands()[1] + 90);
    await turn(hands()[0], hourTarget);
    if (diff(hands()[0], hands()[1]) < 20) await turn(hands()[1], hands()[1] + 90);
    await turn(hands()[1], minuteTarget);
    const set = svg.dataset.hands;
    __click([...document.querySelectorAll('#panel button')][0]);
    await __wait(3000); return 'aiguille posée ' + placed + ' / aiguilles ' + set + ' / faux ' + wrongWon + ' / ' + __won(); })()`,
  'c6-dominos': `(async () => {
    const heights = [2, 1, 2, 1, 0, 2, 1, 3, 1, 0, 1, 3, 3, 2];
    const slots = [...document.querySelectorAll('.c6-domino-slot')];
    const elementOf = slot => { let n = 0; for (let i = 0; i < slot; i++) if (heights[i] > 0) n++; return slots[n]; };
    const [left, right] = document.querySelectorAll('.c6-push');
    const reset = [...document.querySelectorAll('#panel button')].find(b => /relever/.test(b.textContent));
    // Le piège d'abord : la grande de la case 8 poussée à droite renverse la petite sur la dorée. Puis tout relever.
    __click(elementOf(7)); await __wait(100); __click(right); await __wait(1800);
    const afterTrap = document.querySelector('.duel-status').textContent + ' dorée tombée ' + document.querySelectorAll('.c6-golden.c6-fall-right').length;
    __click(reset); await __wait(3000);
    for (const [slot, button] of [[10, left], [12, right], [5, left], [7, right]]) { __click(elementOf(slot)); await __wait(100); __click(button); await __wait(1800); }
    await __wait(2500); return afterTrap + ' / ' + document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c6-jonglage': `(async () => {
    const svg = document.getElementById('scene');
    const end = Date.now() + 150000; let taps = 0;
    while (!__won() && Date.now() < end) {
      await __wait(30);
      let lowest = null;
      for (const h of document.querySelectorAll('.c6-helmet')) {
        const y = Number(h.dataset.y), vy = Number(h.dataset.vy);
        if (y > 190 && y < 285 && vy > 0 && (lowest === null || y > lowest.y)) lowest = { x: Number(h.dataset.x), y };
      }
      if (lowest) { __pointer(svg, 'pointerdown', __svgClient(lowest.x, lowest.y)); __pointer(svg, 'pointerup', __svgClient(lowest.x, lowest.y)); taps++; await __wait(120); }
    }
    await __wait(2500); return taps + ' touches / ' + document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c6-lances': `(async () => {
    const shields = [[5,5],[3,3],[5,3],[6,1],[0,0],[2,4],[4,6],[4,1],[1,1],[3,5],[6,4],[0,6],[2,0],[1,5],[1,3],[5,0],[2,6],[4,4],[0,4],[6,6]].map(p => ({ x: p[0], y: p[1] }));
    const solution = [[1,2,1],[2,0,1],[3,10,2],[4,12,1],[4,18,1],[5,17,2],[6,19,1],[8,7,2],[8,14,1],[9,0,1],[10,19,1],[11,16,1],[12,15,2],[13,9,2],[14,1,1],[15,2,1],[16,6,1],[18,5,2],[18,11,2]];
    // Même ordre que lancePairs() dans le chapitre.
    const pairs = [];
    shields.forEach((s, i) => { for (const st of [[1,0],[0,1]]) { let x = s.x + st[0], y = s.y + st[1]; while (x < 7 && y < 7) { const o = shields.findIndex(c => c.x === x && c.y === y); if (o >= 0) { pairs.push([i, o]); break; } x += st[0]; y += st[1]; } } });
    const zones = [...document.querySelectorAll('.c6-gap')];
    let clicks = 0;
    pairs.forEach((pair, index) => {
      const entry = solution.find(e => (e[0] === pair[0] && e[1] === pair[1]) || (e[0] === pair[1] && e[1] === pair[0]));
      const count = entry ? entry[2] : 0;
      for (let k = 0; k < count; k++) { __click(zones[index]); clicks++; }
    });
    await __wait(2500); return zones.length + ' passages, ' + clicks + ' touches / ' + __won(); })()`,
  'c6-trebuchet': `(async () => {
    const svg = document.getElementById('scene');
    const angleNow = () => Number(svg.dataset.angle);
    const status = () => document.querySelector('.duel-status').textContent;
    async function aimAndFire(target) {
      while (angleNow() !== target) { __key(angleNow() < target ? 'ArrowUp' : 'ArrowDown'); await __wait(10); }
      __key(' '); await __wait(2600);
    }
    // Un tir dans le vide d'abord, à 45°.
    __key(' '); await __wait(2600);
    const afterMiss = status();
    for (const target of [30, 22, 40, 62]) await aimAndFire(target);
    await __wait(2500); return afterMiss + ' / ' + status() + ' / ' + __won(); })()`,
  'c6-engrenages': `(async () => {
    const pegs = [[61.58,156.46],[106.05,178.68],[104.34,207.14],[133.66,160.59],[144.01,202.55],[154.31,177.98],[213.88,160.56],[187.92,183.16]];
    const gears = [...document.querySelectorAll('.c6-gear')];
    const turn = [...document.querySelectorAll('#panel button')].find(b => /manivelle/.test(b.textContent));
    // D'abord une chaîne de trois roues : le tambour tourne dans le mauvais sens.
    const wrong = [[1, 2], [3, 7], [4, 4]];
    for (const [gear, peg] of wrong) { await __drag(gears[gear], __svgClient(pegs[peg][0], pegs[peg][1])); await __wait(300); }
    __click(turn); await __wait(2300);
    const wrongWon = __won();
    // Remise dans la caisse : glisser loin de tout pivot.
    for (const gear of gears) { await __drag(gear, __svgClient(150, 330)); await __wait(300); }
    const chain = [[2, 1], [1, 3], [0, 5], [3, 7]];
    for (const [gear, peg] of chain) { const p = pegs[peg]; await __drag(gears[gear], __svgClient(p[0], p[1])); await __wait(300); }
    __click(turn);
    await __wait(3500); return 'faux ' + wrongWon + ' / ' + __won(); })()`,
  'c6-cliquetis': `(async () => {
    const svg = document.getElementById('scene');
    const buttons = [...document.querySelectorAll('.c6-parry')];
    const order = ['gauche', 'haut', 'droite', 'estoc'];
    const straps = [...document.querySelectorAll('.c6-strap')];
    const end = Date.now() + 150000; let answers = 0; let cuts = 0;
    while (!__won() && Date.now() < end) {
      await __wait(50);
      const expect = svg.dataset.expect;
      if (expect) { await __wait(250); __click(buttons[order.indexOf(expect)]); answers++; await __wait(150); continue; }
      // Manche 2 : l'ordre des sangles, une fois montré.
      const strapOrder = svg.dataset.strapOrder;
      if (strapOrder) { for (const index of strapOrder.split(',')) { await __wait(350); __click(straps[Number(index)]); cuts++; } await __wait(300); }
    }
    await __wait(2500); return answers + ' parades, ' + cuts + ' sangles / ' + __won(); })()`,
};

// Port de Edge : EDGE_PORT pour lancer deux tests en même temps.
const port = Number(process.env.EDGE_PORT) || 9661;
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
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args.map(a => a.description || a.value).join(' '));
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
  await send('Runtime.evaluate', { expression: helpers + helpersC6 });
  const result = await send('Runtime.evaluate', { expression: tests[roomId], awaitPromise: true, returnByValue: true });
  const value = result.result?.result?.value ?? result.result?.exceptionDetails?.exception?.description;
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(outDir + '/' + roomId + '.png', Buffer.from(shot.result.data, 'base64'));
  console.log(roomId.padEnd(16), '->', value, errors.length ? ' ERREURS: ' + errors.join(' | ') : '');
}
socket.close();
edge.kill();
process.exit(0);
