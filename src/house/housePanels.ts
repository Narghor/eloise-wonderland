import { el } from '../dom';
import { companionCanvas } from '../companion/companionArt';
import { findItem } from '../companion/catalog';
import { startCafe } from '../games/tea/teaScreen';
import { FURNITURE_ART, coinIcon, furnitureArt, luxeArt, spriteCanvas, type Sprite } from './houseArt';
import { reputationStars } from './houseCafe';
import {
  CHAPTER_STARS,
  CHARACTERS,
  DISHES,
  FURNITURE,
  INGREDIENTS,
  IN_SEASON,
  KITCHEN_LEVELS,
  ORDER_STARS,
  PLANTS,
  POSES,
  ROOMS,
  SEASON_NAMES,
  STAPLES,
  STAPLE_PACK,
  currentSeason,
  dish,
  luxePrice,
  ingredient,
  plant,
  type Character,
  type Dish,
  type DishId,
  type FurnitureId,
  type IngredientId,
  type RoomId,
  type Season,
} from './houseData';
import { foodIcon } from './houseFoodArt';
import {
  MINUTE_MS,
  availablePoses,
  buyFurniture,
  buyLuxe,
  buyPlot,
  buyStaple,
  chaptersUnlocked,
  coins,
  cook,
  cookBlock,
  dishStars,
  missingFor,
  harvest,
  openRoom,
  place,
  plotPrice,
  serve,
  sow,
  sowBlock,
  spend,
  toggleLuxe,
  upgradeKitchen,
  water,
} from './houseLogic';
import {
  LOST_REWARD,
  PAIRS,
  REQUEST_REWARD,
  canFulfil,
  canHaveSnack,
  fulfil,
  haveSnack,
  lostThing,
  pairsHome,
  requestText,
  snackDishes,
  type SnackReaction,
} from './houseFriends';
import { photoCard } from './houseScene';
import { FLOORS, WALLPAPERS, WALL_DECOS, floor, wallDeco, wallpaper, type Finish } from './houseStyle';
import type { HouseSave } from './houseSave';

/** What a panel may ask of the screen. */
export interface PanelContext {
  save: HouseSave;
  /** Saves, redraws the panel, and the scene when `scene` is true. */
  commit(scene?: boolean): void;
  say(text: string): void;
  readChapter(c: Character, chapter: number): void;
  eat(characterId: string): void;
  /** Shows how each friend liked the snack. */
  snack(reactions: SnackReaction[], dish: DishId): void;
}

export type PanelId = RoomId | 'album';

const ROOM_ICONS: Record<RoomId, string> = {
  living: '🛋️',
  kitchen: '🍳',
  cafe: '☕',
  garden: '🌱',
  bedroom: '🛏️',
  library: '📚',
  greenhouse: '🪴',
  atelier: '🎨',
  bathroom: '🛁',
  playroom: '🎲',
  cinema: '🍿',
  ballroom: '💃',
};

const ROOM_GUIDES: Record<RoomId, string> = {
  living: 'Tes visiteurs se promènent dans la maison. Quand l’un d’eux prend la pose ✨, touche-le quand le cercle doré rejoint le viseur en pointillés : le viseur brille, c’est le moment de la photo.',
  kitchen: 'Le livre de recettes montre tous les plats et leurs ingrédients : « Cuisiner » en lance un quand tu as tout. Sers ensuite tes plats à tes visiteurs : ils gagnent de l’amitié.',
  cafe: 'Un service de thé de 90 secondes : tes amis viennent s’attabler parmi les clients.',
  garden: 'Dans le jardin, touche une parcelle vide pour choisir où planter, une plante 💧 pour l’arroser (elle pousse deux fois plus vite) et une plante mûre pour la récolter. Les plantes poussent même quand le site est fermé.',
  bedroom: 'Une pièce calme : certains visiteurs ne viennent que si elle est ouverte.',
  library: 'Une pièce studieuse : certains visiteurs ne viennent que si elle est ouverte.',
  greenhouse: 'Avec la serre, toutes les graines se sèment au jardin, même hors saison.',
  atelier: 'Un atelier sous le toit pour peindre, coudre et modeler : certains visiteurs ne viennent que s’il est ouvert.',
  bathroom: 'Bain moussant et petits soins : certains visiteurs ne viennent que si elle est ouverte.',
  playroom: 'Petits chevaux, baby-foot et borne d’arcade : tes visiteurs adorent y faire une partie.',
  cinema: 'Un canapé, un projecteur et du pop-corn : tes visiteurs viennent y voir un film.',
  ballroom: 'Une salle de bal rien qu’à toi : une danseuse timide ne vient que si elle est ouverte.',
};

const ROOM_PITCHES: Partial<Record<RoomId, string>> = {
  bedroom: 'Une pièce douillette à décorer. Elle attire des visiteurs qui ne viennent pas sans elle.',
  library: 'Des livres, un bureau, un télescope… Elle attire des visiteurs qui ne viennent pas sans elle.',
  greenhouse: 'Toutes les graines se sèment, même hors saison. Elle attire un visiteur qui aime le calme.',
  atelier: 'Sous le toit, un atelier plein de lumière : chevalet, couture, poterie… Il attire une visiteuse qui ne vient pas sans lui.',
  bathroom: 'Sous le toit, une salle de bain toute douce, avec une baignoire à pattes. Elle attire un visiteur qui ne vient pas sans elle.',
  playroom: 'Sous la maison, une salle de jeux : petits chevaux, baby-foot, borne d’arcade… De nouvelles poses pour tes visiteurs.',
  cinema: 'Sous la maison, un petit cinéma avec un canapé moelleux, un projecteur et du pop-corn. De nouvelles poses pour tes visiteurs.',
  ballroom: 'Sous la maison, une salle de bal avec un lustre et une boîte à musique géante. Elle attire une visiteuse qui ne vient pas sans elle.',
};

const SEASON_ICONS: Record<Season, string> = { spring: '🌸', summer: '☀️', autumn: '🍂', winter: '❄️' };

