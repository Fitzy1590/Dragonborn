import { hero, statAt, type Stat } from "../../data/characters";
import { ITEMS, RARITIES, RECIPES, UPGRADE, type BaseItem, type Gear, type Slot } from "../../data/items";
import { SKILLS } from "../../data/skills";
import { int, next, rng, type Rng } from "../../core/rng";

export interface Inventory {
  gold: number;
  materials: Record<string, number>;
  items: string[];
  equipped: Record<string, Partial<Record<Slot, string>>>;
}
export interface Item extends BaseItem { code: string; rarity: number; level: number; upgrade: number; }

/** An item is a short code: `base`, or `base~rarity~itemLevel~seed`, with `+n` once upgraded. */
export function itemOf(code: string): Item | null {
  const m = /^([a-z-]+)(?:~([0-3])~(\d{1,3})~(\d{1,10}))?(?:\+([1-5]))?$/.exec(code);
  const base = m && ITEMS[m[1]!];
  if (!m || !base) return null;
  const rarity = Number(m[2] ?? 0), level = Number(m[3] ?? 0), upgrade = Number(m[5] ?? 0);
  const k = RARITIES[rarity]!.mult * (1 + level / 25) * (1 + upgrade * UPGRADE.perLevel);
  const stats: Partial<Record<Stat, number>> = {};
  for (const [s, v] of Object.entries(base.stats) as [Stat, number][]) stats[s] = Math.round(v * k);
  const r = rng(Number(m[4] ?? 0));
  for (let i = 0; i < RARITIES[rarity]!.affixes; i++) {
    const s = (["hp", "atk", "mag", "def", "res", "spd"] as const)[int(r, 0, 5)]!;
    const roll = s === "hp" ? int(r, 30, 60) + level * 5 : s === "spd" ? int(r, 1, 4) : int(r, 3, 6) + Math.floor(level / 2);
    stats[s] = (stats[s] ?? 0) + Math.round(roll * (1 + upgrade * UPGRADE.perLevel));
  }
  return { ...base, stats, code, rarity, level, upgrade, name: `${rarity ? `${RARITIES[rarity]!.name} ` : ""}${base.name}${upgrade ? ` +${upgrade}` : ""}` };
}

export const statText = (i: Item): string => Object.entries(i.stats).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join(" ");

/** A random drop. Deeper floors raise the item level, the base tier and the odds of rarity. */
export function rollItem(r: Rng, level: number, luck = 0): string {
  const tier = 1 + Math.floor(level / 14) + (next(r) < 0.2 + luck ? 1 : 0);
  const pool = Object.values(ITEMS).filter((i) => i.tier <= Math.min(5, tier) && i.tier >= Math.min(5, tier) - 3);
  const base = pool[int(r, 0, pool.length - 1)]!;
  const x = next(r) + luck;
  const rarity = x > 0.97 ? 3 : x > 0.82 ? 2 : x > 0.5 ? 1 : 0;
  return `${base.id}~${rarity}~${Math.min(999, level)}~${int(r, 1, 999999)}`;
}

export const sellValue = (i: Item): number => Math.round(15 * i.tier * (1 + i.rarity) * (1 + i.upgrade));
export function sell(inv: Inventory, code: string): Inventory {
  const item = itemOf(code), at = inv.items.indexOf(code);
  const worn = Object.values(inv.equipped).some((s) => Object.values(s).includes(code));
  if (!item || at < 0 || worn) return inv;
  return { ...inv, gold: inv.gold + sellValue(item), items: inv.items.filter((_, i) => i !== at) };
}

export function upgradeCost(code: string): { gold: number; material: string | null } | null {
  const i = itemOf(code);
  if (!i || i.upgrade >= UPGRADE.max) return null;
  return { gold: UPGRADE.gold * (i.upgrade + 1), material: i.upgrade >= 3 ? UPGRADE.material[i.slot] : null };
}

/** Atomic, like crafting: pay and replace the item in one step, wherever it is worn. */
export function upgrade(inv: Inventory, code: string): Inventory {
  const cost = upgradeCost(code), at = inv.items.indexOf(code);
  if (!cost || at < 0 || inv.gold < cost.gold || (cost.material && (inv.materials[cost.material] ?? 0) < 1)) return inv;
  const better = `${code.split("+")[0]}+${itemOf(code)!.upgrade + 1}`;
  const equipped: Inventory["equipped"] = {};
  let swapped = false;
  for (const [h, slots] of Object.entries(inv.equipped)) {
    const copy = { ...slots };
    for (const [slot, c] of Object.entries(copy) as [Slot, string][]) if (c === code && !swapped) { copy[slot] = better; swapped = true; }
    equipped[h] = copy;
  }
  const materials = { ...inv.materials };
  if (cost.material) materials[cost.material] = (materials[cost.material] ?? 0) - 1;
  return { gold: inv.gold - cost.gold, materials, items: inv.items.map((c, i) => (i === at ? better : c)), equipped };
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

export function canEquip(heroId: string, item: BaseItem): boolean {
  return !item.family || item.family === hero(heroId).family;
}

export function equip(inv: Inventory, heroId: string, code: string): Inventory {
  const item = itemOf(code);
  if (!item || !inv.items.includes(code) || !canEquip(heroId, item)) return inv;
  // one copy, one wearer
  const equipped: Inventory["equipped"] = {};
  const owned = inv.items.filter((i) => i === code).length;
  let worn = 0;
  for (const [h, slots] of Object.entries(inv.equipped)) {
    const copy = { ...slots };
    if (h !== heroId && copy[item.slot] === code && ++worn >= owned) delete copy[item.slot];
    equipped[h] = copy;
  }
  equipped[heroId] = { ...equipped[heroId], [item.slot]: code };
  return { ...inv, equipped };
}

/** What the hero's gear changes about the sprite. Upgraded or legendary weapons glow. */
export function gearLook(heroId: string, inv: Inventory): Gear & { glowing?: boolean } {
  const out: Gear & { glowing?: boolean } = {};
  for (const code of Object.values(inv.equipped[heroId] ?? {})) {
    const i = itemOf(code);
    if (!i) continue;
    Object.assign(out, i.look);
    if (i.slot === "weapon" && (i.upgrade >= 3 || i.rarity === 3 || i.tier === 10)) out.glowing = true;
  }
  return out;
}

/** Level stats, plus flat item stats, then skill percentages once. */
export function heroStats(heroId: string, level: number, inv: Inventory, skills: readonly string[]): Record<Stat, number> {
  const h = hero(heroId);
  const worn = Object.values(inv.equipped[heroId] ?? {}).map(itemOf);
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
