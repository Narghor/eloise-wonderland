// -----------------------------------------------
// LA RUCHE: ART
// -----------------------------------------------

/** Tile colours: top face and side. */
export const TILE_COLORS: readonly { top: string; side: string }[] = [
  { top: '#ff8a8a', side: '#cf5959' },
  { top: '#6fd3a6', side: '#3a9d72' },
  { top: '#6db8f2', side: '#3d84bd' },
  { top: '#ffd45e', side: '#cc9f25' },
  { top: '#b99af0', side: '#8467bf' },
  { top: '#ffae6b', side: '#cc7a39' },
  { top: '#ff9ccf', side: '#cc6399' },
  { top: '#b8e35a', side: '#7fa82c' },
  { top: '#6f7ee8', side: '#4350b0' },
  { top: '#b48a68', side: '#7f5b3f' },
  // Colours 11 to 14 come only as the hive goes on (a new one every 40 piles).
  { top: '#4fd6d0', side: '#24a19b' },
  { top: '#d8455c', side: '#9e2639' },
  { top: '#a3adbd', side: '#6f7a8c' },
  { top: '#3f8f5a', side: '#25603a' },
];

export const CELL_RIM = '#ecc35a';
export const CELL_FACE = '#fbe1a0';
export const CELL_HEART = '#f8d98a';
export const CELL_LIT = '#fff3c9';

/** Home and menu icon: a small pile of hexagonal tiles on a honeycomb. */
export function hiveIcon(): string {
  const hex = (cx: number, cy: number, r: number) =>
    Array.from({ length: 6 }, (_, k) => {
      const a = (Math.PI / 180) * (60 * k - 90);
      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a) * 0.86).toFixed(1)}`;
    }).join(' ');
  const tile = (cy: number, top: string, side: string) => `<polygon points="${hex(30, cy + 2.6, 15)}" fill="${side}" /><polygon points="${hex(30, cy, 15)}" fill="${top}" stroke="rgba(255,255,255,.5)" />`;
  return `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
    <rect x="1" y="1" width="58" height="58" rx="14" fill="#fff1cf" />
    <polygon points="${hex(14, 46, 10)}" fill="${CELL_FACE}" stroke="${CELL_RIM}" stroke-width="2" />
    <polygon points="${hex(46, 46, 10)}" fill="${CELL_FACE}" stroke="${CELL_RIM}" stroke-width="2" />
    <polygon points="${hex(30, 42, 17)}" fill="${CELL_FACE}" stroke="${CELL_RIM}" stroke-width="2" />
    ${tile(40, TILE_COLORS[2].top, TILE_COLORS[2].side)}
    ${tile(35, TILE_COLORS[2].top, TILE_COLORS[2].side)}
    ${tile(30, TILE_COLORS[0].top, TILE_COLORS[0].side)}
    ${tile(25, TILE_COLORS[0].top, TILE_COLORS[0].side)}
    ${tile(20, TILE_COLORS[0].top, TILE_COLORS[0].side)}
  </svg>`;
}
