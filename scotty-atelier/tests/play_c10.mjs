// Joue chaque salle du chapitre 10 jusqu'au bout dans Edge headless et vérifie que l'écran de victoire apparaît.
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

const helpersC10 = `
  window.__svgClient = (x, y) => { const svg = document.getElementById('scene'); const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; };
  window.__press = el => { const p = __center(el); __pointer(el, 'pointerdown', p); __pointer(el, 'pointerup', p); __click(el); };
  window.__button = text => [...document.querySelectorAll('#panel button')].find(b => b.textContent === text);
  window.__hint2 = async () => { __click(document.getElementById('hint-button')); await __wait(100); __click(document.getElementById('hint-next')); await __wait(100); const lit = document.querySelectorAll('.hinted').length; __click(document.getElementById('hint-close')); return lit; };
`;

const tests = {
  'c10-rideaux': `(async () => {
    // le rideau du milieu éclaire le Baron (erreur), puis le rideau de gauche
    __click(__tapIn('x="124" y="4"')); await __wait(3900);
    const afterMistake = __won();
    __click(__tapIn('x="8" y="4"')); await __wait(3200);
    return 'erreur: ' + afterMistake + ' / ' + __won(); })()`,
  'c10-ronflements': `(async () => {
    const hold = document.querySelector('.hold-button');
    const bed = document.querySelector('.c10-belly').parentNode;
    let holding = false;
    const end = Date.now() + 90000;
    while (!__won() && Date.now() < end) {
      await __wait(25);
      const wanted = bed.classList.contains('c10-snoring');
      if (wanted && !holding) { __pointer(hold, 'pointerdown', __center(hold)); holding = true; }
      if (!wanted && holding) { __pointer(hold, 'pointerup', __center(hold)); holding = false; }
    }
    if (holding) __pointer(hold, 'pointerup', __center(hold));
    await __wait(1500); return __won(); })()`,
  'c10-parquet': `(async () => {
    const cells = [...document.querySelectorAll('.c10-cell')];
    // une latte sûre, un grincement (latte 21), puis le chemin du bord gauche
    __click(cells[26]); await __wait(300);
    __click(cells[21]); await __wait(300);
    const creaky = document.querySelectorAll('.c10-cell.creaky').length;
    for (const cell of [25, 20, 15, 10, 5, 0]) { __click(cells[cell]); await __wait(300); }
    await __wait(3000); return 'grincement marqué: ' + creaky + ' / ' + __won(); })()`,
  'c10-solitaire': `(async () => {
    const holeCells = []; for (let c = 0; c < 25; c++) { const x = c % 5, y = Math.floor(c / 5); if (!((x === 0 || x === 4) && (y === 0 || y === 4))) holeCells.push(c); }
    const holes = [...document.querySelectorAll('.c10-hole')];
    const hole = cell => holes[holeCells.indexOf(cell)];
    const solution = [[21, 11], [10, 12], [17, 7], [6, 8], [3, 13], [18, 8], [9, 7], [2, 12]];
    // un saut puis Annuler, pour vérifier l'annulation
    __click(hole(21)); __click(hole(11)); await __wait(100); __click(__button('Annuler')); await __wait(100);
    for (const [from, to] of solution) { __click(hole(from)); await __wait(80); __click(hole(to)); await __wait(650); }
    await __wait(1800); return __won(); })()`,
  'c10-boite-musique': `(async () => {
    const buttons = [0, 1, 2].map(lane => document.querySelector('.c10-note-button.lane-' + lane));
    const laneOfX = x => x < 120 ? 0 : (x < 180 ? 1 : 2);
    const end = Date.now() + 60000;
    while (!__won() && Date.now() < end) {
      await __wait(15);
      for (const note of document.querySelectorAll('.c10-note')) {
        const match = /translate\\(([\\d.]+) ([\\d.]+)\\)/.exec(note.getAttribute('transform') || '');
        if (!match || Number(match[2]) < 254) continue;
        const button = buttons[laneOfX(Number(match[1]))];
        __pointer(button, 'pointerdown', __center(button));
        break;
      }
    }
    await __wait(1600); return document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c10-oreiller': `(async () => {
    const handle = document.querySelector('.c10-ribbon');
    // un coup sec d'abord : la tête tressaute, la jauge monte
    let p = __svgClient(205, 236);
    __pointer(handle, 'pointerdown', p); __pointer(handle, 'pointermove', __svgClient(205, 300)); await __wait(300); __pointer(handle, 'pointerup', p);
    await __wait(1200);
    const jolts = document.querySelectorAll('.c10-wake-dot.on').length;
    p = __svgClient(205, 236);
    __pointer(handle, 'pointerdown', p);
    for (let k = 0; k <= 140 && !__won(); k++) { __pointer(handle, 'pointermove', __svgClient(205, 236 + k * 0.8)); await __wait(50); }
    __pointer(handle, 'pointerup', p);
    await __wait(1800); return 'à-coups: ' + jolts + ' / ' + __won(); })()`,
  'c10-nid': `(async () => {
    __click(__button('Grimper au nid')); await __wait(200);
    for (const straw of [...document.querySelectorAll('.c10-straw')]) { __click(straw); await __wait(60); }
    await __wait(500);
    const keys = [...document.querySelectorAll('.c10-key')];
    const count = (html, text) => html.split(text).length - 1;
    const right = keys.find(k => k.innerHTML.includes('#3a7fd0') && count(k.innerHTML, 'r="5"') === 3 && count(k.innerHTML, 'width="4.5"') === 2);
    const wrong = keys.find(k => k !== right);
    // une mauvaise clé d'abord
    __click(wrong); await __wait(200);
    __click(__button('Redescendre')); await __wait(200);
    __click(document.querySelector('#bag .slot')); await __wait(100);
    __click(document.querySelector('.c10-clock')); await __wait(800);
    const dots = document.querySelectorAll('.c10-wake-dot.on').length;
    __click(__button('Grimper au nid')); await __wait(200);
    __click(right); await __wait(200);
    __click(__button('Redescendre')); await __wait(200);
    __click(document.querySelector('#bag .slot')); await __wait(100);
    __click(document.querySelector('.c10-clock')); await __wait(3400);
    return 'réveil après la mauvaise clé: ' + dots + ' / ' + __won(); })()`,
  'c10-aiguilles': `(async () => {
    // d'abord la fausse lecture du miroir (7 h 10), puis la bonne (4 h 50)
    for (let i = 0; i < 7; i++) { __click(__button('petite ▶')); await __wait(40); }
    for (let i = 0; i < 2; i++) { __click(__button('grande ▶')); await __wait(40); }
    __click(__button('Faire sonner')); await __wait(2000);
    const wrong = document.querySelectorAll('.c10-wake-dot.on').length;
    for (let i = 0; i < 4; i++) { __click(__button('petite ▶')); await __wait(40); }
    for (let i = 0; i < 2; i++) { __click(__button('◀ grande')); await __wait(40); }
    __click(__button('Faire sonner')); await __wait(3600);
    return 'erreur comptée: ' + wrong + ' / ' + __won(); })()`,
  'c10-ressort': `(async () => {
    const zone = [...document.querySelectorAll('#scene rect.tap')].pop();
    const points = [];
    for (let i = 0; i <= 900; i++) { const t = i / 900; const a = t * 2.5 * 2 * Math.PI; const r = 100 - 78 * t; points.push(__svgClient(150 + Math.sin(a) * r, 196 - Math.cos(a) * r)); }
    __pointer(zone, 'pointerdown', points[0]);
    // environ 2,2 de sillon toutes les 20 ms (soit 110 par seconde, sous la limite de 150)
    let i = 0;
    while (i < 900 && !__won()) {
      const radius = 100 - 78 * i / 900;
      i = Math.min(900, i + Math.max(1, Math.round(2.2 / (radius * 2.5 * 2 * Math.PI / 900))));
      __pointer(zone, 'pointermove', points[i]); await __wait(20);
    }
    __pointer(zone, 'pointerup', points[900]);
    await __wait(2800); return document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c10-aube': `(async () => {
    const status = document.querySelector('.duel-status');
    const hold = document.querySelector('.hold-button');
    const walker = document.querySelector('.c10-walker');
    let tracked = null; let holding = false; let mistakesSeen = 0;
    const targets = { 0: '#a8783a', 1: 'rx="9" ry="5" fill="#b8342f"', 2: '176 48' };
    const end = Date.now() + 170000;
    while (!__won() && Date.now() < end) {
      await __wait(30);
      const text = status.textContent;
      if (/Manche 1/.test(text)) {
        const glowing = [...document.querySelectorAll('.c10-pillow')].find(p => p.style.opacity === '0.25');
        if (glowing) tracked = glowing;
        if (tracked && tracked.isConnected && Date.now() % 300 < 40) __click(tracked);
      } else if (/Manche 2/.test(text)) {
        const done = (text.match(/●/g) || []).length;
        const target = __tapIn(targets[done]);
        if (target && Date.now() % 300 < 40) __click(target);
      } else if (/Manche 3/.test(text)) {
        const wanted = walker.classList.contains('c10-snoring');
        if (wanted && !holding) { __pointer(hold, 'pointerdown', __center(hold)); holding = true; }
        if (!wanted && holding) { __pointer(hold, 'pointerup', __center(hold)); holding = false; }
      }
      mistakesSeen = Math.max(mistakesSeen, document.querySelectorAll('.c10-wake-dot.on').length);
    }
    if (holding) __pointer(hold, 'pointerup', __center(hold));
    await __wait(5000); return 'réveil max: ' + mistakesSeen + ' / ' + __won(); })()`,
};

// Port de Edge : EDGE_PORT pour lancer deux tests en même temps.
const port = Number(process.env.EDGE_PORT) || 9011;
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
  await send('Runtime.evaluate', { expression: helpers + helpersC10 });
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
