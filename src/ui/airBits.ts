import type Phaser from "phaser";
import { dice } from "../fxPad";
import { ART_PX, readableCanvas } from "../pixelart";

// The small things an outdoor field's air carries (outdoorFx.ts): leaves,
// petals, snow, drops. All are bobs of two blitters, one on the ground under
// the walkers and one in the air over them, so however many fly they are two
// draws; and all are cut from one little texture, drawn here in cells.

type Cell = [x: number, y: number, color: number, alpha?: number];
/** One picture, in cells about its middle. */
type Picture = Cell[];

const rows = (lines: string[], palette: Record<string, number>, alpha = 1): Picture => {
  const h = lines.length;
  const w = Math.max(...lines.map((l) => l.length));
  return lines.flatMap((line, y) =>
    [...line].flatMap((c, x): Picture => (c in palette ? [[x - (w >> 1), y - (h >> 1), palette[c], alpha]] : [])),
  );
};

// a leaf turning over in the air: broad side, edge on, broad side the other way
const broad = (l: number, d: number): Picture[] => [
  rows([".ll.", "lldd", ".dd."], { l, d }),
  rows(["..ll", "lldd", "dd.."], { l, d }),
  rows(["lllddd"], { l, d }),
  rows(["ll..", "lldd", "..dd"], { l, d }),
];
const leaf = (l: number, d: number): Picture[] => [
  rows(["ll.", ".ld"], { l, d }),
  rows([".l", "ld"], { l, d }),
  rows(["lld"], { l, d }),
  rows(["l.", "ld"], { l, d }),
];

const SNOW = 0xf6faff;
const SHADE = 0x93a9bf;

// A stream of snow running low over the ground, at `t` of its life: a few
// long lines that weave past each other, white over a blue underside so they
// show on the snow they came off, whole at the head and coming apart behind.
function drift(t: number, seed: number): Picture {
  const out: Picture = [];
  const grown = Math.sin(Math.PI * (0.2 + 0.75 * t));
  const fade = t > 0.65 ? (1 - t) / 0.35 : Math.min(1, 0.4 + t * 3);
  for (let line = 0; line < 4; line++) {
    const long = (20 + dice(line, seed) * 26) * grown;
    const x0 = (dice(line, seed + 1) - 0.5) * 22 - long / 2;
    for (let i = 0; i < long; i++) {
      const k = i / long;
      if (dice(i >> 1, seed + line * 5) < (k - 0.45) * 1.1 + t * 0.3) continue;
      const weave = Math.sin(i * 0.17 + t * 5 + dice(line, seed + 2) * 6) * 1.3;
      const [x, y] = [Math.round(x0 + i), Math.round((line - 1.5) * 2.1 + weave - 2 * t * dice(line, seed + 3))];
      const a = fade * (1 - 0.6 * k) * (i < 2 ? 0.6 : 1);
      out.push([x, y, SNOW, a], [x, y + 1, line % 2 ? SNOW : SHADE, a * 0.5]);
    }
  }
  return out;
}

// a puff of powder, or of breath, opening and thinning out
function puff(t: number, color: number, under: number, r0: number, r1: number, thick: number): Picture {
  const out: Picture = [];
  const r = r0 + (r1 - r0) * Math.sqrt(t);
  for (let y = -Math.ceil(r); y <= r; y++)
    for (let x = -Math.ceil(r * 1.3); x <= r * 1.3; x++) {
      const d = Math.hypot(x / 1.3, y) / r;
      if (d > 1 || dice(x * 31 + y, 3) < t * 1.1 - 0.25 + d * 0.35) continue;
      out.push([x, y, y > r * 0.35 ? under : color, thick * (1 - t * 0.75) * (d > 0.7 ? 0.6 : 1)]);
    }
  return out;
}

const steps = (n: number, draw: (t: number) => Picture): Picture[] => Array.from({ length: n }, (_, i) => draw(i / (n - 1)));

