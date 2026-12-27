import type { Weakness } from "./characters";

export interface EnemyDef {
  id: string;
  name: string;
  boss: boolean;
  hp: Pair;
  atk: Pair;
  def: Pair;
  spd: Pair;
  shields: number;
  weak: readonly Weakness[];
  look: DragonLook;
  attack: string;
  attackFx: string;
  drop: { material: string; count: number } | null;
  /** Drawn on the hero rig instead of as a dragon. */
  figure?: string;
}
type Pair = readonly [number, number];
export interface DragonLook {
  hide: string;
  belly: string;
  wing: string;
  horn: string;
  eye: string;
  glow?: string;
  fins?: number;
  spikes?: number;
}

const boss = (id: string, name: string, weak: Weakness[], shields: number, look: DragonLook, attack: string, attackFx: string, material: string | null): EnemyDef => ({
  id, name, boss: true, hp: [1500, 190], atk: [16, 2.6], def: [10, 1.8], spd: [9, 0.8], shields, weak, look, attack, attackFx, drop: material ? { material, count: 4 } : null,
});
const mob = (id: string, name: string, weak: Weakness[], look: DragonLook): EnemyDef => ({
  id, name, boss: false, hp: [420, 60], atk: [11, 2], def: [8, 1.4], spd: [8, 0.9], shields: 3, weak, look, attack: "Rake", attackFx: "melee/claw-swipe", drop: null,
});

export const ENEMIES: Record<string, EnemyDef> = Object.fromEntries(
  [
    boss("rogue", "Rogue Drake", ["sword", "spear", "ice"], 3, { hide: "#59606e", belly: "#b9bcc0", wing: "#3b4356", horn: "#e9e4d6", eye: "#ffd23f", spikes: 1 }, "Ember Breath", "fire/fire-breath", "Storm Teeth"),
    boss("solar", "Solar Emperor Drake", ["ice", "spear", "staff"], 5, { hide: "#a8662a", belly: "#f1d79a", wing: "#a83a2c", horn: "#fff0c4", eye: "#7ff0ff", spikes: 1 }, "Sunflare", "holy/sunburst", "Volcanic Scales"),
    boss("glacial", "Glacial Leviathan", ["fire", "lightning", "staff"], 5, { hide: "#5b86b4", belly: "#d9ecf5", wing: "#3f63a0", horn: "#eaf6ff", eye: "#ff8c5a", fins: 1 }, "Whiteout", "ice/frost-breath", "Frost Core Shards"),
    boss("magma", "Magma Titan Wyrm", ["ice", "sword", "spear"], 6, { hide: "#4a2a2a", belly: "#c96a3a", wing: "#8a2a20", horn: "#ffd9a0", eye: "#ffe27a", glow: "#ff6a1a", spikes: 1 }, "Eruption", "explosions/big-explosion", "Volcanic Scales"),
    boss("abyssal", "Abyssal Leviathan", ["lightning", "spear", "staff"], 6, { hide: "#2b6a78", belly: "#a8e0c8", wing: "#7a3f8c", horn: "#ffc7b0", glow: "#54f0d0", eye: "#ffef9a", fins: 1 }, "Riptide", "water/wave-crash", "Storm Teeth"),
    boss("bahamut", "Void Wyrm-King Bahamut", ["sword", "spear", "staff", "fire", "ice", "lightning"], 8, { hide: "#4c4660", belly: "#a59cc0", wing: "#7b2fd0", horn: "#e8ddff", eye: "#ff66ff", glow: "#b96bff", spikes: 1 }, "Eclipse Nova", "shadow/dark-explosion", null),
    mob("whelp", "Ashen Whelp", ["ice", "sword"], { hide: "#7a4a34", belly: "#e0c48a", wing: "#8f2f2a", horn: "#f2e4bc", eye: "#ffe27a" }),
    { ...mob("skeleton", "Barrow Skeleton", ["staff", "fire"], { hide: "#888", belly: "#ccc", wing: "#555", horn: "#eee", eye: "#f00" }), attack: "Rusty Edge", attackFx: "melee/sword-slash", figure: "skeleton" },
    { ...mob("cultist", "Wyrm Cultist", ["sword", "lightning"], { hide: "#525", belly: "#747", wing: "#313", horn: "#eee", eye: "#f00" }), attack: "Hex Bolt", attackFx: "arcane/arcane-missiles", figure: "cultist" },
    { ...mob("brute", "Cave Brute", ["spear", "ice"], { hide: "#575", belly: "#797", wing: "#353", horn: "#eee", eye: "#f00" }), attack: "Cleave", attackFx: "melee/heavy-cleave", figure: "brute" },
    boss("bonelord", "The Bone Wyrm", ["staff", "fire", "spear"], 5, { hide: "#b8b0a0", belly: "#6a5a70", wing: "#4a3a5a", horn: "#fff6e0", eye: "#6affd0", glow: "#54f0d0", spikes: 1 }, "Grave Breath", "shadow/shadow-flames", "Frost Core Shards"),
    mob("serpent", "Reef Serpent", ["lightning", "spear"], { hide: "#3c8a8c", belly: "#cdeede", wing: "#2a5a78", horn: "#e8fff8", eye: "#ffd23f", fins: 1 }),
  ].map((e) => [e.id, e]),
);

export function enemy(id: string): EnemyDef {
  const e = ENEMIES[id];
  if (!e) throw new Error(`Unknown enemy ${id}`);
  return e;
}
