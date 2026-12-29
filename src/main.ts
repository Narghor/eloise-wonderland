import './style.css';
import { freeCanvas } from './dom';
import { keepScreenOn } from './wakeLock';
import { renderHome } from './home';
import { renderPicross } from './games/picross/picrossScreen';
import { renderColoring } from './games/coloring/coloringScreen';
import { renderGarden } from './games/garden/gardenScreen';
import { renderSand } from './games/sand/sandScreen';
import { renderGlass } from './games/stainedGlass/glassScreen';
import { renderBubbles } from './games/bubbles/bubbleScreen';
import { renderIcing } from './games/icing/icingScreen';
import { renderPotions } from './games/potions/potionScreen';
import { renderCompanion } from './companion/companionScreen';
import { renderDaily } from './daily/dailyScreen';
import { renderBracelets } from './games/bracelets/braceletScreen';
import { renderEmbroidery } from './games/embroidery/embroideryScreen';
import { renderMosaic } from './games/mosaic/mosaicScreen';
import { renderBouquet } from './games/bouquet/bouquetScreen';
import { renderBeads } from './games/beads/beadScreen';
import { renderBox } from './games/box/boxScreen';
import { renderPastry } from './games/pastry/pastryScreen';
import { renderTea } from './games/tea/teaScreen';
import { renderMahjong } from './games/mahjong/mahjongScreen';
import { renderCasino } from './games/casino/casinoScreen';
import { renderHouse } from './house/houseScreen';
import { renderFishing } from './games/fishing/fishingScreen';
import { renderLeaves } from './games/leaves/leavesScreen';
import { renderAquarium } from './games/aquarium/aquariumScreen';
import { renderOrigami } from './games/origami/origamiScreen';
import { renderPixelArt } from './games/pixel/pixelScreen';
import { renderColoringBook } from './games/coloringBook/bookScreen';
import { renderCatNap } from './games/catNap/napScreen';
import { renderFarm } from './games/farm/farmScreen';
import { renderBus } from './games/bus/busScreen';
import { renderDucks } from './games/ducks/duckScreen';
import { renderYarn } from './games/yarn/yarnScreen';
import { renderScrews } from './games/screws/screwsScreen';
import { renderIslands } from './games/islands/islandsScreen';
import { renderHive } from './games/hive/hiveScreen';
import { renderDuo } from './games/duo/duoScreen';
import { renderFair } from './games/fair/fairScreen';
import { renderFactory } from './games/factory/factoryScreen';
import { requestPersistentStorage } from './save';
import { watchForUpdates } from './update';

/** A screen fills the root and returns what to undo when we leave it. `#/name/a/b` gives params [a, b]. */
type Screen = (root: HTMLElement, params: string[]) => () => void;

const routes: Record<string, Screen> = {
  '': renderHome,
  picross: renderPicross,
  jardin: renderGarden,
  colorier: renderColoring,
  sable: renderSand,
  vitrail: renderGlass,
  bulles: renderBubbles,
  glacage: renderIcing,
  fioles: renderPotions,
  compagnon: renderCompanion,
  defi: renderDaily,
  bracelets: renderBracelets,
  broderie: renderEmbroidery,
  mosaique: renderMosaic,
  bouquet: renderBouquet,
  perles: renderBeads,
  rangement: renderBox,
  patisserie: renderPastry,
  salon: renderTea,
  mahjong: renderMahjong,
  casino: renderCasino,
  maison: renderHouse,
  peche: renderFishing,
  feuilles: renderLeaves,
  aquarium: renderAquarium,
  origami: renderOrigami,
  pixel: renderPixelArt,
  coloriage: renderColoringBook,
  elomew: renderCatNap,
  ferme: renderFarm,
  bus: renderBus,
  canetons: renderDucks,
  pelotes: renderYarn,
  vis: renderScrews,
  archipel: renderIslands,
  ruche: renderHive,
  duo: renderDuo,
  // Being tried out: no tile on the home page yet, reached by its address only.
  scratch: renderFair,
  // Being built, step by step: reached by its address only.
  usine: renderFactory,
};

const root = document.querySelector<HTMLElement>('#app')!;
let leaveScreen: (() => void) | null = null;

function route(): void {
  leaveScreen?.();
  freeCanvas(...root.querySelectorAll('canvas'));
  const [name, ...params] = location.hash.replace(/^#\/?/, '').split('/');
  const screen = routes[name] ?? renderHome;
  // Every screen but the home page is a game: the screen stays on while the player plays (wakeLock.ts).
  keepScreenOn(screen !== renderHome);
  root.replaceChildren();
  leaveScreen = screen(root, params);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
requestPersistentStorage();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
  watchForUpdates();
}
