import type { Lot4ItemId } from './data/types';
import { C, COOKIE, OUTLINE, RIDGES, type Painter, type PixelMap } from './farmPaint';

// -----------------------------------------------
// LEVELS 31 TO 50: CROPS, FRUIT TREES AND ITEM ICONS (docs/ferme.md 30)
// -----------------------------------------------
// Drawn like lot 2's (farmArtItems.ts): plants of a field at 'growing' and 'ripe' on the RIDGES, icons as small
// pixel maps outlined by mapSprite. One light from the top left, three or four tones per material.

export type Lot4Crop = 'potato' | 'cacao' | 'mint' | 'rose' | 'watermelon';

const POTATO = { light: '#f0cf94', base: '#d9a868', dark: '#a8733f' };
const POD = { light: '#f6b46a', base: '#e08a3a', dark: '#b0622a' };
const MINT = { pale: '#c8f5d2', light: '#7fe09a', base: '#45c070', dark: '#2f9a5a', stem: '#2f8a4e' };
const ROSE = { light: '#ffb3cc', base: '#f06a96', dark: '#c94a76' };
const MELON = { light: '#6fbf5a', base: '#3f9a4a', dark: '#2c6e36', flesh: '#ef4f5f', fleshLight: '#ff8a96' };
const CHOCO = { light: '#a87563', base: '#7b4a3c', dark: '#5f362c', deep: '#47271f' };
const PLATE = { p: '#e8eef4', q: '#b9c8d6' };

/** The plants of a field at 'growing' (ripe false) and 'ripe' (ripe true); sprouts are shared. */
export const LOT4_CROP_PAINT: Record<Lot4Crop, (P: Painter, ripe: boolean) => void> = {
  potato(P, ripe) {
    for (const yc of RIDGES) for (const xc of [3, 10]) {
      P.foot?.(yc);
      P.ellipse(xc, yc - 2, 2, 1, C.leafDark);
      P.px(xc - 1, yc - 3, C.leaf);
      P.px(xc + 1, yc - 3, C.leafLight);
      P.px(xc, yc - 4, C.leaf);
      P.px(xc - 2, yc - 2, C.leaf);
      P.px(xc + 2, yc - 2, C.leafLight);
      if (ripe) {
        // Small white and lilac flowers on top, the first potatoes peeping out of the ridge.
        P.px(xc - 1, yc - 5, '#ffffff');
        P.px(xc + 1, yc - 4, '#dccaf2');
        P.px(xc, yc - 5, C.gold);
        P.px(xc - 2, yc, POTATO.base);
        P.px(xc - 1, yc, POTATO.light);
        P.px(xc + 2, yc, POTATO.dark);
      } else {
        P.px(xc, yc - 5, C.leafPale);
      }
    }
  },
  cacao(P, ripe) {
    for (const yc of [14, 21]) for (const xc of [3, 10]) {
      P.foot?.(yc);
      P.line(xc, yc, xc, yc - 6, C.bark);
      P.px(xc + 1, yc, C.barkDark);
      P.ellipse(xc, yc - 8, 3, 2, C.leafDark);
      P.ellipse(xc - 1, yc - 9, 2, 1, C.leaf);
      P.px(xc + 1, yc - 10, C.leafLight);
      P.px(xc - 2, yc - 9, C.leafLight);
      if (ripe) {
        // The pods grow straight on the trunk.
        P.rect(xc - 2, yc - 5, 2, 3, POD.base);
        P.px(xc - 2, yc - 5, POD.light);
        P.px(xc - 1, yc - 3, POD.dark);
        P.rect(xc + 1, yc - 4, 2, 3, POD.base);
        P.px(xc + 1, yc - 4, POD.light);
        P.px(xc + 2, yc - 2, POD.dark);
      } else {
        P.px(xc - 1, yc - 4, '#a8d46a');
        P.px(xc + 1, yc - 3, '#a8d46a');
      }
    }
  },
  mint(P, ripe) {
    for (const yc of RIDGES) for (const xc of [2, 6, 10]) {
      P.foot?.(yc);
      // A stem with its leaves in pairs, the tip in flower when ripe.
      P.px(xc, yc, MINT.stem);
      P.px(xc, yc - 1, MINT.stem);
      P.px(xc - 1, yc - 1, MINT.base);
      P.px(xc + 1, yc - 1, MINT.dark);
      if (ripe) {
        P.line(xc, yc - 2, xc, yc - 4, MINT.stem);
        P.px(xc - 1, yc - 3, MINT.light);
        P.px(xc + 1, yc - 3, MINT.base);
        P.px(xc - 1, yc - 5, MINT.pale);
        P.px(xc + 1, yc - 5, MINT.light);
        P.px(xc, yc - 5, MINT.base);
        P.px(xc, yc - 6, '#c9b0f0');
      } else {
        P.px(xc, yc - 2, MINT.light);
      }
    }
  },
  rose(P, ripe) {
    for (const yc of [13, 20]) for (const xc of [3, 10]) {
      P.foot?.(yc);
      P.ellipse(xc, yc - 2, 2, 2, C.leafDark);
      P.px(xc - 1, yc - 3, C.leaf);
      P.px(xc + 1, yc - 1, C.leaf);
      P.px(xc + 2, yc - 3, C.leafLight);
      P.line(xc, yc - 4, xc, yc - 6, C.leafDark);
      if (ripe) {
        P.rect(xc - 1, yc - 8, 3, 2, ROSE.base);
        P.px(xc - 1, yc - 8, ROSE.light);
        P.px(xc + 1, yc - 7, ROSE.dark);
        P.px(xc, yc - 9, ROSE.base);
        P.px(xc, yc - 8, ROSE.dark);
        P.px(xc + 2, yc - 4, ROSE.base);
        P.px(xc - 2, yc - 1, ROSE.light);
      } else {
        P.px(xc, yc - 7, '#e0607a');
        P.px(xc - 1, yc - 6, C.leaf);
      }
    }
  },
  watermelon(P, ripe) {
    for (const yc of [14, 21]) {
      P.line(0, yc + 1, 13, yc + 1, C.leafDark);
      for (const xc of [3, 10]) {
        P.px(xc - 2, yc - 2, C.leaf);
        P.px(xc + 3, yc - 1, C.leafLight);
        P.px(xc + 3, yc - 2, C.leaf);
        if (ripe) {
          P.ellipse(xc, yc - 1, 3, 2, MELON.base);
          P.px(xc - 2, yc - 1, MELON.dark);
          P.px(xc, yc - 2, MELON.dark);
          P.px(xc, yc, MELON.dark);
          P.px(xc + 2, yc - 1, MELON.dark);
          P.px(xc - 2, yc - 2, MELON.light);
          P.px(xc - 1, yc - 3, MELON.light);
        } else {
          P.ellipse(xc, yc - 1, 1, 1, '#8fbf5c');
          P.px(xc, yc - 3, C.leafDark);
        }
      }
    }
  },
};

