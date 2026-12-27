import { z } from "zod";
import { BALANCE } from "../data/balance";
import { HEROES, hero, statAt } from "../data/characters";
import { enemy } from "../data/enemies";
import { heroStats, skillPower, type Inventory } from "./items/LootCraftingSystem";
import { canUnlock, SKILLS } from "../data/skills";
import { int, next, type Rng } from "../core/rng";
import type { PartyMember } from "./battle/BattleEngine";
import type { Flag } from "../data/story";

export const SCHEMA_VERSION = 1;
const count = z.number().int().min(0).max(1_000_000);
const id = z.string().min(1).max(64);
const slots = z.strictObject({ weapon: id.optional(), offhand: id.optional(), armor: id.optional(), accessory: id.optional(), relic: id.optional() });
const FLAGS = ["prologue.briefed", "ship.repaired", "solis.purified", "solis.deposed", "fjords.thawed", "obsidian.freed", "coral.cannons", "crest.sun", "crest.frost", "crest.ember", "crest.tide", "finale.won", "side.bard"] as const satisfies readonly Flag[];

export const SaveSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  savedAt: count.or(z.number().int().min(0)),
  seed: z.number().int().min(0).max(0xffffffff),
  party: z.array(z.enum(HEROES.map((h) => h.id) as [string, ...string[]])).min(1).max(4),
  level: z.number().int().min(1).max(BALANCE.maxLevel),
  xp: count,
  skills: z.array(id).max(400),
  flags: z.array(z.enum(FLAGS)).max(FLAGS.length),
  codex: z.array(id).max(64),
  location: id,
  ship: z.strictObject({ x: z.number().min(-1000).max(1000), z: z.number().min(-1000).max(1000), heading: z.number().min(-100).max(100) }),
  inventory: z.strictObject({
    gold: count,
    materials: z.record(id, count),
    items: z.array(id).max(200),
    equipped: z.record(id, slots),
  }),
});
export type GameState = z.infer<typeof SaveSchema>;

export function newGame(seed: number): GameState {
  return {
    schemaVersion: SCHEMA_VERSION, savedAt: 0, seed: seed >>> 0,
    party: ["kaelen", "lyra", "seraphina", "vane"], level: 10, xp: 0, skills: [], flags: [], codex: [], location: "roost",
    ship: { x: 0, z: 0, heading: 0 },
    inventory: { gold: 300, materials: {}, items: ["iron-sword", "oak-staff", "leather"], equipped: {} },
  };
}

export const partyMembers = (s: GameState): PartyMember[] =>
  s.party.map((h) => ({ id: h, level: s.level, stats: heroStats(h, s.level, s.inventory as Inventory, s.skills), power: skillPower(h, s.skills) }));

export function unlock(s: GameState, nodeId: string): GameState {
  const node = SKILLS.find((n) => n.id === nodeId);
  return node && canUnlock(s.skills, node, s.level) ? { ...s, skills: [...s.skills, nodeId] } : s;
}

/** Rewards use the saved seed, so reloading cannot reroll them (AC-I3). */
export function reward(s: GameState, foes: readonly string[], enemyLevel: number): { state: GameState; xp: number; gold: number; loot: string[]; levels: number } {
  const r: Rng = { state: s.seed };
  let xp = 0, gold = 0;
  const materials = { ...s.inventory.materials };
  const items = [...s.inventory.items];
  const loot: string[] = [];
  for (const f of foes) {
    const d = enemy(f);
    xp += (d.boss ? 220 : 45) + enemyLevel * (d.boss ? 12 : 3);
    gold += int(r, 40, 90) * (d.boss ? 6 : 1);
    if (d.drop) {
      materials[d.drop.material] = (materials[d.drop.material] ?? 0) + d.drop.count;
      loot.push(`${d.drop.material} x${d.drop.count}`);
    }
    if (d.boss && next(r) < 0.5 && !items.includes("arcane-ring")) {
      items.push("arcane-ring");
      loot.push("Arcane Ring");
    }
  }
  let level = s.level, pool = s.xp + xp;
  while (level < BALANCE.maxLevel && pool >= BALANCE.xpPerLevel(level)) pool -= BALANCE.xpPerLevel(level++);
  // a kingdom boss pulls the party up to the next tier, so any order stays fair
  return {
    state: { ...s, seed: r.state, level, xp: pool, inventory: { ...s.inventory, gold: s.inventory.gold + gold, materials, items } },
    xp, gold, loot, levels: level - s.level,
  };
}

export const maxHpOf = (heroId: string, level: number): number => statAt(hero(heroId), "hp", level);
