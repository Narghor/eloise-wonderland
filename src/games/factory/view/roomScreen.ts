import { el } from '../../../dom';
import { helpSlot } from '../../../help';
import { ITEMS, ITEM_IDS, type ItemId } from '../data/items';
import { BASE_WORK, MACHINES, RECIPES, SPEED_STEP, perMinute, type RecipeId } from '../data/machines';
import { roomName as plannedName, type Room } from '../data/rooms';
import { FACTORY_HELP } from '../factoryHelp';
import type { History } from '../logic/history';
import { cellsOf, exitCell, isMachine, leadsTo, meltingPieces, pieceAt, pieceName, recipeOf, takesFrom, type Piece } from '../logic/layout';
import {
  crossingUnlocked, isMachineUnlocked, machinesPlaced, reactorPower, recipesFor, roomName, roomOf, shipPowerUsed, speedLevels, splitterUnlocked, type FactoryState, type OwnedRoom,
} from '../logic/progress';
import type { Cruise } from '../logic/cruise';
import { guideStep } from '../logic/guide';
import { roomState } from '../logic/roomState';
import type { ShipSimulation } from '../logic/ship';
import type { ItemCounts, RoomSimulation } from '../logic/simulation';
import { itemIcon, number, pieceIcon, recipeStrip, setText } from './icons';
import { openRename } from './panels';
import { RoomEditor, type EditorHost, type PlaceableType, type Tool } from './roomEditor';
import { RoomView } from './roomView';

// One room, alone on the screen: what it makes, and the tools to build it. No contract, no project here.

export interface RoomHost {
  readonly state: FactoryState;
  readonly ship: ShipSimulation;
  toast(text: string): void;
  /** The layout of this room changed: its measures start again and the game is saved soon. */
  layoutChanged(room: OwnedRoom): void;
  /** The room got another name. */
  renamed(room: OwnedRoom): void;
  /** What this room brings to the hold per minute, or null while it is too early to tell. */
  roomRates(room: OwnedRoom): ItemCounts | null;
  /** What this room takes in, makes and sends out per minute. */
  roomCruise(room: OwnedRoom): Cruise;
  /** Back to the ship. */
  leaveRoom(): void;
}

