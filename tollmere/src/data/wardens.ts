import type { Discipline, Element } from "./balance";
import type { Hero } from "./heroes";
export interface Warden { id: string; name: string; phases: readonly [Discipline, Discipline, Discipline]; flaws: readonly Element[]; shield: number; curve: Hero["curve"]; moves: readonly [string, string, string]; }
/** moves: one target, everyone, and the one that takes breath. */
export const CHOIR: Warden = {
  id: "choir", name: "The Candle Choir", phases: ["Voice", "Form", "Still"], flaws: ["Gale", "Frost"], shield: 6, moves: ["drip", "dirge", "snuff"],
  curve: { hp: [900, 210], power: [42, 7], focus: [42, 7], guard: [14, 2.2], ward: [13, 2.1], pace: [11, 1.0] },
};
export const WARDENS: Record<string, Warden> = { choir: CHOIR };
