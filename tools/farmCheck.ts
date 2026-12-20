// -----------------------------------------------
// FARM CHECK: the farm's logic, run end to end without a screen; every rule that must never break
// -----------------------------------------------
// node tools/farm-check.mjs   (prints each check, exits with an error when one fails)

const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: () => null,
  length: 0,
};

import { mulberry32 } from '../src/random';
import { GIVEN_PARCELS, MAP_H, MAP_W, PARCEL_COUNT, PARCEL_STEPS } from '../src/games/farm/data/land';
import { PROJECTS, inSeason, project } from '../src/games/farm/data/projects';
import { FISH, FISH_MINUTES, POND_SIZE } from '../src/games/farm/data/fish';
import { PLACEABLES, TREE_YIELDS, placeable } from '../src/games/farm/data/placeables';
import { ANIMALS } from '../src/games/farm/data/animals';
import { CROPS } from '../src/games/farm/data/crops';
import { RECIPES } from '../src/games/farm/data/machines';
import { QUESTS } from '../src/games/farm/data/quests';
import type { ItemId, PlaceableId, TreeId, Unlock } from '../src/games/farm/data/types';
import { CHARM_STEPS, MAX_DECOR_CHARM, charmOf, totalCharm } from '../src/games/farm/data/charm';
import { WalkMap, isWalkable } from '../src/games/farm/farmPaths';
import { FarmStrollers, strollerCap, strollerTip } from '../src/games/farm/farmStrollers';
import { PITY, PRIZES, TREASURES, TREASURE_LEVEL, treasureOf, type Prize, type TreasureId } from '../src/games/farm/data/parcels';
import { ITEMS } from '../src/games/farm/data/items';
import {
  buyAndPlace, buyRefusal, capOf, penSize, decorShopList, ensureGifts, priceOf, canBuyBack, decorSellPrice, sellObject, sellStored, canPerch, canStand, ensureMailbox, footprint, freePerchNear, freeSpotNear, gateTile, isOwned, isRoad, moveObject, newFarm, objectAt, storeObject, buyParcel, isOpenLand, openBottom, parcelOffers, roadEndRow,
} from '../src/games/farm/farmMap';
import { CART_BACK_MINUTES, ORDER_WEIGHTS, TRAIN_WAGON_MAX, averageOrderNuts, deliverCart, drawItem, isTrainGood, loadWagon, orderable, refillCart, rollCart, rollOrder, wagonPay } from '../src/games/farm/farmOrders';
import { deliverMail, hasRareLooks, isPrizeOpen, openParcel, treasureLevel, restyleAnimal, welcomeBreed } from '../src/games/farm/farmParcels';
import { buyAnimal, buyPenStep, nextPenStep, collectMachine, collectPen, collectTree, feedPen, harvest, hungryAnimals, queueRecipe, sow } from '../src/games/farm/farmProduction';
import { loadFarm, saveFarm, type FarmSave } from '../src/games/farm/farmSave';
import { joinIndex, joinMask, nextSkin, restyleRun, skinOf } from '../src/games/farm/farmJoins';
import { JOIN_EAST, JOIN_WEST } from '../src/games/farm/data/skins';
import { MINUTE_MS } from '../src/games/farm/farmTime';
import { claimQuest, dailyTaskCount, finishStage, giveToProject, isProjectOpen, isStageFilled, settle } from '../src/games/farm/farmProgress';
import { catchFish, caught, refillPond } from '../src/games/farm/farmFishing';
import { MAX_LEVEL, xpToNext } from '../src/games/farm/data/levels';
import { DECOR_STYLES, STYLES, stylePrice } from '../src/games/farm/data/styles';
import { buyStyle, styleRefusal, stylesFor, wearStyle } from '../src/games/farm/farmStyles';
import { barnGroups, whereFrom } from '../src/games/farm/farmBarn';
import { AMBIANCES } from '../src/games/farm/data/ambiances';
import { currentAmbiance, markAmbiancesAnnounced, ownsAmbiance, unannouncedAmbiances, wearAmbiance } from '../src/games/farm/farmAmbiance';

