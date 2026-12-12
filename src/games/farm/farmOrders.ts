import { ANIMALS } from './data/animals';
import { CROPS } from './data/crops';
import { item } from './data/items';
import { FEEDS, RECIPES } from './data/machines';
import { orderSlots } from './data/levels';
import { PERSON_IDS } from './data/people';
import { TREE_YIELDS } from './data/placeables';
import { FISH } from './data/fish';
import type { CartId, ItemId, TreeId } from './data/types';
import { MINUTE_MS } from './farmTime';
import { cartOf, type CartOrder, type FarmSave, type Order } from './farmSave';
import { charm, earn, emit, gainXp, hasItems, isUnlocked, ownCount, pay, takeItems } from './farmProgress';
import { charmStep } from './data/charm';

// -----------------------------------------------
// THE ORDER BOARD (docs/ferme.md 4.5): orders never expire
// -----------------------------------------------

/** An order pays this many times the value of its items, plus this share of it in XP. */
export const ORDER_NUTS = 1.6;
export const ORDER_XP = 0.35;
const SERVED_WAIT_MINUTES = 1;
const REFUSED_WAIT_MINUTES = 15;
const MAX_QUANTITY = 12;
const MIN_CAP = 4;
/** A "coup de cœur" order, from level 2: double Eloisettes and a parcel. */
export const SPECIAL_CHANCE = 0.12;
export const SPECIAL_LEVEL = 2;

/**
 * The village asks for these more often than the rest (each counts as this many items when an order is drawn): the hens
 * and the pigs give a lot, and their eggs and truffles piled up in the barn, the sheep's wool too (docs/ferme.md 28).
 */
export const ORDER_WEIGHTS: Partial<Record<ItemId, number>> = { egg: 3, truffle: 4, wool: 3 };

/** One item of the pool, each drawn as often as its weight (ORDER_WEIGHTS, 1 by default); one random number per draw. */
export function drawItem(pool: readonly ItemId[], random: () => number): ItemId {
  const weight = (id: ItemId) => ORDER_WEIGHTS[id] ?? 1;
  let roll = random() * pool.reduce((sum, id) => sum + weight(id), 0);
  for (const id of pool) if ((roll -= weight(id)) < 0) return id;
  return pool[pool.length - 1];
}

/** Items the farm can make right now and that people ask for (feeds stay for the animals). */
export function orderable(save: FarmSave): ItemId[] {
  const list: ItemId[] = CROPS.filter((c) => isUnlocked(save, c.unlock)).map((c) => c.id);
  for (const r of RECIPES) if (!FEEDS.includes(r.item) && isUnlocked(save, r.unlock) && ownCount(save, r.machine) > 0) list.push(r.item);
  for (const a of ANIMALS) if (ownCount(save, a.id) > 0) list.push(a.product);
  // Fruit from the trees on the farm (the hazel gives Eloisettes, nothing to ask).
  for (const [tree, y] of Object.entries(TREE_YIELDS)) if ('item' in y.gives && ownCount(save, tree as TreeId) > 0) list.push(y.gives.item);
  // Fish once there is a pond to catch them (the golden one never reaches the barn).
  if (ownCount(save, 'fishingPond') > 0) for (const f of FISH) if (!f.orderPercent) list.push(f.id as ItemId);
  return list;
}

/** The value of the goods in an average order at this level (orders draw from half to one and a half times it). */
export function orderBasket(level: number): number {
  return 12 + 10 * level;
}

/** What an average order pays at this level, before charm and "coup de coeur". */
export function averageOrderNuts(level: number): number {
  return orderBasket(level) * ORDER_NUTS;
}

/** One to three products, their quantities following the level. */
export function rollOrder(save: FarmSave, random: () => number): Order {
  const pool = orderable(save);
  const n = Math.min(pool.length, 1 + (random() < 0.5 ? 1 : 0) + (save.level >= 5 && random() < 0.25 ? 1 : 0));
  // From a small basket to a big one: the same mean as before, a wider spread so no two orders look alike.
  const target = orderBasket(save.level) * (0.45 + 1.1 * random());
  const picked = new Set<ItemId>();
  while (picked.size < n) picked.add(drawItem(pool, random));
  const items: Partial<Record<ItemId, number>> = {};
  let value = 0;
  for (const id of picked) {
    const v = item(id).value;
    // A cap drawn per item, so cheap goods do not always come by the dozen.
    const cap = MIN_CAP + Math.round(random() * (MAX_QUANTITY - MIN_CAP));
    const qty = Math.max(1, Math.min(cap, Math.round(target / n / v)));
    items[id] = qty;
    value += qty * v;
  }
  const special = save.level >= SPECIAL_LEVEL && random() < SPECIAL_CHANCE;
  // Someone who has no order on the board yet: each villager comes to the gate for one order at a time.
  const free = PERSON_IDS.filter((p) => !save.orders.some((o) => o.who === p));
  const people = free.length > 0 ? free : PERSON_IDS;
  return {
    id: save.nextOrderId++,
    who: people[Math.floor(random() * people.length)],
    items,
    nuts: Math.round(value * ORDER_NUTS * (1 + charmStep(charm(save)).step.orderBonusPercent / 100) * (special ? 2 : 1)),
    xp: Math.max(1, Math.round(value * ORDER_XP)),
    ...(special ? { special } : {}),
  };
}

/** Fills the board up to its places: an empty place gets its order once its wait is over. Returns how many came. */
export function refillOrders(save: FarmSave, now: number, random: () => number = Math.random): number {
  while (save.orders.length + save.orderWaits.length < orderSlots(save.level)) save.orderWaits.push(now);
  const due = save.orderWaits.filter((t) => t <= now);
  save.orderWaits = save.orderWaits.filter((t) => t > now);
  for (let i = 0; i < due.length; i++) save.orders.push(rollOrder(save, random));
  return due.length;
}

