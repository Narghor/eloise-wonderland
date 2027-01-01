import { el } from '../../../dom';
import { ITEMS, ITEM_IDS, type ItemId } from '../data/items';
import { MACHINES, MACHINE_IDS, RECIPES, type MachineId, type RecipeId } from '../data/machines';
import type { Tier } from '../data/progress';
import { PROJECTS, PROJECT_BY_ID, type Project } from '../data/projects';
import { ROOM_NAME_LENGTH, roomName as plannedName } from '../data/rooms';
import {
  buyMachine, canFinish, canGive, capacityOf, finishProject, giveTo, givenTo, holdMinutes, isItemKnown, isMachineUnlocked, machinePrice, machinesPlaced, openProjects,
  projectState, reactorPower, roomName, shipPowerUsed, type FactoryState, type Granted,
} from '../logic/progress';
import type { ItemCounts } from '../logic/simulation';
import { creditsTag, itemIcon, number, pieceIcon, setText, signedRate } from './icons';

// The Projects and Hold tabs, and the windows opened over the ship.

export interface PanelHost {
  readonly state: FactoryState;
  /** Something was bought or given: refresh and save. */
  spent(): void;
  toast(text: string): void;
  /** A project was finished. */
  finished(project: Project, granted: Granted): void;
}

/** Projects still to come shown in a shelf: only those one step away, enough to see where it goes. */
const LATER_SHOWN = 3;

// The Projects tab: a menu of shelves, each opening on a page of its own. A new kind of content is a new shelf.

type ShelfId = 'voyage' | 'discover' | 'rooms' | 'energy' | 'hold' | 'speed' | 'shop';

interface Shelf {
  id: ShelfId;
  name: string;
  /** Inside an svg of 24 by 24, drawn with lines. */
  icon: string;
  color: string;
}

