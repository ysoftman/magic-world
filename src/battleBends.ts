// The drawings between a fighter's battle poses that no sheet has drawn: its
// own pictures bent toward one another. A first sheet has a picture a pose
// (foePoses.ts), so a blow snapped from one held 150-400ms onto the next. A
// sheet that draws a cell has its own and nothing is bent for it.
//
// Two pictures of one body are never blended (a cross-fade is a ghost of
// both): the one is leant, pressed and moved part of the way to where the
// other stands, and the swap to that one, bent back as far, comes where the
// two are closest. How a picture stands is read off its texels (stanceOf), so
// no species has numbers here but for what beats by itself: wings, a flame.
//
// No Phaser: texels in, texels out (sheets.ts bakes them).

import { type FoePose, POSED_FOES } from "./foePoses";
import type { Texels } from "./sheets";

/** How a picture stands on its foot line, in its own texels. */
export interface Stance {
  /** the middle of its lower half, across the cell */
  readonly at: number;
  /** how far the middle of its upper half is to the right of that */
  readonly lean: number;
  /** the height nine tenths of it are under: a raised club or an ear is no taller body */
  readonly tall: number;
}

/** A bend: all of the picture sideways, its top further (px), and its height and width by a share. */
export interface Bend {
  readonly shift: number;
  readonly lean: number;
  readonly tall: number;
  readonly wide: number;
}

const SOLID = 128;
// a leaning body bends from its feet up, more the higher
const CURVE = 1.4;
// ...so its upper half's middle goes this much of its top's way further than its lower half's
const HALVES = 0.517;

// the texels of the largest piece of `from`: not the marks a hurt is drawn with
function bodyOf({ data, w, h }: Texels): Uint8Array {
  const piece = new Int32Array(w * h);
  let [best, most, next] = [0, 0, 0];
  const queue = new Int32Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (piece[start] || data[start * 4 + 3] < SOLID) continue;
    next++;
    let [head, tail] = [0, 1];
    queue[0] = start;
    piece[start] = next;
    while (head < tail) {
      const i = queue[head++];
      const x = i % w;
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (n < 0 || n >= w * h || piece[n] || data[n * 4 + 3] < SOLID) continue;
        piece[n] = next;
        queue[tail++] = n;
      }
    }
    if (tail > most) [best, most] = [next, tail];
  }
  const body = new Uint8Array(w * h);
  if (best) for (let i = 0; i < w * h; i++) body[i] = piece[i] === best ? 1 : 0;
  return body;
}

/** How `from` stands, `foot` empty rows under its feet. */
export function stanceOf(from: Texels, foot: number): Stance {
  const { w, h } = from;
  const body = bodyOf(from);
  const ground = h - foot;
  const rows = new Float64Array(h);
  const sums = new Float64Array(h);
  let all = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!body[y * w + x]) continue;
      rows[y]++;
      sums[y] += x + 0.5;
      all++;
    }
  }
  if (!all) return { at: w / 2, lean: 0, tall: 1 };
  // up from the lowest row: the row half of it is under, and nine tenths
  let [under, half, most] = [0, -1, -1];
  for (let y = h - 1; y >= 0 && most < 0; y--) {
    under += rows[y];
    if (half < 0 && under >= all / 2) half = y;
    if (under >= all * 0.9) most = y;
  }
  const middle = (from: number, to: number): number => {
    let [n, sum] = [0, 0];
    for (let y = from; y < to; y++) {
      n += rows[y];
      sum += sums[y];
    }
    return n ? sum / n : w / 2;
  };
  const at = middle(half, h);
  return { at, lean: middle(0, half) - at, tall: Math.max(1, ground - most) };
}

/** How far a body gives as it is taken toward another picture: its height, from and to, and its top sideways, both by its own height. */
interface Give {
  readonly tall: readonly [number, number];
  readonly lean: number;
}
// bones: pressed or drawn out any further, the head is another size
const BONES: Give = { tall: [0.9, 1.06], lean: 0.16 };
const JELLY: Give = { tall: [0.78, 1.18], lean: 0.24 };

