import { el } from '../../../dom';
import { ITEMS, ITEM_IDS, type ItemId } from '../data/items';
import { MACHINES, MACHINE_IDS, RECIPES, type MachineId, type RecipeId } from '../data/machines';
import type { Tier } from '../data/progress';
import { GROW_POWER, PROJECTS, PROJECT_BY_ID, ROOM_POWER, type Project } from '../data/projects';
import { ROOM_NAME_LENGTH } from '../data/rooms';
import {
  buyMachine, canFinish, canGive, capacityOf, finishProject, giveTo, givenTo, holdMinutes, isItemKnown, isMachineUnlocked, machinePrice, machinesPlaced, openProjects,
  projectState, type FactoryState, type Granted,
} from '../logic/progress';
import type { ItemCounts } from '../logic/simulation';
import { credits, itemIcon, number, pieceIcon, setText } from './icons';

// The Projects and Hold tabs, and the windows opened over the ship.

export interface PanelHost {
  readonly state: FactoryState;
  /** Something was bought or given: refresh and save. */
  spent(): void;
  toast(text: string): void;
  /** A project was finished. */
  finished(project: Project, granted: Granted): void;
}

/** Projects still to come shown under "Plus tard": enough to see where it goes, not the whole road. */
const LATER_SHOWN = 4;

// The Projects tab: what makes the ship grow.

export class ProjectsPage {
  readonly element = el('div', { class: 'factory-page factory-scroll' });
  private key = '';
  /** What the hold has of each item a project asks for: it changes all the time, so it is written in place. */
  private holdTexts: { item: ItemId; text: HTMLElement }[] = [];

  constructor(private readonly host: PanelHost) {}

  /** Whether a project can be finished now. */
  static anyReady(state: FactoryState): boolean {
    return openProjects(state).some((project) => canFinish(state, project));
  }

  /** Built again only when what it shows changed: a button never moves under the finger. */
  refresh(): void {
    const { state } = this.host;
    const key = JSON.stringify([state.credits, state.done.length, state.given, state.owned, MACHINE_IDS.map((id) => machinesPlaced(state, id)),
      openProjects(state).map((project) => [canGive(state, project), canFinish(state, project)])]);
    if (key !== this.key) this.build(key);
    for (const { item, text } of this.holdTexts) setText(text, `en soute : ${number(state.hold[item])}`);
  }

  /** Scrolls to a project. */
  show(id: string): void {
    this.refresh();
    this.element.querySelector(`[data-project="${id}"]`)?.scrollIntoView({ block: 'start' });
  }

  private build(key: string): void {
    const { state } = this.host;
    this.key = key;
    this.holdTexts = [];
    const open = openProjects(state);
    const side = (project: Project): boolean => ['speed', 'grow', 'plan', 'stop'].includes(project.unlock.kind);
    const main = open.filter((project) => !side(project));
    const grows = open.filter((project) => project.unlock.kind === 'grow');
    const plans = open.filter((project) => project.unlock.kind === 'plan');
    const speeds = open.filter((project) => project.unlock.kind === 'speed');
    const later = PROJECTS.filter((project) => !side(project) && projectState(state, project) === 'later').slice(0, LATER_SHOWN);
    const machines = MACHINE_IDS.filter((id) => isMachineUnlocked(state, id));
    this.element.replaceChildren(
      el('h2', { text: 'Projets' }),
      el('p', { class: 'factory-purse', text: `Tu as ${credits(state.credits)}` }),
      ...this.voyage(),
      ...(main.length > 0 ? [el('h3', { text: 'Le vaisseau' }), ...main.map((project) => this.projectCard(project))] : []),
      ...(grows.length > 0 ? [el('h3', { text: 'Agrandir les salles' }), ...grows.map((project) => this.projectCard(project))] : []),
      ...(plans.length > 0 ? [el('h3', { text: 'Plans de recettes' }), ...plans.map((project) => this.projectCard(project))] : []),
      ...(speeds.length > 0 ? [el('h3', { text: 'Vitesse des machines' }), ...speeds.map((project) => this.projectCard(project))] : []),
      ...(later.length > 0 ? [el('h3', { text: 'Plus tard' }), ...later.map((project) => this.laterLine(project))] : []),
      el('h3', { text: 'Acheter des machines' }),
      ...machines.map((id) => this.machineCard(id)));
  }

