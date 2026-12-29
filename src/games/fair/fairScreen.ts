import './fair.css';
import { el, topBar } from '../../dom';
import { muteButton } from '../casino/fx';
import { isPlayerAway } from '../../wakeLock';
import { CURRENCY, GAME_TITLE, NEW_VISIT_AFTER_MS, SEASON, STANDS, UPGRADE_IDS, type StandId } from './config';
import {
  addJournal, advance, buyRobot, buyTalent, buyTicket, buyUpgrade, canEndSeason, cashTrain, collectRobot, discover, endSeason, freeTicketOffered,
  hasSeen, markSeen, moveRobot, newFair, openStand, payCurrent, scraperRadius, startGolden, starsFor, takeFreeTicket, type FairState, type JournalEntry,
} from './logic/state';
import { isOver } from './logic/tickets';
import { loadFair, saveFair } from './save';
import { fairScene, shortName } from './fairScene';
import { affordableCount, openSeasonEnd, openSettings, openShop, openTalents } from './fairPanels';
import { TicketView } from './ticketView';
import { Flakes } from './flakes';
import { playBuy, playCollect, playGolden, stopScratchNoise, wakeSound } from './sound';

// -----------------------------------------------
// THE FAIR, STEP 2: a mini season
// -----------------------------------------------
// One screen with two faces: the fair (golden tickets first, then the robot, the stands, the upgrades and the
// season) and the ticket being scratched. Every action goes through `act`, which saves at once.

const BULB_COUNT = 13;
const TICK_MS = 1000;

/** Development only: hours added to the clock by the test buttons (never moves in a published build). */
let devOffsetMs = 0;

function now(): number {
  return Date.now() + devOffsetMs;
}

export function renderFair(root: HTMLElement): () => void {
  const game = new FairGame(root);
  return () => game.leave();
}

class FairGame {
  private state: FairState;
  private readonly screen: HTMLElement;
  private readonly balance = el('div', { class: 'fair-balance' });
  private readonly body = el('div', { class: 'fair-body' });
  private readonly toastBox = el('div', { class: 'fair-toast', role: 'status' });
  private readonly settingsButton = el('button', { class: 'fair-icon-button', type: 'button', 'aria-label': 'Réglages', text: '⚙' });
  private readonly flakes: Flakes;
  private ticketView: TicketView | null = null;
  private sceneUpdate: ((state: FairState) => void) | null = null;
  private tickTimer = 0;
  private toastTimer = 0;
  private hiddenAt = 0;
  private saveWarned = false;
  /** The journal's entry of this visit, whose play time grows while the page is played. */
  private visit: JournalEntry | null = null;
  /** Last time the play time was counted (performance clock). */
  private countedAt = performance.now();

  constructor(root: HTMLElement) {
    const loaded = loadFair();
    const time = now();
    this.state = loaded ? loaded.state : newFair(time);
    if (loaded) addJournal(this.state, time, 'visit', 'Visite');
    this.visit = this.state.journal[this.state.journal.length - 1] ?? null;
    const flakesCanvas = el('canvas', { class: 'fair-flakes', 'aria-hidden': 'true' });
    this.flakes = new Flakes(flakesCanvas);
    const right = el('span', { class: 'fair-top-right' }, this.settingsButton, muteButton());
    this.settingsButton.addEventListener('click', () => this.openSettings());
    this.screen = el('div', { class: 'fair' }, topBar(GAME_TITLE, right), garland(), this.balance, this.body, this.toastBox, flakesCanvas);
    root.append(this.screen);
    this.fitHeight();
    window.addEventListener('resize', this.fitHeight);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('pagehide', this.onPageHide);
    window.addEventListener('storage', this.onStorage);

    advance(this.state, time, Math.random);
    this.save();
    if (loaded?.fromBackup) this.toast('Ta partie a été reprise depuis sa copie de secours.');
    if (this.state.current && !isOver(this.state.current)) this.showTicket();
    else this.showFair();
    this.tickTimer = window.setInterval(() => this.tick(), TICK_MS);
  }