let failures = 0;
function check(name: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? ` - ${detail}` : ''}`);
  if (!ok) failures++;
}

const now = Date.UTC(2026, 10, 15, 12);
/** The middle of lot 1's farm (the starting parcels), where the tests build. */
const MID = MAP_W / 2;

/** Buys and places a placeable on the first free spot near the middle. */
function placeAnywhere(farm: FarmSave, id: 'cookiery' | 'mill' | 'coop') {
  const [w, h] = id === 'coop' ? [3, 3] : [2, 2];
  const spot = freeSpotNear(farm, MID, MID, w, h);
  return spot ? buyAndPlace(farm, id, spot[0], spot[1], 0, now) : null;
}

// -----------------------------------------------
// SAVE: a new farm survives a save and a load; an old one is migrated
// -----------------------------------------------
{
  const farm = newFarm(now);
  saveFarm(farm);
  const back = loadFarm()!;
  check('a new farm reloads the same', JSON.stringify(back) === JSON.stringify({ ...farm, nextUid: back.nextUid, nextOrderId: back.nextOrderId }));
  check('a new farm has its mailbox and a welcome parcel', back.objects.some((o) => o.type === 'mailbox') && back.mail.waiting === 1);

  // A farm from before the parcels: no mail, no album, no mailbox, pens without breeds.
  const old = JSON.parse(JSON.stringify(farm)) as Record<string, unknown>;
  delete old.mail;
  delete old.album;
  delete old.waitingBreeds;
  old.objects = (old.objects as { type: string }[]).filter((o) => o.type !== 'mailbox');
  store.set('mini-jeux.save', JSON.stringify({ app: 'mini-jeux', version: 1, games: { farm: old } }));
  const migrated = loadFarm()!;
  ensureMailbox(migrated);
  check('an old farm gets mail, an album and a mailbox', migrated.mail.waiting === 1 && Array.isArray(migrated.album) && migrated.objects.some((o) => o.type === 'mailbox'));
  // A version 1 farm at level 9 with 900 XP of 950 keeps the same share of the new bar.
  store.set('mini-jeux.save', JSON.stringify({ app: 'mini-jeux', version: 1, games: { farm: { ...old, version: 1, level: 9, xp: 900 } } }));
  const rescaled = loadFarm()!;
  check('an old save keeps its share of the XP bar', rescaled.xp === Math.round((900 / 950) * xpToNext(9)!), `${rescaled.xp} / ${xpToNext(9)}`);
  saveFarm(rescaled);
  check('the share is converted only once', loadFarm()!.xp === rescaled.xp);}

// -----------------------------------------------
// A FULL FARM still gets its mailbox, at the gate
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.objects = farm.objects.filter((o) => o.type !== 'mailbox');
  let uid = 10_000;
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (canStand(farm, x, y, 1, 1)) farm.objects.push({ uid: uid++, type: 'fence', x, y, rot: 0 });
  ensureMailbox(farm);
  const box = farm.objects.find((o) => o.type === 'mailbox');
  check('a full farm gets its mailbox at the gate', !!box && !isOwned(farm, box.x, box.y));
}

// -----------------------------------------------
// NO TWO THINGS ON ONE TILE after placing many
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.nuts = 1e6;
  farm.level = 15;
  const random = mulberry32(3);
  const ids = ['field', 'cookiery', 'mill', 'bakery', 'coop', 'cowshed', 'fence', 'bench', 'well', 'pond'] as const;
  for (let i = 0; i < 400; i++) buyAndPlace(farm, ids[i % ids.length], Math.floor(random() * MAP_W), Math.floor(random() * MAP_H), (Math.floor(random() * 4) as 0 | 1 | 2 | 3), now);
  const taken = new Set<string>();
  let overlap = false;
  for (const o of farm.objects) {
    const [w, h] = footprint(o);
    for (let y = o.y; y < o.y + h; y++) for (let x = o.x; x < o.x + w; x++) {
      if (taken.has(`${x},${y}`)) overlap = true;
      taken.add(`${x},${y}`);
    }
  }
  check('nothing overlaps after 400 placements', !overlap, `${farm.objects.length} objects`);
}

// -----------------------------------------------
// PRODUCTION: a field, a machine, a pen, end to end
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.level = 6;
  farm.nuts = 5000;
  const field = farm.objects.find((o) => o.type === 'field')!;
  const gain = harvest(farm, field, now);
  check('a ripe field gives its yield', gain?.count === 2 && (farm.stock.wheat ?? 0) === 2);
  check('an empty field sows and grows', sow(farm, field, 'wheat', now) && harvest(farm, field, now) === null && harvest(farm, field, now + 2 * MINUTE_MS)?.count === 2);
  const cookiery = placeAnywhere(farm, 'cookiery');
  farm.stock = { wheat: 20, corn: 10 };
  const queued = cookiery !== null && queueRecipe(farm, cookiery, 'chickenFeed', now) && queueRecipe(farm, cookiery, 'chickenFeed', now);
  check('a machine takes two recipes, not a third', queued && !queueRecipe(farm, cookiery!, 'chickenFeed', now));
  const made = collectMachine(farm, cookiery!, now + 10 * MINUTE_MS);
  check('the tray gives what was made', made.length === 1 && made[0].count === 6);
  // Feeds left the mill (docs/ferme.md 17): it refuses them, but a feed already in an old save's mill still finishes.
  const mill = placeAnywhere(farm, 'mill')!;
  farm.stock = { wheat: 20, corn: 10 };
  check('the mill no longer makes feed', !queueRecipe(farm, mill, 'chickenFeed', now));
  mill.queue!.push({ item: 'chickenFeed', readyAt: now });
  const before = farm.stock.chickenFeed ?? 0;
  check('a feed already in the mill finishes', collectMachine(farm, mill, now).length === 1 && (farm.stock.chickenFeed ?? 0) === before + 6);
  const coop = placeAnywhere(farm, 'coop')!;
  buyAnimal(farm, coop);
  buyAnimal(farm, coop);
  farm.stock = { chickenFeed: 10 };
  const fed = feedPen(farm, coop, now);
  const eggs = collectPen(farm, coop, now + 20 * MINUTE_MS);
  check('hens eat, then lay', fed === 2 && eggs?.count === 2);

  // One meal, one timer (Eloise, 17/11): a late hen or a missing feed waits for the next meal, the pen never splits.
  feedPen(farm, coop, now);
  buyAnimal(farm, coop);
  check('a hen bought during a meal cannot be fed', feedPen(farm, coop, now + MINUTE_MS) === 0 && hungryAnimals(coop) === 0);
  check('the meal gives only the hens that ate', collectPen(farm, coop, now + 20 * MINUTE_MS)?.count === 2 && hungryAnimals(coop) === 3);
  farm.stock = { chickenFeed: 2 };
  check('short of feed, the first hens eat and the rest wait', feedPen(farm, coop, now) === 2 && hungryAnimals(coop) === 0);
  check('nothing is ready before the meal is over', collectPen(farm, coop, now + 19 * MINUTE_MS) === null);
  farm.stock = { chickenFeed: 3 };
  collectPen(farm, coop, now + 20 * MINUTE_MS);
  feedPen(farm, coop, now + 21 * MINUTE_MS);
  check('the next meal takes the whole pen at once', collectPen(farm, coop, now + 41 * MINUTE_MS)?.count === 3);
}

// -----------------------------------------------
// PENS FROM VERSION 3: one timer per animal becomes one meal per pen
// -----------------------------------------------
{
  const farm = newFarm(now);
  const old = JSON.parse(JSON.stringify(farm)) as Record<string, unknown>;
  const late = now + 12 * MINUTE_MS;
  (old.objects as unknown[]).push({ uid: 9000, type: 'coop', x: 1, y: 1, rot: 0, animals: [now + 10 * MINUTE_MS, -1, late], breeds: [null, 'goldenHen', null] });
  store.set('mini-jeux.save', JSON.stringify({ app: 'mini-jeux', version: 1, games: { farm: { ...old, version: 3 } } }));
  const coop = loadFarm()!.objects.find((o) => o.uid === 9000)!;
  check('an old pen keeps its animals and breeds, the eating ones first', JSON.stringify(coop.animals) === JSON.stringify([null, null, 'goldenHen']), JSON.stringify(coop.animals));
  check('an old pen shares one meal, ready with its last animal', coop.fed === 2 && coop.readyAt === late);
}

// -----------------------------------------------
// TALL DECORATIONS FROM VERSION 4: on their base row, drawn where they were
// -----------------------------------------------
{
  const farm = newFarm(now);
  const old = JSON.parse(JSON.stringify(farm)) as Record<string, unknown>;
  (old.objects as unknown[]).push({ uid: 9100, type: 'well', x: 3, y: 4, rot: 1 }, { uid: 9101, type: 'flowerPot', x: 3, y: 4, rot: 0, on: 9100 });
  store.set('mini-jeux.save', JSON.stringify({ app: 'mini-jeux', version: 1, games: { farm: { ...old, version: 4 } } }));
  const back = loadFarm()!;
  const well = back.objects.find((o) => o.uid === 9100)!;
  const pot = back.objects.find((o) => o.uid === 9101);
  check('an old well stands on its bottom row', well.y === 5 && JSON.stringify(footprint(well)) === '[2,1]');
  check('what sat on the well stays on it', pot?.on === 9100 && pot.y === well.y);
  saveFarm(back);
  check('the well moves down only once', loadFarm()!.objects.find((o) => o.uid === 9100)!.y === 5);
}

// -----------------------------------------------
// RARE LOOKS (Flo, 17/11): a breed found in a parcel dresses one animal of a full pen, and comes back when taken off
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.level = 8;
  farm.nuts = 100_000;
  const coop = placeAnywhere(farm, 'coop')!;
  for (let i = 0; i < 6; i++) buyAnimal(farm, coop);
  check('a full pen leaves a found breed waiting', !welcomeBreed(farm, 'goldenHen') && farm.waitingBreeds.join() === 'goldenHen');
  check('with a breed of its kind, the pen shows looks', hasRareLooks(farm, coop));
  check('a plain hen puts on the waiting breed', restyleAnimal(farm, coop, 2) === 'goldenHen' && coop.animals![2] === 'goldenHen' && farm.waitingBreeds.length === 0);
  check('the breed dresses one hen only', restyleAnimal(farm, coop, 3) === undefined && coop.animals![3] === null);
  check('taking it off gives it back', restyleAnimal(farm, coop, 2) === null && farm.waitingBreeds.join() === 'goldenHen');
  restyleAnimal(farm, coop, 4);
  farm.stock = { chickenFeed: 6 };
  feedPen(farm, coop, now);
  const eggs = collectPen(farm, coop, now + 20 * MINUTE_MS, () => 0);
  check('the worn breed gives its bonus', eggs?.count === 7, `${eggs?.count} eggs`);
  const cows = placeAnywhere(farm, 'coop')!;
  cows.type = 'cowshed';
  cows.animals = [null];
  check('a hen breed is no look for a cow', !hasRareLooks(farm, cows) && restyleAnimal(farm, cows, 0) === undefined);
}

// -----------------------------------------------
// PARCELS: the pity rule holds, the rarities come out near their weights, rare animals join their pen
// -----------------------------------------------
{
  const farm: FarmSave = newFarm(now);
  farm.level = 8;
  farm.nuts = 100_000;
  placeAnywhere(farm, 'coop');
  farm.mail.waiting = 3000;
  const random = mulberry32(11);
  let plainRun = 0;
  let worstRun = 0;
  const seen: Record<string, number> = {};
  for (let i = 0; i < 3000; i++) {
    const opened = openParcel(farm, random)!;
    seen[opened.rarity] = (seen[opened.rarity] ?? 0) + 1;
    plainRun = opened.rarity === 'common' ? plainRun + 1 : 0;
    worstRun = Math.max(worstRun, plainRun);
  }
  check(`never more than ${PITY - 1} plain parcels in a row`, worstRun <= PITY - 1, `worst run ${worstRun}`);
  check('rarities near their weights', seen.common / 3000 > 0.5 && seen.common / 3000 < 0.66 && (seen.legendary ?? 0) > 20, JSON.stringify(seen));
  const pen = farm.objects.find((o) => o.type === 'coop')!;
  check('rare hens join their pen', pen.animals!.some((b) => b !== null) && pen.animals!.length <= 6);
  check('the album only holds treasures, once each', new Set(farm.album).size === farm.album.length && farm.album.length <= TREASURES.length);

  const box = newFarm(now);
  box.mail.waiting = 0;
  box.mail.nextAt = now;
  deliverMail(box, now + 7 * 24 * 60 * MINUTE_MS);
  check('a week away fills the mailbox to 3, no more', box.mail.waiting === 3);
}

// -----------------------------------------------
// ORDERS: always something the farm can make, in sane amounts
// -----------------------------------------------
{
  const random = mulberry32(5);
  let bad = '';
  for (let level = 1; level <= 15; level++) {
    const farm = newFarm(now);
    farm.level = level;
    const pool = new Set(orderable(farm));
    for (let i = 0; i < 300; i++) {
      const order = rollOrder(farm, random);
      for (const [id, n] of Object.entries(order.items)) {
        if (!pool.has(id as (typeof ITEMS)[number]['id']) || !n || n < 1 || n > 12) bad = `level ${level}: ${n} ${id}`;
      }
      if (order.nuts <= 0 || order.xp <= 0) bad = `level ${level}: pays nothing`;
    }
  }
  check('orders ask for makeable goods, 1 to 12 each, and pay', bad === '', bad);
}

// -----------------------------------------------
// THE VILLAGE: the road meets the farm wherever its south edge is; one order per villager on the board
// -----------------------------------------------
{
  const farm = newFarm(now);
  const start = gateTile(farm);
  farm.parcels.push(14);
  const after = gateTile(farm);
  const outside = !isOwned(farm, after[0], after[1]) && isOwned(farm, after[0], after[1] - 1);
  check('the gate is just south of the farm, and moves down with a parcel', start.join() === '12,18' && after.join() === '12,24' && outside && isRoad(farm, 12, 30), `${start} -> ${after}`);
  const board = newFarm(now);
  board.level = 8;
  board.orders = [];
  const random = mulberry32(9);
  for (let i = 0; i < 6; i++) board.orders.push(rollOrder(board, random));
  check('each villager has one order at a time', new Set(board.orders.map((o) => o.who)).size === board.orders.length, board.orders.map((o) => o.who).join(','));
}

// -----------------------------------------------
// CHARM: it rewards decorating; a treasure counts once, a cheap tile little
// -----------------------------------------------
{
  const twoGnomes = totalCharm(['gnome', 'gnome', 'fountain']);
  const paths = totalCharm(Array(10).fill('pathDirt'));
  check('a treasure counts once, ten paths make 2 charm', twoGnomes === 75 && paths === 2, `${twoGnomes}, ${paths}`);
}

// -----------------------------------------------
// TREASURES: found in a parcel first, then bought like any decoration
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.nuts = 1000;
  const gnome = placeable('gnome');
  const locked = buyRefusal(farm, gnome);
  farm.album.push('gnome');
  const [x, y] = freeSpotNear(farm, MID, MID, 1, 1)!;
  const bought = buyAndPlace(farm, 'gnome', x, y, 0, now);
  check('a treasure is locked until found, then costs its price', locked === 'locked' && !!bought && farm.nuts === 1000 - gnome.price && gnome.price > 0, `${locked}, ${farm.nuts}`);
}

// -----------------------------------------------
// FENCES: skins, joins, and the run that changes style together (docs/ferme.md 16)
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.nuts = 1000;
  // A row of three fences, and a lone one touching the row only by a corner.
  const [x, y] = freeSpotNear(farm, MID, MID, 5, 3)!;
  const row = [1, 2, 3].map((dx) => buyAndPlace(farm, 'fence', x + dx, y + 1, 0, now)!);
  const lone = buyAndPlace(farm, 'fence', x, y, 0, now)!;
  check('a new fence wears the first skin', row.every((f) => skinOf(f) === 'fenceRanch'));
  const index = joinIndex(farm.objects);
  check('the middle of a row joins east and west, the corner does not join', joinMask(index, x + 2, y + 1, 'fenceRanch') === (JOIN_EAST | JOIN_WEST) && joinMask(index, x, y, 'fenceRanch') === 0);

  check('no other style before level 4', nextSkin(farm, 'fence', 'fenceRanch') === null);
  farm.level = 8;
  const order = [nextSkin(farm, 'fence', 'fenceRanch'), nextSkin(farm, 'fence', 'fencePicket'), nextSkin(farm, 'fence', 'fenceWattle')];
  check('at level 8 the styles go round', order.join() === 'fencePicket,fenceWattle,fenceRanch', order.join());

  const changed = restyleRun(farm, row[1], 'fencePicket');
  check('a style change takes the whole run, not the piece beside it', changed === 3 && row.every((f) => f.skin === 'fencePicket') && skinOf(lone) === 'fenceRanch', `${changed} changed`);
  const next = buyAndPlace(farm, 'fenceGate', x + 4, y + 1, 0, now)!;
  check('the next piece bought wears the style just chosen, and joins the run', next.skin === 'fencePicket' && joinMask(joinIndex(farm.objects), x + 4, y + 1, 'fencePicket') === JOIN_WEST);

  // A fence from before the skins: turned by hand, no skin.
  saveFarm(farm);
  const raw = JSON.parse(store.get('mini-jeux.save')!) as { games: { farm: { objects: { uid: number; rot: number; skin?: string }[] } } };
  const old = raw.games.farm.objects.find((o) => o.uid === lone.uid)!;
  old.rot = 1;
  delete old.skin;
  store.set('mini-jeux.save', JSON.stringify(raw));
  const back = loadFarm()!.objects.find((o) => o.uid === lone.uid)!;
  check('an old turned fence comes back unturned, as a ranch', back.rot === 0 && skinOf(back) === 'fenceRanch');
}

// -----------------------------------------------
// HEDGES AND PATHS JOIN THEIR OWN KIND (docs/ferme.md 16)
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.nuts = 1000;
  farm.level = 5;
  const [x, y] = freeSpotNear(farm, MID, MID, 3, 2)!;
  buyAndPlace(farm, 'hedge', x, y, 0, now);
  buyAndPlace(farm, 'hedge', x + 1, y, 0, now);
  buyAndPlace(farm, 'fence', x + 2, y, 0, now);
  buyAndPlace(farm, 'pathDirt', x, y + 1, 0, now);
  const stone = buyAndPlace(farm, 'pathStone', x + 1, y + 1, 0, now)!;
  const index = joinIndex(farm.objects);
  check('a hedge joins a hedge, not a fence', joinMask(index, x + 1, y, 'hedge') === JOIN_WEST);
  check('a dirt path and a stone path do not join', joinMask(index, x, y + 1, 'pathDirt') === 0 && joinMask(index, x + 1, y + 1, 'pathStone') === 0);
  check('hedges and paths have no style and are never turned', stone.skin === undefined && stone.rot === 0 && skinOf(stone) === null);
}

// -----------------------------------------------
// DECORATIONS SITTING ON OTHERS (docs/ferme.md 16)
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.nuts = 5000;
  farm.level = 10;
  const [x, y] = freeSpotNear(farm, MID, MID, 4, 1)!;
  const fences = [0, 1, 2].map((dx) => buyAndPlace(farm, 'fence', x + dx, y, 0, now)!);
  const gate = buyAndPlace(farm, 'fenceGate', x + 3, y, 0, now)!;
  const lamp = buyAndPlace(farm, 'lantern', 0, 0, 0, now, fences[0]);
  check('a lantern sits on a fence and takes no tile', !!lamp && lamp.on === fences[0].uid && lamp.x === x && objectAt(farm, x, y) === fences[0]);
  check('one decoration per support, none on a gate, nothing on a decoration that sits',
    !canPerch(farm, 'flowerPot', fences[0]) && !canPerch(farm, 'flowerPot', gate) && !canPerch(farm, 'flowerPot', lamp!) && canPerch(farm, 'flowerPot', fences[1]));
  check('the next free post is found beside', freePerchNear(farm, 'flowerPot', x, y, 4) === fences[1]);

  const [gx, gy] = freeSpotNear(farm, MID, MID + 4, 1, 1)!;
  check('a moved fence takes its lantern along', moveObject(farm, fences[0], gx, gy, 0) && lamp!.x === gx && lamp!.y === gy);
  check('the lantern moves to another post, then down to the ground',
    moveObject(farm, lamp!, 0, 0, 0, fences[2]) && lamp!.on === fences[2].uid
    && moveObject(farm, lamp!, x + 1, y + 1, 0) && lamp!.on === undefined && objectAt(farm, x + 1, y + 1) === lamp);

  const pot = buyAndPlace(farm, 'flowerPot', 0, 0, 0, now, fences[1])!;
  storeObject(farm, fences[1]);
  check('storing a support stores what sits on it', !farm.objects.includes(pot) && farm.decorStore.flowerPot === 1 && farm.decorStore.fence === 1);

  // A save where a pot sits on a support that is gone.
  const bird = buyAndPlace(farm, 'birdhouse', 0, 0, 0, now, fences[2])!;
  saveFarm(farm);
  const raw = JSON.parse(store.get('mini-jeux.save')!) as { games: { farm: { objects: { uid: number }[] } } };
  raw.games.farm.objects = raw.games.farm.objects.filter((o) => o.uid !== fences[2].uid);
  store.set('mini-jeux.save', JSON.stringify(raw));
  const back = loadFarm()!;
  check('a decoration whose support is gone goes back to the store', !back.objects.some((o) => o.uid === bird.uid) && back.decorStore.birdhouse === 1);

  // Selling (docs/ferme.md 32): half the price, from the map or from the store, what sits on it is kept.
  check('a decoration sells back for half its price', decorSellPrice('fence') === Math.max(1, Math.floor(placeable('fence').price / 2)) && decorSellPrice('flowerPot') >= 1);
  const sold = buyAndPlace(farm, 'fence', ...freeSpotNear(farm, MID, MID + 6, 1, 1)!, 0, now)!;
  const onTop = buyAndPlace(farm, 'flowerPot', 0, 0, 0, now, sold)!;
  const pots = farm.decorStore.flowerPot ?? 0;
  const before = farm.nuts;
  const paid = sellObject(farm, sold);
  check('selling from the map pays, removes it, and stores what sat on it',
    paid === decorSellPrice('fence') && farm.nuts === before + paid && !farm.objects.includes(sold) && !farm.objects.includes(onTop) && farm.decorStore.flowerPot === pots + 1);
  check('a sold decoration cannot be sold twice; a machine is never sold', sellObject(farm, sold) === 0 && sellObject(farm, farm.objects.find((o) => placeable(o.type).kind === 'machine' || o.type === 'mailbox')!) === 0);
  farm.decorStore.fence = 3;
  const purse = farm.nuts;
  check('selling from the store takes what is there, never more', sellStored(farm, 'fence', 2) === 2 * decorSellPrice('fence') && farm.decorStore.fence === 1
    && sellStored(farm, 'fence', 5) === decorSellPrice('fence') && farm.decorStore.fence === undefined && sellStored(farm, 'fence', 1) === 0 && farm.nuts === purse + 3 * decorSellPrice('fence'));
  check('a plain decoration can be bought back, a treasure once found, a project piece once its project is done',
    canBuyBack(farm, 'fence') && canBuyBack(farm, 'gnome') === farm.album.includes('gnome' as TreasureId) && !canBuyBack(farm, 'iceLantern'));
}

// -----------------------------------------------
// CONTENT: every recipe can be made when it opens, every quest asks for things that exist by then
// -----------------------------------------------
{
  /** A project's unlock counts from the level the project opens (it is done some days later). */
  const levelOf = (u: Unlock): number => ('level' in u ? u.level : 'project' in u ? levelOf(project(u.project).unlock) : 0);
  /** The level from which an item can be had: its crop, its animal, its recipe (machine included), its tree or the pond. */
  const itemLevel = new Map<string, number>();
  for (const f of FISH) itemLevel.set(f.id, levelOf(placeable('fishingPond').unlock));
  for (const c of CROPS) itemLevel.set(c.id, levelOf(c.unlock));
  check('the crops are listed in the order they open', CROPS.every((c, i) => i === 0 || levelOf(CROPS[i - 1].unlock) <= levelOf(c.unlock)));
  for (const a of ANIMALS) itemLevel.set(a.product, Math.max(levelOf(a.unlock), levelOf(placeable(a.pen).unlock)));
  for (const [id, y] of Object.entries(TREE_YIELDS)) if ('item' in y.gives) itemLevel.set(y.gives.item, levelOf(placeable(id as TreeId).unlock));
  for (const r of RECIPES) itemLevel.set(r.item, Math.max(levelOf(r.unlock), levelOf(placeable(r.machine).unlock)));
  const late = RECIPES.flatMap((r) =>
    Object.keys(r.inputs).filter((i) => (itemLevel.get(i) ?? 99) > itemLevel.get(r.item)!).map((i) => `${r.item} niv ${itemLevel.get(r.item)} <- ${i} niv ${itemLevel.get(i)}`),
  );
  check('every recipe input can be had by the recipe level', late.length === 0, late.join(', '));
  const unfed = ANIMALS.filter((a) => (itemLevel.get(a.feed) ?? 99) > levelOf(a.unlock)).map((a) => a.id);
  check('every animal can be fed from its level', unfed.length === 0, unfed.join(', '));
  check('every item has a value', ITEMS.every((i) => i.value > 0));

  const questIds = new Set(QUESTS.map((q) => q.id));
  const problems: string[] = [];
  for (const q of QUESTS) {
    const level = levelOf(q.unlock);
    if (q.after && !questIds.has(q.after)) problems.push(`${q.id}: after ${q.after}?`);
    for (const o of q.objectives) {
      if ('own' in o) {
        const known = PLACEABLES.some((p) => p.id === o.own) ? levelOf(placeable(o.own as PlaceableId).unlock) : ANIMALS.find((a) => a.id === o.own) ? levelOf(ANIMALS.find((a) => a.id === o.own)!.unlock) : null;
        if (known === null) problems.push(`${q.id}: own ${o.own}?`);
        else if (known > level) problems.push(`${q.id}: ${o.own} niv ${known} > ${level}`);
        continue;
      }
      const [type, target] = o.key.split(':');
      if (!target || ['deco', 'parcel', 'river', 'bridge'].includes(target)) continue;
      const at = itemLevel.get(target);
      if (['harvest', 'sow', 'produce', 'collect'].includes(type) && at === undefined) problems.push(`${q.id}: ${o.key}?`);
      else if (at !== undefined && at > level) problems.push(`${q.id}: ${o.key} niv ${at} > ${level}`);
    }
  }
  check('every quest asks for things that exist at its level', problems.length === 0, problems.join(', '));
}

// -----------------------------------------------
// LOT 2 RULES: machine copies, fruit trees, the old apple tree, rare animals by level, the market cart
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.nuts = 1e6;
  farm.level = 7;
  const cookiery = placeable('cookiery');
  check('one Cookiterie at level 7, a 2nd from level 8', capOf(farm, cookiery) === 1 && ((farm.level = 8), capOf(farm, cookiery) === 2));
  placeAnywhere(farm, 'cookiery');
  check('the 2nd copy costs twice the price', priceOf(farm, cookiery) === 2 * cookiery.price);
  const cowshed = placeable('cowshed');
  check('pens come in copies too: a 2nd Etable from level 12', ((farm.level = 11), capOf(farm, cowshed) === 1) && ((farm.level = 12), capOf(farm, cowshed) === 2));

  farm.level = 9;
  const spot = freeSpotNear(farm, MID, MID, 2, 2)!;
  const tree = buyAndPlace(farm, 'apple', spot[0], spot[1], 0, now)!;
  const early = collectTree(farm, tree, now);
  const ripe = collectTree(farm, tree, now + TREE_YIELDS.apple.minutes * MINUTE_MS);
  check('an apple tree gives apples when ripe, not before', early === null && ripe?.item === 'apple' && (farm.stock.apple ?? 0) === ripe.count);
  // The hazel keeps up with the farm: about a third of an average order, whatever the level.
  const hazelSpot = freeSpotNear(farm, MID, MID, 2, 2)!;
  const hazelTree = buyAndPlace(farm, 'hazel', hazelSpot[0], hazelSpot[1], 0, now)!;
  const hazelPick = (level: number) => {
    farm.level = level;
    hazelTree.readyAt = now;
    return collectTree(farm, hazelTree, now, () => 0.5)?.count ?? 0;
  };
  const picks = [5, 10, 30].map(hazelPick);
  check('a hazel gives about a third of an order at levels 5, 10 and 30', picks.every((n, i) => Math.abs(n / averageOrderNuts([5, 10, 30][i]) - 0.35) < 0.02));
  farm.level = 9;

  // An old save with a decorative apple tree on the map and one put away.
  const deco = buyAndPlace(farm, 'fence', spot[0] + 3, spot[1], 0, now)!;
  deco.type = 'appleTree';
  farm.decorStore.appleTree = 2;
  const nutsBefore = farm.nuts;
  saveFarm(farm);
  const back = loadFarm()!;
  const turned = back.objects.find((o) => o.uid === deco.uid);
  check('an old decorative apple tree becomes a ripe fruit tree, a stored one is paid back', turned?.type === 'apple' && turned.readyAt === 0 && !back.decorStore.appleTree && back.nuts === nutsBefore + 2 * placeable('appleTree').price);
  // Before version 3 a tree took 2 x 2 tiles: it stands on its trunk's tile, the lower left one of its old square.
  back.version = 2;
  saveFarm(back);
  const trunk = loadFarm()!.objects.find((o) => o.uid === hazelTree.uid);
  check('a tree of a version 2 save moves onto its trunk tile', placeable('hazel').size.join() === '1,1' && trunk?.x === hazelTree.x && trunk.y === hazelTree.y + 1);

  const duck = PRIZES.epic.find((p) => p.kind === 'breed' && p.breed === 'mandarinDuck')!;
  check('a rare duck only comes once ducks are unlocked', !isPrizeOpen(back, duck) && ((back.level = 19), isPrizeOpen(back, duck)));

  // Flo's 12/12: the treasures of levels 31 to 50 come one level after another, the legendaries last.
  const gated = (Object.entries(TREASURE_LEVEL) as [TreasureId, number][]).map(([id, level]) => ({ id, level, prize: Object.values(PRIZES).flat().find((p) => treasureOf(p) === id) }));
  const opens = (level: number, prize: Prize) => ((back.level = level), isPrizeOpen(back, prize));
  check('each treasure of levels 31 to 50 waits for its level, then comes', gated.every((g) => g.prize && g.level > 30 && g.level < 50 && !opens(g.level - 1, g.prize) && opens(g.level, g.prize) && treasureLevel(g.id) >= g.level));
  const legendaryLevels = gated.filter((g) => TREASURES.find((t) => t.id === g.id)?.rarity === 'legendary').map((g) => g.level);
  check('the legendaries of the spread come last', Math.min(...legendaryLevels) >= 43 && TREASURES.filter((t) => t.rarity === 'legendary').every((t) => t.id in TREASURE_LEVEL || treasureLevel(t.id) < 43), legendaryLevels.join(', '));
  back.level = 19;
}
{
  const farm = newFarm(now);
  farm.level = 6;
  ensureGifts(farm, now);
  check('no market cart before its level', !farm.objects.some((o) => o.type === 'marketCart'));
  farm.level = 7;
  ensureGifts(farm, now);
  check('the market cart parks on the farm at its level', farm.objects.filter((o) => o.type === 'marketCart').length === 1);
  const random = mulberry32(5);
  check('the cart brings an order of 6 to 9 items', refillCart(farm, now, random) && (() => {
    const n = Object.values(farm.cart.order!.items).reduce((s, k) => s + (k ?? 0), 0);
    return n >= 6 && n <= 9 && Object.keys(farm.cart.order!.items).length <= 3;
  })());
  const order = farm.cart.order!;
  check('the cart refuses an empty barn', deliverCart(farm, now) === null);
  for (const [id, n] of Object.entries(order.items)) farm.stock[id as ItemId] = n;
  const nuts = farm.nuts;
  check('the cart pays and leaves for three hours', deliverCart(farm, now) !== null && farm.nuts === nuts + order.nuts && farm.cart.order === null && !refillCart(farm, now + MINUTE_MS, random));
  check('the cart comes back with a new order', refillCart(farm, now + CART_BACK_MINUTES * MINUTE_MS, random));
}
// -----------------------------------------------
// THE WHOLE STORY: a player climbing from level 1 to 30 who does what each open quest asks ends every quest
// -----------------------------------------------
{
  const farm = newFarm(now);
  const stuck: string[] = [];
  for (let level = 1; level <= MAX_LEVEL; level++) {
    farm.level = level;
    if (level >= 10 && !farm.projectsDone.includes('bridge')) farm.projectsDone.push('bridge');
    for (let round = 0; round < 40; round++) {
      settle(farm, now);
      const open = QUESTS.filter((q) => q.id in farm.questStarts);
      if (open.length === 0) break;
      for (const q of open) {
        for (const o of q.objectives) {
          if ('key' in o) {
            farm.counters[o.key] = (farm.counters[o.key] ?? 0) + o.count;
            continue;
          }
          const kind = ANIMALS.find((a) => a.id === o.own);
          if (kind) {
            let pen = farm.objects.find((x) => x.type === kind.pen);
            if (!pen) farm.objects.push((pen = { uid: farm.nextUid++, type: kind.pen, x: 0, y: 0, rot: 0, animals: [] }));
            while ((pen.animals?.length ?? 0) < o.count) pen.animals!.push(null);
          } else if (!farm.objects.some((x) => x.type === o.own)) {
            const pen = placeable(o.own as PlaceableId).kind === 'pen';
            farm.objects.push({ uid: farm.nextUid++, type: o.own as PlaceableId, x: 0, y: 0, rot: 0, ...(pen ? { animals: [] } : { queue: [], slots: 2 }) });
          }
        }
        if (!claimQuest(farm, q.id)) stuck.push(`${q.id} niv ${level}`);
      }
    }
  }
  const missing = QUESTS.filter((q) => !farm.questsDone.includes(q.id)).map((q) => q.id);
  check('the whole story can be played to its end', missing.length === 0 && stuck.length === 0, [...missing, ...stuck].join(', '));
}
// -----------------------------------------------
// THE STROLLERS: they walk the paths, never through anything, as many as the charm says, and tip once (docs/ferme.md 22)
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.level = 10;
  farm.nuts = 100000;
  farm.objects = farm.objects.filter((o) => placeable(o.type).kind !== 'obstacle');
  const [gx, gy] = gateTile(farm);
  // A stone path up from the gate, then east along row 14; a well between the gate and (15,16).
  for (let y = gy - 1; y >= 14; y--) buyAndPlace(farm, 'pathStone', gx, y, 0, now);
  for (let x = gx + 1; x <= gx + 3; x++) buyAndPlace(farm, 'pathStone', x, 14, 0, now);
  const well = buyAndPlace(farm, 'well', gx + 2, 15, 0, now);
  const walk = new WalkMap(farm, [gx, gy]);
  const toEast = walk.routeTo([gx + 3, 14]);
  check('a stroller takes the path when it is not more than three times longer', toEast.length > 0 && toEast.slice(1).every(([x, y]) => objectAt(farm, x, y)?.type === 'pathStone'), JSON.stringify(toEast));
  const behindWell = walk.routeTo([gx + 3, 17]);
  check('a route never crosses anything standing', !!well && behindWell.length > 0 && behindWell.every(([x, y]) => isWalkable(farm, x, y) && objectAt(farm, x, y) !== well));
  check('the fields, the mailbox and land not bought cannot be walked', !isWalkable(farm, 10, 10) && !isWalkable(farm, 9, 9) && !isWalkable(farm, 2, 2));
  check('the strollers by charm step are 1, 2, 2, 3, 3, 4, then 4 and 5 (docs/ferme.md 28)', CHARM_STEPS.map((s) => s.strollers).join() === '1,2,2,3,3,4,4,5,5,5');
  check('a tip is 3 % of an average order, at least 1', strollerTip(1) === 1 && strollerTip(10) === 5 && strollerTip(20) === Math.round(averageOrderNuts(20) * 0.03));

  for (const id of ['flowersPink', 'flowersYellow', 'scarecrow', 'bench', 'pond', 'lantern'] as const) {
    const [w, h] = placeable(id).size;
    const spot = freeSpotNear(farm, 14, 12, w, h);
    if (spot) buyAndPlace(farm, id, spot[0], spot[1], 0, now);
  }
  const busy = new Set<string>(['marthe']);
  const strollers = new FarmStrollers(farm, false, (who) => busy.has(who), mulberry32(7));
  const cap = strollerCap(farm);
  let tooMany = 0;
  let twice = 0;
  let wrongPerson = 0;
  let blocked = 0;
  let seen = 0;
  for (let t = 0; t < 20 * 60_000; t += 100) {
    strollers.update(100, false);
    const people = strollers.people;
    seen = Math.max(seen, people.length);
    if (people.filter((p) => !p.leaving).length > cap) tooMany++;
    if (new Set(people.map((p) => p.who)).size !== people.length) twice++;
    if (people.some((p) => p.who === 'gaston' || busy.has(p.who))) wrongPerson++;
    for (const p of people) {
      // The tile under the feet; on a seat, the seat's own tile (its point is the decoration's bottom edge).
      const [tx, ty] = [Math.floor(p.x / 16), Math.floor((p.y - 2) / 16)];
      if (p.y < gy * 16 && !isWalkable(farm, tx, ty) && !p.on.includes(objectAt(farm, tx, ty)?.uid ?? -1)) blocked++;
    }
  }
  check('never more strollers than the charm allows, and some come', tooMany === 0 && seen > 0, `places ${cap}, vus ${seen}`);
  check('a stroller is never someone already on the map, nor Gaston, nor twice', twice === 0 && wrongPerson === 0);
  check('a stroller never stands on anything', blocked === 0, `${blocked} images`);
  const one = strollers.people[0];
  const first = one && strollers.touch(one.x, one.y - 10);
  const again = one && strollers.touch(one.x, one.y - 10);
  check('touching a stroller tips once, then only a heart', !!first && first.first && !!again && !again.first);
  const released = one && strollers.release(one.who);
  check('a stroller whose order can be served is handed to the village', !!released && !strollers.isStrolling(one.who));

  const quiet = new FarmStrollers(farm, false, () => false, mulberry32(3));
  quiet.update(100, false);
  const atOpening = quiet.people.length;
  let arrivedWhileAway = 0;
  let last = atOpening;
  for (let t = 0; t < 10 * 60_000; t += 100) {
    quiet.update(100, true);
    if (quiet.people.length > last) arrivedWhileAway++;
    last = quiet.people.length;
  }
  check('half of them are there at opening; nobody new comes while the player is away', atOpening === Math.ceil(strollerCap(farm) / 2) && arrivedWhileAway === 0 && last === 0, `${atOpening} à l'ouverture, ${last} restants`);
}
// -----------------------------------------------
// THE STROLLERS' ACTIVITIES: sitting, sipping, the flowers; two only where two do something together (docs/ferme.md 22)
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.level = 12;
  farm.nuts = 100000;
  farm.objects = farm.objects.filter((o) => placeable(o.type).kind !== 'obstacle');
  // The tea table and the hay are treasures: found in a parcel before they can be bought.
  farm.album.push('teaTable', 'hayBales', 'fountain', 'swing');
  const placed = new Map<number, string>();
  for (const id of ['bench', 'teaTable', 'flowersPink', 'hayBales', 'fountain', 'pond', 'well', 'birdhouse', 'swing'] as const) {
    const [w, h] = placeable(id).size;
    // A free tile all around each one, so every spot can be reached.
    const spot = freeSpotNear(farm, 13, 11, w + 2, h + 2);
    const o = spot && buyAndPlace(farm, id, spot[0] + 1, spot[1] + 1, 0, now);
    if (o) placed.set(o.uid, id);
  }
  const strollers = new FarmStrollers(farm, false, () => false, mulberry32(11));
  const together = new Set(['bench', 'teaTable', 'swing']);
  let crowded = 0;
  let pairs = 0;
  let standing = 0;
  const [, gateY] = gateTile(farm);
  const done = new Set<string>();
  for (let t = 0; t < 90 * 60_000; t += 100) {
    strollers.update(100, false);
    const at = new Map<number, number>();
    for (const p of strollers.people) {
      if (p.at !== null) at.set(p.at, (at.get(p.at) ?? 0) + 1);
      if (p.doing) done.add(p.doing);
      const [tx, ty] = [Math.floor(p.x / 16), Math.floor((p.y - 2) / 16)];
      if (p.y < gateY * 16 && !isWalkable(farm, tx, ty) && !p.on.includes(objectAt(farm, tx, ty)?.uid ?? -1)) standing++;
    }
    for (const [uid, n] of at) {
      if (n > 2 || (n === 2 && !together.has(placed.get(uid) ?? ''))) crowded++;
      if (n === 2) pairs++;
    }
  }
  check('two strollers share only a bench or a tea table, never more than two', crowded === 0, `${crowded} images`);
  check('the strollers sit, sip tea and see to the flowers', (done.has('swingFeet') || done.has('readPaper')) && done.has('sipTea') && ['sniff', 'butterfly', 'pickFlower'].some((a) => done.has(a)), [...done].join(', '));
  check('every decoration placed', placed.size === 9, [...placed.values()].join(', '));
  check('at the birdhouse, the pond, the fountain, the well and the swing they do something', ['pointBird', 'feedBirds'].some((a) => done.has(a)) && ['feedDucks', 'fish'].some((a) => done.has(a)) && ['wishCoin', 'sitRim'].some((a) => done.has(a)) && ['crankWell', 'singWell'].some((a) => done.has(a)) && done.has('swingFront'), [...done].join(', '));
  check('at a decoration, a stroller stands on nothing but its own tiles', standing === 0, `${standing} images`);
  check('two at the same bench or table do something together', pairs > 0 && (done.has('chat') || done.has('cheers')), `${pairs} images à deux`);
  const sitter = strollers.people.find((p) => p.at !== null && p.doing !== null) ?? null;
  const seat = sitter && farm.objects.find((o) => o.uid === sitter.at);
  if (seat) seat.x -= 1;
  strollers.update(100, false);
  check('a decoration moved under a stroller sends them on their way', !!sitter && strollers.people.every((p) => p.who !== sitter.who || p.at === null));
}
// -----------------------------------------------
// THE SWING SEEN FROM THE SIDE: a grown-up pushes a child, never anyone else (docs/ferme.md 22)
// -----------------------------------------------
{
  let pushes = 0;
  let wrongPush = 0;
  let swung = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const farm = newFarm(now);
    farm.level = 12;
    farm.nuts = 100000;
    farm.objects = farm.objects.filter((o) => placeable(o.type).kind !== 'obstacle');
    farm.album.push('swing');
    const spot = freeSpotNear(farm, 13, 11, 4, 4);
    const swing = spot && buyAndPlace(farm, 'swing', spot[0] + 1, spot[1] + 1, seed % 2 ? 1 : 3, now);
    for (const id of ['flowersPink', 'flowersYellow', 'bench'] as const) {
      const [w, h] = placeable(id).size;
      const free = freeSpotNear(farm, 13, 15, w + 2, h + 2);
      if (free) buyAndPlace(farm, id, free[0] + 1, free[1] + 1, 0, now);
    }
    const strollers = new FarmStrollers(farm, false, () => false, mulberry32(seed));
    for (let t = 0; t < 6 * 3_600_000; t += 100) {
      strollers.update(100, false);
      const there = strollers.people.filter((p) => swing && p.at === swing.uid && p.doing);
      if (there.some((p) => p.doing === 'swingSide' || p.doing === 'swingPushed')) swung++;
      const pusher = there.find((p) => p.doing === 'pushSwing');
      if (!pusher) continue;
      pushes++;
      const seated = there.find((p) => p.doing === 'swingPushed');
      if (pusher.who === 'jules' || !seated || seated.who !== 'jules') wrongPush++;
    }
  }
  check('on a swing seen from the side they swing, and a grown-up pushes Jules, nobody else', swung > 0 && pushes > 0 && wrongPush === 0, `${pushes} images à pousser, ${wrongPush} fautives`);
}

