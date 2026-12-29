import './factory.css';
import { el, freeCanvas, topBar } from '../../dom';
import { helpSlot, openHelpOnFirstVisit } from '../../help';
import { ITEMS, ITEM_IDS, type ItemId } from './data/items';
import { MACHINES, STEPS_PER_SECOND } from './data/machines';
import { FIRST_ROOM } from './data/rooms';
import { FACTORY_HELP } from './factoryHelp';
import { isMachine, pieceName, type Piece } from './logic/layout';
import { RoomSimulation } from './logic/simulation';
import { drawHatch, drawItem, drawMachine } from './view/pieceArt';
import { RateMeter } from './view/rateMeter';
import { RoomEditor, type PlaceableType, type Tool } from './view/roomEditor';
import { RoomView } from './view/roomView';

// L'Usine Filante, step 1: one room to lay out by finger, with items running through it. No credits and no save yet:
// leaving the screen forgets everything.

const STEP_MS = 1000 / STEPS_PER_SECOND;
/** The page was asleep: the time missed is not played (it will be from step 2 on). */
const MAX_FRAME_MS = 1000;
const PANEL_REFRESH_MS = 250;

const PALETTE: PlaceableType[] = ['drill', 'smelter', 'hatchIn', 'hatchOut'];
const TOOLS: { id: Tool; label: string; icon: string }[] = [
  { id: 'belt', label: 'Tapis', icon: 'M4 12h14M13 6l6 6-6 6' },
  { id: 'select', label: 'Sélection', icon: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4' },
  { id: 'erase', label: 'Gomme', icon: 'M9 19l-5-5 9-9 6 6-8 8zM9 19h11' },
];

export function renderFactory(root: HTMLElement): () => void {
  const screen = new FactoryScreen(root);
  return () => screen.leave();
}

class FactoryScreen {
  readonly room = FIRST_ROOM;
  readonly view: RoomView;
  private readonly screen: HTMLElement;
  private readonly simulation = new RoomSimulation();
  private readonly editor: RoomEditor;
  private readonly rates = new RateMeter();
  private readonly holdBar = el('div', { class: 'factory-hold' });
  private readonly bar = el('div', { class: 'factory-bar' });
  private readonly barText = el('p', { class: 'factory-bar-text' });
  private readonly barButtons = el('div', { class: 'factory-bar-buttons' });
  private readonly toastBox = el('div', { class: 'factory-toast', role: 'status' });
  private readonly toolButtons = new Map<Tool, HTMLButtonElement>();
  private readonly paletteCounts = new Map<PlaceableType, HTMLElement>();
  private readonly holdTexts = new Map<ItemId, { count: HTMLElement; rate: HTMLElement }>();
  private readonly undoButton = toolButton('Annuler', 'M9 6L4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3');
  private readonly redoButton = toolButton('Rétablir', 'M15 6l5 5-5 5M20 11H10a5 5 0 0 0 0 10h3');
  private frame = 0;
  private lastFrame = performance.now();
  private pendingMs = 0;
  private stepsDone = 0;
  private panelAt = 0;
  private toastTimer = 0;
  /** An extra history entry absorbs the phone's back button once. */
  private backGuarded = false;

  constructor(root: HTMLElement) {
    const holder = el('div', { class: 'factory-room-holder' });
    this.bar.append(this.barText, this.barButtons);
    const palette = el('div', { class: 'factory-palette' });
    const tools = el('div', { class: 'factory-tools' });
    this.screen = el('div', { class: 'factory' }, topBar("L'Usine Filante", helpSlot(FACTORY_HELP)), this.holdBar, holder, this.toastBox, this.bar, palette, tools);
    root.append(this.screen);
    this.view = new RoomView(this.room, holder);
    this.editor = new RoomEditor(this);

    for (const type of PALETTE) palette.append(this.paletteButton(type));
    for (const { id, label, icon } of TOOLS) {
      const button = toolButton(label, icon);
      button.addEventListener('click', () => this.editor.setTool(id));
      this.toolButtons.set(id, button);
      tools.append(button);
    }
    this.undoButton.addEventListener('click', () => this.editor.undo());
    this.redoButton.addEventListener('click', () => this.editor.redo());
    tools.append(this.undoButton, this.redoButton);
    for (const item of ITEM_IDS) {
      const count = el('strong', { text: '0' });
      const rate = el('span', { class: 'factory-rate' });
      this.holdTexts.set(item, { count, rate });
      this.holdBar.append(el('span', { class: 'factory-hold-item', title: ITEMS[item].name, 'aria-label': ITEMS[item].name }, itemIcon(item), count, rate));
    }

    this.fitHeight();
    this.changed(false);
    window.addEventListener('resize', this.fitHeight);
    window.addEventListener('popstate', this.onBack);
    this.screen.addEventListener('pointerup', this.guardBack);
    this.frame = requestAnimationFrame(this.onFrame);
    openHelpOnFirstVisit(FACTORY_HELP);
  }

  leave(): void {
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.toastTimer);
    window.removeEventListener('resize', this.fitHeight);
    window.removeEventListener('popstate', this.onBack);
    this.view.destroy();
    freeCanvas(...this.screen.querySelectorAll('canvas'));
  }

  changed(layoutChanged: boolean): void {
    if (layoutChanged) {
      this.simulation.setPieces(this.editor.pieces);
      this.rates.restart();
    }
    for (const [id, button] of this.toolButtons) button.setAttribute('aria-pressed', String(this.editor.tool === id));
    this.undoButton.disabled = !this.editor.history.canUndo;
    this.redoButton.disabled = !this.editor.history.canRedo;
    for (const [type, count] of this.paletteCounts) {
      const left = this.editor.remaining(type);
      count.textContent = left === Infinity ? '' : `×${left}`;
      count.parentElement!.classList.toggle('is-empty', left <= 0);
    }
    this.fillBarButtons();
    this.refreshPanel();
  }

  toast(text: string): void {
    this.toastBox.textContent = text;
    this.toastBox.classList.add('is-shown');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastBox.classList.remove('is-shown'), 2500);
  }

  /** The phone's real inner height: 100dvh is not trusted in an installed app. */
  private readonly fitHeight = (): void => {
    this.screen.style.setProperty('--factory-height', `${window.innerHeight}px`);
  };

  // A browser ignores a history entry added without a touch, so the guard is set again at the next one.
  private readonly guardBack = (): void => {
    if (this.backGuarded) return;
    history.pushState(null, '', location.href);
    this.backGuarded = true;
  };

  /** Back closes the selection or the tool first, then asks once more before leaving the game. */
  private readonly onBack = (): void => {
    if (!this.backGuarded) return;
    this.backGuarded = false;
    if (this.editor.selected.size > 0 || this.editor.tool !== 'belt') this.editor.setTool('belt');
    else this.toast('Encore un retour pour quitter le jeu.');
  };

  private readonly onFrame = (time: number): void => {
    this.frame = requestAnimationFrame(this.onFrame);
    this.pendingMs += Math.min(MAX_FRAME_MS, Math.max(0, time - this.lastFrame));
    this.lastFrame = time;
    while (this.pendingMs >= STEP_MS) {
      this.pendingMs -= STEP_MS;
      this.simulation.step();
      this.stepsDone++;
      this.rates.afterStep(this.simulation, this.stepsDone);
    }
    this.view.draw(this.editor.pieces, this.simulation, this.editor.selected, this.editor.preview(), this.stepsDone, this.pendingMs / STEP_MS);
    if (time - this.panelAt < PANEL_REFRESH_MS) return;
    this.panelAt = time;
    this.refreshPanel();
  };

  private refreshPanel(): void {
    const rates = this.rates.perMinute();
    for (const [item, texts] of this.holdTexts) {
      setText(texts.count, String(this.simulation.hold[item]));
      const rate = rates ? rates[item] : null;
      setText(texts.rate, rate === null ? '…/min' : `${rate > 0 ? '+' : ''}${rate}/min`);
    }
    setText(this.barText, this.barMessage());
  }

  private barMessage(): string {
    const { selection, tool } = this.editor;
    if (selection.length > 1) return `${selection.length} éléments : fais-les glisser pour les déplacer.`;
    if (selection.length === 1) return this.describe(selection[0]);
    if (tool === 'select') return 'Entoure les éléments à déplacer.';
    if (tool === 'erase') return 'Passe le doigt sur ce qu’il faut ranger.';
    return 'Glisse pour tracer un tapis, touche pour en poser un seul.';
  }

  private describe(piece: Piece): string {
    const name = pieceName(piece.type);
    const status = this.simulation.statusOf(piece);
    if (status?.kind === 'active') return `${name} : au travail.`;
    if (status?.kind === 'waiting') return `${name} en attente : il manque ${ITEMS[status.missing].some}.`;
    if (status?.kind === 'blocked') return `${name} bloquée : sa sortie est pleine.`;
    if (piece.type === 'hatchIn' && piece.item) return this.simulation.hold[piece.item] > 0 ? `${name} : ${ITEMS[piece.item].name}.` : `${name} : la soute n’a plus ça.`;
    return piece.type === 'hatchOut' ? `${name} : range tout en soute.` : `${name} : touche-le encore pour le tourner.`;
  }

  private fillBarButtons(): void {
    const { editor } = this;
    const { selection } = editor;
    const buttons: HTMLElement[] = [];
    if (selection.length === 1) {
      const [piece] = selection;
      if (piece.type === 'hatchIn') {
        for (const item of ITEM_IDS) {
          const choice = el('button', { class: 'factory-chip', type: 'button', 'aria-label': ITEMS[item].name, 'aria-pressed': String(piece.item === item) }, itemIcon(item));
          choice.addEventListener('click', () => editor.setHatchItem(item));
          buttons.push(choice);
        }
      }
      if (piece.type !== 'hatchOut') buttons.push(chip('Tourner', () => editor.turnSelected()));
      if (piece.type === 'belt') buttons.push(chip('Ranger la ligne', () => editor.storeLine()));
    }
    if (selection.length > 0) buttons.push(chip('Ranger', () => editor.storeSelected()));
    else if (editor.tool === 'belt') {
      const lift = chip(editor.liftBelts ? 'Tracé : au-dessus du doigt' : 'Tracé : sous le doigt', () => {
        editor.liftBelts = !editor.liftBelts;
        this.changed(false);
      });
      buttons.push(lift);
    }
    this.barButtons.replaceChildren(...buttons);
  }

  private paletteButton(type: PlaceableType): HTMLElement {
    const count = el('span', { class: 'factory-palette-count' });
    const button = el('button', { class: 'factory-palette-button', type: 'button', 'data-piece': type }, pieceIcon(type), el('span', { text: pieceName(type) }), count);
    this.paletteCounts.set(type, count);
    button.addEventListener('pointerdown', () => {
      if (this.editor.remaining(type) <= 0 && isMachine(type)) this.toast(`${MACHINES[type].name} : elles sont toutes posées.`);
    });
    this.editor.addSource(button, type);
    return button;
  }
}

