import type Phaser from "phaser";
import { dice, type Pad, rampAt } from "../fxPad";
import { bitsOf } from "./bits";
import { calm, type OwnFx, playOwn, soft, warmOwn } from "./fxKit";

// What the ground does as the hero warps (warpFx.ts): a circle of runes writes
// itself round the feet and is drawn in with the body; where the hero comes
// out it opens, and goes a piece at a time after the hero has walked off it.
// Light stands in the circle as the body turns to it, and motes leave it. The
// gate's violets, as the body's.

const SQUASH = 0.42; // a circle on the ground, as the field's shadows are
const OUTER = 35;
const INNER = 25;
const BRIGHT = [0x4c1d95, 0x6d28d9, 0x8b5cf6, 0xb197fc, 0xe4d8ff];

// 5 x 5, eight of them round the ring
const RUNES = [
  ["x...x", "xx.xx", "x.x.x", "x...x", "x...x"],
  ["..x..", ".xxx.", "x.x.x", "..x..", "..x.."],
  ["xxxx.", "x...x", "xxxx.", "x.x..", "x..xx"],
  ["x...x", ".x.x.", "..x..", ".x.x.", "x...x"],
  ["xxxxx", "x....", "xxx..", "x....", "x...."],
  ["..x..", ".x.x.", "x...x", ".x.x.", "..x.."],
  ["x.x.x", "x.x.x", "xxxxx", "..x..", "..x.."],
  ["xxx..", "..x..", "..xxx", "....x", "xxxxx"],
];

// The circle turned by `turn`, `size` of its full width, each piece of it as
// bright as `lit` (0..1) says for its place round the ring (0..1).
function circle(p: Pad, size: number, turn: number, lit: (at: number) => number): void {
  if (size <= 0.04) return;
  const arc = (r: number, wide: number, every: number): void => {
    const n = Math.ceil(r * size * 7);
    let last = "";
    for (let i = 0; i < n; i++) {
      const at = i / n;
      const l = lit(at);
      if (l <= 0 || (every && Math.floor(at * every) % 2)) continue;
      const a = (at + turn) * Math.PI * 2;
      for (let k = 0; k < wide; k++) {
        const x = Math.round(Math.cos(a) * (r * size - k));
        const y = Math.round(Math.sin(a) * (r * size - k) * SQUASH);
        if (`${x},${y}` !== last) p.px(x, y, rampAt(BRIGHT, l), Math.min(1, l * 1.6));
        last = `${x},${y}`;
      }
    }
  };
  arc(OUTER, 2, 0);
  arc(INNER, 1, 0);
  // a square and its turn inside the inner ring
  for (const off of [0, 0.125]) {
    const at = [0, 0.25, 0.5, 0.75].map((k) => (k + off - turn * 2) * Math.PI * 2);
    at.forEach((a, i) => {
      const b = at[(i + 1) % 4];
      const l = lit((i / 4 + off) % 1) * 0.6;
      const r = (INNER - 1) * size;
      if (l > 0) p.line(Math.cos(a) * r, Math.sin(a) * r * SQUASH, Math.cos(b) * r, Math.sin(b) * r * SQUASH, rampAt(BRIGHT, l), l);
    });
  }
  if (size < 0.7) return;
  RUNES.forEach((rows, i) => {
    const at = (i + 0.5) / RUNES.length;
    const l = lit(at);
    if (l <= 0) return;
    const a = (at + turn) * Math.PI * 2;
    const [x, y] = [Math.round(Math.cos(a) * 30.5 * size), Math.round(Math.sin(a) * 30 * size * SQUASH)];
    // a ring seen aslant has room for three of the five rows
    [0, 2, 4].forEach((row, dy) => {
      for (let dx = 0; dx < 5; dx++) if (rows[row][dx] === "x") p.px(x + dx - 2, y + dy - 1, rampAt(BRIGHT, l + 0.2), Math.min(1, l * 1.6));
    });
  });
}

const BOARD = { w: 77, h: 37, ox: 38, oy: 18 };

// written round from the front, whole by the time the body goes white (0.32
// of warpFx's OUT_MS), drawn in under it as it narrows to a line (0.52)
const WRITTEN: OwnFx = {
  key: "warp-runes-out",
  ...BOARD,
  frames: 16,
  ms: 460,
  draw: (p, t) => {
    const pull = Math.max(0, (t - 0.62) / 0.38);
    circle(p, 1 - pull * pull, 0.25 + t * 0.12 + pull * 0.3, (at) => {
      const since = t / 0.5 - at;
      return since < 0 ? 0 : 0.55 + 0.45 * Math.max(pull, 1 - since * 4);
    });
  },
};

