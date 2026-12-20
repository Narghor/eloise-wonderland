import './islands.css';
import { el, topBar } from '../../dom';
import { difficultyName, difficultyPicker, type Difficulty } from '../../difficulty';
import { CHALLENGE_DIFFICULTY } from '../../daily/daily';
import { navigate } from '../../navigation';
import { newSeed } from '../../random';
import { IslandsGame } from './islandsGame';
import { ISLANDS_TIERS, generateIslands } from './islandsLogic';
import { islandsIcon } from './islandsArt';
import { loadIslands, saveIslands, type IslandsSave } from './islandsSave';

const PLAY_ROUTE = '#/archipel/jouer';

/** `#/archipel` shows the menu, `#/archipel/jouer` the archipelago in progress. */
export function renderIslands(root: HTMLElement, params: string[]): () => void {
  const save = loadIslands();
  const current = save.current;
  if (params[0] === 'jouer' && current) {
    const game = new IslandsGame(root, save, current, { nextArchipelago: () => startArchipelago(save) });
    return () => game.dispose();
  }
  renderMenu(root, save);
  return () => {};
}

function startArchipelago(save: IslandsSave, challenge?: string): void {
  const difficulty: Difficulty = challenge ? CHALLENGE_DIFFICULTY : save.difficulty;
  save.current = {
    number: save.archipelagosDone + 1,
    difficulty,
    level: generateIslands(ISLANDS_TIERS[difficulty], newSeed()),
    bridges: [],
    mistakes: 0,
    resets: 0,
    challenge,
  };
  saveIslands(save);
  navigate(PLAY_ROUTE);
}

/** Today's challenge already started is taken back where it was. */
export function startIslandsChallenge(day: string): void {
  const save = loadIslands();
  if (save.current?.challenge === day) {
    navigate(PLAY_ROUTE);
    return;
  }
  if (save.current && !confirm('Le défi remplace ton archipel en cours. On y va ?')) return;
  startArchipelago(save, day);
}

function renderMenu(root: HTMLElement, save: IslandsSave): void {
  const menu = el('main', { class: 'islands-menu' });
  if (save.current) {
    const placed = save.current.bridges.reduce((sum, [, , n]) => sum + n, 0);
    menu.append(menuCard('Reprendre mon archipel', `Archipel n°${save.current.number} · ${placed} pont${placed > 1 ? 's' : ''} posé${placed > 1 ? 's' : ''}`, () => (location.hash = PLAY_ROUTE)));
  }
  const tier = ISLANDS_TIERS[save.difficulty];
  const best = save.bestStars[save.difficulty];
  menu.append(
    difficultyPicker(save.difficulty, (difficulty) => {
      save.difficulty = difficulty;
      saveIslands(save);
      root.replaceChildren();
      renderMenu(root, save);
    }),
    menuCard(`Archipel n°${save.archipelagosDone + 1}`, `${difficultyName(save.difficulty)} · ${tier.islands} îles sur ${tier.size} × ${tier.size}`, () => {
      if (!save.current || confirm('Abandonner l’archipel en cours ?')) startArchipelago(save);
    }),
    el('p', {
      class: 'islands-menu-note',
      text:
        save.archipelagosDone === 0
          ? 'Relie toutes les îles avec le bon nombre de ponts.'
          : `${save.archipelagosDone} archipel${save.archipelagosDone > 1 ? 's' : ''} relié${save.archipelagosDone > 1 ? 's' : ''}` +
            (best > 0 ? ` · meilleur score ici : ${'★'.repeat(best)}${'☆'.repeat(3 - best)}` : ''),
    }),
  );
  root.append(el('div', { class: 'islands-screen' }, topBar('Archipel'), menu));
}

function menuCard(title: string, hint: string, onClick: () => void): HTMLButtonElement {
  const icon = el('span', { class: 'islands-menu-icon', 'aria-hidden': 'true' });
  icon.innerHTML = islandsIcon();
  const card = el(
    'button',
    { class: 'menu-card', type: 'button' },
    icon,
    el('span', { class: 'menu-card-text' }, el('strong', { text: title }), el('span', { class: 'menu-card-hint', text: hint })),
  );
  card.addEventListener('click', onClick);
  return card;
}
