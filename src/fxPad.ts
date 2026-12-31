// The drawing board of the effects made by this game's own code (ui/fxKit.ts
// bakes and plays them). No Phaser and no DOM here, so a unit test can draw.

/** A stable 0..1 for particle `i`'s trait `k`: the same in every frame and every run. */
export function dice(i: number, k = 0): number {
  let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k + 1, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 0x100000000;
}

/** The colour `t` (0..1) of the way through `ramp`, in whole steps: pixel art keeps to its palette. */
export const rampAt = (ramp: readonly number[], t: number): number =>
  ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(t * ramp.length)))];

/**
 * One frame, `w` x `h` cells, drawn about its anchor: (0, 0) is the cell
 * (`ox`, `oy`), y grows down. Colours are 0xRRGGBB, `a` 0..1. Positions are
 * rounded to cells and what falls outside is dropped.
 */
export class Pad {
  readonly data: Uint8ClampedArray<ArrayBuffer>;

  constructor(
    readonly w: number,
    readonly h: number,
    readonly ox: number,
    readonly oy: number,
  ) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  clear(): void {
    this.data.fill(0);
  }

  private at(x: number, y: number): number {
    const cx = Math.round(x) + this.ox;
    const cy = Math.round(y) + this.oy;
    return cx < 0 || cy < 0 || cx >= this.w || cy >= this.h ? -1 : (cy * this.w + cx) * 4;
  }

  /** Lays a colour over what is there. */
  px(x: number, y: number, color: number, a = 1): void {
    const i = this.at(x, y);
    if (i < 0 || a <= 0) return;
    const d = this.data;
    const under = (d[i + 3] / 255) * (1 - a);
    const out = a + under;
    for (let c = 0; c < 3; c++) d[i + c] = (((color >> (16 - c * 8)) & 255) * a + d[i + c] * under) / out;
    d[i + 3] = out * 255;
  }

  /** Adds light to what is there: brighter where strokes cross. */
  glow(x: number, y: number, color: number, a = 1): void {
    const i = this.at(x, y);
    if (i < 0 || a <= 0) return;
    const d = this.data;
    if (!d[i + 3]) {
      this.px(x, y, color, a);
      return;
    }
    for (let c = 0; c < 3; c++) d[i + c] += ((color >> (16 - c * 8)) & 255) * a;
    d[i + 3] = Math.max(d[i + 3], a * 255);
  }

  erase(x: number, y: number): void {
    const i = this.at(x, y);
    if (i >= 0) this.data.fill(0, i, i + 4);
  }

  line(x0: number, y0: number, x1: number, y1: number, color: number, a = 1): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    let last = "";
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n);
      const y = Math.round(y0 + ((y1 - y0) * i) / n);
      // a cell once: twice over would show in a see-through line
      if (`${x},${y}` !== last) this.px(x, y, color, a);
      last = `${x},${y}`;
    }
  }

  /** A filled ellipse; `ry` left out, a disc. */
  disc(cx: number, cy: number, rx: number, color: number, a = 1, ry = rx): void {
    this.band(cx, cy, rx, ry, 0, color, a);
  }

  /** An ellipse's outline, `wide` cells thick inward. */
  ring(cx: number, cy: number, rx: number, color: number, a = 1, wide = 1, ry = rx): void {
    this.band(cx, cy, rx, ry, wide, color, a);
  }

  private band(cx: number, cy: number, rx: number, ry: number, wide: number, color: number, a: number): void {
    if (rx <= 0 || ry <= 0) return;
    const inside = (x: number, y: number, by: number): boolean =>
      rx - by > 0 && ry - by > 0 && (x / (rx - by)) ** 2 + (y / (ry - by)) ** 2 <= 1;
    for (let y = -Math.ceil(ry); y <= ry; y++)
      for (let x = -Math.ceil(rx); x <= rx; x++) if (inside(x, y, 0) && !(wide && inside(x, y, wide))) this.px(cx + x, cy + y, color, a);
  }
}
