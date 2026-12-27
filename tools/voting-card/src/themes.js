// Six directions. The signal colours (HP, active turn, break) never change between them.
import * as frostNova from "pixelfx/fx/ice/frost-nova";
import * as flamePillar from "pixelfx/fx/fire/flame-pillar";
import * as starFall from "pixelfx/fx/arcane/star-fall";
import * as lightning from "pixelfx/fx/lightning/lightning-strike";
import * as smite from "pixelfx/fx/holy/smite";
import * as earthSpike from "pixelfx/fx/nature/earth-spike";

export const THEMES = [
  {
    id: "obsidian", name: "Obsidian Bento", place: "Volcanic Atoll of Obsidian", view: "battle",
    line: "Your brief as written: flat obsidian tiles, sharp numerals, lava as the only warm thing on screen.",
    type: "Outfit with JetBrains Mono", hud: "Bento tiles, always visible", cost: "Lowest risk. Dense stats stay readable on a phone.",
    boss: "Magma Titan Wyrm", fx: frostNova, hitAt: 0.45, gain: 0.75, skill: "Frost Nova", party: [0, 1, 2, 3], by: 1, tag: "ice",
    dragon: { hide: "#4a3340", belly: "#c8602c", wing: "#7a2a24", horn: "#cbb79a", glow: "#ff8a2a", spikes: 1 },
    top: ["#2e2b36", "#3a3643", "#25232d"], side: ["#211e29", "#2d2935", "#19171f"], accent: "#54404a",
    sun: ["#cfd6ff", 2.1, [-9, 13, 10]], hemi: ["#6a74b0", "#5a2412", 1.1], fog: ["#1a1018", 26, 58], points: "#ff7a2a",
    liquid: { a: "#3a0c08", b: "#ff5a14", c: "#ffd76a", glow: 2.1 }, sea: { a: "#151d33", b: "#2b3a63", c: "#ff9a56" },
    parts: "ember", partColor: "#ffb14a", props: "spikes", bloom: 0.62, grade: [1.04, 0.98, 1.0],
  },
  {
    id: "rime", name: "Rimeglass", place: "Glacial Iron Fjords", view: "battle",
    line: "Cut-corner panels like split ice, under a green aurora and falling snow.",
    type: "Chakra Petch with JetBrains Mono", hud: "Angled shards at the edges", cost: "Bright snow lowers HUD contrast, so panels must stay opaque.",
    boss: "Glacial Leviathan", fx: flamePillar, hitAt: 0.6, gain: 1.1, skill: "Flame Pillar", party: [0, 11, 12, 7], by: 0, tag: "fire",
    dragon: { hide: "#5b86b4", belly: "#d9ecf5", wing: "#3f63a0", horn: "#eaf6ff", eye: "#ff8c5a", fins: 1 },
    top: ["#b9cbe0", "#cfddec", "#a5bbd6"], side: ["#4d6384", "#5d7698", "#3e5272"], accent: "#e8f2fb",
    sun: ["#a9c4ff", 1.7, [-9, 13, 8]], hemi: ["#5fd6b0", "#2a3c6a", 1.0], fog: ["#203a5c", 26, 62], points: "#ffa95a",
    liquid: { a: "#173a5e", b: "#3f86b4", c: "#d8f6ff", glow: 0.7 }, sea: { a: "#12324f", b: "#2f6c94", c: "#dff6ff" },
    parts: "snow", partColor: "#eaf6ff", props: "pines", bloom: 0.3, grade: [0.95, 1.0, 1.06],
  },
  {
    id: "gilded", name: "Gilded Reliquary", place: "Sun-Kingdom of Solis", view: "battle",
    line: "Late sun on sandstone, long shadows, and bronze frames like the edge of an icon painting.",
    type: "Marcellus with Outfit", hud: "Bronze frame along the base", cost: "Warmest and most classic JRPG. Ornament takes the most HUD space.",
    boss: "Solar Emperor Drake", fx: starFall, hitAt: 0.45, gain: 1.7, skill: "Star Fall", party: [9, 14, 2, 4], by: 1, tag: "staff",
    dragon: { hide: "#a8662a", belly: "#f1d79a", wing: "#a83a2c", horn: "#fff0c4", eye: "#7ff0ff", spikes: 1 },
    top: ["#b98f5e", "#c99f6c", "#a77f52"], side: ["#8a6240", "#9b7049", "#734f35"], accent: "#e2c08a",
    sun: ["#ffb566", 3.3, [-13, 9, 5]], hemi: ["#7f74b8", "#6b4428", 0.95], fog: ["#8a5440", 28, 70], points: "#ffc46a",
    liquid: { a: "#1f5a63", b: "#3c98a0", c: "#ffe9b8", glow: 0.6 }, sea: { a: "#1c4c62", b: "#3b8b98", c: "#ffdf9a" },
    parts: "mote", partColor: "#ffe2a0", props: "columns", rays: "#ffcf8a", bloom: 0.36, grade: [1.07, 1.0, 0.92],
  },
  {
    id: "tide", name: "Tidewrought", place: "Sunken Citadel of Coral", view: "battle", rec: true,
    line: "The drowned city: moving caustics, glowing coral, and rounded verdigris panels.",
    type: "Rajdhani with JetBrains Mono", hud: "Soft capsules, low on screen", cost: "Most atmospheric. Caustics cost a little extra on the GPU.",
    boss: "Abyssal Leviathan", fx: lightning, hitAt: 0.53, gain: 1, skill: "Lightning Strike", party: [5, 8, 10, 13], by: 0, tag: "lightning",
    dragon: { hide: "#2b6a78", belly: "#a8e0c8", wing: "#7a3f8c", horn: "#ffc7b0", glow: "#54f0d0", eye: "#ffef9a", fins: 1 },
    top: ["#3b6b74", "#4a7d84", "#315c66"], side: ["#234650", "#2d5660", "#1b3843"], accent: "#c98a86",
    sun: ["#8ff0e0", 1.9, [-6, 15, 6]], hemi: ["#3d9ab0", "#2a2350", 1.05], fog: ["#0e3a4c", 22, 54], points: "#ff8f8a",
    liquid: { a: "#0b3346", b: "#1f7f8c", c: "#8ff5e0", glow: 0.9 }, sea: { a: "#0a3a46", b: "#17808a", c: "#9ff7e2" },
    parts: "bubble", partColor: "#b8fff0", props: "coral", rays: "#7ff0e0", caustics: 1, bloom: 0.5, grade: [0.94, 1.03, 1.03],
  },
  {
    id: "storm", name: "Stormglass", place: "The open sea", view: "sea",
    line: "Steel water, driving rain, and a HUD of hairlines that stays out of the weather.",
    type: "Outfit, light, with JetBrains Mono", hud: "No panels, type on the scene", cost: "Shows the most world. Text needs a shadow to stay legible.",
    boss: "Rogue Drake", fx: smite, hitAt: 0.6, gain: 1.3, skill: "Holy Smite", party: [4, 2, 3, 0], by: 1, tag: "staff",
    dragon: { hide: "#59606e", belly: "#b9bcc0", wing: "#3b4356", horn: "#e9e4d6", eye: "#ffd23f", spikes: 1 },
    top: ["#4a525c", "#565f69", "#3e454f"], side: ["#30363f", "#3a414b", "#262b33"], accent: "#7c8791",
    sun: ["#c3d2e6", 1.9, [-8, 14, 7]], hemi: ["#7d8fa8", "#23303a", 1.0], fog: ["#2a3743", 24, 56], points: "#ffd27a",
    liquid: { a: "#1b2b36", b: "#3f5a68", c: "#dcecf2", glow: 0.5 }, sea: { a: "#172731", b: "#3a5663", c: "#e4f1f5" },
    parts: "rain", partColor: "#c6dcea", props: "wreck", bloom: 0.3, grade: [0.97, 1.0, 1.03],
  },
  {
    id: "codex", name: "Inked Codex", place: "Dragon's Roost", view: "battle",
    line: "Sixteen inks and an ordered dither: the whole world drawn like a printed bestiary.",
    type: "Grenze Gotisch with Spectral", hud: "Vellum strips and rules", cost: "Most distinctive, least HD. Colour coding has only 16 inks to work with.",
    boss: "Rogue Drake", fx: earthSpike, hitAt: 0.4, gain: 1.4, skill: "Earth Spike", party: [7, 6, 11, 0], by: 0, tag: "staff",
    dragon: { hide: "#7a4a34", belly: "#e0c48a", wing: "#8f2f2a", horn: "#f2e4bc", eye: "#ffe27a", spikes: 1 },
    top: ["#6f7a48", "#7f8a52", "#5f6a40"], side: ["#6a5440", "#7a624a", "#574534"], accent: "#a8a060",
    sun: ["#ffe0a8", 2.7, [-10, 12, 8]], hemi: ["#8a90a8", "#4a3a2c", 1.0], fog: ["#4a4038", 28, 66], points: "#ffb45a",
    liquid: { a: "#2c4250", b: "#54788a", c: "#f2e4bc", glow: 0.4 }, sea: { a: "#23404e", b: "#4c7484", c: "#f2e4bc" },
    parts: "leaf", partColor: "#d8a04a", props: "pines", bloom: 0.12, grade: [1.03, 1.0, 0.95],
    palette: ["#16121a", "#2c2430", "#4a3432", "#6e4434", "#95603c", "#bd8a4e", "#dcb878", "#f2e4bc", "#8f2f2a", "#c4553a", "#3a4a34", "#61733f", "#97a058", "#23404e", "#4c7484", "#8fb0ae"],
  },
];
