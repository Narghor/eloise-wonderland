import './hive.css';
import { el, topBar } from '../../dom';
import { difficultyName, difficultyPicker } from '../../difficulty';
import { navigate } from '../../navigation';
import { newSeed } from '../../random';
import { HiveGame } from './hiveGame';
import { HIVE_RULES, HIVE_TIERS, generateHive } from './hiveLogic';
import { hiveIcon } from './hiveArt';
import { loadHive, saveHive, type HiveSave } from './hiveSave';

const PLAY_ROUTE = '#/ruche/jouer';

/** `#/ruche` shows the menu, `#/ruche/jouer` the hive in progress. */
export function renderHive(root: HTMLElement, params: string[]): () => void {
  const save = loadHive();
  const current = save.current;
  if (params[0] === 'jouer' && current) {
    const game = new HiveGame(root, save, current, {
      nextHive: () => startHive(save),
      retry: () => {
        current.moves = [];
        current.rules = HIVE_RULES;
        saveHive(save);
        navigate(PLAY_ROUTE);
      },
    });
    return () => game.dispose();
  }
  renderMenu(root, save);
  return () => {};
}

function startHive(save: HiveSave): void {
  const difficulty = save.difficulty;
  save.current = {
    number: save.hivesDone + 1,
    difficulty,
    level: generateHive(HIVE_TIERS[difficulty], newSeed()),
    moves: [],
    rules: HIVE_RULES,
  };
  saveHive(save);
  navigate(PLAY_ROUTE);
}

function renderMenu(root: HTMLElement, save: HiveSave): void {
  const menu = el('main', { class: 'hive-menu' });
  if (save.current) {
    const set = save.current.moves.length;
    menu.append(menuCard('Reprendre ma ruche', `Ruche n°${save.current.number} · ${set} pile${set > 1 ? 's' : ''} posée${set > 1 ? 's' : ''}`, () => (location.hash = PLAY_ROUTE)));
  }
  const tier = HIVE_TIERS[save.difficulty];
  const best = save.bestStars[save.difficulty];
  menu.append(
    difficultyPicker(save.difficulty, (difficulty) => {
      save.difficulty = difficulty;
      saveHive(save);
      root.replaceChildren();
      renderMenu(root, save);
    }),
    menuCard(
      `Ruche n°${save.hivesDone + 1}`,
      `${difficultyName(save.difficulty)} · ${tier.goal} tuiles à faire s’envoler, ${tier.colors} couleurs` + (tier.honey > 0 ? `, ${tier.honey} alvéoles de miel` : ''),
      () => {
        if (!save.current || confirm('Abandonner la ruche en cours ?')) startHive(save);
      },
    ),
    el('p', {
      class: 'hive-menu-note',
      text:
        save.hivesDone === 0
          ? 'Rassemble les couleurs : 10 tuiles pareilles en haut d’une pile s’envolent.'
          : `${save.hivesDone} ruche${save.hivesDone > 1 ? 's' : ''} dorée${save.hivesDone > 1 ? 's' : ''}` +
            (best > 0 ? ` · meilleur score ici : ${'★'.repeat(best)}${'☆'.repeat(3 - best)}` : ''),
    }),
  );
  root.append(el('div', { class: 'hive-screen' }, topBar('La Ruche'), menu));
}

function menuCard(title: string, hint: string, onClick: () => void): HTMLButtonElement {
  const icon = el('span', { class: 'hive-menu-icon', 'aria-hidden': 'true' });
  icon.innerHTML = hiveIcon();
  const card = el(
    'button',
    { class: 'menu-card', type: 'button' },
    icon,
    el('span', { class: 'menu-card-text' }, el('strong', { text: title }), el('span', { class: 'menu-card-hint', text: hint })),
  );
  card.addEventListener('click', onClick);
  return card;
}