export function panel(ctx: PanelContext, id: PanelId, now: number): HTMLElement[] {
  if (id === 'album') return albumPanel(ctx);
  const room = ROOMS.find((r) => r.id === id)!;
  if (!ctx.save.rooms.includes(id)) return lockedPanel(ctx, id);
  const title = el('h2', { class: 'house-panel-title', text: `${ROOM_ICONS[id]} ${room.name}` });
  const body =
    id === 'garden' ? gardenPart(ctx, now) : id === 'kitchen' ? kitchenPart(ctx, now) : id === 'cafe' ? cafePart(ctx) : id === 'living' ? livingPart(ctx) : [];
  // The guide comes last: a reminder, never between the player and the actions.
  return [title, ...body, ...decorPart(ctx, id), ...luxePart(ctx, id), ...(id === 'garden' ? [] : stylePart(ctx, id)), guide(ROOM_GUIDES[id])];
}

function guide(text: string): HTMLElement {
  return el('p', { class: 'house-guide' }, el('span', { 'aria-hidden': 'true', text: '💡' }), el('span', { text }));
}

function price(amount: number): HTMLElement {
  return el('span', { class: 'house-price' }, `${amount}`, coinIcon());
}

function sectionTitle(text: string): HTMLElement {
  return el('h3', { class: 'house-section', text });
}

// -----------------------------------------------
// LOCKED ROOM
// -----------------------------------------------

function lockedPanel(ctx: PanelContext, id: RoomId): HTMLElement[] {
  const room = ROOMS.find((r) => r.id === id)!;
  const open = el('button', { class: 'button', type: 'button' }, 'Ouvrir pour ', price(room.price));
  open.addEventListener('click', () => {
    if (!confirm(`Ouvrir la pièce « ${room.name} » pour ${room.price} pièces ?`)) return;
    if (openRoom(ctx.save, id)) ctx.say(`${room.name} ouverte ! De nouveaux visiteurs pourraient venir.`);
    else ctx.say(`Il te manque ${room.price - coins()} pièces.`);
    ctx.commit(true);
  });
  return [el('h2', { class: 'house-panel-title', text: `🔒 ${room.name}` }), el('p', { class: 'house-pitch', text: ROOM_PITCHES[id] ?? '' }), open];
}

// -----------------------------------------------
// LIVING ROOM AND CAFE
// -----------------------------------------------

function livingPart(ctx: PanelContext): HTMLElement[] {
  const count = ctx.save.gifts.length;
  const parts = friendsPart(ctx);
  if (count > 0) parts.unshift(el('p', { class: 'house-note', text: `🎁 ${count} cadeau${count > 1 ? 'x' : ''} t’attend${count > 1 ? 'ent' : ''} dans le salon : touche-les dans la pièce pour les ouvrir.` }));
  return parts;
}

/** Requests, a lost thing and friends posing together: what the visitors ask of the player. */
function friendsPart(ctx: PanelContext): HTMLElement[] {
  const { save } = ctx;
  const cards: HTMLElement[] = [];
  const friendCard = (c: Character, title: string, text: string, ...extra: HTMLElement[]) =>
    el('div', { class: 'house-ask' }, companionCanvas(c.look, 44), el('div', { class: 'house-ask-body' }, el('strong', { text: title }), el('span', { text }), ...extra));

  for (const request of save.requests.filter((r) => save.visitors.includes(r.visitor))) {
    const c = CHARACTERS.find((x) => x.id === request.visitor)!;
    const ready = canFulfil(save, request);
    const button = el('button', { class: 'button', type: 'button', text: request.kind === 'ingredient' ? 'Donner' : 'C’est fait !' });
    button.disabled = !ready;
    button.addEventListener('click', () => {
      const done = fulfil(save, request);
      if (!done) return;
      ctx.say(`${c.name} : « Merci, c’est parfait ! » +${REQUEST_REWARD.stars} ♥ et ${REQUEST_REWARD.coins} pièces`);
      if (done.newChapter) ctx.say(`${c.name} : chapitre ${done.newChapter} débloqué !`);
      ctx.commit(true);
    });
    const hint = request.kind === 'ingredient' ? (ready ? 'Tu en as au garde-manger !' : 'À récolter au jardin.') : ready ? 'C’est posé !' : 'À poser dans la décoration de la pièce.';
    cards.push(friendCard(c, `💬 ${c.name}`, requestText(request), el('small', { text: `${hint} · +${REQUEST_REWARD.stars} ♥, ${REQUEST_REWARD.coins} pièces` }), button));
  }

  if (save.lost && save.visitors.includes(save.lost.visitor)) {
    const c = CHARACTERS.find((x) => x.id === save.lost!.visitor)!;
    cards.push(
      friendCard(
        c,
        `🔍 ${c.name} a perdu ${lostThing(c.id)} !`,
        'C’est caché derrière un meuble, quelque part dans la maison. Touche les meubles dans les pièces pour chercher : 🥶 froid = pas dans cette pièce, 🔥 tiède = c’est ici !',
        el('small', { text: `+${LOST_REWARD.stars} ♥ et ${LOST_REWARD.coins} pièces` }),
      ),
    );
  }

  for (const pair of pairsHome(save)) {
    const [a, b] = pair.friends.map((id) => CHARACTERS.find((x) => x.id === id)!);
    cards.push(friendCard(a, `📸 ${a.name} et ${b.name} sont là !`, 'Ils viendront poser ensemble dans le salon : une photo à deux pour l’album.'));
  }

  return cards.length > 0 ? [sectionTitle('Tes amis'), ...cards] : [];
}

function cafePart(ctx: PanelContext): HTMLElement[] {
  const open = el('button', { class: 'button house-cafe-open', type: 'button', text: 'Ouvrir le café' });
  open.addEventListener('click', startCafe);
  return [
    el(
      'div',
      { class: 'house-cafe-sign' },
      el('div', { class: 'house-cafe-awning' }),
      el(
        'div',
        { class: 'house-cafe-body' },
        el('strong', { class: 'house-cafe-name', text: 'Le Petit Café' }),
        el('span', { class: 'house-cafe-rep', text: reputationStars(ctx.save.cafeLevel), 'aria-label': `Réputation ${ctx.save.cafeLevel + 1} sur 5` }),
        el('p', { text: 'Sers le thé à tes clients. Chaque ami servi gagne +1 ♥, et un service parfait (3 étoiles) fait grandir la réputation : plus de thés, plus de clients.' }),
        open,
      ),
    ),
  ];
}