function setText(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

function chip(label: string, action: () => void): HTMLButtonElement {
  const button = el('button', { class: 'factory-chip', type: 'button' }, label);
  button.addEventListener('click', action);
  return button;
}

function toolButton(label: string, path: string): HTMLButtonElement {
  const button = el('button', { class: 'factory-tool', type: 'button' });
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${label}</span>`;
  return button;
}

/** A small canvas whose unit is one cell. */
function icon(size: number, cells: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = el('canvas', { class: 'factory-icon', 'aria-hidden': 'true' });
  const pixels = Math.round(size * Math.min(window.devicePixelRatio || 1, 3));
  canvas.width = canvas.height = pixels;
  canvas.style.width = canvas.style.height = `${size}px`;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(pixels / cells, pixels / cells);
  draw(ctx);
  return canvas;
}

function itemIcon(item: ItemId): HTMLCanvasElement {
  return icon(24, 1, (ctx) => drawItem(ctx, item, 0.5, 0.5, 0.88));
}

function pieceIcon(type: PlaceableType): HTMLCanvasElement {
  const piece: Piece = { id: 0, type, x: 0, y: 0, dir: 1, ...(type === 'hatchIn' ? { item: 'ferrite' as ItemId } : {}) };
  if (isMachine(type)) return icon(38, 2.25, (ctx) => { ctx.translate(0, 0.1); drawMachine(ctx, piece, { kind: 'active' }, 0, 1.2); });
  return icon(38, 1.5, (ctx) => { ctx.translate(0.25, 0.25); drawHatch(ctx, FIRST_ROOM, piece); });
}
