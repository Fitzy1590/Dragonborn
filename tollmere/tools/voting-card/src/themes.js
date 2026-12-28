// The four houses, as switchable themes. Signal colours (HP, active turn, crack) never change between them.
import * as implosion from "pixelfx/fx/explosions/implosion";
import * as manaBurst from "pixelfx/fx/arcane/mana-burst";
import * as earthSpike from "pixelfx/fx/nature/earth-spike";
import * as lightning from "pixelfx/fx/lightning/lightning-strike";

export const CREST = {
  wickering: "M12 1.500c2 2.300 2.600 3.500 2.600 5a2.600 2.600 0 0 1-5.200 0c0-1.500.6-2.700 2.600-5zM10 10.500h4V18h-4zM4.500 18h15l-2 3.500h-11z",
  loomhall: "M2 12C6 6.500 18 6.500 22 12 18 17.500 6 17.500 2 12zM9 10.300v3.400h6v-3.400zM3 3h18v1.800H3zM3 19.200h18V21H3z",
  saltgate: "M3 2.500h3v19H3zM18 2.500h3v19h-3zM7 2.500h10v2H7zM8 6.500h8v6.500H8zM7 15.500c1.700-1.700 3.300 1.700 5 0s3.300 1.700 5 0v2c-1.700 1.700-3.300-1.700-5 0s-3.300-1.700-5 0zM7 19.500c1.700-1.700 3.300 1.700 5 0s3.300 1.700 5 0v2H7z",
  cairnfold: "M4.500 17h15l2 4.500h-19zM7 11.500h10l1.500 4.500h-13zM9 6.500h6l1 4H8zM11 2.500h2.500V5.500H11z",
};
export const THEMES = [
  {
    id: "wickering", name: "Wickering", pair: ["Persimmon", "#E8703A", "Damson", "#2B1A2E"], rec: true, sky: "dusk",
    line: "Keeps the light on for whoever is late. Dusk in the Kettle Court, every sill with a candle on it.",
    type: "Young Serif", hud: "Panels arch like the candle niches in the walls", cost: "Warmest and easiest to read. Orange sits closest to the amber Crack signal, so that signal also carries a label.",
    boss: "The Candle Choir", kind: "choir", shield: "Voice", fx: implosion, hitAt: 0.95, gain: 1.7, spell: "Snuff", school: "Still", party: [0, 2, 5, 3], by: 1, flaw: "Gale",
    house: ["#E8703A", "#2B1A2E"], rival: ["#3FBFAE", "#f2efe4"],
    top: ["#6f6478", "#7e7286", "#5d5366"], side: ["#5d5168", "#6b5e76", "#4b4056"], accent: "#a796a8", roof: ["#4a3a66", "#584776", "#392c52"], stone: ["#857584", "#968593", "#6f606f"], sand: ["#a58a78", "#b89c86", "#8d7466"],
    sun: ["#ffb483", 2.5, [-13, 9, 7]], hemi: ["#8478c0", "#4a3444", 1.15], fog: ["#4a2f4c", 30, 74], points: "#ffb05a",
    liquid: { a: "#2a1c3c", b: "#5d3a5c", c: "#ffc48a", glow: 0.5 }, sea: { a: "#2c2344", b: "#7a4a66", c: "#ffc48a" }, parts: "mote", partColor: "#ffc890", rays: "#ff9a5a", bloom: 0.42, grade: [1.05, 0.99, 0.97],
  },
  {
    id: "loomhall", name: "Loomhall", pair: ["Mulberry", "#C2588A", "Oat", "#EADBC0"], sky: "late morning",
    line: "Plans it, cuts it, sews it, and unpicks it if it is wrong. Clear morning, washing lines full of dyed cloth.",
    type: "Josefin Sans", hud: "Oat linen panels with a running stitch, the only light HUD", cost: "Most distinctive in daylight. A light HUD is brighter at night, so it needs its own night dimming.",
    boss: "The Loom That Kept Going", kind: "loom", shield: "Form", fx: manaBurst, hitAt: 0.85, gain: 1.5, spell: "Knell", school: "Voice", party: [3, 0, 8, 4], by: 1, flaw: "Ember",
    house: ["#C2588A", "#EADBC0"], rival: ["#5a6fa0", "#f2efe4"],
    top: ["#a99b8a", "#b8aa97", "#968878"], side: ["#8d7b70", "#9c8a7c", "#76665e"], accent: "#d9ccb4", roof: ["#8a4a66", "#9a5674", "#743c56"], stone: ["#c0ae98", "#cfbea6", "#a89682"], sand: ["#cdbb94", "#dccba4", "#b7a47e"],
    sun: ["#fff0d8", 3.0, [-9, 14, 9]], hemi: ["#a8bcd8", "#7a6058", 1.15], fog: ["#b7bccb", 34, 88], points: "#ffd8a0",
    liquid: { a: "#4a6480", b: "#7f9cb4", c: "#fdf4e2", glow: 0.4 }, sea: { a: "#3f6280", b: "#7ba0b8", c: "#fdf6e8" }, parts: "leaf", partColor: "#e58ab4", fire: 0.45, lamp: 1.05, bloom: 0.2, grade: [1.0, 0.98, 0.99],
  },
  {
    id: "saltgate", name: "Saltgate", pair: ["Sea-glass", "#3FBFAE", "Brick", "#A4503A"], sky: "storm tide",
    line: "Opens the gate first and asks afterwards. Storm tide, rain across the flags and the sluices running.",
    type: "Barlow Condensed", hud: "Square riveted plates, the most compact layout", cost: "Fits the most on a phone. Teal sits near the cyan active-turn signal, so the active hero is also raised.",
    boss: "The Undertow Organ", kind: "organ", shield: "Still", fx: earthSpike, hitAt: 0.6, gain: 1.4, spell: "Raise the Causeway", school: "Form", party: [6, 1, 4, 9], by: 2, flaw: "Root",
    house: ["#3FBFAE", "#A4503A"], rival: ["#C2588A", "#EADBC0"],
    top: ["#4f6468", "#5c7276", "#415558"], side: ["#7a4638", "#8a5242", "#63382e"], accent: "#86a09c", roof: ["#2f5a5c", "#3a686a", "#254a4c"], stone: ["#8a5040", "#9a5c4a", "#744034"], sand: ["#7f8a78", "#8f9a86", "#6d7868"],
    sun: ["#c4e2e6", 2.0, [-8, 14, 7]], hemi: ["#6f9aa8", "#2c3438", 1.1], fog: ["#33525a", 28, 70], points: "#ffc27a",
    liquid: { a: "#123840", b: "#2f7a7c", c: "#d6f7ee", glow: 0.6 }, sea: { a: "#12363f", b: "#2f7478", c: "#e0f8f0" }, parts: "rain", partColor: "#c6e6ea", bloom: 0.34, grade: [0.96, 1.01, 1.02],
  },
  {
    id: "cairnfold", name: "Cairnfold", pair: ["Lichen", "#BFCB62", "Slate violet", "#3B3552"], sky: "midnight, first snow",
    line: "Remembers it, and will tell you who said it first. Midnight and first snow, with lichen lamps on the walls.",
    type: "Vollkorn", hud: "Stacked slabs, each line of stats on its own stone", cost: "Best contrast at night and the calmest. It is also the darkest world, so paths need lamps.",
    boss: "The Standing Argument", kind: "cairn", shield: "Form", fx: lightning, hitAt: 0.53, gain: 1.1, spell: "Thunder Word", school: "Voice", party: [7, 8, 2, 6], by: 3, flaw: "Frost",
    house: ["#BFCB62", "#3B3552"], rival: ["#E8703A", "#f2efe4"],
    top: ["#5c5a78", "#696788", "#4d4b68"], side: ["#474462", "#53506f", "#393650"], accent: "#aeb0cc", roof: ["#c4c8de", "#d8dcec", "#a8adc8"], stone: ["#5f5c7c", "#6d6a8b", "#4e4b69"], sand: ["#b9bdd8", "#ced2e8", "#a0a4c4"],
    sun: ["#aab8ff", 1.9, [-9, 13, 8]], hemi: ["#6a72b8", "#2e2a48", 1.05], fog: ["#23224a", 28, 70], points: "#e6e88c",
    liquid: { a: "#16173a", b: "#3a4280", c: "#d8e2ff", glow: 0.6 }, sea: { a: "#15183c", b: "#38427c", c: "#dfe6ff" }, parts: "snow", partColor: "#eef0ff", fire: 0.6, lamp: 1.15, bloom: 0.26, grade: [0.98, 1.0, 1.05],
  },
];
