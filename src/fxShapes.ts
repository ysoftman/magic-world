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

/** A smooth 0..1 over the plane, its lumps about a unit across; the same again every `wrap` along x, so a loop may scroll it by that. */
export function lumps(x: number, y: number, seed: number, wrap = 4096): number {
  // no arrays here: a flame asks this for every cell of its box, three times
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const l = (((ix % wrap) + wrap) % wrap) * 57;
  const r = ((((ix + 1) % wrap) + wrap) % wrap) * 57;
  const j = iy * 131;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const top = dice(l + j, seed) * (1 - u) + dice(r + j, seed) * u;
  const foot = dice(l + j + 131, seed) * (1 - u) + dice(r + j + 131, seed) * u;
  return top * (1 - v) + foot * v;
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

/** A lump of smoke or fire. */
export interface Round {
  x: number;
  y: number;
  r: number;
}

/** A jagged stroke, `wide` at its first point and run out to nothing at its last. */
export interface Bolt {
  at: readonly (readonly [number, number])[];
  wide: number;
}

/** A bolt between two points, thrown off the straight line by up to `rough` px at each bend, `bend` px apart. */
export function jagged(x0: number, y0: number, x1: number, y1: number, wide: number, rough: number, seed: number, bend = 17): Bolt {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const len = Math.hypot(dx, dy) || 1;
  const n = Math.max(2, Math.round(len / bend));
  const at = Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const u = i === 0 || i === n ? i / n : (i + (dice(i, seed + 1) - 0.5) * 0.5) / n;
    // from side to side, never two bends the same way: a bolt, not a river
    const off = i === 0 || i === n ? 0 : (i % 2 ? 1 : -1) * rough * (0.35 + 0.65 * dice(i, seed));
    return [x0 + dx * u - (dy / len) * off, y0 + dy * u + (dx / len) * off];
  });
  return { at, wide };
}

