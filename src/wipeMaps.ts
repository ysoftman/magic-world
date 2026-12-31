import { dice } from "./fxPad";

// The shapes that close over a field as a fight begins and draw back off what
// comes next (ui/wipes.ts), one to a region: when each cell of the screen is
// covered (`when`, 0..255 of the sweep) and which of TONES shades it is
// covered in. Pure numbers, no Phaser: tests/unit/wipeMaps holds them to
// covering the whole screen at an even pace.

export const WIPE_W = 640; // 2px cells, the art's own (ART_PX)
export const WIPE_H = 360;
export const TONES = 4; // 0 the darkest

export type WipeKind = "rock" | "leaf" | "frost" | "flame" | "void" | "slash";
export const WIPE_KINDS: readonly WipeKind[] = ["rock", "leaf", "frost", "flame", "void", "slash"];

export interface WipeMap {
  when: Uint8Array;
  tone: Uint8Array;
}

// 0 at the middle of the screen, 1 at its corners
const far = (dx: number, dy: number): number => Math.sqrt(dx * dx + dy * dy); // Math.hypot is ten times this
const outward = (x: number, y: number): number => far((x - WIPE_W / 2) / WIPE_W, (y - WIPE_H / 2) / WIPE_H) / Math.SQRT1_2;

type Shade = (x: number, y: number) => readonly [number, number];

// a grid of `size`-cell squares, a point thrown in each: the points round (x, y)
function points(size: number, salt: number): (x: number, y: number, visit: (px: number, py: number, id: number) => void) => void {
  const cols = Math.ceil(WIPE_W / size) + 2;
  const rows = Math.ceil(WIPE_H / size) + 2;
  const at = Array.from({ length: cols * rows }, (_, i) => [
    ((i % cols) - 1 + 0.15 + dice(i, salt) * 0.7) * size,
    (Math.floor(i / cols) - 1 + 0.15 + dice(i, salt + 1) * 0.7) * size,
  ]);
  return (x, y, visit) => {
    const [gx, gy] = [Math.floor(x / size) + 1, Math.floor(y / size) + 1];
    for (let j = Math.max(0, gy - 1); j <= Math.min(rows - 1, gy + 1); j++)
      for (let i = Math.max(0, gx - 1); i <= Math.min(cols - 1, gx + 1); i++) {
        const id = j * cols + i;
        visit(at[id][0], at[id][1], id);
      }
  };
}

// boulders closing in from the edges, each from its outer side
function rock(): Shade {
  const near = points(46, 11);
  return (x, y) => {
    let [d1, d2, bx, by, id] = [1e9, 1e9, 0, 0, 0];
    near(x, y, (px, py, i) => {
      const d = far(x - px, (y - py) * 1.15);
      if (d < d1) [d2, d1, bx, by, id] = [d1, d, px, py, i];
      else if (d < d2) d2 = d;
    });
    const seam = d2 - d1;
    // lit from the upper left, as every rock on the maps
    const lit = (bx - x + (by - y) * 1.4) / 30 + (dice(id, 5) - 0.5) * 0.6;
    const tone = seam < 3 ? 0 : seam < 7 && lit < 0.2 ? 1 : lit > 0.55 ? 3 : lit > -0.15 ? 2 : 1;
    const [mx, my] = [WIPE_W / 2 - bx, WIPE_H / 2 - by];
    const inner = ((x - bx) * mx + (y - by) * my) / (far(mx, my) || 1) / 46;
    return [(1 - outward(bx, by)) * 0.68 + dice(id, 3) * 0.2 + inner * 0.13, tone];
  };
}

// a gust of leaves from the lower left to the upper right
function leaf(): Shade {
  // two boughs of them, the second behind, so no gap shows through
  const boughs = [points(27, 23), points(27, 37)];
  return (x, y) => {
    let [when, tone] = [9, 0];
    const visit = (px: number, py: number, i: number): void => {
      if (Math.abs(x - px) > 32 || Math.abs(y - py) > 32) return;
      const a = -0.6 + (dice(i, 27) - 0.5) * 2.2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const u = ((x - px) * c + (y - py) * s) / 27; // along it, -1..1
      const v = ((y - py) * c - (x - px) * s) / 11;
      // pointed at both ends
      const m = Math.abs(v) / Math.max(0.05, 1 - u * u) + Math.max(0, Math.abs(u) - 1) * 4;
      const start = ((px / WIPE_W) * 0.62 + (1 - py / WIPE_H) * 0.38) * 0.78 + dice(i, 29) * 0.12;
      const t = start + Math.min(2.2, m) * 0.05;
      if (t >= when) return;
      when = t;
      const vein = Math.abs(v) < 0.09 || Math.abs((Math.abs(v) * 1.2 + u * 1.5 + 9) % 0.55) < 0.07;
      tone = m > 0.86 ? 0 : vein ? 3 : (v < 0 ? 2 : 1) + (dice(i, 31) > 0.72 && v < 0 ? 1 : 0);
    };
    boughs[0](x, y, visit);
    if (when > 8 || tone === 0) boughs[1](x, y, visit);
    return [when, tone];
  };
}

