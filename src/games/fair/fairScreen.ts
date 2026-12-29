import './fair.css';
import { el, topBar } from '../../dom';
import { burst, countUp, muteButton, rain, shake } from '../casino/fx';
import { CURRENCY, SCRATCH, TRIO, type SymbolId } from './config';
import { drawTrio, lastCellDecides, placeSymbol, type TrioTicket } from './logic/trio';
import { ScratchCover } from './scratch';
import { Flakes } from './flakes';
import { SYMBOL_NAMES, symbolSvg } from './symbols';
import { playCellPop, playHeartbeat, playNoWin, playWin, scratchNoise, stopScratchNoise, wakeSound } from './sound';

// -----------------------------------------------
// THE FAIR, STEP 1: one ticket to scratch, again and again, without money or progress
// -----------------------------------------------

const GAME_TITLE = 'Gratte-Manège';
const BULB_COUNT = 13;

export function renderFair(root: HTMLElement): () => void {
  const result = el('p', { class: 'fair-result', 'aria-live': 'polite' }, 'Gratte le ticket avec ton doigt !');
  const nextButton = el('button', { class: 'fair-button', type: 'button', text: 'Un autre ticket' });
  const ticketSlot = el('div', { class: 'fair-ticket-slot' });
  const flakesCanvas = el('canvas', { class: 'fair-flakes', 'aria-hidden': 'true' });
  const stage = el('div', { class: 'fair-stage' }, ticketSlot, flakesCanvas);
  const screen = el(
    'div',
    { class: 'fair' },
    topBar(GAME_TITLE, muteButton()),
    garland(),
    stage,
    result,
    el('div', { class: 'fair-actions' }, nextButton),
  );
  root.append(screen);

  // The phone's real inner height: 100dvh is not trusted in an installed app (see the Scotty notes).
  const fitHeight = (): void => screen.style.setProperty('--fair-height', `${window.innerHeight}px`);
  fitHeight();
  window.addEventListener('resize', fitHeight);

  const flakes = new Flakes(flakesCanvas);
  let ticket: TicketView | null = null;
  const dealTicket = (): void => {
    ticket?.destroy();
    nextButton.classList.remove('is-ready');
    result.replaceChildren('Gratte le ticket avec ton doigt !');
    ticket = new TicketView(drawTrio(Math.random), {
      flakes,
      result,
      stage,
      onDone: () => nextButton.classList.add('is-ready'),
    });
    ticketSlot.replaceChildren(ticket.card);
  };
  nextButton.addEventListener('click', () => {
    wakeSound();
    dealTicket();
  });
  dealTicket();

  return () => {
    ticket?.destroy();
    flakes.destroy();
    stopScratchNoise();
    window.removeEventListener('resize', fitHeight);
  };
}

/** A string of bulbs sagging across the top of the screen. */
function garland(): HTMLElement {
  const row = el('div', { class: 'fair-garland', 'aria-hidden': 'true' });
  for (let i = 0; i < BULB_COUNT; i++) {
    const t = i / (BULB_COUNT - 1);
    const sag = 4 * t * (1 - t);
    const bulb = el('span', { class: `fair-bulb is-color-${i % 4}` });
    bulb.style.setProperty('--sag', String(sag));
    bulb.style.animationDelay = `${(i % 5) * 0.37}s`;
    row.append(bulb);
  }
  return row;
}

interface TicketHost {
  flakes: Flakes;
  result: HTMLElement;
  stage: HTMLElement;
  onDone: () => void;
}

class TicketView {
  readonly card: HTMLElement;
  private readonly ticket: TrioTicket;
  private readonly host: TicketHost;
  private readonly cells: HTMLElement[] = [];
  private readonly halos: HTMLElement[] = [];
  private readonly placed: (SymbolId | null)[];
  private readonly scratch: ScratchCover;
  private lastTouched = -1;
  /** True once the last cell left decides the ticket (a pair is already showing). */
  private decisive = false;
  private openedCount = 0;
  private finished = false;
  private readonly timers: number[] = [];
  private stopCount: (() => void) | null = null;

  constructor(ticket: TrioTicket, host: TicketHost) {
    this.ticket = ticket;
    this.host = host;
    const cellCount = TRIO.cols * TRIO.rows;
    this.placed = new Array(cellCount).fill(null);

    const cellLayer = el('div', { class: 'fair-cells' });
    const haloLayer = el('div', { class: 'fair-halos', 'aria-hidden': 'true' });
    for (let i = 0; i < cellCount; i++) {
      const cell = el('div', { class: 'fair-cell' });
      this.cells.push(cell);
      cellLayer.append(cell);
      const halo = el('div', { class: 'fair-halo' });
      this.halos.push(halo);
      haloLayer.append(halo);
    }
    const canvas = el('canvas', { class: 'fair-cover', 'aria-label': 'Zone à gratter' });
    this.card = el(
      'div',
      { class: 'fair-ticket' },
      el('div', { class: 'fair-ticket-title', text: 'Le Trio des Lampions' }),
      el('div', { class: 'fair-ticket-rule', text: 'Trois symboles pareils : tu gagnes leur lot' }),
      el('div', { class: 'fair-play' }, cellLayer, canvas, haloLayer),
      paytable(),
    );

    this.scratch = new ScratchCover({
      canvas,
      cols: TRIO.cols,
      rows: TRIO.rows,
      revealShare: SCRATCH.revealShare,
      brushRadius: SCRATCH.brushRadius,
      paintFoil,
      onCellTouched: (cell) => this.onTouched(cell),
      onCellOpened: (cell) => this.onOpened(cell),
      fadeFrames: (cell) => (cell === this.lastTouched && this.decisive ? SCRATCH.decisiveFadeFrames : SCRATCH.fadeFrames),
      onStroke: (x, y, length) => {
        host.flakes.spawn(x, y, length);
        scratchNoise(length);
      },
      onStrokeEnd: stopScratchNoise,
    });
  }