// -----------------------------------------------
// THE BIG DECORATION LOT (docs/ferme.md 23)
// -----------------------------------------------
{
  check('no decoration brings more charm than a legendary treasure; the old ones keep theirs',
    charmOf('pergola') === MAX_DECOR_CHARM && charmOf('hedgeMaze') === MAX_DECOR_CHARM && charmOf('pond') === 15 && charmOf('fountain') === 60,
    `${charmOf('pergola')}, ${charmOf('pond')}`);

  const farm = newFarm(now);
  farm.level = 8;
  const shop = decorShopList(farm);
  const lockedLevels = new Set(shop.decor.filter((p) => buyRefusal(farm, p) === 'locked').map((p) => ('level' in p.unlock ? p.unlock.level : 0)));
  check('at level 8 the shop shows what is open and the next level only',
    [...lockedLevels].join() === '9' && shop.decor.some((p) => p.id === 'picnicTable') && !shop.decor.some((p) => p.id === 'lamppost'),
    [...lockedLevels].join());
  check('at level 8 only the next showpiece shows', shop.showpieces.map((p) => p.id).join() === 'pergola');

  farm.level = 10;
  farm.nuts = 30000;
  const [x, y] = freeSpotNear(farm, MID, MID, 5, 4)!;
  const pergola = buyAndPlace(farm, 'pergola', x + 1, y + 1, 0, now);
  check('a showpiece is one per farm, stored or not', !!pergola && buyRefusal(farm, placeable('pergola')) === 'max'
    && storeObject(farm, pergola!) && buyRefusal(farm, placeable('pergola')) === 'max');

  const [px, py] = freeSpotNear(farm, MID, MID + 5, 3, 1)!;
  buyAndPlace(farm, 'pathFlag', px, py, 0, now);
  buyAndPlace(farm, 'pathFlag', px + 1, py, 0, now);
  buyAndPlace(farm, 'pathGravel', px + 2, py, 0, now);
  const index = joinIndex(farm.objects);
  check('a flagstone path joins its kind, not the gravel', joinMask(index, px + 1, py, 'pathFlag') === JOIN_WEST && joinMask(index, px + 2, py, 'pathGravel') === 0);

  const [bx, by] = freeSpotNear(farm, MID - 4, MID, 2, 1)!;
  const bench = buyAndPlace(farm, 'bench', bx, by, 0, now)!;
  const can = buyAndPlace(farm, 'wateringCan', 0, 0, 0, now, bench);
  check('the watering can sits on a bench', !!can && can.on === bench.uid);
}