/** Colours of the grains that burst out of a field when it is picked (farmScene). */
export const LOT4_CROP_COLOURS: Record<Lot4Crop, string[]> = {
  potato: [POTATO.base, POTATO.light, '#7cc456'],
  cacao: [POD.base, POD.light, '#7cc456'],
  mint: [MINT.base, MINT.light, MINT.pale],
  rose: [ROSE.base, ROSE.light, '#7cc456'],
  watermelon: [MELON.base, MELON.flesh, '#7cc456'],
};

/** The fruit of the lemon and peach trees, for farmArt's roundTree(P, fruit, light, seed, leaves). */
export const LOT4_TREE_FRUIT: Record<'lemon' | 'peach', { fruit: string; light: string; leaves?: [string, string, string] }> = {
  // A glossier, darker green: the citrus leaves.
  lemon: { fruit: '#f2d23a', light: '#fff6a8', leaves: ['#2f7a3a', '#3f9a4a', '#64b85a'] },
  peach: { fruit: '#ffa070', light: '#ffd8b8' },
};

// -----------------------------------------------
// SHAPES
// -----------------------------------------------

/** A round cookie with its animal's head iced on it, like the other feeds. */
const COOKIE_PAL = { a: COOKIE.dark, b: COOKIE.base, c: COOKIE.chip, w: '#ffffff', k: OUTLINE };