  leave(): void {
    this.countPlay();
    this.save();
    window.clearInterval(this.tickTimer);
    window.clearTimeout(this.toastTimer);
    this.ticketView?.destroy();
    this.flakes.destroy();
    stopScratchNoise();
    window.removeEventListener('resize', this.fitHeight);
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('pagehide', this.onPageHide);
    window.removeEventListener('storage', this.onStorage);
  }

  // -----------------------------------------------
  // TIME, SAVING, VISITS
  // -----------------------------------------------

  /** The phone's real inner height: 100dvh is not trusted in an installed app (see the Scotty notes). */
  private readonly fitHeight = (): void => {
    this.screen.style.setProperty('--fair-height', `${window.innerHeight}px`);
  };

  private save(): void {
    if (saveFair(this.state) || this.saveWarned) return;
    this.saveWarned = true;
    this.settingsButton.classList.add('is-warning');
    this.toast('⚠ Sauvegarde impossible dans ce navigateur. Exporte ta partie depuis ⚙ pour ne rien perdre.', 8000);
  }

  /**
   * Adds the time since the last count to this visit's play time, when the page was in view and touched in the
   * last minutes (a phone left on the table does not play). A long gap (timers paused) counts nothing.
   */
  private countPlay(): void {
    const time = performance.now();
    const elapsed = time - this.countedAt;
    this.countedAt = time;
    if (document.hidden || isPlayerAway(time) || elapsed <= 0 || elapsed > 10_000 || !this.visit) return;
    const ms = Math.round(elapsed);
    this.visit.playMs = (this.visit.playMs ?? 0) + ms;
    this.state.stats.playMs += ms;
  }

  private tick(): void {
    this.countPlay();
    const won = advance(this.state, now(), Math.random);
    if (won.length > 0) {
      // A golden ticket is drawn when won: saved at once, so reloading cannot draw it again.
      this.save();
      playGolden();
      this.toast(won.length > 1 ? `${won.length} tickets dorés !` : 'Un ticket doré !');
      if (this.body.dataset.view === 'fair') this.showFair();
      return;
    }
    this.sceneUpdate?.(this.state);
  }

  private readonly onVisibility = (): void => {
    if (document.hidden) {
      this.countPlay();
      this.hiddenAt = now();
      this.save();
      return;
    }
    this.countedAt = performance.now();
    const time = now();
    if (this.hiddenAt > 0 && time - this.hiddenAt >= NEW_VISIT_AFTER_MS) {
      addJournal(this.state, time, 'visit', 'Visite');
      this.visit = this.state.journal[this.state.journal.length - 1];
      this.save();
    }
    this.tick();
  };

  private readonly onPageHide = (): void => {
    this.countPlay();
    this.save();
  };

  /** Another tab of the site saved: take its game, rather than overwrite it later. */
  private readonly onStorage = (event: StorageEvent): void => {
    if (event.key !== 'mini-jeux.save') return;
    const loaded = loadFair();
    if (!loaded) return;
    this.state = loaded.state;
    this.visit = null;
    this.showFair();
  };

