import { el } from '../../../dom';
import type { ItemId } from '../data/items';
import type { Recipe } from '../data/machines';
import { FIRST_ROOM } from '../data/rooms';
import { isMachine, type Piece } from '../logic/layout';
import { drawCrossing, drawHatch, drawItem, drawMachine, drawSplitterBase, drawSplitterDome } from './pieceArt';

/** A small canvas whose unit is one cell. */
function icon(size: number, cells: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = el('canvas', { class: 'factory-icon', 'aria-hidden': 'true' });
  const pixels = Math.round(size * Math.min(window.devicePixelRatio || 1, 3));
  canvas.width = canvas.height = pixels;
  canvas.style.width = canvas.style.height = `${size}px`;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(pixels / cells, pixels / cells);
  draw(ctx);
  return canvas;
}

export function itemIcon(item: ItemId, size = 24): HTMLCanvasElement {
  return icon(size, 1, (ctx) => drawItem(ctx, item, 0.5, 0.5, 0.88));
}

export function pieceIcon(piece: Piece, size = 38): HTMLCanvasElement {
  const at = { ...piece, x: 0, y: 0, dir: 1 as const };
  return icon(size, isMachine(piece.type) ? 2.35 : 1.5, (ctx) => {
    if (isMachine(piece.type)) {
      ctx.translate(0, 0.12);
      drawMachine(ctx, at, { kind: 'active' }, 0, 1.2);
      return;
    }
    ctx.translate(0.25, 0.25);
    if (piece.type === 'crossing') drawCrossing(ctx, at, 0.25);
    else if (piece.type === 'splitter') {
      drawSplitterBase(ctx, at, 0.25);
      drawSplitterDome(ctx, at);
    } else drawHatch(ctx, FIRST_ROOM, at);
  });
}

/** What a recipe takes and gives, in pictures: "2 ▭ → 1 ▣". Counts are left out when `counts` is false. */
export function recipeStrip(recipe: Recipe, size: number, counts = true): HTMLElement {
  const part = (item: ItemId, count: number): HTMLElement => el('span', { class: 'factory-recipe-part' }, ...(counts && count > 1 ? [String(count)] : []), itemIcon(item, size));
  const inputs = Object.entries(recipe.inputs) as [ItemId, number][];
  return el('span', { class: 'factory-recipe' }, ...inputs.map(([item, count]) => part(item, count)), el('span', { class: 'factory-recipe-arrow', text: '→' }), part(recipe.output, recipe.outputCount));
}

/** A rate per minute with its sign: "+7,5", "-15". */
export function signedRate(value: number): string {
  return `${value > 0 ? '+' : ''}${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}`;
}

/** "1 250". */
export function number(value: number): string {
  return Math.floor(value).toLocaleString('fr-FR');
}

/** Credits in a sentence that can only be text, such as a toast. */
export function credits(value: number): string {
  return `${number(value)} crédit${value >= 2 ? 's' : ''}`;
}

const CREDIT_ICON = '<svg class="factory-credit-icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l7.4 4.25v8.5L10 18.5l-7.4-4.25v-8.5z" fill="#f5b93a" stroke="#a86a12" stroke-width="1.4" stroke-linejoin="round"/><path d="M10 4.6l4.7 2.7v5.4L10 15.4l-4.7-2.7V7.3z" fill="#ffd96b"/><path d="M10 6.6l.95 2.45 2.45.95-2.45.95L10 13.4l-.95-2.45L6.6 10l2.45-.95z" fill="#fff6cf"/></svg>';

/** "1 250" and the coin of the ship: what buttons and the purse show. */
export function creditsTag(value: number, sign = ''): HTMLElement {
  const tag = el('span', { class: 'factory-credits-tag' }, `${sign}${number(value)}`);
  tag.insertAdjacentHTML('beforeend', CREDIT_ICON);
  tag.setAttribute('aria-label', `${sign}${credits(value)}`);
  return tag;
}

export function setText(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}