// -----------------------------------------------
// GARDEN
// -----------------------------------------------

let choosingPlot: number | null = null;

/** A bed touched in the garden view: picks it for the next seed when empty, waters it, or harvests it. */
export function touchPlot(ctx: PanelContext, index: number): 'choose' | 'done' {
  const plot = ctx.save.plots[index];
  if (plot === undefined) return 'done';
  if (plot === null) {
    choosingPlot = index;
    ctx.commit();
    return 'choose';
  }
  if (!plot.watered && water(ctx.save, index, Date.now())) {
    ctx.say(`${plant(plot.plant).name} arrosée : elle pousse deux fois plus vite !`);
    ctx.commit();
    return 'done';
  }
  const count = harvest(ctx.save, index, Date.now());
  if (count > 0) {
    ctx.say(`+${count} ${plant(plot.plant).name.toLowerCase()} au garde-manger`);
    ctx.commit(true);
  }
  return 'done';
}

/** The empty plot the next seed goes into: the one touched, else the first free one; -1 when none. */
export function seedTarget(save: HouseSave): number {
  if (choosingPlot !== null && save.plots[choosingPlot] !== null) choosingPlot = null;
  return choosingPlot ?? save.plots.findIndex((plot) => plot === null);
}

function gardenPart(ctx: PanelContext, now: number): HTMLElement[] {
  const { save } = ctx;
  const target = seedTarget(save);
  const free = target >= 0;
  const season = currentSeason(new Date(now));

  const seeds = PLANTS.filter((p) => !p.rare || (save.seeds[p.id] ?? 0) > 0).map((p) => {
    const block = sowBlock(save, p.id, now);
    const detail =
      block === 'season'
        ? el('small', { class: 'house-seed-off', text: `${SEASON_ICONS[p.seasons![0]]} ${SEASON_NAMES[p.seasons![0]]}` })
        : el('small', {}, ...(p.rare ? [`graine rare ×${save.seeds[p.id]}`] : [price(p.price), ` · ${duration(p.growMinutes * MINUTE_MS)}`]));
    const button = el('button', { class: `house-seed${p.rare ? ' is-rare' : ''}`, type: 'button' }, foodIcon(p.id, 30), el('span', { text: p.name }), detail);
    button.disabled = block !== null || !free;
    button.addEventListener('click', () => {
      const refusal = sow(save, target, p.id, Date.now());
      if (refusal) {
        ctx.say(refusal === 'coins' ? 'Pas assez de pièces.' : 'Pas maintenant : la serre permet de semer hors saison.');
        return;
      }
      choosingPlot = null;
      ctx.say(`${p.name} plantée !`);
      ctx.commit(true);
    });
    return button;
  });

  const status = free
    ? 'Touche une graine : elle pousse dans la parcelle marquée « ici » au-dessus. Touche une autre parcelle vide pour changer.'
    : 'Toutes les parcelles sont occupées : récolte tes plantes, ou achète une nouvelle parcelle.';
  const parts: HTMLElement[] = [
    el('p', { class: 'house-garden-status', text: status }),
    sectionTitle(`Graines · ${SEASON_ICONS[season]} ${SEASON_NAMES[season]}`),
    el('div', { class: 'house-seeds' }, ...seeds),
  ];
  if (!save.rooms.includes('greenhouse')) parts.push(el('p', { class: 'house-note', text: 'Les graines grisées attendent leur saison. La serre permet de les planter quand même.' }));
  const plotCost = plotPrice(save);
  if (plotCost !== null) {
    const more = el('button', { class: 'button button-secondary', type: 'button' }, 'Nouvelle parcelle · ', price(plotCost));
    more.addEventListener('click', () => {
      if (!buyPlot(save)) ctx.say('Pas assez de pièces.');
      ctx.commit(true);
    });
    parts.push(more);
  }
  return parts;
}

// -----------------------------------------------
// KITCHEN
// -----------------------------------------------

let pot: IngredientId[] = [];
let showGrocery = false;
let bookTab: BookTab = 'ready';

