import { el } from './dom';

// -----------------------------------------------
// LOADING POPUP
// -----------------------------------------------
// A level that takes a while to make (a worker still looking for a good one, or a generator holding
// the page) says so in a small window over the screen, instead of a hint nobody sees. The window
// also keeps taps from piling up meanwhile. It closes by itself when the route changes, which is
// what starting the level does.

export interface LoadingOptions {
  /** The game's icon (SVG markup or an element), bobbing above the text. Without one: a spinner. */
  icon?: string | Node;
  /** Adds an "Annuler" button that closes the popup and calls this. */
  onCancel?: () => void;
  /** Shows at once, instead of after a short moment (so a quick wait does not flash it). */
  atOnce?: boolean;
}

/** After this long, a line says it is still coming. */
const LATER_MS = 4000;

/** The close of the popup on screen, if any: one at a time. */
let openClose: (() => void) | null = null;

/** Opens the popup; returns its close (harmless once already closed). */
export function showLoading(text: string, options: LoadingOptions = {}): () => void {
  openClose?.();
  const icon = el('div', { class: 'loading-icon', 'aria-hidden': 'true' });
  if (typeof options.icon === 'string') icon.innerHTML = options.icon;
  else if (options.icon) icon.append(options.icon);
  else icon.classList.add('is-spinner');
  const later = el('p', { class: 'loading-later', text: 'Encore un petit instant…' });
  const card = el(
    'div',
    { class: 'loading-card', role: 'status', 'aria-live': 'polite' },
    icon,
    el('p', { class: 'loading-text', text }),
    el('span', { class: 'loading-dots', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')),
    later,
  );
  const overlay = el('div', { class: `loading-overlay${options.atOnce ? ' is-at-once' : ''}` }, card);
  const timer = window.setTimeout(() => later.classList.add('is-shown'), LATER_MS);
  const close = () => {
    if (openClose !== close) return;
    openClose = null;
    window.clearTimeout(timer);
    window.removeEventListener('hashchange', close);
    overlay.remove();
  };
  const onCancel = options.onCancel;
  if (onCancel) {
    const cancel = el('button', { class: 'loading-cancel', type: 'button' }, 'Annuler');
    cancel.addEventListener('click', () => {
      close();
      onCancel();
    });
    card.append(cancel);
  }
  window.addEventListener('hashchange', close);
  document.body.append(overlay);
  openClose = close;
  return close;
}

/** Runs `work`, which holds the page for a while (a level made at once), once the popup is on screen. */
export function whileLoading(text: string, work: () => void, icon?: string | Node): void {
  // A popup already there (a wait for the worker that ran out) stays: no second one popping up.
  const close = openClose ?? showLoading(text, { icon, atOnce: true });
  // Two frames: the popup is painted before the page is held.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      try {
        work();
      } finally {
        close();
      }
    }),
  );
}