// -----------------------------------------------
// BUILDING STYLES (docs/ferme.md 26)
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.level = 4;
  farm.nuts = 100000;
  const mill = placeAnywhere(farm, 'mill')!;
  const cookiery = placeAnywhere(farm, 'cookiery')!;
  check('a shop style is not sold before its level', styleRefusal(farm, 'mill', 'thatch') === 'locked' && !buyStyle(farm, 'mill', 'thatch'));

  farm.level = 5;
  const before = farm.nuts;
  const bought = buyStyle(farm, 'mill', 'thatch');
  check('a shop style is bought for its price, once per kind of building',
    bought && farm.nuts === before - stylePrice('mill') && !buyStyle(farm, 'mill', 'thatch') && farm.nuts === before - stylePrice('mill'));
  check('bought for the mill, it dresses the mill, not the cookiery',
    wearStyle(farm, mill, 'thatch') && mill.style === 'thatch' && !wearStyle(farm, cookiery, 'thatch') && cookiery.style === undefined);

  farm.nuts = 10;
  const poor = farm.nuts;
  farm.level = 7;
  check('without the Eloisettes nothing is bought nor taken', !buyStyle(farm, 'cookiery', 'provence') && farm.nuts === poor && styleRefusal(farm, 'cookiery', 'provence') === 'notBought');

  check('a treasure style not found cannot be worn', styleRefusal(farm, 'cookiery', 'winter') === 'missing' && !wearStyle(farm, cookiery, 'winter'));
  farm.album.push('winter');
  check('found once, a treasure style dresses every building', wearStyle(farm, cookiery, 'winter') && wearStyle(farm, mill, 'winter'));
  check('a building goes back to its own look', wearStyle(farm, mill, null) && mill.style === undefined);
  check('the mailbox wears no style', !wearStyle(farm, farm.objects.find((o) => o.type === 'mailbox')!, 'winter'));

  saveFarm(farm);
  const loaded = loadFarm()!;
  check('styles survive a save and a load', loaded.objects.find((o) => o.uid === cookiery.uid)?.style === 'winter' && loaded.boughtStyles.mill?.join() === 'thatch');

  // A broken save: a style on a field, a treasure style "bought", an unknown building.
  const raw = JSON.parse(JSON.stringify(farm)) as FarmSave & { boughtStyles: Record<string, string[]> };
  raw.objects.find((o) => o.type === 'field')!.style = 'chalet';
  raw.boughtStyles = { mill: ['thatch', 'golden', 'thatch'], field: ['chalet'], nowhere: ['chalet'] };
  saveFarm(raw);
  const cleaned = loadFarm()!;
  check('a broken save keeps only what makes sense',
    cleaned.objects.every((o) => o.type !== 'field' || o.style === undefined) && JSON.stringify(cleaned.boughtStyles) === '{"mill":["thatch"]}',
    JSON.stringify(cleaned.boughtStyles));

  // Every parcel style comes once, then never again; each rarity still has something to give.
  const opener = newFarm(now);
  opener.level = 50;
  const random = mulberry32(26);
  let styleFinds = 0;
  for (let i = 0; i < 3000; i++) {
    opener.mail.waiting = 1;
    const opened = openParcel(opener, random)!;
    if (opened.prize.kind === 'style') styleFinds++;
  }
  const styles = Object.values(PRIZES).flat().flatMap((p) => (p.kind === 'style' ? [p.style] : []));
  check('each parcel style is found exactly once', styleFinds === styles.length && styles.every((s) => opener.album.includes(s)), `${styleFinds} trouvés`);
  check('once every style is found, every rarity still has prizes', (['common', 'rare', 'epic', 'legendary'] as const).every((r) => PRIZES[r].some((p) => isPrizeOpen(opener, p))));
}
// -----------------------------------------------
// LOT 3: THE WALL, THE ROUND GATE, WHAT SITS ON THEM (docs/ferme.md 27)
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.level = 30;
  farm.nuts = 1000000;
  const [x, y] = freeSpotNear(farm, MID, MID, 5, 2)!;
  // wall, round gate (two tiles), wall
  const west = buyAndPlace(farm, 'stoneWall', x, y, 0, now)!;
  const gate = buyAndPlace(farm, 'moonGate', x + 1, y, 0, now)!;
  const east = buyAndPlace(farm, 'stoneWall', x + 3, y, 0, now)!;
  check('the round gate and the walls are placed', !!west && !!gate && !!east);
  const index = joinIndex(farm.objects);
  check('a wall joins the round gate on either side', joinMask(index, x, y, 'wall') === JOIN_EAST && joinMask(index, x + 3, y, 'wall') === JOIN_WEST);
  check('one walks through the round gate, not through the wall', isWalkable(farm, x + 1, y) && isWalkable(farm, x + 2, y) && !isWalkable(farm, x, y));
  check('the round gate is never turned', footprint(gate).join() === '2,1' && placeable('moonGate').joins === 'wall');

  const torch = buyAndPlace(farm, 'torch', 0, 0, 0, now, west);
  check('a torch sits on a wall', !!torch && torch.on === west.uid);
  const jar = buyAndPlace(farm, 'fireflyJar', 0, 0, 0, now, east);
  check('a firefly jar sits on a wall too', !!jar && jar.on === east.uid);
  check('nothing sits on the round gate', !canPerch(farm, 'torch', gate));

  const flat = PLACEABLES.filter((p) => ['steppingStones', 'hopscotch'].includes(p.id)).every((p) => p.flat);
  check('the stepping stones and the hopscotch lie flat (walked over)', flat);
}