function kitchenPart(ctx: PanelContext, now: number): HTMLElement[] {
  const { save } = ctx;
  const level = KITCHEN_LEVELS[save.kitchenLevel];
  const parts: HTMLElement[] = [];

  if (save.order && save.visitors.includes(save.order.visitor)) {
    const who = CHARACTERS.find((c) => c.id === save.order!.visitor)!;
    const wanted = dish(save.order.dish);
    const have = (save.dishes[wanted.id] ?? 0) > 0 ? ' Tu en as un de prêt !' : '';
    parts.push(
      el(
        'div',
        { class: 'house-order' },
        companionCanvas(who.look, 40),
        el('span', {}, el('strong', { text: `📋 ${who.name} aimerait : ${wanted.name}` }), el('small', { text: `+${ORDER_STARS} ♥ en bonus si tu le sers pendant sa visite.${have}` })),
      ),
    );
  }

  if (save.cooking.length > 0) {
    parts.push(
      el(
        'div',
        { class: 'house-burners' },
        ...save.cooking.map((c) => el('span', { class: 'house-burner' }, `🔥 ${dish(c.dish).name} · ${c.readyAt <= now ? 'prêt !' : duration(c.readyAt - now)}`)),
        el('small', { text: `${level.burners - save.cooking.length} feu${level.burners - save.cooking.length > 1 ? 'x' : ''} libre${level.burners - save.cooking.length > 1 ? 's' : ''}` }),
      ),
    );
  }

  const ready = DISHES.filter((d) => (save.dishes[d.id] ?? 0) > 0);
  if (ready.length > 0) {
    parts.push(sectionTitle('Plats prêts'), el('p', { class: 'house-note', text: '« Servir » donne le plat à un visiteur présent : il gagne de l’amitié et vient manger à table (une photo à prendre !).' }));
    for (const d of ready) {
      const serveButton = el('button', { class: 'button', type: 'button', text: 'Servir' });
      serveButton.addEventListener('click', () => serveDish(ctx, d.id));
      parts.push(
        el(
          'div',
          { class: 'house-dish' },
          el('span', { class: 'house-recipe-foods' }, ...d.ingredients.map((p) => foodIcon(p, 22))),
          el('span', {}, el('strong', { text: `${d.name} ×${save.dishes[d.id]}` }), el('small', { text: `+${dishStars(d)} ♥ à qui le mange` })),
          serveButton,
        ),
      );
    }
  }
  parts.push(...snackPart(ctx));
  if (save.table.length > 0) parts.push(el('p', { class: 'house-note', text: `Sur la table : ${save.table.map((id) => dish(id).name).join(', ')}. Les prochains visiteurs se régaleront.` }));

  const grocery = el('button', { class: `button button-secondary${showGrocery ? ' is-on' : ''}`, type: 'button', text: '🛒 Épicerie' });
  grocery.addEventListener('click', () => {
    showGrocery = !showGrocery;
    ctx.commit();
  });
  const tools = el('div', { class: 'house-actions' }, grocery);
  const nextLevel = KITCHEN_LEVELS[save.kitchenLevel + 1];
  if (nextLevel) {
    const upgrade = el('button', { class: 'button button-secondary', type: 'button' }, `⬆ ${nextLevel.name} · `, price(nextLevel.price));
    upgrade.addEventListener('click', () => {
      if (!confirm(`Améliorer la cuisine en « ${nextLevel.name} » pour ${nextLevel.price} pièces ? Plus de feux, des recettes à ${nextLevel.ingredients} ingrédients et de nouveaux rayons à l’épicerie.`)) return;
      if (upgradeKitchen(save)) ctx.say(`Nouvelle cuisine : ${nextLevel.name} !`);
      else ctx.say('Pas assez de pièces.');
      ctx.commit();
    });
    tools.append(upgrade);
  }
  parts.push(tools);
  if (showGrocery) parts.push(...groceryPart(ctx));

  parts.push(...recipeBook(ctx));

  // Free mixing: tap pantry slots to fill the pot, tap a filled place to take the food back.
  pot = pot.filter((id, i) => pot.slice(0, i + 1).filter((x) => x === id).length <= (save.pantry[id] ?? 0)).slice(0, level.ingredients);
  const places = Array.from({ length: level.ingredients }, (_, i) => {
    const id = pot[i];
    const placeButton = el('button', { class: `house-pot-place${id ? ' is-filled' : ''}`, type: 'button', 'aria-label': id ? `Retirer ${ingredient(id).name}` : 'Place libre' }, ...(id ? [foodIcon(id, 30)] : []));
    placeButton.disabled = !id;
    placeButton.addEventListener('click', () => {
      pot.splice(i, 1);
      ctx.commit();
    });
    return placeButton;
  });
  const cookButton = el('button', { class: 'button', type: 'button', text: 'Cuisiner' });
  cookButton.disabled = pot.length < 2;
  cookButton.addEventListener('click', () => {
    if (startCooking(ctx, pot)) pot = [];
    ctx.commit(true);
  });
  parts.push(
    sectionTitle('Marmite libre'),
    el('p', { class: 'house-note', text: 'Pour cuisiner sans le livre : mets des aliments du garde-manger dans la marmite.' }),
    el('div', { class: 'house-pot' }, el('strong', { text: 'Marmite' }), el('div', { class: 'house-pot-places' }, ...places), cookButton),
  );

  parts.push(sectionTitle('Garde-manger'));
  const stocked = INGREDIENTS.filter((p) => (save.pantry[p.id] ?? 0) > 0);
  if (stocked.length === 0) parts.push(el('p', { class: 'house-note', text: 'Vide pour l’instant : récolte le jardin ou passe à l’épicerie.' }));
  else {
    const slots = stocked.map((p) => {
      const left = (save.pantry[p.id] ?? 0) - pot.filter((id) => id === p.id).length;
      const slot = el('button', { class: `house-slot is-${p.kind}`, type: 'button', title: p.name, 'aria-label': `${p.name}, ${left}` }, foodIcon(p.id, 30), el('span', { class: 'house-slot-name', text: p.name }), el('span', { class: 'house-slot-count', text: `${left}` }));
      slot.disabled = left <= 0 || pot.length >= level.ingredients;
      slot.addEventListener('click', () => {
        pot.push(p.id);
        ctx.commit();
      });
      return slot;
    });
    parts.push(
      el('div', { class: 'house-inventory' }, ...slots),
      el('p', { class: 'house-legend' }, el('span', { class: 'is-garden', text: 'du jardin' }), el('span', { class: 'is-grocery', text: 'de l’épicerie' }), el('span', { class: 'is-rare', text: 'rare' })),
    );
  }
  return parts;
}

/** Cooks and tells how it went; the caller commits. */
function startCooking(ctx: PanelContext, ingredients: IngredientId[]): boolean {
  const result = cook(ctx.save, ingredients, Date.now());
  if (result.ok) ctx.say(result.discovered ? `Nouvelle recette : ${dish(result.dish).name} !` : `${dish(result.dish).name} au feu !`);
  else ctx.say(COOK_REFUSALS[result.reason]);
  return result.ok;
}

/** One dish for everyone at home, once per visit. */
function snackPart(ctx: PanelContext): HTMLElement[] {
  const { save } = ctx;
  if (!canHaveSnack(save)) return [];
  const guests = save.visitors.length;
  const dishes = snackDishes(save);
  const parts: HTMLElement[] = [
    sectionTitle('🍰 Goûter'),
    el('p', { class: 'house-note', text: `Partage un plat avec tes ${guests} amis, une fois par visite : chacun gagne un ♥ de plus, et beaucoup plus si c’est son plat préféré. Il faut ${guests} portions du même plat.` }),
  ];
  if (dishes.length === 0) return parts;
  parts.push(
    el(
      'div',
      { class: 'house-actions' },
      ...dishes.map((id) => {
        const button = el('button', { class: 'button', type: 'button', text: `Goûter : ${dish(id).name}` });
        button.addEventListener('click', () => {
          const reactions = haveSnack(save, id);
          if (!reactions) return;
          ctx.snack(reactions, id);
          ctx.commit(true);
        });
        return button;
      }),
    ),
  );
  return parts;
}