const OPENED: OwnFx = {
  key: "warp-runes-in",
  ...BOARD,
  frames: 24,
  ms: 1200,
  draw: (p, t) => {
    const open = Math.min(1, t / 0.2);
    circle(p, 1 - (1 - open) ** 3, 0.1 + (1 - (1 - t) ** 2) * 0.2, (at) => {
      // each piece goes out in its own time
      const gone = 0.4 + dice(Math.floor(at * 24)) * 0.5;
      return t > gone + 0.1 ? 0 : t > gone ? 0.25 : 1 - t * 0.7;
    });
  },
};

// a column of light, its foot on the circle, closing to a thread
const COLUMN: OwnFx = {
  key: "warp-column",
  w: 57,
  h: 84,
  ox: 28,
  oy: 74,
  frames: 12,
  ms: 360,
  draw: (p, t) => {
    const wide = t < 0.25 ? 10 + 14 * (t / 0.25) : 24 * (1 - (t - 0.25) / 0.75) ** 1.6;
    for (let x = -Math.ceil(wide); x <= wide; x++) {
      const k = Math.abs(x) / (wide + 0.5);
      const foot = Math.sqrt(Math.max(0, 1 - k * k)) * wide * SQUASH;
      const tall = 46 + dice(x + 60) * 26;
      for (let y = -tall; y <= foot; y++) {
        const up = Math.max(0, -y / tall);
        // steps, not a smooth fade
        const a = Math.ceil((1 - up) * (1 - k * 0.6) * 5) / 5;
        p.px(x, y, rampAt(BRIGHT, 0.95 - k * 0.7 - up * 0.3), a * 0.5 * (1 - t * 0.5));
      }
    }
  },
};

const FLOOR = 3.7; // on the ground, over a stair's rift (3.5)
const VIOLETS = [0xe4d8ff, 0xb197fc, 0x8b5cf6];

/** Baked over the scene's next frames, with the body's sheets. */
export function warmRunes(scene: Phaser.Scene): void {
  warmOwn(scene, WRITTEN, OPENED, COLUMN);
}

/** Round the feet at (x, y) as the hero goes. */
export function runesOut(scene: Phaser.Scene, x: number, y: number): void {
  const faint = soft();
  playOwn(scene, WRITTEN, x, y, { depth: FLOOR }).setAlpha(faint ? 0.6 : 1);
  if (calm()) return;
  if (!faint) scene.time.delayedCall(230, () => playOwn(scene, COLUMN, x, y, { depth: 9.8, add: true }));
  const bits = bitsOf(scene);
  const n = faint ? 7 : 16;
  for (let i = 0; i < n; i++) {
    const a = ((i + Math.random()) / n) * Math.PI * 2;
    const r = (INNER + Math.random() * 12) * 2;
    bits.add({
      art: "mote",
      x: x + Math.cos(a) * r,
      y: y + Math.sin(a) * r * SQUASH,
      vz: 50 + Math.random() * 90,
      vx: -Math.cos(a) * 60,
      vy: -Math.sin(a) * 60 * SQUASH,
      wait: Math.random() * 380,
      ms: 420 + Math.random() * 260,
      tint: VIOLETS[i % 3],
      depth: 10.65,
    });
  }
}

/** Round the feet at (x, y) as the hero comes, and a while after. */
export function runesIn(scene: Phaser.Scene, x: number, y: number): void {
  const faint = soft();
  playOwn(scene, OPENED, x, y, { depth: FLOOR }).setAlpha(faint ? 0.6 : 1);
  if (calm()) return;
  if (!faint) scene.time.delayedCall(120, () => playOwn(scene, COLUMN, x, y, { depth: 9.8, add: true }));
  const bits = bitsOf(scene);
  const n = faint ? 6 : 14;
  for (let i = 0; i < n; i++) {
    const a = ((i + Math.random()) / n) * Math.PI * 2;
    const off = 70 + Math.random() * 90;
    bits.add({
      art: i % 3 ? "mote" : "twinkle",
      x: x + Math.cos(a) * 14,
      y: y + Math.sin(a) * 14 * SQUASH,
      z: 10 + Math.random() * 30,
      vx: Math.cos(a) * off,
      vy: Math.sin(a) * off * SQUASH,
      vz: 20 + Math.random() * 30,
      drag: 2.2,
      wait: 330 + Math.random() * 80,
      ms: 600 + Math.random() * 500,
      tint: VIOLETS[i % 3],
      depth: 10.65,
    });
  }
}
