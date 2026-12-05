type Props = { class?: string; text?: string; [attribute: string]: string | undefined };

/** Creates an element; `class` and `text` are shortcuts, every other prop becomes an attribute. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

export interface BackLink {
  href: string;
  label: string;
}

export const BACK_HOME: BackLink = { href: '#/', label: 'Jeux' };
export const BACK_GARDEN: BackLink = { href: '#/jardin', label: 'Jardin' };

/** Shared top bar: a back link, a title, and an optional element on the right. */
export function topBar(title: string, right?: HTMLElement, back: BackLink = BACK_HOME): HTMLElement {
  const left = el('a', { class: 'back-link', href: back.href }, `‹ ${back.label}`);
  const end = right ?? el('span');
  const heading = el('h1', { class: 'top-bar-title', text: title });
  const header = el('header', { class: 'top-bar' }, left, heading, end);
  // Both sides take the width of the wider one, so the title sits right in the middle (style.css). When that
  // squeezes the title onto two lines (a wide right side, a narrow phone), the sides shrink back to their own
  // width and the title gets all the room left.
  const sides = new ResizeObserver(() => {
    if (!header.isConnected) return sides.disconnect();
    const width = Math.max(left.getBoundingClientRect().width, end.getBoundingClientRect().width);
    header.style.setProperty('--top-bar-side', `${Math.ceil(width)}px`);
    const line = parseFloat(getComputedStyle(heading).lineHeight) || 22;
    if (heading.scrollHeight > line * 1.5) header.style.removeProperty('--top-bar-side');
  });
  sides.observe(header);
  sides.observe(left);
  sides.observe(end);
  return header;
}

/**
 * Gives a canvas's pixels back right away. Safari (and every browser on iPhone) frees them late and
 * stops drawing anything past its canvas memory cap: call it on the big canvases a screen drops.
 */
export function freeCanvas(...canvases: HTMLCanvasElement[]): void {
  for (const canvas of canvases) canvas.width = canvas.height = 0;
}
