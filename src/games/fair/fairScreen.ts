import './fair.css';
import { el, topBar } from '../../dom';
import { muteButton } from '../casino/fx';
import { isPlayerAway } from '../../wakeLock';
import { CURRENCY, GAME_TITLE, NEW_VISIT_AFTER_MS, SEASON, STANDS, SWEEP, UPGRADE_IDS, type StandId } from './config';
import {
  addJournal, buyRobot, buyTalent, buyTicket, buyUpgrade, canEndSeason, cashTrain, cheapestTicket, discover, endSeason, hasSeen, markSeen,
  moveRobot, newFair, openStand, payCurrent, robotWork, scraperRadius, springTrap, startGolden, starsFor, sweepPile, throwCurrent,
  type FairState, type JournalEntry, type RobotWork,
} from './logic/state';
import type { Ticket } from './logic/tickets';
import { isOver } from './logic/tickets';
import { loadFair, saveFair } from './save';
import { fairScene, shortName } from './fairScene';
import { affordableCount, openSeasonEnd, openSettings, openShop, openTalents } from './fairPanels';
import { TicketView } from './ticketView';
import { SweepView } from './sweepView';
import { Flakes } from './flakes';
import { BIN_SVG, BROOM_SVG, PICKPOCKET_SVG } from './symbols';
import { Coach, type CoachStep } from './coach';
import { playBuy, playGolden, stopScratchNoise, wakeSound } from './sound';

// -----------------------------------------------
// THE FAIR, STEP 2: a mini season
// -----------------------------------------------
// One screen with three faces: the fair (its stands, the row of tickets, the shop), the ticket being scratched,
// and the broom. Nothing happens while the game is closed: the robot works only during the time really played.
// Every action saves at once.

const BULB_COUNT = 13;
const TICK_MS = 1000;

