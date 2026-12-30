import { el } from '../../../dom';
import { ITEMS, ITEM_IDS } from '../data/items';
import { ROOM_IDS, roomName as plannedName, type RoomId } from '../data/rooms';
import { powerUsed } from '../logic/layout';
import { PROJECTS } from '../data/projects';
import { canDeliver, projectState, roomName, roomWorksState, type FactoryState, type OwnedRoom } from '../logic/progress';
import { needsLook, roomState, type RoomState } from '../logic/roomState';
import type { ShipSimulation } from '../logic/ship';
import type { ItemCounts } from '../logic/simulation';
import { itemIcon, setText } from './icons';

// The main screen: the ship as a column of rooms, one card each whatever its shape, so that it reads the same with
// three rooms or thirty. It grows upwards: the rooms still closed under the nose, the newest ones first.

export interface ShipHost {
  readonly state: FactoryState;
  readonly ship: ShipSimulation;
  openRoom(id: RoomId): void;
  /** A project: that of a room still closed, or the next stop of the voyage. */
  showProject(id: string): void;
  /** The hold, with all the ship makes. */
  showHold(): void;
  roomRates(room: OwnedRoom): ItemCounts | null;
  shipRates(): ItemCounts | null;
}

interface Card {
  owned: OwnedRoom;
  button: HTMLButtonElement;
  name: HTMLElement;
  power: HTMLElement;
  dot: HTMLElement;
  state: HTMLElement;
  made: HTMLElement;
  key: string;
  look: boolean;
}

/** Closed rooms shown above the open ones: the next to come, not the whole future. */
const CLOSED_SHOWN = 2;
/** Items a card shows; the whole list is in the hold. */
const MADE_ON_CARD = 2;

export class ShipPage {
  readonly element: HTMLElement;
  private readonly scroller = el('div', { class: 'factory-ship-scroll' });
  private readonly decks = el('div', { class: 'factory-decks' });
  private readonly hint = el('p', { class: 'factory-hint' });
  private readonly hintBand = el('div', { class: 'factory-hint-band' }, this.hint);
  private readonly alerts = el('button', { class: 'factory-alerts', type: 'button' });
  private readonly production = el('span', { class: 'factory-production-items' });
  /** Written on the nose: the next stop of the voyage, once it can be aimed at. */
  private readonly route = el('button', { class: 'factory-ship-route', type: 'button' });
  private routeTo = '';
  private cards: Card[] = [];
  private locks: { id: RoomId; button: HTMLButtonElement; text: HTMLElement }[] = [];
  private productionKey = '';
  private scrollTop = 0;

  constructor(private readonly host: ShipHost) {
    // The ship rests on the bottom of the view: new rooms push its nose up, then the plan scrolls.
    this.route.addEventListener('click', () => this.host.showProject(this.routeTo));
    this.scroller.append(el('div', { class: 'factory-ship' }, el('div', { class: 'factory-hull-nose' }, el('span', { class: 'factory-hull-glass' }), this.route),
      el('div', { class: 'factory-hull' }, this.decks), el('div', { class: 'factory-hull-engines' }, el('span'), el('span'), el('span'))));
    const productionBar = el('button', { class: 'factory-production', type: 'button' },
      el('span', { class: 'factory-production-title', text: '/ min' }), this.production, el('span', { class: 'factory-production-more', text: 'Détail ›' }));
    productionBar.addEventListener('click', () => host.showHold());
    this.alerts.addEventListener('click', () => this.showAlert());
    this.element = el('div', { class: 'factory-page factory-ship-page' }, this.hintBand, el('div', { class: 'factory-ship-view' }, this.scroller, this.alerts), productionBar);
    this.sync();
  }

  /** Builds the cards again after a room was opened or renamed. */
  sync(): void {
    const { state } = this.host;
    this.cards = [...state.rooms].reverse().map((owned) => {
      const card: Card = {
        owned, button: el('button', { class: 'factory-deck', type: 'button' }), name: el('strong'), power: el('small', { class: 'factory-deck-power' }),
        dot: el('i', { class: 'factory-dot' }), state: el('span'), made: el('span', { class: 'factory-deck-made' }), key: '', look: false,
      };
      card.button.append(el('span', { class: 'factory-deck-head' }, card.name, card.power), el('span', { class: 'factory-deck-state' }, card.dot, card.state), card.made);
      card.button.addEventListener('click', () => this.host.openRoom(owned.id));
      return card;
    });
    this.locks = ROOM_IDS.filter((id) => !state.rooms.some((room) => room.id === id)).slice(0, CLOSED_SHOWN).reverse().map((id) => {
      const text = el('small');
      const button = el('button', { class: 'factory-deck is-closed', type: 'button' }, el('span', { class: 'factory-padlock', 'aria-hidden': 'true' }), el('strong', { text: plannedName(id) }), text);
      button.addEventListener('click', () => this.host.showProject(`room:${id}`));
      return { id, button, text };
    });
    this.decks.replaceChildren(...this.locks.map(({ button }) => button), ...this.cards.map(({ button }) => button));
    this.productionKey = '';
  }