  /** The stops of the voyage: those passed, the next one, and how many are left. Nothing until the first is in sight. */
  private voyage(): HTMLElement[] {
    const { state } = this.host;
    const stops = PROJECTS.filter((project) => project.unlock.kind === 'stop');
    const next = stops.find((stop) => projectState(state, stop) !== 'done');
    const passed = stops.filter((stop) => projectState(state, stop) === 'done');
    if (passed.length === 0 && (!next || projectState(state, next) !== 'open')) return [];
    const route = el('p', { class: 'factory-route' }, ...passed.map((stop) => el('span', { class: 'is-done', text: `✓ ${stopName(stop)}` })),
      ...(next ? [el('span', { class: 'is-next', text: stopName(next) })] : []),
      ...(stops.length - passed.length > 1 ? [el('span', { text: `+ ${stops.length - passed.length - 1} escale${stops.length - passed.length > 2 ? 's' : ''}` })] : []));
    const card = !next ? el('p', { class: 'factory-story', text: passed[passed.length - 1].rule ?? '' })
      : projectState(state, next) === 'open' ? this.projectCard(next) : this.laterLine(next);
    return [el('h3', { text: 'Le voyage' }), route, card];
  }

  /** Items given from the hold in several times, then credits. */
  private projectCard(project: Project): HTMLElement {
    const { state } = this.host;
    const needs = (Object.entries(project.items) as [ItemId, number][]).map(([item, needed]) => {
      const given = givenTo(state, project.id)[item] ?? 0;
      return el('div', { class: 'factory-line' }, itemIcon(item, 28), el('span', { class: 'factory-line-text' },
        el('strong', { text: `${number(given)} / ${number(needed)} ${ITEMS[item].plural}` }),
        el('span', { class: `factory-gauge${given >= needed ? ' is-done' : ''}` }, el('span', { style: `width: ${(given / needed) * 100}%` })),
        given >= needed ? el('small', { text: 'complet' }) : this.holdText(item)));
    });
    const give = el('button', { class: 'factory-chip', type: 'button' }, 'Donner');
    give.disabled = !canGive(state, project);
    give.addEventListener('click', () => {
      if (giveTo(state, project) > 0) this.host.spent();
    });
    const finish = el('button', { class: 'factory-chip factory-main', type: 'button' }, `${finishWord(project)} : ${credits(project.credits)}`);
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
    const buy = el('button', { class: 'factory-chip factory-main', type: 'button' }, credits(price));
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

/** 'la comète' from 'Escale : la comète'. */
function stopName(stop: Project): string {
  return stop.name.replace(/^Escale : /, '');
}

function finishWord(project: Project): string {
  switch (project.unlock.kind) {
    case 'stop': return 'Partir';
    case 'room': return 'Ouvrir';
    case 'reactor':
    case 'hold':
    case 'grow': return 'Agrandir';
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
    this.element = el('div', { class: 'factory-page factory-scroll' }, el('h2', { text: 'La soute' }), this.intro, this.list);
  }

  refresh(state: FactoryState, rates: ItemCounts | null, rooms: RoomFlow[]): void {
    const capacity = capacityOf(state);
    setText(this.intro, `Elle garde ${holdMinutes(state) / 60} h de production de chaque objet. Pleine pour un objet, sa production s’arrête.`);
    const known = ITEM_IDS.filter((item) => !ITEMS[item].unstored && (state.hold[item] > 0 || isItemKnown(state, item)));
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
      setText(rate, perMinute === 0 ? '' : `${perMinute > 0 ? '+' : ''}${perMinute}/min`);
      rate.classList.toggle('is-down', perMinute < 0);
      const by = rooms.filter((room) => (room.rates?.[item] ?? 0) > 0).map((room) => room.name);
      const to = rooms.filter((room) => (room.rates?.[item] ?? 0) < 0).map((room) => room.name);
      setText(flow, [by.length > 0 ? `↓ ${by.join(', ')}` : '', to.length > 0 ? `↑ ${to.join(', ')}` : ''].filter(Boolean).join('   '));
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

/** What a project just finished brings, and where to find it. */
export function openProjectDone(project: Project, state: FactoryState, granted: Granted): void {
  const { unlock } = project;
  const moved = [
    granted.moved > 0 ? 'Les pièces collées au bord l’ont suivi.' : '',
    granted.removed > 0 ? `Faute de place, ${granted.removed > 1 ? `${granted.removed} pièces sont revenues` : 'une pièce est revenue'} en bas de l’écran.` : '',
  ].filter(Boolean);
  const text = {
    machine: 'Une est offerte : elle t’attend en bas de l’écran, dans tes salles.',
    recipes: 'Touche la machine dans une salle, puis la nouvelle image pour la choisir.',
    plan: 'Touche la machine dans une salle, puis la nouvelle recette pour la choisir.',
    stop: '',
    junctions: 'Ils t’attendent en bas de l’écran, dans tes salles.',
    room: `Touche-la sur le vaisseau pour y construire. Le réacteur gagne ${ROOM_POWER} ⚡.`,
    grow: `Une colonne et une rangée de plus, et ${GROW_POWER} ⚡ de plus.`,
    reactor: `${unlock.kind === 'reactor' ? unlock.power : 0} ⚡ pour tout le vaisseau.`,
    hold: `Elle garde maintenant ${holdMinutes(state) / 60} h de production.`,
    speed: 'Toutes ces machines travaillent plus vite.',
  }[unlock.kind];
  const story = project.story ? [el('p', { class: 'factory-story', text: project.story })] : [];
  const lines = [text, project.rule ?? ''].filter(Boolean);
  show(project.name, [...story, ...lines.map((line) => el('p', { text: line })), ...moved.map((line) => el('p', { text: line }))], 'Super !');
}

export function openTier(tier: Tier): void {
  show(tier.name, [
    el('div', { class: 'factory-big-icon' }, itemIcon(tier.item, 84)),
    el('p', { text: `${tier.perMinute} ${ITEMS[tier.item].plural} par minute entrent seuls en soute.` }),
    el('p', { class: 'factory-purse', text: `Prime : +${credits(tier.credits)}` }),
  ], 'Bien joué !');
}

/** A name for a room; empty gives it back its first name. */
export function openRename(current: string, done: (name: string) => void): void {
  const input = el('input', { class: 'factory-input', type: 'text', maxlength: String(ROOM_NAME_LENGTH), value: current, enterkeyhint: 'done', 'aria-label': 'Nom de la salle' });
  const save = el('button', { class: 'factory-chip factory-main', type: 'button' }, 'Valider');
  const dialog = show('Nom de la salle', [input, save], 'Annuler');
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
  const away = minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
  const changed = ITEM_IDS.filter((item) => absence.gained[item] !== 0);
  const lines = changed.map((item) => el('div', { class: 'factory-line' }, itemIcon(item, 30), el('span', { class: 'factory-line-text' }, el('strong', { text: ITEMS[item].name })),
    el('span', { class: `factory-line-rate${absence.gained[item] < 0 ? ' is-down' : ''}` }, `${absence.gained[item] > 0 ? '+' : ''}${number(absence.gained[item])}`)));
  const troubles: string[] = [];
  if (absence.full.length > 0) troubles.push(`Soute pleine : ${absence.full.map((item) => ITEMS[item].plural).join(', ')}.`);
  for (const item of absence.waiting) troubles.push(`Une machine manque ${ITEMS[item].some.replace(/^du /, 'de ').replace(/^des /, 'de ')}.`);
  if (absence.blocked > 0 && absence.full.length === 0) troubles.push('Une machine est arrêtée : rien ne prend ses objets.');
  if (absence.capped) troubles.push('Le vaisseau travaille 10 h au plus sans toi.');
  show(`Absent ${away}`, [
    ...(lines.length > 0 ? lines : [el('p', { text: 'Rien n’est entré en soute.' })]),
    ...troubles.map((text) => el('p', { class: 'factory-trouble', text })),
    el('p', { class: 'factory-fine', text: `Calculé en ${(absence.computeMs / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} s` }),
  ], 'C’est reparti');
}
