import { dice, type Pad } from "./fxPad";

// The strokes the battle's own effects are drawn with (blowFx.ts), on
// fxPad.ts's board: tapered cuts, crescents, torn stars and sparks, each in
// hard steps of its ramp with a soft last cell at its outline, and no dither.
// No Phaser here, so a unit test can draw.
//
// Every length is in screen px, whatever the cell: a Brush turns it into
// cells, so a sheet is drawn finer or coarser by one number.

/** A shape's colours in steps, the first where the shape says. */
export type Ramp = readonly number[];

const TAU = Math.PI * 2;
const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const step = (ramp: Ramp, v: number): number => ramp[Math.min(ramp.length - 1, Math.floor(clamp(v) * ramp.length))];
/** 0 at both ends, 1 at `belly`. */
const swell = (u: number, belly: number): number =>
  u < belly ? Math.sin(((u / belly) * Math.PI) / 2) : Math.cos((((u - belly) / (1 - belly)) * Math.PI) / 2);

// a smooth 0..1 over the plane, its lumps about a unit across
function lumps(x: number, y: number, seed: number): number {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - ix, y - iy];
  const at = (i: number, j: number): number => dice((ix + i) * 57 + (iy + j) * 131, seed);
  const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
}

/** 0..1 through `t`, quick then slow. */
export const ease = (t: number, n = 3): number => 1 - (1 - clamp(t)) ** n;
/** How far through `from`..`to` the time `t` is, 0..1. */
export const span = (t: number, from: number, to: number): number => clamp((t - from) / (to - from));

export interface Crescent {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** the ellipse turned, in radians */
  turn?: number;
  /** its two ends in radians, clockwise from the right */
  from: number;
  to: number;
  /** its thickness at the belly, inward from the edge */
  wide: number;
  /** where along it (0..1) the belly is */
  belly?: number;
  /** from the edge inward */
  ramp: Ramp;
  a?: number;
  /** how much of its inside is seen through, 0..1 */
  thin?: number;
}

export interface Burst {
  x: number;
  y: number;
  /** its longest tooth, and where the teeth part */
  r: number;
  root: number;
  /** torn open from the middle out to here */
  hole: number;
  points: number;
  /** from the heart out */
  ramp: Ramp;
  seed: number;
  /** the side the long teeth are on, and 0..1 by how much */
  aim?: number;
  lean?: number;
  /** its height to its width */
  flat?: number;
}

export interface Sparks {
  x: number;
  y: number;
  n: number;
  /** thrown within `spread` radians of `aim`, from `from` px out to `reach` more */
  aim: number;
  spread: number;
  reach: number;
  from?: number;
  /** px they have dropped by their end */
  fall?: number;
  wide?: number;
  /** from the first to the last of a spark's life */
  ramp: Ramp;
  seed: number;
}

export class Brush {
  constructor(
    readonly p: Pad,
    readonly cell: number,
  ) {}

  // `ink` for every cell of the box, with its middle in px
  private over(x0: number, y0: number, x1: number, y1: number, ink: (x: number, y: number, cx: number, cy: number) => void): void {
    const { p, cell } = this;
    const left = Math.max(-p.ox, Math.floor(x0 / cell));
    const right = Math.min(p.w - p.ox - 1, Math.ceil(x1 / cell));
    const top = Math.max(-p.oy, Math.floor(y0 / cell));
    const foot = Math.min(p.h - p.oy - 1, Math.ceil(y1 / cell));
    for (let cy = top; cy <= foot; cy++) for (let cx = left; cx <= right; cx++) ink(cx * cell, cy * cell, cx, cy);
  }

  // how much of a cell is on the shape's side of an edge `px` away
  private cover(px: number): number {
    return clamp(px / this.cell + 0.5);
  }

