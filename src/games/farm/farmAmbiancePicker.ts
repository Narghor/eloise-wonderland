import { el } from '../../dom';
import { playPop } from '../casino/fx/sound';
import { AMBIANCES, ambiance, type AmbianceId } from './data/ambiances';
import { project } from './data/projects';
import { spriteImage } from './farmArt';
import { ambiancePreview } from './farmArtAmbiance';
import { currentAmbiance, ownsAmbiance, wearAmbiance } from './farmAmbiance';
import type { FarmSave } from './farmSave';

// -----------------------------------------------
// THE FARM'S AMBIANCE: look at each one, then wear it (docs/ferme.md 34)
// -----------------------------------------------
// Opened from the ⋯ menu. Like the styles' card: a tile only shows the ambiance; the button under the tiles wears it.

/** The card for `dialogs.show`: `changed` runs after the farm put on another ambiance (save it, paint the land again). */
export function ambianceCard(save: FarmSave, changed: () => void): HTMLElement {
  const box = el('div', { class: 'farm-dialog-box farm-box farm-style-picker farm-ambiance-picker' });
  const render = (chosen: AmbianceId) => box.replaceChildren(...cardContent(save, chosen, render, changed));
  render(currentAmbiance(save));
  return box;
}

function cardContent(save: FarmSave, chosen: AmbianceId, render: (id: AmbianceId) => void, changed: () => void): Node[] {
  const worn = currentAmbiance(save);
  const tiles = AMBIANCES.map((a) => {
    const owned = ownsAmbiance(save, a.id);
    const button = el(
      'button',
      { class: `farm-item farm-style-tile${a.id === chosen ? ' is-chosen' : ''}${owned ? '' : ' is-locked'}`, type: 'button' },
      el('div', { class: 'farm-art' }, spriteImage(ambiancePreview(a.id), 1, a.name)),
      el('span', { text: a.name }),
      el('small', { text: a.id === worn ? 'Portée' : owned ? 'À toi' : 'Grand projet' }),
    );
    button.addEventListener('click', () => {
      playPop();
      render(a.id);
    });
    return button;
  });
  const shown = ambiance(chosen);
  return [
    el('h2', { text: 'Ambiance de la ferme' }),
    el('div', { class: 'farm-style-preview' }, spriteImage(ambiancePreview(chosen), 3, shown.name)),
    el('p', { class: 'farm-note', text: shown.blurb }),
    el('div', { class: 'farm-style-tiles' }, ...tiles),
    actionButton(save, chosen, worn, changed),
    el('button', { class: 'farm-btn is-wide is-ghost', type: 'button', text: 'Fermer' }),
  ];
}

/** Wear it, or say where it comes from; a disabled button never closes the card. */
function actionButton(save: FarmSave, chosen: AmbianceId, worn: AmbianceId, changed: () => void): HTMLElement {
  if (chosen === worn) return el('button', { class: 'farm-btn is-wide', type: 'button', disabled: '', text: 'La ferme porte déjà cette ambiance' });
  if (!ownsAmbiance(save, chosen)) {
    const from = ambiance(chosen).project;
    return el('button', { class: 'farm-btn is-wide', type: 'button', disabled: '', text: from ? `Offerte à la fin du projet « ${project(from).name} »` : 'Pas encore à toi' });
  }
  const b = el('button', { class: 'farm-btn is-wide', type: 'button', text: 'Choisir cette ambiance' });
  b.addEventListener('click', () => {
    wearAmbiance(save, chosen);
    changed();
  });
  return b;
}