// -----------------------------------------------
// DECORATION STYLES (docs/ferme.md 27)
// -----------------------------------------------
{
  const farm = newFarm(now);
  farm.level = 20;
  farm.nuts = 100000;
  const [x, y] = freeSpotNear(farm, MID, MID, 2, 1)!;
  const bench = buyAndPlace(farm, 'bench', x, y, 0, now)!;
  const [px, py] = freeSpotNear(farm, MID, MID, 2, 2)!;
  const pond = buyAndPlace(farm, 'lilyPond', px, py, 0, now)!;
  const mill = placeAnywhere(farm, 'mill')!;
  check('every decoration style belongs to a decoration that does not join', DECOR_STYLES.every((s) => placeable(s.decor).kind === 'deco' && !placeable(s.decor).joins));
  check('the bench has its styles, the mill the building styles', stylesFor('bench').join() === 'lovebirdBench' && stylesFor('mill').length === STYLES.length && stylesFor('hedge').length === 0);
  check('a decoration style not found cannot be worn', styleRefusal(farm, 'bench', 'lovebirdBench') === 'missing' && !wearStyle(farm, bench, 'lovebirdBench'));
  farm.album.push('lovebirdBench', 'lotusPond', 'winter');
  check('found once, it dresses its decoration', wearStyle(farm, bench, 'lovebirdBench') && bench.style === 'lovebirdBench');
  check('never another decoration, never a building, and a building style never a decoration',
    !wearStyle(farm, pond, 'lovebirdBench') && !wearStyle(farm, mill, 'lovebirdBench') && !wearStyle(farm, bench, 'winter') && pond.style === undefined && mill.style === undefined);
  check('the pond wears its lotus, then back to its own look', wearStyle(farm, pond, 'lotusPond') && wearStyle(farm, pond, null) && pond.style === undefined);
  wearStyle(farm, pond, 'lotusPond');

  saveFarm(farm);
  const loaded = loadFarm()!;
  check('decoration styles survive a save and a load', loaded.objects.find((o) => o.uid === bench.uid)?.style === 'lovebirdBench' && loaded.objects.find((o) => o.uid === pond.uid)?.style === 'lotusPond');
  const raw = JSON.parse(JSON.stringify(farm)) as FarmSave;
  raw.objects.find((o) => o.uid === bench.uid)!.style = 'lotusPond';
  raw.objects.find((o) => o.uid === mill.uid)!.style = 'lovebirdBench';
  saveFarm(raw);
  const cleaned = loadFarm()!;
  check('a style on the wrong object is dropped on load', cleaned.objects.find((o) => o.uid === bench.uid)?.style === undefined && cleaned.objects.find((o) => o.uid === mill.uid)?.style === undefined);

  // A decoration style comes only once its decoration is sold, and only once.
  const early = newFarm(now);
  early.level = 1;
  const random = mulberry32(27);
  let earlyFinds = 0;
  for (let i = 0; i < 2000; i++) {
    early.mail.waiting = 1;
    if (openParcel(early, random)!.prize.kind === 'decorStyle') earlyFinds++;
  }
  check('at level 1 no decoration style comes (none of their decorations is sold yet)', earlyFinds === 0, `${earlyFinds}`);
  const late = newFarm(now);
  late.level = 50;
  const found = new Map<string, number>();
  for (let i = 0; i < 4000; i++) {
    late.mail.waiting = 1;
    const prize = openParcel(late, random)!.prize;
    if (prize.kind === 'decorStyle') found.set(prize.style, (found.get(prize.style) ?? 0) + 1);
  }
  check('each decoration style is found exactly once', found.size === DECOR_STYLES.length && [...found.values()].every((n) => n === 1), `${found.size} / ${DECOR_STYLES.length}`);
  check('they all fill the album', TREASURES.filter((t) => DECOR_STYLES.some((s) => s.id === t.id)).every((t) => late.album.includes(t.id)));
}

