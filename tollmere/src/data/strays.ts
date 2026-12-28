import type { Discipline, Element, Stat } from "./balance";

/**
 * Strays: animals that settled round a sound nobody finished, and grew into its shape.
 * Every species, name and design here is original to Tollmere (SPEC.md, section 15).
 */
export interface Species {
  id: string; name: string; line: string; stage: 0 | 1 | 2;
  discipline: Discipline; element: Element;
  sound: string; note: string;
  curve: Record<Stat, readonly [number, number]>;
  /** Move ids by the level they are learned at. A later stage keeps everything its line has learned. */
  learns: readonly (readonly [number, string])[];
  evolves?: { to: string; at: number };
  /** Where it lives in the wild. */
  home?: "undercroft" | "sands";
}
type V = [number, number, number, number, number, number, number, number, number, number, number, number];
const c = (v: V): Species["curve"] => ({ hp: [v[0], v[1]], power: [v[2], v[3]], focus: [v[4], v[5]], guard: [v[6], v[7]], ward: [v[8], v[9]], pace: [v[10], v[11]] });

const SOOT = [[1, "peep"], [1, "cinder-cough"], [7, "brick-drop"], [14, "flue-roar"]] as const;
const HERON = [[1, "nudge"], [1, "withy-snare"], [7, "green-rest"], [13, "reed-spear"]] as const;
const DOZE = [[1, "stare"], [1, "cold-yawn"], [6, "lullaby"], [10, "ice-quilt"], [16, "deep-winter"]] as const;
const STOAT = [[1, "peep"], [1, "reed-shriek"], [8, "second-wind"], [12, "draught"]] as const;
const COBBLE = [[1, "nudge"], [1, "withy-snare"], [6, "cobble-charge"], [11, "standing-stone"]] as const;
const KILN = [[1, "nudge"], [1, "glaze-spit"], [9, "kiln-breath"], [13, "brick-drop"]] as const;
const GLASS = [[1, "peep"], [1, "ring-of-glass"], [8, "ice-quilt"], [12, "chandelier"]] as const;
const LINT = [[1, "stare"], [1, "static-nap"], [6, "lullaby"], [11, "smother"]] as const;

