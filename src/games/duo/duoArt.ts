import { el } from '../../dom';
import { ELOISE_PORTRAIT, LUNA_DEFS } from '../casino/luna/lunaArt';
import { companionCanvas } from '../../companion/companionArt';
import { loadCompanion, type Look } from '../../companion/companionSave';

// -----------------------------------------------
// DUO: THE TWO TOKENS
// -----------------------------------------------
// Two heads in rounds: Eloise's casino portrait on pink, the player's companion on blue.
// Each one is drawn once into an image; every cell then shows that same image as a CSS
// background (up to 144 cells, no drawing per cell).

let eloiseUrl: string | null = null;
let petUrl: { key: string; url: string } | null = null;

/** Eloise's portrait cropped on her head, with its gradients inside, as one SVG image. */
function eloiseImage(): string {
  if (eloiseUrl) return eloiseUrl;
  const defs = LUNA_DEFS.match(/<defs>[\s\S]*<\/defs>/)?.[0] ?? '';
  const svg = ELOISE_PORTRAIT.replace('<svg viewBox="0 0 100 100">', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="16 14 68 68">${defs}`).replace(
    'fill="#1b1350"/>',
    'fill="#ffd3e4" stroke="#e58fb2" stroke-width="5"/>',
  );
  eloiseUrl = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  return eloiseUrl;
}

/** The companion in its outfit of today, without its background, as one pixel image. */
function petImage(look: Look): string {
  const key = JSON.stringify(look);
  if (petUrl?.key === key) return petUrl.url;
  const canvas = companionCanvas(look, 10);
  const url = `url("${canvas.toDataURL('image/png')}")`;
  canvas.width = canvas.height = 0;
  petUrl = { key, url };
  return url;
}

/** The companion's name for the texts. */
export function petName(): string {
  return loadCompanion().name.trim() || 'ton compagnon';
}

/**
 * Sets the two images on an element as CSS variables: every token inside it uses them.
 * Read once per screen, so a new outfit shows up the next time the game opens.
 */
export function shareTokenImages(host: HTMLElement): void {
  host.style.setProperty('--duo-eloise', eloiseImage());
  host.style.setProperty('--duo-pet', petImage(loadCompanion().look));
}

/** One token: 0 Eloise, 1 the companion. Its size comes from the CSS (font-size = diameter). */
export function token(kind: 0 | 1, extraClass = ''): HTMLElement {
  return el('span', { class: `duo-token ${kind === 0 ? 'is-eloise' : 'is-pet'} ${extraClass}`.trim(), 'aria-hidden': 'true' });
}

/** Home and menu icon: the two heads side by side. */
export function duoIcon(): HTMLElement {
  const icon = el('span', { class: 'duo-icon', 'aria-hidden': 'true' }, token(0), token(1));
  shareTokenImages(icon);
  return icon;
}
