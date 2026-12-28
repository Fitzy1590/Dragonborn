import { HEROES, type Stat } from "./characters";

export type Branch = "class" | "dragon" | "synergy";
export const BRANCHES: readonly Branch[] = ["class", "dragon", "synergy"];
export const BRANCH_NAMES: Record<Branch, string> = { class: "Class Mastery", dragon: "Dragon Awakening", synergy: "Team Synergy" };

export interface SkillNode {
  id: string;
  hero: string;
  branch: Branch;
  tier: number;
  name: string;
  desc: string;
  cost: number;
  requires: string | null;
  effect: { kind: "stat"; stat: Stat; pct: number } | { kind: "power"; pct: number } | { kind: "capstone" };
}

const CAPSTONES: Record<string, [string, string, string]> = {
  kaelen: ["Ember Guard", "Ignis Form", "Shared Scales"],
  lyra: ["Deep Freeze", "Rime Wyrm", "Cold Snap"],
  seraphina: ["Dawn Ward", "Radiant Wings", "Benediction"],
  vane: ["Opened Vein", "Umbral Scales", "Marked"],
  roderick: ["High Jump", "Storm Wing", "Vanguard"],
  thorin: ["Twin Storm", "Thunder Scales", "Conductor"],
  malakor: ["Soul Harvest", "Bone Drake", "Blood Pact"],
  gromm: ["Bulwark", "Stone Wyrm", "Bedrock"],
  elowen: ["Overgrowth", "Verdant Coil", "Symbiosis"],
  aurelia: ["Riposte", "Twin Flame", "Prismatic Edge"],
  zephyr: ["Unstable Mix", "Acid Breath", "Field Kit"],
  kieran: ["Called Shot", "Sky Drake", "Pack Tactics"],
  timothy: ["Rewind", "Epoch Scales", "Tempo"],
  valerie: ["Encore", "Wyrmsong", "Chorus"],
  astrid: ["Constellation", "Comet Heart", "Fate Thread"],
};

// seven shared node shapes before each capstone: five skill upgrades and two stat nodes
const SHAPE: Record<Branch, [string, SkillNode["effect"]][]> = {
  class: [["Drill", { kind: "power", pct: 4 }], ["Vigour", { kind: "stat", stat: "hp", pct: 6 }], ["Form", { kind: "power", pct: 4 }], ["Edge", { kind: "power", pct: 5 }], ["Might", { kind: "stat", stat: "atk", pct: 6 }], ["Flourish", { kind: "power", pct: 5 }], ["Mastery", { kind: "power", pct: 6 }]],
  dragon: [["Spark", { kind: "power", pct: 4 }], ["Scales", { kind: "stat", stat: "def", pct: 6 }], ["Breath", { kind: "power", pct: 4 }], ["Fang", { kind: "power", pct: 5 }], ["Sight", { kind: "stat", stat: "mag", pct: 6 }], ["Wing", { kind: "power", pct: 5 }], ["Roar", { kind: "power", pct: 6 }]],
  synergy: [["Signal", { kind: "power", pct: 3 }], ["Ward", { kind: "stat", stat: "res", pct: 6 }], ["Rally", { kind: "power", pct: 3 }], ["Cover", { kind: "power", pct: 3 }], ["Haste", { kind: "stat", stat: "spd", pct: 5 }], ["Link", { kind: "power", pct: 4 }], ["Accord", { kind: "power", pct: 4 }]],
};
const COSTS = [1, 1, 2, 2, 2, 3, 3, 4];

export const SKILLS: readonly SkillNode[] = HEROES.flatMap((h) =>
  BRANCHES.flatMap((branch, b) => {
    const nodes: [string, SkillNode["effect"]][] = [...SHAPE[branch], [CAPSTONES[h.id]?.[b] ?? "Capstone", { kind: "capstone" }]];
    return nodes.map(([label, effect], tier): SkillNode => {
      const name = effect.kind === "capstone" ? label : `${branch === "dragon" ? "Dragon" : h.name.replace("Prof. ", "").split(" ")[0]} ${label}`;
      const desc = effect.kind === "stat" ? `+${effect.pct}% ${effect.stat.toUpperCase()}` : effect.kind === "power" ? `+${effect.pct}% skill power` : "Capstone: +15% power and +1 shield damage on ultimate";
      return { id: `${h.id}.${branch}.${tier}`, hero: h.id, branch, tier, name, desc, cost: COSTS[tier] ?? 4, requires: tier ? `${h.id}.${branch}.${tier - 1}` : null, effect };
    });
  }),
);

export const skillPoints = (level: number): number => Math.floor(level / 2);
export const spentPoints = (owned: readonly string[], heroId: string): number => SKILLS.filter((s) => s.hero === heroId && owned.includes(s.id)).reduce((a, s) => a + s.cost, 0);

export function canUnlock(owned: readonly string[], node: SkillNode, level: number): boolean {
  if (owned.includes(node.id)) return false;
  if (node.requires && !owned.includes(node.requires)) return false;
  return spentPoints(owned, node.hero) + node.cost <= skillPoints(level);
}
