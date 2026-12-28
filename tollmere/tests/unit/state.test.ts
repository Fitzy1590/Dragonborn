import { describe, expect, it } from "vitest";
import { befriend, canEvolve, chooseStarter, evolve, heroStats, newGame, reward, SaveSchema, setTeam, swapHero, toggleMove, wearOutfit, wearTrinket, type GameState } from "../../src/engine/state";
import { parsePayload, SaveSyncManager, toPayload } from "../../src/engine/storage/SaveSyncManager";
import { BALANCE } from "../../src/data/balance";
import { curveAt, hero } from "../../src/data/heroes";
import { redact } from "../../src/core/log";

const started = () => chooseStarter(newGame(42), "sootle");
const level = (s: GameState, uid: number, l: number): GameState => ({ ...s, strays: s.strays.map((x) => (x.uid === uid ? { ...x, level: l } : x)) });

describe("progress", () => {
  it("gives one starter, once", () => {
    const s = started();
    expect([s.strays.length, s.team, s.strays[0]!.species]).toEqual([1, [1], "sootle"]);
    expect(chooseStarter(s, "nodkin")).toBe(s);
    expect(chooseStarter(newGame(1), "kilnewt").strays.length).toBe(0);
  });
  it("levels heroes and strays, teaches abilities, and rolls the same drops after a reload (AC-I3)", () => {
    const s = started(), foes = [{ species: "kilnewt", level: 20 }, { species: "lintle", level: 20 }];
    const r = reward(s, foes, [{ species: "lintle", level: 20 }]);
    expect(r).toEqual(reward(structuredClone(s), foes, [{ species: "lintle", level: 20 }]));
    expect(r.state.level).toBeGreaterThan(s.level);
    expect(r.state.strays.map((x) => x.species)).toEqual(["sootle", "lintle"]);
    expect(r.state.met).toEqual(["sootle", "kilnewt", "lintle"]);
    const many = reward(s, Array.from({ length: 12 }, () => foes[0]!), []);
    expect(many.growth[0]!.learned).toContain("brick-drop");
    expect(many.state.strays[0]!.moves).toContain("brick-drop");
    expect(SaveSchema.safeParse(many.state).success).toBe(true);
  });
  it("evolves only when ready and keeps level, abilities and trinket", () => {
    const s = wearTrinket(started(), 1, "kerchief");
    expect(evolve(s, 1)).toBe(s);
    const ready = level(s, 1, 9);
    expect(canEvolve(ready.strays[0]!)).toBe(true);
    const after = evolve(ready, 1);
    expect(after.strays[0]).toEqual({ ...ready.strays[0], species: "flumole" });
    expect([after.evolved, after.met]).toEqual([1, ["sootle", "flumole"]]);
  });
  it("stops at the level cap", () => {
    const s = level({ ...started(), level: 100 }, 1, 100), r = reward(s, [{ warden: "choir", level: 100 }], []);
    expect([r.state.level, r.state.xp, r.state.strays[0]!.level]).toEqual([100, 0, 100]);
  });
  it("keeps one to three strays on the team and one to four abilities", () => {
    let s = started();
    for (const id of ["lintle", "kilnewt", "cobblet"]) s = befriend(s, id, 5);
    expect(s.team).toEqual([1, 2, 3]);
    expect(setTeam(s, 4, "add")).toBe(s);
    expect(setTeam(s, 4, "lead").team).toEqual([4, 1, 2]);
    expect(setTeam(setTeam(setTeam(s, 1, "rest"), 2, "rest"), 3, "rest").team).toEqual([3]);
    s = level(s, 1, 30);
    for (const id of ["brick-drop", "flue-roar"]) s = toggleMove(s, 1, id);
    expect(s.strays[0]!.moves.length).toBe(BALANCE.movesHeld);
    expect(toggleMove(s, 1, "lullaby").strays[0]!.moves.length).toBe(BALANCE.movesHeld);
    for (const id of [...s.strays[0]!.moves]) s = toggleMove(s, 1, id);
    expect(s.strays[0]!.moves.length).toBe(1);
  });
  it("changes clothes only once earned, with a small perk", () => {
    const s = started();
    expect(wearOutfit(s, "mina", "waxed")).toBe(s);
    const w = wearOutfit(s, "mina", "lamplighter");
    expect(heroStats(w, "mina").hp).toBe(Math.round(curveAt(hero("mina").curve, 4).hp * 1.05));
  });
  it("swaps heroes without doubling anyone", () => {
    expect(swapHero(started(), 0, "mina").party).toEqual(["mina", "odalys", "bram", "casimir"]);
    expect(swapHero(started(), 3, "vesper").party).toEqual(["odalys", "mina", "bram", "vesper"]);
  });
});
describe("saves", () => {
  it("round-trips a save code and refuses bad ones (AC-P2, AC-P4)", () => {
    const s = started(), code = toPayload(s);
    expect(parsePayload(code)).toEqual({ ok: true, state: s });
    expect(parsePayload(code.slice(0, -4)).ok).toBe(false);
    expect(parsePayload("DRB1." + code.slice(5))).toEqual({ ok: false, error: "This is not a Tollmere save code." });
    expect(parsePayload("x".repeat(70_000)).ok).toBe(false);
    expect(parsePayload(toPayload({ ...s, schemaVersion: 9 } as unknown as GameState))).toEqual({ ok: false, error: "This save is from a newer version of the game." });
    expect(parsePayload(toPayload({ ...s, team: [99] })).ok).toBe(false);
  });
  it("falls back to the save before a corrupt one", async () => {
    const m = new Map<string, unknown>(), store = { get: async (k: string) => m.get(k), set: async (k: string, v: unknown) => void m.set(k, v) };
    const saves = new SaveSyncManager(store);
    await saves.save(started());
    await saves.save({ ...started(), wins: 5 });
    m.set("auto.1", { broken: true });
    expect((await saves.load())!.wins).toBe(0);
  });
  it("redacts secrets in logs", () => expect(redact('token=abc espn_s2: "zzz" swid=q')).not.toMatch(/abc|zzz|=q/));
});