const clamp = (n: number, low: number, high: number): number => Math.max(low, Math.min(high, n));

/** The bend that takes a body standing as `from` `t` of the way to `to`: past it over 1, away from it under 0. */
export function toward(from: Stance, to: Stance, t: number, give: Give = BONES): Bend {
  const tall = clamp(1 + ((to.tall - from.tall) / from.tall) * t, ...give.tall);
  const most = from.tall * give.lean;
  return {
    shift: (to.at - from.at) * t,
    lean: clamp(((to.lean - from.lean) * t) / HALVES, -most, most),
    tall,
    // what it loses in height it has in width, some of it
    wide: tall ** -0.4,
  };
}

// samples a texel each way: a pressed outline keeps its weight, and a texel
// between two columns is the mean of both instead of one of them by turns
const FINE = 2;

// how far a body leaning `lean` is pushed over `up` texels off the ground, in whole ones: half ones would blur every row of a body that only leans
const pushed = (lean: number, up: number, tall: number): number => Math.round(lean * Math.min(1.6, Math.max(0, up) / tall) ** CURVE);

// `by` held so no part of the picture leaves its cell that was in it: a club
// thrown out as far as the cell goes stays there, its body a little less far
function kept(from: Texels, ground: number, stance: Stance, by: Bend): Bend {
  const { data, w, h } = from;
  let top = 0;
  while (top < h && !solidIn(data, w, top)) top++;
  const tall = Math.min(by.tall, ground / Math.max(1, ground - top));
  let [left, right] = [0, w];
  for (let y = top; y < h; y++) {
    const span = solidIn(data, w, y);
    if (!span) continue;
    const dx = by.shift + pushed(by.lean, ground - y - 0.5, stance.tall);
    left = Math.min(left, stance.at + (span[0] - stance.at) * by.wide + dx);
    right = Math.max(right, stance.at + (span[1] - stance.at) * by.wide + dx);
  }
  return { ...by, tall, shift: by.shift - Math.min(0, left) - Math.max(0, right - w) };
}

// where row `y`'s solid texels start and end, null with none
function solidIn(data: Uint8ClampedArray, w: number, y: number): [number, number] | null {
  let [l, r] = [-1, -1];
  for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] < SOLID) continue;
    if (l < 0) l = x;
    r = x + 1;
  }
  return l < 0 ? null : [l, r];
}

/** `from`, that stands as `stance`, bent about its feet on a cell of its own size. */
export function bend(from: Texels, foot: number, stance: Stance, asked: Bend): Texels {
  const { data, w, h } = from;
  const out = new Uint8ClampedArray(data.length);
  const ground = h - foot;
  const by = kept(from, ground, stance, asked);
  const shift = Math.round(by.shift);
  for (let y = 0; y < h; y++) {
    // the source row of each of the row's samples, and how far that one is pushed over
    const rows = Array.from({ length: FINE }, (_, k) => {
      const up = (ground - (y + (k + 0.5) / FINE)) / by.tall;
      return { v: Math.floor(ground - up), dx: shift + pushed(by.lean, up, stance.tall) };
    });
    for (let x = 0; x < w; x++) {
      let [r, g, b, a] = [0, 0, 0, 0];
      for (const { v, dx } of rows) {
        if (v < 0 || v >= h) continue;
        for (let k = 0; k < FINE; k++) {
          const u = Math.floor(stance.at + (x + (k + 0.5) / FINE - dx - stance.at) / by.wide);
          if (u < 0 || u >= w) continue;
          const i = (v * w + u) * 4;
          const alpha = data[i + 3];
          r += data[i] * alpha;
          g += data[i + 1] * alpha;
          b += data[i + 2] * alpha;
          a += alpha;
        }
      }
      if (!a) continue;
      const o = (y * w + x) * 4;
      out[o] = r / a;
      out[o + 1] = g / a;
      out[o + 2] = b / a;
      out[o + 3] = a / (FINE * FINE);
    }
  }
  return { data: out, w, h };
}

