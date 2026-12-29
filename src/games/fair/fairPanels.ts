import { el } from '../../dom';
import { BRANCH_NAMES, CURRENCY, SEASON, TALENTS, TALENT_IDS, type TalentBranch, type TalentId } from './config';
import { hasTalent, spentForNextStar, starsFor, type FairState } from './logic/state';
import { exportFair, exportJournal, importFair } from './save';

// -----------------------------------------------
// THE FAIR'S DIALOGS: end of season, talents, settings
// -----------------------------------------------

interface SheetButton {
  label: string;
  primary?: boolean;
  disabled?: boolean;
  /** Return false to keep the sheet open. */
  action: () => boolean | void;
}

/** A dialog in the fair's style; it closes with its buttons, a tap outside, or when the screen changes. */
export function openSheet(title: string, content: Node[], buttons: SheetButton[]): () => void {
  const footer = el('div', { class: 'fair-sheet-footer' });
  const dialog = el('dialog', { class: 'fair-sheet' }, el('h2', { text: title }), el('div', { class: 'fair-sheet-body' }, ...content), footer);
  const close = (): void => dialog.close();
  for (const button of buttons) {
    const node = el('button', { class: `fair-sheet-button${button.primary ? ' is-primary' : ''}`, type: 'button', text: button.label });
    node.disabled = button.disabled === true;
    node.addEventListener('click', () => {
      if (button.action() !== false) close();
    });
    footer.append(node);
  }
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });
  window.addEventListener('hashchange', close);
  dialog.addEventListener('close', () => {
    window.removeEventListener('hashchange', close);
    dialog.remove();
  });
  document.body.append(dialog);
  dialog.showModal();
  dialog.scrollTop = 0;
  return close;
}

/** Shows what ending the season gives and keeps, then ends it on confirmation. */
export function openSeasonEnd(state: FairState, onConfirm: () => void): void {
  const stars = starsFor(state.season.spent);
  const next = spentForNextStar(state.season.spent);
  openSheet(
    `Terminer la saison ${state.season.number} ?`,
    [
      el('p', { class: 'fair-sheet-big', text: `+${stars} ⭐` }),
      el('p', { text: `Tu as dépensé ${state.season.spent.toLocaleString('fr-FR')} ${CURRENCY} pour construire ta fête. Encore ${next.toLocaleString('fr-FR')} et tu gagnerais une étoile de plus.` }),
      el('p', { text: 'Repartent de zéro : tes confettis, tes stands, ton robot et tes améliorations.' }),
      el('p', { text: 'Tu gardes : tes étoiles, tes talents et tes tickets en main (les dorés aussi).' }),
    ],
    [
      { label: 'Pas encore', action: () => undefined },
      { label: `Terminer et gagner ${stars} ⭐`, primary: true, action: onConfirm },
    ],
  );
}

/** The talent tree: three branches; a talent is bought with stars, for good. */
export function openTalents(state: FairState, onBuy: (id: TalentId) => void): void {
  const branches: TalentBranch[] = ['hand', 'machines', 'luck'];
  const columns = el('div', { class: 'fair-talents' });
  let close: () => void = () => undefined;
  for (const branch of branches) {
    const column = el('div', { class: 'fair-talent-branch' }, el('h3', { text: BRANCH_NAMES[branch] }));
    for (const id of TALENT_IDS) {
      const talent = TALENTS[id];
      if (talent.branch !== branch) continue;
      const owned = hasTalent(state, id);
      const card = el(
        'div',
        { class: `fair-talent${owned ? ' is-owned' : ''}` },
        el('strong', { text: talent.name }),
        el('span', { text: talent.text }),
      );
      if (owned) {
        card.append(el('em', { text: 'Acquis' }));
      } else {
        const buy = el('button', { class: 'fair-talent-buy', type: 'button', text: `${talent.cost} ⭐` });
        buy.disabled = state.stars < talent.cost;
        buy.addEventListener('click', () => {
          onBuy(id);
          close();
          openTalents(state, onBuy);
        });
        card.append(buy);
      }
      column.append(card);
    }
    columns.append(column);
  }
  const intro = el('p', { text: `Tu as ${state.stars} ⭐. Tu en gagnes à chaque fin de saison, selon ce que tu as construit.` });
  close = openSheet('Talents', [intro, columns], [{ label: 'Fermer', action: () => undefined }]);
}

/** Save export and import, the journal, and what the season needs to end. */
export function openSettings(state: FairState, onImport: (imported: FairState) => void): void {
  const fileInput = el('input', { type: 'file', accept: 'application/json,.json', class: 'fair-file' });
  const message = el('p', { class: 'fair-sheet-message' });
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    importFair(file)
      .then((imported) => {
        onImport(imported);
        message.textContent = 'Partie importée.';
      })
      .catch((error: unknown) => {
        message.textContent = error instanceof Error ? error.message : 'Import impossible.';
      });
  });
  const recent = state.journal.slice(-25).reverse();
  const journal = el('ol', { class: 'fair-journal' });
  for (const entry of recent) {
    const when = new Date(entry.t).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const played = entry.playMs !== undefined ? ` (${playTime(entry.playMs)})` : '';
    journal.append(el('li', {}, el('time', { text: when }), ` ${entry.text}${played}`));
  }
  const exportButton = el('button', { class: 'fair-sheet-button', type: 'button', text: 'Exporter ma partie' });
  exportButton.addEventListener('click', () => exportFair(state));
  const importButton = el('button', { class: 'fair-sheet-button', type: 'button', text: 'Importer une partie' });
  importButton.addEventListener('click', () => fileInput.click());
  const journalButton = el('button', { class: 'fair-sheet-button', type: 'button', text: 'Exporter le journal' });
  journalButton.addEventListener('click', () => exportJournal(state));
  openSheet(
    'Réglages',
    [
      el('p', { text: `Ta partie est sauvegardée dans ce navigateur, avec une copie de secours. Pour ne rien perdre en changeant de téléphone, exporte-la.` }),
      el('div', { class: 'fair-sheet-row' }, exportButton, importButton, fileInput),
      message,
      el('h3', { text: 'Journal' }),
      el('p', { text: `Temps de jeu : ${playTime(state.stats.playMs)} · saison ${state.season.number} · ${state.starsEarned} ⭐ gagnées en tout · fin de saison possible avec ${SEASON.standsToEnd} stands et ${SEASON.spentToEnd.toLocaleString('fr-FR')} ${CURRENCY} dépensés.` }),
      journal,
      el('div', { class: 'fair-sheet-row' }, journalButton),
    ],
    [{ label: 'Fermer', action: () => undefined }],
  );
}

/** "45 s", "12 min", "1 h 05". */
function playTime(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return `${Math.round(ms / 1000)} s`;
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}