// -----------------------------------------------
// ELOISE'S FEEDBACK OF 05/12 (docs/ferme.md 28): uses for eggs and truffles, the land of the south
// -----------------------------------------------
{
  // The Omeletterie turns eggs into omelettes, and eggs and truffles into truffle omelettes.
  const farm = newFarm(now);
  farm.level = 10;
  farm.nuts = 10_000;
  const spot = freeSpotNear(farm, MID, MID, 2, 2)!;
  const kitchen = buyAndPlace(farm, 'omelettery', spot[0], spot[1], 0, now);
  farm.stock.egg = 5;
  farm.stock.truffle = 1;
  const queued = !!kitchen && queueRecipe(farm, kitchen, 'omelette', now) && queueRecipe(farm, kitchen, 'truffleOmelette', now);
  collectMachine(farm, kitchen!, now + 2 * 60 * MINUTE_MS);
  check('the Omeletterie makes omelettes and truffle omelettes', queued && farm.stock.omelette === 1 && farm.stock.truffleOmelette === 1 && farm.stock.egg === 0 && farm.stock.truffle === 0);
  // Eggs and truffles have a use within a few levels of their animal, and a recipe of their own.
  const firstUse = (id: ItemId) => Math.min(...RECIPES.filter((r) => id in r.inputs).map((r) => ('level' in r.unlock ? r.unlock.level : 99)));
  check('eggs are used from level 6 at most, truffles from level 10', firstUse('egg') <= 6 && firstUse('truffle') <= 10, `œufs niv. ${firstUse('egg')}, truffes niv. ${firstUse('truffle')}`);
  // Orders draw them more often, as ORDER_WEIGHTS says.
  const random = mulberry32(28);
  const drawn: Record<string, number> = {};
  for (let i = 0; i < 40_000; i++) {
    const id = drawItem(['wheat', 'egg', 'truffle'], random);
    drawn[id] = (drawn[id] ?? 0) + 1;
  }
  const ratio = (id: ItemId) => drawn[id] / drawn.wheat;
  check('orders ask for eggs and truffles as often as their weight says', Math.abs(ratio('egg') - (ORDER_WEIGHTS.egg ?? 1)) < 0.25 && Math.abs(ratio('truffle') - (ORDER_WEIGHTS.truffle ?? 1)) < 0.3, `${ratio('egg').toFixed(2)} / ${ratio('truffle').toFixed(2)}`);
}
{
  // The land of the south: a forest until the farm reaches it, then eight more parcels, the last at level 30.
  const farm = newFarm(now);
  farm.nuts = 1e7;
  farm.projectsDone.push('bridge');
  check('a small farm sits in its clearing: the south is forest, the road comes out of it as before', !isOpenLand(farm, 12, 24) && isOpenLand(farm, 12, 23) && openBottom(farm) === 24 && roadEndRow(farm) === 30);
  const buyAll = (level: number) => {
    farm.level = level;
    for (let guard = 0; guard < 60; guard++) {
      const offer = parcelOffers(farm).find((o) => o.level <= farm.level);
      if (!offer || !buyParcel(farm, offer.parcel)) return;
    }
  };
  buyAll(15);
  const at15 = farm.parcels.length;
  const nextAt15 = parcelOffers(farm).find((o) => !o.river);
  check('lot 1 ends at level 15, the next parcel waits for level 16 and costs a lot', at15 === 16 && nextAt15?.level === 16 && nextAt15.price >= 10_000, `${at15} parcelles, puis niv. ${nextAt15?.level} à ${nextAt15?.price}`);
  buyAll(50);
  check('every parcel for sale can be bought by level 50; the great projects give the last ones', farm.parcels.length === PARCEL_COUNT - GIVEN_PARCELS && farm.parcelsBought === PARCEL_STEPS.length && parcelOffers(farm).length === 0, `${farm.parcels.length} / ${PARCEL_COUNT}`);
  farm.landGifts = GIVEN_PARCELS;
  const nutsBefore = farm.nuts;
  buyAll(50);
  check('the given parcels fill the map, free', farm.parcels.length === PARCEL_COUNT && farm.landGifts === 0 && farm.nuts === nutsBefore, `${farm.parcels.length} / ${PARCEL_COUNT}`);
  const [gx, gy] = gateTile(farm);
  check('the gate follows the farm to the south edge; the road still comes out of the forest', gx === 12 && gy === MAP_H && openBottom(farm) === MAP_H && roadEndRow(farm) === MAP_H + 6, `${gx},${gy}`);
  for (const o of [...farm.objects]) if (placeable(o.type).kind === 'obstacle') farm.objects.splice(farm.objects.indexOf(o), 1);
  const walk = new WalkMap(farm, [gx, gy]);
  check('villagers walk from the gate to the far corners of the south', walk.canReach([0, MAP_H - 1]) && walk.canReach([MAP_W - 1, MAP_H - 1]) && walk.canReach([0, 0]));
  const shed = buyAndPlace(farm, 'cowshed', 3, MAP_H - 4, 0, now);
  saveFarm(farm);
  const back = loadFarm()!;
  check('the south parcels and what stands on them survive a save', back.parcels.length === PARCEL_COUNT && !!shed && back.objects.some((o) => o.uid === shed.uid && o.y === MAP_H - 4));
}

{
  // The barn sorted by kind (docs/ferme.md 28): every item in one group, what is known shown at 0.
  const late = newFarm(now);
  late.level = 50;
  late.projectsDone.push(...PROJECTS.map((p) => p.id));
  late.stock = {};
  const groups = barnGroups(late);
  const shown = groups.flatMap((g) => g.items.map((i) => i.id));
  check('at level 50 the barn shows every item once, at 0, sorted by kind', shown.length === ITEMS.length && new Set(shown).size === ITEMS.length && groups[0].title === 'Cultures' && !groups.some((g) => g.title === 'Autres') && groups.every((g) => g.items.every((i) => i.count === 0)), `${shown.length} / ${ITEMS.length}, ${groups.length} groupes`);
  const early = newFarm(now);
  early.stock = { wheat: 0, truffle: 2 };
  const few = barnGroups(early);
  check('at level 1: the wheat at 0, and a truffle held before its level is shown too', few.length === 2 && few[0].items.map((i) => `${i.id}:${i.count}`).join() === 'wheat:0' && few[1].items.map((i) => `${i.id}:${i.count}`).join() === 'truffle:2', few.map((g) => `${g.title}=${g.items.map((i) => i.id)}`).join(' | '));
  check('an empty item says where it comes from', whereFrom('omelette') === 'Se fait à l’Omeletterie.' && whereFrom('cheese') === 'Se fait à la Laiterie.' && whereFrom('bread') === 'Se fait au Fournil.' && whereFrom('egg') === 'Vient des poules.');
  // More charm steps past the « Ferme de rêve » of 300, each a little better than the one before.
  const ordered = CHARM_STEPS.every((s, i) => i === 0 || (s.min > CHARM_STEPS[i - 1].min && s.orderBonusPercent > CHARM_STEPS[i - 1].orderBonusPercent && s.parcelMinutes < CHARM_STEPS[i - 1].parcelMinutes));
  check('four charm steps past 300, each better than the one before', ordered && CHARM_STEPS.filter((s) => s.min > 300).length === 4);
}