  private toast(text: string, ms = 2600): void {
    this.toastBox.textContent = text;
    this.toastBox.classList.add('is-shown');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastBox.classList.remove('is-shown'), ms);
  }

  private refreshBalance(): void {
    const s = this.state;
    this.balance.replaceChildren(
      el('span', { class: 'fair-coins' }, el('b', { text: s.coins.toLocaleString('fr-FR') }), ` ${CURRENCY}`),
      el('span', { class: 'fair-stars', text: `⭐ ${s.stars}` }),
    );
  }

  // -----------------------------------------------
  // THE FAIR
  // -----------------------------------------------

  private showFair(): void {
    const s = this.state;
    const scroll = this.body.dataset.view === 'fair' ? this.body.scrollTop : 0;
    this.ticketView?.destroy();
    this.ticketView = null;
    // A ticket over but not paid (the page closed during its last fade) is paid now.
    if (s.current && isOver(s.current)) {
      const paid = payCurrent(s);
      if (paid) {
        this.save();
        this.toast(paid.payout > 0 ? `Ton dernier ticket : +${paid.payout} ${CURRENCY}` : 'Ton dernier ticket était perdant.');
      }
    }
    if (discover(s).length > 0) this.save();
    this.refreshBalance();
    const { scene, update } = fairScene(s, () => this.collect());
    this.sceneUpdate = update;
    this.body.dataset.view = 'fair';
    this.body.replaceChildren(
      scene,
      ...this.seasonBar(),
      this.ticketsSection(),
      ...this.shopButton(),
      ...(import.meta.env.DEV ? [this.devBar()] : []),
    );
    this.body.scrollTop = scroll;
    this.showTips();
  }

  /** Short sentences told once, at the moment the thing they explain happens. */
  private showTips(): void {
    const s = this.state;
    if (s.season.robot && markSeen(s, 'tip:robot')) {
      this.save();
      this.toast('Ton robot gratte des tickets pour toi, même jeu fermé. Touche sa bulle pour encaisser.', 6000);
    } else if (s.golden.length > 0 && markSeen(s, 'tip:golden')) {
      this.save();
      this.toast('Un ticket doré ! Il paie 4 fois plus, à gratter toi-même.', 6000);
    } else if (hasSeen(s, 'season') && markSeen(s, 'tip:season')) {
      this.save();
      this.toast('Tes trois stands sont ouverts : construis encore, puis termine la saison pour gagner des étoiles.', 7000);
    }
  }

  private collect(): void {
    wakeSound();
    const earned = collectRobot(this.state, Math.random);
    if (earned <= 0) return;
    playCollect();
    this.save();
    this.toast(`+${earned.toLocaleString('fr-FR')} ${CURRENCY} grattés par ton robot`);
    this.showFair();
  }

  /** The row of tickets: golden ones first, the one under way, then one per open stand. */
  private ticketsSection(): HTMLElement {
    const s = this.state;
    const cards: HTMLElement[] = [];
    if (s.current) {
      const card = ticketCard(s.current.stand, s.current.golden ? 'is-golden is-current' : 'is-current', 'En cours', () => this.showTicket());
      cards.push(card);
    }
    for (const ticket of s.golden) {
      cards.push(
        ticketCard(ticket.stand, 'is-golden', 'Doré', () => {
          wakeSound();
          if (startGolden(s, ticket.id)) {
            this.save();
            this.showTicket();
          }
        }, s.current !== null),
      );
    }
    const free = freeTicketOffered(s);
    for (const stand of s.season.stands) {
      const price = STANDS[stand].ticketPrice;
      if (stand === 'trio' && free) {
        cards.push(
          ticketCard(stand, 'is-free', 'Offert', () => {
            wakeSound();
            if (takeFreeTicket(s, Math.random)) {
              this.save();
              this.showTicket();
            }
          }),
        );
        continue;
      }
      cards.push(ticketCard(stand, '', price.toLocaleString('fr-FR'), () => this.buyAndScratch(stand), s.current !== null || s.coins < price));
    }
    const first = s.stats.handTickets === 0 && cards.length === 1;
    const title = first ? 'Gratte ton premier ticket !' : 'Choisis ton ticket';
    const row = el('div', { class: `fair-tickets${first ? ' is-first' : ''}` }, ...cards);
    return el('section', { class: 'fair-ticket-row' }, el('h2', { text: title }), row);
  }

  /** The shop's button, once there is something in it; it lights up when something can be bought. */
  private shopButton(): HTMLElement[] {
    const s = this.state;
    // Nothing but the first ticket on the very first screen: the shop comes after it.
    const anything = hasSeen(s, 'robot') || UPGRADE_IDS.some((id) => hasSeen(s, `upgrade:${id}`));
    if (!anything || s.stats.handTickets === 0) return [];
    const count = affordableCount(s);
    const button = el('button', { class: `fair-shop-button${count > 0 ? ' is-lit' : ''}`, type: 'button' }, 'Boutique');
    if (count > 0) button.append(el('span', { class: 'fair-badge', text: String(count) }));
    button.addEventListener('click', () => {
      wakeSound();
      openShop(s, {
        buyRobot: () => this.buy(() => buyRobot(s, bestStand(s), now())),
        moveRobot: (stand) => {
          const earned = moveRobot(s, stand, Math.random);
          if (earned > 0) this.toast(`+${earned.toLocaleString('fr-FR')} ${CURRENCY} encaissés avant le départ du robot`);
          this.buy(() => true);
        },
        openStand: (stand) => this.buy(() => openStand(s, stand, now())),
        buyUpgrade: (id) => this.buy(() => buyUpgrade(s, id)),
      });
    });
    return [el('div', { class: 'fair-shop-row' }, button)];
  }

  /** A purchase from the shop: the shop stays open, the fair behind it is drawn again. */
  private buy(action: () => boolean): void {
    if (!action()) return;
    playBuy();
    this.save();
    this.showFair();
  }

  /** The season, once every stand is open: how far the building got, and its end when it may come. */
  private seasonBar(): HTMLElement[] {
    const s = this.state;
    if (!hasSeen(s, 'season')) return [];
    const season = s.season;
    const share = Math.min(1, season.spent / SEASON.spentToEnd);
    const parts: HTMLElement[] = [];
    if (canEndSeason(s)) {
      const end = el('button', { class: 'fair-button is-wide is-ready', type: 'button', text: `Terminer la saison ${season.number} (+${starsFor(season.spent)} ⭐)` });
      end.addEventListener('click', () =>
        openSeasonEnd(s, () => {
          const stars = endSeason(s, now());
          this.save();
          playGolden();
          this.toast(`Saison terminée : +${stars} ⭐. Une nouvelle fête commence !`);
          this.showFair();
          if (s.stars > 0) this.openTalents();
        }),
      );
      parts.push(end);
    } else {
      const fill = el('span', { class: 'fair-season-fill' });
      fill.style.transform = `scaleX(${share})`;
      parts.push(
        el('div', { class: 'fair-season', 'aria-label': `Saison ${season.number}` },
          fill,
          el('span', { class: 'fair-season-text', text: `Saison ${season.number} · ${season.spent.toLocaleString('fr-FR')} / ${SEASON.spentToEnd.toLocaleString('fr-FR')} construits` }),
        ),
      );
    }
    if (hasSeen(s, 'talents')) {
      const talents = el('button', { class: 'fair-chip', type: 'button', text: `Talents · ⭐ ${s.stars}` });
      talents.addEventListener('click', () => this.openTalents());
      parts.push(el('div', { class: 'fair-row is-center' }, talents));
    }
    return [el('div', { class: 'fair-season-row' }, ...parts)];
  }

  private openTalents(): void {
    openTalents(this.state, (id) => {
      if (buyTalent(this.state, id, now())) {
        playBuy();
        this.save();
        this.showFair();
      }
    });
  }

  private openSettings(): void {
    openSettings(this.state, (imported) => {
      if (!window.confirm('Remplacer ta partie par celle du fichier ?')) return;
      this.state = imported;
      this.save();
      this.showFair();
    });
  }

  /** Development only: move the clock and fill the purse, to try the season without waiting. */
  private devBar(): HTMLElement {
    const s = this.state;
    const bar = el('section', { class: 'fair-section fair-dev' }, el('h2', { text: 'Test (développement seulement)' }));
    const button = (label: string, action: () => void): void => {
      const b = el('button', { class: 'fair-chip', type: 'button', text: label });
      b.addEventListener('click', () => {
        action();
        this.tick();
        this.save();
        this.showFair();
      });
      bar.append(b);
    };
    button('+1 h', () => (devOffsetMs += 3_600_000));
    button('+8 h', () => (devOffsetMs += 8 * 3_600_000));
    button('+1 000', () => (s.coins += 1000));
    button('Saison finissable', () => {
      s.season.stands = ['trio', 'mult', 'train'];
      s.season.spent = Math.max(s.season.spent, SEASON.spentToEnd);
    });
    return bar;
  }

  // -----------------------------------------------
  // THE TICKET BEING SCRATCHED
  // -----------------------------------------------

  private buyAndScratch(stand: StandId): void {
    wakeSound();
    if (!buyTicket(this.state, stand, Math.random)) return;
    this.save();
    this.showTicket();
  }

  private showTicket(): void {
    const s = this.state;
    const ticket = s.current;
    if (!ticket) return this.showFair();
    this.ticketView?.destroy();
    this.sceneUpdate = null;
    this.refreshBalance();
    const result = el('p', { class: 'fair-result', 'aria-live': 'polite' }, 'Gratte le ticket avec ton doigt !');
    const back = el('button', { class: 'fair-button is-quiet', type: 'button', text: 'Retour à la fête' });
    back.addEventListener('click', () => this.showFair());
    const again = el('button', { class: 'fair-button', type: 'button' });
    again.hidden = true;
    const slot = el('div', { class: 'fair-ticket-slot' });
    const stage = el('div', { class: 'fair-stage' }, slot);
    this.body.dataset.view = 'ticket';
    this.body.replaceChildren(stage, result, el('div', { class: 'fair-actions' }, back, again));
    this.body.scrollTop = 0;

    this.ticketView = new TicketView(ticket, {
      flakes: this.flakes,
      stage,
      result,
      radius: scraperRadius(s),
      onChange: () => this.save(),
      onCash: () => {
        cashTrain(s);
        this.save();
      },
      onOver: () => {
        const paid = payCurrent(s);
        this.save();
        this.refreshBalance();
        this.offerNext(again, ticket.stand, ticket.golden);
        return paid;
      },
    });
    slot.replaceChildren(this.ticketView.card);
  }

  /** After a ticket: the next golden one, or another of the same stand. */
  private offerNext(button: HTMLButtonElement, stand: StandId, golden: boolean): void {
    const s = this.state;
    button.hidden = false;
    button.classList.add('is-ready');
    if (golden && s.golden.length > 0) {
      button.textContent = `Ticket doré suivant (${s.golden.length})`;
      button.onclick = () => {
        if (startGolden(s, s.golden[0].id)) {
          this.save();
          this.showTicket();
        }
      };
      return;
    }
    const price = STANDS[stand].ticketPrice;
    button.textContent = `Encore un · ${price}`;
    button.disabled = s.coins < price;
    button.onclick = () => this.buyAndScratch(stand);
  }
}

