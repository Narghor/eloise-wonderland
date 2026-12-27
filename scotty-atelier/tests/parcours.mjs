// Parcours complet sur le site construit : accueil du site, tuile Scotty, accueil du jeu, chapitres,
// une salle par chapitre, fin du chapitre 2, bouton retour vers le site, clés du localStorage.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const [edgePath, siteUrl, outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });

// Port de Edge : EDGE_PORT pour lancer deux tests en même temps.
const port = Number(process.env.EDGE_PORT) || 9335;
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
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') errors.push(message.params.entry.text + ' ' + (message.params.entry.url || ''));
});
const send = (method, params) => { const id = nextId++; socket.send(JSON.stringify({ id, method, params: params || {} })); return new Promise(r => pending.set(id, r)); };
const run = async expression => {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  return result.result?.result?.value ?? result.result?.exceptionDetails?.exception?.description;
};
const shoot = async name => {
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(outDir + '/' + name + '.png', Buffer.from(shot.result.data, 'base64'));
};
const step = async (name, expression) => {
  errors.length = 0;
  const value = await run(expression);
  await sleep(300);
  await shoot(name);
  console.log(name.padEnd(22), '->', JSON.stringify(value), errors.length ? ' ERREURS: ' + errors.join(' | ') : '');
};

await send('Runtime.enable');
await send('Page.enable');
await send('Log.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: (await import('node:fs')).readFileSync(new URL('./espion-sons.js', import.meta.url), 'utf8') });
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

const click = `el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }))`;

// 1. Accueil du site, tuile Scotty.
await send('Page.navigate', { url: siteUrl });
await sleep(7000);
await step('1-site-accueil', `(() => {
  const tile = [...document.querySelectorAll('.game-tile')].find(t => t.textContent.includes('Scotty'));
  if (!tile) return 'tuile absente';
  tile.scrollIntoView({ block: 'center' });
  return { href: tile.getAttribute('href'), texte: tile.textContent, famille: tile.closest('section').querySelector('h2').textContent, rang: [...tile.parentElement.children].indexOf(tile) };
})()`);

// 2. Clic sur la tuile : l'accueil du jeu.
errors.length = 0;
await run(`(${click})([...document.querySelectorAll('.game-tile')].find(t => t.textContent.includes('Scotty')))`);
await sleep(2000);
await step('2-jeu-accueil', `({ url: location.pathname, titre: document.title, retour: document.querySelector('.site-back')?.getAttribute('href'), aventures: [...document.querySelectorAll('.adventure-card')].map(c => c.textContent) })`);

// 3. Liste des chapitres.
await run(`(${click})(document.querySelector('.adventure-card:not(.upcoming)'))`);
await sleep(600);
await step('3-chapitres', `[...document.querySelectorAll('.chapter-card')].map(c => c.querySelector('.chapter-title').textContent + ' : ' + (c.querySelector('.chapter-soon') ? 'à venir' : c.querySelectorAll('.room-button').length + ' salles'))`);

// 4. Première salle de chaque chapitre, en partie normale (sans ?dev).
await run(`(${click})(document.querySelector('.room-button'))`);
await sleep(1200);
await step('4-c1-premiere-salle', `(() => { const b = document.getElementById('story-button'); if (document.getElementById('screen-story').classList.contains('active')) { b.click(); } return document.getElementById('story-title').textContent; })()`);
await sleep(1500);
await step('5-c1-salle', `({ salle: document.getElementById('room-label').textContent, but: document.getElementById('room-goal').textContent })`);

await send('Page.navigate', { url: siteUrl + 'scotty/index.html?dev#c2-bocal' });
await sleep(1800);
await step('6-c2-salle', `({ salle: document.getElementById('room-label').textContent, but: document.getElementById('room-goal').textContent })`);

// 5. Fin du chapitre 2 : boss gagné, puis l'écran « la suite arrive bientôt ».
await send('Page.navigate', { url: 'about:blank' });
await sleep(200);
await send('Page.navigate', { url: siteUrl + 'scotty/index.html?dev#c2-chef' });
await sleep(1800);
await step('7-c2-boss-gagne', `(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const tap = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  const chef = document.querySelector('.chef');
  const hit = document.querySelector('.key-hit');
  const end = Date.now() + 20000;
  while (!chef.classList.contains('taste') && Date.now() < end) await wait(40);
  await wait(200); tap(hit); await wait(300);
  const spice = name => [...document.querySelectorAll('.spice-button')].find(b => b.textContent === name);
  for (const name of ['Sel', 'Thym', 'Poivre', 'Sel']) tap(spice(name));
  await wait(1500);
  return document.getElementById('victory').classList.contains('visible');
})()`);
await run(`document.getElementById('victory-button').click()`);
await sleep(800);
await step('8-fin-chapitre-2', `document.getElementById('story-label').textContent + ' / ' + document.getElementById('story-text').textContent`);
await run(`document.getElementById('story-button').click()`);
await sleep(800);
await step('9-suite-bientot', `document.getElementById('story-label').textContent + ' / ' + document.getElementById('story-title').textContent + ' / ' + document.getElementById('story-text').textContent`);

// 6. Bouton retour vers le site, depuis l'accueil du jeu.
await send('Page.navigate', { url: siteUrl + 'scotty/index.html' });
await sleep(1500);
await run(`document.querySelector('.site-back').click()`);
await sleep(5000);
await step('10-retour-site', `({ url: location.pathname, titre: document.title, tuiles: document.querySelectorAll('.game-tile').length, cles: Object.keys(localStorage).sort(), serviceWorker: navigator.serviceWorker.controller ? 'actif' : 'pas encore' })`);

// 7. Le jeu rechargé une fois le service worker du site actif.
await send('Page.navigate', { url: siteUrl + 'scotty/index.html' });
await sleep(2000);
await step('11-jeu-avec-sw', `({ controle: navigator.serviceWorker.controller ? 'par le service worker' : 'non', aventures: document.querySelectorAll('.adventure-card').length, progression: document.querySelector('.adventure-progress')?.textContent })`);

// 8. Son et écran allumé.
await send('Page.navigate', { url: 'about:blank' });
await sleep(200);
await send('Page.navigate', { url: siteUrl + 'scotty/index.html' });
await sleep(1500);
await step('12-accueil-son', `({ bouton: document.getElementById('sound-toggle').textContent, ecranDemande: window.__wake.length })`);
await run(`document.getElementById('sound-toggle').click()`);
await sleep(300);
await step('13-son-coupe', `({ bouton: document.getElementById('sound-toggle').textContent, cle: localStorage.getItem('casino-sound-muted'), muet: Game.isMuted() })`);
await run(`document.getElementById('sound-toggle').click()`);
await sleep(300);
await step('14-son-remis', `({ bouton: document.getElementById('sound-toggle').textContent, cle: localStorage.getItem('casino-sound-muted') })`);
await send('Page.navigate', { url: 'about:blank' });
await sleep(200);
await send('Page.navigate', { url: siteUrl + 'scotty/index.html?dev#c1-parchemin' });
await sleep(1500);
await step('15-salle-ecran', `({ ecranDemande: window.__wake.join(',') })`);
await run(`document.querySelector('.lock .button').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
await sleep(500);
await step('16-mauvais-code', `({ sons: window.__sounds.join(',') })`);
await run(`document.getElementById('room-back').click()`);
await sleep(500);
await step('17-retour-chapitres', `({ ecran: document.querySelector('.screen.active').id })`);
await send('Page.navigate', { url: siteUrl });
await sleep(6000);
await step('18-tuile', `(() => { const t = [...document.querySelectorAll('.game-tile')].find(x => x.textContent.includes('Scotty')); t.scrollIntoView({ block: 'center' }); const img = t.querySelector('img'); return { image: img.getAttribute('src'), chargee: img.complete && img.naturalWidth > 0 }; })()`);

socket.close();
edge.kill();
process.exit(0);
