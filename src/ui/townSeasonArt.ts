import { type FrameArt, grid, type Put } from "./townFrame";

// The frames of the town's seasons and weather (townSeason.ts): the puddles,
// and what goes up on a festival's day.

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

// A string of little flags, as wide as a house's eaves (cells), sagging in the
// middle; its three pictures lean the tips left, down and right.
export const BUNTING_W = 58;
const CORD = 0x3a2a22;
const FLAGS = [0xe8503c, 0xf6c83c, 0x3c8ce0, 0x50b45c, 0xf4ecdc];
const sagAt = (x: number, w: number, deep: number): number => Math.round((4 * deep * x * (w - 1 - x)) / (w - 1) ** 2);
const cord = (put: Put, w: number, deep: number, rgb = CORD): void => {
  for (let x = 0; x < w; x++) put(x, sagAt(x, w, deep), rgb);
};
const bunting = (lean: number): FrameArt => ({
  name: `bunting-${lean + 1}`,
  w: BUNTING_W,
  h: 10,
  draw: (put) => {
    cord(put, BUNTING_W, 3);
    for (let i = 0; i < 8; i++) {
      const left = 2 + i * 7;
      const top = sagAt(left + 2, BUNTING_W, 3) + 1;
      const tone = FLAGS[i % FLAGS.length];
      for (const [y, [from, to]] of [
        [0, 4],
        [0, 4],
        [1, 3],
        [1, 3],
        [2, 2],
      ].entries()) {
        const shift = y > 1 ? lean : 0;
        for (let x = from; x <= to; x++) put(left + x + shift, top + y, tone, x === to && to > from ? 0.75 : 1);
      }
    }
  },
});

// a pennant on a stake, for the pond's side
export const PENNANTS = 3;
const pennant = (tone: number, lean: number): FrameArt => ({
  name: `pennant-${tone}-${lean}`,
  w: 9,
  h: 18,
  draw: (put) => {
    const cloth = FLAGS[tone];
    for (let y = 1; y < 17; y++) {
      put(1, y, 0xb07a44);
      put(2, y, 0x5a3820);
    }
    put(1, 0, 0xffe680);
    put(2, 0, 0xc89828);
    // shade under the foot
    for (let x = 0; x < 5; x++) put(x, 17, 0x101820, 0.45);
    for (const [y, long] of [2, 4, 6, 6, 4, 2].entries()) {
      for (let x = 0; x < long; x++) {
        const lift = x > 2 ? Math.round(Math.sin(lean * 2.1 + x * 0.9)) : 0;
        put(3 + x, 1 + y + lift, cloth, y > 3 ? 0.8 : 1);
      }
    }
  },
});

// A straw swag along the farm's rail, four dips of it, pumpkin-coloured knots between.
export const GARLAND_W = 94;
const STRAW = [0xf4d468, 0xd8a838, 0x9a701c];
const PUMPKIN_ROWS = ["..gg..", ".dood.", "dOooOd", "doooOd", ".dddd."];
const PUMPKIN = { g: 0x4a7a2c, d: 0x8a3a14, o: 0xf28a24, O: 0xd86a18 };
const GARLAND: FrameArt = {
  name: "garland",
  w: GARLAND_W,
  h: 10,
  draw: (put) => {
    for (let x = 0; x < GARLAND_W; x++) {
      const u = (((x - 3) % 22) + 22) % 22;
      const y = 1 + Math.round(Math.sin((u / 22) * Math.PI) * 4);
      put(x, y, STRAW[(x >> 1) % 2]);
      put(x, y + 1, STRAW[((x + 2) >> 1) % 2 ? 1 : 2]);
      put(x, y + 2, STRAW[2], (x % 3 ? 0 : 1) * 0.9);
    }
    const knot = grid("", PUMPKIN_ROWS, PUMPKIN);
    for (let i = 0; i < 5; i++) knot.draw((x, y, rgb) => put(i * 22 + x, y, rgb));
  },
};
const SHEAF = grid("sheaf", [".dyd.", ".ddd.", "dyYyd", "yYyYd", "dyYyd", ".rrr.", ".yYd.", "dyYyd", "yYdYy", "yd.dy", "y...y"], {
  y: 0xf4d468,
  Y: 0xd8a838,
  d: 0x9a701c,
  r: 0xc8402c,
});

// The GAMBLER's bulbs: a wire, and a star lit or dark
export const WIRE_W = 58;
const WIRE: FrameArt = { name: "wire", w: WIRE_W, h: 6, draw: (put) => cord(put, WIRE_W, 4, 0x2c2030) };
const STAR_ROWS = ["..k..", ".kyk.", "kyWyk", ".kyk.", ".k.k."];
const STARS: readonly FrameArt[] = [
  grid("star-on", STAR_ROWS, { k: 0x8a5410, y: 0xffd848, W: 0xffffff }),
  grid("star-off", STAR_ROWS, { k: 0x2c2030, y: 0x7a5a30, W: 0x9a7a48 }),
];

export const FEAST_FRAMES: readonly FrameArt[] = [
  ...[-1, 0, 1].map(bunting),
  ...Array.from({ length: PENNANTS }, (_, tone) => [0, 1, 2].map((lean) => pennant(tone, lean))).flat(),
  GARLAND,
  SHEAF,
  WIRE,
  ...STARS,
];

// What lies under the trees: leaves in autumn and petals in spring, white to
// be tinted. And the winter's clod off a roof, the summer's dragonfly.
export const LEAVES = 3;
const LIT = { l: 0xffffff, d: 0xa8a8a8 };
const FLY = { k: 0x14243c, w: 0xd8f4ff, t: 0x2a90d8, b: 0x48d0f0, h: 0x2a5078 };
export const SEASON_BITS: readonly FrameArt[] = [
  grid("fall-0", ["ll..", "llld", ".ldd"], LIT),
  grid("fall-1", ["..ll", "llld", "ld.."], LIT),
  grid("fall-2", [".l.", "lll", "ldd", ".d."], LIT),
  grid("petal-0", ["ll", ".d"], LIT),
  grid("petal-1", [".l", "ld"], LIT),
  grid("clod", [".ww..", "wwwso", "oswso", ".oo.."], { w: 0xffffff, s: 0xc4d4ec, o: 0x8a9cc4 }),
  // seen from above, heading right: wings out, and swept back
  grid(
    "fly-0",
    ["......kwk.kwk.", ".......kwkwk..", "kkkkkkkkkkkkk.", "ktbttbttbbbhhk", "kkkkkkkkkkkkk.", ".......kwkwk..", "......kwk.kwk."],
    FLY,
  ),
  grid(
    "fly-1",
    ["..............", ".....kwk.kwk..", "kkkkkkwwkwwkk.", "ktbttbttbbbhhk", "kkkkkkwwkwwkk.", ".....kwk.kwk..", ".............."],
    FLY,
  ),
];

export const SEASON_FRAMES: readonly FrameArt[] = [
  DRIP,
  ...FEAST_FRAMES,
  ...SEASON_BITS,
  ...(["puddle", "ice"] as const).flatMap((kind) =>
    PUDDLE_SIZES.flatMap((_, size) => Array.from({ length: PUDDLE_SHAPES }, (_, seed) => puddle(kind, size, seed))),
  ),
];
