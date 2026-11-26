// -----------------------------------------------
// PELOTES EMMÊLÉES: ART
// -----------------------------------------------

const OUTLINE = '#4a3550';

/** Colour sets: a level picks one, every ball takes a colour of it. */
export const PALETTES: readonly (readonly string[])[] = [
  ['#ff8fb1', '#ffc857', '#6cc4ff', '#b18cff', '#5fd3a4'],
  ['#ef7b5f', '#f6b04f', '#e9d16b', '#4fb5a5', '#c58fb0'],
  ['#5bc8e8', '#3d8fd6', '#ffafcc', '#cdb4ff', '#8ee0c8'],
  ['#ff9ec4', '#ff7b7b', '#ffd166', '#9be564', '#a0a7ff'],
  ['#c39bd3', '#f7a6c1', '#86c5ff', '#ffe08a', '#ffb38a'],
];

export function paletteOf(index: number): readonly string[] {
  return PALETTES[index % PALETTES.length];
}

/** A darker shade of a colour, for outlines and wraps. */
export function darker(hex: string, amount = 0.28): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.round(((n >> shift) & 255) * (1 - amount));
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

/** A ball of yarn of radius `r`, centred on 0; its face smiles once all its strands are free. */
export function ballSvg(r: number, color: string): string {
  const wrap = darker(color, 0.22);
  return `<circle class="yarn-ball-shadow" cx="${r * 0.12}" cy="${r * 0.28}" r="${r}" />
<circle r="${r}" fill="${color}" stroke="${darker(color, 0.4)}" stroke-width="${Math.max(1.5, r * 0.1)}"/>
<g fill="none" stroke="${wrap}" stroke-width="${Math.max(1, r * 0.08)}" stroke-linecap="round">
<path d="M${-r * 0.92} ${-r * 0.2} Q${-r * 0.1} ${-r * 0.95} ${r * 0.78} ${-r * 0.55}"/>
<path d="M${-r * 0.7} ${r * 0.68} Q${r * 0.2} ${r * 0.15} ${r * 0.86} ${r * 0.45}"/>
<path d="M${-r * 0.45} ${-r * 0.85} Q${-r * 0.95} ${r * 0.1} ${-r * 0.35} ${r * 0.88}"/>
</g>
<ellipse cx="${-r * 0.38}" cy="${-r * 0.45}" rx="${r * 0.22}" ry="${r * 0.13}" transform="rotate(-35 ${-r * 0.38} ${-r * 0.45})" fill="#fff" opacity=".55"/>
<g class="yarn-face">
<circle cx="${-r * 0.3}" cy="${-r * 0.02}" r="${r * 0.11}" fill="${OUTLINE}"/>
<circle cx="${r * 0.3}" cy="${-r * 0.02}" r="${r * 0.11}" fill="${OUTLINE}"/>
<ellipse cx="${-r * 0.52}" cy="${r * 0.2}" rx="${r * 0.13}" ry="${r * 0.08}" fill="#ff6f91" opacity=".55"/>
<ellipse cx="${r * 0.52}" cy="${r * 0.2}" rx="${r * 0.13}" ry="${r * 0.08}" fill="#ff6f91" opacity=".55"/>
<path class="yarn-smile" d="M${-r * 0.2} ${r * 0.2} Q0 ${r * 0.42} ${r * 0.2} ${r * 0.2}" fill="none" stroke="${OUTLINE}" stroke-width="${Math.max(1.2, r * 0.08)}" stroke-linecap="round"/>
<path class="yarn-worry" d="M${-r * 0.18} ${r * 0.34} Q0 ${r * 0.18} ${r * 0.18} ${r * 0.34}" fill="none" stroke="${OUTLINE}" stroke-width="${Math.max(1.2, r * 0.08)}" stroke-linecap="round"/>
</g>`;
}

/** The knitted blanket under the balls: rows of little stitches. */
export function blanketPattern(id: string): string {
  return `<pattern id="${id}" width="14" height="12" patternUnits="userSpaceOnUse">
<rect width="14" height="12" fill="#fbefe0"/>
<path d="M1 2 L7 9 L13 2" fill="none" stroke="#f0dcc4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</pattern>`;
}

/** Three balls joined by strands, for the menu card and the home tile. */
export function yarnIcon(): string {
  const ball = (x: number, y: number, r: number, color: string) => `<g transform="translate(${x} ${y})">${ballSvg(r, color)}</g>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
<path d="M26 64 L72 30 M26 64 L74 74 M72 30 L74 74" stroke="#4a3550" stroke-opacity=".25" stroke-width="9" stroke-linecap="round" fill="none"/>
<path d="M26 64 L72 30" stroke="#ff8fb1" stroke-width="6" stroke-linecap="round"/>
<path d="M26 64 L74 74" stroke="#6cc4ff" stroke-width="6" stroke-linecap="round"/>
<path d="M72 30 L74 74" stroke="#ffc857" stroke-width="6" stroke-linecap="round"/>
${ball(72, 30, 16, '#ffc857')}${ball(74, 74, 15, '#6cc4ff')}${ball(26, 64, 18, '#ff8fb1')}
</svg>`;
}