/** A crepe folded in four (a fan) on a plate; `topping` pixels [x, y, letter] are laid over it. */
function foldedCrepe(topping: [number, number, string][], pal: Record<string, string>): PixelMap {
  const rows = ['eee.......', 'eccce.....', 'ecccce....', 'eccccce...', 'ecccccce..', 'ecccccce..', 'eccccccce.'].map((r) => [...r]);
  for (const [x, y, ch] of topping) rows[y][x] = ch;
  return {
    rows: [...rows.map((r) => r.join('')), 'pppppppppp', '.qqqqqqqq.'],
    pal: { e: '#d9963f', c: '#f5cf88', ...PLATE, ...pal },
  };
}

const CONE = ['.cwcwc.', '.wcwcw.', '..cwc..', '..wcw..', '...c...'];
const CONE_PAL = { c: '#ecbd78', w: '#c98a3f' };

/** An ice cream cone: `scoop` rows above the waffle cone. */
function ice(scoop: string[], pal: Record<string, string>): PixelMap {
  return { rows: [...scoop, ...CONE], pal: { ...CONE_PAL, ...pal } };
}

// -----------------------------------------------
// ICONS
// -----------------------------------------------

export const LOT4_ITEM_MAPS: Record<Lot4ItemId, PixelMap> = {
  // Crops and fruit
  potato: {
    rows: ['..aaaa..', '.abbbba.', 'abcbbbba', 'abbbdbba', 'abdbbbbe', '.abbdbe.', '..eeee..'],
    pal: { a: '#c98f55', b: POTATO.base, c: POTATO.light, d: POTATO.dark, e: POTATO.dark },
  },
  cacao: {
    rows: ['...g...', '..ooo..', '.olood.', 'olodood', 'olodood', 'oodoodd', 'olodood', '.oodod.', '..odd..'],
    pal: { o: POD.base, l: POD.light, d: POD.dark, g: '#6b8a3a' },
  },
  mint: {
    rows: ['....l....', '...lhl...', '..llall..', '.lhl.lal.', 'lhaalaall', '.la.a.al.', '..l.a.l..', '....a....', '....a....'],
    pal: { l: MINT.base, h: MINT.light, a: MINT.dark },
  },
  rose: {
    rows: ['..pppp..', '.pphhpp.', 'pphppdpp', 'pphddhpp', '.pppppd.', '..pdpd..', 'g..s..g.', 'gg.s.gg.', '...s....'],
    pal: { p: ROSE.base, h: ROSE.light, d: ROSE.dark, s: C.leafDark, g: C.leaf },
  },
  watermelon: {
    rows: ['rlrrrkrrrr', 'wrkrrrrrkw', 'gwrrrkrrwg', '.gwrrrrwg.', '..gwwwwg..', '...gggg...'],
    pal: { r: MELON.flesh, l: MELON.fleshLight, k: '#3d3040', w: '#e8f5c8', g: MELON.base },
  },
  lemon: {
    rows: ['.....al..', '..yyyay..', '.yhhyyyy.', 'yyhyyyyyd', '.yyyyyyd.', '..yyydd..'],
    pal: { y: '#fbe04a', h: '#fff6a8', d: '#e0b030', a: '#5aa54a', l: '#7cc456' },
  },
  peach: {
    rows: ['....s.ll', '....sll.', '.oorroo.', 'ohoorppo', 'ohooorpp', 'oooooppd', '.ooopdd.', '..oddd..'],
    pal: { o: '#ffc08a', h: '#ffe2c4', r: '#e8907a', p: '#f59a8a', d: '#e07a5a', s: '#8a5a3b', l: '#5aa54a' },
  },

  // Animal products
  alpacaWool: {
    rows: ['r.r......', '.r.bb.bb.', 'r.rccbccb', '.bccdccdcb', 'bcdccdccb', 'bccdcccdb', 'bccccdcbb', '.bbccbbb.', '..bbbbb..'],
    pal: { b: '#d9a66a', c: '#f6dcb0', d: '#c08a50', r: '#f27aa8' },
  },
  donkeyMilk: {
    rows: ['..qqq..', '..www..', '.wbbbw.', 'wbbbbbw', 'wpgpgpw', 'wpppppw', 'wbbbbbw', '.wwwww.'],
    pal: { q: '#ab8fd8', w: '#c9d6e3', b: '#fffaf2', p: '#dccaf2', g: '#8a8390' },
  },
  peacockFeather: {
    rows: ['......gyy.', '.....gybby', '.....ybkby', '....gybbyg', '...gg.yyg.', '..gg.gg...', '..gggg....', '..sgg.....', '.s........', 's.........'],
    pal: { g: '#3fae8a', y: '#f2c94c', b: '#2fa0c8', k: '#2a3a8a', s: '#b49a76' },
  },

  // Feeds
  alpacaFeed: {
    rows: ['..aaaaa..', '.aewwwea.', 'abwwwwwba', 'abwkwkwba', 'abwwnwwba', 'abbwwwbba', 'abcbbbcba', '.abbcbba.', '..aaaaa..'],
    pal: { ...COOKIE_PAL, w: '#f6dcb0', e: '#d9a66a', n: '#8a5a3b' },
  },
  donkeyFeed: {
    rows: ['..aaaaa..', '.agbbbga.', 'abgbbbgba', 'abgggggba', 'abgkgkgba', 'abglllgba', 'abclllcba', '.abbcbba.', '..aaaaa..'],
    pal: { ...COOKIE_PAL, g: '#9c958d', l: '#e8e0d2' },
  },
  peacockFeed: {
    rows: ['..ayaya..', '.abbybba.', 'abbpppbba', 'abpkpwpba', 'abpppooba', 'abbpppbba', 'abcbpbcba', '.abbcbba.', '..aaaaa..'],
    pal: { ...COOKIE_PAL, p: '#2f7fc8', y: '#f2c94c', o: '#e0a83a' },
  },

  // Made goods: the Moulin, the Friterie
  sunflowerOil: {
    rows: ['...c...', '..gjg..', '..gjg..', '.gjjjg.', 'ghjjjjg', 'gjwywjg', 'gjybyjg', 'gjwywjg', 'gjjjjdg', '.ggggg.'],
    pal: { c: '#c38a55', g: '#d4e6ef', j: '#f6cf3a', d: '#d9a339', h: '#fff3b0', w: '#fffaf2', y: C.gold, b: '#8a552b' },
  },
  fries: {
    rows: ['..y.y.y.', '.yylyyly', '.yyyyyyy', 'rrrrrrrd', 'rwwwwwwd', '.rrrrrd.', '.rrrrrd.', '..rrrd..'],
    pal: { y: '#fbd65a', l: '#fff1b0', r: '#e0475b', d: '#b4353f', w: '#fffaf2' },
  },
  popcorn: {
    rows: ['.w.ww.w.', 'wwywwwyw', 'wywwywww', 'rbrbrbrd', 'rbrbrbrd', '.brbrbd.', '.brbrbd.', '.rbrbrd.'],
    pal: { w: '#fffaf0', y: '#fbe38a', r: '#e0475b', b: '#ffffff', d: '#b4353f' },
  },
  fishSticks: {
    rows: ['.ooooooo..', 'ohhhhhhd..', '.ddddddd..', '..ooooooo.', '.ohhhhhhd.', '..ddddddd.', 'ooooooo.yy', 'hhhhhhdyhy', 'ddddddd.yy', 'pppppppppp'],
    pal: { o: '#f2b25a', h: '#f8d08a', d: '#c98a3f', y: '#f2d23a', p: PLATE.p },
  },
  fishAndChips: {
    rows: ['.y.y......', 'yylyy.ooo.', 'yyyyyohhoo', 'yyyyyooood', 'nmnnnnnnnn', '.nnmnnnmn.', '..nnnmnn..', '...nnnn...'],
    pal: { y: '#fbd65a', l: '#fff1b0', o: '#e8a84a', h: '#f8d08a', d: '#c98a3f', n: '#f2efe6', m: '#9c958d' },
  },
  truffleMash: {
    rows: ['...wwww...', '.wwlwwtww.', 'wwtwwwwwtw', 'bbbbbbbbbb', 'bhbbbbbbbd', '.bbbbbbdd.', '..dddddd..'],
    pal: { w: '#fff3d6', l: '#ffffff', t: '#3d3040', b: '#5b86b8', h: '#86acd6', d: '#45699a' },
  },

  // The Confiserie, the Savonnerie, the Omeletterie, the Crêperie
  candyApple: {
    rows: ['...s....', '...s....', '.rrsrr..', 'rhhrrrrd', 'rhrrrrrd', 'rrrrrrdd', '.rrrrdd.', '..dddd..', '...dd...'],
    pal: { r: '#d8203a', h: '#ffb0bc', d: '#9e1428', s: '#f5e7bf' },
  },
  goatMilkSoap: {
    rows: ['..o...o...', '.o.hh...o.', '...hyh....', '.wwwwwwww.', 'wlllwwwwwm', 'wlwwnnwwwm', 'wwwnwwnwwm', 'wwwwnnwwwm', 'mmmmmmmmmm'],
    pal: { w: '#fffdf6', l: '#ffffff', m: '#e6dcc8', n: '#d8c8a8', h: '#f2b632', y: '#ffe08a', o: '#c8e2f2' },
  },
  donkeyMilkSoap: {
    rows: ['...o..o...', '..pppppo..', '.plllpppp.', 'plppwwpppd', 'pppwppwppd', '.ppppppdd.', 'qqqqqqqqqq', '.QQQQQQQQ.'],
    pal: { p: '#f7c6d6', l: '#fff1f5', d: '#e8a3bc', w: '#ffffff', o: '#c8e2f2', q: '#c9d6e3', Q: '#9fb4c8' },
  },
  tortilla: {
    rows: ['...yyy....', '.yylyyyy..', 'yyyyyyyyyy', 'opoopoopoo', 'oopoopooo.', 'ssssssssss', '.qqqqqqqq.'],
    pal: { y: '#f8d65a', l: '#fff0a8', o: '#e8b04a', p: '#fff3c4', s: PLATE.p, q: PLATE.q },
  },
  chocolateCrepe: foldedCrepe(
    [[1, 3, 'h'], [2, 3, 'c'], [3, 3, 'c'], [4, 3, 'c'], [5, 3, 'c'], [2, 5, 'c'], [3, 5, 'h'], [4, 5, 'c'], [5, 5, 'c'], [6, 5, 'c'], [6, 6, 'c'], [3, 1, 'h']],
    { c: CHOCO.dark, h: CHOCO.light },
  ),

  // The Chocolaterie
  chocolate: {
    rows: ['.ccccccc.', 'cllcllcld', 'clccclccd', 'cccccccdd', 'cllcllcld', 'rrrrrrrre', 'ryyyyyyye', 'rrrrrrrre', '.eeeeeee.'],
    pal: { c: CHOCO.base, l: CHOCO.light, d: CHOCO.dark, r: '#e0475b', e: '#b4353f', y: C.gold },
  },
  hotChocolate: {
    rows: ['..s...s...', '.s...s....', '..s...s...', 'kkkkkkkk..', 'kcwccwck..', 'rlrrrrrrhh', 'rlrwrwrr.h', 'rlrrwrrr.h', 'rrrrrrrdhh', '.dddddd...'],
    pal: { s: '#e8eef4', k: '#e8dcc8', c: CHOCO.base, w: '#ffffff', r: '#e0475b', l: '#ff8a96', d: '#b4353f', h: '#b4353f' },
  },
  honeyRocher: {
    rows: ['...cccc...', '..clhccd..', '..cchccd..', '.cccdcccc.', 'clhcdclhcd', 'cchcdcchcd', 'gggggggggg', '.gGgGgGgG.'],
    pal: { c: CHOCO.base, l: CHOCO.light, d: CHOCO.dark, h: '#f2b632', g: C.gold, G: C.goldDark },
  },

  // The Glacier
  chocolateIce: ice(['..sss..', '.slsss.', 'slssssd', 'scsscsd', 'dsdsdsd'], { s: '#8a5a3b', l: '#c08a60', c: '#4a2a1e', d: '#6b4430' }),
  mintIce: ice(['..sss..', '.slsss.', 'slscssd', 'scssscd', 'dsdsdsd'], { s: '#9fe0b8', l: '#d4f7e2', c: '#5a3424', d: '#6fc090' }),
  watermelonSorbet: {
    rows: ['..sss..', '.slsks.', 'skssssd', 'ggggggg', '.gpppg.', '..gpg..', '...g...', '.ggggg.'],
    pal: { s: '#ff6a7a', l: '#ffb0b8', d: '#d84a5a', k: '#3d3040', g: '#cfe6f2', p: '#a8d6f5' },
  },

  // The Limonaderie
  lemonade: {
    rows: ['....r....', '.....r.yy', '.gggggyhy', '.gwjjjyyg', '.gjjjjjjg', '.gjjojjjg', '.gjjjjjjg', '..gjjjjg.', '..gggggg.'],
    pal: { g: '#d4e6ef', j: '#fff3a0', w: '#ffffff', o: '#e8f8ff', y: '#f2d23a', h: '#fff8c0', r: '#f06a96' },
  },
  mintSyrup: {
    rows: ['..ccc..', '..cCc..', '..gjg..', 'gggjggg', 'ghjjjjg', 'gjwlwjg', 'gjlalwg', 'gjwlwjg', 'gjjjjdg', 'ggggggg'],
    pal: { c: '#e0475b', C: '#b4353f', g: '#d4e6ef', j: '#4fc07a', d: '#2f9a5a', h: '#a8ecc0', w: '#fffaf2', l: MINT.base, a: MINT.dark },
  },
  peachSmoothie: {
    rows: ['.....r...', '....r....', '..wwrww..', '.wwwwwwwp', '.gohooogp', '.gooooog.', '.gooooog.', '..gooog..', '..ggggg..'],
    pal: { w: '#fffaf2', o: '#ffb070', h: '#ffd0a0', g: '#d4e6ef', r: '#7cc456', p: '#f59a8a' },
  },

  // The Feutrerie, the Atelier de couture
  alpacaHat: {
    rows: ['...pp....', '..pwpp...', '...pp....', '..ccccc..', '.clcccccd', 'clccccccd', 'ccccccccd', 'rsrsrsrsr', 'srsrsrsrs'],
    pal: { c: '#e6c08a', l: '#f6dcb0', d: '#c39a62', r: '#f6dcb0', s: '#d9a66a', p: '#f27aa8', w: '#ffc3da' },
  },
  featherHat: {
    rows: ['.......ww', '......wwg', '..hhhhwg.', '.hlhhhhh.', '.hlhhhhh.', '.bbbbbbb.', 'hhhhhhhhh', '.ddddddd.'],
    pal: { h: '#c0504d', l: '#e0706c', d: '#a03a36', b: C.gold, w: '#ffffff', g: '#cfd9ea' },
  },
  alpacaPoncho: {
    rows: ['...c.c...', 'ccccccccc', 'rrrrrrrrr', '.yyyyyyy.', '.ttttttt.', '..ccccc..', '..rrrrr..', '...yyy...', '....c....', '...f.f...'],
    pal: { c: '#e6c08a', r: '#e0475b', y: C.gold, t: '#3fae8a', f: '#c39a62' },
  },
  peacockFan: {
    rows: ['....yyy....', '..yykkkyy..', '.ykkbbbkky.', 'ykbbgygbbky', '.ggygygygg.', '..ggygygg..', '...gyyyg...', '....hhh....', '.....h.....'],
    pal: { g: '#3fae8a', b: '#2fa0c8', k: '#2a3a8a', y: C.gold, h: '#c38a55' },
  },
  ballGown: {
    rows: ['...p.p...', '...ppp...', '..plppp..', '...yyy...', '..plppp..', '.pplpppp.', 'pplpppspp', 'plpsppspp', 'ppppppppd', 'ddddddddd'],
    pal: { p: '#f7a1c4', l: '#ffd6e6', d: '#e0789e', y: C.gold, s: '#ffffff' },
  },

  // The Pâtisserie
  croissant: {
    rows: ['...ooo....', '.oohhooo..', 'ohhdohhooo', 'hoddoddohd', 'd..dddd..d'],
    pal: { o: '#e6a85a', h: '#f6d08c', d: '#b9773f' },
  },
  chocolateBun: {
    rows: ['.oooooooo.', 'ohhhhhhhho', 'cooooooooc', 'chhhhhhhhc', 'oddddddddo', '.dddddddd.'],
    pal: { o: '#e6a85a', h: '#f6d08c', d: '#b9773f', c: '#5a3424' },
  },
  eclair: {
    rows: ['.cccccccc.', 'cllccccccd', 'owwwwwwwwo', 'ohhhhhhhho', '.oooooooo.', 'ssssssssss'],
    pal: { c: CHOCO.base, l: CHOCO.light, d: CHOCO.dark, w: '#fff3d6', o: '#d9944f', h: '#f0c080', s: PLATE.p },
  },
  lemonTart: {
    rows: ['..m.t.m...', '.mmmmmmm..', '.ayyyyyya.', 'ayyhyyyyya', 'aaaaaaaaaa', '.dddddddd.'],
    pal: { m: '#fffaf2', t: '#f0c890', y: '#fbe04a', h: '#fff6a8', a: '#e6b06a', d: '#9a5f2c' },
  },
  peachTart: {
    rows: ['....gg....', '..aaaaaa..', '.apqpqpqa.', 'apqpqpqpqa', 'aaaaaaaaaa', '.dddddddd.'],
    pal: { g: '#5aa54a', a: '#e6b06a', p: '#ffb070', q: '#f58a5a', d: '#9a5f2c' },
  },
  macarons: {
    rows: ['....r.....', '..pppppp..', '.plppppqq.', '..wwwwww..', '.ppppppqq.', '..pppqqq..', '..gggggg..', '.glgggghh.', '..wwwwww..', '.gggggghh.', '..ggghhh..', 'ssssssssss'],
    pal: { r: '#f06a96', p: '#ffb3cc', q: '#f07aa0', g: '#a8e6c0', h: '#6fc090', v: '#d8c4f2', u: '#ab8fd8', l: '#ffffff', w: '#fffaf2', s: PLATE.p },
  },
  croquembouche: {
    rows: ['....r....', '...ooo...', '...oho...', '..ocooo..', '..ohohc..', '.ooocooo.', '.ohohoho.', 'oocoooooo', 'ohohohcho', 'sssssssss'],
    pal: { r: '#f06a96', o: '#e6a85a', h: '#f6d08c', c: '#ffd25a', s: PLATE.p },
  },

  // The Parfumerie
  roseWater: {
    rows: ['...cc...', '...gg...', '..gppg..', '.gphppg.', 'gphpppdg', 'gpppppdg', 'gppppddg', '.gddddg.', '..gggg..'],
    pal: { c: '#c38a55', g: '#d4e6ef', p: '#ffb3cc', h: '#ffe0ea', d: '#f06a96' },
  },
  lavenderPerfume: {
    rows: ['....yyy..', 'bb...y...', 'bbttgggg.', '...gplppg', '...gppppg', '...gpplpg', '...gppppg', '...ggggg.'],
    pal: { b: '#ab8fd8', t: '#8a6dbb', y: C.gold, g: '#e8eef4', p: '#c9b0f0', l: '#e4d8f8' },
  },
  flowerPerfume: {
    rows: ['...rrr...', '..rhrrk..', '...rkk...', '....y....', '.ggg.ggg.', 'gplpgppqg', 'gppppppqg', '.gppppqg.', '..gppqg..', '...gqg...', '....g....'],
    pal: { r: ROSE.base, h: ROSE.light, k: ROSE.dark, y: C.gold, g: '#d4e6ef', p: '#ffd0e0', q: '#f7a1c4', l: '#ffffff' },
  },
  donkeyCream: {
    rows: ['..qqqqqq..', '.qlqqqqqq.', '.uuuuuuuu.', '.wwwwwwwm.', '.wpprrppm.', '.wpprrppm.', '.wwwwwwwm.', '..mmmmmm..'],
    pal: { q: '#ab8fd8', l: '#dccaf2', u: '#8a6dbb', w: '#fffdf6', m: '#e6dcc8', p: '#ffd0e0', r: ROSE.base },
  },

  // The Fabrique de jouets
  kite: {
    rows: ['....r....', '...rry...', '..rrryy..', '.rrrryyy.', 'bbbbkgggg', '.bbbbggg.', '..bbbgg..', '...bbg...', '....k....', '...k.....', '..pkp....', '...k.....'],
    pal: { r: '#e0475b', y: C.gold, b: '#5b86b8', g: '#7cc456', k: '#6b4a3a', p: '#f06a96' },
  },
  teddyBear: {
    rows: ['.bb...bb.', 'bpbbbbbpb', '.bbbbbbb.', '.bkbbbkb.', '.bbmmmbb.', '..bmkmb..', '..rrbrr..', '.bbbbbbb.', 'bbbmmmbbb', 'bbbmmmbbb', '.bb...bb.'],
    pal: { b: '#c08a50', p: '#e8b07a', m: '#f0d0a0', k: OUTLINE, r: '#e0475b' },
  },
};
