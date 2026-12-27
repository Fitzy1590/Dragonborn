import type { Family, Stat } from "./characters";

export type Slot = "weapon" | "offhand" | "armor" | "accessory" | "relic";
export const SLOTS: readonly Slot[] = ["weapon", "offhand", "armor", "accessory", "relic"];
export const MATERIALS = ["Volcanic Scales", "Frost Core Shards", "Storm Teeth"] as const;

export interface Item {
  id: string;
  name: string;
  slot: Slot;
  tier: number;
  family?: Family;
  stats: Partial<Record<Stat, number>>;
}
export interface Recipe {
  item: string;
  cost: Record<string, number>;
  gold: number;
}

export const ITEMS: Record<string, Item> = Object.fromEntries(
  (
    [
      { id: "iron-sword", name: "Iron Blade", slot: "weapon", tier: 1, family: "sword", stats: { atk: 8 } },
      { id: "ash-spear", name: "Ash Spear", slot: "weapon", tier: 1, family: "spear", stats: { atk: 8 } },
      { id: "oak-staff", name: "Oak Staff", slot: "weapon", tier: 1, family: "staff", stats: { mag: 8 } },
      { id: "leather", name: "Leather Coat", slot: "armor", tier: 1, stats: { def: 6, hp: 40 } },
      { id: "buckler", name: "Buckler", slot: "offhand", tier: 1, stats: { def: 4 } },
      { id: "arcane-ring", name: "Arcane Ring", slot: "accessory", tier: 4, stats: { mag: 24, res: 12 } },
      { id: "mythic-blade", name: "Wyrmfang Greatblade", slot: "weapon", tier: 10, family: "sword", stats: { atk: 180, mag: 40 } },
      { id: "mythic-spear", name: "Tempest Fang Lance", slot: "weapon", tier: 10, family: "spear", stats: { atk: 175, spd: 12 } },
      { id: "mythic-staff", name: "Rimecore Sceptre", slot: "weapon", tier: 10, family: "staff", stats: { mag: 185, res: 30 } },
      { id: "mythic-aegis", name: "Obsidian Aegis", slot: "offhand", tier: 10, stats: { def: 90, res: 60 } },
      { id: "mythic-mail", name: "Scaleforge Plate", slot: "armor", tier: 10, stats: { def: 120, hp: 900 } },
      { id: "mythic-charm", name: "Stormtooth Charm", slot: "accessory", tier: 10, stats: { spd: 20, atk: 40, mag: 40 } },
      { id: "dragon-relic", name: "Heart of the Wyrm", slot: "relic", tier: 10, stats: { hp: 600, atk: 50, mag: 50 } },
    ] satisfies Item[]
  ).map((i) => [i.id, i]),
);

export const RECIPES: readonly Recipe[] = [
  { item: "mythic-blade", cost: { "Volcanic Scales": 3, "Storm Teeth": 1 }, gold: 600 },
  { item: "mythic-spear", cost: { "Storm Teeth": 3 }, gold: 600 },
  { item: "mythic-staff", cost: { "Frost Core Shards": 3 }, gold: 600 },
  { item: "mythic-aegis", cost: { "Volcanic Scales": 2 }, gold: 500 },
  { item: "mythic-mail", cost: { "Volcanic Scales": 3 }, gold: 500 },
  { item: "mythic-charm", cost: { "Storm Teeth": 2 }, gold: 400 },
  { item: "dragon-relic", cost: { "Volcanic Scales": 1, "Frost Core Shards": 1, "Storm Teeth": 2 }, gold: 900 },
];