/** The robot goes to the open stand whose tickets are worth the most. */
function bestStand(state: FairState): StandId {
  let best: StandId = 'trio';
  for (const stand of state.season.stands) {
    if (STANDS[stand].ticketPrice > STANDS[best].ticketPrice) best = stand;
  }
  return best;
}

/** A small scratch ticket of a stand, to touch: its name, a strip of foil, and its price or state. */
function ticketCard(stand: StandId, kind: string, label: string, onTouch: () => void, disabled = false): HTMLButtonElement {
  const card = el(
    'button',
    { class: `fair-mini is-${stand} ${kind}`.trim(), type: 'button', 'aria-label': `${STANDS[stand].name} : ${label}` },
    el('span', { class: 'fair-mini-name', text: shortName(stand) }),
    el('span', { class: 'fair-mini-foil', text: 'GRATTE' }),
    el('span', { class: 'fair-mini-price', text: label }),
  );
  card.disabled = disabled;
  card.addEventListener('click', onTouch);
  return card;
}

/** A string of bulbs sagging across the top of the screen. */
function garland(): HTMLElement {
  const row = el('div', { class: 'fair-garland', 'aria-hidden': 'true' });
  for (let i = 0; i < BULB_COUNT; i++) {
    const t = i / (BULB_COUNT - 1);
    const bulb = el('span', { class: `fair-bulb is-color-${i % 4}` });
    bulb.style.setProperty('--sag', String(4 * t * (1 - t)));
    bulb.style.animationDelay = `${(i % 5) * 0.37}s`;
    row.append(bulb);
  }
  return row;
}

