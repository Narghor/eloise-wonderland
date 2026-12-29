import { el } from '../../dom';

// -----------------------------------------------
// THE TUTORIAL'S BUBBLE: one element lit, the rest dimmed, a short sentence
// -----------------------------------------------
// A ring of shadow around the element dims the rest of the screen without blocking it: touching the element does
// what it always does (and closes the bubble), "Compris" closes it too. The screen closes it when it changes.

export interface CoachStep {
  target: HTMLElement;
  text: string;
  /** Trusted inline SVG shown beside the text (the pickpocket, for instance). */
  image?: string;
}

export class Coach {
  private overlay: HTMLElement | null = null;
  private target: HTMLElement | null = null;
  private onDone: (() => void) | null = null;
  private frame = 0;

  /** True while a bubble is shown. */
  get open(): boolean {
    return this.overlay !== null;
  }

  show(step: CoachStep, onDone: () => void): void {
    this.close();
    const { target } = step;
    this.target = target;
    this.onDone = onDone;
    target.scrollIntoView({ block: 'center' });
    const ring = el('div', { class: 'fair-coach-ring' });
    const ok = el('button', { class: 'fair-coach-ok', type: 'button', text: 'Compris' });
    const body = el('div', { class: 'fair-coach-text' }, step.text);
    const bubble = el('div', { class: 'fair-coach-bubble', role: 'dialog' });
    if (step.image) {
      const picture = el('span', { class: 'fair-coach-image', 'aria-hidden': 'true' });
      picture.innerHTML = step.image;
      bubble.append(picture);
    }
    bubble.append(body, ok);
    this.overlay = el('div', { class: 'fair-coach' }, ring, bubble);
    document.body.append(this.overlay);
    ok.addEventListener('click', () => this.finish());
    target.addEventListener('pointerdown', this.onTargetTouched, { once: true });
    // Placed after the scroll has settled, then kept on the element while the page moves.
    const place = (): void => {
      if (!this.overlay || !target.isConnected) return this.close();
      const box = target.getBoundingClientRect();
      const pad = 6;
      ring.style.left = `${box.left - pad}px`;
      ring.style.top = `${box.top - pad}px`;
      ring.style.width = `${box.width + pad * 2}px`;
      ring.style.height = `${box.height + pad * 2}px`;
      const below = box.top + box.height / 2 < window.innerHeight / 2;
      bubble.classList.toggle('is-below', below);
      bubble.style.top = below ? `${box.bottom + 14}px` : '';
      bubble.style.bottom = below ? '' : `${window.innerHeight - box.top + 14}px`;
      this.frame = requestAnimationFrame(place);
    };
    this.frame = requestAnimationFrame(place);
  }

  /** Closes the bubble without counting the step as read (the screen changed). */
  close(): void {
    cancelAnimationFrame(this.frame);
    this.target?.removeEventListener('pointerdown', this.onTargetTouched);
    this.overlay?.remove();
    this.overlay = null;
    this.target = null;
    this.onDone = null;
  }

  private readonly onTargetTouched = (): void => this.finish();

  /** The step was read: closes it and remembers it. */
  private finish(): void {
    const done = this.onDone;
    this.close();
    done?.();
  }
}
