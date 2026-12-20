import { darken, lighten } from '../color';
import { el } from '../dom';
import { NECK_Y, SPECIES_HEIGHT, SPRITE_WIDTH, findItem, speciesOf, type ColorItem, type WornItem } from './catalog';
import type { Look } from './companionSave';

/** Room above the species for the tallest hats. */
const HEADROOM = 2;
export const SPRITE_HEIGHT = SPECIES_HEIGHT + HEADROOM;

/** How far the belly moves towards white when the coat does not say. */
const BELLY_LIGHT = 0.55;

const FACE_COLORS: Record<string, string> = {
  i: '#f7a6c1',
  c: '#ff9fb8',
  n: '#5a3a48',
  e: '#2e2236',
  w: '#ffffff',
  k: '#3b2a3f',
  y: '#f6c45a',
  p: '#ff9ec7',
  g: '#ef6f9c',
  f: '#ffa53d',
  r: '#e8453c',
};

/** The companion on a pixel canvas, scaled up by CSS (`image-rendering: pixelated`). */
export function companionCanvas(look: Look, height: number): HTMLCanvasElement {
  const canvas = el('canvas', { class: 'companion-canvas' });
  canvas.width = SPRITE_WIDTH;
  canvas.height = SPRITE_HEIGHT;
  canvas.style.height = `${height}px`;
  canvas.style.width = `${Math.round((height * SPRITE_WIDTH) / SPRITE_HEIGHT)}px`;
  drawCompanion(canvas.getContext('2d')!, look);
  return canvas;
}

/** A square card: the companion on its background; a moving background gets its motion class (companion.css). */
export function companionPortrait(look: Look, size: number): HTMLElement {
  const portrait = el('div', { class: 'companion-portrait' }, companionCanvas(look, Math.round(size * 0.86)));
  portrait.style.width = portrait.style.height = `${size}px`;
  const background = findItem(look.background);
  if (background?.slot === 'background') {
    portrait.style.background = background.css;
    if (background.motion) portrait.classList.add('has-motion', `motion-${background.motion}`);
  }
  return portrait;
}

function drawCompanion(context: CanvasRenderingContext2D, look: Look): void {
  const species = speciesOf(look.species);
  const item = findItem(look.color);
  const coat = item?.slot === 'color' ? item : undefined;
  const bands = coat ? (coat.bands ?? [coat.color]) : [species.color];
  const top = species.pixels.findIndex((row) => /[^.]/.test(row));
  const height = species.pixels.length - top;
  species.pixels.forEach((row, y) => {
    const base = bands[Math.max(0, Math.floor(((y - top) * bands.length) / height))];
    [...row].forEach((char, x) => {
      const color = char === 'o' || char === 'b' || char === 'l' ? coatColor(char, base, coat, x, y) : FACE_COLORS[char];
      if (!color) return;
      context.fillStyle = color;
      context.fillRect(x, HEADROOM + y, 1, 1);
    });
  });

  const worn = (id: string | null) => {
    const item = findItem(id);
    return item && (item.slot === 'hat' || item.slot === 'glasses' || item.slot === 'neck') ? (item as WornItem) : undefined;
  };
  const neck = worn(look.neck);
  if (neck) paint(context, neck.pixels, neck.colors, centred(neck), NECK_Y + HEADROOM - (neck.lift ?? 0));
  const glasses = worn(look.glasses);
  if (glasses) paint(context, glasses.pixels, glasses.colors, 2, species.eyeY - 1 + HEADROOM - (glasses.lift ?? 0));
  const hat = worn(look.hat);
  if (hat) paint(context, hat.pixels, hat.colors, centred(hat), species.hatY + HEADROOM - (hat.pixels.length - 1));
}

/** Outline, body or belly at one pixel: the band's colour, under the pattern's mark if there is one. */
function coatColor(char: string, base: string, coat: ColorItem | undefined, x: number, y: number): string {
  if (char === 'o') return darken(base, 0.5);
  const tile = coat?.pattern?.tile;
  const mark = tile ? coat.pattern!.colors[tile[y % tile.length][x % tile[0].length]] : undefined;
  const body = mark ?? base;
  return char === 'b' ? body : lighten(body, coat?.belly ?? BELLY_LIGHT);
}

function centred(item: WornItem): number {
  return Math.floor((SPRITE_WIDTH - item.pixels[0].length) / 2);
}

function paint(context: CanvasRenderingContext2D, pixels: string[], colors: Record<string, string>, left: number, top: number): void {
  pixels.forEach((row, y) => {
    [...row].forEach((char, x) => {
      const color = colors[char];
      if (!color) return;
      context.fillStyle = color;
      context.fillRect(left + x, top + y, 1, 1);
    });
  });
}
