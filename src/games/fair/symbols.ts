import type { SymbolId } from './config';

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
