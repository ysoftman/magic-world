import type Phaser from "phaser";
import { dice } from "../fxPad";
import { ART_PX, readableCanvas } from "../pixelart";

// What the town's effects are drawn with (townFx.ts): one sheet of small
// frames, painted once a page load in ART_PX cells, the hero's. One texture,
// so every effect of a layer is one Blitter and one batch. White frames are
// tinted by what uses them; the rest have their own colours.

export const TOWN_FX_SHEET = "town-fx";

/** Paints a cell of a frame: its colour 0xRRGGBB and its alpha, 0..1. */
type Put = (x: number, y: number, rgb: number, a?: number) => void;
interface FrameArt {
  name: string;
  w: number;
  h: number;
  draw: (put: Put) => void;
}

const WHITE = 0xffffff;

// a frame from rows of letters, each a colour of `palette`
const grid = (name: string, rows: readonly string[], palette: Record<string, number>): FrameArt => ({
  name,
  w: Math.max(...rows.map((r) => r.length)),
  h: rows.length,
  draw: (put) => {
    for (const [y, row] of rows.entries()) for (let x = 0; x < row.length; x++) if (row[x] in palette) put(x, y, palette[row[x]]);
  },
});

// Chimney smoke, a puff's life in SMOKE_STAGES pictures: a tight ball, lit
// from the upper left like the houses, that swells and breaks up at its rim.
export const SMOKE_STAGES = 6;
const SMOKE_R = [2, 3, 4, 5, 6, 6.6];
const smoke = (stage: number, seed: number): FrameArt => {
  const r = SMOKE_R[stage];
  const n = Math.ceil(r) * 2 + 1;
  const mid = (n - 1) / 2;
  // three lobes round the middle, so no puff is a plain disc
  const lobes = [0, 1, 2].map((i) => {
    const a = (i / 3 + dice(seed * 9 + stage, i) * 0.2) * Math.PI * 2;
    return [Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.3, r * (0.56 + 0.12 * dice(seed, i))];
  });
  return {
    name: `smoke-${seed}-${stage}`,
    w: n,
    h: n,
    draw: (put) => {
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const [dx, dy] = [x - mid, y - mid];
          const depth = Math.max(...lobes.map(([lx, ly, lr]) => 1 - Math.hypot(dx - lx, dy - ly) / lr));
          if (depth < 0) continue;
          // the last two pictures come apart from the rim in
          if (stage > 3 && depth < (stage - 3) * 0.24 && dice(y * 32 + x, seed * 9 + stage) < 0.55) continue;
          const lit = (-dx * 0.6 - dy) / r + depth * 0.2;
          put(x, y, lit > 0.42 ? 0xffffff : lit > -0.25 ? 0xdedce6 : 0xb6b3c4);
        }
    },
  };
};

// A round light, white: full in the middle and stepping out to nothing in
// sixteenths, as NightOverlay's glows do.
const halo = (r: number): FrameArt => ({
  name: `halo-${r}`,
  w: r * 2,
  h: r * 2,
  draw: (put) => {
    for (let y = 0; y < r * 2; y++)
      for (let x = 0; x < r * 2; x++) {
        const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
        const a = d < 1 ? Math.round((1 - d) ** 2 * 16) / 16 : 0;
        if (a > 0) put(x, y, WHITE, a);
      }
  },
});

// Light lying on the ground, white: a lamp's round pool, seen from as high as
// the map is, half as deep as it is wide...
const pool = (name: string, w: number, h: number): FrameArt => ({
  name,
  w,
  h,
  draw: (put) => {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const d = Math.hypot((x + 0.5 - w / 2) / (w / 2), (y + 0.5 - h / 2) / (h / 2));
        const a = d < 1 ? Math.round((1 - d) ** 1.3 * 12) / 12 : 0;
        if (a > 0) put(x, y, WHITE, a);
      }
  },
});
// ...and a window's, thrown out from the wall: its two panes side by side,
// spreading and fading as they go, the bar between them a shadow
const WINDOW_POOL: FrameArt = {
  name: "pool-window",
  w: 30,
  h: 17,
  draw: (put) => {
    for (let y = 0; y < 17; y++) {
      const half = 7 + y * 0.45;
      for (let x = 0; x < 30; x++) {
        const dx = Math.abs(x + 0.5 - 15);
        if (dx > half || dx < 0.6 + y * 0.03) continue;
        // the cross bar's shadow
        if (y === 7) continue;
        const edge = Math.min(1, (half - dx + 0.6) / 2.4);
        const a = Math.round((1 - y / 17) * edge * 10) / 10;
        if (a > 0) put(x, y, WHITE, a);
      }
    }
  },
};

const LANTERN = { k: 0x14101c, i: 0x3a3646, I: 0x5c566c };
// hung under a signpost's board, by its ring
const LANTERN_ROWS = ["..k..", ".kIk.", "kIiik", "kg1gk", "k121k", "kg1gk", "kiiik", ".kkk."];

const MOTH = { w: 0xe8d8b0, d: 0x7a6650 };