// rounds that swell into each other where they meet: 0.2 at a lone one's own
// edge. Read a row at a time, so the rounds a row misses are left out of it
const mass = (live: readonly Round[]): ((x: number, y: number) => number) => {
  let row = Number.NaN;
  let on: { x: number; dy: number; k: number }[] = [];
  return (x, y) => {
    if (y !== row) {
      row = y;
      on = live.map((o) => ({ x: o.x, dy: (y - o.y) ** 2, k: o.r * o.r * 1.82 })).filter((o) => o.dy < o.k);
    }
    let f = 0;
    for (const o of on) {
      const d = 1 - ((x - o.x) ** 2 + o.dy) / o.k;
      if (d > 0) f += d * d;
    }
    return f;
  };
};
const edgeOf = (live: readonly Round[], k: "x" | "y", s: number): number => Math.max(...live.map((o) => o[k] * s + o.r * 1.4)) * s;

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

  // something soft read at every other cell of the board and run straight
  // between: rounds and noise are what a flame's frame costs, and neither
  // turns within a cell or two
  private smooth(soft: (x: number, y: number) => number): (cx: number, cy: number) => number {
    const { p, cell } = this;
    const row = (p.w >> 1) + 2;
    const read = new Float32Array(row * ((p.h >> 1) + 2)).fill(-1);
    const at = (i: number, j: number): number => {
      const k = j * row + i;
      if (read[k] < 0) read[k] = soft((i * 2 - p.ox) * cell, (j * 2 - p.oy) * cell);
      return read[k];
    };
    return (cx, cy) => {
      const [bx, by] = [cx + p.ox, cy + p.oy];
      const [i, j] = [bx >> 1, by >> 1];
      const [u, v] = [bx & 1, by & 1];
      if (!u && !v) return at(i, j);
      return (at(i, j) + at(i + u, j) + at(i, j + v) + at(i + u, j + v)) / 4;
    };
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
  cloud(rounds: readonly Round[], ramp: Ramp, worn: number, seed: number, a = 1, grain = 9): void {
    const live = rounds.filter((o) => o.r > this.cell);
    if (!live.length || worn >= 1) return;
    const big = Math.max(...live.map((o) => o.r));
    const body = this.smooth(mass(live));
    const toward = mass(live);
    const upper = this.smooth((x, y) => toward(x - big * 0.25, y - big * 0.4));
    const rough = this.smooth(
      (x, y) => 0.65 * lumps(x / grain + 50, y / grain + 50, seed) + 0.35 * lumps((x / grain) * 2.3 + 90, (y / grain) * 2.3 + 90, seed + 1),
    );
    this.over(edgeOf(live, "x", -1), edgeOf(live, "y", -1), edgeOf(live, "x", 1), edgeOf(live, "y", 1), (_x, _y, cx, cy) => {
      const f = body(cx, cy);
      if (f < 0.04) return;
      const n = rough(cx, cy);
      const thick = f - 0.2 + (n - 0.5) * 0.3 - worn * (0.1 + 2.2 * n);
      const cover = this.cover(thick * big * 0.8);
      if (cover <= 0.02) return;
      // a slope toward the light is bright, away from it in shade
      const lit = 0.62 + 0.9 * (f - upper(cx, cy)) + (n - 0.5) * 0.5;
      this.p.px(cx, cy, step(ramp, lit), a * cover);
    });
  }

  /**
   * Fire: rounds run together, white where they lie deepest and cooling to
   * the ramp's rim (`ramp` from the edge in), its edge licked into tongues
   * (`lick` how deep, `grain` px wide, times `long` along x and `tall` along
   * y) that stream by `dx`, `dy` lumps; a loop runs dx by `wrap`. `worn` 0..1
   * burns it out in holes, `hot` how fast it whitens inward, `sway` how many
   * px it leans to and fro on its way up; round `head` it is not licked.
   */
  flame(
    rounds: readonly Round[],
    ramp: Ramp,
    worn: number,
    seed: number,
    how: {
      grain?: number;
      long?: number;
      tall?: number;
      dx?: number;
      dy?: number;
      wrap?: number;
      hot?: number;
      lick?: number;
      sway?: number;
      head?: Round;
    } = {},
  ): void {
    const { grain = 10, long = 1, tall = 1, dx = 0, dy = 0, wrap = 4096, hot = 1, lick = 0.9, sway = 0, head } = how;
    const live = rounds.filter((o) => o.r > this.cell);
    if (!live.length || worn >= 1) return;
    const body = mass(live);
    const big = Math.max(...live.map((o) => o.r));
    const [gx, gy] = [1 / (grain * long), 1 / (grain * tall)];
    // swayed out of round before it is licked: a small flame was a bead
    const lean = (x: number, y: number): number => (sway ? (lumps(x * gx * 0.7 + 30, y * gy * 0.7 + dy, seed + 2) - 0.5) * 2 * sway : 0);
    const heaps = this.smooth((x, y) => body(x + lean(x, y), y));
    const tongues = this.smooth(
      (x, y) =>
        0.68 * lumps(x * gx + dx, y * gy + dy, seed, wrap) + 0.32 * lumps(x * gx * 2 + dx * 2, y * gy * 2 + dy * 2, seed + 1, wrap * 2),
    );
    this.over(edgeOf(live, "x", -1), edgeOf(live, "y", -1), edgeOf(live, "x", 1), edgeOf(live, "y", 1), (x, y, cx, cy) => {
      // where rounds pile up it burns out only a little later than elsewhere
      const heap = heaps(cx, cy);
      const f = heap > 1 ? 1 + (heap - 1) * 0.4 : heap;
      // off the rounds, or nothing there at the noise's best
      if (f < 0.03 || (f - 0.2 + Math.max(-0.55 * lick - 0.15 * worn, 0.45 * lick - 2.05 * worn)) * big * 0.6 < -1) return;
      const n = tongues(cx, cy);
      const calm = head ? clamp((Math.hypot(x - head.x, y - head.y) - head.r) / head.r) : 1;
      const thick = f - 0.2 + (n - 0.55) * lick * calm - worn * (0.15 + 1.9 * n);
      const cover = this.cover(thick * big * 0.6);
      if (cover > 0.02) this.p.px(cx, cy, step(ramp, thick * hot), cover);
    });
  }

  /** A slab of ground stood up on (x, y) toward `an`, its top broken off aslant; ramp as rock's. */
  slab(x: number, y: number, an: number, len: number, wide: number, ramp: Ramp, seed: number): void {
    if (len < 3) return;
    const [cos, sin] = [Math.cos(an), Math.sin(an)];
    const m = wide / 2 + 2;
    const [x1, y1] = [x + cos * len, y + sin * len];
    const slant = (dice(seed, 1) - 0.5) * 0.7;
    const split = (dice(seed, 2) - 0.5) * 0.5;
    this.over(Math.min(x, x1) - m, Math.min(y, y1) - m, Math.max(x, x1) + m, Math.max(y, y1) + m, (px, py, cx, cy) => {
      const [dx, dy] = [px - x, py - y];
      const u = dx * cos + dy * sin;
      // across it, from the upper left side to the lower right
      const v = (dy * cos - dx * sin) / (wide / 2);
      if (u < -8 || u > len || Math.abs(v) > 1.1) return;
      // its sides chipped, its top a slope with a notch in it
      const half = 1 - (0.26 * u) / len - 0.1 * lumps(u / 7 + 9, v > 0 ? 3 : 8, seed + 40);
      const top = len * (1 - 0.16 - slant * 0.32 * v - 0.16 * lumps(v * 2.2 + 7, 4, seed + 41));
      const deep = Math.min(((half - Math.abs(v)) * wide) / 2, top - u, u + 6);
      const cover = this.cover(deep);
      if (cover <= 0.02) return;
      const cap = top - u < Math.max(4, len * 0.09);
      const crack = Math.abs(lumps(u / 13 + 3, v * 1.6 + 5, seed + 42) - 0.5) < 0.03;
      this.p.px(cx, cy, ramp[deep < 1.8 ? 0 : cap ? 3 : crack ? 0 : v < split ? 2 : 1], cover);
    });
  }

  /** A stone broken off, faceted, lit from the upper left; ramp: rim, shade, face, light. `molten`: light in its cracks. */
  rock(x: number, y: number, r: number, ramp: Ramp, seed: number, turn = 0, molten?: Ramp): void {
    if (r < 1) return;
    this.over(x - r, y - r, x + r, y + r, (px, py, cx, cy) => {
      const [dx, dy] = [px - x, py - y];
      const d = Math.hypot(dx, dy);
      const at = (((Math.atan2(dy, dx) - turn) / TAU + 8) % 1) * 7;
      const side = Math.floor(at);
      const [a, b] = [dice(side, seed), dice((side + 1) % 7, seed)];
      const edge = r * (0.7 + 0.3 * (a + (b - a) * (at - side)));
      const cover = this.cover(edge - d);
      if (cover <= 0.02) return;
      const lit = 0.5 - (dx + dy) / (r * 2.4) + (dice(side, seed + 1) - 0.5) * 0.34;
      let ink = ramp[edge - d < Math.max(1.4, r * 0.09) ? 0 : lit > 0.72 ? 3 : lit > 0.4 ? 2 : 1];
      if (molten) {
        // the borders of the plates round nine points of it, turned with it
        const [c, w] = [Math.cos(turn), Math.sin(turn)];
        const [rx, ry] = [dx * c + dy * w, dy * c - dx * w];
        let [near, next] = [99, 99];
        for (let i = 0; i < 9; i++) {
          const gap = Math.hypot(
            rx - (((i % 3) - 1) * 0.66 + dice(i, seed + 5) * 0.5 - 0.25) * r,
            ry - ((Math.floor(i / 3) - 1) * 0.66 + dice(i, seed + 6) * 0.5 - 0.25) * r,
          );
          if (gap < near) [near, next] = [gap, near];
          else if (gap < next) next = gap;
        }
        const vein = (next - near) * 0.8;
        if (vein < 3) ink = step(molten, 1 - vein / 3);
      }
      this.p.px(cx, cy, ink, cover);
    });
  }

  /** A ball in bands of `band` px from its rim in; the last of `ramp` fills the rest. */
  ball(x: number, y: number, r: number, ramp: Ramp, band = 3): void {
    if (r < 1) return;
    this.over(x - r, y - r, x + r, y + r, (px, py, cx, cy) => {
      const deep = r - Math.hypot(px - x, py - y);
      const cover = this.cover(deep);
      if (cover > 0.02) this.p.px(cx, cy, ramp[Math.min(ramp.length - 1, Math.floor(deep / band))], cover);
    });
  }

  /** A shaft of light down to y 1, in bands from its edges in, `wide` at its foot and `top` of that at its head. */
  shaft(x: number, y0: number, y1: number, wide: number, top: number, ramp: Ramp, t: number, a = 1): void {
    if (wide < 1 || a <= 0) return;
    this.over(x - wide, y0, x + wide, y1, (px, py, cx, cy) => {
      const u = (y1 - py) / (y1 - y0);
      const half =
        (wide / 2) * (1 + (top - 1) * u) + 2.4 * (lumps(py / 13 + t * 20 + 40, px < x ? 3 : 9, 77) - 0.5) * Math.min(1, wide / 20);
      const deep = half - Math.abs(px - x);
      // a round foot, as it stands on the ground
      if (y1 - py < half * 0.2 * (1 - Math.sqrt(Math.max(0, 1 - ((px - x) / half) ** 2)))) return;
      const cover = this.cover(deep);
      if (cover > 0.02) this.p.px(cx, cy, step(ramp, deep / Math.max(half, 0.01)), a * cover);
    });
  }

  /**
   * A ball of light, its ramp from its depths to its heart: a lit shell, and
   * two arms turning in it about a white middle, once round in a `spin` of 1.
   */
  orb(x: number, y: number, r: number, ramp: Ramp, spin: number): void {
    this.over(x - r, y - r, x + r, y + r, (px, py, cx, cy) => {
      const [ux, uy] = [(px - x) / r, (py - y) / r];
      const d = Math.hypot(ux, uy);
      const cover = this.cover((1 - d) * r);
      if (cover <= 0.02) return;
      const arm = 0.5 + 0.5 * Math.sin(2 * Math.atan2(uy, ux) + 5.2 * Math.log(d + 0.1) - spin * TAU);
      // lit from the upper left, as everything on the stage is
      const shell = clamp(1 - Math.abs(d - 0.86) / 0.08) * (0.62 - 0.3 * (ux + uy));
      const v = Math.max(shell, arm ** 2 * (1.05 - d) ** 0.7 * 0.95, (0.4 - d) * 3.4, 0.8 - Math.hypot(ux + 0.42, uy + 0.46) * 3.4);
      this.p.px(cx, cy, step(ramp, d > 0.95 ? 0 : v), cover);
    });
  }

  /**
   * Lightning: jagged strokes as one body, its colours in bands of `band` px
   * from its edge in (`ramp`, the rim first): the rim goes round the lot, not
   * round each stroke. `k` is how thick they still are, 1 to 0.
   */
  bolts(list: readonly Bolt[], ramp: Ramp, k = 1, band = 1.3): void {
    if (k <= 0) return;
    const { p, cell } = this;
    const rim = band * 1.6 * Math.min(1, k * 2);
    const best = new Map<number, number>();
    for (const { at, wide } of list) {
      const n = at.length - 1;
      // drawn in at its root as well, so one that has left the body has no blunt end
      const half = (j: number): number => ((wide * k) / 2) * (1 - (j / n) ** 1.6) * (j ? 1 : 0.3);
      for (let i = 0; i < n; i++) {
        const [x, y] = at[i];
        const [dx, dy] = [at[i + 1][0] - x, at[i + 1][1] - y];
        const [a, b] = [half(i), half(i + 1)];
        const m = Math.max(a, b) + rim + cell;
        const len2 = dx * dx + dy * dy || 1;
        this.over(Math.min(x, x + dx) - m, Math.min(y, y + dy) - m, Math.max(x, x + dx) + m, Math.max(y, y + dy) + m, (px, py, cx, cy) => {
          const u = clamp(((px - x) * dx + (py - y) * dy) / len2);
          // the rim runs out with the stroke
          const deep =
            (a + (b - a) * u) * (1 + 0.2 * band) + rim * Math.min(1, (n - i - u) / 1.5) - Math.hypot(px - x - dx * u, py - y - dy * u);
          if (deep < -cell) return;
          const cellAt = (cy + p.oy) * p.w + cx + p.ox;
          const was = best.get(cellAt);
          if (was === undefined || deep > was) best.set(cellAt, deep);
        });
      }
    }
    for (const [at, deep] of best) {
      const cover = this.cover(deep);
      if (cover > 0.02)
        p.px((at % p.w) - p.ox, Math.floor(at / p.w) - p.oy, ramp[Math.min(ramp.length - 1, Math.max(0, Math.floor(deep / band)))], cover);
    }
  }

  /** A crystal lying along `an` from its root at (x, y): two facets, a lit ridge and a dark rim (`ramp`: rim, shade, face, light), widest at `belly` (0..1) and `root` of that where it broke off. */
  shard(x: number, y: number, an: number, len: number, wide: number, ramp: Ramp, { belly = 0.26, root = 0.45, a = 1 } = {}): void {
    if (len < 2 || wide < 1 || a <= 0) return;
    const [cos, sin] = [Math.cos(an), Math.sin(an)];
    const xs = [x - sin * wide, x + sin * wide, x + cos * len];
    const ys = [y - cos * wide, y + cos * wide, y + sin * len];
    this.over(Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1, (px, py, cx, cy) => {
      const [dx, dy] = [px - x, py - y];
      const u = (dx * cos + dy * sin) / len;
      const v = dy * cos - dx * sin;
      if (u < 0 || u > 1) return;
      const half = (wide / 2) * (u < belly ? root + ((1 - root) * u) / belly : (1 - u) / (1 - belly));
      const cover = this.cover(half - Math.abs(v));
      if (cover <= 0.02) return;
      // the light is from the upper left: the upper facet is the lit one, whichever way the crystal lies
      const up = cos >= 0 ? -v : v;
      const rim = half - Math.abs(v) < Math.max(1.6, wide * 0.09) || u < 0.03;
      const ridge = Math.abs(up - half * 0.12) < Math.max(0.8, wide * 0.05) && u > 0.1;
      this.p.px(cx, cy, ramp[rim ? 0 : ridge ? 3 : up > half * 0.12 ? (u > 0.62 ? 3 : 2) : u < 0.4 ? 1 : 2], a * cover);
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