const SHELVES: Shelf[] = [
  { id: 'voyage', name: 'Le voyage', color: '#ffc857', icon: '<circle cx="12" cy="12" r="5"/><path d="M3.5 15.5c-1.2-2 3-5.4 8.5-7.2s10.4-1.4 11 .9c.5 1.8-2.6 4.2-7 5.9"/>' },
  { id: 'discover', name: 'Découvertes', color: '#8fd3ff', icon: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>' },
  { id: 'rooms', name: 'Salles', color: '#6ee7a0', icon: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M11 4v9H3M15 13h6"/>' },
  { id: 'energy', name: 'Énergie', color: '#ffe066', icon: '<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/>' },
  { id: 'hold', name: 'Soute', color: '#c9a2ff', icon: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>' },
  { id: 'speed', name: 'Vitesse', color: '#ff9f7a', icon: '<path d="M3.5 18a8.5 8.5 0 1 1 17 0"/><path d="m12 18 4.5-6"/>' },
  { id: 'shop', name: 'Machines', color: '#b8c6e8', icon: '<path d="M3 20V10.5l5 3v-3l5 3V5h3.5L18 20z"/><path d="M2 20h20"/>' },
];

function shelfOf(project: Project): ShelfId {
  switch (project.unlock.kind) {
    case 'stop': return 'voyage';
    case 'room':
    case 'grow': return 'rooms';
    case 'reactor': return 'energy';
    case 'hold': return 'hold';
    case 'speed': return 'speed';
    default: return 'discover';
  }
}

export class ProjectsPage {
  readonly element = el('div', { class: 'factory-page factory-scroll' });
  private key = '';
  /** The shelf open, or the menu. */
  private shelf: ShelfId | null = null;
  /** What the hold has of each item a project asks for: it changes all the time, so it is written in place. */
  private holdTexts: { item: ItemId; text: HTMLElement }[] = [];
  /** The project the guide points at: its tile and its buttons glow. */
  private guided: string | null = null;

  constructor(private readonly host: PanelHost) {}

  /** Whether a project can be finished now. */
  static anyReady(state: FactoryState): boolean {
    return openProjects(state).some((project) => canFinish(state, project));
  }

  /** Built again only when what it shows changed: a button never moves under the finger. */
  refresh(): void {
    const { state } = this.host;
    const key = JSON.stringify([this.shelf, state.credits, state.done.length, state.given, state.owned, MACHINE_IDS.map((id) => machinesPlaced(state, id)), shipPowerUsed(state),
      openProjects(state).map((project) => [canGive(state, project), canFinish(state, project)])]);
    if (key !== this.key) this.build(key);
    for (const { item, text } of this.holdTexts) setText(text, `en soute : ${number(state.hold[item])}`);
  }

  guide(id: string | null): void {
    if (id === this.guided) return;
    this.guided = id;
    this.key = '';
    this.refresh();
  }

  /** Where the player stands, for the guide: on the menu, on the shelf of this project, or on another. */
  placeOf(id: string): { at: 'menu' | 'here' | 'other'; shelf: string } {
    const shelf = shelfOf(PROJECT_BY_ID.get(id)!);
    const name = SHELVES.find((candidate) => candidate.id === shelf)!.name;
    return { at: this.shelf === null ? 'menu' : this.shelf === shelf ? 'here' : 'other', shelf: name };
  }

  /** Back to the menu. */
  home(): void {
    this.open(null);
  }

  /** Leaves a shelf for the menu. False when the menu was already in view. */
  back(): boolean {
    if (this.shelf === null) return false;
    this.open(null);
    return true;
  }

  /** Opens the shelf of a project and scrolls to it. */
  show(id: string): void {
    const project = PROJECT_BY_ID.get(id);
    this.open(project ? shelfOf(project) : null);
    this.element.querySelector(`[data-project="${id}"]`)?.scrollIntoView({ block: 'center' });
  }

  private open(shelf: ShelfId | null): void {
    this.shelf = shelf;
    this.refresh();
    this.element.scrollTop = 0;
  }

  private build(key: string): void {
    this.key = key;
    this.holdTexts = [];
    if (this.shelf === null) {
      this.element.replaceChildren(this.menu());
      return;
    }
    const shelf = SHELVES.find((candidate) => candidate.id === this.shelf)!;
    const back = el('button', { class: 'factory-shelf-back', type: 'button', 'aria-label': 'Retour aux projets' }, '‹');
    back.addEventListener('click', () => this.home());
    const head = el('div', { class: 'factory-shelf-head', style: `--shelf: ${shelf.color}` }, back, shelfIcon(shelf), el('h2', { text: shelf.name }));
    this.element.replaceChildren(head, ...this.shelfContent(shelf.id));
  }

  // The menu.

  private menu(): HTMLElement {
    return el('div', { class: 'factory-shelves' }, ...SHELVES.map((shelf) => this.tile(shelf)));
  }

  private tile(shelf: Shelf): HTMLElement {
    const { state } = this.host;
    const open = this.openIn(shelf.id);
    const ready = open.some((project) => canFinish(state, project));
    const { text, gauge, quiet } = this.summary(shelf.id, open);
    const guided = this.guided !== null && shelfOf(PROJECT_BY_ID.get(this.guided)!) === shelf.id;
    const tile = el('button', { class: `factory-shelf${shelf.id === 'voyage' ? ' is-wide' : ''}${quiet ? ' is-quiet' : ''}${guided ? ' is-guide' : ''}`, type: 'button', style: `--shelf: ${shelf.color}` },
      shelfIcon(shelf),
      el('span', { class: 'factory-shelf-text' }, el('strong', { text: shelf.name }), el('small', { text }), ...(gauge === null ? [] : [gaugeOf(gauge.share, gauge.full)])),
      ...(ready ? [el('span', { class: 'factory-shelf-ready', text: 'Prêt !' })] : []));
    tile.addEventListener('click', () => this.open(shelf.id));
    return tile;
  }

  /** One line on a tile: what is to do there, or what it waits for. */
  private summary(shelf: ShelfId, open: Project[]): { text: string; gauge: { share: number; full: boolean } | null; quiet: boolean } {
    const { state } = this.host;
    if (shelf === 'energy') {
      const power = reactorPower(state);
      const used = shipPowerUsed(state);
      return { text: `${used} ⚡ pris sur ${power}`, gauge: { share: used / power, full: used >= power }, quiet: false };
    }
    if (shelf === 'shop') {
      const machines = MACHINE_IDS.filter((id) => isMachineUnlocked(state, id));
      const spare = machines.reduce((sum, id) => sum + state.owned[id] - machinesPlaced(state, id), 0);
      const cheapest = Math.min(...machines.map((id) => machinePrice(state, id)));
      const text = spare > 0 ? `${spare} pas encore posée${spare > 1 ? 's' : ''}` : state.credits >= cheapest ? 'Tu peux en acheter.' : 'Toutes posées.';
      return { text, gauge: null, quiet: false };
    }
    if (shelf === 'voyage') {
      const stops = PROJECTS.filter((project) => project.unlock.kind === 'stop');
      const passed = stops.filter((stop) => projectState(state, stop) === 'done').length;
      const next = stops.find((stop) => projectState(state, stop) !== 'done');
      if (!next) return { text: 'Toutes les escales sont passées.', gauge: null, quiet: true };
      return { text: `Prochaine escale : ${stopName(next)}`, gauge: { share: passed / stops.length, full: false }, quiet: projectState(state, next) !== 'open' };
    }
    if (shelf === 'hold') {
      const now = holdMinutes(state) / 60;
      const next = open[0]?.unlock;
      return { text: next?.kind === 'hold' ? `Peut garder ${next.minutes / 60} h au lieu de ${now} h` : `Garde ${now} h de production`, gauge: null, quiet: open.length === 0 };
    }
    if (open.length > 1) return { text: this.count(shelf, open), gauge: null, quiet: false };
    if (open.length === 1) return { text: open[0].name, gauge: null, quiet: false };
    const later = this.laterIn(shelf)[0];
    return { text: later ? `Après : ${this.missing(later)}` : 'Tout est fait.', gauge: null, quiet: true };
  }

  /** Several projects open in a shelf, told by what they do. */
  private count(shelf: ShelfId, open: Project[]): string {
    const plural = (n: number, word: string): string => `${n} ${word}${n > 1 ? 's' : ''}`;
    if (shelf === 'speed') return `${plural(open.length, 'machine')} à accélérer`;
    if (shelf === 'rooms') {
      const rooms = open.filter((project) => project.unlock.kind === 'room').length;
      const grows = open.length - rooms;
      return [rooms > 0 ? `${plural(rooms, 'salle')} à ouvrir` : '', grows > 0 ? `${grows} à agrandir` : ''].filter(Boolean).join(', ');
    }
    return `${open.length} à débloquer`;
  }

  private openIn(shelf: ShelfId): Project[] {
    return openProjects(this.host.state).filter((project) => shelfOf(project) === shelf);
  }

  /** Projects of a shelf one step away: each thing they wait for is done or can be done now. */
  private laterIn(shelf: ShelfId): Project[] {
    const { state } = this.host;
    return PROJECTS.filter((project) => shelfOf(project) === shelf && projectState(state, project) === 'later'
      && project.needs.every((id) => projectState(state, PROJECT_BY_ID.get(id)!) !== 'later'));
  }

  private missing(project: Project): string {
    return project.needs.filter((id) => !this.host.state.done.includes(id)).map((id) => PROJECT_BY_ID.get(id)!.name).join(', ');
  }

  // A shelf.

  private shelfContent(shelf: ShelfId): HTMLElement[] {
    const { state } = this.host;
    const open = this.openIn(shelf);
    const later = (): HTMLElement[] => {
      const lines = this.laterIn(shelf).slice(0, LATER_SHOWN);
      return lines.length > 0 ? [el('h3', { text: 'Plus tard' }), ...lines.map((project) => this.laterLine(project))] : [];
    };
    const nothing = (text: string): HTMLElement[] => (open.length === 0 && this.laterIn(shelf).length === 0 ? [el('p', { class: 'factory-page-intro', text })] : []);
    switch (shelf) {
      case 'voyage': return this.voyage();
      case 'energy': return this.energy(open);
      case 'shop': return [...MACHINE_IDS.filter((id) => isMachineUnlocked(state, id)).map((id) => this.machineCard(id))];
      case 'hold': return [el('p', { class: 'factory-page-intro', text: `Elle garde ${holdMinutes(state) / 60} h de production de chaque objet.` }),
        ...open.map((project) => this.projectCard(project)), ...later(), ...nothing('Elle ne grandit plus.')];
      case 'rooms': {
        const rooms = open.filter((project) => project.unlock.kind === 'room');
        const grows = open.filter((project) => project.unlock.kind === 'grow');
        return [...rooms.map((project) => this.projectCard(project)),
          ...(grows.length > 0 ? [el('h3', { text: 'Agrandir' }), ...grows.map((project) => this.projectCard(project))] : []),
          ...later(), ...nothing('Toutes les salles sont ouvertes et grandes.')];
      }
      case 'discover': {
        const plans = open.filter((project) => project.unlock.kind === 'plan');
        const news = open.filter((project) => project.unlock.kind !== 'plan');
        return [...news.map((project) => this.projectCard(project)),
          ...(plans.length > 0 ? [el('h3', { text: 'Plans de la station' }), ...plans.map((project) => this.projectCard(project))] : []),
          ...later(), ...nothing('Tout est découvert, pour l’instant.')];
      }
      case 'speed': return [...open.map((project) => this.projectCard(project)), ...later(), ...nothing('Tes machines vont au plus vite.')];
    }
  }

  /** The reactor: what the machines take, out of what it gives, and its next step. */
  private energy(steps: Project[]): HTMLElement[] {
    const { state } = this.host;
    const power = reactorPower(state);
    const used = shipPowerUsed(state);
    const next = steps[0] ?? PROJECTS.find((project) => project.unlock.kind === 'reactor' && projectState(state, project) === 'later');
    return [el('div', { class: 'factory-line' }, el('span', { class: 'factory-line-text' },
        el('strong', { text: `Tes machines prennent ${used} ⚡ sur ${power}` }), gaugeOf(used / power, used >= power))),
      ...(next ? [steps.length > 0 ? this.projectCard(next) : this.laterLine(next)] : [el('p', { class: 'factory-page-intro', text: 'Le réacteur est au plus fort.' })])];
  }

  /** The stops of the voyage: those passed, the next one, and how many are left. */
  private voyage(): HTMLElement[] {
    const { state } = this.host;
    const stops = PROJECTS.filter((project) => project.unlock.kind === 'stop');
    const next = stops.find((stop) => projectState(state, stop) !== 'done');
    const passed = stops.filter((stop) => projectState(state, stop) === 'done');
    const route = el('p', { class: 'factory-route' }, ...passed.map((stop) => el('span', { class: 'is-done', text: `✓ ${stopName(stop)}` })),
      ...(next ? [el('span', { class: 'is-next', text: stopName(next) })] : []),
      ...(stops.length - passed.length > 1 ? [el('span', { text: `+ ${stops.length - passed.length - 1} escale${stops.length - passed.length > 2 ? 's' : ''}` })] : []));
    const card = !next ? el('p', { class: 'factory-story', text: passed[passed.length - 1].rule ?? '' })
      : projectState(state, next) === 'open' ? this.projectCard(next) : this.laterLine(next);
    return [route, card];
  }

  /** Items given from the hold in several times, then credits. */
  private projectCard(project: Project): HTMLElement {
    const { state } = this.host;
    const needs = (Object.entries(project.items) as [ItemId, number][]).map(([item, needed]) => {
      const given = givenTo(state, project.id)[item] ?? 0;
      return el('div', { class: 'factory-line' }, itemIcon(item, 28), el('span', { class: 'factory-line-text' },
        el('strong', { text: `${number(given)} / ${number(needed)} ${ITEMS[item].plural}` }),
        el('span', { class: `factory-gauge${given >= needed ? ' is-done' : ''}` }, el('span', { style: `width: ${(given / needed) * 100}%` })),
        ...(given >= needed ? [] : [this.holdText(item)])));
    });
    const guided = project.id === this.guided;
    const give = el('button', { class: `factory-chip${guided && canGive(state, project) ? ' is-guide' : ''}`, type: 'button' }, 'Donner');
    give.disabled = !canGive(state, project);
    give.addEventListener('click', () => {
      if (giveTo(state, project) > 0) this.host.spent();
    });
    const finish = el('button', { class: `factory-chip factory-main${guided && canFinish(state, project) ? ' is-guide' : ''}`, type: 'button' }, `${finishWord(project)} :`, creditsTag(project.credits));
    finish.disabled = !canFinish(state, project);
    finish.addEventListener('click', () => {
      const granted = finishProject(state, project, Date.now());
      if (granted) this.host.finished(project, granted);
    });
    const icon = project.unlock.kind === 'machine' || project.unlock.kind === 'speed' ? [pieceIcon(machinePiece(project.unlock.machine), 40)] : [];
    return el('div', { class: 'factory-card', 'data-project': project.id },
      el('div', { class: 'factory-line' }, ...icon, el('span', { class: 'factory-line-text' }, el('strong', { text: project.name }), el('small', { text: project.about }))),
      ...(project.story ? [el('p', { class: 'factory-story', text: project.story })] : []),
      ...needs, el('div', { class: 'factory-card-buttons' }, give, finish));
  }

  private laterLine(project: Project): HTMLElement {
    const missing = project.needs.filter((id) => !this.host.state.done.includes(id)).map((id) => PROJECT_BY_ID.get(id)!.name);
    return el('div', { class: 'factory-line factory-later', 'data-project': project.id }, el('span', { class: 'factory-padlock', 'aria-hidden': 'true' }),
      el('span', { class: 'factory-line-text' }, el('strong', { text: project.name }), el('small', { text: `Après : ${missing.join(', ')}` })));
  }

  private holdText(item: ItemId): HTMLElement {
    const text = el('small');
    this.holdTexts.push({ item, text });
    return text;
  }

  private machineCard(id: MachineId): HTMLElement {
    const { state } = this.host;
    const machine = MACHINES[id];
    const price = machinePrice(state, id);
    const buy = el('button', { class: 'factory-chip factory-main', type: 'button' }, creditsTag(price));
    buy.disabled = state.credits < price;
    buy.addEventListener('click', () => {
      if (!buyMachine(state, id)) return;
      this.host.spent();
      this.host.toast(`+1 ${machine.name.toLowerCase()}`);
    });
    const placed = machinesPlaced(state, id);
    return el('div', { class: 'factory-card factory-line' }, pieceIcon(machinePiece(id), 40),
      el('span', { class: 'factory-line-text' }, el('strong', { text: machine.name }),
        el('small', { text: `${machine.power} ⚡ · ${placed} posée${placed > 1 ? 's' : ''} sur ${state.owned[id]}` })),
      buy);
  }
}

function shelfIcon(shelf: Shelf): SVGSVGElement {
  const holder = el('span');
  holder.innerHTML = `<svg class="factory-shelf-icon" viewBox="0 0 24 24" aria-hidden="true">${shelf.icon}</svg>`;
  return holder.firstElementChild as SVGSVGElement;
}

function gaugeOf(share: number, full: boolean): HTMLElement {
  return el('span', { class: `factory-gauge${full ? ' is-full' : ''}` }, el('span', { style: `width: ${Math.min(100, share * 100)}%` }));
}

/** 'la comète' from 'Escale : la comète'. */
function stopName(stop: Project): string {
  return stop.name.replace(/^Escale : /, '');
}

function finishWord(project: Project): string {
  switch (project.unlock.kind) {
    case 'stop': return 'Partir';
    case 'room': return 'Ouvrir';
    case 'hold':
    case 'grow': return 'Agrandir';
    case 'reactor':
    case 'speed': return 'Améliorer';
    default: return 'Débloquer';
  }
}

function machinePiece(id: MachineId): Parameters<typeof pieceIcon>[0] {
  const recipe = (Object.keys(RECIPES) as RecipeId[]).find((candidate) => RECIPES[candidate].machine === id);
  return { id: 0, type: id, x: 0, y: 0, dir: 1, recipe };
}

// The Hold tab: every item, how full, how fast, and which rooms send or take it.

export interface RoomFlow {
  name: string;
  rates: ItemCounts | null;
}

export class HoldPage {
  readonly element: HTMLElement;
  private readonly intro = el('p', { class: 'factory-page-intro' });
  private readonly list = el('div');
  private rows: { item: ItemId; bar: HTMLElement; gauge: HTMLElement; text: HTMLElement; rate: HTMLElement; rooms: HTMLElement }[] = [];
  private key = '';

  constructor() {
    this.element = el('div', { class: 'factory-page factory-scroll' }, this.intro, this.list);
  }

  refresh(state: FactoryState, rates: ItemCounts | null, rooms: RoomFlow[]): void {
    const capacity = capacityOf(state);
    setText(this.intro, `Elle garde ${holdMinutes(state) / 60} h de production de chaque objet. Pleine pour un objet, sa production s’arrête.`);
    // Ore is used where it is mined: shown only when some is kept or flows.
    const known = ITEM_IDS.filter((item) => !ITEMS[item].unstored && (state.hold[item] > 0 || (rates?.[item] ?? 0) !== 0 || (!ITEMS[item].ore && isItemKnown(state, item))));
    const key = known.join();
    if (key !== this.key) {
      this.key = key;
      this.rows = known.map((item) => ({ item, bar: el('span'), gauge: el('span', { class: 'factory-gauge' }), text: el('small'), rate: el('span', { class: 'factory-line-rate' }), rooms: el('small', { class: 'factory-hold-rooms' }) }));
      this.list.replaceChildren(...this.rows.map(({ item, bar, gauge, text, rate, rooms: flow }) => {
        gauge.append(bar);
        return el('div', { class: 'factory-line' }, itemIcon(item, 30), el('span', { class: 'factory-line-text' }, el('strong', { text: ITEMS[item].name }), gauge, text, flow), rate);
      }));
    }
    for (const { item, bar, gauge, text, rate, rooms: flow } of this.rows) {
      const share = Math.min(1, state.hold[item] / capacity[item]);
      bar.style.width = `${share * 100}%`;
      gauge.classList.toggle('is-full', share >= 1);
      setText(text, `${number(state.hold[item])} sur ${number(capacity[item])}${share >= 1 ? ' : pleine' : ''}`);
      const perMinute = rates?.[item] ?? 0;
      setText(rate, perMinute === 0 ? '' : `${signedRate(perMinute)}/min`);
      rate.classList.toggle('is-down', perMinute < 0);
      const by = rooms.filter((room) => (room.rates?.[item] ?? 0) > 0).map((room) => room.name);
      const to = rooms.filter((room) => (room.rates?.[item] ?? 0) < 0).map((room) => room.name);
      setText(flow, [by.length > 0 ? `Envoyé par : ${by.join(', ')}` : '', to.length > 0 ? `Pris par : ${to.join(', ')}` : ''].filter(Boolean).join('\n'));
    }
  }
}

// Windows. One at a time; back, a touch outside or the button closes them.

let open: HTMLDialogElement | null = null;

/** Closes the window in view. False when there was none. */
export function closePanel(): boolean {
  if (!open) return false;
  open.close();
  return true;
}

/** `quiet`: the closing button is a second choice (Annuler), not the main one. */
function show(title: string, content: Node[], closeLabel = 'Fermer', quiet = false): HTMLDialogElement {
  closePanel();
  const close = el('button', { class: `factory-chip${quiet ? ' factory-dialog-quiet' : ' factory-main'}`, type: 'button' }, closeLabel);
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

/** What a project just finished brings, and where to find it, in plain sentences. */
export function openProjectDone(project: Project, state: FactoryState, granted: Granted, more: string[] = []): void {
  const { title, lines } = projectNews(project, state);
  const moved = [
    granted.moved > 0 ? 'Les pièces collées au bord se sont déplacées avec lui.' : '',
    granted.removed > 0 ? `Faute de place, ${granted.removed > 1 ? `${granted.removed} pièces sont retournées` : 'une pièce est retournée'} dans la barre du bas.` : '',
  ].filter(Boolean);
  const story = project.story ? [el('p', { class: 'factory-story', text: project.story })] : [];
  show(title, [...story, ...[...lines, ...moved, ...more].map((line) => el('p', { text: line }))], 'Super !');
}

function projectNews(project: Project, state: FactoryState): { title: string; lines: string[] } {
  const { unlock } = project;
  const choose = (): string => {
    const machines = [...new Set(Object.values(RECIPES).filter((recipe) => recipe.project === project.id).map((recipe) => MACHINES[recipe.machine].the))];
    return `Dans une salle, touche ${machines.join(' ou ')}, puis choisis la nouvelle recette en bas.`;
  };
  switch (unlock.kind) {
    case 'machine': {
      const machine = MACHINES[unlock.machine];
      return { title: `Nouvelle machine : ${machine.the} !`, lines: [machine.about, 'Tu en reçois une : ouvre une salle, elle t’attend dans la barre du bas.'] };
    }
    case 'recipes': return { title: project.news ?? project.name, lines: [project.about, choose()] };
    case 'plan': return { title: `Nouveau plan : ${project.name.replace(/^Plan : /, '')} !`, lines: [project.about, choose()] };
    case 'stop': return { title: project.name, lines: project.rule ? [project.rule] : [] };
    case 'splitter': return {
      title: 'Nouvelle pièce : le répartiteur !',
      lines: ['Ce qui arrive derrière lui repart par ses autres côtés, chacun son tour : une ligne nourrit plusieurs machines.', 'Il est dans la barre du bas de chaque salle, autant que tu veux.'],
    };
    case 'junctions': return {
      title: 'Nouvelle pièce : le croisement !',
      lines: ['Deux lignes s’y croisent sans se mêler.', 'Il est dans la barre du bas de chaque salle, autant que tu veux.'],
    };
    case 'room': {
      const low = reactorPower(state) - shipPowerUsed(state) < 6;
      return { title: `Nouvelle salle : la s${plannedName(unlock.room).slice(1)} !`, lines: ['Touche-la sur le vaisseau pour y construire.', ...(low ? ['Il te reste peu d’énergie : améliore le réacteur dans Projets, Énergie.'] : [])] };
    }
    case 'grow': {
      const room = state.rooms.find((owned) => owned.id === unlock.room);
      return { title: `${room ? roomName(room) : plannedName(unlock.room)} : agrandie !`, lines: ['Une colonne et une rangée de plus.'] };
    }
    case 'reactor': return { title: 'Réacteur amélioré !', lines: [`Le vaisseau a maintenant ${unlock.power} ⚡ pour ses machines.`] };
    case 'hold': return { title: 'Soute agrandie !', lines: [`Elle garde maintenant ${holdMinutes(state) / 60} h de production de chaque objet.`] };
    case 'speed': return { title: `${MACHINES[unlock.machine].name} : +${unlock.level * 10} % !`, lines: [`Toutes tes ${MACHINES[unlock.machine].plural} travaillent plus vite.`] };
  }
}

export function openTier(tier: Tier): void {
  show(tier.name, [
    el('div', { class: 'factory-big-icon' }, itemIcon(tier.item, 84)),
    el('p', { text: `Ta soute reçoit ${tier.perMinute} ${ITEMS[tier.item].plural} par minute, toute seule.` }),
    el('p', { class: 'factory-purse' }, 'Prime : ', creditsTag(tier.credits, '+')),
  ], 'Bien joué !');
}

/** The settings: for now, where a belt is traced under the finger. */
export function openSettings(state: FactoryState, changed: () => void): void {
  const choice = (label: string, lift: boolean): HTMLButtonElement => {
    const button = el('button', { class: 'factory-chip', type: 'button', 'aria-pressed': String((state.liftBelts === true) === lift) }, label);
    button.addEventListener('click', () => {
      if (lift) state.liftBelts = true;
      else delete state.liftBelts;
      for (const other of row.children) other.setAttribute('aria-pressed', String(other === button));
      changed();
    });
    return button;
  };
  const row = el('div', { class: 'factory-card-buttons' });
  row.append(choice('Sous le doigt', false), choice('Au-dessus du doigt', true));
  show('Réglages', [el('h3', { text: 'Tracé des tapis' }), el('p', { text: 'Au-dessus du doigt, le tapis se dessine un peu plus haut : ton doigt ne le cache pas.' }), row]);
}

/** A name for a room; empty gives it back its first name. */
export function openRename(current: string, done: (name: string) => void): void {
  const input = el('input', { class: 'factory-input', type: 'text', maxlength: String(ROOM_NAME_LENGTH), value: current, enterkeyhint: 'done', 'aria-label': 'Nom de la salle' });
  const save = el('button', { class: 'factory-chip factory-main', type: 'button' }, 'Valider');
  const dialog = show('Nom de la salle', [input, save], 'Annuler', true);
  const submit = (): void => {
    done(input.value.trim().slice(0, ROOM_NAME_LENGTH));
    dialog.close();
  };
  save.addEventListener('click', submit);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') submit();
  });
  input.focus();
  input.select();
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
  const away = minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 === 0 ? '' : ` ${String(minutes % 60).padStart(2, '0')}`}`;
  const changed = ITEM_IDS.filter((item) => absence.gained[item] !== 0);
  const lines = changed.map((item) => el('div', { class: 'factory-line' }, itemIcon(item, 30), el('span', { class: 'factory-line-text' }, el('strong', { text: ITEMS[item].name })),
    el('span', { class: `factory-line-rate${absence.gained[item] < 0 ? ' is-down' : ''}` }, `${absence.gained[item] > 0 ? '+' : ''}${number(absence.gained[item])}`)));
  const troubles: string[] = [];
  if (absence.full.length > 0) troubles.push(`Soute pleine : ${absence.full.map((item) => ITEMS[item].plural).join(', ')}.`);
  for (const item of absence.waiting) troubles.push(`Il manque ${ITEMS[item].some} à une machine.`);
  if (absence.blocked > 0 && absence.full.length === 0) troubles.push('Une machine est arrêtée : rien ne prend ses objets.');
  if (absence.capped) troubles.push('Le vaisseau travaille 10 h au plus sans toi.');
  show(`De retour après ${away}`, [
    el('p', { class: 'factory-fine', text: lines.length > 0 ? 'Pendant ce temps, dans la soute :' : 'Rien n’est entré en soute.' }),
    ...lines,
    ...troubles.map((text) => el('p', { class: 'factory-trouble', text })),
  ], 'C’est reparti');
}
