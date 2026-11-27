// -----------------------------------------------
// ARCHIPEL: ART
// -----------------------------------------------

export const SEA = '#bfe7f6';
export const SAND = '#fbe7bf';
export const SAND_EDGE = '#d4a764';
export const GRASS = '#cdeec0';
export const GRASS_EDGE = '#5fae5a';
export const WOOD = '#d9a56c';
export const WOOD_DARK = '#8d5a2f';
export const WRONG = '#e2506a';

/** Little white waves on the sea, as an SVG pattern. */
export function wavesPattern(id: string): string {
  return `<pattern id="${id}" width="46" height="26" patternUnits="userSpaceOnUse">
    <path d="M4 14 q5 -5 10 0 t10 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round" />
    <path d="M27 3 q4 -4 8 0" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.4" stroke-linecap="round" />
  </pattern>`;
}

/** Home and menu icon: two islands and a double bridge over the sea. */
export function islandsIcon(): string {
  return `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <rect x="1" y="1" width="58" height="58" rx="14" fill="${SEA}" />
    <path d="M8 46 q4 -4 8 0 t8 0 M36 14 q3 -3 6 0 t6 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7" />
    <g stroke="${WOOD_DARK}" stroke-width="5"><line x1="17" y1="25" x2="43" y2="25" /><line x1="17" y1="35" x2="43" y2="35" /></g>
    <g stroke="${WOOD}" stroke-width="3.4" stroke-dasharray="2.6 1.6"><line x1="17" y1="25" x2="43" y2="25" /><line x1="17" y1="35" x2="43" y2="35" /></g>
    <circle cx="15" cy="30" r="10" fill="${GRASS}" stroke="${GRASS_EDGE}" stroke-width="2.4" />
    <circle cx="45" cy="30" r="10" fill="${SAND}" stroke="${SAND_EDGE}" stroke-width="2.4" />
    <text x="15" y="34.5" text-anchor="middle" font-size="13" font-weight="800" fill="#2f6b34" font-family="system-ui, sans-serif">2</text>
    <text x="45" y="34.5" text-anchor="middle" font-size="13" font-weight="800" fill="#6a4a2a" font-family="system-ui, sans-serif">3</text>
  </svg>`;
}
