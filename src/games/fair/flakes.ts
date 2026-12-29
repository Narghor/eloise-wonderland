import { prefersReducedMotion } from '../casino/fx';

// -----------------------------------------------
// FOIL FLAKES: the bits of silver the scraper throws, on one canvas over the stage
// -----------------------------------------------
// The canvas draws only while flakes are in the air; a cap keeps a long stroke cheap on a phone.

const MAX_FLAKES = 90;
const GRAVITY = 0.28;

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  shade: number;
  gold: boolean;
}

export class Flakes {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private flakes: Flake[] = [];
  private frame = 0;
  private readonly quiet = prefersReducedMotion();
  /** Golden foil throws golden flakes. */
  gold = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  /** Throws a few flakes from a point of the screen; a longer stroke throws more. */
  spawn(clientX: number, clientY: number, length: number): void {
    if (!this.ctx || this.quiet) return;
    const box = this.canvas.getBoundingClientRect();
    this.fit(box);
    const count = Math.min(4, Math.ceil(length / 9));
    for (let i = 0; i < count && this.flakes.length < MAX_FLAKES; i++) {
      this.flakes.push({
        x: clientX - box.left + (Math.random() - 0.5) * 16,
        y: clientY - box.top + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 3.5,
        vy: -1 - Math.random() * 2.5,
        life: 1,
        size: 1.5 + Math.random() * 2.5,
        shade: 175 + Math.floor(Math.random() * 70),
        gold: this.gold,
      });
    }
    if (this.frame === 0) this.frame = requestAnimationFrame(this.step);
  }

  destroy(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.flakes = [];
  }

  private fit(box: DOMRect): void {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(box.width * ratio);
    const height = Math.round(box.height * ratio);
    if (this.canvas.width === width && this.canvas.height === height) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  private readonly step = (): void => {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const flake of this.flakes) {
      flake.vy += GRAVITY;
      flake.x += flake.vx;
      flake.y += flake.vy;
      flake.life -= 0.028;
      const alpha = Math.max(0, flake.life);
      const shade = flake.shade;
      ctx.fillStyle = flake.gold ? `rgb(255 ${shade - 20} 60 / ${alpha})` : `rgb(${shade} ${shade} ${shade + 10} / ${alpha})`;
      ctx.fillRect(flake.x, flake.y, flake.size, flake.size * 0.7);
    }
    this.flakes = this.flakes.filter((flake) => flake.life > 0);
    this.frame = this.flakes.length > 0 ? requestAnimationFrame(this.step) : 0;
  };
}