export function canDeliver(save: FarmSave, order: Order): boolean {
  return hasItems(save, order.items);
}

export function deliver(save: FarmSave, id: number, now: number): Order | null {
  const order = save.orders.find((o) => o.id === id);
  if (!order || !canDeliver(save, order)) return null;
  takeItems(save, order.items);
  save.orders = save.orders.filter((o) => o !== order);
  save.orderWaits.push(now + SERVED_WAIT_MINUTES * MINUTE_MS);
  for (const [itemId, n] of Object.entries(order.items)) emit(save, { type: 'deliver', target: itemId, count: n ?? 0 });
  emit(save, { type: 'order', count: 1 });
  earn(save, order.nuts);
  if (order.special) pay(save, { parcels: 1 });
  gainXp(save, order.xp);
  return order;
}

/** Refuses an order: a new one comes in 15 minutes, or at once for a helping hand. */
export function refuse(save: FarmSave, id: number, now: number, helpingHand: boolean): boolean {
  if (!save.orders.some((o) => o.id === id)) return false;
  if (helpingHand) {
    if (save.boosters.helpingHand <= 0) return false;
    save.boosters.helpingHand--;
  }
  save.orders = save.orders.filter((o) => o.id !== id);
  save.orderWaits.push(helpingHand ? now : now + REFUSED_WAIT_MINUTES * MINUTE_MS);
  return true;
}

export function deliverableCount(save: FarmSave): number {
  return save.orders.filter((o) => canDeliver(save, o)).length;
}

// -----------------------------------------------
// THE CARTS (docs/ferme.md 18 and 29): one big order of several kinds, better paid, back a few hours after
// -----------------------------------------------

export interface CartRule {
  /** Kinds of goods asked, and how many goods in all. */
  kinds: number;
  goods: [number, number];
  /** It pays this many times the value of its items (the board: ORDER_NUTS), and this share in XP. */
  nuts: number;
  xp: number;
  parcelChance: number;
  /** Minutes before it comes back once served. */
  backMinutes: number;
}

export const CARTS: Record<CartId, CartRule> = {
  marketCart: { kinds: 3, goods: [6, 9], nuts: 2.2, xp: 0.45, parcelChance: 0.35, backMinutes: 180 },
  // The hall's: a bigger load, longer away, always with a parcel; little XP, so the levels keep their pace.
  hallCart: { kinds: 4, goods: [12, 16], nuts: 2.4, xp: 0.25, parcelChance: 1, backMinutes: 360 },
};

export const CART_NUTS = CARTS.marketCart.nuts;
export const CART_XP = CARTS.marketCart.xp;
export const CART_PARCEL_CHANCE = CARTS.marketCart.parcelChance;
export const CART_BACK_MINUTES = CARTS.marketCart.backMinutes;
/** Minutes before a cart sent away without its goods comes back with another order. */
export const CART_SENT_AWAY_MINUTES = 60;

/** A cart's order, rolled when it is on the farm and its wait is over. Returns true when one came. */
export function refillCart(save: FarmSave, now: number, random: () => number = Math.random, id: CartId = 'marketCart'): boolean {
  const cart = cartOf(save, id);
  if (cart.order || now < cart.nextAt || ownCount(save, id) === 0) return false;
  cart.order = rollCart(save, random, id);
  return true;
}

/** Several kinds (fewer early on), the market's worth about three board orders, the hall's about six. */
export function rollCart(save: FarmSave, random: () => number, id: CartId = 'marketCart'): CartOrder {
  const rule = CARTS[id];
  const pool = orderable(save);
  const kinds = Math.min(rule.kinds, pool.length);
  const picked = new Set<ItemId>();
  while (picked.size < kinds) picked.add(drawItem(pool, random));
  const total = rule.goods[0] + Math.floor(random() * (rule.goods[1] - rule.goods[0] + 1));
  const items: Partial<Record<ItemId, number>> = {};
  [...picked].forEach((id, i) => (items[id] = Math.floor(total / kinds) + (i < total % kinds ? 1 : 0)));
  const value = Object.entries(items).reduce((s, [id, n]) => s + item(id as ItemId).value * (n ?? 0), 0);
  return {
    items,
    nuts: Math.round(value * rule.nuts * (1 + charmStep(charm(save)).step.orderBonusPercent / 100)),
    xp: Math.max(1, Math.round(value * rule.xp)),
    parcel: random() < rule.parcelChance,
  };
}

export function deliverCart(save: FarmSave, now: number, id: CartId = 'marketCart'): CartOrder | null {
  const cart = cartOf(save, id);
  const order = cart.order;
  if (!order || !hasItems(save, order.items)) return null;
  takeItems(save, order.items);
  cart.order = null;
  cart.nextAt = now + CARTS[id].backMinutes * MINUTE_MS;
  for (const [itemId, n] of Object.entries(order.items)) emit(save, { type: 'deliver', target: itemId, count: n ?? 0 });
  emit(save, { type: 'order', target: 'cart', count: 1 });
  earn(save, order.nuts);
  if (order.parcel) pay(save, { parcels: 1 });
  gainXp(save, order.xp);
  return order;
}

/** Sends a cart away empty: another order comes an hour later. */
export function sendCartAway(save: FarmSave, now: number, id: CartId = 'marketCart'): boolean {
  const cart = cartOf(save, id);
  if (!cart.order) return false;
  cart.order = null;
  cart.nextAt = now + CART_SENT_AWAY_MINUTES * MINUTE_MS;
  return true;
}