// frost creeping in from the edges, a six-armed crystal at a time
function frost(): Shade {
  const near = points(58, 41);
  const arms = [0, 1, 2].map((k) => [Math.cos((k * Math.PI) / 3 + 0.26), Math.sin((k * Math.PI) / 3 + 0.26)]);
  return (x, y) => {
    let [when, tone] = [9, 0];
    near(x, y, (px, py, i) => {
      const [dx, dy] = [x - px, y - py];
      const r = far(dx, dy);
      let off = 1e9; // how far from its nearest arm
      for (const [ax, ay] of arms) off = Math.min(off, Math.abs(dx * ay - dy * ax));
      const reach = (r + off * 1.6) / 58;
      const t = (1 - outward(px, py)) * 0.62 + dice(i, 43) * 0.14 + reach * 0.24;
      if (t >= when) return;
      when = t;
      // the arm, its barbs, and the ice between
      const barb = (r + off * 1.7) % 15;
      tone = off < 1.2 && r < 44 ? 3 : barb < 1.6 && off < 9 && r < 40 ? 2 : reach > 0.62 ? 0 : 1;
    });
    return [when, tone];
  };
}

// smooth noise, 0..1
function noise(x: number, y: number, salt: number): number {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - ix, y - iy];
  const [sx, sy] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  const at = (i: number, j: number): number => dice((i + 64) * 97 + j + 64, salt);
  const top = at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx;
  const low = at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx;
  return top * (1 - sy) + low * sy;
}

// fire licking up from the bottom, smoke rolling under it
function flame(): Shade {
  return (x, y) => {
    const up = 1 - y / WIPE_H;
    const lean = Math.sin(y / 34 + x / 90) * 9;
    const tongue = noise((x + lean) / 26, up * 2.2, 61) * 0.65 + noise((x + lean * 1.6) / 11, up * 5, 63) * 0.35;
    const smoke = noise(x / 44 + 7, y / 30, 65) * 0.65 + noise(x / 15, y / 12, 67) * 0.35;
    return [up * 0.68 + tongue * 0.46, Math.min(3, Math.floor(Math.max(0, smoke - 0.26) * 7.2))];
  };
}

// the abyss's whirl, winding in on the middle
function whirl(): Shade {
  return (x, y) => {
    const [dx, dy] = [(x - WIPE_W / 2) / WIPE_W, ((y - WIPE_H / 2) / WIPE_H) * 0.8];
    const r = far(dx, dy) / 0.64;
    const wound = (Math.atan2(dy, dx) / (Math.PI * 2)) * 3 + Math.log(r + 0.06) * 1.5 + 9;
    const arm = wound - Math.floor(wound);
    const star = dice(x * 7 + 3, y + 71) > 0.9982;
    const rim = arm < 0.07 ? 3 : arm < 0.3 ? 2 : arm < 0.62 ? 1 : 0;
    return [(1 - r) * 0.7 + arm * 0.3, star ? 3 : rim];
  };
}

// the town's fields: blades of shade shot past each other
function slash(): Shade {
  return (x, y) => {
    const across = x * 0.5 + y;
    const n = Math.floor(across / 34);
    const f = across / 34 - n;
    const run = (x - y * 0.5) / WIPE_W + 0.28;
    // a blade's point leads its edges
    const t = (n % 2 ? run : 1.28 - run) * 0.62 + dice(n + 40, 81) * 0.26 + Math.abs(f - 0.5) * 0.14;
    return [t, f < 0.06 ? 3 : (n % 2 ? 1 : 2) - (f > 0.8 ? 1 : 0)];
  };
}

const SHAPES: Record<WipeKind, () => Shade> = { rock, leaf, frost, flame, void: whirl, slash };

/** Draws `kind`, a few rows a step, for the warm queue (fx.ts warmWork). */
export function* drawWipe(kind: WipeKind): Generator<void, WipeMap> {
  const shade = SHAPES[kind]();
  const raw = new Float32Array(WIPE_W * WIPE_H);
  const tone = new Uint8Array(WIPE_W * WIPE_H);
  let [low, high] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
  for (let y = 0; y < WIPE_H; y++) {
    for (let x = 0; x < WIPE_W; x++) {
      const i = y * WIPE_W + x;
      const [t, k] = shade(x, y);
      raw[i] = t;
      tone[i] = k;
      if (t < low) low = t;
      if (t > high) high = t;
    }
    if (y % 3 === 2) yield;
  }
  const when = new Uint8Array(raw.length);
  const span = high - low || 1;
  for (let i = 0; i < raw.length; i++) when[i] = Math.round(((raw[i] - low) / span) * 255);
  return { when, tone };
}

/** The cells in the order they are covered, and where each of the 256 times begins in it. */
export function inOrder(when: Uint8Array): { order: Uint32Array; from: Uint32Array } {
  const from = new Uint32Array(257);
  for (const t of when) from[t + 1]++;
  for (let t = 0; t < 256; t++) from[t + 1] += from[t];
  const next = from.slice(0, 256);
  const order = new Uint32Array(when.length);
  for (let i = 0; i < when.length; i++) order[next[when[i]]++] = i;
  return { order, from };
}
