import { el } from '../../dom';
import { burst, countUp, rain, shake } from '../casino/fx';
import { BIG_WIN_TIMES, CURRENCY, GOLDEN, GOOD_WIN_TIMES, SCRATCH, STANDS, TRIO } from './config';
import type { PaidTicket } from './logic/state';
import { isOver, isTrapCell, trainState, visiblyLost, type Ticket } from './logic/tickets';
import { lastCellDecides, placeSymbol, trioPrize } from './logic/trio';
import { ScratchCover, type CellRect } from './scratch';
import type { Flakes } from './flakes';
import { GHOST_SVG, PICKPOCKET_SVG, SYMBOL_NAMES, symbolSvg } from './symbols';
import { playCellPop, playGhost, playHeartbeat, playNoWin, playSpark, playWin, scratchNoise, stopScratchNoise } from './sound';

// -----------------------------------------------
// A TICKET ON SCREEN: its cells, its foil, how it ends
// -----------------------------------------------
// The view changes the ticket's progress (cells touched and opened) and tells the screen after each change, so the
// screen saves it at once. The outcome itself was drawn with the ticket and never changes here.

export interface TicketHost {
  flakes: Flakes;
  /** Where the confetti rain falls. */
  stage: HTMLElement;
  /** The line under the ticket. */
  result: HTMLElement;
  radius: number;
  /** A cell was touched or opened: save the ticket. */
  onChange: () => void;
  /** The ghost train's "Encaisser" button. */
  onCash: () => void;
  /** A pickpocket was fully uncovered: he steals (the screen takes the confettis and saves); returns what he took. */
  onTrap: () => number;
  /** The "Jeter" button was touched: the screen marks the ticket thrown and saves. */
  onThrow: () => void;
  /** What shows says the ticket can no longer pay: the screen lights its "Jeter" button. */
  onDoomed: () => void;
  /** The ticket is over: pay it; null if the screen could not. */
  onOver: () => PaidTicket | null;
}

export class TicketView {
  readonly card: HTMLElement;
  private readonly ticket: Ticket;
  private readonly host: TicketHost;
  private readonly rects: CellRect[];
  private readonly cells: HTMLElement[] = [];
  private readonly halos: HTMLElement[] = [];
  private readonly scratch: ScratchCover;
  private readonly cashButton: HTMLButtonElement | null = null;
  private readonly pot: HTMLElement | null = null;
  private lastTouched = -1;
  /** Trio: the last cell left decides the ticket. */
  private decisive = false;
  private finished = false;
  /** What the pickpocket stole, when he was uncovered. */
  private stolen = 0;
  private readonly timers: number[] = [];
  private stopCount: (() => void) | null = null;

  constructor(ticket: Ticket, host: TicketHost) {
    this.ticket = ticket;
    this.host = host;
    this.rects = cellRects(ticket);
    const stand = STANDS[ticket.stand];

    const play = el('div', { class: `fair-play is-${ticket.stand}` });
    for (let i = 0; i < this.rects.length; i++) {
      const cell = el('div', { class: 'fair-cell' });
      const halo = el('div', { class: 'fair-halo' });
      for (const box of [cell, halo]) placeIn(box, this.rects[i]);
      this.fillCell(cell, i);
      this.cells.push(cell);
      this.halos.push(halo);
    }
    const canvas = el('canvas', { class: 'fair-cover', 'aria-label': 'Zone à gratter' });
    const haloLayer = el('div', { class: 'fair-halos', 'aria-hidden': 'true' }, ...this.halos);
    play.append(...this.cells, canvas, haloLayer);

    const title = ticket.golden ? `Ticket doré · ${stand.name}` : stand.name;
    this.card = el(
      'div',
      { class: `fair-ticket${ticket.golden ? ' is-golden' : ''}` },
      el('div', { class: 'fair-ticket-title', text: title }),
      el('div', { class: 'fair-ticket-rule', text: stand.rule }),
      play,
    );
    if (ticket.draw.kind === 'trio') this.card.append(trioPaytable(ticket.times));
    if (ticket.draw.kind === 'train') {
      this.pot = el('span', { class: 'fair-pot' });
      this.cashButton = el('button', { class: 'fair-cash', type: 'button' });
      this.cashButton.addEventListener('click', () => {
        if (this.finished) return;
        host.onCash();
        this.finish();
      });
      this.card.append(el('div', { class: 'fair-train-foot' }, this.pot, this.cashButton));
    }

    this.scratch = new ScratchCover({
      canvas,
      cells: this.rects,
      revealShare: SCRATCH.revealShare,
      brushRadius: host.radius,
      opened: ticket.opened,
      touched: ticket.placed.map((symbol, i) => symbol !== null || ticket.opened[i]),
      paintFoil: (ctx, width, height) => paintFoil(ctx, width, height, this.rects, ticket),
      canScratch: (cell) => this.canScratch(cell),
      onCellTouched: (cell) => this.onTouched(cell),
      onCellOpened: (cell) => this.onOpened(cell),
      fadeFrames: (cell) => this.fadeFrames(cell),
      onStroke: (x, y, length) => {
        host.flakes.gold = ticket.golden;
        host.flakes.spawn(x, y, length);
        scratchNoise(length);
      },
      onStrokeEnd: stopScratchNoise,
    });
    this.refreshTrain();
    // A ticket taken up again after it ended (the page closed before it was paid) ends at once.
    if (isOver(ticket)) this.timers.push(window.setTimeout(() => this.finish(), 300));
  }

