import { describe, expect, it } from "vitest";
import { generateFloor, isOpen, type Cell, type Floor } from "../../src/engine/dungeon/DungeonGenerator";
import { equip, gearLook, heroStats, itemOf, rollItem, sell, upgrade } from "../../src/engine/items/LootCraftingSystem";
import { collect, newGame, openChest, type GameState } from "../../src/engine/state";
import { parsePayload, parseSave, toPayload } from "../../src/engine/storage/SaveSyncManager";
import { rng } from "../../src/core/rng";

const reachable = (f: Floor): Set<string> => {
  const seen = new Set([`${f.start.x},${f.start.z}`]), todo: Cell[] = [f.start];
  while (todo.length) {
    const c = todo.pop()!;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const x = c.x + dx, z = c.z + dz;
      if (isOpen(f, x, z) && !seen.has(`${x},${z}`)) { seen.add(`${x},${z}`); todo.push({ x, z }); }
    }
  }
  return seen;
};
const rich = (): GameState => {
  const s = newGame(7);
  return { ...s, inventory: { ...s.inventory, gold: 5000, materials: { "Storm Teeth": 5, "Volcanic Scales": 5 }, items: ["iron-sword", "plate~3~20~5"] } };
};

describe("dungeon", () => {
  it("is deterministic and every stair, chest and pack can be walked to", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const depth = 1 + (seed % 12), f = generateFloor(seed, depth), seen = reachable(f);
      for (const c of [f.stairs, ...f.chests, ...f.packs]) expect(seen.has(`${c.x},${c.z}`), `seed ${seed}`).toBe(true);
      expect(f.packs.some((p) => p.boss)).toBe(depth % 3 === 0);
      expect(f.chests.length).toBeGreaterThan(0);
    }
    expect(generateFloor(42, 2)).toEqual(generateFloor(42, 2));
  });
});

describe("loot", () => {
  it("pays a chest out once and cannot be rerolled by reloading", () => {
    const s = newGame(3), first = openChest(s, "roost-chest1", 5)!;
    expect(first.state.inventory.items.length).toBeGreaterThan(s.inventory.items.length);
    expect(openChest(first.state, "roost-chest1", 5)).toBeNull();
    expect(openChest(s, "roost-chest1", 5)).toEqual(first);
    expect(parsePayload(toPayload(first.state))).toEqual({ ok: true, state: first.state });
    const { opened: _o, deepest: _d, ...v1 } = s;
    expect(parseSave({ ...v1, schemaVersion: 1 })).toEqual({ ok: true, state: s });
  });

  it("sells what a full bag cannot hold", () => {
    const s = newGame(1), full = { ...s, inventory: { ...s.inventory, items: Array<string>(60).fill("leather") } };
    const haul = collect(full, ["chain"], 0);
    expect(haul.state.inventory.items).toHaveLength(60);
    expect(haul.gold).toBeGreaterThan(0);
  });

  it("rolls valid items at any depth", () => {
    const r = rng(9);
    for (let level = 1; level <= 200; level++) expect(itemOf(rollItem(r, level))).not.toBeNull();
  });

  it("upgrades a worn item, raising its stats and keeping it equipped", () => {
    const s = rich(), hero = s.party[0]!, inv = equip(s.inventory, hero, "plate~3~20~5");
    const next = upgrade(inv, "plate~3~20~5");
    expect(next.equipped[hero]!.armor).toBe("plate~3~20~5+1");
    expect(next.gold).toBeLessThan(inv.gold);
    expect(heroStats(hero, 10, next, []).def).toBeGreaterThan(heroStats(hero, 10, inv, []).def);
    expect(upgrade({ ...inv, gold: 0 }, "plate~3~20~5").gold).toBe(0);
    expect(sell(inv, "plate~3~20~5")).toBe(inv);
  });

  it("changes the look with the gear", () => {
    const s = rich(), hero = s.party[0]!;
    expect(gearLook(hero, equip(s.inventory, hero, "plate~3~20~5")).body).toBe("#b8862f");
    expect(gearLook(hero, s.inventory).body).toBeUndefined();
  });
});
