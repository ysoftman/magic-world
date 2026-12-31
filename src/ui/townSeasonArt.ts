import type { FrameArt } from "./townFrame";

// The frames of the town's seasons and weather (townSeason.ts): the puddles.

// A puddle in the road, a hollow lit from the upper left like the houses: its
// far bank in shade, a lit lip on the near one, and the ground round it wet.
// Three sizes (cells), two outlines of each.
export const PUDDLE_SIZES = [
  [14, 7],
  [20, 9],
  [27, 12],
] as const;
export const PUDDLE_SHAPES = 2;
const WATER = { damp: 0x2a1e18, shade: 0x2e3048, lip: 0x9aa2b8, deep: 0x4a5c82, sky: 0x6a86b0, gleam: 0xe2f0ff };
const ICE = { damp: 0x6a82a4, shade: 0x5e7898, lip: 0xffffff, deep: 0x9cbcd8, sky: 0xc4dcf0, gleam: 0xffffff };
// Its outline: round pools run together, each (x, y, rx, ry) in shares of the size.
const POOLS = [
  [
    [0.4, 0.46, 0.34, 0.36],
    [0.66, 0.57, 0.28, 0.33],
    [0.18, 0.6, 0.13, 0.2],
  ],
  [
    [0.57, 0.5, 0.36, 0.4],
    [0.3, 0.55, 0.24, 0.29],
    [0.82, 0.36, 0.11, 0.18],
  ],
] as const;

const puddle = (kind: "puddle" | "ice", size: number, seed: number): FrameArt => {
  const [w, h] = PUDDLE_SIZES[size];
  const tone = kind === "ice" ? ICE : WATER;
  const water = (x: number, y: number): boolean =>
    POOLS[seed].some(([cx, cy, rx, ry]) => ((x + 0.5 - cx * w) / (rx * w)) ** 2 + ((y + 0.5 - cy * h) / (ry * h)) ** 2 <= 1);
  return {
    name: `${kind}-${size}-${seed}`,
    w,
    h,
    draw: (put) => {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (!water(x, y)) {
            if (water(x - 1, y) || water(x + 1, y) || water(x, y - 1) || water(x, y + 1)) put(x, y, tone.damp, 0.32);
          } else if (!water(x, y - 1)) put(x, y, tone.shade, 0.85);
          else if (!water(x, y + 1)) put(x, y, tone.lip, 0.6);
          else put(x, y, !water(x, y - 2) ? tone.deep : y < h * (0.3 + (x / w) * 0.4) ? tone.sky : tone.deep, 0.85);
        }
      // a glint or two of the sky; on ice, a crack
      const [gx, gy] = [Math.round(w * (seed ? 0.54 : 0.3)), Math.round(h * 0.42)];
      for (let i = 0; i < 2 + size; i++) put(gx + i, gy, tone.gleam, 0.8);
      put(gx - 2 + seed, gy + 2, tone.gleam, 0.55);
      if (kind === "ice")
        for (let i = 0; i < 3 + size * 2; i++) put(Math.round(w * 0.68) - i, Math.round(h * 0.34) + (i >> 1) + seed, tone.shade, 0.6);
    },
  };
};

// a bead of water off an eave: a tail and a bright head
const DRIP: FrameArt = {
  name: "drip",
  w: 2,
  h: 4,
  draw: (put) => {
    put(0, 0, 0xbcd8fc, 0.45);
    put(0, 1, 0xbcd8fc, 0.75);
    put(0, 2, 0xffffff);
    put(1, 2, 0xbcd8fc);
    put(0, 3, 0x8ab4ec);
    put(1, 3, 0x8ab4ec);
  },
};

export const SEASON_FRAMES: readonly FrameArt[] = [
  DRIP,
  ...(["puddle", "ice"] as const).flatMap((kind) =>
    PUDDLE_SIZES.flatMap((_, size) => Array.from({ length: PUDDLE_SHAPES }, (_, seed) => puddle(kind, size, seed))),
  ),
];
