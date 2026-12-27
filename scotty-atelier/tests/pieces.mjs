// Pièces de Scotty pour le compagnon, sur le site construit : première réussite payée, salle rejouée ou passée
// non payée, versement par l'accueil du site une seule fois, sauvegarde de Scotty remise à zéro sans nouveau versement.
// Usage : node pieces.mjs <edge.exe> <adresse du site construit, finie par /> <dossier de sortie absolu>
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const [edgePath, siteUrl, outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });

// Port de Edge : EDGE_PORT pour lancer deux tests en même temps.
const port = Number(process.env.EDGE_PORT) || 9336;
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
const run = async expression => {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  return result.result?.result?.value ?? result.result?.exceptionDetails?.exception?.description;
};
const open = async url => {
  await send('Page.navigate', { url: 'about:blank' });
  await sleep(200);
  await send('Page.navigate', { url });
  await sleep(2500);
};
let failures = 0;
const check = async (name, expression, expected) => {
  const value = await run(expression);
  const ok = JSON.stringify(value) === JSON.stringify(expected);
  if (!ok) failures += 1;
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(outDir + '/' + name + '.png', Buffer.from(shot.result.data, 'base64'));
  console.log((ok ? 'ok     ' : 'ÉCHEC  ') + name.padEnd(26), JSON.stringify(value), ok ? '' : ' attendu ' + JSON.stringify(expected), errors.length ? ' ERREURS: ' + errors.join(' | ') : '');
  errors.length = 0;
};

await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

const game = siteUrl + 'scotty/index.html?dev#';
const coinsEarned = `(JSON.parse(localStorage.getItem('scotty-v1') || '{}').coinsEarned || 0)`;
const siteState = `(() => { const games = JSON.parse(localStorage.getItem('mini-jeux.save') || '{"games":{}}').games;
  return { pieces: games.companion ? games.companion.coins : 0, verse: games.scotty ? games.scotty.coinsPaid : 0, bandeau: [...document.querySelectorAll('.casino-gift-toast')].map(t => t.textContent).filter(text => text.includes('Scotty')).join(' / ') }; })()`;
const victory = `(async () => { const end = Date.now() + 10000; while (!document.getElementById('victory').classList.contains('visible') && Date.now() < end) await new Promise(r => setTimeout(r, 100));
  return { victoire: document.getElementById('victory').classList.contains('visible'), pieces: document.getElementById('victory-coins').textContent, compteur: ${coinsEarned} }; })()`;
const click = `el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }))`;
// Salle 1 (facile, 5 pièces) : le buisson puis le levier.
const solveDrawbridge = `(() => { (${click})(document.querySelector('.bush')); (${click})(document.querySelector('.lever-handle')); })()`;
// Salle 3 (facile depuis la version douce, 5 pièces) : le code du cadenas, calculé comme le jeu.
const solveParchment = `(() => { const secret = Game.logic.lock.generate({ digitCount: 3, isHardPick: false, isPruned: true }, Game.createRandom(Game.hashText('c1-parchemin'))).secret;
  const wheels = document.querySelectorAll('.wheel');
  for (let p = 0; p < 3; p++) { for (let k = 0; k < Number(secret[p]); k++) (${click})(wheels[p].querySelector('.arrow')); }
  (${click})(document.querySelector('.lock .button')); })()`;
// Passer la salle : tous les indices, puis « passer ».
const skipRoom = `(() => { document.getElementById('hint-button').click(); for (let i = 0; i < 10 && document.getElementById('hint-modal').classList.contains('visible'); i++) document.getElementById('hint-next').click();
  return { victoire: document.getElementById('victory').classList.contains('visible'), titre: document.getElementById('victory-title').textContent, pieces: document.getElementById('victory-coins').textContent, compteur: ${coinsEarned} }; })()`;

await open(siteUrl);
await check('1-accueil-neuf', siteState, { pieces: 0, verse: 0, bandeau: '' });

await open(game + 'c1-pont-levis');
await run(solveDrawbridge);
await check('2-premiere-reussite', victory, { victoire: true, pieces: '+5 pièces pour ton compagnon', compteur: 5 });

await open(game + 'c1-pont-levis');
await run(solveDrawbridge);
await check('3-salle-rejouee', victory, { victoire: true, pieces: '', compteur: 5 });

await open(game + 'c1-parchemin');
await check('4-salle-passee', skipRoom, { victoire: true, titre: 'Salle passée', pieces: '', compteur: 5 });

await open(game + 'c1-parchemin');
await run(solveParchment);
await check('5-passee-puis-reussie', victory, { victoire: true, pieces: '+5 pièces pour ton compagnon', compteur: 10 });

await open(siteUrl);
await check('6-accueil-verse', siteState, { pieces: 10, verse: 10, bandeau: '🎁Scotty t’a rapporté +10 pièces !' });

await open(siteUrl);
await check('7-accueil-une-seule-fois', siteState, { pieces: 10, verse: 10, bandeau: '' });

await run(`localStorage.removeItem('scotty-v1')`);
await open(game + 'c1-pont-levis');
await run(solveDrawbridge);
await check('8-scotty-remis-a-zero', victory, { victoire: true, pieces: '+5 pièces pour ton compagnon', compteur: 5 });
await open(siteUrl);
await check('9-pas-de-nouveau-versement', siteState, { pieces: 10, verse: 10, bandeau: '' });

console.log(failures === 0 ? 'TOUT EST BON' : failures + ' ÉCHEC(S)');
socket.close();
edge.kill();
process.exit(0);
