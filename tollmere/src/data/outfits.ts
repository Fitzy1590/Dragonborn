import type { Stat } from "./balance";
import type { Look } from "./heroes";

/** What an unlock may look at. Kept narrow so the rules stay testable without a full save. */
export interface Deeds { wins: number; bells: number; friends: number; evolved: number; choir: boolean; sands: boolean; }
export interface Outfit { id: string; name: string; how: string; open(d: Deeds): boolean; look: Partial<Look>; perk?: readonly [Stat, number]; }
export const OUTFITS: readonly Outfit[] = [
  { id: "own", name: "Own clothes", how: "Always yours", open: () => true, look: {} },
  { id: "lamplighter", name: "Lamplighter's coat", how: "Given to everyone in Wickering", open: () => true, perk: ["hp", 0.05], look: { body: "#2b1a2e", trim: "#e8703a", legs: "#3a2a40", coat: "#e8703a", cape: "#b8502a", extra: "cap" } },
  { id: "kettle", name: "Kettle whites", how: "Befriend a wild stray", open: (d) => d.friends >= 2, perk: ["ward", 0.08], look: { body: "#efe6d4", trim: "#c2503a", legs: "#6a6470", apron: "#fbf6ea" } },
  { id: "oilskins", name: "Marsh oilskins", how: "Land on the Low Sands", open: (d) => d.sands, perk: ["guard", 0.08], look: { body: "#e0b030", trim: "#f6e6a0", legs: "#3d5a4c", coat: "#d6a428", extra: "hood" } },
  { id: "kit", name: "Steeplering kit", how: "Ring all six bells in one flight", open: (d) => d.bells >= 6, perk: ["pace", 0.1], look: { body: "#e8703a", trim: "#fff0dc", legs: "#f1e8da", scarf: "#2b1a2e", extra: "goggles" } },
  { id: "waxed", name: "Undercroft waxcoat", how: "Win 5 duels", open: (d) => d.wins >= 5, perk: ["power", 0.06], look: { body: "#3e5a52", trim: "#d6b45a", legs: "#2c3834", coat: "#4d7066", cape: "#33504a" } },
  { id: "felt", name: "First-snow felts", how: "Help a stray evolve", open: (d) => d.evolved >= 1, perk: ["focus", 0.06], look: { body: "#e8ecf6", trim: "#6a86c8", legs: "#8a94b4", coat: "#cfd8ee", scarf: "#6a86c8", extra: "cap" } },
  { id: "choir", name: "Eighth voice", how: "Settle the Candle Choir", open: (d) => d.choir, perk: ["hp", 0.1], look: { body: "#5a2340", trim: "#ffcf7a", legs: "#3a1a2e", robe: "#6e2c4c", extra: "wreath" } },
];
export const outfit = (id: string | undefined): Outfit => OUTFITS.find((o) => o.id === id) ?? OUTFITS[0]!;
export function dressed(base: Look, id: string | undefined): Look {
  const o = outfit(id);
  if (o.id === "own") return base;
  // an outfit replaces the clothes and leaves the person: skin, hair, hat, leg, stilts and tools stay
  const { coat: _c, scarf: _s, apron: _a, ...person } = base;
  return { ...person, ...o.look };
}

export interface Trinket { id: string; name: string; how: string; open(d: Deeds): boolean; color: string; }
export const TRINKETS: readonly Trinket[] = [
  { id: "none", name: "Nothing", how: "Always yours", open: () => true, color: "" },
  { id: "kerchief", name: "Kerchief", how: "Always yours", open: () => true, color: "#d9503a" },
  { id: "bell", name: "Bell collar", how: "Win 3 duels", open: (d) => d.wins >= 3, color: "#e0ad4a" },
  { id: "scarf", name: "Knitted scarf", how: "Befriend a wild stray", open: (d) => d.friends >= 2, color: "#5a8fd0" },
  { id: "souwester", name: "Sou'wester", how: "Land on the Low Sands", open: (d) => d.sands, color: "#e8b92e" },
  { id: "garland", name: "Waxflower garland", how: "Help a stray evolve", open: (d) => d.evolved >= 1, color: "#f0a0c0" },
];
