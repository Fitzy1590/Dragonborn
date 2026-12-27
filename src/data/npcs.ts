import type { Flag } from "./story";

export type Kind = "talk" | "boss" | "mob" | "ship" | "forge" | "door" | "chest" | "dungeon";
export interface Npc {
  id: string;
  kind: Kind;
  label: string;
  x: number;
  z: number;
  look?: string;
  tree?: string;
  foes?: string[];
  to?: string;
  need?: Flag[];
  anyOf?: Flag[];
  until?: Flag[];
}

const kingdom = (ruler: string, look: string, tree: string, boss: string, bossName: string, gate: Flag[], crest: Flag): Npc[] => [
  { id: tree, kind: "talk", label: ruler, look, tree, x: 1.5, z: -2.5, until: gate },
  { id: `${tree}-boss`, kind: "boss", label: bossName, foes: [boss], x: 6.5, z: -3.5, anyOf: gate, until: [crest] },
  { id: "forge", kind: "forge", label: "Dragon Forge", look: "merchant", x: 7, z: 2.5 },
  { id: "whelps", kind: "mob", label: "Ashen Whelps", foes: ["whelp", "whelp"], x: -2.5, z: 4.5 },
  { id: "ship", kind: "ship", label: "The Wyrmwing", x: -3.5, z: 0.5 },
];

const chest = (place: string, n: number, x: number, z: number): Npc => ({ id: `${place}-chest${n}`, kind: "chest", label: "Open chest", x, z });
const delve = (x: number, z: number): Npc => ({ id: "delve", kind: "dungeon", label: "The Delve", x, z });

const SETS: Record<string, Npc[]> = {
  roost: [
    { id: "shipwright", kind: "talk", label: "Old Shipwright", look: "shipwright", tree: "prologue", x: 2.5, z: -2 },
    { id: "drake", kind: "boss", label: "Rogue Drake", foes: ["rogue"], x: 6.5, z: -3.5, need: ["prologue.briefed"], until: ["ship.repaired"] },
    { id: "whelps", kind: "mob", label: "Ashen Whelps", foes: ["whelp"], x: -6, z: 3.5 },
    { id: "ship", kind: "ship", label: "The Wyrmwing", x: -7, z: -1, need: ["ship.repaired"] },
    { id: "door", kind: "door", label: "The Verdigris Flagon", to: "tavern", x: 7.5, z: 3 },
  ],
  solis: [...kingdom("King Reginald", "reginald", "solis", "solar", "Solar Emperor Drake", ["solis.purified", "solis.deposed"], "crest.sun")],
  fjords: kingdom("Queen Freya", "freya", "fjords", "glacial", "Glacial Leviathan", ["fjords.thawed"], "crest.frost"),
  obsidian: kingdom("Miner Orsa", "orsa", "obsidian", "magma", "Magma Titan Wyrm", ["obsidian.freed"], "crest.ember"),
  coral: kingdom("Queen Thalassa", "thalassa", "coral", "abyssal", "Abyssal Leviathan", ["coral.cannons"], "crest.tide"),
  gate: [
    { id: "gate", kind: "talk", label: "Wyrm-Gate", look: "shipwright", tree: "finale", x: 1, z: -3, need: ["crest.sun", "crest.frost", "crest.ember", "crest.tide"], until: ["finale.won"] },
    { id: "bahamut", kind: "boss", label: "Void Wyrm-King Bahamut", foes: ["bahamut"], x: 6.5, z: -3, need: ["crest.sun", "crest.frost", "crest.ember", "crest.tide"], until: ["finale.won"] },
    { id: "ship", kind: "ship", label: "The Wyrmwing", x: -4, z: 2 },
  ],
  tavern: [
    { id: "valerie", kind: "talk", label: "Valerie", look: "valerie", tree: "tavern", x: 3, z: -2 },
    { id: "exit", kind: "door", label: "Back to the Roost", to: "roost", x: 0, z: 5.5 },
  ],
};

export const NPC_SETS: Record<string, Npc[]> = Object.fromEntries(
  Object.entries(SETS).map(([id, list]) => [id, id === "tavern" ? list : [...list, chest(id, 1, -9, 5.5), chest(id, 2, 9.5, -3.5), ...(id === "gate" ? [] : [delve(2.5, 5.5)])]]),
);

export const visible = (n: Npc, flags: readonly Flag[]): boolean =>
  (n.need ?? []).every((f) => flags.includes(f)) && (!n.anyOf || n.anyOf.some((f) => flags.includes(f))) && !(n.until ?? []).some((f) => flags.includes(f));