  /** A stroke between two points, `wide` across at its `belly` (0..1 along it) and drawn out to nothing at both ends; its ramp from the middle out. */
  cut(x0: number, y0: number, x1: number, y1: number, wide: number, ramp: Ramp, a = 1, belly = 0.5): void {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const len = Math.hypot(dx, dy);
    if (len < 0.5 || wide <= 0 || a <= 0) return;
    const m = wide / 2 + this.cell;
    this.over(Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m, (x, y, cx, cy) => {
      const off = Math.abs((x - x0) * dy - (y - y0) * dx) / len;
      if (off > m) return;
      const u = ((x - x0) * dx + (y - y0) * dy) / len / len;
      if (u < 0 || u > 1) return;
      const half = (wide / 2) * swell(u, belly);
      const cover = this.cover(half - off);
      if (cover > 0.02) this.p.px(cx, cy, step(ramp, off / Math.max(half, 0.01)), a * cover);
    });
  }

  /** A blade's path: an arc of an ellipse, thick at its belly and drawn out at both ends. */
  crescent(c: Crescent): void {
    const { x, y, rx, ry, from, to, wide, ramp } = c;
    const [turn, belly, a, thin] = [c.turn ?? 0, c.belly ?? 0.5, c.a ?? 1, c.thin ?? 0];
    if (to - from < 0.01 || wide <= 0 || a <= 0) return;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    // the arc's own box, not the whole ellipse's
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i <= 24; i++) {
      const an = from + ((to - from) * i) / 24;
      const [ex, ey] = [Math.cos(an) * rx, Math.sin(an) * ry];
      const [px, py] = [x + ex * cos - ey * sin, y + ex * sin + ey * cos];
      [x0, y0, x1, y1] = [Math.min(x0, px), Math.min(y0, py), Math.max(x1, px), Math.max(y1, py)];
    }
    const m = wide + this.cell * 2;
    const deep = 1 - (wide + this.cell) / Math.min(rx, ry);
    const mid = (from + to) / 2;
    this.over(x0 - m, y0 - m, x1 + m, y1 + m, (px, py, cx, cy) => {
      const ex = ((px - x) * cos + (py - y) * sin) / rx;
      const ey = (-(px - x) * sin + (py - y) * cos) / ry;
      const d = Math.hypot(ex, ey);
      if (d > 1.05 || d < deep || d < 0.05) return;
      let an = Math.atan2(ey, ex);
      if (an < mid - Math.PI) an += TAU;
      else if (an > mid + Math.PI) an -= TAU;
      const u = (an - from) / (to - from);
      if (u < 0 || u > 1) return;
      const w = wide * swell(u, belly);
      const inward = ((1 - d) / d) * Math.hypot(px - x, py - y);
      const cover = this.cover(inward) * this.cover(w - inward);
      if (cover <= 0.02) return;
      const v = clamp(inward / Math.max(w, 0.01));
      this.p.px(cx, cy, step(ramp, v), a * cover * (1 - thin * v));
    });
  }

  /** A ragged star, each tooth its own length, torn open from its middle (`hole`). */
  burst(s: Burst): void {
    const [flat, lean] = [s.flat ?? 1, s.lean ?? 0];
    if (s.r <= 0 || s.hole >= s.r) return;
    // a tooth's length and how near its point, by the angle: once a frame, not once a cell
    const N = 1024;
    const edge = new Float32Array(N);
    const near = new Float32Array(N);
    const slip = dice(0, s.seed + 3);
    for (let k = 0; k < N; k++) {
      const at = (k / N) * s.points + slip;
      const i = Math.floor(at) % s.points;
      const f = at - Math.floor(at);
      const tip = 0.3 + 0.4 * dice(i, s.seed);
      const facing = 0.5 + 0.5 * Math.cos(((i + 0.5 - slip) / s.points) * TAU - (s.aim ?? 0));
      near[k] = f < tip ? f / tip : (1 - f) / (1 - tip);
      edge[k] = s.root + (s.r - s.root) * (0.45 + 0.55 * dice(i, s.seed + 1)) * (1 - lean * (1 - facing)) * near[k] ** 2.2;
    }
    this.over(s.x - s.r, s.y - s.r * flat, s.x + s.r, s.y + s.r * flat, (px, py, cx, cy) => {
      const [dx, dy] = [px - s.x, (py - s.y) / flat];
      const d = Math.hypot(dx, dy);
      if (d > s.r || d < s.hole - this.cell) return;
      const k = Math.floor((Math.atan2(dy, dx) / TAU + 1) * N) % N;
      // the torn side of a tooth comes to a point too
      const inner = s.hole * (1.3 - 0.3 * near[k]);
      const cover = this.cover(edge[k] - d) * (s.hole > 0 ? this.cover(d - inner) : 1);
      // by how deep in the tooth, not how far out: its point keeps the heart's colour
      if (cover > 0.02) this.p.px(cx, cy, step(s.ramp, 1 - clamp((edge[k] - d) / Math.max(6, edge[k] - s.hole) + near[k] * 0.15)), cover);
    });
  }

  /**
   * Smoke or dust: rounds run together into one lumpy body lit from the upper
   * left (`ramp` from its shade to its light), worn away in holes as `worn`
   * goes 0..1, not faded: round and see-through, each puff showed as a bubble.
   */
  cloud(rounds: readonly { x: number; y: number; r: number }[], ramp: Ramp, worn: number, seed: number, a = 1, grain = 9): void {
    const live = rounds.filter((o) => o.r > this.cell);
    if (!live.length || worn >= 1) return;
    // rounds that swell into each other where they meet: 0.2 at a lone one's own edge
    const body = (x: number, y: number): number => {
      let f = 0;
      for (const o of live) f += Math.max(0, 1 - ((x - o.x) ** 2 + (y - o.y) ** 2) / (o.r * o.r * 1.82)) ** 2;
      return f;
    };
    const big = Math.max(...live.map((o) => o.r));
    const reach = (k: "x" | "y", s: number): number => Math.max(...live.map((o) => o[k] * s + o.r * 1.4)) * s;
    this.over(reach("x", -1), reach("y", -1), reach("x", 1), reach("y", 1), (x, y, cx, cy) => {
      const f = body(x, y);
      if (f < 0.04) return;
      const n = 0.65 * lumps(x / grain + 50, y / grain + 50, seed) + 0.35 * lumps((x / grain) * 2.3 + 90, (y / grain) * 2.3 + 90, seed + 1);
      const thick = f - 0.2 + (n - 0.5) * 0.3 - worn * (0.1 + 2.2 * n);
      const cover = this.cover(thick * big * 0.8);
      if (cover <= 0.02) return;
      // a slope toward the light is bright, away from it in shade
      const lit = 0.62 + 0.9 * (f - body(x - big * 0.25, y - big * 0.4)) + (n - 0.5) * 0.5;
      this.p.px(cx, cy, step(ramp, lit), a * cover);
    });
  }

  /** Sparks thrown out, `t` 0..1 through the lot: streaks that shorten as they slow, cool and drop. */
  sparks(s: Sparks, t: number): void {
    for (let i = 0; i < s.n; i++) {
      const age = t / (0.55 + 0.45 * dice(i, s.seed));
      if (age >= 1) continue;
      const an = s.aim + (((i + dice(i, s.seed + 1)) / s.n) * 2 - 1) * s.spread;
      const far = s.reach * (0.45 + 0.55 * dice(i, s.seed + 2));
      const at = (q: number): [number, number] => {
        const d = (s.from ?? 0) + far * ease(q, 2.6);
        return [s.x + Math.cos(an) * d, s.y + Math.sin(an) * d + (s.fall ?? 0) * q * q];
      };
      const [hx, hy] = at(age + 0.06);
      const [tx, ty] = at(Math.max(0, age - 0.2));
      const c = Math.min(s.ramp.length - 1, Math.floor(age * 1.15 * s.ramp.length));
      this.cut(tx, ty, hx, hy, (s.wide ?? 4) * (1 - 0.6 * age), [s.ramp[Math.max(0, c - 1)], s.ramp[c]], Math.min(1, (1 - age) * 4), 0.75);
    }
  }
}
