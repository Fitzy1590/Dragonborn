import { hero, statAt, type Stat } from "../../data/characters";
import { ITEMS, RECIPES, type Item, type Slot } from "../../data/items";
import { SKILLS } from "../../data/skills";

export interface Inventory {
  gold: number;
  materials: Record<string, number>;
  items: string[];
  equipped: Record<string, Partial<Record<Slot, string>>>;
}

export function canCraft(inv: Inventory, itemId: string): boolean {
  const r = RECIPES.find((x) => x.item === itemId);
  return !!r && inv.gold >= r.gold && Object.entries(r.cost).every(([m, n]) => (inv.materials[m] ?? 0) >= n);
}

/** Atomic: either every cost is paid and the item granted, or nothing changes (AC-I2). */
export function craft(inv: Inventory, itemId: string): Inventory {
  const r = RECIPES.find((x) => x.item === itemId);
  if (!r || !canCraft(inv, itemId)) return inv;
  const materials = { ...inv.materials };
  for (const [m, n] of Object.entries(r.cost)) materials[m] = (materials[m] ?? 0) - n;
  return { ...inv, gold: inv.gold - r.gold, materials, items: [...inv.items, itemId] };
}

export function canEquip(heroId: string, item: Item): boolean {
  return !item.family || item.family === hero(heroId).family;
}

export function equip(inv: Inventory, heroId: string, itemId: string): Inventory {
  const item = ITEMS[itemId];
  if (!item || !inv.items.includes(itemId) || !canEquip(heroId, item)) return inv;
  // one copy, one wearer
  const equipped: Inventory["equipped"] = {};
  const owned = inv.items.filter((i) => i === itemId).length;
  let worn = 0;
  for (const [h, slots] of Object.entries(inv.equipped)) {
    const copy = { ...slots };
    if (h !== heroId && copy[item.slot] === itemId && ++worn >= owned) delete copy[item.slot];
    equipped[h] = copy;
  }
  equipped[heroId] = { ...equipped[heroId], [item.slot]: itemId };
  return { ...inv, equipped };
}

/** Level stats, plus flat item stats, then skill percentages once. */
export function heroStats(heroId: string, level: number, inv: Inventory, skills: readonly string[]): Record<Stat, number> {
  const h = hero(heroId);
  const worn = Object.values(inv.equipped[heroId] ?? {}).map((id) => ITEMS[id]);
  const out = {} as Record<Stat, number>;
  for (const k of ["hp", "atk", "mag", "def", "res", "spd"] as const) {
    const flat = worn.reduce((a, i) => a + (i?.stats[k] ?? 0), 0);
    const pct = SKILLS.reduce((a, s) => a + (s.hero === heroId && s.effect.kind === "stat" && s.effect.stat === k && skills.includes(s.id) ? s.effect.pct : 0), 0);
    out[k] = Math.round((statAt(h, k, level) + flat) * (1 + pct / 100));
  }
  return out;
}

export function skillPower(heroId: string, skills: readonly string[]): number {
  return SKILLS.reduce((a, s) => {
    if (s.hero !== heroId || !skills.includes(s.id)) return a;
    return a + (s.effect.kind === "power" ? s.effect.pct : s.effect.kind === "capstone" ? 15 : 0) / 100;
  }, 1);
}
