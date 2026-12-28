import { describe, expect, it } from "vitest";
import { activeUnit, answers, autoAction, createDuel, movesOf, standing, step, unitById, type Action, type DuelState, type FoeEntry } from "../../src/engine/battle/DuelEngine";
import { HEROES, curveAt, hero } from "../../src/data/heroes";
import { DISCIPLINES } from "../../src/data/balance";
import { SPECIES, knownMoves } from "../../src/data/strays";

const heroes = (level: number, ids = ["odalys", "mina", "bram", "casimir"]) => ids.map((id) => ({ id, level, stats: curveAt(hero(id).curve, level) }));
const pal = (species = "sootle", level = 5) => ({ uid: "1", species, level, moves: knownMoves(species, level).slice(-4) });
const duel = (level: number, foes: FoeEntry[], seed = 7) => createDuel(heroes(level), [pal("sootle", level)], foes, seed);
function run(s: DuelState, pick: (s: DuelState) => Action = autoAction, limit = 600) {
  let turns = 0;
  while (s.status === "active" && turns++ < limit) {
    const r = step(s, pick(s));
    expect(r.events.length).toBeGreaterThan(0);
    s = r.state;
  }
  return { s, turns };
}
/** Steps until the given unit is up, everyone else guarding or doing nothing useful. */
function until(s: DuelState, uid: string): DuelState {
  for (let i = 0; i < 40 && activeUnit(s)!.uid !== uid; i++) s = step(s, activeUnit(s)!.side === "foe" ? { type: "foe" } : { type: "guard" }).state;
  return s;
}

describe("DuelEngine", () => {
  it("gives the same result for the same seed and actions (AC-B1)", () => {
    expect(run(duel(8, [{ species: "kilnewt", level: 7 }, { species: "lintle", level: 7 }])).s).toEqual(run(duel(8, [{ species: "kilnewt", level: 7 }, { species: "lintle", level: 7 }])).s);
  });
  it("costs a cracked foe exactly one turn, then its shield returns one discipline on (AC-B2)", () => {
    const s = structuredClone(duel(4, [{ species: "cobblet", level: 60 }]));
    const foe = unitById(s, "f0")!;
    foe.shield = 1;
    let t = until(s, "h0");
    t = step(t, { type: "cast", move: "o-v", target: "f0", breath: 0 }).state;
    expect(unitById(t, "f0")!.cracked).toBe(true);
    t = until(t, "f0");
    const r = step(t, { type: "foe" });
    expect(r.events.map((e) => e.type)).toEqual(["recover"]);
    const back = unitById(r.state, "f0")!;
    expect([back.cracked, back.shield, back.against]).toEqual([false, 2, "Still"]);
    expect(step(until(r.state, "f0"), { type: "foe" }).events[0]!.type).toBe("act");
  });
  it("never lets one hit skip a warden's phase (AC-B3)", () => {
    let s = structuredClone(duel(90, [{ warden: "choir", level: 5 }]));
    const phases: number[] = [];
    for (let i = 0; i < 80 && s.status === "active"; i++) {
      const r = step(s, autoAction(s));
      r.events.forEach((e) => e.type === "phase" && phases.push(e.phase));
      s = r.state;
    }
    expect(phases).toEqual([2, 3]);
    expect(s.status).toBe("won");
  });
  it("finishes 200 mixed duels with no stall (AC-B4)", () => {
    for (let i = 0; i < 200; i++) {
      const foes = [SPECIES[i % SPECIES.length]!, SPECIES[(i * 7) % SPECIES.length]!].slice(0, 1 + (i % 2)).map((d) => ({ species: d.id, level: 4 + (i % 30) }));
      expect(run(duel(4 + (i % 30), foes, i)).s.status, `duel ${i}`).not.toBe("active");
    }
  });
  it("lets any party of four crack any shield without a flaw (AC-B5)", () => {
    for (const against of DISCIPLINES) {
      const cannot = HEROES.filter((h) => {
        const s = createDuel(heroes(1, [h.id]), [], [{ species: "sootle", level: 1 }], 1), foe = { ...unitById(s, "f0")!, against, flaws: [] };
        return !movesOf(unitById(s, "h0")!).some((m) => answers(m, foe));
      });
      expect(cannot.length, `${against}: ${cannot.map((h) => h.id).join()}`).toBeLessThan(4);
    }
  });
  it("wins a stray over faster when it is cracked and likes the treat", () => {
    let s = structuredClone(duel(5, [{ species: "kilnewt", level: 4 }]));
    unitById(s, "f0")!.cracked = true;
    s = until(s, "h1");
    const r = step(s, { type: "offer", target: "f0", treat: "Ember" });
    expect(r.events.some((e) => e.type === "join")).toBe(true);
    expect(r.state.status).toBe("won");
    const cold = step(until(duel(5, [{ species: "kilnewt", level: 4 }]), "h1"), { type: "offer", target: "f0", treat: "Frost" });
    expect(unitById(cold.state, "f0")!.trust).toBe(1);
    expect(cold.state.status).toBe("active");
  });
  it("cannot befriend a warden, overspend, or act for someone else", () => {
    const s = until(duel(5, [{ warden: "choir", level: 5 }]), "h1");
    expect(step(s, { type: "offer", target: "f0", treat: "Ember" }).state).toBe(s);
    expect(step(s, { type: "ultimate", target: "nobody" }).state).toBe(s);
    expect(step(s, { type: "cast", move: "o-v", target: "f0", breath: 0 }).state).toBe(s);
    expect(step(s, { type: "foe" }).state).toBe(s);
  });
  it("swaps strays, and sends the next one in when one drops", () => {
    let s = createDuel(heroes(5), [pal("sootle"), pal("nodkin")], [{ species: "cobblet", level: 5 }], 3);
    s = until(s, "s0");
    s = step(s, { type: "swap", target: "s1" }).state;
    expect([unitById(s, "s0")!.benched, unitById(s, "s1")!.benched]).toEqual([true, false]);
    s = until(structuredClone(s), "f0");
    unitById(s, "s1")!.hp = 1;
    s.units.filter((u) => u.kind === "hero").forEach((u) => (u.benched = true)); // only the stray can be hit
    s = step(s, { type: "foe" }).state;
    if (unitById(s, "s1")!.hp <= 0) expect(unitById(s, "s0")!.benched).toBe(false);
  });
  it("keeps the first area fair and the Choir a real fight", () => {
    const rate = (level: number, foes: FoeEntry[], n = 60) => { let won = 0, turns = 0; for (let i = 0; i < n; i++) { const r = run(duel(level, foes, i * 31 + 5)); won += Number(r.s.status === "won"); turns += r.turns; } return { won: won / n, turns: turns / n }; };
    const first = rate(4, [{ species: "kilnewt", level: 3 }]), pair = rate(5, [{ species: "lintle", level: 5 }, { species: "whistoat", level: 4 }]), boss = rate(9, [{ warden: "choir", level: 9 }]), early = rate(4, [{ warden: "choir", level: 9 }]);
    console.log({ first, pair, boss, early });
    expect(first.won).toBeGreaterThan(0.95);
    expect(pair.won).toBeGreaterThan(0.85);
    expect(boss.won).toBeGreaterThan(0.55);
    expect(boss.turns).toBeGreaterThan(20);
    expect(early.won).toBeLessThan(0.5);
  });
  it("counts only units in play as standing", () => {
    const s = duel(5, [{ species: "cobblet", level: 5 }]);
    expect(standing(s, "party").length).toBe(5);
  });
});
