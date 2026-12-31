// The pictures of what a step does to the ground (stepFx.ts): puffs, prints,
// tufts, splashes and rings, drawn by code in tones of grey on the field's 2px
// cells. One strip serves every ground: what shows one tints it with the
// ground's own colour. No Phaser here, so they can be looked at (and tested)
// without the game.

/** One picture: tones by cell, row by row; 0 is clear, 1 the darkest to TONES the lightest. */
export interface StepPicture {
  w: number;
  h: number;
  cells: Uint8Array;
}
export const TONES = 4;
/** What each tone is worth of the tint, 0..255. */
export const TONE_LUMA: readonly number[] = [0, 0x84, 0xb4, 0xdc, 0xff];

const blank = (w: number, h: number): StepPicture => ({ w, h, cells: new Uint8Array(w * h) });
function dot(p: StepPicture, x: number, y: number, tone: number): void {
  const [cx, cy] = [Math.round(x), Math.round(y)];
  if (cx >= 0 && cx < p.w && cy >= 0 && cy < p.h) p.cells[cy * p.w + cx] = tone;
}

// the same picture every time: a small integer hash to 0..1
function hash(a: number, b: number, c = 0): number {
  let h = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b) ^ Math.imul(c + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
const outQuad = (k: number): number => 1 - (1 - k) * (1 - k);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

/**
 * A puff of dust over its life: `lobes` round clumps that swell out of one
 * spot on the ground, lit from the upper left, spread and rise a little and
 * then come apart.
 */
function puff(w: number, h: number, count: number, lobes: number, seed: number, size: number): StepPicture[] {
  const clumps = Array.from({ length: lobes }, (_, i) => {
    const side = lobes === 1 ? 0 : (i / (lobes - 1)) * 2 - 1;
    return {
      dx: side * (w / 2 - size) + (hash(i, seed) - 0.5),
      up: (1 - Math.abs(side)) * (h - size * 2) * (0.7 + 0.5 * hash(i, seed, 1)) + 0.4,
      r: size * (0.8 + 0.35 * hash(i, seed, 2)) * (1 - 0.18 * Math.abs(side)),
    };
  });
  return Array.from({ length: count }, (_, f) => {
    const p = blank(w, h);
    const k = (f + 0.6) / count;
    const spread = outQuad(k);
    // up to full size over the first third; then each clump dwindles to a
    // wisp of its own (thinned as one, the puff went out in a chequer)
    const swell = k < 0.35 ? 0.55 + 1.3 * k : 1;
    const eaten = Math.max(0, (k - 0.5) * 0.7);
    for (const [i, c] of clumps.entries()) {
      const r = c.r * swell * (k < 0.35 ? 1 : 1 - (k - 0.35) * (0.85 + 0.6 * hash(i, seed, 3)));
      if (r < 0.5) continue;
      const cx = (w - 1) / 2 + c.dx * (0.25 + 0.8 * spread);
      const cy = h - 1 - r * 0.62 - c.up * spread;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const [dx, dy] = [(x - cx) / r, (y - cy) / r];
          if (dx * dx + dy * dy > 1) continue;
          if (BAYER[(y & 3) * 4 + (x & 3)] < eaten) continue;
          const lit = -(dx * 0.5 + dy * 0.85);
          // no darkest tone: shaded underneath, a big one was a rock
          const tone = lit > 0.42 ? 4 : lit > -0.3 ? 3 : 2;
          // the nearer clump over the farther, but never a shadow over a light
          p.cells[y * w + x] = Math.max(p.cells[y * w + x], tone);
        }
    }
    return p;
  });
}

/**
 * Blades of tall grass someone is pushing through: bent over, back past
 * upright, a smaller sway and down into the ground's own pattern. Each blade
 * leans by a phase of its own and has a dark edge on its lee side.
 */
function tuft(w: number, h: number, blades: number, seed: number): StepPicture[] {
  const sway = [2.6, 1.2, -1.8, 0.9, -0.5, 0];
  const tall = [0.8, 1, 1, 0.95, 0.7, 0.4];
  return sway.map((lean, f) => {
    const p = blank(w, h);
    for (let i = 0; i < blades; i++) {
      const x0 = 1.5 + ((w - 4) * i) / (blades - 1) + (hash(i, seed) - 0.5) * 1.2;
      const height = Math.max(2, Math.round((h - 1) * (0.55 + 0.45 * hash(i, seed, 1)) * tall[f]));
      const own = (hash(i, seed, 2) - 0.5) * 2.4 + lean * (0.7 + 0.6 * hash(i, seed, 3));
      for (let y = 0; y < height; y++) {
        const k = y / Math.max(1, height - 1);
        const x = x0 + own * k ** 1.6;
        const row = h - 1 - y;
        if (p.cells[row * w + Math.min(w - 1, Math.round(x) + 1)] === 0) dot(p, x + 1, row, 1);
        dot(p, x, row, k > 0.72 ? 4 : k > 0.35 ? 3 : 2);
      }
    }
    return p;
  });
}

/** A ring on the water (or a puddle) spreading out: its far side fainter, the whole breaking up as it goes. */
function ring(w: number, h: number, count: number): StepPicture[] {
  return Array.from({ length: count }, (_, f) => {
    const p = blank(w, h);
    const k = (f + 0.5) / count;
    const rx = 1.5 + (w / 2 - 2) * outQuad(k);
    const ry = Math.max(0.8, rx * (h / w) * 0.95);
    const n = Math.ceil(rx * 7);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      // gaps that widen with age
      if (hash(Math.floor((i / n) * 14), 7) < (k - 0.35) * 1.3) continue;
      const near = Math.sin(a);
      const tone = near > 0.2 ? (k < 0.5 ? 4 : 3) : k < 0.35 ? 3 : 2;
      if (k > 0.75 && near < 0) continue;
      dot(p, (w - 1) / 2 + Math.cos(a) * rx, (h - 1) / 2 + near * ry, tone);
    }
    return p;
  });
}

