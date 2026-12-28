export type Weakness = "fire" | "ice" | "lightning" | "sword" | "spear" | "staff";
export const WEAKNESSES: readonly Weakness[] = ["fire", "ice", "lightning", "sword", "spear", "staff"];
export type Family = "sword" | "spear" | "staff";
export type Stat = "hp" | "atk" | "mag" | "def" | "res" | "spd";
export const STATS: readonly Stat[] = ["hp", "atk", "mag", "def", "res", "spd"];
export type Pair = readonly [base: number, growth: number];

export interface Hero {
  id: string;
  name: string;
  title: string;
  weapon: string;
  family: Family;
  element: string;
  tags: readonly Weakness[];
  passive: string;
  ult: string;
  /** pixelfx effect id played by the ultimate. */
  ultFx: string;
  /** pixelfx effect id played by the class skill. */
  skillFx: string;
  skill: string;
  physical: boolean;
  heals: boolean;
  stats: Readonly<Record<Stat, Pair>>;
}

type Row = [string, string, string, string, Family, string, Weakness[], string, string, string, string, string, boolean, number[]];
// id, name, title, weapon, family, element, tags, passive, ultimate, ultimate fx, skill, skill fx, physical, [hp,g,atk,g,mag,g,def,g,res,g,spd,g]
const ROWS: Row[] = [
  ["kaelen", "Kaelen Pyreheart", "Ignis Dragon-Knight", "Greatsword", "sword", "fire", ["sword", "fire"], "Dragon Armor", "Inferno Cleave", "melee/heavy-cleave", "Flame Slash", "fire/flame-pillar", true, [220, 48, 20, 3.4, 10, 1.6, 18, 2.8, 10, 1.7, 10, 0.9]],
  ["lyra", "Lyra Frostweaver", "Glacial Cryomancer", "Staff", "staff", "ice", ["staff", "ice"], "Chilling Touch", "Absolute Zero Blizzard", "ice/blizzard-vortex", "Frost Nova", "ice/frost-nova", false, [130, 28, 8, 1.2, 22, 3.8, 8, 1.3, 16, 2.7, 11, 1.1]],
  ["seraphina", "Seraphina Lightbringer", "Radiant Dawn-Cleric", "Mace and Shield", "staff", "light", ["staff"], "Sacred Grace", "Divine Dragon Revival", "holy/resurrection", "Holy Smite", "moves/holy-smite", false, [180, 39, 12, 1.9, 18, 3, 15, 2.4, 18, 2.9, 9, 0.8]],
  ["vane", "Vane Nightshade", "Shadow Wyrm-Thief", "Dual Daggers", "sword", "dark", ["sword"], "Shadow Step", "Eclipse Execution", "shadow/eclipse", "Dagger Flurry", "melee/dagger-flurry", true, [140, 31, 19, 3.3, 10, 1.6, 9, 1.4, 10, 1.6, 17, 1.7]],
  ["roderick", "Roderick Stormlance", "Arcane Dragoon", "Dragon Spear", "spear", "lightning", ["spear", "lightning"], "Sky Hunter", "Skystrike Dragon Dive", "moves/lightning-call", "Lunge", "melee/thrust", true, [175, 38, 20, 3.4, 12, 2, 13, 2.1, 11, 1.8, 13, 1.2]],
  ["thorin", "Thorin Thunderhand", "Storm Sovereign", "Dual Battleaxes", "sword", "lightning", ["sword", "lightning"], "Static Feedback", "Chain Maelstrom", "lightning/chain-lightning", "Twin Cleave", "melee/double-slash", true, [205, 45, 22, 3.7, 9, 1.4, 14, 2.2, 10, 1.6, 11, 1]],
  ["malakor", "Malakor Voidwalker", "Abyssal Necromancer", "Scythe", "sword", "void", ["sword"], "Nether Drain", "Summon Skeletal Wyrm", "shadow/necro-skulls", "Soul Reap", "melee/scythe-reap", false, [145, 32, 14, 2.2, 21, 3.6, 9, 1.4, 15, 2.5, 10, 0.9]],
  ["gromm", "Gromm Stonebreaker", "Tectonic Paladin", "Warhammer and Shield", "staff", "earth", ["staff"], "Unyielding Granite", "Fissure Wall", "moves/earth-stomp", "Hammer Smash", "melee/hammer-smash", true, [260, 56, 16, 2.6, 8, 1.2, 22, 3.6, 13, 2.1, 6, 0.5]],
  ["elowen", "Elowen Whisperwind", "Vernal Druid", "Wand", "staff", "nature", ["staff"], "Photosynthesis", "Grasping Vine Tangle", "nature/root-snare", "Leaf Storm", "nature/leaf-storm", false, [150, 33, 9, 1.4, 19, 3.2, 10, 1.6, 17, 2.8, 12, 1.1]],
  ["aurelia", "Aurelia Vane", "Spellblade Duelist", "Rapier", "sword", "fire", ["sword", "fire", "ice"], "Dual Affinity", "Elemental Blade Cascade", "melee/spin-slash", "Riposte", "melee/sword-slash", true, [160, 35, 18, 3, 16, 2.7, 11, 1.8, 12, 2, 15, 1.4]],
  ["zephyr", "Zephyr Fizzlewick", "Alchemic Bomb-Master", "Hand Cannon", "spear", "fire", ["spear", "fire"], "Volatile Compound", "Chemical Supernova", "explosions/plasma-explosion", "Acid Bomb", "nature/acid-splash", true, [150, 33, 17, 2.8, 17, 2.8, 11, 1.7, 11, 1.8, 12, 1.1]],
  ["kieran", "Kieran Wildfang", "Beastmaster Huntsman", "Longbow", "spear", "wind", ["spear"], "Eagle Eye", "Arrow Rain Volley", "moves/arrow-shot", "Aimed Shot", "projectiles/arrow", true, [155, 34, 20, 3.4, 10, 1.6, 10, 1.6, 11, 1.8, 16, 1.5]],
  ["timothy", "Prof. Timothy Clockwork", "Chrono Scholar", "Grimoire", "staff", "time", ["staff"], "Quickened Tempo", "Time Stop Epoch", "arcane/time-stop", "Arcane Missiles", "arcane/arcane-missiles", false, [135, 29, 7, 1.1, 20, 3.4, 9, 1.4, 17, 2.8, 14, 1.4]],
  ["valerie", "Valerie Songweaver", "Skald War-Bard", "Lute", "staff", "sound", ["staff"], "Harmonate", "Song of the Wyrm-King", "holy/heal-aoe", "War Song", "arcane/mana-burst", false, [150, 33, 12, 1.9, 17, 2.8, 11, 1.7, 15, 2.4, 15, 1.4]],
  ["astrid", "Astrid Star-Gazer", "Celestial Astrologer", "Astrolabe", "staff", "cosmic", ["staff"], "Stellar Alignment", "Supernova Meteor Fall", "moves/meteor-call", "Star Fall", "arcane/star-fall", false, [135, 29, 8, 1.2, 23, 3.9, 8, 1.3, 16, 2.6, 10, 1]],
];

const HEALERS = new Set(["seraphina", "valerie"]);

export const HEROES: readonly Hero[] = ROWS.map(([id, name, title, weapon, family, element, tags, passive, ult, ultFx, skill, skillFx, physical, s]) => ({
  id, name, title, weapon, family, element, tags, passive, ult, ultFx, skill, skillFx, physical,
  heals: HEALERS.has(id),
  stats: Object.fromEntries(STATS.map((k, i) => [k, [s[i * 2] ?? 0, s[i * 2 + 1] ?? 0]])) as unknown as Record<Stat, Pair>,
}));

export function hero(id: string): Hero {
  const h = HEROES.find((x) => x.id === id);
  if (!h) throw new Error(`Unknown hero ${id}`);
  return h;
}

/** `base + level * growth`, for every stat and level (SPEC 4.1). */
export const statAt = (h: Hero, stat: Stat, level: number): number => Math.round(h.stats[stat][0] + level * h.stats[stat][1]);