  /** The player throws the ticket away: it ends at once, paying nothing and losing nothing more. */
  throwAway(): void {
    if (this.finished || isOver(this.ticket)) return;
    this.host.onThrow();
    this.finish();
  }

  destroy(): void {
    this.scratch.destroy();
    this.stopCount?.();
    for (const timer of this.timers) window.clearTimeout(timer);
  }

  private canScratch(cell: number): boolean {
    if (this.finished) return false;
    const draw = this.ticket.draw;
    if (draw.kind !== 'train') return true;
    const state = trainState(draw, this.ticket.opened);
    return !this.ticket.cashed && !state.caught && cell === state.passed;
  }

  private fadeFrames(cell: number): number {
    return cell === this.lastTouched && this.decisive ? SCRATCH.decisiveFadeFrames : SCRATCH.fadeFrames;
  }

  /** What a cell shows under its foil. The trio's cells stay empty until their symbol is placed. */
  private fillCell(cell: HTMLElement, i: number): void {
    const draw = this.ticket.draw;
    if (draw.kind === 'trio') {
      const symbol = this.ticket.placed[i];
      if (symbol === 'trap') {
        cell.innerHTML = PICKPOCKET_SVG;
        cell.setAttribute('aria-label', 'pickpocket');
      } else if (symbol) {
        cell.innerHTML = symbolSvg(symbol);
        cell.setAttribute('aria-label', SYMBOL_NAMES[symbol]);
      }
    } else if (draw.kind === 'mult') {
      const lot = draw.lots[i];
      if (lot === 'trap') cell.innerHTML = PICKPOCKET_SVG;
      else if (i < draw.lots.length) cell.append(el('span', { class: 'fair-lot', text: lot.toLocaleString('fr-FR') }));
      else cell.append(el('span', { class: 'fair-medal', text: `×${draw.multiplier}` }));
    } else {
      const wagon = draw.wagons[i];
      if (wagon === 'ghost') cell.innerHTML = GHOST_SVG;
      else cell.append(el('span', { class: 'fair-wagon', text: `+${wagon.toLocaleString('fr-FR')}` }));
    }
  }

  private onTouched(cell: number): void {
    this.lastTouched = cell;
    const draw = this.ticket.draw;
    if (draw.kind !== 'trio') return;
    const placed = this.ticket.placed;
    placed[cell] = placeSymbol(draw, placed, Math.random);
    this.fillCell(this.cells[cell], cell);
    this.host.onChange();
    const untouched = placed.indexOf(null);
    const onlyOneLeft = untouched >= 0 && placed.indexOf(null, untouched + 1) < 0;
    if (onlyOneLeft && lastCellDecides(draw, placed)) {
      this.decisive = true;
      this.halos[untouched].classList.add('is-decisive');
      playHeartbeat();
      navigator.vibrate?.([20, 120, 20]);
    }
    if (untouched < 0) {
      for (const halo of this.halos) halo.classList.remove('is-decisive');
    }
    this.checkDoomed();
  }

  /** A ticket that visibly cannot pay any more greys a little, and the screen lights its "Jeter" button. */
  private checkDoomed(): void {
    if (this.card.classList.contains('is-doomed') || !visiblyLost(this.ticket)) return;
    this.card.classList.add('is-doomed');
    this.host.onDoomed();
  }

  private onOpened(cell: number): void {
    const ticket = this.ticket;
    ticket.opened[cell] = true;
    ticket.openedCount++;
    playCellPop(ticket.openedCount);
    navigator.vibrate?.(8);
    if (ticket.sparkAt === ticket.openedCount - 1) {
      this.cells[cell].classList.add('is-spark');
      this.cells[cell].append(el('span', { class: 'fair-spark-badge', text: '×2' }));
      playSpark();
    }
    const draw = ticket.draw;
    if (isTrapCell(ticket, cell)) {
      this.cells[cell].classList.add('is-ghost');
      this.stolen = this.host.onTrap();
      playGhost();
      navigator.vibrate?.([30, 40, 160]);
    }
    if (draw.kind === 'train' && draw.wagons[cell] === 'ghost') {
      playGhost();
      this.cells[cell].classList.add(trainState(draw, ticket.opened).chased === cell ? 'is-chased' : 'is-ghost');
      navigator.vibrate?.([30, 40, 120]);
    }
    this.host.onChange();
    this.refreshTrain();
    if (isOver(ticket)) {
      // Wait for the foil of the last cell to finish fading before telling the outcome.
      this.timers.push(window.setTimeout(() => this.finish(), this.fadeFrames(cell) * 17 + 120));
    }
  }

