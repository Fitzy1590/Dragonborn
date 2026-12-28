import type { Discipline, Element, Stat, Stats } from "./balance";
import { makeMove as m, type Move } from "./moves";

/** Everything the sprite painter needs. Outfits replace parts of it. */
export interface Look {
  skin: string; hair: string; style: "crop" | "brim" | "puffs" | "sweep" | "locs" | "kerchief" | "tail" | "flat" | "veil" | "vane";
  body: string; trim: string; legs: string; gem: string;
  hat?: string; coat?: string; apron?: string; scarf?: string; cape?: string; robe?: string;
  tool?: "ledger" | "ladle" | "hammer" | "wrench";
  extra?: "hood" | "goggles" | "wreath" | "cap";
  wide?: number; stilts?: boolean; peg?: boolean; metal?: boolean; bees?: boolean; hands?: boolean;
}
export interface Hero {
  id: string; name: string; role: string; start: Discipline; element: Element; look: Look;
  /** Base and growth per level, from SPEC.md section 4.2. */
  curve: Record<Stat, readonly [number, number]>;
  spells: readonly [Move, Move, Move]; // Voice, Form, Still
  ultimate: Move;
}
const K = { umber: "#6b4230", brown: "#8d5a3a", tan: "#c4895e", fair: "#e3b08c", pale: "#e6c9b6", brass: "#c08a3c" };
type Curve = [number, number, number, number, number, number, number, number, number, number, number, number];
const c = (v: Curve): Hero["curve"] => ({ hp: [v[0], v[1]], power: [v[2], v[3]], focus: [v[4], v[5]], guard: [v[6], v[7]], ward: [v[8], v[9]], pace: [v[10], v[11]] });

