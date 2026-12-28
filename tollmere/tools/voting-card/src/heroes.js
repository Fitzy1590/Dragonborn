// The ten playable heroes. Names and combat identity match SPEC.md, section 4.
const K = { umber: "#6b4230", brown: "#8d5a3a", tan: "#c4895e", fair: "#e3b08c", pale: "#e6c9b6", brass: "#c08a3c" };
export const HEROES = [
  { id: "odalys", name: "Odalys Fenn", role: "Bell-founder's apprentice", start: "Voice", flaw: "Ember", skin: K.tan, hair: "#2a2230", style: "crop", body: "#7c4a34", trim: "#d8b48a", legs: "#38323c", apron: "#4a3428", gem: "#ffb35a", tool: "hammer" },
  { id: "ibi", name: "Ibi Tarrow", role: "Marsh guide", start: "Form", flaw: "Root", skin: K.umber, hair: "#1f1a22", style: "brim", hat: "#b7a35a", body: "#c98f2e", trim: "#f0d58a", legs: "#3f5148", coat: "#c98f2e", gem: "#b7e07a", stilts: 1 },
  { id: "mina", name: "Mina Oke", role: "Signs her spells", start: "Still", flaw: "Frost", skin: K.brown, hair: "#3b2a3e", style: "puffs", body: "#5a6fa0", trim: "#e9e2d2", legs: "#2b3550", coat: "#46588a", gem: "#cfe6ff", hands: 1 },
  { id: "casimir", name: "Casimir Dray", role: "Runaway tailor", start: "Form", flaw: "Gale", skin: K.pale, hair: "#8a8f9e", style: "sweep", body: "#8d3f63", trim: "#f2e3c6", legs: "#4a3a52", scarf: "#e0b04a", gem: "#ff9ac2" },
  { id: "ngaio", name: "Ngaio Pell", role: "Lift engineer, faculty", start: "Form", flaw: "Root", skin: K.umber, hair: "#9a97a2", style: "locs", body: "#4d6a6e", trim: "#e08a4a", legs: "#33403f", apron: "#6a5136", wide: 0.8, gem: "#ffb35a", tool: "wrench" },
  { id: "bram", name: "Bram Stott", role: "Castle cook", start: "Voice", flaw: "Ember", skin: K.fair, hair: "#b98a5a", style: "kerchief", hat: "#d9604a", body: "#e9e1d0", trim: "#d9604a", legs: "#5a5560", apron: "#f4eee0", wide: 2.6, gem: "#ffd27a", tool: "ladle" },
  { id: "suvi", name: "Suvi Halloran", role: "Steeplering captain", start: "Voice", flaw: "Gale", skin: K.fair, hair: "#d8c9a4", style: "tail", body: "#2f8f86", trim: "#f2efe4", legs: "#e2ded2", scarf: "#e2694a", peg: 1, gem: "#9ff0e4" },
  { id: "emeric", name: "Emeric Lowe", role: "Debt clerk", start: "Still", flaw: "Frost", skin: K.tan, hair: "#4a3a30", style: "flat", hat: "#5b5a48", body: "#6d6b52", trim: "#c9bf8a", legs: "#3b3a34", coat: "#545340", gem: "#e8e29a", tool: "ledger" },
  { id: "pia", name: "Pia Achterberg", role: "Beekeeper", start: "Voice", flaw: "Root", skin: K.pale, hair: "#6a4a34", style: "veil", hat: "#efe3c0", body: "#efe6cf", trim: "#d79a2e", legs: "#c9bd9e", gem: "#ffc93a", bees: 1 },
  { id: "vesper", name: "Vesper Nine", role: "Weathervane off the roof", start: "Still", flaw: "Gale", skin: K.brass, hair: "#5fa08c", style: "vane", body: "#5f9a86", trim: "#d6a04a", legs: "#7a5a30", metal: 1, gem: "#8ff5d0" },
];
