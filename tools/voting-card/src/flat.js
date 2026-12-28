// Option B: the flat 2D alternative, drawn the way a plain Canvas top-down RPG would be.
export function drawOptionB(cv, HEROES, heroSprite) {
  cv.width = 480; cv.height = 270;
  const g = cv.getContext("2d"), T = 16; let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const tile = (x, y, a, b) => { g.fillStyle = a; g.fillRect(x * T, y * T, T, T); g.fillStyle = b; for (let i = 0; i < 4; i++) g.fillRect(x * T + ((r() * 14) | 0), y * T + ((r() * 14) | 0), 2, 1); };
  for (let y = 0; y < 17; y++) for (let x = 0; x < 30; x++) { const path = Math.abs(y - 9 - Math.sin(x * 0.4) * 1.2) < 1.6 || (Math.abs(x - 9) < 1.2 && y < 9), pond = Math.hypot(x - 24, (y - 3) * 1.5) < 4; pond ? tile(x, y, "#3f7fae", "#7db6d8") : path ? tile(x, y, "#c9a56c", "#b38d57") : tile(x, y, "#5c9a4a", "#4b863c"); }
  const tree = (x, y) => { g.fillStyle = "#6b4a2c"; g.fillRect(x * T + 6, y * T + 12, 5, 8); g.fillStyle = "#2f6a34"; g.fillRect(x * T - 2, y * T - 8, 20, 20); g.fillStyle = "#4a8f45"; g.fillRect(x * T, y * T - 8, 14, 9); };
  const house = (x, y, c) => { g.fillStyle = "#dccba4"; g.fillRect(x * T, y * T, 64, 32); g.fillStyle = c; g.fillRect(x * T - 4, y * T - 24, 72, 28); g.fillStyle = "#0003"; for (let i = 0; i < 4; i++) g.fillRect(x * T - 4, y * T - 20 + i * 7, 72, 1); g.fillStyle = "#5a3b24"; g.fillRect(x * T + 26, y * T + 12, 12, 20); g.fillStyle = "#7db6d8"; g.fillRect(x * T + 8, y * T + 10, 10, 9); g.fillRect(x * T + 46, y * T + 10, 10, 9); };
  house(3, 4, "#a8483a"); house(12, 4, "#4a6a9a");
  for (const [x, y] of [[1, 2], [19, 1], [18, 6], [27, 7], [1, 13], [5, 14], [13, 14], [20, 14], [25, 13], [28, 15], [28, 1]]) tree(x, y);
  [0, 1, 2, 3].forEach((i) => g.drawImage(heroSprite(HEROES[i]).color, 176 - i * 34, 118 + (i % 2) * 8, 42, 45));
}