export const HEROES: readonly Hero[] = [
  { id: "odalys", name: "Odalys Fenn", role: "Bell-founder's apprentice", start: "Voice", element: "Ember", curve: c([185, 40, 20, 3.4, 12, 1.9, 14, 2.3, 10, 1.6, 10, 0.9]),
    look: { skin: K.tan, hair: "#2a2230", style: "crop", body: "#7c4a34", trim: "#d8b48a", legs: "#38323c", apron: "#4a3428", gem: "#ffb35a", tool: "hammer" },
    spells: [m("o-v", "Struck Note", "strike", "Voice", "Ember", 1.5, 6, "melee/hammer-smash", "A hammer blow that rings."), m("o-f", "Sand Mould", "strike", "Form", "Root", 1.4, 6, "nature/earth-spike", "Packs the ground around a foe."), m("o-s", "Quench", "focus", "Still", "Frost", 1.5, 6, "water/splash", "Red-hot to cold in one breath.")],
    ultimate: m("o-u", "Pour the Great Bell", "strike", "Voice", "Ember", 3.6, 0, "fire/meteor", "Four tons of bronze.") },
  { id: "ibi", name: "Ibi Tarrow", role: "Marsh guide", start: "Form", element: "Root", curve: c([160, 35, 16, 2.7, 14, 2.3, 12, 1.9, 12, 1.9, 15, 1.5]),
    look: { skin: K.umber, hair: "#1f1a22", style: "brim", hat: "#b7a35a", body: "#c98f2e", trim: "#f0d58a", legs: "#3f5148", coat: "#c98f2e", gem: "#b7e07a", stilts: true },
    spells: [m("i-v", "Bittern Boom", "focus", "Voice", "Gale", 1.4, 6, "lightning/thunderclap", "A marsh bird's call, borrowed."), m("i-f", "Walking Root", "strike", "Form", "Root", 1.5, 6, "nature/root-snare", "The wood takes a step."), m("i-s", "Slack Water", "heal", "Still", "Root", 1.3, 7, "nature/healing-bloom", "Heals the most hurt ally.")],
    ultimate: m("i-u", "The Marsh Gets Up", "strike", "Form", "Root", 2.4, 0, "nature/quake", "All of it. Hits every foe.", true) },
  { id: "mina", name: "Mina Oke", role: "Signs her spells", start: "Still", element: "Frost", curve: c([145, 31, 10, 1.5, 22, 3.7, 9, 1.4, 17, 2.8, 12, 1.1]),
    look: { skin: K.brown, hair: "#3b2a3e", style: "puffs", body: "#5a6fa0", trim: "#e9e2d2", legs: "#2b3550", coat: "#46588a", gem: "#cfe6ff", hands: true },
    spells: [m("m-v", "Felt Thunder", "focus", "Voice", "Gale", 1.4, 6, "lightning/lightning-strike", "You do not need to hear it."), m("m-f", "Shape of a Word", "focus", "Form", "Root", 1.4, 6, "arcane/magic-circle-cast", "A sign that hangs in the air."), m("m-s", "Snowfall Quiet", "focus", "Still", "Frost", 1.5, 6, "ice/frost-nova", "The hush after snow.")],
    ultimate: m("m-u", "Nobody Speaks", "focus", "Still", "Frost", 2.5, 0, "ice/blizzard-vortex", "Hits every foe.", true) },
  { id: "casimir", name: "Casimir Dray", role: "Runaway tailor", start: "Form", element: "Gale", curve: c([150, 32, 15, 2.5, 18, 3.0, 10, 1.6, 12, 2.0, 14, 1.3]),
    look: { skin: K.pale, hair: "#8a8f9e", style: "sweep", body: "#8d3f63", trim: "#f2e3c6", legs: "#4a3a52", scarf: "#e0b04a", gem: "#ff9ac2" },
    spells: [m("c-v", "Rip", "strike", "Voice", "Gale", 1.4, 6, "melee/double-slash", "The sound every tailor dreads."), m("c-f", "Pins and Needles", "focus", "Form", "Gale", 1.5, 6, "arcane/arcane-missiles", "Forty of them."), m("c-s", "Hem", "lull", "Still", "Frost", 0, 9, "status/slowed", "Sews a foe's shadow down for one turn.")],
    ultimate: m("c-u", "The Coat Walks", "focus", "Form", "Gale", 3.5, 0, "melee/spin-slash", "It has always wanted to.") },
  { id: "ngaio", name: "Ngaio Pell", role: "Lift engineer, faculty", start: "Form", element: "Root", curve: c([235, 51, 14, 2.3, 12, 1.9, 21, 3.5, 14, 2.3, 7, 0.6]),
    look: { skin: K.umber, hair: "#9a97a2", style: "locs", body: "#4d6a6e", trim: "#e08a4a", legs: "#33403f", apron: "#6a5136", wide: 0.8, gem: "#ffb35a", tool: "wrench" },
    spells: [m("n-v", "Brake Squeal", "strike", "Voice", "Ember", 1.4, 6, "impacts/ricochet", "Metal on metal."), m("n-f", "Counterweight", "strike", "Form", "Root", 1.6, 7, "impacts/ground-slam", "What goes up."), m("n-s", "Lockout", "strike", "Still", "Root", 1.4, 6, "scifi/force-field", "Nothing on this floor moves until Ngaio says so.")],
    ultimate: m("n-u", "Drop the East Wing", "strike", "Form", "Root", 3.6, 0, "moves/ground-pound", "It was due for repair.") },
  { id: "bram", name: "Bram Stott", role: "Castle cook", start: "Voice", element: "Ember", curve: c([215, 47, 13, 2.1, 17, 2.8, 15, 2.4, 14, 2.2, 8, 0.7]),
    look: { skin: K.fair, hair: "#b98a5a", style: "kerchief", hat: "#d9604a", body: "#e9e1d0", trim: "#d9604a", legs: "#5a5560", apron: "#f4eee0", wide: 2.6, gem: "#ffd27a", tool: "ladle" },
    spells: [m("b-v", "Dinner Bell", "focus", "Voice", "Ember", 1.4, 6, "fire/fire-ring", "Come and get it."), m("b-f", "Thick Crust", "wall", "Form", "Root", 1.4, 7, "holy/divine-shield", "A barrier over the most hurt ally."), m("b-s", "Second Helping", "heal", "Still", "Ember", 1.6, 7, "holy/heal", "Heals the most hurt ally.")],
    ultimate: m("b-u", "Everybody Eats", "heal", "Voice", "Ember", 1.9, 0, "holy/heal-aoe", "Heals and revives the whole party.", true) },
  { id: "suvi", name: "Suvi Halloran", role: "Steeplering captain", start: "Voice", element: "Gale", curve: c([155, 34, 20, 3.4, 11, 1.8, 11, 1.8, 10, 1.6, 17, 1.7]),
    look: { skin: K.fair, hair: "#d8c9a4", style: "tail", body: "#2f8f86", trim: "#f2efe4", legs: "#e2ded2", scarf: "#e2694a", peg: true, gem: "#9ff0e4" },
    spells: [m("s-v", "Slipstream", "strike", "Voice", "Gale", 1.5, 6, "moves/dash-strike", "Gone before the noise."), m("s-f", "Splinter", "strike", "Form", "Root", 1.4, 6, "melee/thrust", "A lance of ash."), m("s-s", "Glide", "strike", "Still", "Gale", 1.4, 6, "melee/dagger-flurry", "Past them before they look up.")],
    ultimate: m("s-u", "Full Circle", "strike", "Voice", "Gale", 2.3, 0, "nature/tornado", "Hits every foe.", true) },
  { id: "emeric", name: "Emeric Lowe", role: "Debt clerk", start: "Still", element: "Frost", curve: c([170, 37, 11, 1.8, 20, 3.4, 13, 2.1, 16, 2.6, 9, 0.8]),
    look: { skin: K.tan, hair: "#4a3a30", style: "flat", hat: "#5b5a48", body: "#6d6b52", trim: "#c9bf8a", legs: "#3b3a34", coat: "#545340", gem: "#e8e29a", tool: "ledger" },
    spells: [m("e-v", "Final Notice", "focus", "Voice", "Ember", 1.4, 6, "impacts/hit-flash", "Read aloud."), m("e-f", "Collateral", "focus", "Form", "Root", 1.4, 6, "nature/earth-spike", "Something of yours, held."), m("e-s", "Freeze Assets", "focus", "Still", "Frost", 1.5, 6, "ice/freeze", "Pending review.")],
    ultimate: m("e-u", "Paid in Full", "focus", "Still", "Frost", 3.6, 0, "shadow/hex-sigil", "With interest.") },
  { id: "pia", name: "Pia Achterberg", role: "Beekeeper", start: "Voice", element: "Root", curve: c([145, 32, 14, 2.3, 19, 3.2, 9, 1.5, 13, 2.1, 13, 1.2]),
    look: { skin: K.pale, hair: "#6a4a34", style: "veil", hat: "#efe3c0", body: "#efe6cf", trim: "#d79a2e", legs: "#c9bd9e", gem: "#ffc93a", bees: true },
    spells: [m("p-v", "Waggle Dance", "focus", "Voice", "Root", 1.5, 6, "nature/spore-burst", "The bees agree on a direction."), m("p-f", "Wax Seal", "heal", "Form", "Root", 1.4, 7, "holy/heal", "Heals the most hurt ally."), m("p-s", "Smoke", "focus", "Still", "Ember", 1.3, 6, "explosions/smoke-bomb", "Nobody remembers why they were angry.")],
    ultimate: m("p-u", "The Queen's Errand", "focus", "Voice", "Root", 3.4, 0, "nature/leaf-storm", "Sixty thousand volunteers.") },
  { id: "vesper", name: "Vesper Nine", role: "Weathervane off the roof", start: "Still", element: "Gale", curve: c([180, 39, 16, 2.6, 16, 2.6, 16, 2.6, 13, 2.1, 11, 1.0]),
    look: { skin: K.brass, hair: "#5fa08c", style: "vane", body: "#5f9a86", trim: "#d6a04a", legs: "#7a5a30", metal: true, gem: "#8ff5d0" },
    spells: [m("v-v", "Gale Warning", "focus", "Voice", "Gale", 1.5, 6, "nature/tornado", "Announced, then delivered."), m("v-f", "Lightning Rod", "strike", "Form", "Ember", 1.5, 6, "lightning/lightning-strike", "Goes to ground through someone."), m("v-s", "Dead Calm", "focus", "Still", "Gale", 1.4, 6, "arcane/time-stop", "Not a breath.")],
    ultimate: m("v-u", "North Is Where I Say", "strike", "Still", "Gale", 3.5, 0, "lightning/thunderclap", "And it is.") },
];
const BY = new Map(HEROES.map((h) => [h.id, h]));
export function hero(id: string): Hero {
  const h = BY.get(id);
  if (!h) throw new Error(`Unknown hero ${id}`);
  return h;
}
export const curveAt = (curve: Hero["curve"], level: number): Stats => {
  const at = (k: Stat) => Math.round(curve[k][0] + curve[k][1] * level);
  return { hp: at("hp"), power: at("power"), focus: at("focus"), guard: at("guard"), ward: at("ward"), pace: at("pace") };
};
/** The free cast everyone has, in their own discipline. */
export const plainCast = (h: Hero): Move => m(`${h.id}-0`, "Plain cast", curveAt(h.curve, 50).power > curveAt(h.curve, 50).focus ? "strike" : "focus", h.start, null, 0.75, 0, "impacts/hit-spark", "Weak and free.");
