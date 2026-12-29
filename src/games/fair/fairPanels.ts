import { el } from '../../dom';
import { BRANCH_NAMES, CURRENCY, ROBOT, SEASON, STANDS, TALENTS, TALENT_IDS, UPGRADES, UPGRADE_IDS, type StandId, type TalentBranch, type TalentId, type UpgradeId } from './config';
import { hasSeen, hasTalent, nextStand, nextUpgradePrice, spentForNextStar, starsFor, type FairState } from './logic/state';
import { shortName } from './fairScene';
import { ROBOT_SVG, UPGRADE_ICONS, symbolSvg } from './symbols';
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
export function openSettings(state: FairState, onImport: (imported: FairState) => void, onReplayTutorial: () => void): void {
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
  let close: () => void = () => undefined;
  const tutorialButton = el('button', { class: 'fair-sheet-button', type: 'button', text: 'Revoir le tutoriel' });
  tutorialButton.addEventListener('click', () => {
    close();
    onReplayTutorial();
  });
  close = openSheet(
    'Réglages',
    [
      el('p', { text: `Ta partie est sauvegardée dans ce navigateur, avec une copie de secours. Pour ne rien perdre en changeant de téléphone, exporte-la.` }),
      el('div', { class: 'fair-sheet-row' }, exportButton, importButton, fileInput),
      message,
      el('div', { class: 'fair-sheet-row' }, tutorialButton),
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

// -----------------------------------------------
// THE SHOP
// -----------------------------------------------

export interface ShopActions {
  buyRobot: () => void;
  moveRobot: (stand: StandId) => void;
  openStand: (stand: StandId) => void;
  buyUpgrade: (id: UpgradeId) => void;
}

interface ShopItem {
  icon: string;
  name: string;
  text: string;
  /** Null: nothing to buy (top level). */
  price: number | null;
  buy: () => void;
}

/** What the shop offers now: only what the player has come across (see `discover`). */
function shopItems(state: FairState, actions: ShopActions): ShopItem[] {
  const items: ShopItem[] = [];
  if (hasSeen(state, 'robot') && !state.season.robot) {
    items.push({ icon: ROBOT_SVG, name: 'Robot', text: 'Gratte des tickets à côté de toi pendant que tu joues', price: ROBOT.price, buy: actions.buyRobot });
  }
  const next = nextStand(state);
  if (next && hasSeen(state, `stand:${next}`)) {
    items.push({ icon: symbolSvg('tent'), name: STANDS[next].name, text: 'Un nouveau stand et son ticket', price: STANDS[next].openPrice, buy: () => actions.openStand(next) });
  }
  for (const id of UPGRADE_IDS) {
    if (!hasSeen(state, `upgrade:${id}`)) continue;
    const upgrade = UPGRADES[id];
    const level = state.season.upgrades[id];
    items.push({ icon: UPGRADE_ICONS[id], name: `${upgrade.name} · niveau ${level}`, text: upgrade.text, price: nextUpgradePrice(state, id), buy: () => actions.buyUpgrade(id) });
  }
  return items;
}

/** How many things in the shop can be bought right now: the shop button lights up with it. */
export function affordableCount(state: FairState): number {
  const noActions: ShopActions = { buyRobot: () => undefined, moveRobot: () => undefined, openStand: () => undefined, buyUpgrade: () => undefined };
  let count = 0;
  for (const item of shopItems(state, noActions)) {
    if (item.price !== null && state.coins >= item.price) count++;
  }
  return count;
}

/** The shop: the robot, the next stand, the upgrades; it stays open and refreshes after each purchase. */
export function openShop(state: FairState, actions: ShopActions): void {
  const coins = el('p', { class: 'fair-shop-coins' });
  const list = el('div', { class: 'fair-shop' });
  const render = (): void => {
    coins.textContent = `${state.coins.toLocaleString('fr-FR')} ${CURRENCY}`;
    list.replaceChildren();
    for (const item of shopItems(state, actions)) {
      const icon = el('span', { class: 'fair-card-icon', 'aria-hidden': 'true' });
      icon.innerHTML = item.icon;
      const buy = el('button', { class: 'fair-buy', type: 'button', text: item.price === null ? 'Max' : item.price.toLocaleString('fr-FR') });
      buy.disabled = item.price === null || state.coins < item.price;
      buy.addEventListener('click', () => {
        item.buy();
        render();
      });
      list.append(el('div', { class: 'fair-card has-icon' }, icon, el('div', {}, el('strong', { text: item.name }), el('span', { text: item.text })), buy));
    }
    const robot = state.season.robot;
    if (robot && state.season.stands.length > 1) {
      const row = el('div', { class: 'fair-row' }, el('span', { class: 'fair-shop-note', text: `Ton robot est au ${shortName(robot.stand)}.` }));
      for (const stand of state.season.stands) {
        if (stand === robot.stand) continue;
        const move = el('button', { class: 'fair-chip', type: 'button', text: `L’envoyer : ${shortName(stand)}` });
        move.addEventListener('click', () => {
          actions.moveRobot(stand);
          render();
        });
        row.append(move);
      }
      list.append(row);
    }
    if (list.childElementCount === 0) list.append(el('p', { class: 'fair-shop-note', text: 'Rien pour l’instant : gratte encore quelques tickets.' }));
  };
  render();
  openSheet('Boutique', [coins, list], [{ label: 'Fermer', action: () => undefined }]);
}