// a twinkle: a point, its four arms out and in
const twinkle = (stage: number): FrameArt => ({
  name: `glint-${stage}`,
  w: 7,
  h: 7,
  draw: (put) => {
    const arm = [0, 1, 3, 2][stage];
    put(3, 3, WHITE);
    for (let i = 1; i <= arm; i++)
      for (const [x, y] of [
        [i, 0],
        [-i, 0],
        [0, i],
        [0, -i],
      ])
        put(3 + x, 3 + y, WHITE, 1 - (i - 1) / 3);
  },
});

// A wisp of cold air lying along the ground: long, low, ragged at its rim.
const mist = (i: number): FrameArt => {
  const [w, h] = [16 + i * 3, 5 + (i % 2)];
  return {
    name: `mist-${i}`,
    w,
    h,
    draw: (put) => {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const u = (x + 0.5) / w;
          // the band's own height swells and thins along it
          const half = (0.25 + 0.75 * Math.sin(u * Math.PI)) * (h / 2) * (0.75 + 0.25 * Math.sin(u * 9 + i * 2));
          const d = Math.abs(y + 0.5 - h / 2) / half;
          if (d < 1) put(x, y, WHITE, Math.round((1 - d * 0.7) * 5) / 5);
        }
    },
  };
};

const FRAMES: readonly FrameArt[] = [
  ...[0, 1].flatMap((seed) => Array.from({ length: SMOKE_STAGES }, (_, stage) => smoke(stage, seed))),
  halo(9),
  halo(15),
  halo(22),
  pool("pool-lamp", 34, 15),
  pool("pool-hearth", 60, 22),
  WINDOW_POOL,
  { name: "dot", w: 1, h: 1, draw: (put) => put(0, 0, WHITE) },
  {
    name: "dot-2",
    w: 2,
    h: 2,
    draw: (put) => {
      for (const i of [0, 1, 2, 3]) put(i % 2, i >> 1, WHITE);
    },
  },
  {
    name: "dash-v",
    w: 1,
    h: 3,
    draw: (put) => {
      for (const [y, a] of [0.5, 1, 0.7].entries()) put(0, y, WHITE, a);
    },
  },
  grid("lantern", LANTERN_ROWS, { ...LANTERN, g: 0x4a5266, 1: 0x6d788e, 2: 0x8b96aa }),
  grid("lantern-lit", LANTERN_ROWS, { ...LANTERN, g: 0xf59e2e, 1: 0xffd25e, 2: 0xfff6cf }),
  // wings up, half way and flat
  grid("moth-0", ["w.w", ".d."], MOTH),
  grid("moth-1", ["w.w", "wdw"], MOTH),
  grid("moth-2", ["...", "wdw"], MOTH),
  ...[0, 1, 2, 3].map(twinkle),
  ...[0, 1, 2, 3].map(mist),
  // a bar of iron on the anvil, white: hot or cooling by its tint
  {
    name: "iron",
    w: 8,
    h: 2,
    draw: (put) => {
      for (let i = 0; i < 16; i++) put(i % 8, i >> 3, i < 8 ? WHITE : 0xc8c8c8);
    },
  },
];

const SHEET_W = 512;

/** The sheet, painted the first time, a few frames a piece (fx.ts warmWork), and the game's from then on. */
export function* bakeTownFx(scene: Phaser.Scene): Generator<void, void> {
  if (scene.textures.exists(TOWN_FX_SHEET)) return;
  // rows of frames as tall as their tallest, the tall ones first, a clear px between
  const placed: Array<{ art: FrameArt; x: number; y: number }> = [];
  let [x, y, row] = [0, 0, 0];
  for (const art of [...FRAMES].sort((a, b) => b.h - a.h)) {
    const [w, h] = [art.w * ART_PX, art.h * ART_PX];
    if (x + w > SHEET_W) [x, y, row] = [0, y + row + 1, 0];
    placed.push({ art, x, y });
    x += w + 1;
    row = Math.max(row, h);
  }
  const canvas = readableCanvas(SHEET_W, y + row);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(canvas.width, canvas.height);
  const out = new Uint32Array(image.data.buffer);
  for (const [i, { art, x: left, y: top }] of placed.entries()) {
    if (i % 4 === 3) yield;
    art.draw((cx, cy, rgb, a = 1) => {
      if (cx < 0 || cy < 0 || cx >= art.w || cy >= art.h) return;
      const texel = ((Math.round(a * 255) << 24) | ((rgb & 0xff) << 16) | (rgb & 0xff00) | (rgb >> 16)) >>> 0;
      for (let i = 0; i < ART_PX * ART_PX; i++)
        out[(top + cy * ART_PX + Math.floor(i / ART_PX)) * canvas.width + left + cx * ART_PX + (i % ART_PX)] = texel;
    });
  }
  ctx.putImageData(image, 0, 0);
  const texture = scene.textures.addCanvas(TOWN_FX_SHEET, canvas);
  if (texture) for (const { art, x: left, y: top } of placed) texture.add(art.name, 0, left, top, art.w * ART_PX, art.h * ART_PX);
}
