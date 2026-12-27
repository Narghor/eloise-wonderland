// Le joueur qui fait n'importe quoi : dans chaque salle, touche au hasard les éléments de la scène, les boutons du
// panneau et les objets du sac, glisse des objets n'importe où, appuie sur la scène, sans jamais demander d'indice
// ni passer la salle. Une salle qu'il gagne se résout en « spammant » sans réfléchir : à revoir.
// Usage : node hasard.mjs <edge.exe> <adresse de la page du jeu> <dossier de sortie absolu> <id1,id2,...> [secondes par salle, 45 par défaut]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const [edgePath, gameUrl, outDir, idList, secondsText] = process.argv.slice(2);
const seconds = Number(secondsText) || 45;
mkdirSync(outDir, { recursive: true });

// Port de Edge : EDGE_PORT pour lancer deux tests en même temps.
const port = Number(process.env.EDGE_PORT) || 9339;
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
const waitForGame = async () => {
  for (let i = 0; i < 150; i += 1) {
    const answer = await send('Runtime.evaluate', { expression: "!!document.getElementById('home-cat') && document.getElementById('home-cat').childElementCount > 0", returnByValue: true });
    if (answer.result?.result?.value === true) return;
    await sleep(100);
  }
};

const monkey = `(async durationMs => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const won = () => document.getElementById('victory').classList.contains('visible');
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const center = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const pointer = (el, type, p) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: p.x, clientY: p.y, pointerId: 1, isPrimary: true }));
  const svg = document.getElementById('scene');
  const randomPoint = () => { const r = svg.getBoundingClientRect(); return { x: r.left + Math.random() * r.width, y: r.top + Math.random() * r.height }; };
  const start = Date.now();
  let actions = 0;
  while (Date.now() - start < durationMs && !won()) {
    const elements = [...document.querySelectorAll('#scene .tap, #scene .draggable, #panel button, #bag .slot')].filter(el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && !el.disabled;
    });
    const roll = Math.random();
    if (elements.length === 0 || roll < 0.1) {
      const p = randomPoint();
      pointer(svg, 'pointerdown', p);
      await wait(100 + Math.random() * 700);
      pointer(svg, 'pointerup', p);
    } else {
      const el = pick(elements);
      if (el.classList.contains('draggable') && Math.random() < 0.6) {
        const from = center(el);
        const to = randomPoint();
        pointer(el, 'pointerdown', from);
        for (let i = 1; i <= 5; i++) { pointer(el, 'pointermove', { x: from.x + (to.x - from.x) * i / 5, y: from.y + (to.y - from.y) * i / 5 }); await wait(15); }
        pointer(el, 'pointerup', to);
      } else {
        const p = center(el);
        pointer(el, 'pointerdown', p);
        pointer(el, 'pointerup', p);
        el.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: p.x, clientY: p.y }));
      }
    }
    actions += 1;
    await wait(80);
  }
  await wait(1500);
  return { gagne: won(), actions, secondes: Math.round((Date.now() - start) / 1000) };
})(${seconds * 1000})`;

await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
for (const roomId of idList.split(',')) {
  await send('Page.navigate', { url: 'about:blank' });
  await sleep(150);
  await send('Page.navigate', { url: gameUrl + '?dev#' + roomId });
  await waitForGame();
  await sleep(800);
  const result = (await send('Runtime.evaluate', { expression: monkey, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(outDir + '/' + roomId + '.png', Buffer.from(shot.result.data, 'base64'));
  const verdict = result?.gagne ? 'GAGNÉE AU HASARD' : 'résiste';
  console.log(roomId.padEnd(16), verdict.padEnd(17), JSON.stringify(result));
}
socket.close();
edge.kill();
process.exit(0);
