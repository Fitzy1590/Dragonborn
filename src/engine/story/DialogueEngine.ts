import { BALANCE } from "../../data/balance";
import { KINGDOMS, KINGDOM_DATA, TREES, type Condition, type Flag, type KingdomId, type Node, type Portrait, type Tree } from "../../data/story";

export interface Line {
  speaker: string;
  portrait: Portrait;
  text: string;
  choices: { index: number; text: string }[];
}
export interface Story {
  flags: Flag[];
  codex: string[];
}

export const met = (flags: readonly Flag[], c?: Condition): boolean => (c?.all ?? []).every((f) => flags.includes(f)) && !(c?.none ?? []).some((f) => flags.includes(f));
const add = <T>(list: readonly T[], extra: readonly T[]): T[] => [...new Set([...list, ...extra])];

export function tree(id: string): Tree {
  const t = TREES[id];
  if (!t) throw new Error(`Unknown dialogue ${id}`);
  return t;
}
const node = (treeId: string, id: string): Node => {
  const n = tree(treeId).nodes[id];
  if (!n) throw new Error(`Unknown node ${treeId}.${id}`);
  return n;
};

export function line(treeId: string, id: string, story: Story): Line {
  const n = node(treeId, id);
  return {
    speaker: n.speaker,
    portrait: n.portrait ?? "neutral",
    text: n.variants?.find((v) => met(story.flags, v.if))?.text ?? n.text,
    choices: (n.choices ?? []).map((c, index) => ({ ...c, index })).filter((c) => met(story.flags, c.if)).map(({ index, text }) => ({ index, text })),
  };
}

/** Moves on from a node, applying its flags. `next` is null when the conversation ends. */
export function advance(treeId: string, id: string, story: Story, choice?: number): { next: string | null; story: Story } {
  const n = node(treeId, id);
  const picked = choice === undefined ? undefined : n.choices?.[choice];
  if (n.choices && (!picked || !met(story.flags, picked.if))) return { next: id, story };
  return {
    next: picked ? picked.next : (n.next ?? null),
    story: { flags: add(story.flags, [...(n.set ?? []), ...(picked?.set ?? [])]), codex: add(story.codex, n.codex ? [n.codex] : []) },
  };
}

export const crests = (flags: readonly Flag[]): number => KINGDOMS.filter((k) => flags.includes(KINGDOM_DATA[k].crest)).length;
export const enemyLevel = (flags: readonly Flag[]): number => BALANCE.enemyLevel[crests(flags)] ?? 80;
export const seaOpen = (flags: readonly Flag[]): boolean => flags.includes("ship.repaired");
export const gateOpen = (flags: readonly Flag[]): boolean => crests(flags) === KINGDOMS.length;
export const kingdomReady = (flags: readonly Flag[], k: KingdomId): boolean => KINGDOM_DATA[k].gate.some((f) => flags.includes(f));

export function objective(flags: readonly Flag[]): string {
  if (flags.includes("finale.won")) return "The realms are at peace.";
  if (!flags.includes("prologue.briefed")) return "Speak to the Old Shipwright at Dragon's Roost.";
  if (!seaOpen(flags)) return "Defeat the Rogue Drake to repair the Wyrmwing.";
  if (gateOpen(flags)) return "Open the Wyrm-Gate.";
  return `Claim the Royal Crests (${crests(flags)}/4).`;
}