  destroy(): void {
    this.scratch.destroy();
    this.stopCount?.();
    for (const timer of this.timers) window.clearTimeout(timer);
  }

  private onTouched(cell: number): void {
    const symbol = placeSymbol(this.ticket, this.placed, Math.random);
    this.placed[cell] = symbol;
    this.cells[cell].innerHTML = symbolSvg(symbol);
    this.cells[cell].setAttribute('aria-label', SYMBOL_NAMES[symbol]);
    this.lastTouched = cell;
    const untouched = this.placed.indexOf(null);
    const onlyOneLeft = untouched >= 0 && this.placed.indexOf(null, untouched + 1) < 0;
    if (onlyOneLeft && lastCellDecides(this.ticket, this.placed)) {
      this.decisive = true;
      this.halos[untouched].classList.add('is-decisive');
      playHeartbeat();
      navigator.vibrate?.([20, 120, 20]);
    }
    if (untouched < 0) {
      for (const halo of this.halos) halo.classList.remove('is-decisive');
    }
  }

  private onOpened(cell: number): void {
    this.openedCount++;
    playCellPop(this.openedCount);
    navigator.vibrate?.(8);
    if (this.openedCount < this.placed.length) return;
    // Wait for the foil of the last cell to finish fading before telling the outcome.
    const frames = cell === this.lastTouched && this.decisive ? SCRATCH.decisiveFadeFrames : SCRATCH.fadeFrames;
    this.timers.push(window.setTimeout(() => this.finish(), frames * 17 + 120));
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    const { winner, payout } = this.ticket;
    const result = this.host.result;
    if (winner === null) {
      result.replaceChildren('Pas de trio cette fois…');
      playNoWin();
      this.host.onDone();
      return;
    }
    for (let i = 0; i < this.placed.length; i++) {
      if (this.placed[i] === winner) this.cells[i].classList.add('is-win');
    }
    const amount = el('b', { text: '+0' });
    result.replaceChildren(amount, `${CURRENCY} !`);
    const format = (n: number): string => `+${n.toLocaleString('fr-FR')}`;
    if (payout >= TRIO.bigWin) {
      playWin(2);
      shake(this.card, 2);
      rain(this.host.stage, 26, 'confetti');
      burst(this.card, 34, 'confetti');
      navigator.vibrate?.([60, 60, 60, 60, 240]);
      this.card.append(el('div', { class: 'fair-stamp' }, el('span', { text: 'GROS LOT !' })));
      this.stopCount = countUp(amount, payout, 1400, format);
    } else {
      const tier = payout >= TRIO.goodWin ? 1 : 0;
      playWin(tier);
      burst(this.card, tier === 1 ? 22 : 12, 'confetti');
      navigator.vibrate?.(tier === 1 ? [40, 50, 90] : [40]);
      this.stopCount = countUp(amount, payout, tier === 1 ? 700 : 400, format);
    }
    this.host.onDone();
  }
}

/** The ticket's foot: what three of each symbol pay. */
function paytable(): HTMLElement {
  const row = el('div', { class: 'fair-paytable' });
  for (const prize of TRIO.prizes) {
    const icon = el('span', { class: 'fair-pay-icon' });
    icon.innerHTML = symbolSvg(prize.symbol);
    row.append(el('span', { class: 'fair-pay', 'aria-label': `3 ${SYMBOL_NAMES[prize.symbol]} : ${prize.pays}` }, icon, el('span', { text: String(prize.pays) })));
  }
  return row;
}

/** Silver foil with a frame and a mark on each cell, so the nine places show before scratching. */
function paintFoil(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const sheen = ctx.createLinearGradient(0, 0, width, height);
  sheen.addColorStop(0, '#dcdce6');
  sheen.addColorStop(0.45, '#a7a7b8');
  sheen.addColorStop(0.55, '#c3c3d2');
  sheen.addColorStop(1, '#9d9db0');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);
  // A fine grain, so the foil does not look flat.
  for (let i = 0; i < (width * height) / 60; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgb(255 255 255 / 0.18)' : 'rgb(60 60 80 / 0.1)';
    ctx.fillRect(Math.random() * width, Math.random() * height, 1.5, 1.5);
  }
  const cellW = width / TRIO.cols;
  const cellH = height / TRIO.rows;
  ctx.lineWidth = 2;
  ctx.font = `900 ${Math.round(cellH * 0.32)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let row = 0; row < TRIO.rows; row++) {
    for (let col = 0; col < TRIO.cols; col++) {
      const x = col * cellW;
      const y = row * cellH;
      ctx.strokeStyle = 'rgb(255 255 255 / 0.55)';
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 6, cellW - 12, cellH - 12, 9);
      ctx.stroke();
      ctx.fillStyle = 'rgb(90 90 115 / 0.35)';
      ctx.fillText('?', x + cellW / 2, y + cellH / 2 + 1);
    }
  }
}
