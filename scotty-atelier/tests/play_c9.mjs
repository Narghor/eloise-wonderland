// Joue chaque salle du chapitre 9 jusqu'au bout dans Edge headless et vérifie que l'écran de victoire apparaît.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const [edgePath, indexPath, outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });

const helpers = `
  window.__wait = ms => new Promise(r => setTimeout(r, ms));
  window.__click = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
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

const helpersC9 = `
  window.__svgClient = (x, y) => { const svg = document.getElementById('scene'); const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; };
  window.__tapAt = (el, x, y) => { const p = __svgClient(x, y); __pointer(el, 'pointerdown', p); __pointer(el, 'pointerup', p); };
`;

const tests = {
  'c9-regards': `(async () => {
    // une mauvaise latte d'abord (les ancêtres lèvent les yeux au ciel), puis la latte creuse (la quatrième)
    const panels = document.querySelectorAll('.c9-panel');
    __click(panels[0]); await __wait(1800);
    const early = __won();
    __click(panels[3]); await __wait(2600);
    return 'mauvaise latte: ' + early + ' / ' + __won(); })()`,
  'c9-differences': `(async () => {
    // cadre gauche : x 10, largeur 132, bordure 11, échelle 110 / 60 ; différences de DIFFERENCES dans chapitre9.js
    const left = document.querySelectorAll('.c9-portrait')[0];
    const scale = 110 / 60;
    const spots = [[14, 22], [35.5, 36], [41, 45], [22, 44], [40, 62], [30, 60], [52, 8]];
    __tapAt(left, 21 + 30 * scale, 57 + 76 * scale - 4); await __wait(200);
    for (const [x, y] of spots) { __tapAt(left, 21 + x * scale, 57 + y * scale); await __wait(250); }
    await __wait(2000); return document.querySelector('.duel-status').textContent + ' / ' + __won(); })()`,
  'c9-morceaux': `(async () => {
    // Chaque morceau : sa pièce (viewBox de son dessin), sa case (position) et ses quarts de tour (rotation).
    const read = el => { const m = /translate\\(([-\\d.]+)px, ([-\\d.]+)px\\) rotate\\(([-\\d.]+)deg\\)/.exec(el.style.transform);
      const vb = el.querySelector('svg').getAttribute('viewBox').split(' ').map(Number);
      return { piece: vb[1] / 45 * 4 + vb[0] / 45, cell: Math.round((Number(m[2]) - 86.5) / 45) * 4 + Math.round((Number(m[1]) - 82.5) / 45), turns: Math.round(Number(m[3]) / 90) }; };
    const center = cell => __svgClient(60 + (cell % 4) * 45 + 22.5, 64 + Math.floor(cell / 4) * 45 + 22.5);
    for (let cell = 0; cell < 16; cell++) {
      const tiles = [...document.querySelectorAll('.c9-tile')];
      const tile = tiles.find(t => read(t).piece === cell);
      const state = read(tile);
      if (state.cell !== cell) {
        const from = center(state.cell); const to = center(cell);
        __pointer(tile, 'pointerdown', from);
        for (let i = 1; i <= 6; i++) { __pointer(tile, 'pointermove', { x: from.x + (to.x - from.x) * i / 6, y: from.y + (to.y - from.y) * i / 6 }); await __wait(15); }
        __pointer(tile, 'pointerup', to); await __wait(350);
      }
      let turns = read(tile).turns;
      while (turns % 4 !== 0) { const p = center(cell); __pointer(tile, 'pointerdown', p); __pointer(tile, 'pointerup', p); turns++; await __wait(260); }
    }
    await __wait(2200); return __won(); })()`,
  'c9-mikado': `(async () => {
    const pile = document.querySelector('.c9-pile');
    // une erreur d'abord : le pinceau tout en bas est coincé
    const first = pile.querySelectorAll('.c9-brush')[0].querySelector('line');
    __tapAt(pile, (Number(first.getAttribute('x1')) + Number(first.getAttribute('x2'))) / 2 - 2, (Number(first.getAttribute('y1')) + Number(first.getAttribute('y2'))) / 2 - 3);
    await __wait(1100);
    let taken = 0;
    const end = Date.now() + 60000;
    while (!__won() && Date.now() < end) {
      // le pinceau du dessus (le dernier encore sur le tas) est toujours libre : on le touche en son milieu
      const onPile = [...pile.querySelectorAll('.c9-brush')].filter(b => b.style.opacity !== '0');
      if (onPile.length === 0) { await __wait(300); continue; }
      const shadow = onPile[onPile.length - 1].querySelector('line');
      const x = (Number(shadow.getAttribute('x1')) + Number(shadow.getAttribute('x2'))) / 2 - 2;
      const y = (Number(shadow.getAttribute('y1')) + Number(shadow.getAttribute('y2'))) / 2 - 3;
      __tapAt(pile, x, y); taken++;
      await __wait(250);
    }
    await __wait(1500); return taken + ' pinceaux / ' + __won(); })()`,
  'c9-moustache': `(async () => {
    // Dame Moustache boude un chat qui n'est pas peint
    __click(document.querySelector('.c9-lady')); await __wait(2400);
    const ladder = document.querySelector('.c9-ladder');
    const from = __center(ladder);
    await __drag(ladder, { x: __svgClient(50, 0).x, y: from.y }); await __wait(400);
    __click(document.querySelector('.c9-empty-frame')); await __wait(1800);
    const gestures = document.querySelectorAll('.c9-gesture');
    __click(gestures[0]); await __wait(400);
    __click(gestures[1]); await __wait(3600);
    return __won(); })()`,
  'c9-lustres': `(async () => {
    const button = document.querySelector('.hold-button');
    const chandeliers = [...document.querySelectorAll('.c9-chandelier')];
    const catHolder = document.querySelector('#scene .cat').parentNode;
    const catY = () => Number(/translate\\(([-\\d.]+) ([-\\d.]+)\\)/.exec(catHolder.getAttribute('transform'))[2]);
    // un saut raté d'abord (Scotty tombe sur le tapis et revient sur l'armoire)
    __pointer(button, 'pointerdown', __center(button)); await __wait(2400);
    let next = 0; let falls = 0;
    const end = Date.now() + 90000;
    while (!__won() && Date.now() < end) {
      await __wait(16);
      if (next < 3) {
        if (!chandeliers[next].classList.contains('c9-in-reach')) continue;
      } else if (!document.querySelector('.c9-door-glow').classList.contains('c9-in-reach')) {
        continue;
      }
      __pointer(button, 'pointerdown', __center(button));
      await __wait(420);
      if (catY() > 250) { falls++; next = 0; await __wait(2000); } else { next++; }
    }
    await __wait(1500); return 'chutes: ' + falls + ' / ' + __won(); })()`,
  'c9-anneaux': `(async () => {
    const medal = document.querySelector('.c9-medal');
    // disque 3, milieu 5, extérieur 2, petit anneau 5 (rayons 0, 72, 100, 45 autour de 150, 166)
    const plan = [[0, 3], [72, 5], [100, 2], [45, 5]];
    // un toucher de trop sur le petit anneau, annulé
    __tapAt(medal, 150, 166 - 45); await __wait(200);
    __click([...document.querySelectorAll('#panel button')].find(b => b.textContent === 'Annuler')); await __wait(200);
    for (const [radius, count] of plan) for (let i = 0; i < count; i++) { __tapAt(medal, 150, 166 - radius); await __wait(120); }
    await __wait(2400); return document.querySelector('.stats').textContent + ' / ' + __won(); })()`,
  'c9-chapeaux': `(async () => {
    const solution = [1, 3, 0, 2, 2, 0, 3, 1, 3, 1, 2, 0, 0, 2, 1, 3];
    const given = [0, 2, 7, 8, 13];
    const cells = document.querySelectorAll('.c9-cousin');
    // une dispute d'abord : bicorne à côté d'un bicorne peint, puis on décoiffe tout
    __click(cells[1]); __click(cells[1]); await __wait(200);
    const clash = cells[1].classList.contains('c9-clash');
    __click([...document.querySelectorAll('#panel button')].find(b => b.textContent === 'Tout décoiffer')); await __wait(200);
    for (let i = 0; i < 16; i++) { if (given.includes(i)) continue; for (let k = 0; k <= solution[i]; k++) { __click(cells[i]); await __wait(30); } }
    await __wait(2600); return 'dispute vue: ' + clash + ' / ' + __won(); })()`,
  'c9-ombres': `(async () => {
    const candle = document.querySelector('.c9-held-candle');
    // lâchée trop tôt, la bougie retourne sur son bougeoir
    let from = __center(candle);
    __pointer(candle, 'pointerdown', from); __pointer(candle, 'pointermove', __svgClient(150, 306)); await __wait(300); __pointer(candle, 'pointerup', __svgClient(150, 306));
    await __wait(1200);
    const early = __won();
    from = __center(candle);
    __pointer(candle, 'pointerdown', from);
    for (let i = 0; i < 40; i++) { __pointer(candle, 'pointermove', __svgClient(150 + (i % 2) * 0.5, 306)); await __wait(50); }
    __pointer(candle, 'pointerup', __svgClient(150, 306));
    await __wait(2000); return 'lâchée: ' + early + ' / ' + __won(); })()`,
  'c9-portrait-vivant': `(async () => {
    const portraits = [...document.querySelectorAll('.c9-boss-portrait')];
    const night = document.querySelector('.c9-blackout');
    const feather = document.querySelector('.c9-feather');
    const sign = p => p.innerHTML + p.classList.contains('c9-side-eyes');
    let before = portraits.map(sign); let wasDark = false; let finds = 0; let mistakes = 0;
    const end = Date.now() + 150000;
    while (!__won() && Date.now() < end) {
      await __wait(40);
      const isDark = night.classList.contains('c9-on');
      if (!isDark && !wasDark) { before = portraits.map(sign); continue; }
      if (isDark) { wasDark = true; continue; }
      wasDark = false;
      await __wait(150);
      let index = -1;
      const quill = /M([\\d.]+) /.exec(feather.innerHTML);
      if (quill) index = portraits.findIndex((p, i) => Math.abs(22 + (i % 3) * 93 + 64 - Number(quill[1])) < 1);
      if (index < 0) index = portraits.findIndex((p, i) => sign(p) !== before[i]);
      // une erreur volontaire au tout début : la manche recommence
      if (finds === 0 && mistakes === 0) { __click(portraits[(index + 1) % 9]); mistakes++; await __wait(300); before = portraits.map(sign); continue; }
      __click(portraits[index]); finds++;
      await __wait(300); before = portraits.map(sign);
    }
    await __wait(1500); return finds + ' trouvés, ' + mistakes + ' erreur / ' + __won(); })()`,
};

// Port de Edge : EDGE_PORT pour lancer deux tests en même temps.
const port = Number(process.env.EDGE_PORT) || 9911;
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
  await send('Runtime.evaluate', { expression: helpers + helpersC9 });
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
