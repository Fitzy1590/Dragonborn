// The Sand Plate: a brass tray of sand that shows where feet fall. Walkers follow A*-style shortest paths between rooms.
const MAP = [
  "############################################",
  "#........#..........#...........#..........#",
  "#........#..........#...........#..........#",
  "#...................#...........#..........#",
  "#........#..........#......................#",
  "#........#..........####.########..........#",
  "####.#####..........#...........####.#######",
  "#........#..........#...........#..........#",
  "#........####.#######...........#..........#",
  "#........#..............................#..#",
  "#...........................................",
  "#........#..............................#..#",
  "#........####.#######...........#..........#",
  "####.#####..........#...........#..........#",
  "#........#..........########.######.########",
  "#........#..........#...........#..........#",
  "#...................#...........#..........#",
  "#........#......................#..........#",
  "#........#..........#...........#..........#",
  "############################################"];
const W = 44, H = MAP.length, open = (x, y) => MAP[y]?.[x] === ".";
export const ROOMS = [["Dormitories", 4, 2], ["Splinter Bench", 14, 3], ["Lift shop", 26, 2], ["Rector", 37, 3], ["Infirmary", 4, 9], ["Kettle Court", 26, 10], ["Undercroft", 4, 16], ["Brewhouse", 14, 16], ["Broom loft", 26, 17], ["Sluice", 37, 16]];
const WALK = [{ n: "Bram Stott", r: [5, 7, 5, 1], gait: 0.62 }, { n: "Ngaio Pell", r: [2, 5, 9, 1], gait: 0.5 }, { n: "Mina Oke", r: [0, 4, 7, 5], gait: 0.4 }, { n: null, r: [3, 6, 8, 2], gait: 0.85 }, { n: "Suvi Halloran", r: [8, 5, 0, 8], gait: 0.36, peg: 1 }];
function path(a, b) { const k = (x, y) => y * W + x, q = [[a[0], a[1]]], from = new Map([[k(...a), -1]]); while (q.length) { const [x, y] = q.shift(); if (x === b[0] && y === b[1]) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (open(X, Y) && !from.has(k(X, Y))) { from.set(k(X, Y), k(x, y)); q.push([X, Y]); } } } const o = []; let c = k(...b); while (c !== -1 && c != null) { o.unshift([c % W, (c / W) | 0]); c = from.get(c); } return o; }
export function sandPlate(cv, accent) {
  const g = cv.getContext("2d"), base = document.createElement("canvas"), S = 22; cv.width = base.width = W * S; cv.height = base.height = H * S; const b = base.getContext("2d");
  let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  b.fillStyle = "#c99a56"; b.fillRect(0, 0, cv.width, cv.height); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { b.fillStyle = open(x, y) ? "#d8b57c" : "#6f4a2a"; b.fillRect(x * S, y * S, S, S); }
  for (let i = 0; i < 26000; i++) { const x = r() * cv.width, y = r() * cv.height, o = open((x / S) | 0, (y / S) | 0); b.fillStyle = o ? (r() > 0.5 ? "#e8cd9a66" : "#a87c4666") : (r() > 0.6 ? "#8a603866" : "#51331c66"); b.fillRect(x | 0, y | 0, 2, 2); }
  b.font = "500 17px Outfit, sans-serif"; b.textAlign = "center"; b.fillStyle = "#4a2f18"; for (const [n, x, y] of ROOMS) b.fillText(n, (x + 0.5) * S, (y - 0.4) * S);
  const walkers = WALK.map((w) => { let p = []; for (let i = 0; i < w.r.length; i++) { const A = ROOMS[w.r[i]], B = ROOMS[w.r[(i + 1) % w.r.length]]; p = p.concat(path([A[1], A[2]], [B[1], B[2]]).slice(1)); } return { ...w, p, prints: [], at: -1 }; });
  return (t) => {
    g.drawImage(base, 0, 0);
    for (const w of walkers) {
      const step = Math.floor(t / w.gait); while (w.at < step) { w.at = Math.max(w.at + 1, step - 9); const c = w.p[w.at % w.p.length]; w.prints.push([(c[0] + 0.5) * S, (c[1] + 0.5) * S, w.at * w.gait]); if (w.prints.length > 9) w.prints.shift(); }
      for (const [x, y, t0] of w.prints) { const a = Math.max(0, t - t0) / (w.gait * 8); if (a > 1) continue; g.globalAlpha = (1 - a) * 0.85; g.strokeStyle = w.n ? "#3d2512" : "#8a1f2a"; g.lineWidth = 2; for (const k of w.peg ? [1] : [1, 0.55]) { g.beginPath(); g.arc(x, y, 3 + a * 19 * k, 0, 6.283); g.stroke(); } }
      g.globalAlpha = 1; const [x, y] = w.prints.at(-1); g.fillStyle = w.n ? "#2b190c" : "#8a1f2a"; g.beginPath(); g.arc(x, y, 5, 0, 6.283); g.fill();
      const s = w.n ? w.n.split(" ")[0] : "Unknown step"; g.font = "600 17px Outfit, sans-serif"; const L = g.measureText(s).width + 12, X = Math.min(cv.width - L / 2 - 4, Math.max(L / 2 + 4, x)); g.fillStyle = w.n ? "#2b190ce6" : "#8a1f2af0"; g.fillRect(X - L / 2, y - 36, L, 24); g.fillStyle = "#fbeccb"; g.textAlign = "center"; g.fillText(s, X, y - 18);
    }
  };
}
