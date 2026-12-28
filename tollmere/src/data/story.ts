import type { Look } from "./heroes";

export const FLAGS = ["tansy.met", "hob.met", "jory.met", "undercroft.seen", "sands.seen", "flight.flown", "choir.heard", "choir.settled", "candle.kept", "candle.quiet"] as const;
export type Flag = (typeof FLAGS)[number];
export interface Choice { text: string; next: string | null; set?: Flag; }
export interface Node { who: string; text: string; next?: string; set?: Flag; choices?: readonly Choice[]; }
export interface Tree { start(flags: readonly Flag[]): string; nodes: Record<string, Node>; }

/** People who are not in the party. */
export const FOLK: Record<string, { name: string; look: Look }> = {
  tansy: { name: "Tansy Wray", look: { skin: "#c4895e", hair: "#c9c2cc", style: "sweep", body: "#2b1a2e", trim: "#e8703a", legs: "#3a2a40", coat: "#4a2c4c", gem: "#ffb35a" } },
  hob: { name: "Hob Marrable", look: { skin: "#e3b08c", hair: "#8a6a50", style: "flat", hat: "#6a4a3a", body: "#a8683c", trim: "#e8c88a", legs: "#4a4048", apron: "#e6d8bc", wide: 1.8, gem: "#ffd27a", tool: "ladle" } },
  jory: { name: "Jory Pike", look: { skin: "#8d5a3a", hair: "#2a2230", style: "tail", body: "#e8703a", trim: "#fff0dc", legs: "#ded2c6", scarf: "#2b1a2e", gem: "#ffb35a" } },
};
const n = (who: string, text: string, rest: Omit<Node, "who" | "text"> = {}): Node => ({ who, text, ...rest });

export const TREES: Record<string, Tree> = {
  opening: {
    start: () => "a",
    nodes: {
      a: n("tansy", "You are late. Good. This is the house that waits up.", { next: "b" }),
      b: n("tansy", "Tansy Wray, I keep Wickering. Four bells hold the Hush off this coast, and last night ours cracked. The candles under the castle have been going out ever since.", { next: "c" }),
      c: n("tansy", "The strays noticed first. They settle round sounds nobody finished: a kettle, a stair, a snore. Three of them have been sitting by the door since you wrote to say you were coming.", { next: "d", set: "tansy.met" }),
      d: n("tansy", "One of them is going to follow you whatever I say. You may as well choose which."),
    },
  },
  tansy: {
    start: (f) => (f.includes("choir.settled") ? "after" : f.includes("choir.heard") ? "heard" : "a"),
    nodes: {
      a: n("tansy", "The Undercroft stair is on the west side of the yard. Something down there is singing the candles out.", { next: "b" }),
      b: n("tansy", "Take company. That door opens to three strays standing together, and not to one person being brave.", { choices: [{ text: "How do I make friends with a stray?", next: "how" }, { text: "What is the Hush?", next: "hush" }, { text: "I will go now.", next: null }] }),
      how: n("tansy", "Answer its shield until it cracks, then offer it something to eat. A stray listens best while it is startled. Each kind has a favourite.", { next: "how2" }),
      how2: n("tansy", "Voice shatters Form. Form fills Still. Still swallows Voice. Say it on the stairs.", { next: "b" }),
      hush: n("tansy", "It takes names first, then voices, then people. That is what the plaque says.", { next: "hush2" }),
      hush2: n("tansy", "The plaque is newer than the bells. I have never liked that.", { next: "b" }),
      heard: n("tansy", "Seven voices and none of them breathing. They change what they answer to partway through, so listen for it."),
      after: n("tansy", "Our bell is whole and the sills are lit. Three to go. The quay, the marsh and the mill are all asking for you, and all of them can wait until you have slept."),
    },
  },
  hob: {
    start: () => "a",
    nodes: {
      a: n("hob", "This kettle has not gone cold in three hundred years, and it will not start on my shift. Hold out your bag.", { next: "b", set: "hob.met" }),
      b: n("hob", "Pepper biscuits for the ember ones, iced plums for the frost ones, puffed barley for gale, honeycomb for root. Come back when you run short."),
    },
  },
  jory: {
    start: (f) => (f.includes("flight.flown") ? "again" : "a"),
    nodes: {
      a: n("jory", "First time on a broom? The rack is right behind me. Up and down are your own problem. Left and right the wind will help with, whether you like it or not.", { next: "b" }),
      b: n("jory", "There are six bells on the masts out there. Ring all six before you land and the team owes you a kit. The Low Sands are safe to land on, if you do not mind crabs.", { set: "jory.met" }),
      again: n("jory", "Go low past a mast and pull up late. Every bell sounds better from underneath."),
    },
  },
  choir: {
    start: () => "a",
    nodes: {
      a: n("choir", "We sing the late ones home. We have sung for so long. Nobody has come to say that we may stop.", { set: "choir.heard", choices: [{ text: "Then let us hear the end of it.", next: null }] }),
    },
  },
  settled: {
    start: () => "a",
    nodes: {
      a: n("choir", "Seven flames, one breath. We were lit for the people of Sallow Weir, on the night of the water. We were told to sing over the noise they made.", { next: "b" }),
      b: n("choir", "You are holding the last wick. Is it to be kept, or let go?", { choices: [{ text: "Keep it lit. Someone may still be late.", next: "keep", set: "candle.kept" }, { text: "Let it go out. You have done enough.", next: "quiet", set: "candle.quiet" }] }),
      keep: n("tansy", "Wickering's bell rang the moment you said it. I heard it from the yard, and so did everyone who had stopped listening for it.", { set: "choir.settled" }),
      quiet: n("tansy", "It went dark, and then our bell rang on its own. I do not think it was the candles holding it. I think it was the asking.", { set: "choir.settled" }),
    },
  },
};
