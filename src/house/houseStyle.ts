import type { Sprite } from './houseArt';

// -----------------------------------------------
// ROOM STYLE: wallpapers, floors and wall decorations, bought once, used in any room
// -----------------------------------------------

export interface Finish {
  id: string;
  name: string;
  price: number;
  /** CSS background of the wall or the floor. */
  css: string;
}

export const WALLPAPERS: Finish[] = [
  { id: 'wall-cream', name: 'Crème uni', price: 80, css: '#fff4e2' },
  { id: 'wall-mint-stripes', name: 'Rayures menthe', price: 120, css: 'repeating-linear-gradient(90deg, #e2f7ec 0 18px, #cdeedd 18px 36px)' },
  { id: 'wall-pink-dots', name: 'Pois roses', price: 140, css: 'radial-gradient(circle at 10px 10px, #f7b6cf 3px, transparent 4px) 0 0 / 22px 22px, #fff0f5' },
  { id: 'wall-sky', name: 'Ciel et nuages', price: 180, css: 'radial-gradient(ellipse 30px 12px at 30% 30%, #fff 60%, transparent 62%) 0 0 / 90px 50px, linear-gradient(#bfe6ff, #e6f5ff)' },
  { id: 'wall-flowers', name: 'Petites fleurs', price: 200, css: 'radial-gradient(circle at 8px 8px, #ffd34f 2px, #f48fb1 3px, transparent 5px) 0 0 / 26px 26px, #fdf3e7' },
  { id: 'wall-wood', name: 'Lambris de bois', price: 220, css: 'repeating-linear-gradient(90deg, #d7a46f 0 20px, #c79360 20px 22px)' },
  { id: 'wall-stars', name: 'Nuit étoilée', price: 280, css: 'radial-gradient(circle at 12px 14px, #fff7b0 1.5px, transparent 2.5px) 0 0 / 30px 34px, radial-gradient(circle at 26px 4px, #fff 1px, transparent 2px) 0 0 / 34px 26px, #2f3a6e' },
  { id: 'wall-lilac-check', name: 'Damier lilas', price: 240, css: 'repeating-conic-gradient(#e7defa 0 25%, #f5f0ff 0 50%) 0 0 / 28px 28px' },
  {
    id: 'wall-gingham',
    name: 'Vichy rose',
    price: 160,
    css: 'repeating-linear-gradient(0deg, rgb(244 143 177 / 0.32) 0 10.8px, transparent 10.8px 21.6px), repeating-linear-gradient(90deg, rgb(244 143 177 / 0.32) 0 10.8px, transparent 10.8px 21.6px), #fff6f9',
  },
  {
    id: 'wall-strawberries',
    name: 'Petites fraises',
    price: 220,
    css: pixelTile(
      ['................', '...g............', '..rrr...........', '..ryr...........', '...r............', '................', '................', '................', '................', '...........g....', '..........rrr...', '..........rry...', '...........r....', '................', '................', '................'],
      { g: '#7cc26a', r: '#f58aa3', y: '#fff3c4' },
      '#fff8f3',
    ),
  },
  {
    id: 'wall-faience',
    name: 'Faïence bleue',
    price: 240,
    css: pixelTile(
      ['ggggggggg', 'gwwwwwwww', 'gwwwwwwww', 'gwwwbwwww', 'gwwbybwww', 'gwwwbwwww', 'gwwwwwwww', 'gwwwwwwww', 'gwwwwwwww'],
      { g: '#c3d9e8', w: '#f7fbff', b: '#6f9ed8', y: '#ffd34f' },
    ),
  },
  {
    id: 'wall-sage-panels',
    name: 'Boiserie sauge',
    price: 260,
    css: 'linear-gradient(#e4eedc 0 56%, #7f9a76 56% calc(56% + 3.6px), #f2f7ee calc(56% + 3.6px) calc(56% + 7.2px), transparent 0), repeating-linear-gradient(90deg, #c4d8ba 0 43.2px, #a6bf9b 43.2px 46.8px)',
  },
];

/** Wooden planks on the furniture's pixel grid: a seam, a lit edge, staggered joints. */
export function planks(wood: string, seam: string, light: string): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='22' height='8' shape-rendering='crispEdges'>` +
    `<rect width='22' height='8' fill='${wood}'/>` +
    `<rect width='22' height='1' fill='${seam}'/><rect y='1' width='22' height='1' fill='${light}'/>` +
    `<rect y='4' width='22' height='1' fill='${seam}'/><rect y='5' width='22' height='1' fill='${light}'/>` +
    `<rect y='1' width='1' height='3' fill='${seam}'/><rect x='11' y='5' width='1' height='3' fill='${seam}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / 79.2px 28.8px, ${wood}`;
}

