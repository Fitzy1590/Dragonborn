import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

// Distinctive terms only. Everyday words such as "snitch" or "ditto" would trip on honest prose.
const TERMS = /hogwarts|muggle|quidditch|quaffle|bludger|gryffindor|slytherin|hufflepuff|ravenclaw|dumbledore|voldemort|hermione|hagrid|dementor|horcrux|patronus|expelliarmus|leviosa|avada|azkaban|hogsmeade|animagus|butterbeer|pik[ae]chu|bulbasaur|charmander|squirtle|eevee|mewtwo|pok[eé] ?ball|pok[eé]dex/i;
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });

it("AC-L1: no Wizarding World or Pokémon terms in the game, its docs or its file names", () => {
  const all = [...files("src"), ...files("public"), ...files(".claude/rules"), "index.html", "SPEC.md", "ARCHITECTURE.md", "CLAUDE.md"];
  expect(all.filter((f) => TERMS.test(f) || TERMS.test(readFileSync(f, "utf8")))).toEqual([]);
});
it("the game itself names neither franchise", () => {
  expect([...files("src"), ...files("public"), "index.html"].filter((f) => /harry potter|wizarding world|pok[eé]mon/i.test(readFileSync(f, "utf8")))).toEqual([]);
});
