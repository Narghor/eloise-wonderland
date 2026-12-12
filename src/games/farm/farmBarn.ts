import { ANIMALS } from './data/animals';
import { CROPS } from './data/crops';
import { FISH } from './data/fish';
import { ITEMS } from './data/items';
import { RECIPES } from './data/machines';
import { PLACEABLES, TREE_YIELDS, placeable } from './data/placeables';
import type { ItemId, MachineId, TreeId, Unlock } from './data/types';
import { have, isUnlocked } from './farmProgress';
import type { FarmSave } from './farmSave';

// -----------------------------------------------
// THE BARN, SORTED BY KIND (docs/ferme.md 28, Eloise's feedback of 05/12)
// -----------------------------------------------
// Crops, fruit, animal products, then what each machine makes, the machines in the order they open. Everything the
// player is meant to know is shown, at 0 when there is none left: what is open at her level, or anything she holds.

export interface BarnGroup {
  title: string;
  items: { id: ItemId; count: number }[];
}

interface Line {
  id: ItemId;
  unlock: Unlock;
}

const levelOf = (u: Unlock) => ('level' in u ? u.level : 99);

/** The groups in their order, each with its items in the order they open (a sort keeps the data's order between equals). */
function lines(): { title: string; lines: Line[] }[] {
  const fruit: Line[] = Object.entries(TREE_YIELDS).flatMap(([tree, y]) => ('item' in y.gives ? [{ id: y.gives.item, unlock: placeable(tree as TreeId).unlock }] : []));
  const machines = PLACEABLES.filter((p) => p.kind === 'machine').sort((a, b) => levelOf(a.unlock) - levelOf(b.unlock));
  return [
    { title: 'Cultures', lines: CROPS.map((c) => ({ id: c.id, unlock: c.unlock })) },
    { title: 'Fruits', lines: fruit },
    { title: 'Produits des animaux', lines: ANIMALS.map((a) => ({ id: a.product, unlock: a.unlock })) },
    { title: 'Pêche', lines: FISH.filter((f) => !f.orderPercent).map((f) => ({ id: f.id as ItemId, unlock: placeable('fishingPond').unlock })) },
    ...machines.map((m) => ({
      title: m.name,
      lines: RECIPES.filter((r) => r.machine === (m.id as MachineId))
        .sort((a, b) => levelOf(a.unlock) - levelOf(b.unlock))
        .map((r) => ({ id: r.item, unlock: r.unlock })),
    })),
  ];
}

/** What the barn shows: the groups that have something, each item with its count, 0 included. */
export function barnGroups(save: FarmSave): BarnGroup[] {
  const groups = lines().map((g) => ({
    title: g.title,
    items: g.lines.filter((l) => have(save, l.id) > 0 || isUnlocked(save, l.unlock)).map((l) => ({ id: l.id, count: have(save, l.id) })),
  }));
  // Anything held that no group lists (never expected): shown at the end rather than lost.
  const listed = new Set(groups.flatMap((g) => g.items.map((i) => i.id)));
  const others = ITEMS.filter((i) => !listed.has(i.id) && have(save, i.id) > 0).map((i) => ({ id: i.id, count: have(save, i.id) }));
  if (others.length > 0) groups.push({ title: 'Autres', items: others });
  return groups.filter((g) => g.items.length > 0);
}

/** Where an item comes from, said when an empty one is touched: « Se fait au Fournil. » */
export function whereFrom(id: ItemId): string {
  if (CROPS.some((c) => c.id === id)) return 'Se sème dans un champ.';
  const animal = ANIMALS.find((a) => a.product === id);
  if (animal) return `Vient des ${animal.plural.toLowerCase()}.`;
  const tree = (Object.keys(TREE_YIELDS) as TreeId[]).find((t) => { const g = TREE_YIELDS[t].gives; return 'item' in g && g.item === id; });
  if (tree) return `Se cueille sur le ${placeable(tree).name}.`;
  if (FISH.some((f) => f.id === id)) return 'Se pêche à l’étang.';
  const recipe = RECIPES.find((r) => r.item === id);
  if (recipe) {
    const name = placeable(recipe.machine).name;
    return `Se fait ${/^[AEIOUÉ]/.test(name) ? `à l’${name}` : FEMININE_MACHINES.has(recipe.machine) ? `à la ${name}` : `au ${name}`}.`;
  }
  return '';
}

/** The machines whose name takes « la » (« à la Laiterie »); the others take « le » (« au Fournil »). */
const FEMININE_MACHINES: ReadonlySet<MachineId> = new Set([
  'dairy', 'spinning', 'cookiery', 'refinery', 'jamKitchen', 'candyShop', 'soapWorks', 'creperie', 'feltWorks',
]);
