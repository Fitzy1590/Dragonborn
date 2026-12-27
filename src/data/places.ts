export type Weather = "ember" | "snow" | "mote" | "bubble" | "rain" | "leaf";
export type Scenery = "roost" | "harbor" | "fjords" | "mines" | "reef" | "cathedral" | "tavern";

export interface Place {
  id: string;
  name: string;
  scenery: Scenery;
  top: [string, string, string];
  side: [string, string, string];
  accent: string;
  sun: [string, number, [number, number, number]];
  hemi: [string, string, number];
  fog: [string, number, number];
  points: string;
  liquid: { a: string; b: string; c: string; glow: number };
  weather: Weather;
  weatherColor: string;
  bloom: number;
  grade: [number, number, number];
  rays?: string;
  caustics?: boolean;
  music: "town" | "wild" | "dire";
}

export const PLACES: Record<string, Place> = {
  roost: {
    id: "roost", name: "Dragon's Roost", scenery: "roost", top: ["#5f7a5a", "#6f8a64", "#4f664c"], side: ["#5a5048", "#6b6056", "#463e38"], accent: "#a8c08a",
    sun: ["#ffb566", 3.1, [-13, 9, 5]], hemi: ["#8fa8d0", "#4a3a2c", 1], fog: ["#8a5440", 28, 70], points: "#ffb45a",
    liquid: { a: "#1f4250", b: "#3f7484", c: "#d8f6ff", glow: 0.5 }, weather: "leaf", weatherColor: "#d8a04a", bloom: 0.3, grade: [1.07, 1, 0.92], rays: "#ffcf8a", music: "wild",
  },
  solis: {
    id: "solis", name: "Port Reginald, Solis", scenery: "harbor", top: ["#b98f5e", "#c99f6c", "#a77f52"], side: ["#8a6240", "#9b7049", "#734f35"], accent: "#e2c08a",
    sun: ["#ffb566", 3.3, [-13, 9, 5]], hemi: ["#7f74b8", "#6b4428", 0.95], fog: ["#8a5440", 28, 70], points: "#ffc46a",
    liquid: { a: "#1f5a63", b: "#3c98a0", c: "#ffe9b8", glow: 0.6 }, weather: "mote", weatherColor: "#ffe2a0", bloom: 0.38, grade: [1.08, 1, 0.9], rays: "#ffcf8a", music: "town",
  },
  fjords: {
    id: "fjords", name: "Glacial Iron Fjords", scenery: "fjords", top: ["#b9cbe0", "#cfddec", "#a5bbd6"], side: ["#4d6384", "#5d7698", "#3e5272"], accent: "#e8f2fb",
    sun: ["#a9c4ff", 1.7, [-9, 13, 8]], hemi: ["#5fd6b0", "#2a3c6a", 1], fog: ["#203a5c", 26, 62], points: "#ffa95a",
    liquid: { a: "#173a5e", b: "#3f86b4", c: "#d8f6ff", glow: 0.7 }, weather: "snow", weatherColor: "#eaf6ff", bloom: 0.3, grade: [0.95, 1, 1.06], music: "wild",
  },
  obsidian: {
    id: "obsidian", name: "Obsidian Mines", scenery: "mines", top: ["#3a3444", "#453e52", "#2c2836"], side: ["#2a2430", "#342c3a", "#1e1a26"], accent: "#8a6a90",
    sun: ["#ff9a6a", 1.6, [-8, 12, 7]], hemi: ["#6a4a8a", "#3a1a12", 1.1], fog: ["#2a1420", 24, 58], points: "#ff8a3a",
    liquid: { a: "#7a1a08", b: "#e0520f", c: "#ffd27a", glow: 1.8 }, weather: "ember", weatherColor: "#ff8a3a", bloom: 0.55, grade: [1.06, 0.98, 0.98], music: "dire",
  },
  coral: {
    id: "coral", name: "Sunken Citadel of Coral", scenery: "reef", top: ["#3b6b74", "#4a7d84", "#315c66"], side: ["#234650", "#2d5660", "#1b3843"], accent: "#c98a86",
    sun: ["#8ff0e0", 1.9, [-6, 15, 6]], hemi: ["#3d9ab0", "#2a2350", 1.05], fog: ["#0e3a4c", 22, 54], points: "#ff8f8a",
    liquid: { a: "#0b3346", b: "#1f7f8c", c: "#8ff5e0", glow: 0.9 }, weather: "bubble", weatherColor: "#b8fff0", bloom: 0.5, grade: [0.94, 1.03, 1.03], rays: "#7ff0e0", caustics: true, music: "wild",
  },
  gate: {
    id: "gate", name: "The Wyrm-Gate", scenery: "cathedral", top: ["#453c60", "#514672", "#383050"], side: ["#2c2444", "#372e54", "#221c36"], accent: "#8f6fd6",
    sun: ["#b9a0ff", 1.8, [-6, 14, 8]], hemi: ["#6a4ab0", "#1a1030", 1.15], fog: ["#1c1030", 24, 58], points: "#b96bff",
    liquid: { a: "#1a0f30", b: "#4a2a80", c: "#d8b8ff", glow: 1.2 }, weather: "mote", weatherColor: "#c79aff", bloom: 0.55, grade: [0.98, 0.95, 1.07], music: "dire",
  },
  crypt: {
    id: "crypt", name: "Deep Below", scenery: "cathedral", top: ["#3b5a5c", "#466a6a", "#2d484c"], side: ["#2c3c44", "#374a52", "#1c282e"], accent: "#8cc4bd",
    sun: ["#a0c8ff", 1.5, [-6, 14, 8]], hemi: ["#3d7a8a", "#101820", 1.2], fog: ["#06161c", 24, 58], points: "#ffb45a",
    liquid: { a: "#06202a", b: "#0f4650", c: "#8ff5e0", glow: 1 }, weather: "mote", weatherColor: "#8ff5e0", bloom: 0.45, grade: [0.97, 1.01, 1.04], music: "dire",
  },
  tavern: {
    id: "tavern", name: "The Verdigris Flagon", scenery: "tavern", top: ["#6a432a", "#7a5032", "#543420"], side: ["#4a3424", "#5a402c", "#38261a"], accent: "#c99a64",
    sun: ["#ffb070", 1.1, [-6, 10, 9]], hemi: ["#7a5a60", "#3a2012", 1.1], fog: ["#1a0e0a", 30, 62], points: "#ffac48",
    liquid: { a: "#000000", b: "#000000", c: "#000000", glow: 0 }, weather: "mote", weatherColor: "#ffd090", bloom: 0.45, grade: [1.08, 0.98, 0.9], music: "town",
  },
};

export function place(id: string): Place {
  return PLACES[id] ?? (PLACES["roost"] as Place);
}
