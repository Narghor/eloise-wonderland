import type { SymbolId, UpgradeId } from './config';

// -----------------------------------------------
// THE TICKET SYMBOLS (trusted inline SVG, 48 x 48)
// -----------------------------------------------

const SVG: Record<SymbolId, string> = {
  balloon:
    '<path d="M24 4c-7.7 0-13 6.2-13 13.4C11 26 17.6 33 24 33s13-7 13-15.6C37 10.2 31.7 4 24 4z" fill="#e5484d"/>' +
    '<path d="M17 12c1.5-3 4-4.5 6.5-4.8" stroke="#ffb3b5" stroke-width="2.6" stroke-linecap="round" fill="none"/>' +
    '<path d="M21.5 35.5 24 32.5l2.5 3z" fill="#b8323a"/>' +
    '<path d="M24 36c-2 3 2 5 0 8" stroke="#6b5a70" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  lollipop:
    '<rect x="22.6" y="26" width="2.8" height="19" rx="1.4" fill="#d9c7a8"/>' +
    '<circle cx="24" cy="18" r="13" fill="#ff7eb6"/>' +
    '<path d="M22 18a2 2 0 1 1 4 0a4.5 4.5 0 1 1-9 0a7 7 0 1 1 14 0a9.5 9.5 0 1 1-19 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  lantern:
    '<path d="M24 3v5" stroke="#5b4a3a" stroke-width="1.6"/>' +
    '<rect x="18" y="7" width="12" height="4" rx="1.5" fill="#3d2f4a"/>' +
    '<ellipse cx="24" cy="24" rx="15" ry="13" fill="#ff8c2b"/>' +
    '<path d="M24 11c-5 4-5 22 0 26M24 11c5 4 5 22 0 26M24 11c-11 3-11 23 0 26M24 11c11 3 11 23 0 26" stroke="#d9611a" stroke-width="1.4" fill="none"/>' +
    '<ellipse cx="19" cy="19" rx="3" ry="4.5" fill="#ffd08a" opacity=".7"/>' +
    '<rect x="18" y="36" width="12" height="4" rx="1.5" fill="#3d2f4a"/>' +
    '<path d="M22 40v5M26 40v4M24 40v6" stroke="#e5484d" stroke-width="1.4" stroke-linecap="round"/>',
  tent:
    '<path d="M24 4v6" stroke="#5b4a3a" stroke-width="1.6"/>' +
    '<path d="M24 4l8 2.5-8 2.5z" fill="#3fb6a8"/>' +
    '<path d="M24 10 5 26h38z" fill="#e5484d"/>' +
    '<path d="M24 10 14 26h6zM24 10l4 16h6z" fill="#fff4dc"/>' +
    '<rect x="8" y="26" width="32" height="16" fill="#fff4dc"/>' +
    '<path d="M8 26h32v4H8z" fill="#ffc83d"/>' +
    '<path d="M13 30v12M19 30v12M29 30v12M35 30v12" stroke="#e5484d" stroke-width="3"/>' +
    '<path d="M20 42v-8a4 4 0 0 1 8 0v8z" fill="#3d2f4a"/>',
  crown:
    '<path d="M7 16l8 8 9-13 9 13 8-8-3 20H10z" fill="#ffc83d" stroke="#d48a0b" stroke-width="2" stroke-linejoin="round"/>' +
    '<rect x="10" y="36" width="28" height="5" rx="2" fill="#e09a12"/>' +
    '<circle cx="24" cy="28" r="3" fill="#e5484d"/>' +
    '<circle cx="16" cy="30" r="2.2" fill="#3fb6a8"/>' +
    '<circle cx="32" cy="30" r="2.2" fill="#3fb6a8"/>' +
    '<circle cx="7" cy="16" r="2.4" fill="#ffc83d"/>' +
    '<circle cx="24" cy="11" r="2.4" fill="#ffc83d"/>' +
    '<circle cx="41" cy="16" r="2.4" fill="#ffc83d"/>',
  star:
    '<path d="M24 4l5.9 12.5 13.6 1.7-10 9.4 2.6 13.5L24 34.4 11.9 41.1l2.6-13.5-10-9.4 13.6-1.7z" fill="#ffc83d" stroke="#e09a12" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M24 12l3 6.6" stroke="#fff3c4" stroke-width="2.4" stroke-linecap="round"/>',
};

