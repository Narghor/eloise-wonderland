// Joue chaque salle du chapitre 7 jusqu'au bout dans Edge headless et vérifie que l'écran de victoire apparaît.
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

const helpersC7 = `
  window.__svgClient = (x, y) => { const svg = document.getElementById('scene'); const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; };
  window.__hint2 = async () => { __click(document.getElementById('hint-button')); await __wait(100); __click(document.getElementById('hint-next')); await __wait(100); const text = document.getElementById('hint-text').textContent; const lit = [...document.querySelectorAll('.hinted')].map(e => e.textContent || e.getAttribute('class')).join(','); __click(document.getElementById('hint-close')); return { text, lit }; };
  window.__press = el => { const p = __center(el); __pointer(el, 'pointerdown', p); __pointer(el, 'pointerup', p); __click(el); };
  // Couleurs du chapitre : rouge 1, jaune 2, bleu 4 (MIX_COLORS de chapitre7.js).
  window.__maskOfFill = { '#d2453a': 1, '#f2c84b': 2, '#e98a2b': 3, '#3a7fd0': 4, '#9454c4': 5, '#4fae5a': 6, '#7a4e2e': 7 };
`;

const tests = {
  'c7-retrecir': `(async () => {
    const slotWith = color => [...document.querySelectorAll('#bag .slot')].find(s => s.innerHTML.includes(color));
    const crate = document.querySelector('.c7-crate');
    // Taille normale : la caisse ne bouge pas.
    __click(crate); await __wait(300);
    const stillThere = !crate.classList.contains('pushed');
    __click(__tapIn('fill="#4fae5a" stroke="#cfe6ee"')); await __wait(200);
    __click(__tapIn('r="14" fill="#3a7fd0"')); await __wait(200);
    // Fiole verte : Scotty géant pousse la caisse.
    __click(slotWith('#4fae5a')); await __wait(200);
    __click(document.querySelector('#scene .cat')); await __wait(900);
    __click(crate); await __wait(5200);
    const pushed = crate.classList.contains('pushed');
    // Fiole bleue : Scotty tout petit passe par le trou.
    __click(slotWith('#3a7fd0')); await __wait(200);
    __click(document.querySelector('#scene .cat')); await __wait(900);
    __click(__tapIn('Q34 276')); await __wait(3200);
    return 'caisse immobile: ' + stillThere + ' / poussée: ' + pushed + ' / ' + __won(); })()`,
  'c7-melange': `(async () => {
    // Rangées puis colonnes, comme RACKS dans chapitre7.js.
    const racks = [{ rows: [5, 4, 1, 2], cols: [2, 1, 4, 3] }, { rows: [4, 5, 3, 1, 2], cols: [3, 2, 5, 1, 4] }];
    const colorButtons = [...document.querySelectorAll('.c7-color-button')];
    // D'abord une erreur : du jaune dans la première rangée gâche une fiole, le présentoir se vide.
    __click(colorButtons[0]); __click(document.querySelectorAll('.c7-funnel')[0]); await __wait(150);
    __click(colorButtons[1]); __click(document.querySelectorAll('.c7-funnel')[0]); await __wait(300);
    const spoiled = document.querySelectorAll('.c7-spoiled').length;
    await __wait(1800);
    const emptied = document.querySelector('.stats').textContent;
    for (const rack of racks) {
      const funnels = [...document.querySelectorAll('.c7-funnel')];
      const masks = rack.rows.concat(rack.cols);
      for (let i = 0; i < masks.length; i++) for (let b = 0; b < 3; b++) if (masks[i] & (1 << b)) { __click(colorButtons[b]); __click(funnels[i]); await __wait(120); }
      await __wait(2200);
    }
    return 'gâchées: ' + spoiled + ' / ' + emptied + ' / ' + __won(); })()`,
  'c7-bulles': `(async () => {
    await __wait(2800);
    const status = document.querySelector('.duel-status');
    const end = Date.now() + 60000;
    while (!__won() && Date.now() < end) {
      await __wait(150);
      const next = /Prochaine bulle : (\\d+)/.exec(status.textContent);
      if (!next) continue;
      const bubble = [...document.querySelectorAll('.c7-num-bubble')].find(b => b.querySelector('text').textContent === next[1]);
      if (!bubble) continue;
      const box = bubble.getBoundingClientRect(); if (box.top < 40) continue;
      __pointer(bubble, 'pointerdown', __center(bubble));
    }
    await __wait(1200); return status.textContent + ' / ' + __won(); })()`,
  'c7-symboles': `(async () => {
    const letters = [...document.querySelectorAll('.c7-letter')];
    // Un mauvais mot bloque le clavier un moment.
    for (const ch of 'MORARIN') { __click(letters.find(b => b.textContent === ch)); await __wait(80); }
    await __wait(300);
    __click(letters[0]);
    const locked = document.querySelector('.c7-keyboard').classList.contains('locked') && document.querySelectorAll('.c7-slot.filled').length === 7;
    await __wait(2600);
    for (const ch of 'ROMARIN') { __click(letters.find(b => b.textContent === ch)); await __wait(100); }
    await __wait(2400); return 'bloqué: ' + locked + ' / ' + __won(); })()`,
  'c7-marmite': `(async () => {
    // Sans feu, partir ne sert à rien.
    window.dispatchEvent(new Event('blur')); await __wait(3300); window.dispatchEvent(new Event('focus')); await __wait(500);
    const cold = __won();
    __click(__tapIn('c7-candle-glow')); await __wait(200);
    __click(document.querySelector('#bag .slot')); await __wait(200);
    __click(__tapIn('rx="30" ry="5"')); await __wait(900);
    const lit = !document.querySelector('.c7-fire').classList.contains('out');
    window.dispatchEvent(new Event('blur')); await __wait(1200); window.dispatchEvent(new Event('focus')); await __wait(500);
    const early = __won();
    window.dispatchEvent(new Event('blur')); await __wait(3300); window.dispatchEvent(new Event('focus'));
    await __wait(3400); return 'sans feu: ' + cold + ' / feu: ' + lit + ' / trop tôt: ' + early + ' / ' + __won(); })()`,
  'c7-secoue': `(async () => {
    const flask = document.querySelector('.c7-flask');
    const start = __svgClient(160, 200);
    // Quelques petits gestes d'abord : ils ne comptent pas.
    __pointer(flask, 'pointerdown', start);
    for (let k = 0; k < 12; k++) { __pointer(flask, 'pointermove', { x: start.x + (k % 2 === 0 ? 8 : -8), y: start.y }); await __wait(30); }
    const small = document.querySelector('.c7-fizz-bar .progress-fill').style.width;
    let swings = 0;
    for (; swings < 45 && !document.querySelector('.c7-cork').classList.contains('popped'); swings++) {
      const target = __svgClient(swings % 2 === 0 ? 210 : 110, 200);
      for (let k = 1; k <= 4; k++) { __pointer(flask, 'pointermove', { x: start.x + (target.x - start.x) * k / 4, y: start.y }); await __wait(16); }
    }
    __pointer(flask, 'pointerup', start);
    await __wait(4500); return 'petits gestes: ' + small + ' / ' + swings + ' grands gestes / ' + __won(); })()`,
  'c7-etoiles': `(async () => {
    // Les constellations de chapitre7.js : on cherche un tracé d'un seul trait, puis on touche les étoiles une à une.
    const charts = [
      [[4, 8], [5, 9], [7, 8], [7, 10], [2, 6], [3, 4], [4, 7], [0, 4], [0, 3], [5, 8], [5, 6], [1, 2], [8, 9], [1, 5]],
      [[11, 12], [9, 12], [8, 9], [6, 8], [3, 6], [3, 4], [1, 4], [1, 5], [2, 5], [1, 2], [0, 1], [0, 4], [4, 6], [6, 9], [7, 9], [7, 10], [10, 12], [12, 13]],
      [[0, 3], [2, 3], [2, 7], [6, 7], [6, 10], [10, 14], [11, 14], [11, 15], [15, 16], [12, 16], [8, 12], [4, 8], [4, 5], [5, 9], [8, 9], [8, 13], [12, 13], [11, 12], [10, 11], [7, 10], [3, 7], [1, 3]],
    ];
    function trail(lines, used, at, path) {
      if (path.length === lines.length + 1) return path;
      for (let i = 0; i < lines.length; i++) { if (used[i] || (lines[i][0] !== at && lines[i][1] !== at)) continue;
        used[i] = true; const other = lines[i][0] === at ? lines[i][1] : lines[i][0]; const found = trail(lines, used, other, path.concat(other)); used[i] = false; if (found) return found; }
      return null;
    }
    const wrong = document.querySelectorAll('.c7-star');
    __pointer(wrong[0], 'pointerdown', __center(wrong[0])); __pointer(wrong[3], 'pointerdown', __center(wrong[3])); await __wait(200);
    __click([...document.querySelectorAll('#panel button')].find(b => b.textContent === 'Recommencer')); await __wait(200);
    for (const lines of charts) {
      let path = null;
      for (let s = 0; s < 20 && !path; s++) path = trail(lines, lines.map(() => false), s, [s]);
      const stars = [...document.querySelectorAll('.c7-star')];
      for (const star of path) { __pointer(stars[star], 'pointerdown', __center(stars[star])); await __wait(150); }
      await __wait(2400);
    }
    return __won(); })()`,
  'c7-alambic': `(async () => {
    const bellows = document.querySelector('.hold-button');
    const mercury = document.querySelector('.c7-mercury'); const band = document.querySelector('.c7-band');
    const toValue = y => (262 - y) / 2.02;
    let last = toValue(Number(mercury.getAttribute('y'))); let holding = false; let overflows = 0;
    const end = Date.now() + 70000;
    while (!__won() && Date.now() < end) {
      await __wait(50);
      const t = toValue(Number(mercury.getAttribute('y')));
      const v = (t - last) / 0.05; last = t;
      const high = toValue(Number(band.getAttribute('y'))); const low = toValue(Number(band.getAttribute('y')) + Number(band.getAttribute('height')));
      if (t > 90) overflows++;
      const wanted = t + v * 0.7 < (low + high) / 2;
      if (wanted && !holding) { __pointer(bellows, 'pointerdown', __center(bellows)); holding = true; }
      if (!wanted && holding) { __pointer(bellows, 'pointerup', __center(bellows)); holding = false; }
    }
    if (holding) __pointer(bellows, 'pointerup', __center(bellows));
    await __wait(1500); return document.querySelector('.progress-fill').style.width + ' / ' + __won(); })()`,
  'c7-recette': `(async () => {
    const hint = await __hint2();
    // Toutes les recettes de 4 ingrédients différents parmi 8, gardées tant qu'elles collent avec les bulles vues.
    let candidates = [];
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < 8; c++) for (let d = 0; d < 8; d++) { const r = [a, b, c, d]; if (new Set(r).size === 4) candidates.push(r); }
    const marks = (guess, secret) => guess.map((g, i) => g === secret[i] ? 'gold' : secret.includes(g) ? 'silver' : 'none').join(',');
    const ingredients = [...document.querySelectorAll('.c7-ingredient')];
    const taste = [...document.querySelectorAll('#panel button')].find(b => b.textContent === 'Goûter');
    let tries = 0;
    const end = Date.now() + 60000;
    while (!__won() && Date.now() < end && candidates.length > 0) {
      const guess = candidates[0];
      for (const kind of guess) { __click(ingredients[kind]); await __wait(60); }
      __click(taste); tries++;
      await __wait(2600);
      const rows = document.querySelectorAll('.c7-history-row');
      if (rows.length === 0) continue;
      const seen = [...rows[rows.length - 1].querySelectorAll('.c7-taste')].map(t => t.classList.contains('gold') ? 'gold' : t.classList.contains('silver') ? 'silver' : 'none').join(',');
      candidates = candidates.filter(secret => marks(guess, secret) === seen);
    }
    await __wait(1500); return 'indice: ' + hint.text + ' / ' + tries + ' essais / ' + __won(); })()`,
  'c7-grimoald': `(async () => {
    const status = document.querySelector('.duel-status');
    const colorButtons = [...document.querySelectorAll('.c7-color-button')];
    const throwButton = [...document.querySelectorAll('#panel button')].find(b => b.textContent === 'Lancer !');
    const flasks = [...document.querySelectorAll('.c7-enemy-flask')].map(f => f.parentNode);
    let done = ''; let cupRounds = 0; let doubles = 0;
    const end = Date.now() + 150000;
    while (!__won() && Date.now() < end) {
      await __wait(150);
      const shown = flasks.filter(f => f.style.opacity === '1');
      if (shown.length > 0 && status.textContent !== done && /Manche [12]/.test(status.textContent)) {
        done = status.textContent;
        // La couleur à renvoyer : le mélange des potions que tient Grimoald.
        let mask = 0;
        for (const flask of shown) mask |= __maskOfFill[flask.querySelector('.c7-enemy-liquid').getAttribute('fill')];
        if (shown.length === 2) doubles++;
        await __wait(400);
        for (let b = 0; b < 3; b++) if (mask & (1 << b)) { __click(colorButtons[b]); await __wait(120); }
        __click(throwButton);
        continue;
      }
      const cups = [...document.querySelectorAll('.c7-cup.tap')];
      if (cups.length === 3) { __click(cups.find(c => c.dataset.potion === 'yes')); cupRounds++; await __wait(1500); }
    }
    await __wait(1500); return doubles + ' doubles / ' + cupRounds + ' bonneteaux / ' + __won(); })()`,
};

// Port de Edge : EDGE_PORT pour lancer deux tests en même temps.
const port = Number(process.env.EDGE_PORT) || 9771;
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
  await send('Runtime.evaluate', { expression: helpers + helpersC7 });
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