function now(): number {
  return Date.now();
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
  private readonly coach = new Coach();
  private ticketView: TicketView | null = null;
  private sweepView: SweepView | null = null;
  private sceneUpdate: ((state: FairState) => void) | null = null;
  private robotSays: ((work: RobotWork) => void) | null = null;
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
    this.sweepView?.destroy();
    this.coach.close();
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
   * Returns the milliseconds counted.
   */
  private countPlay(): number {
    const time = performance.now();
    const elapsed = time - this.countedAt;
    this.countedAt = time;
    if (document.hidden || isPlayerAway(time) || elapsed <= 0 || elapsed > 10_000) return 0;
    const ms = Math.round(elapsed);
    if (this.visit) this.visit.playMs = (this.visit.playMs ?? 0) + ms;
    this.state.stats.playMs += ms;
    return ms;
  }

  /** Every second of real play: the robot works, the gauge moves. */
  private tick(): void {
    const played = this.countPlay();
    const work = robotWork(this.state, played / 1000, Math.random);
    if (work.tickets.length > 0) {
      this.save();
      this.refreshBalance();
    }
    this.robotSays?.(work);
    if (work.golden.length > 0) this.goldenWon(work.golden);
    else this.sceneUpdate?.(this.state);
  }

  /** Golden tickets come from the gauge: drawn at once and saved, so reloading cannot draw them again. */
  private goldenWon(tickets: Ticket[]): void {
    if (tickets.length === 0) return;
    this.save();
    playGolden();
    this.toast(tickets.length > 1 ? `${tickets.length} tickets dorés !` : 'Un ticket doré !');
    if (this.body.dataset.view === 'fair') this.showFair();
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
    this.coach.close();
    this.ticketView?.destroy();
    this.ticketView = null;
    this.sweepView?.destroy();
    this.sweepView = null;
    // A ticket over but not paid (the page closed during its last fade) is paid now.
    if (s.current && isOver(s.current)) {
      const paid = payCurrent(s, Math.random);
      if (paid) {
        this.save();
        this.toast(paid.payout > 0 ? `Ton dernier ticket : +${paid.payout} ${CURRENCY}` : 'Ton dernier ticket n’a rien rapporté.');
      }
    }
    if (discover(s).length > 0) this.save();
    this.refreshBalance();
    const { scene, update, robotSays } = fairScene(s);
    this.sceneUpdate = update;
    this.robotSays = robotSays;
    this.body.dataset.view = 'fair';
    this.body.replaceChildren(
      scene,
      ...this.seasonBar(),
      this.ticketsSection(),
      ...this.broomButton(),
      ...this.shopButton(),
      ...(import.meta.env.DEV ? [this.devBar()] : []),
    );
    this.body.scrollTop = scroll;
    this.tutorial(this.fairSteps());
  }

  // -----------------------------------------------
  // THE TUTORIAL: one step at a time, each told once, at the moment it matters
  // -----------------------------------------------

  /** Shows the first step not read yet among these, if its element is on screen and no dialog is open. */
  private tutorial(steps: [string, CoachStep | null][]): void {
    if (this.coach.open || document.querySelector('dialog[open]')) return;
    for (const [key, step] of steps) {
      if (!step || hasSeen(this.state, key)) continue;
      this.coach.show(step, () => {
        markSeen(this.state, key);
        this.save();
      });
      return;
    }
  }

  /** The fair's steps, in the order they matter. */
  private fairSteps(): [string, CoachStep | null][] {
    const s = this.state;
    const find = (selector: string): HTMLElement | null => this.body.querySelector<HTMLElement>(selector);
    const step = (selector: string, text: string, image?: string): CoachStep | null => {
      const target = find(selector);
      return target ? { target, text, image } : null;
    };
    return [
      ['tuto:first', s.stats.handTickets === 0 ? step('.fair-mini', 'Touche ce ticket pour l’acheter, puis gratte-le.') : null],
      ['tuto:golden', step('.fair-mini.is-golden', 'Un ticket doré ! Il paie 4 fois plus, et aucun pickpocket ne s’y cache. Gratte-le toi-même.')],
      ['tuto:robot', step('.fair-robot', 'Ton robot gratte des tickets à côté de toi, seulement pendant que tu joues. Il les paie avec tes confettis, et il ne voit pas les pickpockets.')],
      ['tuto:broom', step('.fair-broom-button.is-lit', `Plus de quoi acheter un ticket ? Balaie les confettis tombés par terre, jusqu’à ${SWEEP.untilCoins}.`, BROOM_SVG)],
      ['tuto:shop', step('.fair-shop-button.is-lit', 'La boutique s’allume : tu peux acheter de quoi améliorer ta fête.')],
      ['tuto:gauge', step('.fair-gauge', 'Chaque ticket acheté et gratté, par toi ou par ton robot, remplit cette jauge. Pleine, elle te donne un ticket doré.')],
      ['tuto:stand', step('.fair-mini.is-mult', 'Nouveau stand ! Chacun a son ticket et sa règle, écrite en haut du ticket.')],
      ['tuto:season', step('.fair-season-row', 'Tes trois stands sont ouverts. Continue d’acheter stands et améliorations : quand la barre est pleine, tu peux terminer la saison. Tes confettis, stands, robot et améliorations repartent de zéro, et tu gagnes des étoiles.')],
      ['tuto:talents', step('.fair-season-row .fair-chip', 'Tes étoiles achètent des talents. Eux restent d’une saison à l’autre.')],
    ];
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
    for (const stand of s.season.stands) {
      const price = STANDS[stand].ticketPrice;
      cards.push(ticketCard(stand, '', price.toLocaleString('fr-FR'), () => this.buyAndScratch(stand), s.current !== null || s.coins < price));
    }
    const first = s.stats.handTickets === 0 && cards.length === 1;
    const title = first ? 'Gratte ton premier ticket !' : 'Choisis ton ticket';
    const row = el('div', { class: `fair-tickets${first ? ' is-first' : ''}` }, ...cards);
    return el('section', { class: 'fair-ticket-row' }, el('h2', { text: title }), row);
  }

  /** True when no ticket can be bought and none waits: the only moment the broom comes out. */
  private isBroke(): boolean {
    const s = this.state;
    return s.coins < cheapestTicket(s) && !s.current && s.golden.length === 0;
  }

  /** The broom, only while no ticket can be bought: a way out, never a way to earn. */
  private broomButton(): HTMLElement[] {
    const s = this.state;
    if (!hasSeen(s, 'broom') || !this.isBroke()) return [];
    const broke = true;
    const icon = el('span', { class: 'fair-broom-icon', 'aria-hidden': 'true' });
    icon.innerHTML = BROOM_SVG;
    const button = el('button', { class: `fair-broom-button${broke ? ' is-lit' : ''}`, type: 'button' }, icon, 'Balayer');
    button.addEventListener('click', () => this.showSweep());
    return [el('div', { class: 'fair-shop-row' }, button)];
  }

  /** The broom's screen: piles of confettis to sweep into the bucket. */
  private showSweep(): void {
    wakeSound();
    this.coach.close();
    this.ticketView?.destroy();
    this.ticketView = null;
    this.sceneUpdate = null;
    this.robotSays = null;
    if (!this.isBroke()) return this.showFair();
    let swept = 0;
    const count = el('p', { class: 'fair-result' }, 'Pousse les tas dans le seau');
    const back = el('button', { class: 'fair-button is-quiet', type: 'button', text: 'Retour à la fête' });
    back.addEventListener('click', () => this.showFair());
    this.sweepView = new SweepView(() => {
      swept += sweepPile(this.state);
      this.save();
      this.refreshBalance();
      count.replaceChildren(el('b', { text: `+${swept}` }), CURRENCY);
      // The purse is full enough: the chore is over.
      if (this.state.coins >= SWEEP.untilCoins) {
        this.sweepView?.destroy();
        count.replaceChildren(`${SWEEP.untilCoins} ${CURRENCY}, ça suffit !`);
        window.setTimeout(() => {
          if (this.body.dataset.view === 'sweep') this.showFair();
        }, 900);
      }
    });
    this.body.dataset.view = 'sweep';
    this.body.replaceChildren(this.sweepView.element, count, el('div', { class: 'fair-actions' }, back));
    this.body.scrollTop = 0;
    this.tutorial([['tuto:sweep', { target: this.sweepView.element, text: `Pousse les tas de confettis jusque dans le seau avec ton doigt. Un confetti par tas, jusqu’à ${SWEEP.untilCoins} confettis.` }]]);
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
        moveRobot: (stand) => this.buy(() => moveRobot(s, stand)),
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
    openSettings(
      this.state,
      (imported) => {
        if (!window.confirm('Remplacer ta partie par celle du fichier ?')) return;
        this.state = imported;
        this.save();
        this.showFair();
      },
      () => {
        this.state.seen = this.state.seen.filter((key) => !key.startsWith('tuto:'));
        this.save();
        this.showFair();
      },
    );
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
    button('+1 000', () => (s.coins += 1000));
    button('Tout dépenser', () => (s.coins = 0));
    button('Jauge presque pleine', () => (s.season.gauge = 0.95));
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
    this.coach.close();
    this.ticketView?.destroy();
    this.sweepView?.destroy();
    this.sweepView = null;
    this.sceneUpdate = null;
    this.robotSays = null;
    this.refreshBalance();
    const first = s.stats.handTickets === 0;
    const result = el('p', { class: 'fair-result', 'aria-live': 'polite' }, first ? 'Gratte le ticket avec ton doigt !' : '');
    const back = el('button', { class: 'fair-button is-quiet', type: 'button', text: 'Retour à la fête' });
    back.addEventListener('click', () => this.showFair());
    const binIcon = el('span', { class: 'fair-bin-icon', 'aria-hidden': 'true' });
    binIcon.innerHTML = BIN_SVG;
    const toss = el('button', { class: 'fair-button is-throw', type: 'button' }, binIcon, 'Jeter');
    toss.addEventListener('click', () => this.ticketView?.throwAway());
    const again = el('button', { class: 'fair-button', type: 'button' });
    again.hidden = true;
    const slot = el('div', { class: 'fair-ticket-slot' });
    const stage = el('div', { class: 'fair-stage' }, slot);
    this.body.dataset.view = 'ticket';
    this.body.replaceChildren(stage, result, el('div', { class: 'fair-actions' }, back, toss, again));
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
      onTrap: () => {
        const stolen = springTrap(s);
        this.save();
        this.refreshBalance();
        return stolen;
      },
      onThrow: () => {
        throwCurrent(s);
        this.save();
      },
      onDoomed: () => toss.classList.add('is-ready'),
      onOver: () => {
        const paid = payCurrent(s, Math.random);
        this.save();
        this.refreshBalance();
        toss.hidden = true;
        this.offerNext(again, ticket.stand, ticket.golden);
        if (paid) this.goldenWon(paid.golden);
        if (s.stats.handTickets === 1) this.tutorial([['tuto:again', { target: again, text: 'Rachète un ticket du même stand, ou retourne à la fête.' }]]);
        return paid;
      },
    });
    slot.replaceChildren(this.ticketView.card);
    const card = this.ticketView.card;
    this.tutorial([
      ['tuto:scratch', first ? { target: card, text: 'Gratte avec ton doigt. Trois symboles pareils : tu gagnes leur lot, indiqué en bas du ticket.' } : null],
      ['tuto:mult', ticket.stand === 'mult' ? { target: card, text: 'Additionne les six lots : la médaille du bas multiplie le total.' } : null],
      ['tuto:pickpocket', ticket.stand === 'mult' && !ticket.golden ? { target: toss, text: 'À ce stand, un pickpocket se cache parfois. Si tu grattes assez sa case pour qu’elle s’ouvre, il te vole des confettis. Dès qu’un bout de son chapeau sombre apparaît, arrête et jette le ticket à la poubelle.', image: PICKPOCKET_SVG } : null],
      ['tuto:train', ticket.stand === 'train' ? { target: card, text: 'Gratte les wagons dans l’ordre. Encaisse quand tu veux : un fantôme prend toute la cagnotte.' } : null],
    ]);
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

