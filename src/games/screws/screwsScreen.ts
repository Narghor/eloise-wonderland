import './screws.css';
import { el, topBar } from '../../dom';
import { difficultyName, difficultyPicker, type Difficulty } from '../../difficulty';
import { CHALLENGE_DIFFICULTY } from '../../daily/daily';
import { navigate } from '../../navigation';
import { newSeed } from '../../random';
import { ScrewsGame } from './screwsGame';
import { SCREWS_TIERS, generateScrews } from './screwsLogic';
import { screwsIcon } from './screwsArt';
import { loadScrews, saveScrews, type ScrewsSave } from './screwsSave';

const PLAY_ROUTE = '#/vis/jouer';

/** `#/vis` shows the menu, `#/vis/jouer` the board in progress. */
export function renderScrews(root: HTMLElement, params: string[]): () => void {
  const save = loadScrews();
  const current = save.current;
  if (params[0] === 'jouer' && current) {
    const game = new ScrewsGame(root, save, current, {
      nextBoard: () => startBoard(save),
      retry: () => {
        current.taps = [];
        saveScrews(save);
        navigate(PLAY_ROUTE);
      },
    });
    return () => game.dispose();
  }
  renderMenu(root, save);
  return () => {};
}

function startBoard(save: ScrewsSave, challenge?: string): void {
  const difficulty: Difficulty = challenge ? CHALLENGE_DIFFICULTY : save.difficulty;
  save.current = {
    number: save.boardsDone + 1,
    difficulty,
    level: generateScrews(SCREWS_TIERS[difficulty], newSeed()),
    taps: [],
    challenge,
  };
  saveScrews(save);
  navigate(PLAY_ROUTE);
}

/** Today's challenge already started is taken back where it was. */
export function startScrewsChallenge(day: string): void {
  const save = loadScrews();
  if (save.current?.challenge === day) {
    navigate(PLAY_ROUTE);
    return;
  }
  if (save.current && !confirm('Le défi remplace ton niveau en cours. On y va ?')) return;
  startBoard(save, day);
}

function renderMenu(root: HTMLElement, save: ScrewsSave): void {
  const menu = el('main', { class: 'screws-menu' });
  if (save.current) {
    const taken = save.current.taps.length;
    menu.append(menuCard('Reprendre mon niveau', `Niveau ${save.current.number} · ${taken} vis dévissée${taken > 1 ? 's' : ''}`, () => (location.hash = PLAY_ROUTE)));
  }
  const tier = SCREWS_TIERS[save.difficulty];
  const best = save.bestStars[save.difficulty];
  menu.append(
    difficultyPicker(save.difficulty, (difficulty) => {
      save.difficulty = difficulty;
      saveScrews(save);
      root.replaceChildren();
      renderMenu(root, save);
    }),
    menuCard(`Niveau ${save.boardsDone + 1}`, `${difficultyName(save.difficulty)} · ${tier.boxes * 3} vis, ${tier.colors} couleurs, réserve de ${tier.reserve}`, () => {
      if (!save.current || confirm('Abandonner le niveau en cours ?')) startBoard(save);
    }),
    el('p', {
      class: 'screws-menu-note',
      text:
        save.boardsDone === 0
          ? 'Dévisse les vis dans le bon ordre pour remplir toutes les boîtes.'
          : `${save.boardsDone} niveau${save.boardsDone > 1 ? 'x' : ''} réussi${save.boardsDone > 1 ? 's' : ''}` +
            (best > 0 ? ` · meilleur score ici : ${'★'.repeat(best)}${'☆'.repeat(3 - best)}` : ''),
    }),
  );
  root.append(el('div', { class: 'screws-screen' }, topBar('Vis à vis'), menu));
}

function menuCard(title: string, hint: string, onClick: () => void): HTMLButtonElement {
  const icon = el('span', { class: 'screws-menu-icon', 'aria-hidden': 'true' });
  icon.innerHTML = screwsIcon();
  const card = el(
    'button',
    { class: 'menu-card', type: 'button' },
    icon,
    el('span', { class: 'menu-card-text' }, el('strong', { text: title }), el('span', { class: 'menu-card-hint', text: hint })),
  );
  card.addEventListener('click', onClick);
  return card;
}
