import { SCREW_RADIUS, type Plate } from './screwsLogic';

// -----------------------------------------------
// VIS À VIS: ART
// -----------------------------------------------

/** Screw heads: face and edge. */
export const SCREW_COLORS: readonly { face: string; edge: string; name: string }[] = [
  { face: '#ef5a6f', edge: '#a92e46', name: 'rouge' },
  { face: '#4a90e2', edge: '#285fa3', name: 'bleue' },
  { face: '#f6c343', edge: '#b38213', name: 'jaune' },
  { face: '#4fbf83', edge: '#2a8352', name: 'verte' },
  { face: '#a77bdb', edge: '#704aa5', name: 'violette' },
  { face: '#f59a4a', edge: '#b9621b', name: 'orange' },
  { face: '#ff8fc8', edge: '#c3488a', name: 'rose' },
  { face: '#40c4c4', edge: '#1f8686', name: 'turquoise' },
];

/** See-through plates, like coloured acrylic. */
const PLATE_TINTS: readonly { fill: string; edge: string }[] = [
  { fill: '#f7d9a8', edge: '#c99a5b' },
  { fill: '#bfe3f7', edge: '#6fa9cc' },
  { fill: '#cdeccf', edge: '#7bb782' },
  { fill: '#f9cfe0', edge: '#d67fa3' },
  { fill: '#e3d4f7', edge: '#9a7fc9' },
  { fill: '#fde7a3', edge: '#d4ab3c' },
  { fill: '#ffd6c4', edge: '#d98a6a' },
  { fill: '#c9eee8', edge: '#5fb3a6' },
];

export function plateTint(plate: Plate): { fill: string; edge: string } {
  return PLATE_TINTS[plate.tint % PLATE_TINTS.length];
}

/** A light version of a colour, for box bodies. */
export function lighter(hex: string, amount: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.round(((n >> shift) & 255) + (255 - ((n >> shift) & 255)) * amount);
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

/** The plate's outline in its own frame, centred on 0. */
export function plateShape(plate: Plate): string {
  const { fill, edge } = plateTint(plate);
  const paint = `fill="${fill}" fill-opacity=".82" stroke="${edge}" stroke-width="2.5"`;
  const shine = `fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"`;
  if (plate.shape === 'round') {
    const r = plate.w / 2;
    return `<circle r="${r}" ${paint} /><circle r="${r - 6}" ${shine} />`;
  }
  const rx = plate.shape === 'bar' ? plate.h / 2 : 14;
  return `<rect x="${-plate.w / 2}" y="${-plate.h / 2}" width="${plate.w}" height="${plate.h}" rx="${rx}" ${paint} />
    <rect x="${-plate.w / 2 + 5}" y="${-plate.h / 2 + 5}" width="${plate.w - 10}" height="${plate.h - 10}" rx="${Math.max(4, rx - 5)}" ${shine} />`;
}

/** A screw head centred on 0: the shadow stays still, the head turns. */
export function screwHead(color: number): { shadow: string; head: string; shine: string } {
  const { face, edge } = SCREW_COLORS[color % SCREW_COLORS.length];
  const r = SCREW_RADIUS;
  return {
    shadow: `<circle r="${r + 0.5}" cy="2.5" fill="rgb(60 30 50 / .22)" />`,
    head: `<circle r="${r}" fill="${face}" stroke="${edge}" stroke-width="2" /><path d="M-5 0H5M0 -5V5" stroke="${edge}" stroke-width="3" stroke-linecap="round" />`,
    shine: `<path d="M-6.5 -3.5 A7.5 7.5 0 0 1 3 -7" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round" />`,
  };
}

/** Home and menu icon: a plate held by two screws. */
export function screwsIcon(): string {
  const red = screwHead(0);
  const blue = screwHead(1);
  return `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <rect x="1" y="1" width="58" height="58" rx="14" fill="#f4e2ea" />
    <rect x="8" y="22" width="44" height="18" rx="9" transform="rotate(-18 30 31)" fill="#bfe3f7" fill-opacity=".9" stroke="#6fa9cc" stroke-width="2.4" />
    <g transform="translate(16 36) scale(.78)">${red.head}</g>
    <g transform="translate(44 26) scale(.78)">${blue.head}</g>
  </svg>`;
}
