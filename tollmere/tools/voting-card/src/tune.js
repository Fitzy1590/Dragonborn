// "The Unrung Bell": plain hunt on five, with the fifth bell missing. Its place in every row is a rest.
const HUNT = ["12345", "21435", "24153", "42513", "45231", "54321", "53412", "35142", "31524", "13254"];
const NOTE = { 1: 440, 2: 392, 3: 349.23, 4: 293.66 }, DRONE = [73.42, 73.42, 65.41, 58.27, 55]; // A G F D over D D C B-flat A
let ctx, timer;
export const playing = () => !!timer;
export function stop() { clearTimeout(timer); timer = 0; const c = ctx; ctx = null; c?.close(); }
export function play(done) {
  ctx = new AudioContext(); const out = ctx.createDynamicsCompressor(), beat = 0.36, t0 = ctx.currentTime + 0.1; out.connect(ctx.destination);
  const voice = (f, t, len, type, g, ratio = 0) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + (ratio ? 0.004 : 0.12)); a.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(a).connect(out); o.start(t); o.stop(t + len + 0.05); };
  const bell = (f, t) => { for (const [r, g, l] of [[0.5, 0.05, 2.4], [1, 0.12, 1.9], [1.19, 0.05, 1.3], [1.5, 0.035, 1], [2, 0.05, 0.8], [2.7, 0.018, 0.4]]) voice(f * r, t, l, r > 1.9 ? "triangle" : "sine", g, r); };
  HUNT.forEach((row, i) => { const t = t0 + i * beat * 6; [...row].forEach((b, k) => { if (b !== "5") bell(NOTE[b], t + k * beat); }); const d = DRONE[(i >> 1) % 5]; voice(d, t, beat * 6.5, "sawtooth", 0.028); voice(d * 1.5, t, beat * 6.5, "triangle", 0.04); });
  timer = setTimeout(() => { stop(); done(); }, (HUNT.length * beat * 6 + 2) * 1000);
}
