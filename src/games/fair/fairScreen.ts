import './fair.css';
import { el, topBar } from '../../dom';
import { muteButton } from '../casino/fx';
import { isPlayerAway } from '../../wakeLock';
import { CURRENCY, GAME_TITLE, NEW_VISIT_AFTER_MS, ROBOT, SEASON, STANDS, UPGRADES, UPGRADE_IDS, type StandId } from './config';
import {
  addJournal, advance, buyRobot, buyTalent, buyTicket, buyUpgrade, canEndSeason, cashTrain, collectRobot, endSeason, freeTicketOffered,
  moveRobot, newFair, nextStand, nextUpgradePrice, openStand, payCurrent, robotCapacity, robotStockValue, scraperRadius, startGolden,
  takeFreeTicket, type FairState, type JournalEntry,
} from './logic/state';
import { isOver } from './logic/tickets';
import { loadFair, saveFair } from './save';
import { fairScene, shortName } from './fairScene';
import { UPGRADE_ICONS } from './symbols';
import { openSeasonEnd, openSettings, openTalents } from './fairPanels';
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
  private collectButton: HTMLButtonElement | null = null;
  private robotLine: HTMLElement | null = null;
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
    this.refreshRobotLine();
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

  /** Runs an action; when it did something, plays its sound, saves and shows the fair again. */
  private act(action: () => boolean, sound: () => void = playBuy): void {
    wakeSound();
    if (!action()) return;
    sound();
    this.save();
    this.showFair();
  }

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
    this.refreshBalance();
    const { scene, update } = fairScene(s);
    this.sceneUpdate = update;
    this.body.dataset.view = 'fair';
    this.body.replaceChildren(
      scene,
      this.goldenSection(),
      ...this.pendingSection(),
      this.robotSection(),
      this.standsSection(),
      this.upgradesSection(),
      this.seasonSection(),
      ...(import.meta.env.DEV ? [this.devBar()] : []),
    );
    this.body.scrollTop = scroll;
  }

  private goldenSection(): HTMLElement {
    const s = this.state;
    const section = el('section', { class: 'fair-section fair-golden' }, el('h2', { text: `Tickets dorés (${s.golden.length})` }));
    if (s.golden.length === 0) {
      section.append(el('p', { class: 'fair-hint', text: s.season.robot ? 'Ton robot remplit la jauge dorée : reviens tout à l’heure.' : 'Un robot remplit la jauge dorée, et chaque jauge pleine donne un ticket doré.' }));
      return section;
    }
    const tray = el('div', { class: 'fair-golden-tray' });
    for (const ticket of s.golden) {
      const button = el('button', { class: 'fair-golden-ticket', type: 'button' }, el('b', { text: 'DORÉ' }), el('span', { text: shortName(ticket.stand) }));
      button.disabled = s.current !== null;
      button.addEventListener('click', () => {
        wakeSound();
        if (startGolden(s, ticket.id)) {
          this.save();
          this.showTicket();
        }
      });
      tray.append(button);
    }
    section.append(tray);
    if (s.current) section.append(el('p', { class: 'fair-hint', text: 'Finis d’abord ton ticket en cours.' }));
    return section;
  }

  /** The ticket left half scratched, and the free ticket when nothing else is possible. */
  private pendingSection(): HTMLElement[] {
    const s = this.state;
    const parts: HTMLElement[] = [];
    if (s.current) {
      const resume = el('button', { class: 'fair-button is-wide', type: 'button', text: `Reprendre ton ticket : ${shortName(s.current.stand)}` });
      resume.addEventListener('click', () => this.showTicket());
      parts.push(el('section', { class: 'fair-section' }, resume));
    }
    if (freeTicketOffered(s)) {
      const free = el('button', { class: 'fair-button is-wide', type: 'button', text: 'Ramasser le ticket tombé par terre (gratuit)' });
      free.addEventListener('click', () => {
        wakeSound();
        if (takeFreeTicket(s, Math.random)) {
          this.save();
          this.showTicket();
        }
      });
      parts.push(el('section', { class: 'fair-section' }, el('p', { class: 'fair-hint', text: 'Plus assez de confettis ? Quelqu’un a perdu un ticket du Trio.' }), free));
    }
    return parts;
  }

  private robotSection(): HTMLElement {
    const s = this.state;
    const robot = s.season.robot;
    const section = el('section', { class: 'fair-section' }, el('h2', { text: 'Robot' }));
    this.collectButton = null;
    this.robotLine = null;
    if (!robot) {
      section.append(el('p', { class: 'fair-hint', text: 'Un robot gratte les tickets d’un stand pour toi, même jeu fermé, et remplit la jauge dorée.' }));
      const buy = el('button', { class: 'fair-buy', type: 'button', text: `Acheter un robot · ${ROBOT.price}` });
      buy.disabled = s.coins < ROBOT.price;
      buy.addEventListener('click', () => this.act(() => buyRobot(s, bestStand(s), now())));
      section.append(buy);
      return section;
    }
    this.robotLine = el('p', { class: 'fair-hint' });
    this.collectButton = el('button', { class: 'fair-button is-wide', type: 'button' });
    this.collectButton.addEventListener('click', () => {
      wakeSound();
      const earned = collectRobot(s, Math.random);
      if (earned <= 0) return;
      playCollect();
      this.save();
      this.toast(`Ton robot a gagné ${earned.toLocaleString('fr-FR')} ${CURRENCY}`);
      this.showFair();
    });
    section.append(this.robotLine, this.collectButton);
    const moves = el('div', { class: 'fair-row' });
    for (const stand of s.season.stands) {
      if (stand === robot.stand) continue;
      const move = el('button', { class: 'fair-chip', type: 'button', text: `L’envoyer : ${shortName(stand)}` });
      move.addEventListener('click', () => {
        const earned = moveRobot(s, stand, Math.random);
        this.act(() => true, earned > 0 ? playCollect : playBuy);
        if (earned > 0) this.toast(`Stock encaissé avant le départ : ${earned.toLocaleString('fr-FR')} ${CURRENCY}`);
      });
      moves.append(move);
    }
    if (moves.childElementCount > 0) section.append(moves);
    this.refreshRobotLine();
    return section;
  }

  private refreshRobotLine(): void {
    const robot = this.state.season.robot;
    if (!robot || !this.robotLine || !this.collectButton) return;
    const capacity = robotCapacity(this.state);
    const tickets = Math.floor(robot.stock);
    const full = robot.stock >= capacity - 0.001;
    this.robotLine.textContent = `Au stand ${shortName(robot.stand)} : ${tickets} ticket${tickets > 1 ? 's' : ''} grattés sur ${Math.floor(capacity)}${full ? ', stock plein !' : ''}`;
    const value = robotStockValue(this.state);
    this.collectButton.textContent = tickets > 0 ? `Encaisser environ ${value.toLocaleString('fr-FR')} ${CURRENCY}` : 'Le robot gratte…';
    this.collectButton.disabled = tickets === 0;
    this.collectButton.classList.toggle('is-ready', full);
  }

  private standsSection(): HTMLElement {
    const s = this.state;
    const section = el('section', { class: 'fair-section' }, el('h2', { text: 'Stands' }));
    for (const stand of s.season.stands) {
      const price = STANDS[stand].ticketPrice;
      const buy = el('button', { class: 'fair-buy', type: 'button', text: `Un ticket · ${price}` });
      buy.disabled = s.coins < price || s.current !== null;
      buy.addEventListener('click', () => this.buyAndScratch(stand));
      section.append(el('div', { class: 'fair-card' }, el('div', {}, el('strong', { text: STANDS[stand].name }), el('span', { text: STANDS[stand].rule })), buy));
    }
    const next = nextStand(s);
    if (next) {
      const price = STANDS[next].openPrice;
      const open = el('button', { class: 'fair-buy', type: 'button', text: `Ouvrir · ${price.toLocaleString('fr-FR')}` });
      open.disabled = s.coins < price;
      open.addEventListener('click', () => this.act(() => openStand(s, next, now())));
      section.append(el('div', { class: 'fair-card is-locked' }, el('div', {}, el('strong', { text: STANDS[next].name }), el('span', { text: STANDS[next].rule })), open));
    }
    return section;
  }

  private upgradesSection(): HTMLElement {
    const s = this.state;
    const section = el('section', { class: 'fair-section' }, el('h2', { text: 'Améliorations' }));
    for (const id of UPGRADE_IDS) {
      const upgrade = UPGRADES[id];
      const level = s.season.upgrades[id];
      const price = nextUpgradePrice(s, id);
      const buy = el('button', { class: 'fair-buy', type: 'button', text: price === null ? 'Max' : price.toLocaleString('fr-FR') });
      buy.disabled = price === null || s.coins < price || (id === 'robots' && !s.season.robot);
      buy.addEventListener('click', () => this.act(() => buyUpgrade(s, id)));
      const icon = el('span', { class: 'fair-card-icon', 'aria-hidden': 'true' });
      icon.innerHTML = UPGRADE_ICONS[id];
      const info = el('div', {}, el('strong', { text: `${upgrade.name} · niveau ${level}/${upgrade.maxLevel}` }), el('span', { text: upgrade.text }));
      section.append(el('div', { class: 'fair-card has-icon' }, icon, info, buy));
    }
    return section;
  }

  private seasonSection(): HTMLElement {
    const s = this.state;
    const season = s.season;
    const end = el('button', { class: 'fair-button is-wide', type: 'button', text: 'Terminer la saison' });
    end.disabled = !canEndSeason(s);
    end.addEventListener('click', () =>
      openSeasonEnd(s, () => {
        const stars = endSeason(s, now());
        this.save();
        playGolden();
        this.toast(`Saison terminée : +${stars} ⭐. Une nouvelle fête commence !`);
        this.showFair();
        if (s.stars > 0) openTalents(s, (id) => this.act(() => buyTalent(s, id, now())));
      }),
    );
    const talents = el('button', { class: 'fair-chip', type: 'button', text: `Talents · ⭐ ${s.stars}` });
    talents.addEventListener('click', () => openTalents(s, (id) => this.act(() => buyTalent(s, id, now()))));
    return el(
      'section',
      { class: 'fair-section' },
      el('h2', { text: `Saison ${season.number}` }),
      el('p', { class: 'fair-hint', text: `Stands ouverts : ${season.stands.length}/${SEASON.standsToEnd} · construit : ${season.spent.toLocaleString('fr-FR')} / ${SEASON.spentToEnd.toLocaleString('fr-FR')} ${CURRENCY}` }),
      end,
      el('div', { class: 'fair-row' }, talents),
    );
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
    this.collectButton = null;
    this.robotLine = null;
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

