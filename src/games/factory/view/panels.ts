import { el } from '../../../dom';
import { ITEMS, ITEM_IDS, type ItemId } from '../data/items';
import { MACHINES, MACHINE_IDS, RECIPES, type RecipeId } from '../data/machines';
import { LEVEL_NEWS, TIERS, type Tier } from '../data/progress';
import {
  buyMachine, canUpgradeReactor, capacityAt, giveToReactor, isTierDone, levelOf, machinePrice, nextReactor, reactorPower, recipesFor, upgradeReactor,
  type FactoryState,
} from '../logic/progress';
import type { ItemCounts } from '../logic/simulation';
import { credits, itemIcon, number, pieceIcon } from './icons';

// The windows opened over the ship. One at a time; back, a touch outside or the button closes them.

export interface PanelHost {
  readonly state: FactoryState;
  /** Something was bought or given: refresh and save. */
  spent(): void;
  toast(text: string): void;
}

let open: HTMLDialogElement | null = null;

/** Closes the window in view. False when there was none. */
export function closePanel(): boolean {
  if (!open) return false;
  open.close();
  return true;
}

function show(title: string, content: Node[], closeLabel = 'Fermer'): HTMLDialogElement {
  closePanel();
  const close = el('button', { class: 'factory-chip factory-main', type: 'button' }, closeLabel);
  const dialog = el('dialog', { class: 'factory-dialog' }, el('h2', { text: title }), el('div', { class: 'factory-dialog-body' }, ...content), close);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (open === dialog) open = null;
  });
  document.body.append(dialog);
  open = dialog;
  dialog.showModal();
  close.focus({ preventScroll: true });
  return dialog;
}

// The hold.

export function openHold(state: FactoryState, rates: ItemCounts | null): void {
  const level = levelOf(state);
  const capacity = capacityAt(level);
  const known = ITEM_IDS.filter((item) => state.hold[item] > 0 || MACHINE_IDS.some((id) => recipesFor(state, id).some((recipe) => RECIPES[recipe].output === item)));
  const rows = known.map((item) => {
    const share = Math.min(1, state.hold[item] / capacity[item]);
    const rate = rates?.[item] ?? 0;
    const gauge = el('span', { class: `factory-gauge${share >= 1 ? ' is-full' : ''}` }, el('span', { style: `width: ${share * 100}%` }));
    return el('div', { class: 'factory-line' }, itemIcon(item, 30), el('span', { class: 'factory-line-text' },
      el('strong', { text: ITEMS[item].name }), gauge,
      el('small', { text: `${number(state.hold[item])} sur ${number(capacity[item])}${share >= 1 ? ' : plein' : ''}` })),
    el('span', { class: `factory-line-rate${rate < 0 ? ' is-down' : ''}` }, rate === 0 ? '' : `${rate > 0 ? '+' : ''}${rate}/min`));
  });
  const tiers = TIERS.filter((tier) => tier.level <= level + 1).map((tier) => {
    const done = isTierDone(state, tier);
    return el('div', { class: `factory-line${done ? ' is-done' : ''}` }, itemIcon(tier.item, 30), el('span', { class: 'factory-line-text' },
      el('strong', { text: `${done ? '✓ ' : ''}${tier.name}` }),
      el('small', { text: tier.level > level ? `Niveau ${tier.level}` : `${tier.perMinute} ${ITEMS[tier.item].plural} par minute qui entrent en soute` })),
    el('span', { class: 'factory-line-rate' }, done ? '' : `+${credits(tier.credits)}`));
  });
  show('La soute', [...rows, el('h3', { text: 'Paliers à automatiser' }), el('small', { text: 'Compté sur une minute, le jeu ouvert et sans toucher à la salle. Les sas d’entrée ne doivent faire baisser aucun stock, et la soute doit avoir de la place.' }), ...tiers]);
}

// The workshop: machines and the reactor.

export function openWorkshop(host: PanelHost): void {
  const body = el('div');
  const fill = (): void => body.replaceChildren(el('p', { class: 'factory-purse', text: `Tu as ${credits(host.state.credits)}` }), reactorCard(host, fill), ...MACHINE_IDS.map((id) => machineCard(host, id, fill)));
  fill();
  show('Atelier', [body]);
}