// ---- what is bent out of what

/**
 * A cut: the picture it is bent from, `t` of the way to where another one
 * stands, and `more` on top (`lean` and `shift` by the body's height). Of each
 * list the first that is drawn: a 4x3 sheet has a lunge of its own to come
 * out of, a 4x2 one the attack.
 */
export interface Cut {
  readonly of: readonly string[];
  readonly to: readonly string[];
  readonly t: number;
  readonly more?: Partial<Bend>;
  /** no taller than `of`: a club raised to the foe's window goes no higher */
  readonly low?: true;
}

type Cuts = Readonly<Partial<Record<FoePose, Cut>>>;

const cut = (of: string, to: string, t: number, more?: Partial<Bend>): Cut => ({ of: of.split(" "), to: to.split(" "), t, more });

// What every build shares. A foe faces left, so its top going under 0 leans
// into the hero.
const COMMON: Cuts = {
  draw: cut("idle", "charge", 0.5),
  // past the wind-up, away from where the blow goes
  coil: { ...cut("charge", "lunge attack", -0.25, { tall: 0.97, wide: 1.01, lean: 0.03 }), low: true },
  push: cut("charge", "lunge attack", 0.35),
  follow: cut("attack", "charge", -0.2, { tall: 0.96, wide: 1.01 }),
  recover: cut("attack", "idle", 0.4),
  settle: cut("gather idle", "recover attack", 0.35, { tall: 0.96, wide: 1.01 }),
  flung: cut("hurt", "reel idle", -0.4, { lean: 0.05 }),
  reel: cut("hurt", "idle", 0.45),
  steady: cut("idle", "reel hurt", 0.35),
};
// a breath's half ways, and drawn together after a blow
const RESTS: Cuts = {
  idle1: cut("idle", "idle2", 0.5),
  idle3: cut("idle", "idle2", 0.45, { lean: 0.012 }),
  gather: cut("idle2 idle", "attack", 0.12, { tall: 0.93, wide: 1.03 }),
  uncurl: cut("idle", "gather idle2", 0.6, { tall: 0.975, wide: 1.01 }),
};
// set on the hero, bouncing: over its front foot, a boss (`HEAVY`) on both
const SET: Cuts = {
  ready: cut("idle", "idle", 0, { tall: 0.985, lean: -0.045, shift: -0.015 }),
  ready2: cut("idle", "idle", 0, { tall: 0.95, wide: 1.02, lean: -0.07, shift: -0.015 }),
};
const SET_HEAVY: Cuts = {
  ready: cut("idle", "idle", 0, { tall: 0.985 }),
  ready2: cut("idle", "idle", 0, { tall: 0.96, wide: 1.015 }),
};
const SET_JELLY: Cuts = {
  ready: cut("idle", "idle", 0, { tall: 0.92, wide: 1.045 }),
  ready2: cut("idle", "idle", 0, { tall: 1.03, wide: 0.98 }),
};
// a weapon still up as it runs in, and half down as it gets there
const SWUNG: Cuts = { lunge: cut("charge", "attack", 0.7), swing: cut("attack", "lunge charge", 0.35) };
// a body thrown: the blow's own picture from the leap on, stretching into it
const THROWN: Cuts = { lunge: cut("attack", "charge", 0.45), swing: cut("attack", "lunge charge", 0.18) };

const HEAVY = new Set(["troll", "mossGolem", "iceGolem", "flameDrake", "king"]);
const JELLIES = new Set(["king", "slime", "goldSlime", "magmaSlime"]);