export function symbolSvg(symbol: SymbolId): string {
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${SVG[symbol]}</svg>`;
}

/** The symbol's name, for screen readers. */
export const SYMBOL_NAMES: Record<SymbolId, string> = {
  balloon: 'ballon',
  lollipop: 'sucette',
  lantern: 'lampion',
  tent: 'chapiteau',
  crown: 'couronne',
  star: 'étoile',
};

/** The ghost of the ghost train. */
export const GHOST_SVG =
  '<svg viewBox="0 0 48 48" aria-hidden="true">' +
  '<path d="M10 42V21a14 14 0 0 1 28 0v21l-4.7-3.5L28.7 42 24 38.5 19.3 42l-4.6-3.5z" fill="#f4f1ff" stroke="#7b6aa8" stroke-width="2" stroke-linejoin="round"/>' +
  '<ellipse cx="19" cy="22" rx="2.6" ry="3.6" fill="#2d1b4e"/><ellipse cx="29" cy="22" rx="2.6" ry="3.6" fill="#2d1b4e"/>' +
  '<ellipse cx="24" cy="30" rx="3.4" ry="2.6" fill="#2d1b4e"/>' +
  '</svg>';

/** A little robot, for the fair and the shop. */
export const ROBOT_SVG =
  '<svg viewBox="0 0 48 48" aria-hidden="true">' +
  '<path d="M24 4v6" stroke="#9aa3b5" stroke-width="2"/><circle cx="24" cy="4" r="2.5" fill="#ff6b6b"/>' +
  '<rect x="11" y="10" width="26" height="18" rx="6" fill="#c9d3e6" stroke="#6d7891" stroke-width="2"/>' +
  '<circle cx="19" cy="19" r="3.2" fill="#5ee6c8"/><circle cx="29" cy="19" r="3.2" fill="#5ee6c8"/>' +
  '<rect x="14" y="30" width="20" height="12" rx="4" fill="#9aa3b5" stroke="#6d7891" stroke-width="2"/>' +
  '<path d="M14 34l-6 4M34 34l6-4" stroke="#6d7891" stroke-width="3" stroke-linecap="round"/>' +
  '<rect x="20" y="33" width="8" height="5" rx="1.5" fill="#ffd166"/>' +
  '</svg>';

/** One small drawing per season upgrade, for the shop (48 x 48). */
export const UPGRADE_ICONS: Record<UpgradeId, string> = {
  scraper:
    '<svg viewBox="0 0 48 48" aria-hidden="true">' +
    '<circle cx="24" cy="24" r="17" fill="#ffd166" stroke="#b7791f" stroke-width="3"/>' +
    '<circle cx="24" cy="24" r="11" fill="none" stroke="#e0a82e" stroke-width="2" stroke-dasharray="3 3"/>' +
    '<path d="M8 40l9-9" stroke="#c9d3e6" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M30 12l6 2-2 6" stroke="#fff3c4" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
    '</svg>',
  luck:
    '<svg viewBox="0 0 48 48" aria-hidden="true">' +
    '<circle cx="17" cy="17" r="8" fill="#5ecf7a"/><circle cx="31" cy="17" r="8" fill="#5ecf7a"/>' +
    '<circle cx="17" cy="31" r="8" fill="#5ecf7a"/><circle cx="31" cy="31" r="8" fill="#5ecf7a"/>' +
    '<circle cx="24" cy="24" r="4" fill="#2f9e52"/>' +
    '<path d="M27 27c4 6 8 9 13 10" stroke="#2f9e52" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '</svg>',
  gains:
    '<svg viewBox="0 0 48 48" aria-hidden="true">' +
    '<ellipse cx="18" cy="38" rx="11" ry="4" fill="#e0a82e"/><rect x="7" y="30" width="22" height="8" fill="#e0a82e"/>' +
    '<ellipse cx="18" cy="30" rx="11" ry="4" fill="#ffd166" stroke="#b7791f" stroke-width="1.5"/>' +
    '<ellipse cx="18" cy="24" rx="11" ry="4" fill="#ffd166" stroke="#b7791f" stroke-width="1.5"/>' +
    '<path d="M36 34V10M29 17l7-7 7 7" stroke="#5ee6c8" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>',
  robots: ROBOT_SVG,
};

/**
 * The pickpocket hidden in some tickets: dark and striped on purpose, so that the first bit of him that shows
 * under the foil stands out among the bright symbols of the fair.
 */
export const PICKPOCKET_SVG =
  '<svg viewBox="0 0 48 48" aria-hidden="true">' +
  '<path d="M9 44c1-9 7-14 15-14s14 5 15 14z" fill="#2b2238"/>' +
  '<path d="M19 31l5 7 5-7" fill="#e5484d"/>' +
  '<circle cx="24" cy="22" r="9.5" fill="#f2c9a0"/>' +
  '<rect x="13.5" y="18.5" width="21" height="6" rx="3" fill="#1b1424"/>' +
  '<circle cx="20" cy="21.5" r="1.6" fill="#fff"/><circle cx="28" cy="21.5" r="1.6" fill="#fff"/>' +
  '<path d="M20 27.5c2.5 1.6 5.5 1.6 8 0" stroke="#7a4a2a" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
  '<rect x="11" y="12" width="26" height="4" rx="2" fill="#1b1424"/>' +
  '<path d="M15 12V5h18v7z" fill="#1b1424"/>' +
  '<path d="M15 8h18M15 10.5h18" stroke="#7b4fd0" stroke-width="1.4"/>' +
  '</svg>';

/** The broom of the chore. */
export const BROOM_SVG =
  '<svg viewBox="0 0 48 48" aria-hidden="true">' +
  '<path d="M33 4L22 27" stroke="#b07a46" stroke-width="3.5" stroke-linecap="round"/>' +
  '<path d="M14 26l12 5-4 13c-5-1-10-4-13-8z" fill="#f2c94c" stroke="#b7791f" stroke-width="2" stroke-linejoin="round"/>' +
  '<path d="M13 33l9 4M11 37l9 3" stroke="#b7791f" stroke-width="1.5"/>' +
  '<circle cx="36" cy="38" r="2.5" fill="#ff6b6b"/><circle cx="41" cy="33" r="2" fill="#5ee6c8"/><circle cx="39" cy="43" r="2" fill="#ffd166"/>' +
  '</svg>';

/** The bin of the "Jeter" button. */
export const BIN_SVG =
  '<svg viewBox="0 0 48 48" aria-hidden="true">' +
  '<path d="M12 14h24l-2.5 28h-19z" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>' +
  '<path d="M9 14h30M19 14V9h10v5M20 21v15M28 21v15" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/>' +
  '</svg>';