{
  // A use for the wool (docs/ferme.md 28): Eloise had 535 wools in her barn on 05/12.
  const farm = newFarm(now);
  farm.level = 16;
  farm.nuts = 10_000;
  const spot = freeSpotNear(farm, MID, MID, 2, 2)!;
  const felt = buyAndPlace(farm, 'feltWorks', spot[0], spot[1], 0, now);
  farm.stock.wool = 7;
  const queued = !!felt && queueRecipe(farm, felt, 'feltSlippers', now) && queueRecipe(farm, felt, 'feltSheep', now);
  collectMachine(farm, felt!, now + 3 * 60 * MINUTE_MS);
  const woolFirst = Math.min(...RECIPES.filter((r) => 'wool' in r.inputs).map((r) => ('level' in r.unlock ? r.unlock.level : 99)));
  const sheepLevel = ANIMALS.find((a) => a.id === 'sheep')!.unlock;
  check('the Feutrerie turns wool into slippers and felt sheep, from the sheep\'s own level', queued && farm.stock.feltSlippers === 1 && farm.stock.feltSheep === 1 && farm.stock.wool === 0 && 'level' in sheepLevel && woolFirst === sheepLevel.level, `laine utilisée dès le niv. ${woolFirst}`);
  check('orders ask for wool more often than a plain item', (ORDER_WEIGHTS.wool ?? 1) > 1);
}

{
  // Fewer truffles (docs/ferme.md 28): the pigs dig for 4 h 30, one truffle each per collect; a pigsty fed before the
  // change keeps its old time and is collected as it was.
  const farm = newFarm(now);
  farm.level = 12;
  farm.nuts = 10_000;
  const spot = freeSpotNear(farm, MID, MID, 3, 3)!;
  const sty = buyAndPlace(farm, 'pigsty', spot[0], spot[1], 0, now)!;
  for (let i = 0; i < 3; i++) buyAnimal(farm, sty);
  farm.stock.pigFeed = 3;
  feedPen(farm, sty, now);
  const newTime = sty.readyAt === now + 270 * MINUTE_MS;
  const early = collectPen(farm, sty, now + 269 * MINUTE_MS);
  const late = collectPen(farm, sty, now + 270 * MINUTE_MS);
  // An old save: the meal started under the 3-hour pigs, readyAt already written.
  saveFarm({ ...farm, objects: farm.objects.map((o) => (o.uid === sty.uid ? { ...o, fed: 3, readyAt: now + 180 * MINUTE_MS } : o)) });
  const back = loadFarm()!;
  const oldSty = back.objects.find((o) => o.uid === sty.uid)!;
  const oldDone = collectPen(back, oldSty, now + 180 * MINUTE_MS);
  check('the pigs dig for 4 h 30, one truffle each; a meal started before keeps its old time', newTime && early === null && farm.stock.truffle === 3 && !!late && back.stock.truffle === 3 + (oldDone ? 3 : 0) && !!oldDone, `${farm.stock.truffle} puis ${back.stock.truffle}`);
}

{
  // The great projects (docs/ferme.md 29): when they open, what they ask, what they give.
  const nov = now;
  const dec = Date.UTC(2026, 11, 12, 12);
  const feb = Date.UTC(2027, 1, 10, 12);
  const christmas = project('christmas');
  check('the Christmas market is in season from 1 December to 6 January only', !inSeason(christmas, nov) && inSeason(christmas, dec) && inSeason(christmas, Date.UTC(2027, 0, 6, 12)) && !inSeason(christmas, Date.UTC(2027, 0, 8, 12)) && !inSeason(christmas, feb));
  const farm = newFarm(now);
  farm.projectsDone.push('bridge');
  farm.level = 20;
  farm.levelSeen = 20;
  const notes = settle(farm, nov);
  const opened = notes.flatMap((n) => (n.kind === 'project' ? [n.project.id] : []));
  check('level 20 in November: the school opens, Christmas waits for its season', opened.join() === 'school' && isProjectOpen(farm, 'school') && !isProjectOpen(farm, 'christmas'), opened.join());
  const again = settle(farm, dec).flatMap((n) => (n.kind === 'project' ? [n.project.id] : []));
  check('in December the market opens, once', again.join() === 'christmas' && settle(farm, dec).every((n) => n.kind !== 'project'));
  check('a project opened in its season stays open after it', (settle(farm, feb), isProjectOpen(farm, 'christmas')));
  // The skating rink (docs/ferme.md 31): from 15 December to 31 January, then open until it is done.
  const rink = project('rink');
  check('the skating rink is in season from 15 December to 31 January only', !inSeason(rink, dec) && inSeason(rink, Date.UTC(2026, 11, 15, 12)) && inSeason(rink, Date.UTC(2027, 0, 31, 12)) && !inSeason(rink, feb));
  const rinkOpened = settle(farm, Date.UTC(2026, 11, 20, 12)).flatMap((n) => (n.kind === 'project' ? [n.project.id] : []));
  check('on 20 December at level 20 the rink opens, and stays open in February', rinkOpened.join() === 'rink' && (settle(farm, feb), isProjectOpen(farm, 'rink')), rinkOpened.join());
  check('the hall and the lake wait for their level', !isProjectOpen(farm, 'hall') && !isProjectOpen(farm, 'lake') && ((farm.level = 28), settle(farm, feb), isProjectOpen(farm, 'hall') && isProjectOpen(farm, 'lake')));
  const young = newFarm(now);
  young.level = 11;
  settle(young, dec);
  check('no Christmas market before level 12', !isProjectOpen(young, 'christmas'));

  // Every stage given and finished in turn: what the whole of each project pays.
  // Level 50 at Easter: every project is open (the Chandeleur since February).
  farm.level = 50;
  settle(farm, Date.UTC(2027, 3, 1, 12));
  const ids = PROJECTS.map((p) => p.id).filter((id) => id !== 'bridge');
  const stuck: string[] = [];
  for (const id of ids) {
    for (const stage of project(id).stages) {
      for (const [item, n] of Object.entries(stage.items)) farm.stock[item as ItemId] = (farm.stock[item as ItemId] ?? 0) + (n ?? 0) + 3;
      for (const item of Object.keys(stage.items)) giveToProject(farm, id, item as ItemId);
      farm.nuts += stage.nuts;
      if (!isStageFilled(farm, id) || !finishStage(farm, id)) stuck.push(`${id}: ${stage.text}`);
    }
  }
  check('every stage of every project can be given and finished', stuck.length === 0 && ids.every((id) => farm.projectsDone.includes(id) && !isProjectOpen(farm, id)), stuck.join(' | '));
  const land = PROJECTS.reduce((s, p) => s + p.stages.reduce((t, st) => t + (st.reward?.land ?? 0), 0), 0);
  check('the projects give exactly the parcels the map keeps for them', land === GIVEN_PARCELS && farm.landGifts === GIVEN_PARCELS, `${land} / ${GIVEN_PARCELS}`);
  check('the stages give their decorations and the Christmas sheep', farm.decorStore.christmasChalet === 1 && farm.decorStore.candyCane === 4 && farm.decorStore.schoolBell === 1 && farm.waitingBreeds.includes('christmasSheep'));
  check('the rink gives its winter decorations and the hen in a bonnet', farm.decorStore.iceLantern === 4 && farm.decorStore.igloo === 1 && farm.decorStore.iceSwan === 1 && farm.decorStore.skatingRink === 1 && farm.waitingBreeds.includes('bonnetHen'));
  check('the rink asks only for what a farm makes by level 20', rink.stages.every((st) => Object.keys(st.items).every((i) => {
    const r = RECIPES.find((x) => x.item === i);
    const a = ANIMALS.find((x) => x.product === i);
    const c = CROPS.find((x) => x.id === i);
    const level = r ? ('level' in r.unlock ? r.unlock.level : 99) : a ? ('level' in a.unlock ? a.unlock.level : 99) : c ? ('level' in c.unlock ? c.unlock.level : 99) : 99;
    return level <= 20;
  })));
  check('every item a project asks for exists and can be made by the level it opens', PROJECTS.every((p) => p.stages.every((s) => Object.keys(s.items).every((i) => ITEMS.some((it) => it.id === i)))));
  check('the school done, the children add a 4th task of the day', dailyTaskCount(farm) === 4 && dailyTaskCount(newFarm(now)) === 3 && (() => {
    farm.daily = undefined;
    settle(farm, feb);
    return farm.daily!.tasks.length === 4;
  })(), `${farm.daily?.tasks.length}`);

  // What the hall and the lake bring onto the farm.
  farm.level = 30;
  ensureGifts(farm, feb);
  const hallCart = farm.objects.filter((o) => o.type === 'hallCart').length;
  const ponds = farm.objects.filter((o) => o.type === 'fishingPond').length;
  check('the hall\'s cart and the fishing pond stand on the farm, one each', hallCart === 1 && ponds === 1 && (ensureGifts(farm, feb), farm.objects.filter((o) => o.type === 'hallCart' || o.type === 'fishingPond').length === 2));
  const random = mulberry32(29);
  check('the hall\'s cart brings its own order, of 12 to 16 items, and a parcel', refillCart(farm, feb, random, 'hallCart') && (() => {
    const o = farm.hallCart.order!;
    const n = Object.values(o.items).reduce((s, k) => s + (k ?? 0), 0);
    return n >= 12 && n <= 16 && Object.keys(o.items).length <= 4 && o.parcel === true;
  })());
  const hallOrder = farm.hallCart.order!;
  for (const [id, n] of Object.entries(hallOrder.items)) farm.stock[id as ItemId] = n;
  const mail = farm.mail.waiting;
  const marketBefore = farm.cart.order;
  check('the hall\'s cart pays, leaves, and leaves the market cart as it was', deliverCart(farm, feb, 'hallCart') !== null && farm.hallCart.order === null && farm.cart.order === marketBefore && farm.mail.waiting === mail + 1);

  // Fishing.
  farm.pond = { fish: 0, nextAt: feb };
  check('a fish comes back every half hour, up to a full pond', refillPond(farm, feb + 3 * FISH_MINUTES * MINUTE_MS - 1) === 3 && refillPond(farm, feb + 100 * FISH_MINUTES * MINUTE_MS) === POND_SIZE - 3 && farm.pond.fish === POND_SIZE);
  const fishRandom = mulberry32(30);
  const nuts = farm.nuts;
  let golden = 0;
  for (let i = 0; i < 4000; i++) {
    farm.pond.fish = 1;
    const c = catchFish(farm, fishRandom)!;
    if (c.fish.id === 'goldenFish') golden++;
  }
  const weights = FISH.reduce((s, f) => s + f.weight, 0);
  const goldShare = FISH.find((f) => f.id === 'goldenFish')!.weight / weights;
  check('fish go to the barn, the golden fish pays and swims back', (farm.stock.perch ?? 0) > (farm.stock.trout ?? 0) && (farm.stock.trout ?? 0) > (farm.stock.crayfish ?? 0) && golden > 0 && caught(farm, 'goldenFish') === golden && farm.nuts > nuts && !('goldenFish' in farm.stock), `${golden} poissons d'or sur 4000 (attendu ~${Math.round(4000 * goldShare)})`);
  check('an empty pond gives nothing', ((farm.pond.fish = 0), catchFish(farm, fishRandom) === null));
  check('orders ask for fish once the pond is there, never for the golden one', orderable(farm).includes('perch') && !orderable(farm).includes('goldenFish' as ItemId) && !orderable(newFarm(now)).includes('perch'));
  check('a farm without a pond gets no fish', (() => {
    const none = newFarm(now);
    none.pond = { fish: 0, nextAt: now };
    return refillPond(none, now + 10 * FISH_MINUTES * MINUTE_MS) === 0;
  })());

  // The new fields survive a save, and an old save without them loads with their defaults.
  farm.landGifts = 2;
  farm.pond = { fish: 5, nextAt: feb + 1000 };
  saveFarm(farm);
  const back = loadFarm()!;
  check('the hall cart, the given parcels and the pond survive a save', back.landGifts === 2 && back.pond.fish === 5 && back.pond.nextAt === feb + 1000 && back.projectsDone.includes('lake') && back.decorStore.sleigh === 1);
  const raw = JSON.parse(store.get('mini-jeux.save')!) as { games: { farm: Record<string, unknown> } };
  delete raw.games.farm.hallCart;
  delete raw.games.farm.landGifts;
  delete raw.games.farm.pond;
  store.set('mini-jeux.save', JSON.stringify(raw));
  const oldBack = loadFarm()!;
  check('a save from before the great projects loads with an empty hall cart, no given parcel and a full pond', !!oldBack && oldBack.landGifts === 0 && oldBack.hallCart.order === null && oldBack.pond.fish === POND_SIZE);
}