export const SPECIES: readonly Species[] = [
  { id: "sootle", name: "Sootle", line: "soot", stage: 0, discipline: "Voice", element: "Ember", sound: "a chimney clearing its throat", note: "A mole kit that moved into a chimney pot and refuses to move out.", curve: c([130, 28, 13, 2.2, 15, 2.5, 10, 1.6, 9, 1.5, 9, 0.9]), learns: SOOT, evolves: { to: "flumole", at: 9 } },
  { id: "flumole", name: "Flumole", line: "soot", stage: 1, discipline: "Voice", element: "Ember", sound: "a flue drawing", note: "Digs in brick now. Two pots, and opinions about both.", curve: c([155, 34, 15, 2.6, 18, 3.0, 13, 2.0, 11, 1.8, 10, 1.0]), learns: SOOT, evolves: { to: "chimnarch", at: 20 } },
  { id: "chimnarch", name: "Chimnarch", line: "soot", stage: 2, discipline: "Voice", element: "Ember", sound: "every hearth in the castle at once", note: "Carries a whole roofline. Rooms are warmer when it has been through.", curve: c([185, 41, 18, 3.0, 22, 3.6, 16, 2.6, 13, 2.2, 11, 1.1]), learns: SOOT },
  { id: "stiltlet", name: "Stiltlet", line: "heron", stage: 0, discipline: "Form", element: "Root", sound: "a withy bending", note: "A heron chick woven out of willow. It has not worked out its knees.", curve: c([135, 29, 15, 2.5, 11, 1.9, 11, 1.8, 10, 1.6, 10, 1.0]), learns: HERON, evolves: { to: "wadewillow", at: 9 } },
  { id: "wadewillow", name: "Wadewillow", line: "heron", stage: 1, discipline: "Form", element: "Root", sound: "a fence settling", note: "Stands in one place until the place is its own.", curve: c([160, 35, 18, 3.0, 13, 2.2, 14, 2.2, 12, 1.9, 12, 1.1]), learns: HERON, evolves: { to: "heronwood", at: 20 } },
  { id: "heronwood", name: "Heronwood", line: "heron", stage: 2, discipline: "Form", element: "Root", sound: "a whole copse leaning", note: "Small birds nest in it. It pretends not to know.", curve: c([190, 42, 22, 3.6, 16, 2.6, 17, 2.8, 14, 2.3, 13, 1.2]), learns: HERON },
  { id: "nodkin", name: "Nodkin", line: "doze", stage: 0, discipline: "Still", element: "Frost", sound: "someone about to snore", note: "A dormouse under a cap of frost. Asleep for most of what it is good at.", curve: c([140, 30, 10, 1.7, 15, 2.5, 10, 1.6, 12, 2.0, 7, 0.8]), learns: DOZE, evolves: { to: "dozemantle", at: 9 } },
  { id: "dozemantle", name: "Dozemantle", line: "doze", stage: 1, discipline: "Still", element: "Frost", sound: "snow sliding off a roof", note: "Wears its bed. Will lend you a corner.", curve: c([170, 37, 12, 2.0, 18, 3.0, 13, 2.1, 15, 2.5, 8, 0.8]), learns: DOZE, evolves: { to: "hibernaut", at: 20 } },
  { id: "hibernaut", name: "Hibernaut", line: "doze", stage: 2, discipline: "Still", element: "Frost", sound: "the first minute after snowfall", note: "Has slept through three headteachers. Wakes for toast.", curve: c([205, 45, 14, 2.4, 21, 3.5, 16, 2.7, 18, 3.0, 9, 0.9]), learns: DOZE },
  { id: "whistoat", name: "Whistoat", line: "stoat", stage: 0, discipline: "Voice", element: "Gale", sound: "wind over a bottle", note: "A stoat that lives in reed pipes and plays them by breathing.", curve: c([120, 26, 13, 2.2, 14, 2.3, 8, 1.4, 9, 1.5, 15, 1.5]), learns: STOAT, evolves: { to: "stoatorm", at: 12 }, home: "sands" },
  { id: "stoatorm", name: "Stoatorm", line: "stoat", stage: 1, discipline: "Voice", element: "Gale", sound: "weather, indoors", note: "Four pipes, one tune, no brakes.", curve: c([150, 33, 17, 2.9, 18, 3.0, 11, 1.8, 11, 1.9, 18, 1.8]), learns: STOAT },
  { id: "cobblet", name: "Cobblet", line: "cobble", stage: 0, discipline: "Form", element: "Root", sound: "a cart on a wet road", note: "A calf made of the street it was born in.", curve: c([155, 33, 14, 2.3, 8, 1.3, 15, 2.5, 9, 1.5, 6, 0.6]), learns: COBBLE, evolves: { to: "cairnox", at: 12 }, home: "sands" },
  { id: "cairnox", name: "Cairnox", line: "cobble", stage: 1, discipline: "Form", element: "Root", sound: "a wall being right", note: "Walks round nothing. Things have learned to be elsewhere.", curve: c([195, 42, 18, 3.0, 10, 1.7, 20, 3.3, 12, 2.0, 7, 0.7]), learns: COBBLE },
  { id: "kilnewt", name: "Kilnewt", line: "kiln", stage: 0, discipline: "Form", element: "Ember", sound: "a pot ticking as it cools", note: "A clay newt that was fired once and liked it.", curve: c([130, 28, 14, 2.3, 14, 2.3, 13, 2.1, 8, 1.4, 9, 0.9]), learns: KILN, evolves: { to: "salaglaze", at: 12 }, home: "undercroft" },
  { id: "salaglaze", name: "Salaglaze", line: "kiln", stage: 1, discipline: "Form", element: "Ember", sound: "a kiln door opening", note: "Every scale a different glaze. It keeps the failures too.", curve: c([165, 36, 18, 3.0, 17, 2.9, 17, 2.7, 10, 1.8, 10, 1.0]), learns: KILN },
  { id: "clinkrab", name: "Clinkrab", line: "glass", stage: 0, discipline: "Voice", element: "Frost", sound: "a toast at another table", note: "A crab that collects wine glasses and tunes them with seawater.", curve: c([125, 27, 12, 2.0, 14, 2.4, 14, 2.3, 10, 1.6, 8, 0.8]), learns: GLASS, evolves: { to: "glassonata", at: 12 }, home: "sands" },
  { id: "glassonata", name: "Glassonata", line: "glass", stage: 1, discipline: "Voice", element: "Frost", sound: "a finger on every rim", note: "A full octave. Do not clap near it.", curve: c([155, 34, 15, 2.5, 18, 3.1, 18, 2.9, 13, 2.1, 9, 0.9]), learns: GLASS },
  { id: "lintle", name: "Lintle", line: "lint", stage: 0, discipline: "Still", element: "Gale", sound: "a sock landing", note: "Laundry fluff with two lost buttons for eyes. Follows warm washing.", curve: c([130, 28, 11, 1.9, 13, 2.2, 9, 1.5, 13, 2.2, 11, 1.1]), learns: LINT, evolves: { to: "duvetail", at: 12 }, home: "undercroft" },
  { id: "duvetail", name: "Duvetail", line: "lint", stage: 1, discipline: "Still", element: "Gale", sound: "a sheet shaken out", note: "Has found its other buttons. All of them.", curve: c([170, 37, 15, 2.5, 16, 2.7, 12, 2.0, 16, 2.7, 13, 1.2]), learns: LINT },
];
const BY = new Map(SPECIES.map((s) => [s.id, s]));
export function species(id: string): Species {
  const s = BY.get(id);
  if (!s) throw new Error(`Unknown stray ${id}`);
  return s;
}
export const STARTERS = ["sootle", "stiltlet", "nodkin"] as const;
export const knownMoves = (id: string, level: number): string[] => species(id).learns.filter(([at]) => at <= level).map(([, m]) => m);

/** One treat for each element. A stray trusts its own element's treat faster. */
export const TREATS: Record<Element, string> = { Ember: "Pepper biscuit", Frost: "Iced plum", Gale: "Puffed barley", Root: "Honeycomb" };