/** Wings' wind on the ground: two low curls blown out to either side. */
function wash(w: number, h: number, count: number): StepPicture[] {
  return Array.from({ length: count }, (_, f) => {
    const p = blank(w, h);
    const k = (f + 0.5) / count;
    const reach = 3 + (w / 2 - 5) * outQuad(k);
    for (const side of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        if (hash(i, f + side, 5) < (k - 0.4) * 1.4) continue;
        const x = (w - 1) / 2 + side * (reach - 5 * (1 - t) * (0.5 + k));
        // a hook: along the ground, its outer end curling up
        const y = h - 1 - Math.max(0, t - 0.55) * 2.2 * (h - 2) * (0.5 + 0.5 * k);
        dot(p, x, y, t > 0.7 ? 4 : t > 0.35 ? 3 : 2);
      }
    return p;
  });
}

const grid = (...rows: string[]): StepPicture => {
  const p = blank(rows[0].length, rows.length);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) p.cells[y * p.w + x] = row[x] === "." ? 0 : Number(row[x]);
  });
  return p;
};

// a foot in a wet path: the splash's crown, thrown up and falling back
const CROWN = [
  grid("...........", "...........", "...........", "....4.4....", "...43334...", "...33233..."),
  grid("...........", "...4...4...", "....4.4....", "..4.3.3.4..", "..43...34..", "...33233..."),
  grid("..4.....4..", ".....4.....", ".4.......4.", "..3.....3..", "..3.....3..", "...3...3..."),
  grid(".....4.....", ".4.......4.", "...........", "3.........3", "...........", "..2..2..2.."),
];

// What a foot leaves: one tone, pressed in. Boots by the way they go (a
// sprite is never rotated off the cells), a paw's pads, a spider's points, a
// broad heavy foot, a giant's, and the wet round where a slime came down.
const PRINTS = {
  "boot-v": grid(".44.", "4444", "4444", ".44.", "4444", ".44."),
  "boot-h": grid(".44.44", "444444", "444444", ".44.44"),
  paw: grid(".4.4.", "4...4", ".444.", ".444."),
  dots: grid("4..4..4", ".......", ".4...4."),
  heavy: grid(".4.4.4.", "4444444", "4444444", ".44444.", "..444.."),
  giant: grid("..44.44.44..", ".4444444444.", "444444444444", "444444444444", ".4444444444.", "...444444..."),
  blot: grid("...4444444...", ".44444444444.", "4444444444444", ".44444444444.", "...4444444..."),
} as const;
export type PrintName = keyof typeof PRINTS;

// What is kicked up: grit, chips, blades of grass, a leaf, a flake, a spark
const BITS = {
  grit: grid("4"),
  chip: grid("43", "31"),
  clod: grid(".4.", "433", ".2."),
  "blade-a": grid("..4", ".3.", "2.."),
  "blade-b": grid("4..", ".3.", "..2"),
  "blade-c": grid("4", "3", "2"),
  leaf: grid(".44.", "4332", ".21."),
  flake: grid(".4.", "444", ".4."),
  drop: grid("4", "3"),
} as const;
export type BitName = keyof typeof BITS;

/** The moving pictures by name, each its frames in order. */
export const STEP_CLIPS = {
  "puff-a": puff(11, 7, 6, 3, 3, 2.3),
  "puff-b": puff(11, 7, 6, 3, 11, 2.3),
  "cloud-a": puff(18, 10, 7, 5, 5, 3.2),
  "cloud-b": puff(18, 10, 7, 5, 23, 3.2),
  "tuft-a": tuft(17, 9, 6, 2),
  "tuft-b": tuft(17, 9, 6, 9),
  "sprig-a": tuft(9, 6, 3, 4),
  "sprig-b": tuft(9, 6, 3, 13),
  crown: CROWN,
  ring: ring(27, 11, 7),
  "ring-s": ring(15, 7, 5),
  wash: wash(30, 5, 6),
} as const;
export type ClipName = keyof typeof STEP_CLIPS;

/** Every picture under the name its frame has on the strip: "<clip>:<n>", "print:<name>", "bit:<name>". */
export function stepPictures(): Map<string, StepPicture> {
  const all = new Map<string, StepPicture>();
  for (const [name, frames] of Object.entries(STEP_CLIPS)) for (const [i, p] of frames.entries()) all.set(`${name}:${i}`, p);
  for (const [name, p] of Object.entries(PRINTS)) all.set(`print:${name}`, p);
  for (const [name, p] of Object.entries(BITS)) all.set(`bit:${name}`, p);
  return all;
}

/** Where each picture goes on one strip of rows no wider than `maxW`, a clear cell between. */
export function packPictures(
  pictures: ReadonlyMap<string, StepPicture>,
  maxW: number,
): { w: number; h: number; at: Map<string, { x: number; y: number }> } {
  const at = new Map<string, { x: number; y: number }>();
  let [x, y, row, w] = [0, 0, 0, 0];
  for (const [name, p] of pictures) {
    if (x + p.w > maxW) {
      x = 0;
      y += row + 1;
      row = 0;
    }
    at.set(name, { x, y });
    x += p.w + 1;
    row = Math.max(row, p.h);
    w = Math.max(w, x);
  }
  return { w, h: y + row, at };
}