const PICTURES = {
  leafA: leaf(0x7fae4a, 0x4d7a34),
  leafB: leaf(0x5f9440, 0x3b6a30),
  leafRed: broad(0xc05a2c, 0x853619),
  leafGold: broad(0xd9a03c, 0x9a6a24),
  leafRust: leaf(0xa8462a, 0x6d2a1c),
  leafWide: broad(0x86b450, 0x4a7534),
  petal: [rows(["pq"], { p: 0xf6c4dc, q: 0xe38fb8 }), rows(["p", "q"], { p: 0xf6c4dc, q: 0xe38fb8 }), rows(["q"], { q: 0xf0abcb })],
  seed: [rows(["w.w", ".w.", ".s."], { w: 0xf2efe2, s: 0xb7a98a }), rows([".w.", "www", ".s."], { w: 0xf2efe2, s: 0xb7a98a })],
  flake: [rows(["w"], { w: SNOW }), rows(["ww"], { w: SNOW }), rows(["ws"], { w: SNOW, s: SHADE })],
  dust: [
    rows([".w.", "wws", ".s."], { w: SNOW, s: SHADE }),
    rows(["ww", "sw"], { w: SNOW, s: SHADE }),
    rows(["w.w", ".ws"], { w: SNOW, s: SHADE }),
  ],
  clod: [rows([".www.", "wwwws", "wwsss", ".sss."], { w: SNOW, s: SHADE }), rows([".ww", "wws", ".ss"], { w: SNOW, s: SHADE })],
  powder: steps(6, (t) => puff(t, SNOW, SHADE, 2, 7, 0.8)),
  breath: steps(8, (t) => puff(t, 0xffffff, 0xdfe9fb, 1.6, 6, 0.9)),
  driftA: steps(6, (t) => drift(t, 11)),
  driftB: steps(6, (t) => drift(t, 47)),
  drop: [rows(["c", "d"], { c: 0xcfe6fa, d: 0x7fb0dc })],
  splash: [rows(["c.c", ".d."], { c: 0xb8d8f2, d: 0x6f9cc4 }, 0.9), rows(["c...c", ".d.d."], { c: 0xb8d8f2, d: 0x6f9cc4 }, 0.6)],
  gleam: [
    rows(["..w", ".w.", "w.."], { w: 0xe6f4ff }, 0.5),
    rows(["....w", "...ww", "..ww.", ".ww..", "ww..."], { w: 0xf4fbff }, 0.85),
    rows(["...w", "..w.", ".w..", "w..."], { w: 0xe6f4ff }, 0.6),
    rows(["..w", ".w."], { w: 0xe6f4ff }, 0.35),
  ],
  spore: [rows(["y"], { y: 0xe8dcae }, 0.75)],
} satisfies Record<string, Picture[]>;

export type BitKind = keyof typeof PICTURES;

const SHEET = "outdoor-bits";
// a frame's side, in cells: the widest wisp
const [FW, FH] = [72, 20];
const COLS = 14;

const frameNames = (Object.keys(PICTURES) as BitKind[]).flatMap((kind) => PICTURES[kind].map((_, i) => [kind, i] as const));

function bakeBits(scene: Phaser.Scene): void {
  if (scene.textures.exists(SHEET)) return;
  const [w, h] = [FW * ART_PX, FH * ART_PX];
  const canvas = readableCanvas(COLS * w, Math.ceil(frameNames.length / COLS) * h);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  frameNames.forEach(([kind, i], n) => {
    const [left, top] = [(n % COLS) * w, Math.floor(n / COLS) * h];
    for (const [x, y, color, alpha = 1] of PICTURES[kind][i]) {
      const [cx, cy] = [x + (FW >> 1), y + (FH >> 1)];
      if (cx < 0 || cy < 0 || cx >= FW || cy >= FH) continue;
      ctx.fillStyle = `rgba(${color >> 16},${(color >> 8) & 255},${color & 255},${alpha})`;
      ctx.fillRect(left + cx * ART_PX, top + cy * ART_PX, ART_PX, ART_PX);
    }
  });
  const texture = scene.textures.addCanvas(SHEET, canvas);
  frameNames.forEach(([kind, i], n) => {
    texture?.add(`${kind}-${i}`, 0, (n % COLS) * w, Math.floor(n / COLS) * h, w, h);
  });
}

export interface Bit {
  kind: BitKind;
  x: number;
  y: number;
  /** px a second */
  vx: number;
  vy: number;
  /** ms it lives */
  life: number;
  /** px a second squared, down */
  fall?: number;
  /** how much of the wind's push it takes, 0..1 */
  light?: number;
  /** it stops at this y: `lands` then happens, or it lies there for the rest of its life */
  floor?: number;
  lands?: (x: number, y: number) => void;
  /** pictures a second, over and over; left out, they are spread over its life once */
  spin?: number;
  alpha?: number;
  /** ms before it is seen */
  wait?: number;
  /** on the ground, under the walkers */
  low?: boolean;
  /** swings to either side as it falls: px */
  swing?: number;
  /** goes round (x, y) instead, `turn` radians a second, out to `reach` and up to `lift` px, all of it moving off at `run` px a second */
  eddy?: { x: number; y: number; turn: number; reach: number; lift: number; start: number; run: number };
}

