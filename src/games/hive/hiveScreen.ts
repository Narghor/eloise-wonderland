import './hive.css';
import { el, topBar } from '../../dom';
import { navigate } from '../../navigation';
import { newSeed } from '../../random';
import { HiveGame } from './hiveGame';
import { HIVE_PRESETS, HIVE_SIZES, MAX_COLORS, MIN_COLORS, generateHive, presetOf, settingsKey, tilesPerCoin, type HiveSettings } from './hiveLogic';
import { hiveIcon } from './hiveArt';
import { loadHive, newCurrent, saveHive, type HiveSave } from './hiveSave';

const PLAY_ROUTE = '#/ruche/jouer';

/** `#/ruche` shows the menu, `#/ruche/jouer` the hive in progress. */
export function renderHive(root: HTMLElement, params: string[]): () => void {
  const save = loadHive();
  const current = save.current;
  if (params[0] === 'jouer' && current) {
    const game = new HiveGame(root, save, current, { again: () => startHive(save, current.settings) });
    return () => game.dispose();
  }
  renderMenu(root, save);
  return () => {};
}

function startHive(save: HiveSave, settings: HiveSettings): void {
  save.current = newCurrent(settings, generateHive(settings, newSeed()));
  saveHive(save);
  navigate(PLAY_ROUTE);
}

/** "Moyen", or "28 alvéoles · 7 couleurs" for settings of her own. */
export function settingsName(settings: HiveSettings): string {
  return presetOf(settings) ?? `${HIVE_SIZES[settings.size]} alvéoles · ${settings.colors} couleurs`;
}

function renderMenu(root: HTMLElement, save: HiveSave): void {
  const refresh = () => {
    saveHive(save);
    root.replaceChildren();
    renderMenu(root, save);
  };
  const menu = el('main', { class: 'hive-menu' });
  const current = save.current;
  if (current) {
    menu.append(
      menuCard('Reprendre ma ruche', `${settingsName(current.settings)} · ${current.score} tuile${current.score > 1 ? 's' : ''} envolée${current.score > 1 ? 's' : ''}`, () => (location.hash = PLAY_ROUTE)),
    );
  }

  const settings = save.settings;
  const presets = choiceRow(
    'Ruches toutes prêtes',
    HIVE_PRESETS.map((preset) => ({ label: preset.name, active: presetOf(settings) === preset.name, pick: () => (save.settings = { ...preset.settings }) })),
    refresh,
  );
  const sizes = choiceRow(
    'Taille de la ruche (alvéoles)',
    HIVE_SIZES.map((cells, size) => ({ label: String(cells), active: settings.size === size, pick: () => (save.settings = { ...settings, size }) })),
    refresh,
  );
  const colors = choiceRow(
    'Couleurs au départ',
    Array.from({ length: MAX_COLORS - MIN_COLORS + 1 }, (_, k) => MIN_COLORS + k).map((count) => ({
      label: String(count),
      active: settings.colors === count,
      pick: () => (save.settings = { ...settings, colors: count }),
    })),
    refresh,
  );

  const record = save.records[settingsKey(settings)] ?? 0;
  const perCoin = tilesPerCoin(settings);
  menu.append(
    presets,
    sizes,
    colors,
    menuCard(
      'Nouvelle ruche',
      `${HIVE_SIZES[settings.size]} alvéoles · ${settings.colors} couleurs` + (record > 0 ? ` · record : ${record}` : ''),
      () => {
        if (!current || confirm('Abandonner la ruche en cours ? Elle ne rapportera rien.')) startHive(save, settings);
      },
    ),
    el('p', {
      class: 'hive-menu-note',
      text: `Une nouvelle couleur arrive toutes les 40 piles. 1 🪙 toutes les ${perCoin} tuiles envolées, à la fin de la partie.`,
    }),
  );
  root.append(el('div', { class: 'hive-screen' }, topBar('La Ruche'), menu));
}

/** A row of buttons like the difficulty picker; picking one saves and redraws the menu. */
function choiceRow(title: string, choices: { label: string; active: boolean; pick: () => void }[], refresh: () => void): HTMLElement {
  const picker = el('div', { class: 'difficulty-picker', role: 'group', 'aria-label': title });
  for (const choice of choices) {
    const button = el('button', { class: `difficulty-button${choice.active ? ' is-active' : ''}`, type: 'button', 'aria-pressed': String(choice.active) }, choice.label);
    button.addEventListener('click', () => {
      if (choice.active) return;
      choice.pick();
      refresh();
    });
    picker.append(button);
  }
  return el('section', { class: 'difficulty' }, el('h2', { text: title }), picker);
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
