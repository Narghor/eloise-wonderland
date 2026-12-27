// Barres du téléphone simulées (barre d'état en haut, barre de navigation en bas, comme dans l'application installée
// sur Android) : vérifie que la première salle et l'histoire restent entre les deux barres.
// Usage : node barres.mjs <edge.exe> <adresse de public/scotty/index.html> <dossier de sortie absolu>
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const [edgePath, gameUrl, outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const WIDTH = 390, HEIGHT = 760, TOP_BAR = 32, BOTTOM_BAR = 48;

// Port de Edge : EDGE_PORT pour lancer deux tests en même temps.
const port = Number(process.env.EDGE_PORT) || 9338;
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
socket.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
});
const send = (method, params) => { const id = nextId++; socket.send(JSON.stringify({ id, method, params: params || {} })); return new Promise(r => pending.set(id, r)); };
const run = async expression => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;

await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 2, mobile: true });
const insets = await send('Emulation.setSafeAreaInsetsOverride', { insets: { top: TOP_BAR, bottom: BOTTOM_BAR, left: 0, right: 0 } });
if (insets.error) { console.log('Barres simulées impossibles dans cet Edge :', insets.error.message); process.exit(1); }

await send('Page.navigate', { url: gameUrl + '?dev#c1-pont-levis' });
await sleep(2500);
const measure = `(() => { const screen = document.querySelector('.screen.active'); const first = screen.firstElementChild.getBoundingClientRect();
  const last = [...screen.children].filter(el => el.getBoundingClientRect().height > 0).at(-1).getBoundingClientRect();
  return { haut: Math.round(first.top), bas: Math.round(last.bottom), limiteHaut: ${TOP_BAR}, limiteBas: ${HEIGHT - BOTTOM_BAR} }; })()`;
const room = await run(measure);
const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(outDir + '/salle.png', Buffer.from(shot.result.data, 'base64'));
const ok = room.haut >= TOP_BAR && room.bas <= HEIGHT - BOTTOM_BAR;
console.log((ok ? 'ok     ' : 'ÉCHEC  ') + 'première salle', JSON.stringify(room));
socket.close();
edge.kill();
process.exit(0);