// -----------------------------------------------
// LEVELS 31 TO 50 (docs/ferme.md 30)
// -----------------------------------------------
{
  // The XP table: up to level 50, the levels past 30 start near 40 000 without a jump, and only grow.
  const tail = Array.from({ length: 20 }, (_, i) => xpToNext(30 + i)!);
  check('the farm goes to level 50; past 30 the levels start near 40 000 and only grow', MAX_LEVEL === 50 && xpToNext(50) === null && tail[0] >= xpToNext(29)! && tail[0] <= 1.1 * xpToNext(29)! && tail.every((n, i) => i === 0 || n > tail[i - 1]), `${tail[0]} ... ${tail[19]}`);

  // Half-way through a level past 30, Gaston brings a parcel, once.
  const half = newFarm(now);
  half.level = 35;
  half.levelSeen = 35;
  half.xp = Math.ceil(xpToNext(35)! / 2);
  const mailBefore = half.mail.waiting;
  const first = settle(half, now).filter((n) => n.kind === 'half').length;
  const second = settle(half, now).filter((n) => n.kind === 'half').length;
  const young = newFarm(now);
  young.level = 30;
  young.levelSeen = 30;
  young.xp = Math.ceil(xpToNext(30)! / 2);
  check('half-way through a level past 30, a parcel comes, once; not at level 30', first === 1 && second === 0 && half.mail.waiting === mailBefore + 1 && half.halfParcel === 35 && settle(young, now).every((n) => n.kind !== 'half'));

  // The pens grow by one place for every pen of a kind, at level 33 and level 41.
  const farm = newFarm(now);
  farm.level = 32;
  farm.nuts = 10_000_000;
  const coop = placeAnywhere(farm, 'coop')!;
  for (let i = 0; i < 6; i++) buyAnimal(farm, coop);
  const fullAt6 = !buyAnimal(farm, coop) && coop.animals!.length === 6;
  const notYet = !buyPenStep(farm, 'coop');
  farm.level = 33;
  const step = nextPenStep(farm, 'coop');
  const bought = buyPenStep(farm, 'coop');
  const seventh = buyAnimal(farm, coop) && coop.animals!.length === 7 && penSize(farm, 'coop') === 7;
  const waits = !buyPenStep(farm, 'coop') && nextPenStep(farm, 'coop')?.level === 41;
  farm.level = 41;
  const last = buyPenStep(farm, 'coop') && penSize(farm, 'coop') === 8 && nextPenStep(farm, 'coop') === null;
  check('a pen step adds a place to every pen of the kind, at level 33 then 41, two at most', fullAt6 && notYet && step?.level === 33 && step.price === 50 * placeable('coop').price && bought && seventh && waits && last);
  const alpacas = newFarm(now);
  alpacas.level = 33;
  check('a pen step waits for its animal: the peacocks are enlarged from level 46', nextPenStep(alpacas, 'peacockAviary')?.level === 46 && nextPenStep(alpacas, 'alpacaPen')?.level === 33);

  // The Cookiterie feeds the larger pens: a 4th copy at level 33, a 5th at 41; other machines stay at three.
  const cookiery = placeable('cookiery');
  const at = (level: number, id: PlaceableId) => ((farm.level = level), capOf(farm, placeable(id)));
  check('the Cookiterie gets a 4th copy at level 33 and a 5th at 41, the mill stays at three', at(32, 'cookiery') === 3 && at(33, 'cookiery') === 4 && at(41, 'cookiery') === 5 && at(50, 'mill') === 3 && capOf(farm, cookiery) === 5);
  check('the Bergerie gets a 4th copy at level 26 (docs/ferme.md 35), and no 5th', at(25, 'sheepfold') === 3 && at(26, 'sheepfold') === 4 && at(50, 'sheepfold') === 4 && at(50, 'cowshed') === 3);

  // The little train: given by the station, three wagons of raw goods, each loaded and paid on its own.
  const rail = newFarm(now);
  rail.level = 45;
  rail.nuts = 1_000_000;
  rail.projectsDone.push('bridge', 'lake', 'station');
  for (const id of ['coop', 'goatShed', 'hive', 'pigsty', 'sheepfold'] as const) {
    const spot = freeSpotNear(rail, MID, MID, 3, 3);
    const pen = spot && buyAndPlace(rail, id, spot[0], spot[1], 0, now);
    if (pen) buyAnimal(rail, pen);
  }
  rail.nuts = 0;
  ensureGifts(rail, now);
  const random = mulberry32(30);
  let wrongGoods = 0;
  let heavy = 0;
  for (let i = 0; i < 200; i++) {
    const order = rollCart(rail, random, 'train');
    for (const [id, n] of Object.entries(order.items) as [ItemId, number][]) {
      if (!isTrainGood(id) || CROPS.some((c) => c.id === id) || RECIPES.some((r) => r.item === id) || id === 'egg' || id === 'milk') wrongGoods++;
      if (n > TRAIN_WAGON_MAX || n < 5) heavy++;
    }
  }
  check('the station brings the train; its wagons hold animals\' goods, fruit and fish, never a crop, an egg or the milk', rail.objects.some((o) => o.type === 'train') && wrongGoods === 0 && heavy === 0, `${wrongGoods} mauvais, ${heavy} hors bornes`);
  check('the train comes back to the station on its own', refillCart(rail, now, random, 'train') && rail.train.order !== null && Object.keys(rail.train.order.items).length === 3);
  const order = rail.train.order!;
  const goods = Object.entries(order.items) as [ItemId, number][];
  const missing = loadWagon(rail, now, goods[0][0]) === null;
  for (const [id, n] of goods) rail.stock[id] = n;
  const mail = rail.mail.waiting;
  const one = loadWagon(rail, now, goods[0][0]);
  const twice = loadWagon(rail, now, goods[0][0]) === null;
  const partly = rail.train.order === order && rail.nuts === one?.nuts && !one.last && rail.stock[goods[0][0]] === 0 && rail.mail.waiting === mail;
  saveFarm(rail);
  const back = loadFarm()!;
  const kept = back.train.order?.loaded?.join() === goods[0][0];
  loadWagon(rail, now, goods[1][0]);
  const third = loadWagon(rail, now, goods[2][0]);
  const total = goods.reduce((sum, [id]) => sum + wagonPay(order, id).nuts, 0);
  check('a wagon is paid when it is loaded, once, and only with its goods in the barn', missing && !!one && one.nuts > 0 && twice && partly);
  check('the last wagon brings a parcel and sends the train away for 8 hours', !!third?.last && rail.train.order === null && rail.train.nextAt === now + 480 * MINUTE_MS && rail.mail.waiting === mail + 1 && rail.nuts === total && Math.abs(total - order.nuts) <= 2, `${rail.nuts} / ${order.nuts}`);
  check('the wagons already loaded, the pen steps and the half-way parcel survive a save', kept && (() => {
    farm.halfParcel = 37;
    saveFarm(farm);
    const again = loadFarm()!;
    return again.penSteps.coop === 2 && again.halfParcel === 37;
  })());
  const raw = JSON.parse(store.get('mini-jeux.save')!) as { games: { farm: Record<string, unknown> } };
  delete raw.games.farm.train;
  delete raw.games.farm.penSteps;
  delete raw.games.farm.halfParcel;
  store.set('mini-jeux.save', JSON.stringify(raw));
  const old = loadFarm()!;
  check('a save from before level 31 loads with no train order, no pen step and no half-way parcel', !!old && old.train.order === null && Object.keys(old.penSteps).length === 0 && old.halfParcel === 0);

  // What the story asks of levels 31 to 50 can be done.
  const owned = new Set(PLACEABLES.map((p) => p.id as string));
  const made = new Set([...RECIPES.map((r) => `produce:${r.item}`), ...ANIMALS.map((a) => `collect:${a.product}`)]);
  const late = QUESTS.filter((q) => 'level' in q.unlock && q.unlock.level > 30);
  const impossible = late.flatMap((q) => q.objectives.filter((o) => ('own' in o ? !owned.has(o.own) : !made.has(o.key))).map(() => q.id));
  check('the quests of levels 31 to 50 ask for what exists, in a chain', late.length >= 15 && impossible.length === 0 && late.every((q) => !q.after || QUESTS.some((x) => x.id === q.after)), `${late.length} quêtes, ${impossible.join()}`);
}

// -----------------------------------------------
// AMBIANCES (docs/ferme.md 34): owned by finishing their project, worn only while owned, announced once, saved
// -----------------------------------------------
{
  const farm = newFarm(now);
  check('a new farm wears the spring and owns nothing else', currentAmbiance(farm) === 'spring' && !ownsAmbiance(farm, 'christmas') && unannouncedAmbiances(farm).length === 0);
  check('the Christmas ambiance cannot be worn before the market is finished', !wearAmbiance(farm, 'christmas') && farm.ambiance === undefined);
  farm.projectsDone.push('christmas');
  const fresh = unannouncedAmbiances(farm);
  markAmbiancesAnnounced(farm, fresh);
  check('the market finished (even before ambiances existed), Christmas is owned and announced once', ownsAmbiance(farm, 'christmas') && fresh.join() === 'christmas' && unannouncedAmbiances(farm).length === 0);
  check('worn, it survives a save', wearAmbiance(farm, 'christmas') && (saveFarm(farm), loadFarm()!.ambiance === 'christmas' && loadFarm()!.ambiancesSeen?.join() === 'christmas'));
  check('back to the spring, no ambiance is kept', wearAmbiance(farm, 'spring') && farm.ambiance === undefined && (saveFarm(farm), loadFarm()!.ambiance === undefined));
  farm.ambiance = 'christmas';
  farm.projectsDone = farm.projectsDone.filter((id) => id !== 'christmas');
  check('an ambiance no longer owned is not worn', currentAmbiance(farm) === 'spring');
  const raw = JSON.parse(store.get('mini-jeux.save')!) as { games: { farm: Record<string, unknown> } };
  raw.games.farm.ambiance = 'volcano';
  raw.games.farm.ambiancesSeen = ['christmas', 'volcano', 3];
  store.set('mini-jeux.save', JSON.stringify(raw));
  const odd = loadFarm()!;
  check('an unknown ambiance in a save is dropped', odd.ambiance === undefined && odd.ambiancesSeen?.join() === 'christmas');
  check('every ambiance but the default comes from a real project', AMBIANCES.every((a) => a.id === 'spring' ? !a.project : PROJECTS.some((p) => p.id === a.project)));
}

console.log(failures === 0 ? '\nTout est bon.' : `\n${failures} vérification(s) en échec.`);
if (failures > 0) process.exitCode = 1;
