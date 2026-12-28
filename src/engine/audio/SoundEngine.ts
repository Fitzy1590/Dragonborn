export type Sfx = "slash" | "fire" | "ice" | "bolt" | "holy" | "growl" | "hit" | "break" | "ui" | "heal" | "cannon" | "fanfare";
export type Theme = "town" | "wild" | "dire" | "battle" | "sea";

const TUNES: Record<Theme, { bpm: number; wave: OscillatorType; notes: number[] }> = {
  town: { bpm: 96, wave: "triangle", notes: [62, 66, 69, 74, 71, 69, 66, 69, 67, 71, 74, 71, 69, 66, 64, 66] },
  wild: { bpm: 84, wave: "triangle", notes: [57, 60, 64, 67, 65, 64, 60, 62, 55, 59, 62, 65, 64, 62, 59, 57] },
  dire: { bpm: 70, wave: "sawtooth", notes: [45, 48, 51, 48, 45, 44, 45, 52, 51, 48, 44, 41, 43, 44, 45, 45] },
  battle: { bpm: 144, wave: "square", notes: [57, 57, 64, 60, 62, 64, 65, 64, 62, 62, 69, 65, 64, 62, 60, 59] },
  sea: { bpm: 90, wave: "triangle", notes: [55, 62, 67, 71, 69, 67, 62, 64, 57, 64, 69, 72, 71, 69, 66, 62] },
};
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** All sound is synthesised. Nothing starts before a user gesture, and hiding the tab suspends it. */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private noise!: AudioBuffer;
  private theme: Theme = "wild";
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

  music(theme: Theme): void {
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
      this.tone(t.wave, hz(n), hz(n), len * 0.9, 0.35, this.musicBus, this.at);
      if (this.beat % 4 === 0) this.tone("triangle", hz(n - 24), hz(n - 24), len * 3.6, 0.8, this.musicBus, this.at);
      if (this.theme === "battle" && this.beat % 2 === 0) this.burst(90, 0.08, 0.6, this.musicBus, this.at);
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
    if (this.live > 32) return;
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

  private burst(freq: number, dur: number, vol: number, bus: AudioNode, when: number, sweep = 1): void {
    const ctx = this.ctx!;
    if (this.live > 32) return;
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
      case "break": this.burst(5000, 0.5, 1, b, t, 0.1); this.tone("square", hz(84), hz(48), 0.4, 0.4, b, t); break;
      case "ui": this.tone("square", hz(81), hz(81), 0.05, 0.2, b, t); break;
      case "heal": [69, 73, 76].forEach((n, i) => this.tone("triangle", hz(n), hz(n), 0.25, 0.3, b, t + i * 0.08)); break;
      case "cannon": this.burst(180, 0.6, 2, b, t, 0.2); this.tone("sine", 100, 30, 0.5, 0.9, b, t); break;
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
  if (/fire|flame|meteor|explosion|dark/.test(fx)) return "fire";
  if (/ice|frost|blizzard|water|wave/.test(fx)) return "ice";
  if (/lightning|zap|arcane|mana/.test(fx)) return "bolt";
  if (/holy|heal|resurrection|sunburst/.test(fx)) return "holy";
  return "slash";
}
