import './factory.css';
import { el, freeCanvas, topBar } from '../../dom';
import { addCoins } from '../../companion/companionSave';
import { todayKey } from '../../daily/daily';
import { helpSlot, openHelpOnFirstVisit } from '../../help';
import { ITEMS, ITEM_IDS, type ItemId } from './data/items';
import { MACHINES, RECIPES, STEPS_PER_SECOND } from './data/machines';
import { JUNCTION_LEVEL } from './data/progress';
import { FIRST_ROOM } from './data/rooms';
import { FACTORY_HELP } from './factoryHelp';
import { loadFactory, saveFactory } from './factorySave';
import { exitCell, isMachine, leadsTo, pieceAt, pieceName, powerUsed, takesFrom, type Piece } from './logic/layout';
import { STEP_MS, playSteps, stepsDue } from './logic/offline';
import { canDeliver, capacityAt, completeTiers, deliver, levelOf, levelProgress, reactorPower, recipesFor, replaceContract, type FactoryState } from './logic/progress';
import { RoomSimulation, noItems, type ItemCounts } from './logic/simulation';
import { ContractBoard } from './view/contractBoard';
import { credits, itemIcon, number, pieceIcon, setText } from './view/icons';
import { closePanel, openAbsence, openHold, openLevel, openTier, openWorkshop } from './view/panels';
import { RateMeter } from './view/rateMeter';
import { RoomEditor, type PlaceableType, type Tool } from './view/roomEditor';
import { RoomView } from './view/roomView';

// L'Usine Filante, step 2: one room to play in. The bottom of the screen shows the contracts, or the building tools.

const PANEL_REFRESH_MS = 250;
const SAVE_DELAY_MS = 1500;
/** Time given to the simulation in each frame while it catches up: the screen never freezes. */
const CATCH_UP_SLICE_MS = 12;
const CATCH_UP_BATCH = 100;
/** More steps late than this: the player was away. */
const AWAY_STEPS = 10 * STEPS_PER_SECOND;
/** A shorter absence is caught up without a word. */
const SUMMARY_AFTER_MS = 2 * 60_000;

