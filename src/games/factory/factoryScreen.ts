import './factory.css';
import { el, freeCanvas, topBar } from '../../dom';
import { addCoins } from '../../companion/companionSave';
import { todayKey } from '../../daily/daily';
import { helpSlot, openHelpOnFirstVisit } from '../../help';
import { ITEMS, ITEM_IDS, type ItemId } from './data/items';
import { STEPS_PER_SECOND } from './data/machines';
import type { RoomId } from './data/rooms';
import { FACTORY_HELP } from './factoryHelp';
import { renderFactoryTest } from './factoryTest';
import { loadFactory, saveFactory } from './factorySave';
import { History } from './logic/history';
import { isMachine, type Piece } from './logic/layout';
import { CatchUp as CatchingUp, STEP_MS, playSteps, stepsDue } from './logic/offline';
import { cruise, type Cruise } from './logic/cruise';
import { PROJECT_BY_ID, type Project } from './data/projects';
import { advanceGuide, guideStep, seeHold, type GuideStep } from './logic/guide';
import { completeTiers, deliver, isFullyGiven, reactorPower, replaceContract, roomName, shipPowerUsed, type FactoryState, type Granted, type OwnedRoom } from './logic/progress';
import { ShipSimulation } from './logic/ship';
import { noItems, type ItemCounts } from './logic/simulation';
import { ContractsPage } from './view/contractBoard';
import { credits, creditsTag, setText } from './view/icons';
import { HoldPage, ProjectsPage, closePanel, openAbsence, openProjectDone, openSettings, openTier, type PanelHost } from './view/panels';
import { RateMeter } from './view/rateMeter';
import { RoomScreen, type RoomHost } from './view/roomScreen';
import { ShipPage, type ShipHost } from './view/shipPage';

// L'Usine Filante. The ship seen from above is the main screen; a room opens alone to be built; contracts, projects
// and the hold each have a tab of their own.

const PANEL_REFRESH_MS = 250;
const SAVE_DELAY_MS = 1500;
/** Time given to the simulation in each frame while it catches up: the screen never freezes. */
const CATCH_UP_SLICE_MS = 12;
const CATCH_UP_BATCH = 100;
/** More steps late than this: the player was away. */
const AWAY_STEPS = 10 * STEPS_PER_SECOND;
/** A shorter absence is caught up without a word. */
const SUMMARY_AFTER_MS = 2 * 60_000;

/** Told in the window of the guide's last step. */
const GUIDE_END = ['Pour la miner, achète une foreuse et une fonderie dans Projets, Machines.', 'Fin du guide : à toi de jouer ! Ton vaisseau fabrique même quand tu n’es pas là.'];

type Tab = 'ship' | 'contracts' | 'projects' | 'hold';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'ship', label: 'Vaisseau', icon: 'M12 2c3 2.4 4.6 6 4.6 10.4L15 17H9l-1.6-4.6C7.4 8 9 4.4 12 2zM9 17l-3 4M15 17l3 4M12 17v4M12 8.5v.01' },
  { id: 'contracts', label: 'Contrats', icon: 'M9 3h6v3H9zM7 4.5H5V21h14V4.5h-2M8 11h8M8 15h5' },
  { id: 'projects', label: 'Projets', icon: 'M12 3l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z' },
  { id: 'hold', label: 'Soute', icon: 'M3 7.5l9-4.5 9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9' },
];

export function renderFactory(root: HTMLElement, params: string[] = []): () => void {
  if (params[0] === 'test') return renderFactoryTest(root);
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
  run: CatchingUp;
}

class FactoryScreen implements ShipHost, RoomHost, PanelHost {
  readonly ship: ShipSimulation;
  private readonly screen: HTMLElement;
  private readonly pages: HTMLElement;
  private readonly tabBar = el('nav', { class: 'factory-tabs' });
  private readonly tabButtons = new Map<Tab, HTMLButtonElement>();
  private readonly shipPage: ShipPage;
  private readonly contractsPage: ContractsPage;
  private readonly projectsPage: ProjectsPage;
  private readonly holdPage = new HoldPage();
  private readonly creditsText = el('strong', { class: 'factory-credits' });
  private creditsShown = -1;
  private readonly powerText = el('span', { class: 'factory-power' });
  /** The guide of the first minutes: what to touch now. */
  private readonly guideBox = el('p', { class: 'factory-guide', role: 'status', hidden: '' });
  private guideKey = '';
  private readonly busy = el('div', { class: 'factory-busy' }, el('span', { text: 'Le vaisseau rattrape le temps…' }));
  private readonly toastBox = el('div', { class: 'factory-toast', role: 'status' });
  /** What each room brings to the hold, and the whole ship. */
  /** What each room makes once running steadily, and the layout it was worked out for. */
  private readonly cruises = new Map<RoomId, Cruise & { pieces: Piece[]; speeds: string }>();
  /** Measured on the real game: the automation goals are judged on it. */
  private readonly shipMeter = new RateMeter();
  /** Undo lists, kept while the game is open even when going from room to room. */
  private readonly histories = new Map<RoomId, History>();
  private tab: Tab = 'ship';
  private roomScreen: RoomScreen | null = null;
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
    this.ship = new ShipSimulation(state);
    this.shipPage = new ShipPage(this);
    this.contractsPage = new ContractsPage((id) => this.deliver(id), (id) => {
      replaceContract(this.state, id, Math.random);
      this.spent();
    });
    this.projectsPage = new ProjectsPage(this);

