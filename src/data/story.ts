export type Portrait = "neutral" | "heroic" | "wounded";
export type KingdomId = "solis" | "fjords" | "obsidian" | "coral";
export const KINGDOMS: readonly KingdomId[] = ["solis", "fjords", "obsidian", "coral"];
export type Flag =
  | "prologue.briefed" | "ship.repaired" | "solis.purified" | "solis.deposed" | "fjords.thawed" | "obsidian.freed" | "coral.cannons"
  | "crest.sun" | "crest.frost" | "crest.ember" | "crest.tide" | "finale.won" | "side.bard";

export interface Condition { all?: Flag[]; none?: Flag[]; }
export interface Choice { text: string; next: string | null; set?: Flag[]; if?: Condition; }
export interface Node { speaker: string; portrait?: Portrait; text: string; next?: string | null; set?: Flag[]; codex?: string; choices?: Choice[]; variants?: { if: Condition; text: string }[]; }
export interface Tree { id: string; start: string; nodes: Record<string, Node>; }

export interface Kingdom {
  id: KingdomId;
  name: string;
  ruler: string;
  boss: string;
  crest: Flag;
  goal: string;
  gate: Flag[];
}

export const KINGDOM_DATA: Record<KingdomId, Kingdom> = {
  solis: { id: "solis", name: "Sun-Kingdom of Solis", ruler: "King Reginald", boss: "solar", crest: "crest.sun", goal: "Purify the Solar Spire or depose the King", gate: ["solis.purified", "solis.deposed"] },
  fjords: { id: "fjords", name: "Glacial Iron Fjords", ruler: "Queen Freya", boss: "glacial", crest: "crest.frost", goal: "Thaw the throne's frozen egg", gate: ["fjords.thawed"] },
  obsidian: { id: "obsidian", name: "Volcanic Atoll of Obsidian", ruler: "King Valerius", boss: "magma", crest: "crest.ember", goal: "Free the enslaved miners", gate: ["obsidian.freed"] },
  coral: { id: "coral", name: "Sunken Citadel of Coral", ruler: "Queen Thalassa", boss: "abyssal", crest: "crest.tide", goal: "Upgrade the naval cannons", gate: ["coral.cannons"] },
};

const t = (id: string, nodes: Record<string, Node>, start = "a"): Tree => ({ id, start, nodes });

export const TREES: Record<string, Tree> = Object.fromEntries(
  [
    t("prologue", {
      a: { speaker: "Old Shipwright", text: "The Rogue Drake tore the Wyrmwing's keel. No keel, no open sea.", next: "b", codex: "The Wyrmwing" },
      b: { speaker: "Kaelen", portrait: "heroic", text: "Then we take its bones for timber.", choices: [{ text: "We hunt it now.", next: "c", set: ["prologue.briefed"] }, { text: "What is it guarding?", next: "d" }] },
      d: { speaker: "Old Shipwright", text: "A nest on the roost, and a tooth that crackles like a storm.", next: "b" },
      c: { speaker: "Old Shipwright", portrait: "heroic", text: "It waits on the roost. Come back with all your limbs." },
    }),
    t("solis", {
      a: { speaker: "King Reginald", text: "The Spire burns too bright. My astronomers call it devotion. I call it rent.", next: "b", codex: "The Solar Spire" },
      b: { speaker: "Seraphina", text: "The light is sick. It can be cleansed, or the man feeding it can be removed.", choices: [{ text: "Purify the Spire.", next: "p", set: ["solis.purified"] }, { text: "Depose the King.", next: "q", set: ["solis.deposed"] }] },
      p: { speaker: "King Reginald", portrait: "heroic", text: "Cleanse it, then. Whatever wakes in the light is yours to fight." },
      q: { speaker: "King Reginald", portrait: "wounded", text: "Take the crown. The Emperor Drake will not take your orders either." },
    }),
    t("fjords", {
      a: { speaker: "Queen Freya", portrait: "wounded", text: "The throne holds an egg in ice. My people freeze to keep it asleep.", next: "b", codex: "The Frozen Egg" },
      b: { speaker: "Lyra", text: "Ice is a lock. I can read it, but what hatches may not be kind.", choices: [{ text: "Thaw the egg.", next: "c", set: ["fjords.thawed"] }, { text: "What woke the Leviathan?", next: "d" }] },
      d: { speaker: "Queen Freya", text: "Its mother. Under the fjord, listening.", next: "b" },
      c: { speaker: "Queen Freya", portrait: "heroic", text: "Then stand on the ice with me when she answers." },
    }),
    t("obsidian", {
      a: { speaker: "Miner Orsa", portrait: "wounded", text: "We dig scales for King Valerius until the lamps go out.", next: "b", codex: "The Obsidian Mines" },
      b: { speaker: "Gromm", portrait: "heroic", text: "Chains break easier than basalt.", choices: [{ text: "Free the miners.", next: "c", set: ["obsidian.freed"] }] },
      c: { speaker: "Miner Orsa", portrait: "heroic", text: "The Titan Wyrm sleeps below the shaft. Valerius fed it our ore." },
    }),
    t("coral", {
      a: { speaker: "Queen Thalassa", text: "Your cannons are toys. The Leviathan eats toys.", next: "b", codex: "The Sunken Citadel" },
      b: { speaker: "Zephyr", text: "I can cram coral-glass into those barrels. Probably safely.", choices: [{ text: "Upgrade the cannons.", next: "c", set: ["coral.cannons"] }] },
      c: { speaker: "Queen Thalassa", portrait: "heroic", text: "Sail out. The deep rises when it hears iron." },
    }),
    t("finale", {
      a: { speaker: "Wyrm-Gate", text: "Four crests seat in the stone. The sky goes black around a violet ring.", next: "b", codex: "The Wyrm-Gate" },
      b: {
        speaker: "Bahamut", portrait: "heroic", text: "You saved kingdoms. Now save the sky.",
        variants: [
          { if: { all: ["solis.deposed"] }, text: "You unmade a king. Will you unmake me too, little usurpers?" },
          { if: { all: ["solis.purified"] }, text: "You polished a dead sun. Come, let me put it out again." },
        ],
      },
    }),
    t("ending", {
      a: {
        speaker: "Kaelen", portrait: "heroic", text: "The Wyrm-King falls. The crests go home.",
        variants: [
          { if: { all: ["solis.deposed"] }, text: "Solis crowns a council, and the crests go home." },
          { if: { all: ["solis.purified"] }, text: "Reginald lights the Spire clean, and the crests go home." },
        ],
      },
    }),
    t("tavern", {
      a: { speaker: "Valerie", portrait: "heroic", text: "Sit, eat, argue. Which song do you want?", choices: [{ text: "A marching song.", next: "b", set: ["side.bard"] }, { text: "Nothing tonight.", next: null }] },
      b: { speaker: "Valerie", text: "Then remember the chorus when your shields break.", codex: "The Skald's Chorus" },
    }),
  ].map((x) => [x.id, x]),
);
