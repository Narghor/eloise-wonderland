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

/** "1 250". */
export function number(value: number): string {
  return Math.floor(value).toLocaleString('fr-FR');
}

export function credits(value: number): string {
  return `${number(value)} ◆`;
}

export function setText(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}