// What moves by itself while the rest of the body stands: wings, turned about
// their roots, and a flame's tongues. Read off the battle's cells at 6x.
type Point = readonly [number, number];
interface Wing {
  /** the wing's outline, x and y by turns, nothing of the body in it */
  readonly of: readonly number[];
  readonly root: Point;
}
type Beat = {
  /** how far a wing's tip goes down and up, degrees; a flame's one way and the other, px */
  readonly by: Point;
} & (
  | { readonly wings: readonly Wing[] }
  /** a flame's row its tongues rise from */
  | { readonly core: number }
);
export const BEATS: Readonly<Record<string, Beat>> = {
  bat: {
    wings: [
      {
        root: [43, 64],
        of: [41, 52, 40, 42, 34, 33, 26, 33, 14, 42, 6, 58, 4, 86, 14, 87, 22, 84, 28, 86, 31, 95, 39, 94, 42, 80, 41, 66],
      },
      {
        root: [83, 66],
        of: [82, 64, 87, 52, 88, 38, 96, 32, 104, 38, 119, 46, 130, 59, 136, 76, 134, 88, 122, 85, 114, 95, 107, 98, 98, 90, 86, 86],
      },
    ],
    by: [24, 26],
  },
  wasp: {
    wings: [
      {
        root: [77, 66],
        of: [
          75, 67, 71, 62, 69, 55, 64, 48, 70, 38, 75, 34, 83, 24, 94, 15, 117, 14, 118, 34, 112, 49, 127, 47, 128, 60, 114, 75, 100, 78, 88,
          73, 80, 68,
        ],
      },
    ],
    by: [22, 9],
  },
  silverWasp: {
    wings: [
      {
        root: [70, 63],
        of: [68, 64, 64, 60, 64, 50, 69, 35, 80, 21, 94, 9, 117, 7, 117, 24, 113, 32, 127, 29, 130, 42, 122, 57, 109, 70, 92, 72, 80, 69],
      },
    ],
    by: [22, 7],
  },
  frostMoth: {
    wings: [
      {
        root: [48, 76],
        of: [
          55, 52, 50, 38, 36, 22, 15, 18, 14, 42, 15, 56, 18, 70, 24, 80, 20, 88, 16, 100, 28, 118, 38, 122, 48, 112, 51, 100, 48, 92, 42,
          90, 40, 78, 40, 70, 46, 60, 52, 60,
        ],
      },
      {
        root: [73, 76],
        of: [
          67, 70, 67, 54, 78, 36, 96, 20, 123, 16, 124, 44, 121, 62, 115, 73, 112, 79, 115, 84, 125, 98, 125, 110, 108, 126, 93, 125, 83,
          107, 82, 93, 85, 87, 80, 81, 75, 78,
        ],
      },
    ],
    by: [18, 12],
  },
  auroraMoth: {
    wings: [
      {
        root: [57, 78],
        of: [
          53, 73, 53, 60, 63, 44, 76, 25, 94, 14, 107, 15, 112, 34, 115, 52, 113, 66, 109, 79, 116, 92, 119, 118, 95, 120, 78, 118, 64, 101,
          58, 92, 59, 80, 56, 77,
        ],
      },
    ],
    by: [18, 8],
  },
  wisp: { core: 78, by: [13, -12] },
};

const inside = (of: readonly number[], x: number, y: number): boolean => {
  let within = false;
  for (let i = 0, j = of.length - 2; i < of.length; j = i, i += 2) {
    const [x0, y0, x1, y1] = [of[i], of[i + 1], of[j], of[j + 1]];
    if (y0 > y !== y1 > y && x < ((x1 - x0) * (y - y0)) / (y1 - y0) + x0) within = !within;
  }
  return within;
};

// a piece smaller than this left on its own by a part's move: an edge of it
// that lay outside its outline
const SCRAP_PX = 14;

