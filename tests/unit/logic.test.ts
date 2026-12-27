import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HEROES, statAt } from "../../src/data/characters";
import { BRANCHES, SKILLS, canUnlock } from "../../src/data/skills";
import { ENEMIES } from "../../src/data/enemies";
import { RECIPES } from "../../src/data/items";
import { KINGDOMS, KINGDOM_DATA, TREES, type Flag } from "../../src/data/story";
import { advance, enemyLevel, gateOpen } from "../../src/engine/story/DialogueEngine";
import { activeUnit, autoAction, createBattle, step, type BattleState } from "../../src/engine/battle/BattleEngine";
import { craft } from "../../src/engine/items/LootCraftingSystem";
import { newGame, partyMembers, reward } from "../../src/engine/state";
import { parsePayload, SaveSyncManager, toPayload, type Store } from "../../src/engine/storage/SaveSyncManager";

const memory = (): Store => {
  const m = new Map<string, unknown>();
  return { get: async (k) => m.get(k), set: async (k, v) => void m.set(k, v) };
};
const run = (s: BattleState, max = 600) => {
  const phases = new Set([s.phase]);
  let n = 0;
  while (s.status === "active" && n++ < max) {
    s = step(s, autoAction(s)).state;
    phases.add(s.phase);
  }
  return { s, n, phases };
};

describe("heroes", () => {
  it("holds 15 heroes, three branches each, unique ids (AC-H1, AC-H2)", () => {
    expect(HEROES).toHaveLength(15);
    expect(new Set(HEROES.map((h) => h.id)).size).toBe(15);
    expect(SKILLS).toHaveLength(360);
    expect(new Set(SKILLS.map((s) => s.id)).size).toBe(360);
    for (const h of HEROES) {
      expect(h.tags.length).toBeGreaterThan(0);
      for (const b of BRANCHES) expect(SKILLS.filter((s) => s.hero === h.id && s.branch === b)).toHaveLength(8);
    }
  });
  it("matches base + level * growth at 1, 50 and 100 (AC-H3)", () => {
    const k = HEROES[0]!;
    expect([1, 50, 100].map((l) => statAt(k, "hp", l))).toEqual([268, 2620, 5020]);
    expect([1, 50, 100].map((l) => statAt(k, "atk", l))).toEqual([23, 190, 360]);
  });
  it("gates skill nodes by prerequisite and points", () => {
    const [a, b] = SKILLS;
    expect(canUnlock([], b!, 100)).toBe(false);
    expect(canUnlock([], a!, 1)).toBe(false);
    expect(canUnlock([], a!, 2)).toBe(true);
  });
});

describe("battle", () => {
  const game = newGame(7);
  it("is deterministic (AC-B1)", () => {
    const make = () => run(createBattle(partyMembers(game), ["rogue"], 12, 99)).s;
    expect(make()).toEqual(make());
  });
  it("a broken enemy loses one turn then refills (AC-B2)", () => {
    let s = createBattle(partyMembers(game), ["rogue"], 12, 3);
    const foe = () => s.units.find((u) => u.side === "foe")!;
    s.units.find((u) => u.uid === "e0")!.shields = 1;
    while (foe().broken === 0) {
      const me = activeUnit(s)!;
      s = step(s, me.side === "foe" ? { type: "enemy" } : { type: "attack", target: "e0", boost: 0 }).state;
    }
    let skipped = false;
    while (!skipped) {
      const me = activeUnit(s)!;
      const r = step(s, me.side === "foe" ? { type: "enemy" } : { type: "defend" });
      if (me.side === "foe") {
        expect(r.events.map((e) => e.type)).toEqual(["recover"]);
        skipped = true;
      }
      s = r.state;
    }
    expect(foe().shields).toBe(foe().maxShields);
  });
  it("a boss passes all three phases even against huge damage (AC-B3)", () => {
    const strong = partyMembers(game).map((m) => ({ ...m, stats: { ...m.stats, atk: 9000, mag: 9000 } }));
    const r = run(createBattle(strong, ["rogue"], 12, 1));
    expect([...r.phases].sort()).toEqual([1, 2, 3]);
    expect(r.s.status).toBe("won");
  });
  it("50 bot battles all end (AC-B4)", () => {
    const foes = Object.keys(ENEMIES);
    for (let i = 0; i < 50; i++) {
      const g = { ...newGame(i), level: 40 };
      const r = run(createBattle(partyMembers(g), [foes[i % foes.length]!], 30, i), 1500);
      expect(r.s.status).not.toBe("active");
    }
  });
  it("ignores illegal actions", () => {
    const s = createBattle(partyMembers(game), ["whelp"], 12, 1);
    expect(step(s, { type: "attack", target: "nobody", boost: 0 }).state).toBe(s);
  });
});

