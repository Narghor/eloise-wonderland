import { el } from '../../dom';
import { SWEEP } from './config';
import { playPile, scratchNoise, stopScratchNoise } from './sound';

// -----------------------------------------------
// THE BROOM: sweeping the confettis left on the ground into the bucket
// -----------------------------------------------
// Piles of confettis fall on the ground, far from the bucket; a pile follows the finger that pushes it and pays only
// once it falls into the bucket (SWEEP in config.ts). Tapping at random only makes the piles shiver.

interface Pile {
  x: number;
  y: number;
  node: HTMLElement;
  gone: boolean;
}

const PILE_COLORS = ['#ff6b6b', '#ffd166', '#5ee6c8', '#c79bff', '#ff9ecb', '#7fd1ff'];

export class SweepView {
  readonly element: HTMLElement;
  private readonly ground: HTMLElement;
  private readonly bucket: HTMLElement;
  private readonly onPile: () => void;
  private piles: Pile[] = [];
  private spawnTimer = 0;
  private pointerId: number | null = null;
  private last: { x: number; y: number } | null = null;
  private readonly timers: number[] = [];

  constructor(onPile: () => void) {
    this.onPile = onPile;
    this.bucket = el('div', { class: 'fair-bucket', 'aria-hidden': 'true' });
    this.ground = el('div', { class: 'fair-sweep', 'aria-label': 'Sol à balayer' }, this.bucket);
    this.element = this.ground;
    this.ground.addEventListener('pointerdown', this.onDown);
    this.ground.addEventListener('pointermove', this.onMove);
    this.ground.addEventListener('pointerup', this.onUp);
    this.ground.addEventListener('pointercancel', this.onUp);
    this.spawnTimer = window.setInterval(() => this.spawn(), SWEEP.spawnMs);
    // A few piles are already there when the broom comes out.
    for (let i = 0; i < 4; i++) this.timers.push(window.setTimeout(() => this.spawn(), 60 * i));
  }

  destroy(): void {
    window.clearInterval(this.spawnTimer);
    for (const timer of this.timers) window.clearTimeout(timer);
    stopScratchNoise();
  }

  /** A new pile somewhere on the ground, away from the bucket and the edges. */
  private spawn(): void {
    const width = this.ground.clientWidth;
    const height = this.ground.clientHeight;
    if (width === 0 || this.piles.filter((p) => !p.gone).length >= SWEEP.maxPiles) return;
    const r = SWEEP.pileRadius;
    // In the upper half of the ground: each pile has a way to go before the bucket.
    const x = r + Math.random() * (width - 2 * r);
    const y = r + Math.random() * (height * 0.45 - r);
    const node = el('span', { class: 'fair-pile', 'aria-hidden': 'true' });
    let dots = '';
    for (let i = 0; i < 16; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * r * 0.75;
      const color = PILE_COLORS[Math.floor(Math.random() * PILE_COLORS.length)];
      dots += `<i style="left:${50 + Math.cos(angle) * distance}%;top:${50 + Math.sin(angle) * distance}%;background:${color};transform:rotate(${Math.round(Math.random() * 180)}deg)"></i>`;
    }
    node.innerHTML = dots;
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    this.ground.append(node);
    this.piles.push({ x, y, node, gone: false });
  }

  private readonly onDown = (event: PointerEvent): void => {
    if (this.pointerId !== null) return;
    event.preventDefault();
    this.pointerId = event.pointerId;
    this.ground.setPointerCapture(event.pointerId);
    this.last = this.toGround(event);
  };

  private readonly onMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId || !this.last) return;
    const point = this.toGround(event);
    const length = Math.hypot(point.x - this.last.x, point.y - this.last.y);
    if (length > 0) scratchNoise(length * 0.6);
    const width = this.ground.clientWidth;
    const height = this.ground.clientHeight;
    const mouth = this.bucketMouth();
    for (const pile of this.piles) {
      // Pushed from behind: the pile under the finger moves the way the finger goes, and stays on the ground.
      if (pile.gone || Math.hypot(this.last.x - pile.x, this.last.y - pile.y) > SWEEP.pileRadius) continue;
      pile.x = clamp(pile.x + (point.x - this.last.x) * SWEEP.push, 0, width);
      pile.y = clamp(pile.y + (point.y - this.last.y) * SWEEP.push, 0, height);
      pile.node.style.left = `${pile.x}px`;
      pile.node.style.top = `${pile.y}px`;
      if (Math.hypot(pile.x - mouth.x, pile.y - mouth.y) <= SWEEP.bucketRadius) this.collect(pile);
    }
    this.last = point;
  };

  private readonly onUp = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return;
    this.pointerId = null;
    this.last = null;
    stopScratchNoise();
  };

  /** The middle of the bucket's opening, where a pile falls in. */
  private bucketMouth(): { x: number; y: number } {
    return { x: this.bucket.offsetLeft + this.bucket.offsetWidth / 2, y: this.bucket.offsetTop + this.bucket.offsetHeight / 3 };
  }

  private toGround(event: PointerEvent): { x: number; y: number } {
    const box = this.ground.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  /** A pile swept far enough slides into the bucket and pays. */
  private collect(pile: Pile): void {
    pile.gone = true;
    const mouth = this.bucketMouth();
    pile.node.classList.add('is-gone');
    pile.node.style.left = `${mouth.x}px`;
    pile.node.style.top = `${mouth.y}px`;
    this.timers.push(window.setTimeout(() => pile.node.remove(), 400));
    this.piles = this.piles.filter((p) => !p.gone || p === pile);
    playPile();
    navigator.vibrate?.(6);
    this.bucket.classList.remove('is-filled');
    void this.bucket.offsetWidth;
    this.bucket.classList.add('is-filled');
    this.onPile();
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