/** Clears the pieces of a picture under SCRAP_PX, corners joining. */
function sweep({ data, w, h }: Texels): void {
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !data[start * 4 + 3]) continue;
    const piece = [start];
    seen[start] = 1;
    for (let k = 0; k < piece.length; k++) {
      const [x, y] = [piece[k] % w, Math.floor(piece[k] / w)];
      for (let ny = Math.max(0, y - 1); ny <= Math.min(h - 1, y + 1); ny++) {
        for (let nx = Math.max(0, x - 1); nx <= Math.min(w - 1, x + 1); nx++) {
          const n = ny * w + nx;
          if (seen[n] || !data[n * 4 + 3]) continue;
          seen[n] = 1;
          piece.push(n);
        }
      }
    }
    if (piece.length < SCRAP_PX) for (const n of piece) data[n * 4 + 3] = 0;
  }
}

// `from`, a flame, its tongues rising from row `core`: their tips `by` px sideways, less the lower
function blown({ data, w, h }: Texels, core: number, by: number): Texels {
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < h; y++) {
    const high = Math.max(0, core - y) / core;
    const dx = Math.round(by * high * high * 2);
    for (let x = Math.max(0, -dx); x < Math.min(w, w - dx); x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3]) out.set(data.subarray(i, i + 4), i + dx * 4);
    }
  }
  return { data: out, w, h };
}

// `from` with each wing's tip `by` degrees further round its root (clockwise
// over 0, a wing on the left the other way), the rest of it less, the nearer
// the root: it bends, and no gap opens where it joins the body, which is
// drawn over it.
function flapped(from: Texels, wings: readonly Wing[], by: number): Texels {
  const { data, w, h } = from;
  const out = new Uint8ClampedArray(data);
  const N = 3;
  for (const { of, root } of wings) {
    const [rx, ry] = root;
    const wing = new Uint8Array(w * h);
    let long = 1;
    let side = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!data[i * 4 + 3] || !inside(of, x + 0.5, y + 0.5)) continue;
        wing[i] = 1;
        out[i * 4 + 3] = 0;
        long = Math.max(long, Math.hypot(x + 0.5 - rx, y + 0.5 - ry));
        side += x + 0.5 - rx;
      }
    }
    // what the outline left beside it
    sweep({ data: out, w, h });
    const most = ((side < 0 ? -by : by) * Math.PI) / 180;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4;
        // the body over it, whole where it is solid
        if (out[o + 3] >= 250) continue;
        let [r, g, b, a] = [0, 0, 0, 0];
        for (let k = 0; k < N * N; k++) {
          const [px, py] = [x + ((k % N) + 0.5) / N - rx, y + (Math.floor(k / N) + 0.5) / N - ry];
          const far = Math.hypot(px, py);
          if (far > long) continue;
          // turned about the root a point keeps its distance, so where it came from is found by turning back as far
          const turn = -most * (far / long);
          const u = Math.floor(rx + px * Math.cos(turn) - py * Math.sin(turn));
          const v = Math.floor(ry + px * Math.sin(turn) + py * Math.cos(turn));
          if (u < 0 || u >= w || v < 0 || v >= h || !wing[v * w + u]) continue;
          const i = (v * w + u) * 4;
          const alpha = data[i + 3];
          r += data[i] * alpha;
          g += data[i + 1] * alpha;
          b += data[i + 2] * alpha;
          a += alpha;
        }
        if (!a) continue;
        const under = a / (N * N * 255);
        const over = out[o + 3] / 255;
        const all = over + under * (1 - over);
        for (const [c, sum] of [r, g, b].entries()) out[o + c] = (out[o + c] * over + (sum / a) * under * (1 - over)) / all;
        out[o + 3] = all * 255;
      }
    }
  }
  return { data: out, w, h };
}

// a flier set on the hero goes on beating its wings, leant in
const SET_BEATING: Cuts = {
  ready: cut("idle1", "idle1", 0, { lean: -0.05, shift: -0.02 }),
  ready2: cut("idle3", "idle3", 0, { lean: -0.05, shift: -0.02 }),
};

/** The poses `kind` beats into by itself, bent (beaten) before any cut: some start from them. */
export const beatsOf = (kind: string): readonly FoePose[] => (kind in BEATS ? ["idle1", "idle3"] : []);

