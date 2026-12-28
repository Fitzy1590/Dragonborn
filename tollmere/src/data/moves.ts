import type { Discipline, Element } from "./balance";

/** strike hits the body (power against guard), focus works on the mind (focus against ward). */
export type MoveKind = "strike" | "focus" | "heal" | "wall" | "lull" | "hasten";
export interface Move {
  id: string;
  name: string;
  kind: MoveKind;
  discipline: Discipline;
  element: Element | null;
  power: number;
  cost: number;
  all?: boolean;
  fx: string;
  text: string;
}
const m = (id: string, name: string, kind: MoveKind, discipline: Discipline, element: Element | null, power: number, cost: number, fx: string, text: string, all = false): Move => ({ id, name, kind, discipline, element, power, cost, fx, text, ...(all ? { all } : {}) });

/** Everything a stray can learn. */
export const STRAY_MOVES: readonly Move[] = [
  m("nudge", "Nudge", "strike", "Form", null, 0.8, 0, "impacts/blunt-hit", "A shove. Free."),
  m("peep", "Peep", "focus", "Voice", null, 0.8, 0, "impacts/hit-spark", "A small sound, well aimed. Free."),
  m("stare", "Long Stare", "focus", "Still", null, 0.8, 0, "arcane/rune-circle", "Says nothing, loudly. Free."),
  m("cinder-cough", "Cinder Cough", "focus", "Voice", "Ember", 1.25, 4, "fire/fireball", "Coughs up a live coal."),
  m("flue-roar", "Flue Roar", "focus", "Voice", "Ember", 1.05, 9, "fire/flame-pillar", "The whole chimney speaks. Hits every foe.", true),
  m("brick-drop", "Brick Drop", "strike", "Form", "Ember", 1.6, 7, "nature/boulder", "One brick, from a height."),
  m("withy-snare", "Withy Snare", "strike", "Form", "Root", 1.25, 4, "nature/root-snare", "Willow shoots grip and pull."),
  m("reed-spear", "Reed Spear", "strike", "Form", "Root", 1.65, 7, "nature/earth-spike", "Straight up from the mud."),
  m("green-rest", "Green Rest", "heal", "Still", "Root", 1.3, 7, "nature/healing-bloom", "Heals the most hurt ally."),
  m("cold-yawn", "Cold Yawn", "focus", "Still", "Frost", 1.25, 4, "ice/frost-breath", "Catching, and freezing."),
  m("lullaby", "Lullaby", "lull", "Still", "Frost", 0, 8, "status/sleep", "The target sleeps through its next turn."),
  m("ice-quilt", "Ice Quilt", "wall", "Still", "Frost", 1, 7, "ice/ice-crystal", "A barrier over the most hurt ally."),
  m("deep-winter", "Deep Winter", "focus", "Still", "Frost", 1.1, 10, "ice/blizzard-vortex", "Snow falls on every foe.", true),
  m("reed-shriek", "Reed Shriek", "focus", "Voice", "Gale", 1.25, 4, "impacts/hit-flash", "One very high note."),
  m("draught", "Draught", "strike", "Voice", "Gale", 1.6, 7, "nature/tornado", "Comes under every door."),
  m("second-wind", "Second Wind", "hasten", "Voice", "Gale", 0, 6, "status/haste", "An ally gains 2 breath."),
  m("cobble-charge", "Cobble Charge", "strike", "Form", "Root", 1.55, 6, "impacts/ground-slam", "Head down, hooves loud."),
  m("standing-stone", "Standing Stone", "wall", "Form", "Root", 1.2, 7, "impacts/shield-block", "A barrier of stone for an ally."),
  m("glaze-spit", "Glaze Spit", "strike", "Form", "Ember", 1.3, 4, "nature/acid-splash", "Hot glaze that sets as it lands."),
  m("kiln-breath", "Kiln Breath", "focus", "Form", "Ember", 1.7, 8, "fire/fire-breath", "Twelve hundred degrees."),
  m("ring-of-glass", "Ring of Glass", "focus", "Voice", "Frost", 1.3, 4, "ice/ice-shatter", "A wet claw on a rim."),
  m("chandelier", "Falling Chandelier", "strike", "Voice", "Frost", 1.1, 9, "ice/icicle-fall", "Hits every foe.", true),
  m("static-nap", "Static Nap", "focus", "Still", "Gale", 1.3, 4, "lightning/spark-arc", "Lint holds a charge."),
  m("smother", "Smother", "strike", "Still", "Gale", 1.6, 7, "shadow/shadow-tendrils", "Soft, heavy, everywhere."),
];
/** What a warden can do. */
const WARDEN_MOVES: readonly Move[] = [
  m("drip", "Hot Drip", "strike", "Voice", "Ember", 1.05, 0, "fire/fireball", ""),
  m("dirge", "Dirge in Seven Parts", "focus", "Voice", "Ember", 0.72, 0, "fire/fire-ring", "", true),
  m("snuff", "Snuff", "focus", "Still", null, 1.2, 0, "explosions/implosion", ""),
];
const ALL = new Map([...STRAY_MOVES, ...WARDEN_MOVES].map((x) => [x.id, x]));
export function move(id: string): Move {
  const x = ALL.get(id);
  if (!x) throw new Error(`Unknown move ${id}`);
  return x;
}
export const makeMove = m;
