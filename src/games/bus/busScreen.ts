import './bus.css';
import { el, topBar } from '../../dom';
import { difficultyName, difficultyPicker, type Difficulty } from '../../difficulty';
import { CHALLENGE_DIFFICULTY } from '../../daily/daily';
import { navigate } from '../../navigation';
import { showLoading } from '../../loading';
import { newSeed } from '../../random';
import { BusGame } from './busGame';
import { BUS_TIERS, generateBus, startState } from './busLogic';
import { BUS_SKINS, busIcon, depotBusSvg } from './busArt';
import { activeSkin, levelOf, loadBus, saveBus, savedLevel, savedState, skinWon, type BusSave, type SavedLevel } from './busSave';
import type { NextLevel, NextRequest } from './busWorker';

const PLAY_ROUTE = '#/bus/jouer';

/** `#/bus` shows the menu, `#/bus/jouer` the level in progress. */
export function renderBus(root: HTMLElement, params: string[]): () => void {
  const save = loadBus();
  const current = save.current;
  if (params[0] === 'jouer' && current) {
    const game = new BusGame(root, save, current, { nextRide: () => startRide(save), restartRide: () => navigate(PLAY_ROUTE) });
    prepareNext(save);
    return () => game.dispose();
  }
  renderMenu(root, save);
  prepareNext(save);
  return () => {};
}

// -----------------------------------------------
// THE NEXT LEVEL, MADE IN ADVANCE
// -----------------------------------------------
// A hard level is picked among many tries: a worker does it while the player plays or looks at the
// menu. If it is not ready (or workers are not there), the level is made at once, with fewer tries.

/** The save the screen is using now: the one the next level goes into. */
let live: BusSave | null = null;
let worker: Worker | null = null;
/** The difficulty the worker is busy with, if any. */
let preparingFor: number | null = null;
/** A level asked for while the worker was still busy with it: started as soon as it is ready. */
let whenReady: (() => void) | null = null;
/** The wait for that level, cut short after WAIT_MS. */
let waitTimer = 0;
/** How long a level asked for waits for the worker before being made at once. */
const WAIT_MS = 6000;

function prepareNext(save: BusSave): void {
  live = save;
  if (preparingFor !== null || save.next?.difficulty === save.difficulty) return;
  try {
    worker ??= new Worker(new URL('./busWorker.ts', import.meta.url), { type: 'module' });
  } catch {
    return;
  }
  worker.onmessage = (event: MessageEvent<NextLevel>) => {
    preparingFor = null;
    if (!live) return;
    live.next = { difficulty: event.data.difficulty as BusSave['difficulty'], level: event.data.level };
    saveBus(live);
    const go = whenReady;
    whenReady = null;
    // Otherwise the difficulty may have changed meanwhile: get one ready for it.
    if (go) go();
    else prepareNext(live);
  };
  worker.onerror = () => {
    preparingFor = null;
    const go = whenReady;
    whenReady = null;
    go?.();
  };
  preparingFor = save.difficulty;
  const request: NextRequest = { difficulty: save.difficulty, seed: newSeed() };
  worker.postMessage(request);
}

/** Said in the loading popup while a level is being made. */
const WAIT_TEXT = 'Je choisis un bon niveau…';

/** The level made in advance, else (`patient`) the one the worker is making (a few seconds at most, said in the loading popup), else one made at once. */
function startRide(save: BusSave, patient = true): void {
  const difficulty = save.difficulty;
  if (patient && save.next?.difficulty !== difficulty && preparingFor === difficulty) {
    if (whenReady) return;
    const go = (wait: boolean) => {
      // Gone elsewhere meanwhile: nothing to start.
      if (!location.hash.startsWith('#/bus')) return;
      startRide(live ?? save, wait);
    };
    showLoading(WAIT_TEXT, {
      icon: busIcon(),
      onCancel: () => {
        window.clearTimeout(waitTimer);
        whenReady = null;
      },
    });
    waitTimer = window.setTimeout(() => {
      whenReady = null;
      go(false);
    }, WAIT_MS);
    whenReady = () => {
      window.clearTimeout(waitTimer);
      go(false);
    };
    return;
  }
  const ready = save.next?.difficulty === difficulty ? save.next.level : null;
  save.next = null;
  beginRide(save, difficulty, ready);
}

/** `ready`: a level made in advance, or null to make one at once (fewer tries: under a tenth of a second on PC, no popup). */
function beginRide(save: BusSave, difficulty: Difficulty, ready: SavedLevel | null, challenge?: string): void {
  const made = ready ? null : generateBus(BUS_TIERS[difficulty], newSeed());
  const level = ready ? levelOf(ready) : made!.level;
  save.current = {
    number: save.ridesDone + 1,
    difficulty,
    level: ready ?? savedLevel(made!.level, made!.scale),
    state: savedState(startState(level)),
    jams: 0,
    challenge,
  };
  saveBus(save);
  navigate(PLAY_ROUTE);
}