const PALETTE: PlaceableType[] = ['drill', 'smelter', 'press', 'drawer', 'assembler', 'hatchIn', 'hatchOut', 'splitter', 'crossing'];
const TOOLS: { id: Tool; label: string; icon: string }[] = [
  { id: 'belt', label: 'Tapis', icon: 'M4 12h14M13 6l6 6-6 6' },
  { id: 'select', label: 'Sélection', icon: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4' },
  { id: 'erase', label: 'Gomme', icon: 'M9 19l-5-5 9-9 6 6-8 8zM9 19h11' },
];

export function renderFactory(root: HTMLElement): () => void {
  const loaded = loadFactory(Date.now());
  if ('problem' in loaded) {
    // Never written over: a newer version of the site, or a repair, may still read it.
    const text = loaded.problem === 'newer' ? 'Cette partie vient d’une version plus récente du site : recharge la page pour le mettre à jour.' : 'Cette partie est illisible. Elle est gardée telle quelle : rien n’a été effacé.';
    root.append(el('div', { class: 'factory' }, topBar("L'Usine Filante"), el('p', { class: 'factory-notice', text })));
    return () => {};
  }
  const screen = new FactoryScreen(root, loaded.state);
  return () => screen.leave();
}

/** The catching up under way. */
interface CatchUp {
  awayMs: number;
  capped: boolean;
  storedBefore: ItemCounts;
  computeMs: number;
}

class FactoryScreen {
  readonly room = FIRST_ROOM;
  readonly view: RoomView;
  private readonly screen: HTMLElement;
  private readonly simulation: RoomSimulation;
  private readonly editor: RoomEditor;
  private readonly rates = new RateMeter();
  private readonly board: ContractBoard;
  private readonly creditsText = el('strong', { class: 'factory-credits' });
  private readonly powerText = el('span', { class: 'factory-power' });
  private readonly levelText = el('span');
  private readonly levelBar = el('span');
  private readonly rateBar = el('div', { class: 'factory-rates' });
  private readonly hint = el('p', { class: 'factory-hint' });
  private readonly hintBand = el('div', { class: 'factory-hint-band' }, this.hint);
  private readonly busy = el('div', { class: 'factory-busy' }, el('span', { text: 'Le vaisseau rattrape le temps…' }));
  private readonly barText = el('p', { class: 'factory-bar-text' });
  private readonly barButtons = el('div', { class: 'factory-bar-buttons' });
  private readonly toastBox = el('div', { class: 'factory-toast', role: 'status' });
  private readonly palette = el('div', { class: 'factory-palette' });
  private readonly toolButtons = new Map<Tool, HTMLButtonElement>();
  private readonly undoButton = toolButton('Annuler', 'M9 6L4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3');
  private readonly redoButton = toolButton('Rétablir', 'M15 6l5 5-5 5M20 11H10a5 5 0 0 0 0 10h3');
  private paletteKey = '';
  private ratesKey = '';
  private frame = 0;
  private stepsDone = 0;
  private catchUp: CatchUp | null = null;
  private panelAt = 0;
  private toastTimer = 0;
  private saveTimer = 0;
  private saveWarned = false;
  /** An extra history entry absorbs the phone's back button once. */
  private backGuarded = false;

  constructor(root: HTMLElement, readonly state: FactoryState) {
    this.simulation = new RoomSimulation(state.hold, capacityAt(levelOf(state)));
    this.simulation.restore(state.pieces, state.contents);
    this.board = new ContractBoard((id) => this.deliver(id), (id) => {
      replaceContract(this.state, id, Math.random);
      this.acted();
    });

    const holder = el('div', { class: 'factory-room-holder' }, this.busy);
    const status = el('div', { class: 'factory-status' }, this.creditsText, this.powerText, el('span', { class: 'factory-level' }, this.levelText, el('span', { class: 'factory-gauge' }, this.levelBar)));
    const holdButton = chip('Soute', () => openHold(this.state, this.rates.perMinute()));
    const workshopButton = chip('Atelier', () => openWorkshop(this));
    const buildButton = chip('Aménager', () => this.setBuilding(true));
    buildButton.classList.add('factory-main');
    const playPanel = el('div', { class: 'factory-play' }, this.board.element, el('div', { class: 'factory-play-buttons' }, holdButton, workshopButton, buildButton));
    const tools = el('div', { class: 'factory-tools' });
    const buildPanel = el('div', { class: 'factory-build' }, el('div', { class: 'factory-bar' }, this.barText, this.barButtons), this.palette, tools);
    this.screen = el('div', { class: 'factory' }, topBar("L'Usine Filante", helpSlot(FACTORY_HELP)), status, this.rateBar, this.hintBand, holder, this.toastBox, playPanel, buildPanel);
    root.append(this.screen);
    this.view = new RoomView(this.room, holder);
    this.editor = new RoomEditor(this, state.pieces);

    for (const { id, label, icon } of TOOLS) {
      const button = toolButton(label, icon);
      button.addEventListener('click', () => this.editor.setTool(id));
      this.toolButtons.set(id, button);
      tools.append(button);
    }
    this.undoButton.addEventListener('click', () => this.editor.undo());
    this.redoButton.addEventListener('click', () => this.editor.redo());
    const done = toolButton('Terminé', 'M5 13l5 5L20 7');
    done.classList.add('factory-main');
    done.addEventListener('click', () => this.setBuilding(false));
    tools.append(this.undoButton, this.redoButton, done);
    // Outside the building mode, touching the room opens it, on the piece touched.
    this.view.canvas.addEventListener('click', (event) => {
      if (this.editor.enabled || this.catchUp) return;
      const at = this.view.toCells(event.clientX, event.clientY);
      const piece = pieceAt(this.editor.pieces, { x: Math.floor(at.x), y: Math.floor(at.y) });
      if (!piece) return;
      this.setBuilding(true);
      this.editor.choose(piece);
    });

    this.fitHeight();
    this.changed(false);
    window.addEventListener('resize', this.fitHeight);
    window.addEventListener('popstate', this.onBack);
    window.addEventListener('pagehide', this.saveNow);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.screen.addEventListener('pointerup', this.guardBack);
    this.frame = requestAnimationFrame(this.onFrame);
    openHelpOnFirstVisit(FACTORY_HELP);
  }

  leave(): void {
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.toastTimer);
    this.saveNow();
    closePanel();
    window.removeEventListener('resize', this.fitHeight);
    window.removeEventListener('popstate', this.onBack);
    window.removeEventListener('pagehide', this.saveNow);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.view.destroy();
    freeCanvas(...this.screen.querySelectorAll('canvas'));
  }

  // What the editor and the windows call.

  changed(layoutChanged: boolean): void {
    if (layoutChanged) {
      this.state.pieces = this.editor.pieces;
      this.simulation.setPieces(this.editor.pieces);
      this.rates.restart();
      this.saveSoon();
    }
    for (const [id, button] of this.toolButtons) button.setAttribute('aria-pressed', String(this.editor.tool === id));
    this.undoButton.disabled = !this.editor.history.canUndo;
    this.redoButton.disabled = !this.editor.history.canRedo;
    this.fillPalette();
    this.fillBarButtons();
    this.refreshPanel();
  }

  spent(): void {
    this.acted();
  }

  newPiece(type: PlaceableType, id: number): Piece {
    const piece: Piece = { id, type, x: 0, y: 0, dir: 1 };
    if (type === 'hatchIn') piece.item = ITEM_IDS.find((item) => this.state.hold[item] > 0) ?? 'ferriteIngot';
    if (isMachine(type)) piece.recipe = recipesFor(this.state, type)[0];
    return piece;
  }

  refusesNew(type: PlaceableType): string | null {
    if (!isMachine(type)) return null;
    const { name, power } = MACHINES[type];
    if (this.leftToPlace(type) <= 0) return `${name} : elles sont toutes posées. L’atelier en vend.`;
    const free = reactorPower(this.state) - powerUsed(this.editor.pieces);
    return power > free ? `${name} : il faut ${power} ⚡, il en reste ${Math.max(0, free)}. Retire une machine de la salle ou agrandis le réacteur.` : null;
  }

  toast(text: string): void {
    this.toastBox.textContent = text;
    // An open window covers the page: the message shows on top of it.
    (document.querySelector('dialog.factory-dialog[open]') ?? this.screen).append(this.toastBox);
    this.toastBox.classList.add('is-shown');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastBox.classList.remove('is-shown');
      this.screen.append(this.toastBox);
    }, 3000);
  }

  private leftToPlace(type: PlaceableType): number {
    if (!isMachine(type)) return Infinity;
    return this.state.owned[type] - this.editor.pieces.filter((piece) => piece.type === type).length;
  }

  // Contracts and purchases.

  private deliver(id: number): void {
    const delivery = deliver(this.state, id, Date.now(), todayKey(), Math.random);
    if (!delivery) return;
    this.simulation.capacity = capacityAt(levelOf(this.state));
    // The game first: coins without the contract gone could be earned twice.
    if (this.saveNow()) addCoins(delivery.coins);
    this.toast(`+${credits(delivery.credits)}${delivery.coins > 0 ? ` et ${delivery.coins} pièces du site` : ''}`);
    if (delivery.newLevel) openLevel(delivery.newLevel);
    this.changed(false);
  }

  private acted(): void {
    this.saveSoon();
    this.changed(false);
  }

  // Saving: grouped after a change, at once when the page goes away. Never at each step.

  private saveSoon(): void {
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(this.saveNow, SAVE_DELAY_MS);
  }

  private readonly saveNow = (): boolean => {
    window.clearTimeout(this.saveTimer);
    this.state.contents = this.simulation.contents();
    try {
      saveFactory(this.state);
      return true;
    } catch {
      if (!this.saveWarned) this.toast('⚠ Sauvegarde impossible dans ce navigateur : ta partie risque d’être perdue.');
      this.saveWarned = true;
      return false;
    }
  };

  private readonly onVisibility = (): void => {
    if (document.hidden) this.saveNow();
  };

  // Time.

  private readonly onFrame = (time: number): void => {
    this.frame = requestAnimationFrame(this.onFrame);
    const now = Date.now();
    const awayMs = now - this.state.playedUntil;
    let due = stepsDue(this.state, now);
    if (!this.catchUp && due > AWAY_STEPS) {
      this.catchUp = { awayMs, capped: now - this.state.playedUntil < awayMs - 1000, storedBefore: { ...this.simulation.stored }, computeMs: 0 };
      this.busy.classList.add('is-shown');
    }
    if (this.catchUp) {
      const start = performance.now();
      while (due > 0 && performance.now() - start < CATCH_UP_SLICE_MS) {
        const batch = Math.min(due, CATCH_UP_BATCH);
        playSteps(this.state, this.simulation, batch);
        due -= batch;
      }
      this.catchUp.computeMs += performance.now() - start;
      if (due === 0) this.caughtUp(this.catchUp);
    } else {
      for (; due > 0; due--) {
        playSteps(this.state, this.simulation, 1);
        this.stepsDone++;
        this.rates.afterStep(this.simulation, this.stepsDone);
      }
    }
    const ahead = Math.min(1, Math.max(0, (now - this.state.playedUntil) / STEP_MS));
    this.view.draw(this.editor.pieces, this.simulation, this.editor.selected, this.editor.preview(), (now % 3_600_000) / 1000, ahead);
    if (time - this.panelAt < PANEL_REFRESH_MS) return;
    this.panelAt = time;
    this.refreshPanel();
    this.checkTiers();
  };

  private caughtUp(catchUp: CatchUp): void {
    this.catchUp = null;
    this.busy.classList.remove('is-shown');
    this.rates.restart();
    this.saveNow();
    if (catchUp.awayMs < SUMMARY_AFTER_MS || this.editor.pieces.length === 0) return;
    const gained = noItems();
    for (const item of ITEM_IDS) gained[item] = this.simulation.stored[item] - catchUp.storedBefore[item];
    const waiting = new Set<ItemId>();
    const full = new Set<ItemId>();
    let blocked = 0;
    for (const piece of this.editor.pieces) {
      const status = this.simulation.statusOf(piece);
      const fullItem = piece.type === 'hatchOut' ? this.simulation.fullItemAt(piece) : null;
      if (fullItem) full.add(fullItem);
      // A machine that waits a moment is no news in a room that works: only told when nothing came in.
      if (ITEM_IDS.some((item) => gained[item] > 0)) continue;
      if (status?.kind === 'blocked' && isMachine(piece.type)) blocked++;
      if (status?.kind === 'waiting') waiting.add(status.missing);
    }
    openAbsence({ awayMs: catchUp.awayMs, gained, full: [...full], waiting: [...waiting], blocked, computeMs: catchUp.computeMs, capped: catchUp.capped });
  }

  private checkTiers(): void {
    const rates = this.rates.wholeMinute();
    if (!rates) return;
    const [done] = completeTiers(this.state, rates, Date.now());
    if (!done) return;
    openTier(done);
    this.acted();
  }

  // The panels.

  private setBuilding(building: boolean): void {
    if (this.catchUp) return;
    this.editor.setTool('belt');
    this.editor.enabled = building;
    this.screen.classList.toggle('is-building', building);
    this.changed(false);
  }

  private refreshPanel(): void {
    const { state } = this;
    const level = levelOf(state);
    setText(this.creditsText, credits(state.credits));
    setText(this.powerText, `⚡ ${powerUsed(this.editor.pieces)}/${reactorPower(state)}`);
    setText(this.levelText, `Niv. ${level}`);
    this.levelBar.style.width = `${levelProgress(state) * 100}%`;
    this.board.refresh(state);
    this.refreshRates();
    setText(this.hint, this.hintText());
    this.hint.hidden = this.hint.textContent === '';
    this.hintBand.hidden = level > 1;
    setText(this.barText, this.barMessage());
  }

  private refreshRates(): void {
    const rates = this.rates.perMinute();
    const shown = rates ? ITEM_IDS.filter((item) => rates[item] !== 0) : [];
    const idle = this.editor.pieces.length === 0 ? 'Salle vide' : rates ? 'Rien n’entre en soute' : 'Mesure du débit…';
    const key = shown.length > 0 ? shown.map((item) => `${item}${rates![item]}`).join() : idle;
    if (key === this.ratesKey) return;
    this.ratesKey = key;
    this.rateBar.replaceChildren(...(shown.length === 0
      ? [el('span', { class: 'factory-rate', text: idle })]
      : shown.map((item) => el('span', { class: `factory-rate${rates![item] < 0 ? ' is-down' : ''}`, title: ITEMS[item].name }, itemIcon(item, 18), `${rates![item] > 0 ? '+' : ''}${rates![item]}/min`))));
  }

  /** A word for the first minutes only. */
  private hintText(): string {
    if (levelOf(this.state) > 1 || this.catchUp) return '';
    const has = (type: Piece['type']): boolean => this.editor.pieces.some((piece) => piece.type === type);
    if (!this.editor.enabled) {
      if (this.state.contracts.some((contract) => canDeliver(this.state, contract))) return 'Un contrat est prêt : livre-le !';
      return has('hatchOut') ? '' : 'Touche « Aménager » pour monter ta première chaîne.';
    }
    const linked = (from: Piece['type'], to: Piece['type']): boolean => this.editor.pieces.some((piece) => piece.type === from && leadsTo(this.editor.pieces, piece, to));
    if (!has('drill')) return 'Fais glisser la foreuse du bas de l’écran jusqu’au bord de la salle.';
    if (!has('smelter')) return 'Fais glisser la fonderie dans la salle, un peu plus loin.';
    if (!linked('drill', 'smelter')) return 'Relie-les : avec l’outil Tapis, glisse le doigt de la foreuse à la fonderie.';
    if (!has('hatchOut')) return 'Fais glisser un sas de sortie jusqu’au bord : il mène à la soute.';
    if (!linked('smelter', 'hatchOut')) return 'Glisse le doigt de la fonderie au sas de sortie.';
    return this.simulation.stored.ferriteIngot > 0 ? 'Ça tourne ! Touche « Terminé ».' : 'Tout est relié : le premier lingot arrive.';
  }

  private barMessage(): string {
    const { selection, tool } = this.editor;
    if (selection.length > 1) return `${selection.length} pièces choisies : fais glisser l’une d’elles pour tout déplacer.`;
    if (selection.length === 1) return this.describe(selection[0]);
    if (tool === 'select') return 'Glisse le doigt en diagonale pour encadrer les pièces à choisir.';
    if (tool === 'erase') return 'Passe le doigt sur ce que tu veux retirer. Les machines restent à toi.';
    return 'Glisse pour tracer un tapis, touche une case vide pour en poser un seul.';
  }

  private describe(piece: Piece): string {
    const name = pieceName(piece.type);
    const status = this.simulation.statusOf(piece);
    if (piece.type === 'hatchOut') {
      const full = this.simulation.fullItemAt(piece);
      return full ? `${name} : la soute est pleine de ${ITEMS[full].plural}.` : `${name} : envoie dans la soute ce qu’il reçoit.`;
    }
    if (status?.kind === 'active') return `${name} : au travail.`;
    if (status?.kind === 'waiting') return `${name} en attente : il manque ${ITEMS[status.missing].some}.`;
    if (status?.kind === 'blocked') return leadsNowhere(this.editor.pieces, piece) ? `${name} arrêtée : rien ne prend ses objets au bout de sa flèche verte.` : `${name} arrêtée : la suite est pleine.`;
    if (piece.type === 'hatchIn' && piece.item) return `${name} : sort ${ITEMS[piece.item].some} de la soute (reste ${number(this.state.hold[piece.item])}).`;
    if (piece.type === 'splitter') return `${name} : partage ce qui arrive entre ses sorties reliées.`;
    if (piece.type === 'crossing') return `${name} : deux lignes se croisent sans se mélanger.`;
    return this.editor.tool === 'belt' ? `${name} : touche-le encore pour le tourner.` : `${name} : « Tourner » change son sens.`;
  }

  private fillBarButtons(): void {
    const { editor, state } = this;
    const { selection } = editor;
    const buttons: HTMLElement[] = [];
    if (selection.length === 1) {
      const [piece] = selection;
      const choice = (item: ItemId, isChosen: boolean, choose: () => void): void => {
        const button = chip('', choose);
        button.append(itemIcon(item));
        button.setAttribute('aria-label', ITEMS[item].name);
        button.setAttribute('aria-pressed', String(isChosen));
        buttons.push(button);
      };
      if (piece.type === 'hatchIn') {
        for (const item of ITEM_IDS) if (state.hold[item] > 0 || piece.item === item) choice(item, piece.item === item, () => editor.setHatchItem(item));
      }
      if (isMachine(piece.type)) {
        const recipes = recipesFor(state, piece.type);
        if (recipes.length > 1) for (const recipe of recipes) choice(RECIPES[recipe].output, piece.recipe === recipe, () => editor.setRecipe(recipe));
      }
      if (piece.type !== 'hatchOut' && piece.type !== 'crossing') buttons.push(chip('Tourner', () => editor.turnSelected()));
      if (piece.type === 'belt') buttons.push(chip('Retirer la ligne', () => editor.storeLine()));
    }
    if (selection.length > 0) buttons.push(chip('Retirer', () => editor.storeSelected()));
    else if (editor.tool === 'belt') {
      buttons.push(chip(editor.liftBelts ? 'Tracé : au-dessus du doigt' : 'Tracé : sous le doigt', () => {
        editor.liftBelts = !editor.liftBelts;
        this.changed(false);
      }));
    }
    this.barButtons.replaceChildren(...buttons);
  }

  /** Machines owned, hatches, and the junctions once unlocked. */
  private fillPalette(): void {
    const types = PALETTE.filter((type) => (isMachine(type) ? this.state.owned[type] > 0 : type.startsWith('hatch') || levelOf(this.state) >= JUNCTION_LEVEL));
    const key = types.join();
    if (key !== this.paletteKey) {
      this.paletteKey = key;
      this.palette.replaceChildren(...types.map((type) => {
        const button = el('button', { class: 'factory-palette-button', type: 'button', 'data-piece': type }, pieceIcon(this.newPiece(type, 0)), el('span', { text: pieceName(type) }), el('span', { class: 'factory-palette-count' }));
        this.editor.addSource(button, type);
        return button;
      }));
    }
    for (const button of this.palette.children as HTMLCollectionOf<HTMLElement>) {
      const type = button.dataset.piece as PlaceableType;
      const left = this.leftToPlace(type);
      button.lastElementChild!.textContent = left === Infinity ? '' : `×${left}`;
      button.classList.toggle('is-empty', this.refusesNew(type) !== null);
    }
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

  /** Back closes the window, the selection, then the building mode, and asks once more before leaving the game. */
  private readonly onBack = (): void => {
    if (!this.backGuarded) return;
    this.backGuarded = false;
    if (closePanel()) return;
    if (this.editor.selected.size > 0 || this.editor.tool !== 'belt') this.editor.setTool('belt');
    else if (this.editor.enabled) this.setBuilding(false);
    else this.toast('Encore un retour pour quitter le jeu.');
  };
}

/** Nothing stands at the exit, or something that takes nothing from this side. */
function leadsNowhere(pieces: Piece[], piece: Piece): boolean {
  const next = pieceAt(pieces, exitCell(piece));
  return !next || !takesFrom(next, piece.dir);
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
