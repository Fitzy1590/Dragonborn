import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HEROES, curveAt, hero } from "../../src/data/heroes";
import { move, STRAY_MOVES } from "../../src/data/moves";
import { SPECIES, species, STARTERS } from "../../src/data/strays";
import { PLACES } from "../../src/data/places";
import { OUTFITS, TRINKETS, dressed } from "../../src/data/outfits";
import { TREES } from "../../src/data/story";
import { advance } from "../../src/engine/story/StoryEngine";
import { FLIGHT, fly, takeOff } from "../../src/engine/flight/FlightModel";

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });
const unique = (list: readonly string[]) => expect(new Set(list).size).toBe(list.length);

describe("content", () => {
  it("has ten heroes on the curves in SPEC.md (AC-H3)", () => {
    expect(HEROES.length).toBe(10);
    unique(HEROES.flatMap((h) => [h.id, ...h.spells.map((s) => s.id), h.ultimate.id]));
    HEROES.forEach((h) => expect(h.spells.map((s) => s.discipline)).toEqual(["Voice", "Form", "Still"]));
    expect([1, 50, 100].map((l) => curveAt(hero("odalys").curve, l).hp)).toEqual([225, 2185, 4185]);
  });
  it("has whole evolution lines, and later stages are stronger", () => {
    unique(SPECIES.map((s) => s.id));
    unique(STRAY_MOVES.map((m) => m.id));
    for (const s of SPECIES) {
      s.learns.forEach(([, id]) => expect(move(id)).toBeTruthy());
      expect(s.learns.some(([at]) => at === 1)).toBe(true);
      if (!s.evolves) continue;
      const to = species(s.evolves.to), sum = (id: string) => Object.values(curveAt(species(id).curve, 20)).reduce((a, b) => a + b, 0);
      expect([to.line, to.stage]).toEqual([s.line, s.stage + 1]);
      expect(sum(to.id)).toBeGreaterThan(sum(s.id));
      for (const at of [s.evolves.at, 20, 30]) {
        const now = curveAt(s.curve, at), then = curveAt(to.curve, at);
        for (const k of Object.keys(now) as (keyof typeof now)[]) expect(then[k], `${to.id} ${k} at ${at} (AC-C2)`).toBeGreaterThanOrEqual(now[k]);
      }
    }
    STARTERS.forEach((id) => expect(species(species(species(id).evolves!.to).evolves!.to).stage).toBe(2));
  });
  it("puts every stray within reach (AC-C1)", () => {
    const met = new Set<string>([...STARTERS, ...Object.values(PLACES).flatMap((p) => p.wild?.species ?? [])]);
    for (const id of met) if (species(id).evolves) met.add(species(id).evolves!.to);
    expect(SPECIES.filter((s) => !met.has(s.id)).map((s) => s.id)).toEqual([]);
  });
  it("lets every outfit and trinket be earned, and keeps the person under the clothes", () => {
    const all = { wins: 9, bells: 6, friends: 9, evolved: 1, choir: true, sands: true }, none = { wins: 0, bells: 0, friends: 0, evolved: 0, choir: false, sands: false };
    [...OUTFITS, ...TRINKETS].forEach((o) => expect(o.open(all), o.id).toBe(true));
    expect(OUTFITS.filter((o) => o.open(none)).map((o) => o.id)).toEqual(["own", "lamplighter"]);
    const suvi = dressed(hero("suvi").look, "oilskins");
    expect([suvi.peg, suvi.hair, suvi.body]).toEqual([true, hero("suvi").look.hair, "#e0b030"]);
  });
  it("has no dead end or unreachable line in any conversation (AC-S2)", () => {
    for (const [id, t] of Object.entries(TREES)) {
      const seen = new Set<string>(), todo = [t.start([]), t.start(["choir.heard"]), t.start(["choir.heard", "choir.settled"]), t.start(["flight.flown"])];
      while (todo.length) {
        const at = todo.pop()!;
        if (seen.has(at)) continue;
        seen.add(at);
        const picks = t.nodes[at]!.choices?.map((_, i) => i) ?? [undefined];
        for (const p of picks) { const n = advance(id, at, p)!.next; if (n) todo.push(n); }
      }
      expect([...seen].sort(), id).toEqual(Object.keys(t.nodes).sort());
    }
  });
  it("keeps riders over the flats, whatever they do", () => {
    const f = takeOff(5);
    for (let i = 0; i < 60 * 120; i++) {
      fly(f, [i % 900 < 450 ? 1 : -1, i % 500 < 250 ? 1 : -1], i % 700 < 350 ? 1 : -1, 1 / 60);
      const { x, y, z } = f.rider;
      expect(Math.abs(x)).toBeLessThan(FLIGHT.x + 4);
      expect(y).toBeGreaterThanOrEqual(FLIGHT.floor);
      expect(y).toBeLessThan(FLIGHT.ceiling + 3);
      expect(z).toBeGreaterThan(FLIGHT.far - 3);
      expect(z).toBeLessThan(FLIGHT.near + 3);
    }
  });
  it("lets a rider ring all six bells", () => {
    const f = takeOff(5);
    FLIGHT.masts.forEach(([x, z, h], i) => {
      for (let k = 0; k < 900 && !f.rung[i]; k++) {
        const d = [x + 1.1 - f.rider.x, h - 0.4 - f.rider.y, z - f.rider.z] as const, c = (v: number) => Math.max(-1, Math.min(1, v));
        fly(f, [c(d[0] / 2), c(d[2] / 2)], c(d[1]), 1 / 60);
      }
    });
    expect(f.rung).toEqual([true, true, true, true, true, true]);
  });
  it("contains nothing from other people's worlds (AC-L1)", () => {
    // stored reversed, so this list does not match itself
    const words = ["strawgoh", "erodelbmud", "drom" + "edlov", "nirehtyls", "rodniffyrg", "walcnevar", "ffupelffuh", "hctidd" + "iuq", "hctins ned" + "log", "elggum", "rotnemed", "nomekop", "nomékop", "uhcakip", "llabékop", "xedekop"].map((w) => [...w].reverse().join(""));
    // engine boundaries: rules never touch the renderer or the page
    for (const f of [...files("src/data"), ...files("src/engine/battle"), ...files("src/engine/story"), ...files("src/engine/flight"), "src/engine/state.ts"]) expect(readFileSync(f, "utf8"), f).not.toMatch(/from "three"|document\.|window\./);
    for (const f of [...files("src"), ...files("public"), "index.html"]) { const t = (f + readFileSync(f, "utf8")).toLowerCase(); words.forEach((w) => expect(t.includes(w), `${w} in ${f}`).toBe(false)); }
  });
});