/** The cuts `kind` is bent into, by their pose. */
export function cutsOf(kind: string): Cuts {
  const thrown = POSED_FOES[kind]?.blow !== "contact";
  const set = JELLIES.has(kind) ? SET_JELLY : HEAVY.has(kind) ? SET_HEAVY : SET;
  // One that beats by itself has no breath but that (beaten), and after a
  // blow it hangs in the air at it, under the squash every foe had there.
  return { ...COMMON, ...(thrown ? THROWN : SWUNG), ...(kind in BEATS ? SET_BEATING : { ...set, ...RESTS }) };
}

/** `idle` with its wings down (idle1) or up (idle3), or its flame blown one way or the other; null for one that does not beat. */
export function beaten(kind: string, pose: FoePose, idle: Texels): Texels | null {
  const beat = BEATS[kind];
  if (!beat || (pose !== "idle1" && pose !== "idle3")) return null;
  const by = beat.by[pose === "idle1" ? 0 : 1];
  if ("core" in beat) return blown(idle, beat.core, by);
  return flapped(idle, beat.wings, pose === "idle1" ? by : -by);
}

/**
 * `cut` of `kind`, out of the pictures its sheet draws and its beat (`drawn`,
 * by their names) with `foot` empty rows under their feet; `stances` keeps
 * how each stands. Null for one there is nothing to bend from.
 */
export function cutOf(
  cut: Cut,
  kind: string,
  drawn: (name: string) => Texels | null,
  foot: number,
  stances: Map<string, Stance>,
): Texels | null {
  const first = (names: readonly string[]): string | undefined => names.find((name) => drawn(name));
  const stand = (name: string, picture: Texels): Stance => {
    const known = stances.get(name) ?? stanceOf(picture, foot);
    stances.set(name, known);
    return known;
  };
  const [of, to] = [first(cut.of), first(cut.to)];
  const [from, on] = [of && drawn(of), to && drawn(to)];
  if (!of || !to || !from || !on) return null;
  const stance = stand(of, from);
  const { shift = 0, lean = 0, tall = 1, wide = 1 } = cut.more ?? {};
  const by = toward(stance, stand(to, on), cut.t, JELLIES.has(kind) ? JELLY : BONES);
  return bend(from, foot, stance, {
    shift: by.shift + shift * stance.tall,
    lean: by.lean + lean * stance.tall,
    tall: cut.low ? Math.min(1, by.tall * tall) : by.tall * tall,
    wide: by.wide * wide,
  });
}

// ---- the hero

/** The cuts between the sheet hero's battle frames (BattleScene heroPose), by their names. */
export type HeroCut = "breath" | "breath2" | "dip" | "coil" | "swing" | "follow" | "follow2" | "settle" | "flung" | "steady";

// The hero faces right: its top going over 0 leans into the foe. Its frames:
// atk0 at rest, atk1 the crouch, atk3 the punch, atk4 the kick, atk5 and atk6
// the way back, hurt0 struck, hurt3 getting up.
export const HERO_CUTS: Readonly<Record<HeroCut, Cut>> = {
  breath: cut("atk0", "atk0", 0, { tall: 0.985, wide: 1.005 }),
  breath2: cut("atk0", "atk0", 0, { tall: 0.965, wide: 1.012 }),
  dip: cut("atk0", "atk1", 0.5),
  coil: cut("atk1", "atk0", -0.2, { tall: 0.96, wide: 1.015, lean: -0.03 }),
  swing: cut("atk3", "atk0", 0.35),
  follow: cut("atk3", "atk0", -0.12, { lean: 0.03, tall: 0.975 }),
  follow2: cut("atk4", "atk0", -0.12, { lean: 0.03, tall: 0.975 }),
  settle: cut("atk0", "atk5", 0.35, { tall: 0.965, wide: 1.01 }),
  flung: cut("hurt0", "atk0", -0.4, { lean: -0.05 }),
  steady: cut("atk0", "hurt0", 0.35),
};
