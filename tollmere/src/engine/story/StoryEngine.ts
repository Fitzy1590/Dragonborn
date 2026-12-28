import { TREES, type Flag, type Node } from "../../data/story";

export function node(tree: string, id: string): Node {
  const n = TREES[tree]?.nodes[id];
  if (!n) throw new Error(`Unknown line ${tree}.${id}`);
  return n;
}
/** Leaves a line. `next` is null at the end; a line with choices needs one. */
export function advance(tree: string, id: string, choice?: number): { next: string | null; set: Flag[] } | null {
  const n = node(tree, id);
  if (!n.choices) return { next: n.next ?? null, set: n.set ? [n.set] : [] };
  const c = n.choices[choice ?? -1];
  return c ? { next: c.next, set: [n.set, c.set].filter((f): f is Flag => !!f) } : null;
}
export function objective(flags: readonly Flag[], strays: number): string {
  if (flags.includes("choir.settled")) return "Wickering's bell is whole. Explore, or ring the six mast bells.";
  if (!flags.includes("undercroft.seen")) return "Take the west stair down to the Undercroft.";
  if (strays < 3) return `Befriend ${3 - strays} more ${strays === 2 ? "stray" : "strays"}. The Choir's door opens to three.`;
  return "Face the Candle Choir at the east end of the Undercroft.";
}