const PALETTE: PlaceableType[] = ['drill', 'smelter', 'press', 'drawer', 'assembler', 'stabilizer', 'hatchIn', 'hatchOut', 'splitter', 'crossing'];
const TOOLS: { id: Tool; label: string; icon: string }[] = [
  { id: 'belt', label: 'Tapis', icon: 'M4 12h14M13 6l6 6-6 6' },
  { id: 'select', label: 'Encadrer', icon: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4' },
  { id: 'erase', label: 'Gomme', icon: 'M9 19l-5-5 9-9 6 6-8 8zM9 19h11' },
];
const TURN_ICON = 'M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5';
const REMOVE_ICON = 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13';
/** Room kept between the actions over a piece and the piece, in pixels. */
const ACTIONS_GAP = 6;

export class RoomScreen implements EditorHost {
  readonly room: Room;
  readonly view: RoomView;
  readonly element: HTMLElement;
  private readonly simulation: RoomSimulation;
  private readonly editor: RoomEditor;
  private readonly title = el('span');
  private readonly backButton = el('button', { class: 'factory-room-back', type: 'button', 'aria-label': 'Retour au vaisseau' });
  private readonly powerText = el('button', { class: 'factory-room-power', type: 'button' });
  private readonly bar = el('div', { class: 'factory-bar-text' });
  private readonly barButtons = el('div', { class: 'factory-bar-buttons' });
  private readonly palette = el('div', { class: 'factory-palette' });
  /** Over the piece chosen: turn it, take it away. */
  private readonly actions = el('div', { class: 'factory-piece-actions' });
  private readonly toolButtons = new Map<Tool, HTMLButtonElement>();
  private readonly undoButton = toolButton('Annuler', 'M9 6L4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3');
  private readonly redoButton = toolButton('Rétablir', 'M15 6l5 5-5 5M20 11H10a5 5 0 0 0 0 10h3');
  private paletteKey = '';
  private barKey = '';
  private actionsKey = '';
  private melting: { pieces: Piece[]; ids: Set<number> } | null = null;

  constructor(private readonly host: RoomHost, private readonly owned: OwnedRoom, history: History) {
    this.room = roomOf(owned);
    this.simulation = host.ship.room(owned.id);
    // An arrow and the ship: what it leads back to, in little room, so the name of the room keeps its place.
    const back = this.backButton;
    back.innerHTML = '<span aria-hidden="true">‹</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c3 2.4 4.6 6 4.6 10.4L15 17H9l-1.6-4.6C7.4 8 9 4.4 12 2zM9 17l-3 4M15 17l3 4M12 17v4M12 8.5v.01"/></svg>';
    back.addEventListener('click', () => host.leaveRoom());
    const rename = el('button', { class: 'factory-room-title', type: 'button', 'aria-label': 'Renommer la salle' }, this.title, el('span', { class: 'factory-room-pen', 'aria-hidden': 'true', text: '✎' }));
    rename.addEventListener('click', () => openRename(roomName(owned), (name) => {
      if (name && name !== plannedName(owned.id)) owned.name = name;
      else delete owned.name;
      setText(this.title, roomName(owned));
      host.renamed(owned);
    }));
    setText(this.title, roomName(owned));
    this.powerText.addEventListener('click', () => {
      const { state } = host;
      host.toast(`Énergie du vaisseau : tes machines en prennent ${shipPowerUsed(state)} sur ${reactorPower(state)}.`);
    });
    const head = el('header', { class: 'factory-room-head' }, back, rename, this.powerText, helpSlot(FACTORY_HELP));
    const holder = el('div', { class: 'factory-room-holder' }, this.actions);
    const tools = el('div', { class: 'factory-tools' });
    const build = el('div', { class: 'factory-build' }, el('div', { class: 'factory-bar' }, this.bar, this.barButtons), this.palette, tools);
    this.element = el('div', { class: 'factory-room-screen' }, head, holder, build);
    // A touch beside the room, out of any button, lets go of what is chosen.
    this.element.addEventListener('pointerdown', (event) => {
      if (!(event.target as Element).closest('button, canvas, input')) this.editor.letGo();
    });
    this.view = new RoomView(this.room, holder);
    this.editor = new RoomEditor(this, owned.pieces, history);
    this.editor.liftBelts = host.state.liftBelts === true;

    for (const { id, label, icon } of TOOLS) {
      const button = toolButton(label, icon);
      button.addEventListener('click', () => this.editor.setTool(id));
      this.toolButtons.set(id, button);
      tools.append(button);
    }
    this.undoButton.addEventListener('click', () => this.editor.undo());
    this.redoButton.addEventListener('click', () => this.editor.redo());
    tools.append(this.undoButton, this.redoButton);
    this.changed(false);
  }

  destroy(): void {
    this.view.destroy();
  }

  /** While the ship catches up with the time away, the room is only watched. */
  set frozen(frozen: boolean) {
    this.editor.enabled = !frozen;
  }

  draw(seconds: number, ahead: number): void {
    const preview = this.editor.preview();
    this.view.draw(this.editor.pieces, this.simulation, this.editor.selected, preview, seconds, ahead);
    this.placeActions(preview !== null);
  }

  /** Back lets go of the selection and the tool first, then leaves the room. */
  back(): void {
    if (this.editor.selected.size > 0 || this.editor.tool !== 'belt') this.editor.setTool('belt');
    else this.host.leaveRoom();
  }

  refresh(): void {
    const { state } = this.host;
    const used = shipPowerUsed(state);
    const power = reactorPower(state);
    setText(this.powerText, `⚡ ${used}/${power}`);
    this.powerText.classList.toggle('is-full', used >= power);
    this.fillBar();
  }

  // What the editor calls.

  changed(layoutChanged: boolean): void {
    if (layoutChanged) {
      this.owned.pieces = this.editor.pieces;
      this.simulation.setPieces(this.editor.pieces);
      this.host.layoutChanged(this.owned);
    }
    for (const [id, button] of this.toolButtons) button.setAttribute('aria-pressed', String(this.editor.tool === id));
    this.undoButton.disabled = !this.editor.history.canUndo;
    this.redoButton.disabled = !this.editor.history.canRedo;
    this.fillPalette();
    this.fillBarButtons();
    // Placed again at the next frame, hidden too when nothing is chosen any more.
    this.actionsKey = 'stale';
    this.refresh();
  }

  toast(text: string): void {
    this.host.toast(text);
  }

  newPiece(type: PlaceableType, id: number): Piece {
    const { state } = this.host;
    const piece: Piece = { id, type, x: 0, y: 0, dir: 1 };
    if (type === 'hatchIn') piece.item = ITEM_IDS.find((item) => state.hold[item] > 0) ?? 'ferriteIngot';
    if (isMachine(type)) piece.recipe = recipesFor(state, type)[0];
    return piece;
  }

  refusesNew(type: PlaceableType): string | null {
    if (!isMachine(type)) return null;
    const { name, power } = MACHINES[type];
    if (this.leftToPlace(type) <= 0) return `${name} : toutes posées. Achète-en dans Projets, Machines.`;
    const free = reactorPower(this.host.state) - shipPowerUsed(this.host.state);
    return power > free ? `${name} : il faut ${power} ⚡, il en reste ${Math.max(0, free)}.` : null;
  }

  private leftToPlace(type: PlaceableType): number {
    if (!isMachine(type)) return Infinity;
    return this.host.state.owned[type] - machinesPlaced(this.host.state, type);
  }

  // The actions over the piece chosen.

  private placeActions(gesture: boolean): void {
    const selection = this.editor.selection;
    const key = gesture || selection.length === 0 ? '' : `${selection.map((piece) => `${piece.id},${piece.x},${piece.y},${piece.dir}`).join()}|${this.view.cellSize}`;
    if (key === this.actionsKey) return;
    this.actionsKey = key;
    this.actions.hidden = key === '';
    if (key === '') return;
    const buttons: HTMLElement[] = [];
    const [piece] = selection;
    if (selection.length === 1 && piece.type !== 'hatchOut' && piece.type !== 'crossing') buttons.push(actionButton('Tourner', TURN_ICON, () => this.editor.turnSelected()));
    if (selection.length === 1 && piece.type === 'belt') buttons.push(actionButton('Toute la ligne', REMOVE_ICON, () => this.editor.storeLine()));
    buttons.push(actionButton(selection.length > 1 ? `Retirer (${selection.length})` : 'Retirer', REMOVE_ICON, () => this.editor.storeSelected()));
    this.actions.replaceChildren(...buttons);
    // Above the pieces, or under them when there is no room above.
    const cells = selection.flatMap(cellsOf);
    const left = Math.min(...cells.map((cell) => cell.x));
    const right = Math.max(...cells.map((cell) => cell.x)) + 1;
    const top = Math.min(...cells.map((cell) => cell.y));
    const bottom = Math.max(...cells.map((cell) => cell.y)) + 1;
    const above = this.view.cellBox(left, top, right - left);
    const below = this.view.cellBox(left, bottom, right - left);
    const holder = this.actions.parentElement!;
    const height = this.actions.offsetHeight;
    const width = this.actions.offsetWidth;
    const middle = above.left + above.size / 2;
    this.actions.style.left = `${Math.min(holder.clientWidth - width - 4, Math.max(4, middle - width / 2))}px`;
    this.actions.style.top = `${above.top - height - ACTIONS_GAP >= 0 ? above.top - height - ACTIONS_GAP : below.top + ACTIONS_GAP}px`;
  }

  // The bar under the room: what is chosen, or what the tool does.

  private fillBar(): void {
    const { selection, tool } = this.editor;
    const [piece] = selection;
    const status = piece ? this.simulation.statusOf(piece) : null;
    const hint = selection.length === 0 ? this.hintText() : '';
    const production = selection.length === 0 && !hint ? this.productionNow() : null;
    const key = production ? `p${production.key}` : selection.length === 1 ? `${piece.id}${piece.type}${piece.recipe}${piece.item}${status?.kind}${status?.kind === 'waiting' ? status.missing : ''}${piece.type === 'hatchIn' && piece.item ? this.host.state.hold[piece.item] : ''}${piece.type === 'hatchOut' ? this.simulation.fullItemAt(piece) : ''}${this.troubleOf(piece)}` : `${selection.length}${tool}${hint}`;
    if (key === this.barKey) return;
    this.barKey = key;
    if (selection.length === 1) {
      this.bar.replaceChildren(...this.describe(piece));
      return;
    }
    // The first minutes of the game are told here, under the room: nothing ever covers it.
    if (hint) {
      this.bar.replaceChildren(el('span', { class: 'factory-hint', text: hint }));
      return;
    }
    if (production) {
      this.bar.replaceChildren(...production.nodes);
      // A line longer than the screen fades out on the right: it scrolls.
      requestAnimationFrame(() => {
        for (const line of this.bar.querySelectorAll<HTMLElement>('.factory-flow-items')) line.classList.toggle('is-more', line.scrollWidth > line.clientWidth + 1);
      });
      return;
    }
    this.bar.replaceChildren(el('span', { text: selection.length > 1 ? `${selection.length} pièces : fais-les glisser ensemble.` : '' }));
  }

  /**
   * Nothing chosen: what the docks take from the hold, all the machines make, and what the docks send to it, per minute. A room in
   * trouble says so first, in the place of what it makes.
   */
  private productionNow(): { key: string; nodes: Node[] } {
    const { pieces } = this.editor;
    if (pieces.length === 0) return { key: 'empty', nodes: [] };
    const { rates, made, taken, sent } = this.host.roomCruise(this.owned);
    const health = roomState(pieces, this.simulation, rates);
    const items = (keep: (item: ItemId) => boolean): ItemId[] => ITEM_IDS.filter(keep).sort((a, b) => ITEMS[a].value - ITEMS[b].value);
    const lines: [string, ItemId[], (item: ItemId) => number][] = [
      ['Entre', items((item) => taken[item] > 0), (item) => taken[item]],
      ['Fabrique', health.health === 'ok' ? items((item) => made[item] > 0) : [], (item) => made[item]],
      ['Sort', items((item) => sent[item] > 0), (item) => sent[item]],
    ];
    const shown = lines.filter(([, list]) => list.length > 0);
    const key = `${health.health}${health.text}|${shown.map(([label, list, rate]) => `${label}${list.map((item) => `${item}${rate(item)}`).join()}`).join('|')}`;
    const tag = el('span', { class: 'factory-bar-line' }, el('span', { class: `factory-state is-${health.health}` }, el('i', { class: `factory-dot is-${health.health}` }), health.text));
    return { key, nodes: [...(health.health === 'ok' ? [] : [tag]), ...shown.map(([label, list, rate]) => el('span', { class: 'factory-flow' },
      el('span', { class: 'factory-flow-label', text: label }),
      el('span', { class: 'factory-flow-items' }, ...list.map((item) => el('span', { class: 'factory-flow-item', title: ITEMS[item].name }, itemIcon(item, 16), rate(item).toLocaleString('fr-FR', { maximumFractionDigits: 1 })))))),
    ] };
  }

  /** A machine says what it takes, what it gives, how fast, and how it is doing. */
  private describe(piece: Piece): Node[] {
    const name = el('strong', { text: pieceName(piece.type) });
    const status = this.simulation.statusOf(piece);
    const recipe = recipeOf(piece);
    if (recipe && isMachine(piece.type)) {
      const speed = 1 + (SPEED_STEP * speedLevels(this.host.state)[piece.type]) / BASE_WORK;
      const rate = perMinute(recipe) * speed;
      const state = status?.kind === 'waiting' ? stateTag(`il manque ${ITEMS[status.missing].some}`, 'warn')
        : status?.kind === 'blocked' ? stateTag(this.blockedWhy(piece), 'bad')
          : stateTag('au travail', 'ok');
      const perMin = el('span', { class: 'factory-bar-rate', text: `${rate.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} / min` });
      // With a choice of recipes, the choices below show them; else the recipe is told here.
      if (recipesFor(this.host.state, piece.type).length > 1) return [el('span', { class: 'factory-bar-line' }, name, state, perMin)];
      return [el('span', { class: 'factory-bar-line' }, name, state), el('span', { class: 'factory-bar-line' }, recipeStrip(recipe, 22), perMin)];
    }
    if (piece.type === 'hatchIn' && piece.item) {
      return [el('span', { class: 'factory-bar-line' }, name, el('span', { text: `fait entrer ${ITEMS[piece.item].some} (${number(this.host.state.hold[piece.item])} en soute)` }))];
    }
    if (piece.type === 'hatchOut') {
      const full = this.simulation.fullItemAt(piece);
      return [el('span', { class: 'factory-bar-line' }, name, full ? stateTag(ITEMS[full].unstored ? `${ITEMS[full].name.toLowerCase()} : ne se range pas, utilise-la dans cette salle` : `soute pleine de ${ITEMS[full].plural}`, 'bad') : el('span', { text: 'range tout ce qui y entre' }))];
    }
    const trouble = this.troubleOf(piece);
    if (trouble) return [el('span', { class: 'factory-bar-line' }, name, stateTag(trouble, 'bad'))];
    // A belt needs no words; the junctions, met less often, say what they do.
    const about = { belt: '', splitter: 'partage ce qui arrive entre ses sorties', crossing: 'deux lignes se croisent sans se mêler' }[piece.type as 'belt' | 'splitter' | 'crossing'];
    return [el('span', { class: 'factory-bar-line' }, name, ...(about ? [el('span', { text: about })] : []))];
  }

  /** Why a machine's items cannot leave. */
  private blockedWhy(piece: Piece): string {
    if (leadsNowhere(this.editor.pieces, piece)) return 'rien ne prend ses objets';
    const next = pieceAt(this.editor.pieces, exitCell(piece));
    if (next && this.simulation.stalls().some((stall) => stall.piece.id === next.id)) return 'la voltite s’arrête juste après : un tapis voisin porte autre chose';
    return 'la suite est pleine';
  }

  /** What goes wrong on a belt: the ice melts before it, or the voltite on it is stopped. */
  private troubleOf(piece: Piece): string {
    if (piece.type !== 'belt' && piece.type !== 'splitter' && piece.type !== 'crossing') return '';
    if (this.melting?.pieces !== this.editor.pieces) this.melting = { pieces: this.editor.pieces, ids: meltingPieces(this.editor.pieces) };
    if (this.melting.ids.has(piece.id)) return 'la glace fond avant d’arriver ici (8 cases au plus)';
    const stall = this.simulation.stalls().find((candidate) => candidate.piece.id === piece.id);
    if (stall) return stall.by.id === piece.id ? 'la voltite s’arrête : l’autre ligne du croisement porte autre chose' : 'la voltite s’arrête : le tapis voisin porte autre chose';
    return '';
  }

  /** The choices of the piece chosen: what a machine makes, what a dock brings in. */
  private fillBarButtons(): void {
    const { editor } = this;
    const { state } = this.host;
    const buttons: HTMLElement[] = [];
    const [piece] = editor.selection;
    if (editor.selection.length === 1) {
      const choice = (content: HTMLElement, label: string, isChosen: boolean, choose: () => void): void => {
        const button = chip('', choose);
        button.append(content);
        button.setAttribute('aria-label', label);
        button.setAttribute('aria-pressed', String(isChosen));
        buttons.push(button);
      };
      if (piece.type === 'hatchIn') {
        for (const item of ITEM_IDS) if (state.hold[item] > 0 || piece.item === item) choice(itemIcon(item), ITEMS[item].name, piece.item === item, () => editor.setHatchItem(item));
      }
      if (isMachine(piece.type)) {
        const recipes = recipesFor(state, piece.type);
        // Counts are shown once two recipes make the same item: they are what tells them apart.
        const outputs = recipes.map((recipe) => RECIPES[recipe].output);
        const counts = outputs.some((output, i) => outputs.indexOf(output) !== i);
        if (recipes.length > 1) for (const recipe of recipes) {
          const name = recipeLabel(recipe);
          choice(el('span', { class: 'factory-chip-recipe' }, recipeStrip(RECIPES[recipe], 18, counts), el('small', { text: name })), name, piece.recipe === recipe, () => editor.setRecipe(recipe));
        }
      }
    }
    this.barButtons.replaceChildren(...buttons);
    this.barButtons.hidden = buttons.length === 0;
    this.barKey = '';
    // The choice made is in view, however many there are.
    const chosen = buttons.find((button) => button.getAttribute('aria-pressed') === 'true');
    if (chosen) requestAnimationFrame(() => {
      const row = this.barButtons.getBoundingClientRect();
      const box = chosen.getBoundingClientRect();
      this.barButtons.scrollLeft += box.left - row.left - (row.width - box.width) / 2;
    });
  }

  /** The guide of the first minutes, told under the room: what to do next, never what is seen already. */
  private hintText(): string {
    const step = guideStep(this.host.state);
    const { pieces } = this.editor;
    const has = (type: Piece['type']): boolean => pieces.some((piece) => piece.type === type);
    const linked = (from: Piece['type'], to: Piece['type']): boolean => pieces.some((piece) => piece.type === from && leadsTo(pieces, piece, to));
    this.backButton.classList.toggle('is-guide', step !== null && step !== 'build' && step !== 'placePress');
    switch (step) {
      case null: return '';
      case 'build':
        if (!has('drill')) return 'Fais glisser la foreuse jusqu’au bord de la salle.';
        if (!has('smelter')) return 'Fais glisser la fonderie dans la salle.';
        if (!linked('drill', 'smelter')) return 'Relie-les : glisse le doigt de la foreuse à la fonderie.';
        if (!has('hatchOut')) return 'Pose « Vers la soute » contre le bord : ce qui y entre part en soute.';
        return 'Relie la fonderie à « Vers la soute ».';
      case 'placePress':
        if (!has('press')) return 'Fais glisser la presse dans la salle.';
        if (!pieces.some((piece) => (piece.type === 'hatchIn' || piece.type === 'smelter') && leadsTo(pieces, piece, 'press'))) {
          return has('hatchIn') ? 'Relie « Depuis la soute » à la presse.' : 'Pose « Depuis la soute » contre le bord : il sort des lingots de la soute.';
        }
        return has('hatchOut') && pieces.filter((piece) => piece.type === 'hatchOut').length > 1 ? 'Relie la presse à « Vers la soute ».' : 'Pose un autre « Vers la soute » et relie la presse à lui.';
      case 'contract': return 'Tes lingots partent en soute. Touche ‹, puis Contrats.';
      case 'hold': return 'Tes plaques partent en soute. Touche ‹, puis Soute.';
      default: return 'Touche ‹, puis Projets.';
    }
  }

  /** Machines owned and unlocked, the docks, and the junctions once unlocked. Each machine shows its recipe. */
  private fillPalette(): void {
    const { state } = this.host;
    const types = PALETTE.filter((type) => (isMachine(type) ? isMachineUnlocked(state, type) && state.owned[type] > 0
      : type === 'splitter' ? splitterUnlocked(state) : type === 'crossing' ? crossingUnlocked(state) : true));
    const key = `${types.join()}|${types.filter(isMachine).map((type) => recipesFor(state, type).join('+')).join()}`;
    if (key !== this.paletteKey) {
      this.paletteKey = key;
      this.palette.replaceChildren(...types.map((type) => {
        const piece = this.newPiece(type, 0);
        const recipe = recipeOf(piece);
        const button = el('button', { class: 'factory-palette-button', type: 'button', 'data-piece': type }, pieceIcon(piece, 34), el('span', { text: pieceName(type) }),
          recipe ? recipeStrip(recipe, 13, false) : el('span', { class: 'factory-palette-about' }),
          el('span', { class: 'factory-palette-count' }));
        this.editor.addSource(button, type);
        return button;
      }));
    }
    for (const button of this.palette.children as HTMLCollectionOf<HTMLElement>) {
      const type = button.dataset.piece as PlaceableType;
      const left = this.leftToPlace(type);
      button.lastElementChild!.textContent = left === Infinity ? '' : `×${Math.max(0, left)}`;
      button.classList.toggle('is-empty', this.refusesNew(type) !== null);
    }
  }
}

/** A recipe in a word or two: its own name, else what it makes, « Ferrite » rather than « Lingot de ferrite ». */
function recipeLabel(id: RecipeId): string {
  const recipe = RECIPES[id];
  if (recipe.name) return recipe.name;
  const short = ITEMS[recipe.output].name.replace(/^(Minerai|Lingot) de /, '');
  return short[0].toUpperCase() + short.slice(1);
}

/** Nothing stands at the exit, or something that takes nothing from this side. */
function leadsNowhere(pieces: Piece[], piece: Piece): boolean {
  const next = pieceAt(pieces, exitCell(piece));
  return !next || !takesFrom(next, piece.dir);
}

function stateTag(text: string, health: 'ok' | 'warn' | 'bad'): HTMLElement {
  return el('span', { class: `factory-state is-${health}` }, el('i', { class: `factory-dot is-${health}` }), text);
}

export function chip(label: string, action: () => void): HTMLButtonElement {
  const button = el('button', { class: 'factory-chip', type: 'button' }, label);
  button.addEventListener('click', action);
  return button;
}

function toolButton(label: string, path: string): HTMLButtonElement {
  const button = el('button', { class: 'factory-tool', type: 'button' });
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${label}</span>`;
  return button;
}

function actionButton(label: string, path: string, action: () => void): HTMLButtonElement {
  const button = el('button', { class: 'factory-action', type: 'button' });
  button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${label}</span>`;
  // Down on the button, not on the room under it: the editor never sees this touch.
  button.addEventListener('pointerdown', (event) => event.stopPropagation());
  button.addEventListener('click', action);
  return button;
}