describe("story", () => {
  it("has no dead ends or unreachable nodes (AC-S2)", () => {
    for (const t of Object.values(TREES)) {
      const seen = new Set<string>(), todo = [t.start];
      while (todo.length) {
        const id = todo.pop()!;
        if (seen.has(id)) continue;
        seen.add(id);
        const n = t.nodes[id]!;
        expect(n, `${t.id}.${id}`).toBeDefined();
        for (const next of n.choices ? n.choices.map((c) => c.next) : [n.next]) if (next) todo.push(next);
        expect(n.text.length).toBeLessThanOrEqual(120);
      }
      expect([...seen].sort()).toEqual(Object.keys(t.nodes).sort());
    }
  });
  it("finishes the kingdoms in all 24 orders (AC-S1)", () => {
    const orders = (xs: readonly string[]): string[][] => (xs.length ? xs.flatMap((x) => orders(xs.filter((y) => y !== x)).map((r) => [x, ...r])) : [[]]);
    const all = orders(KINGDOMS);
    expect(all).toHaveLength(24);
    for (const order of all) {
      let story = { flags: ["ship.repaired"] as Flag[], codex: [] as string[] };
      for (const k of order as (typeof KINGDOMS)[number][]) {
        let id: string | null = "a", guard = 0;
        while (id && guard++ < 20) {
          const n: { choices?: unknown[] } = TREES[k]!.nodes[id]!;
          ({ next: id, story } = advance(k, id, story, n.choices ? 0 : undefined));
        }
        expect(KINGDOM_DATA[k].gate.some((f) => story.flags.includes(f))).toBe(true);
        story = { ...story, flags: [...story.flags, KINGDOM_DATA[k].crest] };
      }
      expect(gateOpen(story.flags)).toBe(true);
      expect(enemyLevel(story.flags)).toBe(80);
    }
  });
});

describe("forge and saves", () => {
  it("crafting is atomic and every material has a source (AC-I1, AC-I2)", () => {
    const sources = new Set(Object.values(ENEMIES).map((e) => e.drop?.material));
    for (const r of RECIPES) for (const m of Object.keys(r.cost)) expect(sources.has(m)).toBe(true);
    const inv = newGame(1).inventory;
    expect(craft(inv, "mythic-blade")).toBe(inv);
  });
  it("rewards do not reroll after a reload (AC-I3)", () => {
    const g = newGame(5);
    expect(reward(g, ["magma"], 12)).toEqual(reward(structuredClone(g), ["magma"], 12));
  });
  it("round-trips a save code and rejects bad ones (AC-P1, AC-P2, AC-P5)", async () => {
    const g = newGame(42);
    const code = toPayload(g);
    expect(code.length).toBeLessThan(2953);
    expect(parsePayload(code)).toEqual({ ok: true, state: g });
    expect(parsePayload(code.slice(0, -4)).ok).toBe(false);
    expect(parsePayload("x".repeat(70_000)).ok).toBe(false);
    expect(parsePayload(toPayload({ ...g, level: 999 })).ok).toBe(false);
    expect(parsePayload(toPayload({ ...g, schemaVersion: 3 as 2 })).ok).toBe(false);
    expect(parsePayload(toPayload({ ...g, extra: 1 } as typeof g)).ok).toBe(false);
  });
  it("falls back to the previous save when the newest is corrupt", async () => {
    const store = memory(), m = new SaveSyncManager(store);
    await m.save({ ...newGame(1), level: 11 });
    await m.save({ ...newGame(1), level: 12 });
    await store.set("auto.1", { junk: true });
    expect((await m.load())?.level).toBe(11);
  });
});

describe("boundaries", () => {
  it("logic modules import no Three.js or DOM modules", () => {
    for (const dir of ["battle", "story", "items", "dungeon", "world"])
      for (const f of readdirSync(`src/engine/${dir}`)) expect(readFileSync(`src/engine/${dir}/${f}`, "utf8")).not.toMatch(/from "(three|pixelfx)|document\.|window\./);
  });
});