function groceryPart(ctx: PanelContext): HTMLElement[] {
  const { save } = ctx;
  const shelves = STAPLES.filter((s) => s.level <= save.kitchenLevel).map((s) => {
    const button = el('button', { class: 'house-seed', type: 'button' }, foodIcon(s.id, 30), el('span', { text: s.name }), el('small', {}, `×${STAPLE_PACK} · `, price(s.price)));
    button.addEventListener('click', () => {
      ctx.say(buyStaple(save, s.id) ? `+${STAPLE_PACK} ${s.name.toLowerCase()} au garde-manger` : 'Pas assez de pièces.');
      ctx.commit();
    });
    return button;
  });
  const later = KITCHEN_LEVELS.slice(save.kitchenLevel + 1)
    .map((level, i) => {
      const names = STAPLES.filter((s) => s.level === save.kitchenLevel + 1 + i).map((s) => s.name.toLowerCase());
      return names.length > 0 ? `Avec « ${level.name} » : ${names.join(', ')}.` : '';
    })
    .filter(Boolean);
  return [
    sectionTitle('Épicerie'),
    el('p', { class: 'house-note', text: 'Le jardin donne le frais, l’épicerie le reste. Les plats qui en utilisent rapportent plus d’amitié.' }),
    el('div', { class: 'house-seeds' }, ...shelves),
    ...later.map((line) => el('p', { class: 'house-note', text: line })),
  ];
}

type BookTab = 'ready' | 'missing' | 'later';

const BOOK_TABS: { id: BookTab; label: string; empty: string }[] = [
  { id: 'ready', label: 'Prêtes', empty: 'Rien de prêt pour l’instant : « À compléter » dit quoi récolter ou acheter.' },
  { id: 'missing', label: 'À compléter', empty: 'Tout est prêt à cuisiner !' },
  { id: 'later', label: 'Plus tard', empty: 'Ta cuisine fait déjà toutes les recettes.' },
];

/** The tab a recipe falls in: cookable now, short of food, or waiting for a better kitchen. */
function bookTabOf(save: HouseSave, d: Dish): BookTab {
  if (d.level > save.kitchenLevel + 1) return 'later';
  return missingFor(save, d).length > 0 ? 'missing' : 'ready';
}

/** Every recipe as a tile, under three tabs; a tile opens its card. */
function recipeBook(ctx: PanelContext): HTMLElement[] {
  const { save } = ctx;
  const byTab = (tab: BookTab) => DISHES.filter((d) => bookTabOf(save, d) === tab);
  const tabs = el('div', { class: 'house-tabs', role: 'tablist' });
  for (const tab of BOOK_TABS) {
    const button = el('button', { class: `house-tab${tab.id === bookTab ? ' is-active' : ''}`, type: 'button', role: 'tab', 'aria-selected': String(tab.id === bookTab) }, `${tab.label} `, el('span', { class: 'house-tab-count', text: `${byTab(tab.id).length}` }));
    button.addEventListener('click', () => {
      bookTab = tab.id;
      ctx.commit();
    });
    tabs.append(button);
  }
  const shown = byTab(bookTab).sort((a, b) => (bookTab === 'later' ? a.level - b.level : missingFor(save, a).length - missingFor(save, b).length));
  return [
    sectionTitle(`📖 Livre de recettes · ${save.known.length}/${DISHES.length} cuisinées`),
    tabs,
    shown.length > 0
      ? el('div', { class: 'house-recipe-grid' }, ...shown.map((d) => recipeTile(ctx, d)))
      : el('p', { class: 'house-note', text: BOOK_TABS.find((t) => t.id === bookTab)!.empty }),
  ];
}

function recipeTile(ctx: PanelContext, d: Dish): HTMLElement {
  const { save } = ctx;
  const missing = missingFor(save, d);
  const foods = d.ingredients.map((id) => {
    const icon = foodIcon(id, 20);
    if (missing.includes(id)) icon.classList.add('is-missing');
    return icon;
  });
  const hint = bookTabOf(save, d) === 'missing' ? `manque ${missing.length}` : bookTabOf(save, d) === 'later' ? KITCHEN_LEVELS[d.level - 1].name : `+${dishStars(d)} ♥`;
  const tile = el(
    'button',
    { class: `house-recipe-tile is-${bookTabOf(save, d)}`, type: 'button', 'aria-label': d.name },
    el('span', { class: 'house-recipe-foods' }, ...foods),
    el('strong', { text: d.name }),
    el('small', { text: hint }),
  );
  tile.addEventListener('click', () => openRecipe(ctx, d));
  return tile;
}

/** The recipe card: each ingredient, what is short and where to find it, and the button that cooks. */
function openRecipe(ctx: PanelContext, d: Dish): void {
  const { save } = ctx;
  const block = cookBlock(save, d);
  const needed = (id: IngredientId) => d.ingredients.filter((x) => x === id).length;
  const rows = [...new Set(d.ingredients)].map((id) => {
    const have = save.pantry[id] ?? 0;
    const short = have < needed(id);
    return el(
      'li',
      { class: `house-gift-row${short ? ' is-short' : ''}` },
      foodIcon(id, 32),
      el('span', {}, el('b', { text: `${needed(id) > 1 ? `${needed(id)} × ` : ''}${ingredient(id).name}` }), el('small', { text: short ? `il en manque · ${ingredientSource(save, id)}` : `✓ ${have} au garde-manger` })),
    );
  });
  const status =
    block === 'level' ? `Il faut « ${KITCHEN_LEVELS[d.level - 1].name} » pour ce plat.` : block === 'busy' ? 'Tous les feux sont occupés : attends qu’un plat soit prêt.' : null;
  const close = el('button', { class: 'button button-secondary', type: 'button', text: 'Fermer' });
  const actions = el('div', { class: 'house-actions' }, close);
  if (block !== 'level' && block !== 'missing') {
    const cookButton = el('button', { class: 'button', type: 'button', text: 'Cuisiner' });
    cookButton.disabled = block === 'busy';
    cookButton.addEventListener('click', () => {
      dialog.remove();
      startCooking(ctx, d.ingredients);
      ctx.commit(true);
    });
    actions.prepend(cookButton);
  }
  const dialog = el(
    'div',
    { class: 'house-dialog', role: 'dialog', 'aria-label': d.name },
    el(
      'div',
      { class: 'house-news' },
      el('strong', {}, d.name, ...(save.known.includes(d.id) ? [] : [el('span', { class: 'house-recipe-new', text: 'jamais cuisinée' })])),
      el('small', { class: 'house-recipe-meta', text: `+${dishStars(d)} ♥ à qui le mange · ${d.cookMinutes} min de cuisson` }),
      el('ul', { class: 'house-gift-list' }, ...rows),
      ...(status ? [el('p', { class: 'house-note', text: status })] : []),
      actions,
    ),
  );
  close.addEventListener('click', () => dialog.remove());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.remove();
  });
  document.body.append(dialog);
}

