// Vraie souris (événements CDP) dans la salle des pattes : vérifie que les pattes de l'en-tête se laissent prendre.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const [edgePath, indexPath, outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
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
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: baseUrl + '?dev#c5-pattes' });
await waitForGame();
await sleep(1500);
const evalValue = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.result.value;
const points = await evalValue(`(() => {
  const svg = document.getElementById('scene');
  const toClient = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; const q = p.matrixTransform(svg.getScreenCTM()); return { x: q.x, y: q.y }; };
  const paws = [...document.querySelectorAll('#room-difficulty .paw.on')].map(p => { const r = p.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  return { paws, sockets: [toClient(118, 148), toClient(150, 140), toClient(182, 148)] };
})()`);
console.log(JSON.stringify(points)); console.log(await evalValue(`(() => { const p = ${JSON.stringify(points.paws[0])}; const e = document.elementFromPoint(p.x, p.y); return e.tagName + '.' + (e.getAttribute('class')||'') + ' parent ' + e.parentNode.className; })()`));
const mouse = (type, p) => send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
for (let i = 0; i < 3; i++) {
  const from = points.paws[i], to = points.sockets[i];
  await mouse('mousePressed', from);
  for (let k = 1; k <= 8; k++) { await mouse('mouseMoved', { x: from.x + (to.x - from.x) * k / 8, y: from.y + (to.y - from.y) * k / 8 }); await sleep(20); }
  await mouse('mouseReleased', to);
  await sleep(300);
  console.log(await evalValue(`[...document.querySelectorAll('#room-difficulty .paw')].map(p => p.className).join(' / ') + ' | ' + document.querySelectorAll('.c5-socket.filled').length + ' | flottante ' + !!document.querySelector('.c5-floating-paw')`));
}
await sleep(3500);
console.log('pattes à la vraie souris ->', await evalValue(`document.getElementById('victory').classList.contains('visible')`), errors.length ? errors.join(' | ') : '');
const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync(outDir + '/c5-pattes-souris.png', Buffer.from(shot.result.data, 'base64'));
socket.close(); edge.kill(); process.exit(0);