/** A pixel-art tile on the furniture's grid (3.6 px a pixel), repeated over a wall or a floor. */
function pixelTile(rows: string[], colors: Record<string, string>, background?: string): string {
  const width = rows[0].length;
  const pixels = rows.flatMap((row, y) => [...row].flatMap((char, x) => (colors[char] ? [`<rect x='${x}' y='${y}' width='1' height='1' fill='${colors[char]}'/>`] : [])));
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${rows.length}' shape-rendering='crispEdges'>${pixels.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / ${width * 3.6}px ${rows.length * 3.6}px${background ? `, ${background}` : ''}`;
}

export const FLOORS: Finish[] = [
  { id: 'floor-light-wood', name: 'Parquet clair', price: 100, css: planks('#ecd1a6', '#d6b585', '#f6e2c0') },
  { id: 'floor-dark-wood', name: 'Parquet foncé', price: 120, css: planks('#8a5a3c', '#6e4630', '#9c6b4b') },
  { id: 'floor-tiles', name: 'Carrelage', price: 160, css: 'repeating-conic-gradient(#ffffff 0 25%, #dfe6ee 0 50%) 0 0 / 24px 24px' },
  { id: 'floor-pink-carpet', name: 'Moquette rose', price: 140, css: '#f3b6c9' },
  { id: 'floor-grass', name: 'Gazon', price: 120, css: 'repeating-linear-gradient(90deg, #8fd17a 0 6px, #84c56f 6px 12px)' },
  { id: 'floor-stone', name: 'Pierre', price: 180, css: 'repeating-linear-gradient(90deg, #b9b3ad 0 34px, #a49e98 34px 36px)' },
  { id: 'floor-checker', name: 'Damier noir et blanc', price: 160, css: 'repeating-conic-gradient(#3b3440 0 25%, #f6f2ec 0 50%) 0 0 / 28.8px 28.8px' },
  {
    id: 'floor-terracotta',
    name: 'Tomettes',
    price: 180,
    css: pixelTile(['gggggggg', 'gLLLLLLm', 'gLttttdm', 'gLttttdm', 'gLttttdm', 'gLttttdm', 'gLdddddm', 'gmmmmmmm'], { g: '#e6c8a8', L: '#ec9c6c', t: '#d97a4a', d: '#c4663a', m: '#b05a34' }),
  },
  {
    id: 'floor-basketweave',
    name: 'Parquet tressé',
    price: 200,
    css: pixelTile(
      ['LLLLLLLdLdLd', 'mmmmmmLdLdLd', 'LLLLLLLdLdLd', 'mmmmmmLdLdLd', 'LLLLLLLdLdLd', 'ddddddLdLdLd', 'LdLdLdLLLLLL', 'LdLdLdmmmmmm', 'LdLdLdLLLLLL', 'LdLdLdmmmmmm', 'LdLdLdLLLLLL', 'LdLdLddddddd'],
      { L: '#efd2a4', m: '#dcb685', d: '#c49a68' },
    ),
  },
];

/** Wall hangings: pure decoration, they make nobody pose. */
export interface WallDeco {
  id: string;
  name: string;
  price: number;
  sprite: Sprite;
  /** CSS class for a little life (twinkling lights, a swinging pendulum). */
  animated?: 'twinkle' | 'sway';
  /** Not for sale: won in a game, hidden from the shop until owned. */
  reward?: true;
}

/** Frame colours: 1 outline, 2 lit edge, 3 wood, 4 shaded edge. */
type FrameColors = Record<'1' | '2' | '3' | '4', string>;

const WOOD_FRAME: FrameColors = { 1: '#5e3b22', 2: '#d9a35f', 3: '#b07a3e', 4: '#8a5a2e' };
const DARK_FRAME: FrameColors = { 1: '#3e2418', 2: '#a8743f', 3: '#8a5a3c', 4: '#6e4630' };
const GOLD_FRAME: FrameColors = { 1: '#6e4a10', 2: '#ffe27a', 3: '#d9a52a', 4: '#a87a18' };

/** A picture in a two-pixel frame, lit from the top left like the furniture. */
function framed(inner: string[], colors: Record<string, string>, frame: FrameColors = WOOD_FRAME): Sprite {
  const width = inner[0].length;
  return {
    pixels: [
      '1'.repeat(width + 6),
      `1${'2'.repeat(width + 4)}1`,
      `12${'3'.repeat(width + 2)}41`,
      ...inner.map((row) => `123${row}341`),
      `12${'3'.repeat(width + 2)}41`,
      `1${'4'.repeat(width + 4)}1`,
      '1'.repeat(width + 6),
    ],
    colors: { ...frame, ...colors },
  };
}