/** Where an ingredient comes from, short enough for a recipe line. */
function ingredientSource(save: HouseSave, id: IngredientId): string {
  const garden = PLANTS.find((p) => p.id === id);
  if (garden?.rare) return 'graine rare laissée par un visiteur';
  if (garden) return garden.seasons ? `jardin, ${garden.seasons.map((s) => SEASON_NAMES[s].toLowerCase()).join(' et ')}` : 'jardin';
  const staple = STAPLES.find((s) => s.id === id);
  if (staple) return staple.level > save.kitchenLevel ? `épicerie, avec « ${KITCHEN_LEVELS[staple.level].name} »` : 'épicerie';
  const giver = CHARACTERS.find((c) => c.rare === id);
  return giver ? `cadeau de ${giver.name}` : 'rare';
}

const COOK_REFUSALS: Record<'nothing' | 'level' | 'missing' | 'busy', string> = {
  nothing: 'Ce mélange ne donne rien… Les aliments sont gardés, essaie autre chose !',
  level: 'Bonne idée, mais il faut une meilleure cuisine pour ce plat.',
  missing: 'Il manque des aliments.',
  busy: 'Tous les feux sont occupés.',
};

function serveDish(ctx: PanelContext, id: DishId): void {
  const result = serve(ctx.save, id);
  if (!result) {
    ctx.say('La table est pleine : attends les prochains visiteurs.');
    return;
  }
  if (result.eater === null) ctx.say('Personne à la maison : le plat attend sur la table.');
  else {
    const name = CHARACTERS.find((c) => c.id === result.eater)!.name;
    ctx.say(result.ordered ? `Commande servie à ${name} ! +${ORDER_STARS} ♥ en bonus` : result.favourite ? `${name} adore ce plat ! C’est le moment d’une photo !` : `${name} va goûter ton plat.`);
    if (result.newChapter) ctx.say(`${name} : chapitre ${result.newChapter} débloqué !`);
    ctx.eat(result.eater);
  }
  ctx.commit(true);
}

// -----------------------------------------------
// DECORATION (every open room)
// -----------------------------------------------

let decorSpot: { room: RoomId; spot: number } | null = null;

function decorPart(ctx: PanelContext, room: RoomId): HTMLElement[] {
  const { save } = ctx;
  const pieces = FURNITURE.filter((f) => f.room === room);
  const spots = save.placed[room].map((current, spot) => {
    const picking = decorSpot?.room === room && decorSpot.spot === spot;
    const button = el(
      'button',
      { class: `house-decor-spot${current ? '' : ' is-empty'}${picking ? ' is-active' : ''}`, type: 'button' },
      ...(current
        ? [spriteCanvas(furnitureArt(current, save.luxeOn.includes(current)), 1.2), el('strong', { text: furnitureName(current) }), el('small', { text: `Pose : ${POSES[pieceOf(current).pose].name}` })]
        : [el('b', { text: '+' }), el('small', { text: 'Emplacement libre' })]),
    );
    button.addEventListener('click', () => {
      decorSpot = picking ? null : { room, spot };
      ctx.commit();
    });
    return button;
  });
  const parts: HTMLElement[] = [sectionTitle('Décoration'), el('div', { class: 'house-decor' }, ...spots)];
  if (decorSpot?.room === room) {
    const spot = decorSpot.spot;
    const choices = pieces.map((piece) => {
      const owned = save.owned.includes(piece.id);
      const button = el(
        'button',
        { class: 'house-seed', type: 'button' },
        spriteCanvas(FURNITURE_ART[piece.id], 1),
        el('span', { text: piece.name }),
        el('small', {}, ...(owned ? [save.placed[room][spot] === piece.id ? 'posé ici' : 'à toi'] : [price(piece.price)])),
      );
      button.addEventListener('click', () => {
        if (!owned) {
          if (!buyFurniture(save, piece.id)) {
            ctx.say('Pas assez de pièces.');
            return;
          }
          ctx.say(`${piece.name} : nouvelle pose « ${POSES[piece.pose].name} » !`);
        }
        place(save, room, spot, piece.id);
        decorSpot = null;
        ctx.commit(true);
      });
      return button;
    });
    const remove = el('button', { class: 'button button-secondary', type: 'button', text: 'Laisser vide' });
    remove.addEventListener('click', () => {
      place(save, room, spot, null);
      decorSpot = null;
      ctx.commit(true);
    });
    parts.push(el('div', { class: 'house-seeds' }, ...choices), remove);
  }
  return parts;
}

// -----------------------------------------------
// LUXURY VERSIONS: bought once, then switched on and off at will
// -----------------------------------------------

/** Largest side of a sprite in the luxury cards, in CSS pixels. */
const LUXE_CARD_SIZE = 64;

function fitted(sprite: Sprite): HTMLCanvasElement {
  const side = Math.max(sprite.pixels.length, ...sprite.pixels.map((row) => row.length));
  return spriteCanvas(sprite, Math.min(1.8, LUXE_CARD_SIZE / side));
}