interface Flying extends Bit {
  age: number;
  phase: number;
  /** the picture it shows */
  shown: number;
  bob: Phaser.GameObjects.Bob;
}

// over the ground and its water's edge, under the trees, whose feet it runs
// behind; over the hero, under the names
const [LOW, HIGH] = [1.9, 10.6];
/** The most in the air at once: past it a new one is let go. */
const MOST = 84;

/** The bits in `scene`'s air. `push`: the wind's speed at world x, px a second (leftward is less than 0). */
export class Bits {
  private readonly blitters: Record<"low" | "high", Phaser.GameObjects.Blitter>;
  private readonly spare: Record<"low" | "high", Phaser.GameObjects.Bob[]> = { low: [], high: [] };
  private readonly flying: Flying[] = [];
  private readonly frames: Record<BitKind, Phaser.Textures.Frame[]>;
  private readonly push: (x: number) => number;

  constructor(scene: Phaser.Scene, push: (x: number) => number) {
    bakeBits(scene);
    this.push = push;
    const sheet = scene.textures.get(SHEET);
    this.frames = Object.fromEntries(
      (Object.keys(PICTURES) as BitKind[]).map((kind) => [kind, PICTURES[kind].map((_, i) => sheet.get(`${kind}-${i}`))]),
    ) as Record<BitKind, Phaser.Textures.Frame[]>;
    this.blitters = { low: scene.add.blitter(0, 0, SHEET).setDepth(LOW), high: scene.add.blitter(0, 0, SHEET).setDepth(HIGH) };
  }

  get count(): number {
    return this.flying.length;
  }

  add(bit: Bit): void {
    if (this.flying.length >= MOST) return;
    const layer = bit.low ? "low" : "high";
    const bob = this.spare[layer].pop() ?? this.blitters[layer].create(0, 0, this.frames[bit.kind][0]).setAlpha(0);
    this.flying.push({ ...bit, age: -(bit.wait ?? 0), phase: Math.random() * 6.28, shown: -1, bob });
  }

  /** `ms` later. */
  step(ms: number): void {
    const dt = ms / 1000;
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const b = this.flying[i];
      b.age += ms;
      if (b.age < 0) continue;
      const lying = b.floor !== undefined && b.y >= b.floor;
      if (b.eddy) {
        // it winds itself up, holds, and lets go
        const t = b.age / b.life;
        const { eddy } = b;
        const up = Math.min(1, t * 3) * (t > 0.7 ? 1 - ((t - 0.7) / 0.3) ** 2 : 1);
        const a = eddy.start + (eddy.turn * b.age) / 1000;
        const out = eddy.reach * (0.35 + 0.65 * Math.min(1, t * 2.5)) * (t > 0.7 ? 1 + (t - 0.7) * 2 : 1);
        b.x = eddy.x + (eddy.run * b.age) / 1000 + Math.cos(a) * out;
        b.y = eddy.y - eddy.lift * up + Math.sin(a) * out * 0.4;
      } else if (!lying) {
        b.vy += (b.fall ?? 0) * dt;
        if (b.light) b.vx += (this.push(b.x) * b.light - b.vx) * Math.min(1, 2.2 * dt);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.floor !== undefined && b.y >= b.floor) {
          b.y = b.floor;
          b.lands?.(b.x, b.y);
          if (b.lands) b.age = b.life;
        }
      }
      const t = b.age / b.life;
      if (t >= 1) {
        // put out by its alpha: a change of `visible` has the blitter list its bobs anew
        b.bob.alpha = 0;
        this.spare[b.low ? "low" : "high"].push(b.bob);
        this.flying[i] = this.flying[this.flying.length - 1];
        this.flying.pop();
        continue;
      }
      const n = PICTURES[b.kind].length;
      const picture = lying ? 0 : Math.floor(b.spin ? b.phase + (b.age / 1000) * b.spin : t * n) % n;
      const swing = b.swing && !lying ? Math.sin(b.phase + b.age / 320) * b.swing : 0;
      if (picture !== b.shown) {
        b.bob.setFrame(this.frames[b.kind][picture]);
        b.shown = picture;
      }
      b.bob.x = Math.round(b.x + swing) - (FW >> 1) * ART_PX;
      b.bob.y = Math.round(b.y) - (FH >> 1) * ART_PX;
      b.bob.alpha = (b.alpha ?? 1) * (b.spin ? Math.min(1, t * 10, (1 - t) * 4) : 1);
    }
  }
}
