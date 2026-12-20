import './yarn.css';
import { el, topBar } from '../../dom';
import { difficultyName, difficultyPicker, type Difficulty } from '../../difficulty';
import { CHALLENGE_DIFFICULTY } from '../../daily/daily';
import { navigate } from '../../navigation';
import { newSeed } from '../../random';
import { YarnGame } from './yarnGame';
import { YARN_TIERS, ballCount, generateYarn } from './yarnLogic';
import { yarnIcon } from './yarnArt';
import { clock, loadYarn, saveYarn, type YarnSave } from './yarnSave';

const PLAY_ROUTE = '#/pelotes/jouer';

/** `#/pelotes` shows the menu, `#/pelotes/jouer` the basket in progress. */
export function renderYarn(root: HTMLElement, params: string[]): () => void {
  const save = loadYarn();
  const current = save.current;
  if (params[0] === 'jouer' && current) {
    const game = new YarnGame(root, save, current, { nextBasket: () => startBasket(save) });
    return () => game.dispose();
  }
  renderMenu(root, save);
  return () => {};
}

function startBasket(save: YarnSave, challenge?: string): void {
  const difficulty: Difficulty = challenge ? CHALLENGE_DIFFICULTY : save.difficulty;
  const level = generateYarn(YARN_TIERS[difficulty], newSeed());
  save.current = {
    number: save.basketsDone + 1,
    difficulty,
    level,
    balls: level.start.map((point) => ({ ...point })),
    seconds: 0,
    challenge,
  };
  saveYarn(save);
  navigate(PLAY_ROUTE);
}

export function startYarnChallenge(day: string): void {
  const save = loadYarn();
  if (save.current && !confirm('Le défi remplace ta pelote en cours. On y va ?')) return;
  startBasket(save, day);
}

function renderMenu(root: HTMLElement, save: YarnSave): void {
  const menu = el('main', { class: 'yarn-menu' });
  if (save.current) {
    menu.append(menuCard('Reprendre ma pelote', `Panier n°${save.current.number} · ⏱ ${clock(save.current.seconds)}`, () => (location.hash = PLAY_ROUTE)));
  }
  const tier = YARN_TIERS[save.difficulty];
  const best = save.bestStars[save.difficulty];
  menu.append(
    difficultyPicker(save.difficulty, (difficulty) => {
      save.difficulty = difficulty;
      saveYarn(save);
      root.replaceChildren();
      renderMenu(root, save);
    }),
    menuCard(`Panier n°${save.basketsDone + 1}`, `${difficultyName(save.difficulty)} · ${ballCount(tier)} pelotes, ${tier.lines * (tier.lines - 2)} fils`, () => {
      if (!save.current || confirm('Abandonner la pelote en cours ?')) startBasket(save);
    }),
    el('p', {
      class: 'yarn-menu-note',
      text:
        save.basketsDone === 0
          ? 'Fais glisser les pelotes jusqu’à ce que plus aucun fil ne se croise.'
          : `${save.basketsDone} panier${save.basketsDone > 1 ? 's' : ''} démêlé${save.basketsDone > 1 ? 's' : ''}` +
            (best > 0 ? ` · meilleur score ici : ${'★'.repeat(best)}${'☆'.repeat(3 - best)}` : ''),
    }),
  );
  root.append(el('div', { class: 'yarn-screen' }, topBar('Pelotes emmêlées'), menu));
}

function menuCard(title: string, hint: string, onClick: () => void): HTMLButtonElement {
  const icon = el('span', { class: 'yarn-menu-icon', 'aria-hidden': 'true' });
  icon.innerHTML = yarnIcon();
  const card = el(
    'button',
    { class: 'menu-card', type: 'button' },
    icon,
    el('span', { class: 'menu-card-text' }, el('strong', { text: title }), el('span', { class: 'menu-card-hint', text: hint })),
  );
  card.addEventListener('click', onClick);
  return card;
}