function luxePart(ctx: PanelContext, room: RoomId): HTMLElement[] {
  const { save } = ctx;
  const pieces = FURNITURE.filter((f) => f.room === room && save.owned.includes(f.id));
  if (pieces.length === 0) return [];
  const cards = pieces.map((piece) => {
    const bought = save.luxe.includes(piece.id);
    const on = save.luxeOn.includes(piece.id);
    const card = el(
      'button',
      { class: 'house-luxe-card', type: 'button' },
      fitted(bought && !on ? FURNITURE_ART[piece.id] : luxeArt(piece.id)),
      el('span', {}, el('strong', { text: piece.name }), el('small', { text: !bought ? 'Version de luxe' : on ? 'Version de luxe : touche pour remettre l’autre' : 'Version simple : touche pour remettre le luxe' })),
      bought ? el('span', { text: on ? '✨' : '' }) : price(luxePrice(piece)),
    );
    card.addEventListener('click', () => {
      if (bought) {
        toggleLuxe(save, piece.id);
        ctx.commit(true);
        return;
      }
      if (!confirm(`Acheter la version de luxe « ${piece.name} » pour ${luxePrice(piece)} pièces ?`)) return;
      if (!buyLuxe(save, piece.id)) {
        ctx.say(`Il te manque ${luxePrice(piece) - coins()} pièces.`);
        return;
      }
      ctx.say(`${piece.name} : version de luxe ! ✨`);
      ctx.commit(true);
    });
    return card;
  });
  return [sectionTitle('✨ Version de luxe'), el('div', { class: 'house-luxe-list' }, ...cards)];
}

// -----------------------------------------------
// ROOM STYLE: wallpaper, floor, wall decorations
// -----------------------------------------------

let styleOpen: { room: RoomId; part: 'wall' | 'floor' | number } | null = null;

function stylePart(ctx: PanelContext, room: RoomId): HTMLElement[] {
  const { save } = ctx;
  const style = save.style[room];
  const isOpen = (part: 'wall' | 'floor' | number) => styleOpen?.room === room && styleOpen.part === part;
  const toggle = (part: 'wall' | 'floor' | number) => {
    styleOpen = isOpen(part) ? null : { room, part };
    ctx.commit();
  };
  /** Buys the item if needed, then applies it; false when coins are missing. */
  const take = (id: string, price: number, name: string): boolean => {
    if (save.ownedStyles.includes(id)) return true;
    if (!confirm(`Acheter « ${name} » pour ${price} pièces ? Tu pourras l’utiliser dans toutes les pièces.`)) return false;
    if (!spend(price)) {
      ctx.say('Pas assez de pièces.');
      return false;
    }
    save.ownedStyles.push(id);
    return true;
  };
  const label = (owned: boolean, used: boolean, cost: number) => el('small', {}, ...(used ? ['posé ici'] : owned ? ['à toi'] : [price(cost)]));

  const finishChoices = (part: 'wall' | 'floor', list: Finish[]) => {
    const current = style[part];
    const original = el('button', { class: `house-swatch-choice${current === null ? ' is-on' : ''}`, type: 'button' }, el('span', { class: 'house-swatch is-original', text: '↺' }), el('span', { text: 'D’origine' }));
    original.addEventListener('click', () => {
      style[part] = null;
      styleOpen = null;
      ctx.commit(true);
    });
    return el(
      'div',
      { class: 'house-seeds' },
      original,
      ...list.map((finish) => {
        const owned = save.ownedStyles.includes(finish.id);
        const button = el('button', { class: `house-swatch-choice${current === finish.id ? ' is-on' : ''}`, type: 'button' }, el('span', { class: 'house-swatch', style: `background:${finish.css}` }), el('span', { text: finish.name }), label(owned, current === finish.id, finish.price));
        button.addEventListener('click', () => {
          if (!take(finish.id, finish.price, finish.name)) return;
          style[part] = finish.id;
          styleOpen = null;
          ctx.commit(true);
        });
        return button;
      }),
    );
  };

  const row = (part: 'wall' | 'floor', title: string, finish: Finish | undefined) =>
    el('button', { class: `house-style-row${isOpen(part) ? ' is-active' : ''}`, type: 'button' }, el('span', { class: 'house-swatch', style: finish ? `background:${finish.css}` : '' }), el('strong', { text: title }), el('small', { text: finish?.name ?? 'D’origine' }));
  const wallRow = row('wall', 'Papier peint', wallpaper(style.wall));
  wallRow.addEventListener('click', () => toggle('wall'));
  const floorRow = row('floor', 'Sol', floor(style.floor));
  floorRow.addEventListener('click', () => toggle('floor'));

  const decoSpots = style.decos.map((id, spot) => {
    const deco = wallDeco(id);
    const button = el(
      'button',
      { class: `house-decor-spot${deco ? '' : ' is-empty'}${isOpen(spot) ? ' is-active' : ''}`, type: 'button' },
      ...(deco ? [spriteCanvas(deco.sprite, 2), el('strong', { text: deco.name })] : [el('b', { text: '+' }), el('small', { text: spot === 0 ? 'Mur de gauche' : 'Mur de droite' })]),
    );
    button.addEventListener('click', () => toggle(spot));
    return button;
  });

  const parts: HTMLElement[] = [sectionTitle('Murs et sol'), el('div', { class: 'house-style-rows' }, wallRow, floorRow)];
  if (isOpen('wall')) parts.push(finishChoices('wall', WALLPAPERS));
  if (isOpen('floor')) parts.push(finishChoices('floor', FLOORS));
  parts.push(sectionTitle('Décos murales'), el('div', { class: 'house-decor' }, ...decoSpots));
  const openSpot = typeof styleOpen?.part === 'number' && styleOpen.room === room ? styleOpen.part : null;
  if (openSpot !== null) {
    const choices = WALL_DECOS.filter((deco) => !deco.reward || save.ownedStyles.includes(deco.id)).map((deco) => {
      const owned = save.ownedStyles.includes(deco.id);
      const used = style.decos[openSpot] === deco.id;
      const button = el('button', { class: 'house-seed', type: 'button' }, spriteCanvas(deco.sprite, 2), el('span', { text: deco.name }), label(owned, used, deco.price));
      button.addEventListener('click', () => {
        if (!take(deco.id, deco.price, deco.name)) return;
        style.decos = style.decos.map((d, i) => (i === openSpot ? deco.id : d === deco.id ? null : d));
        styleOpen = null;
        ctx.commit(true);
      });
      return button;
    });
    const remove = el('button', { class: 'button button-secondary', type: 'button', text: 'Laisser le mur vide' });
    remove.addEventListener('click', () => {
      style.decos[openSpot] = null;
      styleOpen = null;
      ctx.commit(true);
    });
    parts.push(el('div', { class: 'house-seeds' }, ...choices), remove);
  }
  return parts;
}

