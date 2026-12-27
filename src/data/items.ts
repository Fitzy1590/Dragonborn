import type { Family, Stat } from "./characters";

export type Slot = "weapon" | "offhand" | "armor" | "accessory" | "relic";
export const SLOTS: readonly Slot[] = ["weapon", "offhand", "armor", "accessory", "relic"];
export const MATERIALS = ["Volcanic Scales", "Frost Core Shards", "Storm Teeth"] as const;

/** What wearing the item changes on the sprite. */
export interface Gear { metal?: string; body?: string; trim?: string; plate?: number; shield?: string; halo?: string; }
export interface BaseItem {
  id: string;
  name: string;
  slot: Slot;
  tier: number;
  family?: Family;
  stats: Partial<Record<Stat, number>>;
  look: Gear;
}
export interface Recipe { item: string; cost: Record<string, number>; gold: number; }

const w = (id: string, name: string, family: Family, tier: number, stats: BaseItem["stats"], metal: string): BaseItem => ({ id, name, slot: "weapon", family, tier, stats, look: { metal } });
const a = (id: string, name: string, tier: number, stats: BaseItem["stats"], body: string, trim: string, plate: number): BaseItem => ({ id, name, slot: "armor", tier, stats, look: { body, trim, plate } });

export const ITEMS: Record<string, BaseItem> = Object.fromEntries(
  [
    w("iron-sword", "Iron Blade", "sword", 1, { atk: 8 }, "#9aa7bd"),
    w("steel-sword", "Tidesteel Sabre", "sword", 3, { atk: 22, spd: 2 }, "#5fd6d0"),
    w("ember-sword", "Flame Sword", "sword", 5, { atk: 44, mag: 12 }, "#ff7a2a"),
    w("ash-spear", "Ash Spear", "spear", 1, { atk: 8 }, "#9aa7bd"),
    w("steel-spear", "Coral Pike", "spear", 3, { atk: 22, def: 4 }, "#ff8f8a"),
    w("ember-spear", "Stormtip Lance", "spear", 5, { atk: 44, spd: 4 }, "#8fb7ff"),
    w("oak-staff", "Oak Staff", "staff", 1, { mag: 8 }, "#b9c0cc"),
    w("steel-staff", "Moonsilver Rod", "staff", 3, { mag: 22, res: 4 }, "#cbb8ff"),
    w("ember-staff", "Pyre Sceptre", "staff", 5, { mag: 46, atk: 8 }, "#ffb03a"),
    a("leather", "Leather Coat", 1, { def: 6, hp: 40 }, "#7a5530", "#caa46a", 0),
    a("chain", "Verdigris Mail", 3, { def: 18, hp: 120 }, "#3f7a74", "#a8e0c8", 1),
    a("plate", "Dawnforged Plate", 5, { def: 38, hp: 260 }, "#b8862f", "#fff0c4", 1),
    a("robe", "Astral Robe", 4, { res: 30, mag: 14, hp: 100 }, "#3a2f7a", "#e8d08a", 0),
    { id: "buckler", name: "Buckler", slot: "offhand", tier: 1, stats: { def: 4 }, look: { shield: "#8d5e39" } },
    { id: "kite", name: "Tidewall Shield", slot: "offhand", tier: 4, stats: { def: 20, res: 10 }, look: { shield: "#1f9a96" } },
    { id: "arcane-ring", name: "Arcane Ring", slot: "accessory", tier: 4, stats: { mag: 24, res: 12 }, look: {} },
    { id: "swift-charm", name: "Swiftfoot Charm", slot: "accessory", tier: 2, stats: { spd: 6 }, look: {} },
    { ...w("mythic-blade", "Wyrmfang Greatblade", "sword", 10, { atk: 180, mag: 40 }, "#ff3a5a") },
    { ...w("mythic-spear", "Tempest Fang Lance", "spear", 10, { atk: 175, spd: 12 }, "#54f0ff") },
    { ...w("mythic-staff", "Rimecore Sceptre", "staff", 10, { mag: 185, res: 30 }, "#a8f0ff") },
    { id: "mythic-aegis", name: "Obsidian Aegis", slot: "offhand", tier: 10, stats: { def: 90, res: 60 }, look: { shield: "#4a2a7a" } },
    a("mythic-mail", "Scaleforge Plate", 10, { def: 120, hp: 900 }, "#8a1f2a", "#ffc23d", 1),
    { id: "mythic-charm", name: "Stormtooth Charm", slot: "accessory", tier: 10, stats: { spd: 20, atk: 40, mag: 40 }, look: {} },
    { id: "dragon-relic", name: "Heart of the Wyrm", slot: "relic", tier: 10, stats: { hp: 600, atk: 50, mag: 50 }, look: { halo: "#ff6a3a" } },
  ].map((i) => [i.id, i as BaseItem]),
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

export const RARITIES = [
  { name: "Common", mult: 1, affixes: 0, color: "#e2fff6" },
  { name: "Magic", mult: 1.25, affixes: 1, color: "#6fb8ff" },
  { name: "Rare", mult: 1.6, affixes: 2, color: "#ffd23f" },
  { name: "Legendary", mult: 2.2, affixes: 3, color: "#ff8a3a" },
] as const;
export const UPGRADE = { max: 5, perLevel: 0.15, gold: 120, material: { weapon: "Storm Teeth", armor: "Volcanic Scales", offhand: "Volcanic Scales", accessory: "Frost Core Shards", relic: "Frost Core Shards" } as Record<Slot, string> };