    for (const { id, label, icon } of TABS) {
      const button = el('button', { class: 'factory-tab', type: 'button' });
      button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg><span>${label}</span><i class="factory-tab-dot" hidden></i>`;
      button.addEventListener('click', () => this.openTab(id));
      this.tabButtons.set(id, button);
      this.tabBar.append(button);
    }
    const status = el('div', { class: 'factory-status' }, this.creditsText, this.powerText);
    this.pages = el('div', { class: 'factory-pages' }, this.shipPage.element, this.contractsPage.element, this.projectsPage.element, this.holdPage.element);
    const settings = el('button', { class: 'factory-settings', type: 'button', 'aria-label': 'Réglages', text: '⚙' });
    settings.addEventListener('click', () => openSettings(this.state, () => this.spent()));
    this.screen = el('div', { class: 'factory' }, topBar("L'Usine Filante", helpSlot(FACTORY_HELP, settings)), status, this.guideBox, this.pages, this.tabBar, this.busy, this.toastBox);
    root.append(this.screen);

    this.openTab('ship');
    this.fitHeight();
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
    this.roomScreen?.destroy();
    freeCanvas(...this.screen.querySelectorAll('canvas'));
  }

  // Going around.

  private openTab(tab: Tab): void {
    if (!this.roomScreen && this.tab === 'ship') this.shipPage.hide();
    this.leaveRoomScreen();
    this.tab = tab;
    for (const [id, button] of this.tabButtons) button.setAttribute('aria-current', String(id === tab));
    const shown = { ship: this.shipPage.element, contracts: this.contractsPage.element, projects: this.projectsPage.element, hold: this.holdPage.element }[tab];
    for (const page of this.pages.children as HTMLCollectionOf<HTMLElement>) page.hidden = page !== shown;
    if (tab === 'ship') this.shipPage.show();
    else shown.scrollTop = 0;
    if (tab === 'projects') this.projectsPage.home();
    if (tab === 'hold') seeHold(this.state, Date.now());
    this.refresh();
  }

  openRoom(id: RoomId): void {
    if (this.catchUp) return;
    const owned = this.state.rooms.find((room) => room.id === id);
    if (!owned) return;
    if (!this.roomScreen && this.tab === 'ship') this.shipPage.hide();
    this.leaveRoomScreen();
    if (!this.histories.has(id)) this.histories.set(id, new History());
    this.roomScreen = new RoomScreen(this, owned, this.histories.get(id)!);
    this.screen.classList.add('is-in-room');
    this.pages.append(this.roomScreen.element);
    for (const page of this.pages.children as HTMLCollectionOf<HTMLElement>) page.hidden = page !== this.roomScreen.element;
  }

  leaveRoom(): void {
    this.openTab('ship');
  }

  showProject(id: string): void {
    this.openTab('projects');
    this.projectsPage.show(id);
  }

  showHold(): void {
    this.openTab('hold');
  }

  private leaveRoomScreen(): void {
    if (!this.roomScreen) return;
    this.roomScreen.destroy();
    freeCanvas(...this.roomScreen.element.querySelectorAll('canvas'));
    this.roomScreen.element.remove();
    this.roomScreen = null;
    this.screen.classList.remove('is-in-room');
  }

  // What the pages call.

  /** What a room makes once running steadily: worked out again only when its layout or the speeds change. */
  roomRates(room: OwnedRoom): ItemCounts {
    return this.cruiseOf(room).rates;
  }

  roomCruise(room: OwnedRoom): Cruise {
    return this.cruiseOf(room);
  }

  private cruiseOf(room: OwnedRoom): Cruise {
    const simulation = this.ship.room(room.id);
    const speeds = JSON.stringify(simulation.speeds);
    const known = this.cruises.get(room.id);
    if (known && known.pieces === room.pieces && known.speeds === speeds) return known;
    const found = { pieces: room.pieces, speeds, ...cruise(room.pieces, simulation.capacity, simulation.speeds) };
    this.cruises.set(room.id, found);
    return found;
  }

  shipRates(): ItemCounts {
    const total = noItems();
    for (const room of this.state.rooms) {
      const rates = this.roomRates(room);
      for (const item of ITEM_IDS) total[item] = Math.round((total[item] + rates[item]) * 10) / 10;
    }
    return total;
  }

  layoutChanged(): void {
    this.shipMeter.restart();
    this.saveSoon();
  }

  spent(): void {
    this.saveSoon();
    this.refresh();
  }

  finished(project: Project, granted: Granted): void {
    this.ship.refreshLimits();
    const { unlock } = project;
    if (unlock.kind === 'grow') {
      // The room took its new floor: undo would bring back pieces that no longer touch the hull.
      this.ship.relayout(unlock.room);
      this.histories.delete(unlock.room);
      this.shipMeter.restart();
    }
    if (unlock.kind === 'room') {
      this.ship.sync();
      this.shipPage.sync();
    }
    // The last step of the guide: its window says what comes next.
    const guideOver = advanceGuide(this.state, Date.now());
    if (unlock.kind === 'speed') this.toast(project.name);
    else openProjectDone(project, this.state, granted, guideOver ? GUIDE_END : []);
    this.saveNow();
    this.refresh();
  }

  renamed(): void {
    this.shipPage.sync();
    this.saveSoon();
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

  private deliver(id: number): void {
    const delivery = deliver(this.state, id, Date.now(), todayKey(), Math.random);
    if (!delivery) return;
    // The game first: coins without the contract gone could be earned twice.
    if (this.saveNow()) addCoins(delivery.coins);
    this.toast(`+${credits(delivery.credits)}${delivery.coins > 0 ? ` et ${delivery.coins} pièces du site` : ''}`);
    this.refresh();
  }

  // Saving: grouped after a change, at once when the page goes away. Never at each step.

  private saveSoon(): void {
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(this.saveNow, SAVE_DELAY_MS);
  }

  private readonly saveNow = (): boolean => {
    window.clearTimeout(this.saveTimer);
    this.ship.keep();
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
      this.catchUp = { awayMs, capped: now - this.state.playedUntil < awayMs - 1000, storedBefore: this.ship.stored(), computeMs: 0, run: new CatchingUp(this.state, this.ship, due) };
      this.busy.classList.add('is-shown');
      if (this.roomScreen) this.roomScreen.frozen = true;
    }
    if (this.catchUp) {
      const start = performance.now();
      const { run } = this.catchUp;
      while (!run.done && performance.now() - start < CATCH_UP_SLICE_MS) run.advance(CATCH_UP_BATCH);
      this.catchUp.computeMs += performance.now() - start;
      if (run.done) this.caughtUp(this.catchUp);
    } else {
      for (; due > 0; due--) {
        playSteps(this.state, this.ship, 1);
        this.stepsDone++;
        this.shipMeter.afterStep(() => this.ship.stored(), this.stepsDone);
      }
    }
    const ahead = Math.min(1, Math.max(0, (now - this.state.playedUntil) / STEP_MS));
    const seconds = (now % 3_600_000) / 1000;
    this.roomScreen?.draw(seconds, ahead);
    if (time - this.panelAt < PANEL_REFRESH_MS) return;
    this.panelAt = time;
    this.refresh();
    this.checkTiers();
  };

  private caughtUp(catchUp: CatchUp): void {
    this.catchUp = null;
    this.busy.classList.remove('is-shown');
    if (this.roomScreen) this.roomScreen.frozen = false;
    this.shipMeter.restart();
    this.saveNow();
    const built = this.state.rooms.some((room) => room.pieces.length > 0);
    if (catchUp.awayMs < SUMMARY_AFTER_MS || !built) return;
    const stored = this.ship.stored();
    const gained = noItems();
    for (const item of ITEM_IDS) gained[item] = stored[item] - catchUp.storedBefore[item];
    const waiting = new Set<ItemId>();
    const full = new Set<ItemId>();
    let blocked = 0;
    for (const room of this.state.rooms) {
      const simulation = this.ship.room(room.id);
      for (const piece of room.pieces) {
        const status = simulation.statusOf(piece);
        const fullItem = piece.type === 'hatchOut' ? simulation.fullItemAt(piece) : null;
        if (fullItem && !ITEMS[fullItem].unstored) full.add(fullItem);
        // A machine that waits a moment is no news in a ship that works: only told when nothing came in.
        if (ITEM_IDS.some((item) => gained[item] > 0)) continue;
        if (status?.kind === 'blocked' && isMachine(piece.type)) blocked++;
        if (status?.kind === 'waiting') waiting.add(status.missing);
      }
    }
    openAbsence({ awayMs: catchUp.awayMs, gained, full: [...full], waiting: [...waiting], blocked, computeMs: catchUp.computeMs, capped: catchUp.capped });
  }

  private checkTiers(): void {
    const rates = this.shipMeter.wholeMinute();
    if (!rates) return;
    const [done] = completeTiers(this.state, rates, Date.now());
    if (!done) return;
    openTier(done);
    this.spent();
  }

  /** The numbers on screen, a few times a second. */
  private refresh(): void {
    const { state } = this;
    if (this.creditsShown !== state.credits) {
      this.creditsShown = state.credits;
      this.creditsText.replaceChildren(creditsTag(state.credits));
    }
    setText(this.powerText, `⚡ ${shipPowerUsed(state)}/${reactorPower(state)}`);
    if (advanceGuide(state, Date.now())) this.saveSoon();
    this.showGuide();
    this.tabButtons.get('contracts')!.querySelector('i')!.hidden = !ContractsPage.anyReady(state);
    this.tabButtons.get('projects')!.querySelector('i')!.hidden = !ProjectsPage.anyReady(state);
    if (this.roomScreen) {
      this.roomScreen.refresh();
      return;
    }
    if (this.tab === 'ship') this.shipPage.refresh();
    else if (this.tab === 'contracts') this.contractsPage.refresh(state);
    else if (this.tab === 'projects') this.projectsPage.refresh();
    else this.holdPage.refresh(state, this.shipRates(), state.rooms.map((room) => ({ name: roomName(room), rates: this.roomRates(room) })));
  }

  /** The guide: a line over the page, and a glow on what to touch. In a room, the room tells it under itself. */
  private showGuide(): void {
    const step = guideStep(this.state);
    const view = step && !this.roomScreen ? this.guideView(step) : null;
    this.shipPage.guide(view?.ship === true);
    this.contractsPage.guide(view?.contracts === true);
    this.projectsPage.guide(view?.project ?? null);
    const key = view ? `${view.text}|${view.tab}` : '';
    if (key === this.guideKey) return;
    this.guideKey = key;
    this.guideBox.hidden = !view;
    setText(this.guideBox, view?.text ?? '');
    for (const [id, button] of this.tabButtons) button.classList.toggle('is-guide', view?.tab === id);
  }

  private guideView(step: GuideStep): { text: string; tab?: Tab; ship?: boolean; project?: string; contracts?: boolean } {
    const { tab, state } = this;
    if (step === 'build' || step === 'placePress') {
      const text = step === 'build' ? 'Touche ta salle pour construire.' : 'Touche ta salle pour poser la presse.';
      return tab === 'ship' ? { text, ship: true } : { text, tab: 'ship' };
    }
    if (step === 'hold') return { text: 'Touche Soute : ce que tes salles envoient y arrive.', tab: 'hold' };
    const project = step === 'contract' ? null : PROJECT_BY_ID.get(step === 'reactor' ? 'reactor:1' : step)!;
    // Credits come from the contracts: the guide sends there when they are what is missing.
    if (!project || (isFullyGiven(state, project) && state.credits < project.credits)) {
      if (tab === 'contracts') return { text: project ? 'Livre un contrat pour gagner des crédits.' : 'Livre ce contrat dès que ta soute a assez de lingots.', contracts: true };
      return { text: project ? 'Il te manque des crédits : touche Contrats.' : 'Touche Contrats : des objets de ta soute contre des crédits.', tab: 'contracts' };
    }
    const what = { press: 'débloque une nouvelle machine', reactor: 'améliore ton réacteur', cuprine: 'découvre un nouveau minerai' }[step as 'press' | 'reactor' | 'cuprine'];
    if (tab !== 'projects') return { text: `Touche Projets : ${what}.`, tab: 'projects' };
    const place = this.projectsPage.placeOf(project.id);
    if (place.at === 'menu') return { text: `Touche ${place.shelf}.`, project: project.id };
    if (place.at === 'other') return { text: 'Reviens aux projets : ‹', project: project.id };
    const text = { press: 'Donne les lingots de ta soute, puis débloque la presse.', reactor: 'Donne les plaques, puis améliore : plus d’⚡ pour plus de machines.', cuprine: 'Donne les plaques, puis débloque la cuprine.' }[step as 'press' | 'reactor' | 'cuprine'];
    return { text, project: project.id };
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

  /** Back closes the window, then leaves the room or the tab for the ship, and asks once more before leaving the game. */
  private readonly onBack = (): void => {
    if (!this.backGuarded) return;
    this.backGuarded = false;
    if (closePanel()) return;
    if (this.roomScreen) this.roomScreen.back();
    else if (this.tab === 'projects' && this.projectsPage.back()) return;
    else if (this.tab !== 'ship') this.openTab('ship');
    else this.toast('Encore un retour pour quitter le jeu.');
  };
}