export const WALL_DECOS: WallDeco[] = [
  {
    id: 'deco-painting',
    name: 'Tableau de paysage',
    price: 120,
    sprite: framed(
      ['SSSSSSYyYS', 'SwwSSSyyyS', 'wwwwsSYySs', 'sshhssssss', 'shgghsshhs', 'hggggGhggh', 'gggGgggggG', 'GgggggGggg'],
      { S: '#cdeeff', s: '#a8dcff', w: '#ffffff', y: '#ffd34f', Y: '#fff3a0', h: '#a4dc8c', g: '#7cc26a', G: '#5aa84a' },
    ),
  },
  {
    id: 'deco-clock',
    name: 'Horloge',
    price: 140,
    animated: 'sway',
    sprite: {
      pixels: [
        '...aaaaaa...',
        '..acccccca..',
        '.acbaaaabda.',
        '.acawwWwada.',
        '.acawkwwada.',
        '.acawkkwada.',
        '.acaWwwWada.',
        '.acbaaaabda.',
        '.acbbbbbbda.',
        '.acaaaaaada.',
        '.acaeyeeada.',
        '.acaeyeeada.',
        '.acayyYeada.',
        '.acaeYYeada.',
        '.acaaaaaada.',
        '.acbbbbbbda.',
        '..adddddda..',
        '...aaaaaa...',
      ],
      colors: { a: '#4a2f22', b: '#a8743f', c: '#c99363', d: '#7f5434', w: '#fffaf0', W: '#e8dcc8', k: '#3b2a3f', e: '#6e4630', y: '#f6cd4c', Y: '#c99a2a' },
    },
  },
  {
    id: 'deco-plant',
    name: 'Plante suspendue',
    price: 100,
    sprite: {
      pixels: [
        '......aa......',
        '.....k..k.....',
        '....k....k....',
        '...k......k...',
        '..k.nnnnnn.k..',
        '..knGgGgGgnk..',
        '.ngaaaaaaaagn.',
        'ngGaTTtttuaGgn',
        'ng.aTttttua.gn',
        'nG..aTttua..Gn',
        '.gn.attuua.ng.',
        '.gn..aaaa..gn.',
        'nGgn......ngGn',
        '.ng........gn.',
        '.nGn......nGn.',
        '..n........n..',
      ],
      colors: { a: '#6d3c25', k: '#8a5a3c', t: '#d9774a', T: '#f2a87c', u: '#b85d38', n: '#2d5425', g: '#5aa84a', G: '#7cc26a' },
    },
  },
  {
    id: 'deco-garland',
    name: 'Guirlande lumineuse',
    price: 180,
    animated: 'twinkle',
    sprite: {
      pixels: [
        'k..............k',
        '.kk..........kk.',
        '..ckkk....kkkc..',
        '.yYy..kkkk..gGg.',
        '.oyy..c..c..hgg.',
        '..o..pPpbBb..h..',
        '.....qppebb.....',
        '......q..e......',
      ],
      colors: {
        k: '#5a4a3a', c: '#8a7a6a',
        y: '#ffd34f', Y: '#fff3a0', o: '#d9a020',
        p: '#ff7fae', P: '#ffc0d8', q: '#d0507e',
        b: '#7fc4e8', B: '#cfeefd', e: '#4f94b8',
        g: '#8ee07a', G: '#d0f5c0', h: '#5aa84a',
      },
    },
  },
  {
    id: 'deco-shelf',
    name: 'Étagère à bibelots',
    price: 160,
    sprite: {
      pixels: [
        '..aaa...........',
        '..aPa......aaaaa',
        '.aPppa.aaaaaYyza',
        '.aPppa.aRraaaaaa',
        '.aPpqa.aRsaaMmna',
        '..aqa..aaaaaaaaa',
        'aaaaaaaaaaaaaaaa',
        'aWWWWWWWWWWWWWWa',
        'adddddddddddddda',
        'aaaaaaaaaaaaaaaa',
        '..ada......ada..',
        '...a........a...',
      ],
      colors: {
        a: '#4a2f22', W: '#c99363', d: '#7f5434',
        p: '#f48fb1', P: '#ffd0e0', q: '#c4628a',
        r: '#7fc4e8', R: '#c4e8fa', s: '#4f94b8',
        y: '#ffd34f', Y: '#fff0a0', z: '#e0a020',
        m: '#8ecf7a', M: '#c4eeb0', n: '#5a9e48',
      },
    },
  },
  {
    id: 'deco-star-poster',
    name: 'Affiche étoilée',
    price: 140,
    sprite: {
      pixels: [
        'aaaaaaaaaaaaaa',
        'arNNNNNNNNNNra',
        'aNNNwNNNNNNNNa',
        'aNNNNNNNyNNwNa',
        'aNNNNNNyYyNNNa',
        'aNwNNNNNyNNNNa',
        'annnnnnnnnnnna',
        'annYYnnnnnnnna',
        'anYYnnnnnwnnna',
        'anYYnnnnnnnnna',
        'annYYnnnnynnna',
        'ammmmmmmyYymma',
        'amwmmmmmmymmca',
        'ammmmmmmmmmcca',
        'aaaaaaaaaaaaaa',
      ],
      colors: { a: '#2a2340', r: '#e0457b', N: '#3f4d8a', n: '#2f3a6e', m: '#232b52', y: '#ffd34f', Y: '#fff3a0', w: '#ffffff', c: '#c9c3e0' },
    },
  },
  {
    id: 'deco-heart-mirror',
    name: 'Miroir cœur',
    price: 220,
    sprite: {
      pixels: [
        '..aaaa..aaaa..',
        '.aPPPPaaPPPPa.',
        'aPPMMmPPmmmmpa',
        'aPMwMmmmmmmmpa',
        'aPMwmmmmmmmspa',
        'aPMmmmmmmmmspa',
        '.aPmmmmmmmsqa.',
        '..aPmmmmmsqa..',
        '...aPmmmsqa...',
        '....aPmsqa....',
        '.....aPqa.....',
        '......aa......',
      ],
      colors: { a: '#7a2648', P: '#f48fb1', p: '#e0457b', q: '#b8325f', m: '#cfeaf7', M: '#eaf7fd', s: '#a8cfe3', w: '#ffffff' },
    },
  },
  {
    id: 'deco-moon-lamp',
    name: 'Lampe lune',
    price: 260,
    animated: 'twinkle',
    sprite: {
      pixels: [
        '.....k......',
        '.....k......',
        '...aaaaa....',
        '..aYYyyaa...',
        '.aYyyaa.....',
        '.aYya.....s.',
        'aYyya....sSs',
        'aYyoa.....s.',
        'aYyoa.......',
        'aYyoa.......',
        '.aYyoa......',
        '.aYyyoaa....',
        '..ayyyooaa..',
        '...aaooooaa.',
        '.....aaaa...',
      ],
      colors: { k: '#5a4a3a', a: '#b8902a', Y: '#ffffff', y: '#fff3a0', o: '#f6d860', s: '#ffd34f', S: '#fff9d0' },
    },
  },
  {
    id: 'deco-ginkgo-frame',
    name: 'Ginkgo encadré',
    price: 0,
    reward: true,
    sprite: framed(
      ['cccccccccc', 'YyYyycyYyo', 'cYoyyyyoyc', 'cYyoyyoyoc', 'ccYyyyyocc', 'cccYyyoccc', 'ccccyocccc', 'ccccbccccc', 'cccccbcccc', 'ccccccbccC'],
      { c: '#fff6e0', C: '#f0e2c0', y: '#ffd23f', Y: '#fff09a', o: '#e0a820', b: '#9a7a3a' },
      DARK_FRAME,
    ),
  },
  {
    id: 'deco-maple-wreath',
    name: 'Couronne d’érable',
    price: 0,
    reward: true,
    sprite: {
      pixels: [
        '....aaaaaa....',
        '..aaRroOrRaa..',
        '.aRrdaaaaoOra.',
        '.aOoa....adRa.',
        'aroa......aoRa',
        'aOda......arra',
        'aRra......adoa',
        'aoRa......aRra',
        'adra......aoOa',
        '.aoRa....aRda.',
        '.araPPaaPPaRa.',
        '..aapqPPqpaa..',
        '....aaqqaa....',
        '....aq..qa....',
        '....aa..aa....',
      ],
      colors: { a: '#6e2a1a', r: '#e8322a', R: '#ff6a4a', d: '#b8221a', o: '#f09a3c', O: '#ffc070', p: '#ff7fae', P: '#ffc0d8', q: '#d0507e' },
    },
  },
  {
    id: 'deco-apple-basket',
    name: 'Panier de pommes',
    price: 0,
    reward: true,
    sprite: {
      pixels: [
        '....aaaaaa....',
        '...abaaaaba...',
        '..aba....aba..',
        '..ab.akga.ba..',
        '.aRRaRRrraRRa.',
        '.aRrdRrrdRrda.',
        'aaaaaaaaaaaaaa',
        'aBBBBBBBBBBBBa',
        'abwbwbwbwbwbwa',
        '.abbbbbbbbbba.',
        '.awbwbwbwbwba.',
        '..aaaaaaaaaa..',
      ],
      colors: { a: '#4a2f22', b: '#c4893a', B: '#e0aa5a', w: '#8a5a2e', r: '#e04848', R: '#ff8a7a', d: '#a82828', g: '#5aa84a', k: '#6e4630' },
    },
  },
  {
    id: 'deco-fountain-print',
    name: 'Gravure de fontaine',
    price: 0,
    reward: true,
    sprite: framed(
      ['ssssUUssss', 'ssUuuuuUss', 'sUsGGGGsUs', 'usseggessu', 'usssggsssu', 'GGGGGGGGGG', 'eUuuUuuuUe', 'eeeeeeeeee'],
      { s: '#f6e3c4', g: '#9a9aa8', G: '#c8c8d4', e: '#6e6e80', u: '#5ab4e8', U: '#bfe6fb' },
    ),
  },
  {
    id: 'deco-bench-heart',
    name: 'Cœur gravé',
    price: 0,
    reward: true,
    sprite: {
      pixels: [
        'aaaaaaaaaaaaaaaa',
        'aWWWWWWWWWWWWWWa',
        'awgwwqqwqqwwgwda',
        'awwwqPpqppqgwwda',
        'awgwqPppppqwwwda',
        'awwwwqpppqwwgwda',
        'agwwwwqpqwwwwwda',
        'awwwwwwqwwwwwgda',
        'adddddddddddddda',
        'aaaaaaaaaaaaaaaa',
      ],
      colors: { a: '#4a2f22', w: '#a8743f', W: '#c99363', d: '#7f5434', g: '#946338', p: '#e0457b', P: '#ff8fb8', q: '#a82858' },
    },
  },
  {
    id: 'deco-autumn-garland',
    name: 'Guirlande d’automne',
    price: 0,
    animated: 'sway',
    reward: true,
    sprite: {
      pixels: [
        'k..............k',
        '.kk..........kk.',
        '..rkkk....kkkv..',
        '.rRr..kkkk..vVv.',
        '.rrd..o..y..vve.',
        '..d..oOoyYy..e..',
        '.....ooqyyz.....',
        '......q..z......',
      ],
      colors: {
        k: '#5a4a3a',
        r: '#e8322a', R: '#ff7a5a', d: '#b8221a',
        o: '#f09a3c', O: '#ffc070', q: '#c87020',
        y: '#ffd23f', Y: '#fff09a', z: '#d0a020',
        v: '#8e5ad8', V: '#c09af0', e: '#6a3aa8',
      },
    },
  },
  {
    id: 'deco-herbarium-book',
    name: 'Herbier relié',
    price: 0,
    reward: true,
    sprite: {
      pixels: [
        'aaaaaaaaaaaaa..',
        'aSaBBBBBBBBBaa.',
        'acabbbbbbbbbapa',
        'aSabaaaaaaabapa',
        'aSabappRppabapa',
        'aSabapRrrpabapa',
        'aSabapRrdpabapa',
        'aSabappkppabapa',
        'aSabapkpppabapa',
        'aSabaaaaaaabapa',
        'acabbbbbbbbbapa',
        'aSabbbbbbbbbapa',
        'aaaaaaaaaaaaapa',
        '.appppppppppppa',
        '..aaaaaaaaaaaaa',
      ],
      colors: { a: '#3e1e14', b: '#7a3e2a', B: '#9a5a3e', S: '#5a2a1a', c: '#d9a52a', p: '#fff3d6', r: '#e8322a', R: '#ff6a4a', d: '#b8221a', k: '#8a5a2a' },
    },
  },
  {
    id: 'deco-rainbow-leaf',
    name: 'Feuille arc-en-ciel encadrée',
    price: 0,
    reward: true,
    animated: 'twinkle',
    sprite: framed(
      ['cccccccccc', 'ccccccrrcc', 'cccccrroyc', 'ccccooyygc', 'cccoyyggbc', 'ccoyggbbcc', 'ccgbbvvccc', 'cckvvccccc', 'ckcccccccc', 'cccccccccc'],
      { c: '#fffaf0', r: '#ff5a5a', o: '#ffa64d', y: '#ffe14a', g: '#6fd17a', b: '#5ab4ff', v: '#a77bff', k: '#8a5a2a' },
      GOLD_FRAME,
    ),
  },
  {
    id: 'deco-treasure-shelf',
    name: 'Vitrine de trouvailles',
    price: 0,
    reward: true,
    sprite: {
      pixels: [
        '.aaaaaaaaaaaa.',
        'aWWWWWWWWWWWWa',
        'awaaaaaaaaaada',
        'awaGgggkgggada',
        'awagyYgRrBbada',
        'awagYygrdbbada',
        'awaWWWWWWWWada',
        'awaGgggggpgada',
        'awagOOggpPpada',
        'awagoohggngada',
        'awaaaaaaaaaada',
        'awwwwwwwwwwwda',
        'adddddddddddda',
        'aaaaaaaaaaaaaa',
      ],
      colors: {
        a: '#3e2418', w: '#8a5a3c', W: '#a8743f', d: '#6e4630',
        g: '#d8eef5', G: '#ffffff', h: '#b8d8e4',
        y: '#ffd23f', Y: '#fff09a', r: '#e04848', R: '#ff8a7a', k: '#6e4630',
        b: '#5ab4ff', B: '#c4e8ff', o: '#c98a4a', O: '#7a5030', p: '#ff7fae', P: '#ffd0e0', n: '#5aa84a',
      },
    },
  },
  {
    id: 'deco-critter-portrait',
    name: 'Portrait des petites bêtes',
    price: 0,
    reward: true,
    sprite: framed(
      ['SSSSSSSSSS', 'sosossbsbs', 'sOoossBbbs', 'seoessebes', 'sOOossBBbs', 'gooogggbbg', 'gGgggGgggG', 'GgGgGgGggg'],
      { S: '#e6f4ff', s: '#cfe8ff', o: '#e8763a', O: '#ffa86a', e: '#3b2a3f', b: '#8a6a4a', B: '#b08a68', g: '#7cc26a', G: '#5aa84a' },
    ),
  },
  // Won in the leaves game, when the later places are spotless.
  {
    id: 'deco-garden-crate',
    name: 'Cagette du potager',
    price: 0,
    reward: true,
    sprite: {
      pixels: [
        '..ks..tt..gg..',
        '.oOOo.tt.gGGg.',
        'oOooOorrgGgGGg',
        'oOoooorrggGgGg',
        'aaaaaaaaaaaaaa',
        'aBBBBBBBBBBBBa',
        'abwbbbbbbbbwba',
        'aaaaaaaaaaaaaa',
        'aBBBBBBBBBBBBa',
        'abwbbbbbbbbwba',
        'aaaaaaaaaaaaaa',
      ],
      colors: { k: '#5a7a2a', s: '#3f6a24', o: '#e8762a', O: '#ffb050', t: '#5aa84a', r: '#f08a2a', g: '#5a9a5a', G: '#a8dca0', a: '#4a2f22', B: '#e0aa5a', b: '#c4893a', w: '#8a5a2e' },
    },
  },
  {
    id: 'deco-mushroom-lamp',
    name: 'Lampe champignon',
    price: 0,
    reward: true,
    animated: 'twinkle',
    sprite: {
      pixels: [
        '....aaaa....',
        '..aaRRRRaa..',
        '.aRRwRRRRRa.',
        'aRRwwRRRwRRa',
        'aRRRRRwRRRRa',
        'aRRwRRRRRwRa',
        'adddddddddda',
        '...byyyyb...',
        '...bYyyyb...',
        '...byyyyb...',
        '...bYyyyb...',
        '..bbyyyybb..',
        '.nGGgggggGn.',
        '.nnnnnnnnnn.',
      ],
      colors: { a: '#5a1e14', R: '#e8322a', w: '#ffffff', d: '#f2dcc0', b: '#a8845a', y: '#fff3a0', Y: '#ffffff', n: '#2d5425', G: '#8ee07a', g: '#5aa84a' },
    },
  },
  {
    id: 'deco-school-slate',
    name: 'Ardoise de l’école',
    price: 0,
    reward: true,
    sprite: framed(
      ['kkkkkkkkkkkk', 'kkwkkkkkkyyk', 'kwkwkkkkkyyk', 'kwwwkkkkkkkk', 'kwkwkpkpkkkk', 'kkkkkpppkkkk', 'kkkkkkpkkkkk', 'kwwwwwwwwkKk'],
      { k: '#2f3e38', w: '#f4f4ec', p: '#ffaac8', y: '#ffe27a', K: '#ffffff' },
    ),
  },
  {
    id: 'deco-kiosk-poster',
    name: 'Affiche du concert',
    price: 0,
    reward: true,
    sprite: framed(
      ['SnSSSRSSSSS', 'nnSSSgSSSnS', 'nnSSgGgSSnn', 'SSSgGGGgSnn', 'SSgggggggSS', 'SSwSwSwSwSS', 'SSwSwSwSwSS', 'hhbbbbbbbhh', 'hhhhhhhhhhh'],
      { S: '#cdeeff', n: '#3b2a3f', R: '#e8322a', g: '#3a8a5a', G: '#6ac08a', w: '#ffffff', b: '#c8beb0', h: '#7cc26a' },
      DARK_FRAME,
    ),
  },
  {
    id: 'deco-paper-lantern',
    name: 'Lanterne japonaise',
    price: 0,
    reward: true,
    animated: 'twinkle',
    sprite: {
      pixels: [
        '....kk....',
        '...aaaa...',
        '.arRRRRra.',
        'adddddddda',
        'arRRYYRRra',
        'arRYyyYRra',
        'adddddddda',
        'arRRYYRRra',
        'adddddddda',
        '.arRRRRra.',
        '...aaaa...',
        '....tt....',
        '....tt....',
        '...t..t...',
      ],
      colors: { k: '#3d3a4a', a: '#2a1a1a', r: '#b0182e', R: '#e8322a', d: '#8a1020', Y: '#ff9a6a', y: '#ffe08a', t: '#ffd23f' },
    },
  },
  {
    id: 'deco-carousel-horse',
    name: 'Cheval de manège',
    price: 0,
    reward: true,
    animated: 'sway',
    sprite: {
      pixels: [
        '.......yy.......',
        '.......yy..aaa..',
        '.......yy.ammwa.',
        '.......yyammwwwa',
        '.......yyamwwkwa',
        '.......yyamwwwwn',
        '..aa...yyamwwaa.',
        '.attaaayyawwa...',
        '.at.awwyywwwa...',
        '.a.awrryyrrwa...',
        '...awwwyywwwa...',
        '...awaayyaawa...',
        '...aw..yy..wa...',
        '...ah..yy..ha...',
        '.......yy.......',
        '......yYYy......',
      ],
      colors: { y: '#d9a52a', Y: '#ffe27a', a: '#8a6a5a', w: '#fffaf0', m: '#e0457b', t: '#e0457b', k: '#3b2a3f', n: '#f4b8c8', r: '#e8322a', h: '#3b2a3f' },
    },
  },
  {
    id: 'deco-cuckoo',
    name: 'Coucou des bois',
    price: 260,
    animated: 'sway',
    sprite: {
      pixels: [
        '.......aa.......',
        '......bccb......',
        '.....bddddb.....',
        '....bccccccb....',
        '...bddddddddb...',
        '..bccccccccccb..',
        '.bddddddddddddb.',
        'adbbbbbbbbbbbbda',
        '.abbbbbbbbbbbba.',
        '.aeeeebbbbeeeea.',
        '.aefffbggbhffia.',
        '.aefffbgjbfffia.',
        '.aeffbbbbbbffia.',
        '.aefbkkklkkbfia.',
        '.aefbkkkmkkbfia.',
        '.aefbkkkmmkbfia.',
        '.aefbkkkkkkbfia.',
        '.aiiibbbbbbiiia.',
        '.aaaaaaaaaaaaaa.',
        '...bbbbbbbbbb...',
        '....n..ll..n....',
        '....n..ll..n....',
        '...ooo.pp.ooo...',
        '...oqo.ll.oqo...',
        '....o......o....',
      ],
      colors: { a: '#3e2a22', b: '#3e2418', c: '#8a5a3c', d: '#a8743f', e: '#e2b583', f: '#c99363', g: '#ffd34f', h: '#f6923a', i: '#7f5434', j: '#1e1520', k: '#fffaf0', l: '#d9a94a', m: '#3b2a3f', n: '#5a4a3a', o: '#7a4a2a', p: '#fff3b0', q: '#b07a4a' },
    },
  },
  {
    id: 'deco-quilt',
    name: 'Patchwork',
    price: 200,
    sprite: {
      pixels: [
        'abbbbbbbbbbbbbbbba',
        'cddddddddddddddddc',
        '.effffffffffffffe.',
        '.egggfhiijjjfkkke.',
        '.eglgfiiimmmfknke.',
        '.egggfiihjjjfkkke.',
        '.effffffffffffffe.',
        '.eoppfgggiiifmjje.',
        '.epppflllihifjjje.',
        '.eppofgggiiifjjme.',
        '.ejjjfkkklggfpppe.',
        '.emmmfknkgggfoooe.',
        '.ejjjfkkkgglfpppe.',
        '.effffffffffffffe.',
        '.eiiifmjjpppfkkke.',
        '.eihifjjjooofknke.',
        '.eiiifjjmpppfkkke.',
        '.ee.ee.ee.ee.ee.e.',
      ],
      colors: { a: '#d9a94a', b: '#c99363', c: '#b07f2c', d: '#a8744a', e: '#6c3d4e', f: '#e0457b', g: '#fbbcd1', h: '#9fd6bd', i: '#cdeedd', j: '#fff0b0', k: '#e3d8fb', l: '#f39ab9', m: '#f2cf6e', n: '#b49ae6', o: '#9fd1ee', p: '#cfeafb' },
    },
  },
  {
    id: 'deco-cups',
    name: 'Étagère à tasses',
    price: 180,
    sprite: {
      pixels: [
        '....aaaaa....aaa....',
        '.a.abbbbba.a.accaa..',
        '.aabbbdbbbaa.acdda..',
        '..abbdcdbba..acdda..',
        '...abbdbba...acdda..',
        '....aeeea....aeeea..',
        'aaaafffffaaaafffffaa',
        'agggggggggggggggggga',
        'aaafaaaaafaaaaafaaaa',
        '...a.....a.....a....',
        '.aahaa.aaiaa.aajaa..',
        '.acddhaiklliajmnnja.',
        '.acdda.aklla.amnna..',
        '..aaa...aaa...aaa...',
      ],
      colors: { a: '#3e2a22', b: '#ffffff', c: '#ffd0e0', d: '#f48fb1', e: '#7a6a78', f: '#543a25', g: '#7f5434', h: '#7a2648', i: '#2f5a4a', j: '#6d5525', k: '#cdeedd', l: '#8ecfb0', m: '#fff3b0', n: '#f2cf6e' },
    },
  },
  {
    id: 'deco-seascape',
    name: 'Marine',
    price: 160,
    sprite: {
      pixels: [
        'aaaaaaaaaaaaaaaaaaa',
        'abbbbbbbbbbbbbbbbba',
        'abcccccccccccccccda',
        'abceeeeeeeeeeeeecda',
        'abceeffeeeeeeggecda',
        'abceffffeeeeeggecda',
        'abceeeeeeheeeeeecda',
        'abceeeeehhfeeeeecda',
        'abceeeeehhffeeeecda',
        'abciiiiijjjjjiiicda',
        'abckiiliiiiiiliicda',
        'abciiiiikliiiiikcda',
        'abckkiiiiiiiliiicda',
        'abcccccccccccccccda',
        'addddddddddddddddda',
        'aaaaaaaaaaaaaaaaaaa',
      ],
      colors: { a: '#5e3b22', b: '#d9a35f', c: '#b07a3e', d: '#8a5a2e', e: '#cdeeff', f: '#ffffff', g: '#ffd34f', h: '#e0475b', i: '#4f94d6', j: '#8a5a3c', k: '#3a72b0', l: '#cfeafb' },
    },
  },
  {
    id: 'deco-bunting',
    name: 'Fanions',
    price: 120,
    animated: 'sway',
    sprite: {
      pixels: [
        'aa.......................aa',
        '..aaaa...............aaaa..',
        '.bbbbbaaaaaaaaaaaaaaaccccc.',
        '.bdeebfffffggggghhhhhcdiic.',
        '.beeebfdjjfgdkkghdllhciiic.',
        '..beb.fjjjfgkkkghlllh.cic..',
        '..beb..fjf..gkg..hlh..cic..',
        '...b...fjf..gkg..hlh...c...',
        '........f....g....h........',
      ],
      colors: { a: '#5a4a3a', b: '#b8406e', c: '#3f6ea8', d: '#ffffff', e: '#ff8fb8', f: '#b8861c', g: '#3f8a6c', h: '#6e48a8', i: '#8fc4f0', j: '#ffe36e', k: '#9fdfc8', l: '#c3a6f0' },
    },
  },
  {
    id: 'deco-flower-wreath',
    name: 'Couronne de fleurs',
    price: 180,
    sprite: {
      pixels: [
        '.......aa.......',
        '....aaabcaad....',
        '...aebbcfcdfd...',
        '..aebbaacabdea..',
        '.aebba....aebfa.',
        '.abga......afhf.',
        '.agfg.......afa.',
        'abeg........abea',
        'aeba........aeba',
        '.aba........aba.',
        '.acba......abbg.',
        '.cfcea....abbgfg',
        '..cebiiaaiibeag.',
        '...abiciicied...',
        '....fhicciadfd..',
        '.....fichi..d...',
        '.....ici.ci.....',
      ],
      colors: { a: '#2d5425', b: '#5aa84a', c: '#ff8fb8', d: '#c3a6f0', e: '#7cc26a', f: '#ffd34f', g: '#ffffff', h: '#e0457b', i: '#a8325f' },
    },
  },
  {
    id: 'deco-butterflies',
    name: 'Papillons encadrés',
    price: 220,
    sprite: {
      pixels: [
        'aaaaaaaaaaaaaaaaaaaaaa',
        'abbbbbbbbbbbbbbbbbbbba',
        'abccccccccccccccccccda',
        'abceeeeeeeeeeeeeeeecda',
        'abcefefeeeeeeeeeeeecda',
        'abcghhehhgeeefefeeecda',
        'abchghfhgheeijejieecda',
        'abchhhfhhheijifijiecda',
        'abcehhfhheeiijfjiiecda',
        'abcehhfhheeeiifiieecda',
        'abceeheheeeeijejieecda',
        'abceeeeeeeeeeieieeecda',
        'abceeeeeeeeeeeeeeeecda',
        'abccccccccccccccccccda',
        'adddddddddddddddddddda',
        'aaaaaaaaaaaaaaaaaaaaaa',
      ],
      colors: { a: '#6e4a10', b: '#ffe27a', c: '#d9a52a', d: '#a87a18', e: '#fff6e0', f: '#3b2a3f', g: '#c4e8ff', h: '#5ab4ff', i: '#ff7fae', j: '#ffd0e0' },
    },
  },
  {
    id: 'deco-macrame',
    name: 'Arc-en-ciel en macramé',
    price: 200,
    sprite: {
      pixels: [
        '...................',
        '...................',
        '.......aaaab.......',
        '....baaccbccaab....',
        '...adccbeeecbcda...',
        '..adcbeeefbeeccba..',
        '.adbeeffbffffbecda.',
        '.bccefbaaaabffecba.',
        'adcebfa.....afbecda',
        'acbefa.......afecba',
        'baaaab.......aabaaa',
        'g.g.g.........g.g.g',
        'g.g.g.........g.g.g',
        'g.g.g.........g.g.g',
        '..g...........g...g',
        '...................',
      ],
      colors: { a: '#9a7a5a', b: '#ffffff', c: '#ffb870', d: '#ff8a8a', e: '#ffe27a', f: '#94dc8e', g: '#efe2c8' },
    },
  },
];

export const WALL_DECO_SPOTS = 2;
/** Where the wall decorations hang, as % of the room width. */
export const WALL_DECO_X = [24, 76];

export function wallpaper(id: string | null): Finish | undefined {
  return WALLPAPERS.find((w) => w.id === id);
}

export function floor(id: string | null): Finish | undefined {
  return FLOORS.find((f) => f.id === id);
}

export function wallDeco(id: string | null): WallDeco | undefined {
  return WALL_DECOS.find((d) => d.id === id);
}