  /** The ghost train: which wagon is next, the locked ones, the pot and its button. */
  private refreshTrain(): void {
    const draw = this.ticket.draw;
    if (draw.kind !== 'train' || !this.pot || !this.cashButton) return;
    const state = trainState(draw, this.ticket.opened);
    const over = this.finished || isOver(this.ticket);
    for (let i = 0; i < this.halos.length; i++) {
      this.halos[i].classList.toggle('is-next', !over && i === state.passed);
      this.halos[i].classList.toggle('is-locked', !over && i > state.passed);
    }
    this.pot.textContent = `Cagnotte : ${state.pot.toLocaleString('fr-FR')}`;
    this.cashButton.textContent = state.pot > 0 ? `Encaisser ${state.pot.toLocaleString('fr-FR')}` : 'Encaisser';
    this.cashButton.disabled = over || state.pot === 0;
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.refreshTrain();
    const paid = this.host.onOver();
    if (!paid) return;
    const ticket = this.ticket;
    const draw = ticket.draw;
    const result = this.host.result;
    const price = STANDS[ticket.stand].ticketPrice * (ticket.golden ? GOLDEN.payoutTimes : 1);

    if (ticket.thrown) {
      this.card.classList.add('is-lost');
      this.card.append(el('div', { class: 'fair-stamp is-lost' }, el('span', { text: 'JETÉ' })));
      result.replaceChildren('Ticket jeté.');
      return;
    }
    if (ticket.trapped) {
      this.card.classList.add('is-lost');
      this.card.append(el('div', { class: 'fair-stamp is-robbed' }, el('span', { text: 'VOLÉ !' })));
      result.replaceChildren(this.stolen > 0 ? `Le pickpocket t’a pris ${this.stolen.toLocaleString('fr-FR')} ${CURRENCY}…` : 'Le pickpocket est reparti les mains vides.');
      shake(this.card, 2);
      playNoWin();
      return;
    }
    if (paid.payout === 0) {
      const caught = draw.kind === 'train';
      this.card.classList.add('is-lost');
      this.card.append(el('div', { class: 'fair-stamp is-lost' }, el('span', { text: caught ? 'FANTÔME !' : 'PERDU' })));
      result.replaceChildren(caught ? 'Le fantôme a tout pris…' : draw.kind === 'trio' ? 'Pas de trio cette fois…' : 'Rien cette fois…');
      shake(this.card, 1);
      playNoWin();
      navigator.vibrate?.(90);
      return;
    }

    this.highlightWinners();
    const amount = el('b', { text: '+0' });
    const lines: (Node | string)[] = [amount, `${CURRENCY} !`];
    if (paid.streakBonus > 0) lines.push(el('small', { text: `Série chaude : +${Math.round(paid.streakBonus * 100)} %` }));
    result.replaceChildren(...lines);
    const format = (n: number): string => `+${n.toLocaleString('fr-FR')}`;
    const times = paid.payout / price;
    if (times < 1) {
      // Paid, but less than the ticket cost: still a win in its colours, with a smaller fanfare.
      this.card.classList.add('is-small');
      this.card.append(el('div', { class: 'fair-stamp is-small' }, el('span', { text: 'PETIT LOT' })));
      burst(this.card, 8, 'confetti');
      playWin(0);
      this.stopCount = countUp(amount, paid.payout, 400, format);
    } else if (times >= BIG_WIN_TIMES) {
      playWin(2);
      shake(this.card, 2);
      rain(this.host.stage, 26, 'confetti');
      burst(this.card, 34, 'confetti');
      navigator.vibrate?.([60, 60, 60, 60, 240]);
      this.card.append(el('div', { class: 'fair-stamp' }, el('span', { text: 'GROS LOT !' })));
      this.stopCount = countUp(amount, paid.payout, 1400, format);
    } else {
      const good = times >= GOOD_WIN_TIMES;
      playWin(good ? 1 : 0);
      burst(this.card, good ? 22 : 12, 'confetti');
      navigator.vibrate?.(good ? [40, 50, 90] : [40]);
      this.stopCount = countUp(amount, paid.payout, good ? 700 : 400, format);
    }
  }