function reactorCard(host: PanelHost, refill: () => void): HTMLElement {
  const { state } = host;
  const next = nextReactor(state);
  const title = el('strong', { text: `Réacteur : ${reactorPower(state)} ⚡` });
  if (!next) return el('div', { class: 'factory-card' }, title, el('p', { text: 'Au maximum pour l’instant. La suite arrive avec la deuxième salle.' }));
  const needs = (Object.entries(next.items) as [ItemId, number][]).map(([item, needed]) => {
    const given = state.reactorGiven[item] ?? 0;
    return el('div', { class: 'factory-line' }, itemIcon(item), el('span', { class: 'factory-line-text' },
      el('span', { class: `factory-gauge${given >= needed ? ' is-done' : ''}` }, el('span', { style: `width: ${(given / needed) * 100}%` })),
      el('small', { text: `${number(given)} sur ${number(needed)} ${ITEMS[item].plural}` })));
  });
  const giveable = (Object.entries(next.items) as [ItemId, number][]).some(([item, needed]) => state.hold[item] > 0 && (state.reactorGiven[item] ?? 0) < needed);
  const give = el('button', { class: 'factory-chip', type: 'button' }, 'Donner');
  give.disabled = !giveable;
  give.addEventListener('click', () => {
    if (giveToReactor(state) === 0) return;
    host.spent();
    refill();
  });
  const upgrade = el('button', { class: 'factory-chip factory-main', type: 'button' }, `Agrandir : ${credits(next.credits)}`);
  upgrade.disabled = !canUpgradeReactor(state);
  upgrade.addEventListener('click', () => {
    if (!upgradeReactor(state, Date.now())) return;
    host.spent();
    host.toast(`Réacteur agrandi : ${reactorPower(state)} ⚡ au total.`);
    refill();
  });
  return el('div', { class: 'factory-card' }, title,
    el('p', { text: `Chaque machine posée occupe une part de ses ⚡. Pour passer à ${next.power} ⚡, donne ces objets puis paie. « Donner » prend dans la soute tout ce qui manque encore, en plusieurs fois si besoin.` }), ...needs,
    el('div', { class: 'factory-card-buttons' }, give, upgrade));
}

function machineCard(host: PanelHost, id: (typeof MACHINE_IDS)[number], refill: () => void): HTMLElement {
  const { state } = host;
  const machine = MACHINES[id];
  const isLocked = levelOf(state) < machine.level;
  const recipe = (Object.keys(RECIPES) as RecipeId[]).find((candidate) => RECIPES[candidate].machine === id);
  const buy = el('button', { class: 'factory-chip factory-main', type: 'button' }, isLocked ? `Niveau ${machine.level}` : `Acheter : ${credits(machinePrice(state, id))}`);
  buy.disabled = isLocked || state.credits < machinePrice(state, id);
  buy.addEventListener('click', () => {
    if (!buyMachine(state, id)) return;
    host.spent();
    host.toast(`${machine.name} achetée : touche « Aménager » pour la poser.`);
    refill();
  });
  return el('div', { class: `factory-card${isLocked ? ' is-locked' : ''}` },
    el('div', { class: 'factory-line' }, pieceIcon({ id: 0, type: id, x: 0, y: 0, dir: 1, recipe }, 46), el('span', { class: 'factory-line-text' },
      el('strong', { text: machine.name }), el('small', { text: machine.about }), el('small', { text: `${machine.power} ⚡ une fois posée · tu en as ${state.owned[id]}` }))),
    el('div', { class: 'factory-card-buttons' }, buy));
}

// News.

export function openLevel(level: number): void {
  show(`Niveau ${level} !`, [el('p', { text: LEVEL_NEWS[level] ?? '' }), el('p', { text: 'La soute s’agrandit aussi.' })], 'Au travail !');
}

export function openTier(tier: Tier): void {
  show(tier.name, [
    el('div', { class: 'factory-big-icon' }, itemIcon(tier.item, 84)),
    el('p', { text: `Au moins ${tier.perMinute} ${ITEMS[tier.item].plural} entrent en soute chaque minute, sans puiser dans tes réserves.` }),
    el('p', { class: 'factory-purse', text: `Prime : +${credits(tier.credits)}` }),
  ], 'Bien joué !');
}

export interface Absence {
  awayMs: number;
  /** What the hatches brought to the hold while away, less what they took. */
  gained: ItemCounts;
  full: ItemId[];
  /** Machines stopped at the end, by reason. */
  waiting: ItemId[];
  blocked: number;
  computeMs: number;
  capped: boolean;
}

export function openAbsence(absence: Absence): void {
  const minutes = Math.round(absence.awayMs / 60_000);
  const away = minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
  const changed = ITEM_IDS.filter((item) => absence.gained[item] !== 0);
  const lines = changed.map((item) => el('div', { class: 'factory-line' }, itemIcon(item, 30), el('span', { class: 'factory-line-text' }, el('strong', { text: ITEMS[item].name })),
    el('span', { class: `factory-line-rate${absence.gained[item] < 0 ? ' is-down' : ''}` }, `${absence.gained[item] > 0 ? '+' : ''}${number(absence.gained[item])}`)));
  const troubles: string[] = [];
  if (absence.full.length > 0) troubles.push(`Soute pleine : ${absence.full.map((item) => ITEMS[item].plural).join(', ')}.`);
  for (const item of absence.waiting) troubles.push(`Une machine manque ${ITEMS[item].some.replace(/^du /, 'de ').replace(/^des /, 'de ')}.`);
  if (absence.blocked > 0 && absence.full.length === 0) troubles.push('Une machine est arrêtée : ses objets ne peuvent pas partir par sa flèche verte.');
  if (absence.capped) troubles.push('Le vaisseau travaille 10 h au plus sans toi.');
  show('De retour à bord', [
    el('p', { text: `Durée de ton absence : ${away}.` }),
    ...(lines.length > 0 ? lines : [el('p', { text: 'Rien n’est entré en soute.' })]),
    ...troubles.map((text) => el('p', { class: 'factory-trouble', text })),
    el('p', { class: 'factory-fine', text: `Calculé en ${(absence.computeMs / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} s` }),
  ], 'C’est reparti');
}