export function startBusChallenge(day: string): void {
  const save = loadBus();
  if (save.current && !confirm('Le défi remplace ton niveau en cours. On y va ?')) return;
  // A level still awaited from the menu must not replace the challenge when it comes.
  window.clearTimeout(waitTimer);
  whenReady = null;
  // The worker now saves into this save, not into one the menu left behind.
  live = save;
  // A level made in advance at this difficulty is used; one made for another stays for later.
  const ready = save.next?.difficulty === CHALLENGE_DIFFICULTY ? save.next.level : null;
  if (ready) save.next = null;
  beginRide(save, CHALLENGE_DIFFICULTY, ready, day);
}

function renderMenu(root: HTMLElement, save: BusSave): void {
  const menu = el('main', { class: 'bus-menu' });
  if (save.current) {
    const waiting = BusGame.waitingIn(save.current);
    menu.append(menuCard('Reprendre mon niveau', `Niveau ${save.current.number} · encore ${waiting} passager${waiting > 1 ? 's' : ''}`, () => (location.hash = PLAY_ROUTE)));
  }
  const tier = BUS_TIERS[save.difficulty];
  // The road takes about a tenth of the picture.
  const people = Math.round(((tier.modelSize * tier.scale) ** 2 * 0.9) / 10) * 10;
  const best = save.bestStars[save.difficulty];
  const newRide = menuCard(`Niveau ${save.ridesDone + 1}`, `${difficultyName(save.difficulty)} · environ ${people} passagers, ${tier.roadCap} bus sur la route${tier.mystery > 0 ? ', bus mystère' : ''}`, () => {
    if (save.current && !confirm('Abandonner le niveau en cours ?')) return;
    startRide(save);
  });
  menu.append(
    difficultyPicker(save.difficulty, (difficulty) => {
      save.difficulty = difficulty;
      saveBus(save);
      root.replaceChildren();
      renderMenu(root, save);
      prepareNext(save);
    }),
    newRide,
    el('p', {
      class: 'bus-menu-note',
      text:
        save.ridesDone === 0
          ? 'Envoie les bus sur la route pour faire monter toute la foule, sans boucher la route !'
          : `${save.ridesDone} niveau${save.ridesDone > 1 ? 'x' : ''} réussi${save.ridesDone > 1 ? 's' : ''}` +
            (best > 0 ? ` · meilleur score ici : ${'★'.repeat(best)}${'☆'.repeat(3 - best)}` : ''),
    }),
  );
  menu.append(garage(save, () => {
    root.replaceChildren();
    renderMenu(root, save);
  }));
  root.append(el('div', { class: 'bus-screen' }, topBar('Bus Bazar'), menu));
}

/** The bus looks: the ones won can be picked, the others say how many levels they need. */
function garage(save: BusSave, redraw: () => void): HTMLElement {
  const chosen = activeSkin(save);
  const grid = el('div', { class: 'bus-garage-grid' });
  for (const skin of BUS_SKINS) {
    const won = skinWon(save, skin.id);
    const icon = el('span', { class: 'bus-skin-icon', 'aria-hidden': 'true' });
    icon.innerHTML = depotBusSvg('#3a86ff', 24, skin.id);
    const button = el(
      'button',
      { class: `bus-skin${skin.id === chosen ? ' is-chosen' : ''}${won ? '' : ' is-locked'}`, type: 'button', 'aria-pressed': String(skin.id === chosen) },
      icon,
      el('span', { class: 'bus-skin-name', text: won ? skin.name : `🔒 ${skin.unlock} niveaux` }),
    );
    button.disabled = !won;
    button.addEventListener('click', () => {
      save.skin = skin.id;
      saveBus(save);
      redraw();
    });
    grid.append(button);
  }
  return el('section', { class: 'bus-garage' }, el('h2', { class: 'bus-garage-title', text: 'Mon bus' }), grid);
}

function menuCard(title: string, hint: string, onClick: () => void): HTMLButtonElement {
  const icon = el('span', { class: 'bus-menu-icon', 'aria-hidden': 'true' });
  icon.innerHTML = busIcon();
  const card = el(
    'button',
    { class: 'menu-card', type: 'button' },
    icon,
    el('span', { class: 'menu-card-text' }, el('strong', { text: title }), el('span', { class: 'menu-card-hint', text: hint })),
  );
  card.addEventListener('click', onClick);
  return card;
}