function pieceOf(id: FurnitureId) {
  return FURNITURE.find((f) => f.id === id)!;
}

function furnitureName(id: FurnitureId): string {
  return pieceOf(id).name;
}

// -----------------------------------------------
// ALBUM
// -----------------------------------------------

function albumPanel(ctx: PanelContext): HTMLElement[] {
  const { save } = ctx;
  const poses = availablePoses(save);
  const met = CHARACTERS.filter((c) => save.friends[c.id].met);
  const unknown = CHARACTERS.filter((c) => !save.friends[c.id].met);
  const cards = met.map((c) => {
    const friend = save.friends[c.id];
    const unlocked = chaptersUnlocked(friend.stars);
    const next = CHAPTER_STARS[unlocked];
    const previous = unlocked === 0 ? 0 : CHAPTER_STARS[unlocked - 1];
    const progress = next === undefined ? 1 : (friend.stars - previous) / (next - previous);
    const chapters = CHAPTER_STARS.map((_, index) => {
      const number = index + 1;
      const isNew = number <= unlocked && number > friend.chaptersRead;
      const button = el('button', { class: `house-chapter${isNew ? ' is-new' : ''}`, type: 'button', text: number <= unlocked ? `Chapitre ${number}` : `🔒 ${CHAPTER_STARS[index]} ♥` });
      button.disabled = number > unlocked;
      button.addEventListener('click', () => ctx.readChapter(c, number));
      return button;
    });
    const gift = findItem(c.gift);
    const photos = c.poses.map((pose) => {
      const card = photoCard(c, pose, friend.photos[pose] ?? 0);
      if (!friend.photos[pose] && !poses.has(pose)) {
        const needed = FURNITURE.find((f) => f.pose === pose);
        card.querySelector('small')!.textContent = needed ? `Il faut : ${needed.name.toLowerCase()}` : POSES[pose].name;
      }
      return card;
    });
    const favourite = unlocked >= 1 ? `Plat préféré : ${dish(c.favourite).name}` : 'Plat préféré : au chapitre 1';
    return el(
      'article',
      { class: 'house-card' },
      el(
        'div',
        { class: 'house-card-head' },
        companionCanvas(c.look, 56),
        el(
          'div',
          {},
          el('strong', { text: c.name }),
          el('small', { text: c.tagline }),
          el('span', { class: 'house-friendship', title: `${friend.stars} ♥` }, el('span', { style: `width:${Math.round(progress * 100)}%` })),
          el('small', { text: `${friend.stars} ♥ · ${favourite}` }),
        ),
      ),
      el('div', { class: 'house-photos' }, ...photos),
      el('div', { class: 'house-chapters' }, ...chapters),
      el('p', { class: 'house-gift-line', text: unlocked >= 3 ? `🎁 ${gift?.name ?? ''} : dans la garde-robe de ton compagnon !` : `🎁 Au chapitre 3 : ${gift?.name ?? 'un cadeau'}, introuvable en boutique` }),
    );
  });
  const parts: HTMLElement[] = [
    el('h2', { class: 'house-panel-title', text: '📖 Album' }),
    ...cards,
  ];
  parts.push(pairsAlbum(save));
  if (unknown.length > 0) {
    parts.push(
      el(
        'article',
        { class: 'house-card is-unknown' },
        el('strong', { text: `Encore ${unknown.length} visiteur${unknown.length > 1 ? 's' : ''} à rencontrer` }),
        ...unknown.map((c) => el('div', { class: 'house-unknown-row' }, el('span', { class: 'house-silhouette', text: '?' }), el('small', { text: unknownHint(save, c) }))),
      ),
    );
  }
  parts.push(guide('Photographie tes visiteurs et sers-leur des plats pour gagner leur amitié (♥). L’amitié débloque leur histoire, puis un cadeau rare pour ton compagnon.'));
  return parts;
}

/** Friends photographed together: their pair, their stars and their little exchange. */
function pairsAlbum(save: HouseSave): HTMLElement {
  const taken = PAIRS.filter((p) => save.duos[p.id]).length;
  const rows = PAIRS.map((pair) => {
    const [a, b] = pair.friends.map((id) => CHARACTERS.find((x) => x.id === id)!);
    const stars = save.duos[pair.id] ?? 0;
    const bothMet = save.friends[a.id].met && save.friends[b.id].met;
    if (!stars) {
      return el(
        'div',
        { class: 'house-pair is-empty' },
        el('span', { class: 'house-silhouette', text: '?' }),
        el('small', { text: bothMet ? `${a.name} et ${b.name} : quand ils sont là en même temps, ils viennent poser ensemble dans le salon.` : 'Deux amis dont les histoires se croisent…' }),
      );
    }
    return el(
      'div',
      { class: 'house-pair' },
      el('span', { class: 'house-pair-faces' }, companionCanvas(a.look, 40), companionCanvas(b.look, 40)),
      el(
        'span',
        { class: 'house-pair-text' },
        el('strong', {}, `${a.name} & ${b.name} `, el('span', { class: 'house-stars', text: '★'.repeat(stars) + '☆'.repeat(3 - stars) })),
        el('small', { text: `« ${pair.lines[0]} » — « ${pair.lines[1]} »` }),
      ),
    );
  });
  return el('article', { class: 'house-card' }, el('strong', { text: `📸 Photos à deux · ${taken}/${PAIRS.length}` }), ...rows);
}

function unknownHint(save: HouseSave, c: Character): string {
  if (c.season) return `Ne vient qu’${IN_SEASON[c.season]}.`;
  const rooms = c.needs.filter((room) => !save.rooms.includes(room)).map(roomName);
  if (rooms.length > 0) return `Viendra quand ${list(rooms.map((r) => `« ${r} »`))} ${rooms.length > 1 ? 'seront ouvertes' : 'sera ouverte'}.`;
  return 'Passera peut-être à la prochaine visite.';
}

// -----------------------------------------------
// TEXT HELPERS
// -----------------------------------------------

export function duration(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest}`;
}

function roomName(id: RoomId): string {
  return ROOMS.find((r) => r.id === id)!.name;
}

function list(items: string[]): string {
  return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} et ${items.at(-1)}`;
}
