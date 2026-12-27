// Pilote Edge headless : ouvre chaque salle, relève les erreurs JS et fait une capture.
// Usage : node shoot.mjs <edge.exe> <index.html> <dossier de sortie> <id1,id2,...> [script à évaluer après chargement]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const [edgePath, indexPath, outDir, idList, extraScript] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
// Port de Edge : EDGE_PORT pour lancer deux tests en même temps.
const port = Number(process.env.EDGE_PORT) || 9333;
const profile = outDir + '/profile';
const edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + profile, '--no-first-run', 'about:blank'], { stdio: 'ignore' });

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let targets = null;
for (let i = 0; i < 120 && !targets; i += 1) {
  await sleep(250);
  try {
    targets = await (await fetch('http://127.0.0.1:' + port + '/json')).json();
  } catch (error) { /* pas encore prêt */ }
}
const page = targets.find(target => target.type === 'page');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(resolve => socket.addEventListener('open', resolve));
let nextId = 1;
const pending = new Map();
const errors = [];
socket.addEventListener('message', event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  }
  if (message.method === 'Runtime.exceptionThrown') {
    errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    errors.push(message.params.args.map(arg => arg.description || arg.value).join(' '));
  }
});
function send(method, params) {
  const id = nextId++;
  socket.send(JSON.stringify({ id, method, params: params || {} }));
  return new Promise(resolve => pending.set(id, resolve));
}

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
await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 680, deviceScaleFactor: 1, mobile: false });

const baseUrl = indexPath.startsWith('http') ? indexPath : pathToFileURL(indexPath).href;
for (const roomId of idList.split(',')) {
  errors.length = 0;
  const url = roomId === 'home' ? baseUrl : baseUrl + '?dev#' + roomId;
  await send('Page.navigate', { url: 'about:blank' });
  await sleep(150);
  await send('Page.navigate', { url });
  await waitForGame();
  await sleep(1200);
  if (extraScript) {
    const result = await send('Runtime.evaluate', { expression: extraScript, awaitPromise: true, returnByValue: true });
    console.log(roomId, 'script ->', JSON.stringify(result.result?.result?.value ?? result.result?.exceptionDetails?.text));
    await sleep(1500);
  }
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(outDir + '/' + roomId + '.png', Buffer.from(shot.result.data, 'base64'));
  console.log(roomId, errors.length ? 'ERREURS: ' + errors.join(' | ') : 'ok');
}
socket.close();
edge.kill();
process.exit(0);
