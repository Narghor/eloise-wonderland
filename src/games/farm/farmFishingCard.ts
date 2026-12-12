import { el } from '../../dom';
import { playClack, playCoinLand, playFanfare, playPlip, playSplash } from '../casino/fx/sound';
import { FISH, POND_SIZE } from './data/fish';
import { fishIcon, fishShadowSprite, floatSprite, spriteImage, uiIcon } from './farmArt';
import { confetti } from './farmFeedback';
import { catchFish, caught, type Catch } from './farmFishing';
import type { FarmSave } from './farmSave';

// -----------------------------------------------
// THE FISHING CARD (docs/ferme.md 29): cast, wait for the float to dip, strike
// -----------------------------------------------
// Nothing is lost: a strike too early or too late only sends the fish back under the water, it stays in the pond.
// The buttons that cast again are not .farm-btn: those close the card (farmDialogs).

/** How long the float stays down: long enough for a finger, short enough to watch it. */
const BITE_MS = 1100;

export function fishingCard(save: FarmSave, commit: () => void): HTMLElement {
  const box = el('div', { class: 'farm-dialog-box farm-box farm-fishing' });
  let timers: number[] = [];
  const later = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
  const stop = () => {
    timers.forEach((t) => window.clearTimeout(t));
    timers = [];
  };
  // The card leaves the page when closed: no timer may run after it.
  const gone = new MutationObserver(() => {
    if (!box.isConnected) {
      stop();
      gone.disconnect();
    }
  });

  const close = () => el('button', { class: `farm-btn is-wide${save.pond.fish > 0 ? ' is-ghost' : ''}`, type: 'button', text: 'Ranger la canne' });
  const castAgain = (label: string) => {
    const b = el('button', { class: 'farm-cast', type: 'button', text: label });
    b.addEventListener('click', cast);
    return b;
  };
  const left = () => el('p', { class: 'farm-note', text: save.pond.fish > 0 ? `${save.pond.fish} poisson${save.pond.fish > 1 ? 's' : ''} dans l’étang (jusqu’à ${POND_SIZE}).` : 'L’étang est vide pour l’instant : les poissons reviennent tout seuls.' });

  function cast(): void {
    stop();
    if (save.pond.fish <= 0) return book();
    playSplash();
    const float = el('span', { class: 'farm-fish-float' }, spriteImage(floatSprite(), 4));
    const shadow = el('span', { class: 'farm-fish-shadow' }, spriteImage(fishShadowSprite(), 4));
    const hint = el('p', { class: 'farm-note farm-fish-hint', text: 'Attends que le bouchon plonge… puis touche l’eau !' });
    const water = el('button', { class: 'farm-fish-water', type: 'button', 'aria-label': 'Ferrer' }, shadow, float, el('span', { class: 'farm-fish-ring' }));
    let state: 'wait' | 'bite' | 'done' = 'wait';
    water.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (state === 'done') return;
      if (state === 'bite') return land();
      state = 'done';
      stop();
      water.classList.add('is-gone');
      hint.textContent = 'Trop tôt ! Le poisson a filé sous l’eau. Il est toujours dans l’étang.';
      hint.after(castAgain('Relancer'));
    });
    box.replaceChildren(el('h2', { text: 'L’étang de pêche' }), water, hint, left(), close());
    // A shadow comes closer, nibbles once or twice, then the float goes down.
    const wait = 1400 + Math.random() * 2600;
    later(300, () => water.classList.add('is-coming'));
    later(wait - 700, () => {
      water.classList.add('is-nibble');
      playPlip(1);
    });
    later(wait, () => {
      if (state !== 'wait') return;
      state = 'bite';
      water.classList.remove('is-nibble');
      water.classList.add('is-bite');
      playPlip(5);
      hint.textContent = 'Ça mord ! Touche l’eau !';
      later(BITE_MS, () => {
        if (state !== 'bite') return;
        state = 'done';
        water.classList.remove('is-bite');
        water.classList.add('is-gone');
        hint.textContent = 'Il s’est échappé… Il est toujours dans l’étang, retente ta chance !';
        hint.after(castAgain('Relancer'));
      });
    });
    function land(): void {
      state = 'done';
      stop();
      const got = catchFish(save);
      commit();
      if (got) show(got);
    }
  }

  function show(got: Catch): void {
    const golden = got.nuts > 0;
    if (golden) playCoinLand('big');
    else {
      playSplash();
      playClack();
    }
    const first = caught(save, got.fish.id) === 1;
    box.replaceChildren(
      el('div', { class: `farm-fish-catch${golden ? ' is-golden' : ''}` }, el('span', { class: 'farm-rays', 'aria-hidden': 'true' }), spriteImage(fishIcon(got.fish.id), 6)),
      el('h2', { text: golden ? 'Le poisson doré !' : `Une ${got.fish.name.toLowerCase()} !` }),
      ...(first ? [el('span', { class: 'farm-new', text: 'Nouveau dans ton carnet de pêche !' })] : []),
      el('p', { class: 'farm-note', text: golden ? `Il retourne à l’eau en te laissant ${got.nuts.toLocaleString('fr-FR')} Éloisettes. +${got.fish.xp} XP` : `${got.fish.note} Elle part à la grange. +${got.fish.xp} XP` }),
      left(),
      ...(save.pond.fish > 0 ? [castAgain('Relancer la ligne')] : []),
      close(),
    );
    if (golden) {
      playFanfare();
      confetti(box, 36);
    }
  }

  /** What was caught so far: the fishing book. */
  function book(): void {
    box.replaceChildren(
      el('h2', { text: 'L’étang de pêche' }),
      left(),
      el('div', { class: 'farm-fish-book' }, ...FISH.map((f) => {
        const n = caught(save, f.id);
        return el('div', { class: `farm-item${n === 0 ? ' is-missing' : ''}` }, spriteImage(n === 0 ? uiIcon('lock') : fishIcon(f.id), 3), el('span', { text: n === 0 ? '???' : f.name }), el('small', { class: 'farm-note', text: n === 0 ? 'pas encore pêché' : `${n} pêché${n > 1 ? 's' : ''}` }));
      })),
      close(),
    );
  }

  window.setTimeout(() => gone.observe(document.body, { childList: true, subtree: true }));
  if (save.pond.fish > 0) {
    box.append(
      el('h2', { text: 'L’étang de pêche' }),
      el('p', { class: 'farm-note', text: 'Lance ta ligne, attends que le bouchon plonge, puis touche l’eau. Rien n’est perdu : un poisson manqué reste dans l’étang.' }),
      left(),
      castAgain('Lancer la ligne'),
      close(),
    );
  } else book();
  return box;
}