  /** The plan keeps its place when the tab is left and shown again. */
  hide(): void {
    this.scrollTop = this.scroller.scrollTop;
  }

  show(): void {
    this.scroller.scrollTop = this.scrollTop;
  }

  refresh(): void {
    const { state } = this.host;
    let looks = 0;
    for (const card of this.cards) {
      const rates = this.host.roomRates(card.owned);
      const health = roomState(card.owned.pieces, this.host.ship.room(card.owned.id), rates);
      card.look = needsLook(health);
      if (card.look) looks++;
      this.fillCard(card, health, rates);
    }
    for (const { id, button, text } of this.locks) {
      const works = roomWorksState(state, id);
      setText(text, works.text);
      button.disabled = !works.open;
    }
    setText(this.alerts, looks === 0 ? '' : `⚠ ${looks} salle${looks > 1 ? 's' : ''} à voir`);
    this.alerts.hidden = looks === 0;
    this.refreshProduction();
    const stop = PROJECTS.find((project) => project.unlock.kind === 'stop' && projectState(state, project) !== 'done');
    this.routeTo = stop && projectState(state, stop) === 'open' ? stop.id : '';
    setText(this.route, stop ? `Cap sur ${stop.name.replace(/^Escale : /, '')} ›` : '');
    this.route.hidden = this.routeTo === '';
    setText(this.hint, this.hintText());
    this.hint.hidden = this.hint.textContent === '';
    // Kept until the first contract, so the ship does not jump when the hint changes or empties.
    this.hintBand.hidden = state.milestones.contract1 !== undefined;
  }

  private fillCard(card: Card, health: RoomState, rates: ItemCounts | null): void {
    const made = rates ? ITEM_IDS.filter((item) => rates[item] > 0).sort((a, b) => ITEMS[b].value - ITEMS[a].value).slice(0, MADE_ON_CARD) : [];
    const name = roomName(card.owned);
    const power = powerUsed(card.owned.pieces);
    const key = [name, power, health.health, health.text, ...made.map((item) => `${item}${rates![item]}`)].join();
    if (key === card.key) return;
    card.key = key;
    setText(card.name, name);
    setText(card.power, power > 0 ? `⚡ ${power}` : '');
    card.dot.className = `factory-dot is-${health.health}`;
    setText(card.state, health.text);
    card.made.replaceChildren(...made.map((item) => el('span', { class: 'factory-deck-rate', title: ITEMS[item].name }, itemIcon(item, 18), `+${rates![item]}`)));
  }

  private refreshProduction(): void {
    const rates = this.host.shipRates();
    const shown = rates ? ITEM_IDS.filter((item) => rates[item] !== 0).sort((a, b) => ITEMS[b].value - ITEMS[a].value) : [];
    const idle = this.host.state.rooms.every((room) => room.pieces.length === 0) ? 'rien pour l’instant' : rates ? 'rien n’entre en soute' : 'mesure en cours…';
    const key = shown.length > 0 ? shown.map((item) => `${item}${rates![item]}`).join() : idle;
    if (key === this.productionKey) return;
    this.productionKey = key;
    this.production.replaceChildren(...(shown.length === 0
      ? [el('span', { class: 'factory-production-idle', text: idle })]
      : shown.map((item) => el('span', { class: `factory-production-item${rates![item] < 0 ? ' is-down' : ''}`, title: ITEMS[item].name }, itemIcon(item, 20), `${rates![item] > 0 ? '+' : ''}${rates![item]}`))));
  }

  /** The first room that asks to be looked at, brought into view. */
  private showAlert(): void {
    const card = this.cards.find((candidate) => candidate.look);
    if (!card) return;
    card.button.scrollIntoView({ block: 'center', behavior: 'smooth' });
    card.button.classList.remove('is-flashed');
    void card.button.offsetWidth;
    card.button.classList.add('is-flashed');
  }

  /** A word for the very first minutes only. */
  private hintText(): string {
    const { state } = this.host;
    if (state.contracts.some((contract) => canDeliver(state, contract))) return 'Un contrat est prêt : onglet Contrats.';
    const built = state.rooms.some((room) => room.pieces.some((piece) => piece.type === 'hatchOut'));
    return built ? '' : 'Touche ta salle pour y construire.';
  }
}