  private highlightWinners(): void {
    const ticket = this.ticket;
    const draw = ticket.draw;
    for (let i = 0; i < this.cells.length; i++) {
      let wins = false;
      if (draw.kind === 'trio') wins = ticket.placed[i] === draw.winner;
      if (draw.kind === 'mult') {
        const lot = draw.lots[i];
        wins = i === draw.lots.length || (typeof lot === 'number' && lot > 0);
      }
      if (draw.kind === 'train') wins = ticket.opened[i] && draw.wagons[i] !== 'ghost';
      if (wins) this.cells[i].classList.add('is-win');
    }
  }
}

/** Where each cell sits, as fractions of the play area (it must tile the whole area). */
function cellRects(ticket: Ticket): CellRect[] {
  const rects: CellRect[] = [];
  const draw = ticket.draw;
  if (draw.kind === 'trio') {
    for (let i = 0; i < TRIO.cols * TRIO.rows; i++) {
      rects.push({ x: (i % TRIO.cols) / TRIO.cols, y: Math.floor(i / TRIO.cols) / TRIO.rows, w: 1 / TRIO.cols, h: 1 / TRIO.rows });
    }
  } else if (draw.kind === 'mult') {
    // Two rows of three lots, the multiplier medallion across the bottom.
    for (let i = 0; i < draw.lots.length; i++) rects.push({ x: (i % 3) / 3, y: Math.floor(i / 3) / 3, w: 1 / 3, h: 1 / 3 });
    rects.push({ x: 0, y: 2 / 3, w: 1, h: 1 / 3 });
  } else {
    // A track that goes right along the top row and comes back along the bottom one.
    for (let i = 0; i < draw.wagons.length; i++) {
      const col = i < 4 ? i : 7 - i;
      rects.push({ x: col / 4, y: i < 4 ? 0 : 0.5, w: 1 / 4, h: 0.5 });
    }
  }
  return rects;
}

function placeIn(box: HTMLElement, rect: CellRect): void {
  box.style.left = `${rect.x * 100}%`;
  box.style.top = `${rect.y * 100}%`;
  box.style.width = `${rect.w * 100}%`;
  box.style.height = `${rect.h * 100}%`;
}

/** The trio ticket's foot: what three of each symbol pay on this very ticket. */
function trioPaytable(times: number): HTMLElement {
  const row = el('div', { class: 'fair-paytable' });
  for (const prize of TRIO.prizes) {
    const icon = el('span', { class: 'fair-pay-icon' });
    icon.innerHTML = symbolSvg(prize.symbol);
    const pays = trioPrize(prize.symbol, times);
    row.append(el('span', { class: 'fair-pay', 'aria-label': `3 ${SYMBOL_NAMES[prize.symbol]} : ${pays}` }, icon, el('span', { text: pays.toLocaleString('fr-FR') })));
  }
  return row;
}

/** Silver foil (gold for a golden ticket), a frame and a mark on each cell, so its places show before scratching. */
function paintFoil(ctx: CanvasRenderingContext2D, width: number, height: number, rects: CellRect[], ticket: Ticket): void {
  const sheen = ctx.createLinearGradient(0, 0, width, height);
  const stops = ticket.golden ? ['#ffe9a3', '#e0a82e', '#f7d36b', '#c98f1c'] : ['#dcdce6', '#a7a7b8', '#c3c3d2', '#9d9db0'];
  sheen.addColorStop(0, stops[0]);
  sheen.addColorStop(0.45, stops[1]);
  sheen.addColorStop(0.55, stops[2]);
  sheen.addColorStop(1, stops[3]);
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);
  // A fine grain, so the foil does not look flat.
  for (let i = 0; i < (width * height) / 60; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgb(255 255 255 / 0.18)' : 'rgb(60 60 80 / 0.1)';
    ctx.fillRect(Math.random() * width, Math.random() * height, 1.5, 1.5);
  }
  ctx.lineWidth = 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    const x = r.x * width;
    const y = r.y * height;
    const w = r.w * width;
    const h = r.h * height;
    ctx.strokeStyle = 'rgb(255 255 255 / 0.55)';
    ctx.beginPath();
    ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 9);
    ctx.stroke();
    ctx.font = `900 ${Math.round(Math.min(w, h) * 0.32)}px system-ui, sans-serif`;
    ctx.fillStyle = ticket.golden ? 'rgb(120 70 0 / 0.4)' : 'rgb(90 90 115 / 0.35)';
    ctx.fillText(foilMark(ticket, i), x + w / 2, y + h / 2 + 1);
  }
}

function foilMark(ticket: Ticket, cell: number): string {
  const draw = ticket.draw;
  if (draw.kind === 'mult' && cell === draw.lots.length) return '× ?';
  if (draw.kind === 'train') return String(cell + 1);
  return '?';
}
