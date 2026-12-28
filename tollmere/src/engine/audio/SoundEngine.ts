export type Sfx = "slash" | "fire" | "ice" | "bolt" | "holy" | "growl" | "hit" | "crack" | "ui" | "heal" | "bell" | "fanfare" | "evolve";
export type Tune = "court" | "undercroft" | "air" | "duel" | "choir";

/** "The Unrung Bell": plain hunt on five. The fifth bell is always a rest (0). */
const HUNT = ["12345", "21435", "24153", "42513", "45231", "54321", "53412", "35142", "31524", "13254"];
const BELLS: Record<string, number> = { 1: 69, 2: 67, 3: 65, 4: 62, 5: 0 };
const ROWS = HUNT.flatMap((row) => [...[...row].map((b) => BELLS[b]!), 0]);
const TUNES: Record<Tune, { bpm: number; wave: OscillatorType; notes: number[]; drone: number[]; bell?: boolean; pulse?: boolean }> = {
  court: { bpm: 84, wave: "sine", notes: ROWS, drone: [38, 38, 36, 34, 33], bell: true },
  undercroft: { bpm: 58, wave: "sine", notes: ROWS.map((n) => n && n - 12), drone: [26, 26, 25, 22, 21], bell: true },
  air: { bpm: 126, wave: "triangle", notes: ROWS.map((n) => n && n + 5), drone: [43, 43, 41, 39, 38] },
  duel: { bpm: 150, wave: "triangle", notes: [62, 0, 62, 65, 67, 0, 65, 62, 69, 0, 67, 65, 67, 65, 62, 0], drone: [38, 34, 36, 33], pulse: true },
  choir: { bpm: 132, wave: "sawtooth", notes: [62, 0, 0, 61, 62, 0, 65, 0, 69, 0, 0, 68, 69, 0, 65, 0], drone: [26, 25, 29, 28], pulse: true },
};
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** All sound is synthesised. Nothing starts before a user gesture, and hiding the tab suspends it. */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private noise!: AudioBuffer;
  private theme: Tune = "court";
  private beat = 0;
  private at = 0;
  private live = 0;
  private timer = 0;
  muted = false;

  get voices(): number {
    return this.live;
  }

  unlock(): void {
    if (this.ctx) {
      if (!document.hidden) void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    this.ctx = ctx;
    const limiter = ctx.createDynamicsCompressor();
    limiter.connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.musicBus = ctx.createGain();
    this.sfxBus.gain.value = 0.5;
    this.musicBus.gain.value = 0.14;
    this.sfxBus.connect(limiter);
    this.musicBus.connect(limiter);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; // cosmetic noise, not gameplay
    this.at = ctx.currentTime;
    this.timer = window.setInterval(() => this.schedule(), 100);
    document.addEventListener("visibilitychange", () => void (document.hidden ? ctx.suspend() : ctx.resume()));
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (!this.ctx) return;
    this.sfxBus.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.02);
    this.musicBus.gain.setTargetAtTime(m ? 0 : 0.14, this.ctx.currentTime, 0.02);
  }

  music(theme: Tune): void {
    if (theme !== this.theme) {
      this.theme = theme;
      this.beat = 0;
    }
  }

  private schedule(): void {
    const ctx = this.ctx!;
    if (ctx.state !== "running") return;
    const t = TUNES[this.theme], len = 60 / t.bpm / 2;
    if (this.at < ctx.currentTime) this.at = ctx.currentTime;
    while (this.at < ctx.currentTime + 0.3) {
      const n = t.notes[this.beat % t.notes.length]!;
      if (n && t.bell) this.ring(n, 0.5, this.musicBus, this.at);
      else if (n) this.tone(t.wave, hz(n), hz(n), len * 0.9, t.wave === "sawtooth" ? 0.16 : 0.4, this.musicBus, this.at);
      if (this.beat % 6 === 0 && !t.pulse) this.tone("triangle", hz(t.drone[(this.beat / 12 | 0) % 5]!), hz(t.drone[(this.beat / 12 | 0) % 5]!), len * 6.4, 0.7, this.musicBus, this.at);
      if (t.pulse && this.beat % 2 === 0) { const d = hz(t.drone[(this.beat >> 3) % 4]!); this.tone("triangle", d, d, len * 1.6, 0.8, this.musicBus, this.at); }
      if (t.pulse && this.beat % 4 === 2) this.burst(1800, 0.05, 0.5, this.musicBus, this.at);
      this.at += len;
      this.beat++;
    }
  }

  private track(node: AudioScheduledSourceNode, ...chain: AudioNode[]): void {
    this.live++;
    node.onended = () => {
      this.live--;
      node.disconnect();
      chain.forEach((c) => c.disconnect());
    };
  }

  private tone(type: OscillatorType, from: number, to: number, dur: number, vol: number, bus: AudioNode, when: number): void {
    const ctx = this.ctx!;
    if (this.live > 48) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, when);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, to), when + dur);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(vol, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g).connect(bus);
    this.track(o, g);
    o.start(when);
    o.stop(when + dur + 0.02);
  }

  /** Struck bronze: a hum an octave down, the strike note, and three uneven partials. */
  private ring(midi: number, vol: number, bus: AudioNode, when: number): void {
    for (const [r, v, d] of [[0.5, 0.4, 2], [1, 1, 1.6], [1.19, 0.4, 1], [2, 0.35, 0.6], [2.7, 0.14, 0.3]] as const) this.tone("sine", hz(midi) * r, hz(midi) * r, d, vol * v, bus, when);
  }
  /** Each stray has its own two-note call, lower as it grows. */
  call(line: string, stage: number): void {
    if (!this.ctx || this.muted) return;
    const at = this.ctx.currentTime, k = [...line].reduce((n, c) => n + c.charCodeAt(0), 0), base = 74 + (k % 9) - stage * 6, up = k % 2 ? 5 : -4;
    this.tone(k % 3 ? "triangle" : "square", hz(base), hz(base + up), 0.14, 0.35, this.sfxBus, at);
    this.tone("triangle", hz(base + up), hz(base + up * 1.6), 0.22, 0.35, this.sfxBus, at + 0.16);
  }

  private burst(freq: number, dur: number, vol: number, bus: AudioNode, when: number, sweep = 1): void {
    const ctx = this.ctx!;
    if (this.live > 48) return;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.noise;
    f.type = "bandpass";
    f.frequency.setValueAtTime(freq, when);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, freq * sweep), when + dur);
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    s.connect(f).connect(g).connect(bus);
    this.track(s, f, g);
    s.start(when);
    s.stop(when + dur);
  }

  play(name: Sfx): void {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime, b = this.sfxBus;
    switch (name) {
      case "slash": this.burst(3000, 0.18, 1, b, t, 0.2); break;
      case "fire": this.burst(400, 0.7, 1, b, t, 4); this.tone("sawtooth", 90, 50, 0.6, 0.3, b, t); break;
      case "ice": [88, 93, 100].forEach((n, i) => this.tone("triangle", hz(n), hz(n), 0.3, 0.3, b, t + i * 0.05)); break;
      case "bolt": this.burst(6000, 0.25, 1, b, t, 0.05); this.tone("square", 900, 60, 0.3, 0.3, b, t); break;
      case "holy": [72, 76, 79, 84].forEach((n, i) => this.tone("sine", hz(n), hz(n), 0.6, 0.35, b, t + i * 0.07)); break;
      case "growl": this.tone("sawtooth", 130, 40, 0.9, 0.7, b, t); this.burst(200, 0.8, 0.8, b, t, 0.5); break;
      case "hit": this.burst(900, 0.12, 1.2, b, t, 0.3); this.tone("square", 160, 60, 0.12, 0.4, b, t); break;
      case "crack": this.burst(5000, 0.5, 1, b, t, 0.1); this.ring(74, 0.7, b, t); break;
      case "ui": this.tone("square", hz(81), hz(81), 0.05, 0.2, b, t); break;
      case "heal": [69, 73, 76].forEach((n, i) => this.tone("triangle", hz(n), hz(n), 0.25, 0.3, b, t + i * 0.08)); break;
      case "bell": this.ring(69, 1, b, t); break;
      case "evolve": [62, 65, 67, 69, 74, 77].forEach((n, i) => this.ring(n, 0.5, b, t + i * 0.16)); break;
      case "fanfare": [67, 71, 74, 79].forEach((n, i) => this.tone("square", hz(n), hz(n), i === 3 ? 0.6 : 0.14, 0.3, b, t + i * 0.13)); break;
    }
  }

  dispose(): void {
    clearInterval(this.timer);
    void this.ctx?.close();
    this.ctx = null;
  }
}

export function sfxFor(fx: string): Sfx {
  if (/bloom|quilt|haste/.test(fx)) return "heal";
  if (/fire|flame|meteor|explosion|dark/.test(fx)) return "fire";
  if (/ice|frost|blizzard|water|wave/.test(fx)) return "ice";
  if (/lightning|zap|arcane|mana|hit-flash|spark/.test(fx)) return "bolt";
  if (/holy|heal|resurrection|sunburst/.test(fx)) return "holy";
  return "slash";
}
