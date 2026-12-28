export type Button = "confirm" | "cancel" | "menu" | "alt";
const KEYS: Record<string, Button> = { KeyZ: "confirm", Space: "confirm", Enter: "confirm", KeyX: "cancel", Escape: "cancel", KeyC: "menu", KeyV: "alt" };
const DIRS: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

/** Keyboard, gamepad and touch feed one input state. */
export class Controls {
  private keys = new Set<string>();
  private stick: [number, number] = [0, 0];
  private down = new Set<Button>();
  private padHeld = new Set<number>();
  onButton: (b: Button) => void = () => {};
  onDirection: (x: number, y: number) => void = () => {};

  constructor(joystick: HTMLElement) {
    addEventListener("keydown", (e) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      const d = DIRS[e.code], b = KEYS[e.code];
      if (d) {
        this.keys.add(e.code);
        if (!e.repeat) this.onDirection(...d);
        e.preventDefault();
      }
      // a focused button handles Enter and Space itself
      if (b) this.down.add(b);
      if (b && !e.repeat && !(e.target instanceof HTMLButtonElement && (e.code === "Enter" || e.code === "Space"))) {
        e.preventDefault();
        this.onButton(b);
      }
    });
    addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
      if (KEYS[e.code]) this.down.delete(KEYS[e.code]!);
    });
    addEventListener("blur", () => {
      this.keys.clear();
      this.down.clear();
    });

    const knob = joystick.firstElementChild as HTMLElement;
    let pointer = -1;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      const r = joystick.getBoundingClientRect(), max = r.width / 2;
      const x = e.clientX - r.left - max, y = e.clientY - r.top - max, len = Math.hypot(x, y) || 1, k = Math.min(1, len / max);
      this.stick = len < 8 ? [0, 0] : [(x / len) * k, (y / len) * k];
      knob.style.transform = `translate(${this.stick[0] * max * 0.6}px, ${this.stick[1] * max * 0.6}px)`;
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      pointer = -1;
      this.stick = [0, 0];
      knob.style.transform = "";
    };
    joystick.addEventListener("pointerdown", (e) => {
      pointer = e.pointerId;
      joystick.setPointerCapture(pointer);
      navigator.vibrate?.(15);
      move(e);
    });
    joystick.addEventListener("pointermove", move);
    joystick.addEventListener("pointerup", end);
    joystick.addEventListener("pointercancel", end);
  }

  /** Is a button held right now? Used for climbing and diving. */
  held(b: Button): boolean {
    const pad = navigator.getGamepads?.().find((p) => p), at = ({ confirm: 0, cancel: 1, alt: 2, menu: 9 } as const)[b];
    return this.down.has(b) || (pad?.buttons[at]?.pressed ?? false);
  }
  /** For on-screen buttons that are held. */
  hold(b: Button, on: boolean): void {
    if (on) this.down.add(b);
    else this.down.delete(b);
  }

  /** Current movement vector, length 0..1. */
  axis(): [number, number] {
    let x = this.stick[0], y = this.stick[1];
    for (const k of this.keys) {
      x += DIRS[k]?.[0] ?? 0;
      y += DIRS[k]?.[1] ?? 0;
    }
    const pad = navigator.getGamepads?.().find((p) => p);
    if (pad) {
      if (Math.hypot(pad.axes[0] ?? 0, pad.axes[1] ?? 0) > 0.25) { x += pad.axes[0]!; y += pad.axes[1]!; }
      const down = (i: number) => pad.buttons[i]?.pressed ?? false;
      x += Number(down(15)) - Number(down(14));
      y += Number(down(13)) - Number(down(12));
    }
    const l = Math.hypot(x, y);
    return l > 1 ? [x / l, y / l] : [x, y];
  }

  /** Call once per frame: turns gamepad presses into the same events as keys. */
  poll(): void {
    const pad = navigator.getGamepads?.().find((p) => p);
    if (!pad) return;
    const map: [number, () => void][] = [
      [0, () => this.onButton("confirm")], [1, () => this.onButton("cancel")], [2, () => this.onButton("alt")], [9, () => this.onButton("menu")],
      [12, () => this.onDirection(0, -1)], [13, () => this.onDirection(0, 1)], [14, () => this.onDirection(-1, 0)], [15, () => this.onDirection(1, 0)],
    ];
    for (const [i, fire] of map) {
      const down = pad.buttons[i]?.pressed ?? false;
      if (down && !this.padHeld.has(i)) fire();
      if (down) this.padHeld.add(i);
      else this.padHeld.delete(i);
    }
  }
}
