import { dice, type Pad, rampAt } from "../fxPad";
import type { OwnFx } from "./fxKit";

// What moves in the volcano, the cave and the abyss (deepFx.ts places it),
// drawn a cell to ART_PX. Every ramp runs from the hot or near end to the
// dark one.

const LAVA = [0xfff3c0, 0xffd35a, 0xff9a2e, 0xf2601c, 0xb8330f, 0x6e1c10];
const TAU = Math.PI * 2;

// a drop thrown up from the floor: how high it is at `t`, 0 once it is down
const thrown = (t: number, up: number, flight: number): number => (t >= flight ? 0 : (4 * up * t * (flight - t)) / (flight * flight));

/** A blister on the lava bursts and throws a few drops, each leaving a ring. */
export const LAVA_SPIT: OwnFx = {
  key: "deep-lava-spit",
  w: 34,
  h: 30,
  ox: 17,
  oy: 25,
  frames: 11,
  ms: 720,
  draw: (p, t) => {
    if (t < 0.28) {
      const k = t / 0.28;
      p.disc(0, 0, 2 + 3 * k, LAVA[3], 1, 1 + 2.4 * k);
      p.disc(0, -k, 1 + 2 * k, LAVA[1], 1, 0.6 + 1.6 * k);
      return;
    }
    const s = (t - 0.28) / 0.72;
    if (s < 0.45) p.ring(0, 0, 4 + 9 * s, rampAt(LAVA, 0.2 + s), 0.9 - s * 1.6, 1, 2 + 4 * s);
    for (let i = 0; i < 7; i++) {
      const flight = 0.5 + dice(i, 1) * 0.4;
      const dx = (i / 6 - 0.5) * 22 + (dice(i) - 0.5) * 4;
      const x = dx * Math.min(1, s / flight);
      const y = -thrown(s, 9 + dice(i, 2) * 13, flight);
      if (s < flight) {
        p.px(x, y, rampAt(LAVA, 0.1 + s * 0.6));
        p.px(x, y + 1, rampAt(LAVA, 0.35 + s * 0.6));
        if (i % 2) p.px(x + 1, y, rampAt(LAVA, 0.3 + s * 0.6));
      } else {
        const r = (s - flight) / Math.max(0.05, 1 - flight);
        p.ring(dx, 0, 1 + 2.5 * r, LAVA[1], 0.8 * (1 - r), 1, 0.7 + 1.2 * r);
      }
    }
  },
};

/** A short column of lava thrown up out of a pool, and its rain. */
export const LAVA_JET: OwnFx = {
  key: "deep-lava-jet",
  w: 56,
  h: 62,
  ox: 28,
  oy: 54,
  frames: 20,
  ms: 1500,
  draw: (p, t, frame) => {
    const rise = Math.min(1, t / 0.2);
    const fall = Math.min(1, Math.max(0, (t - 0.45) / 0.3));
    const top = 40 * (1 - (1 - rise) ** 3) * (1 - fall) ** 2 * (1 + 0.06 * Math.sin(frame * 2.1));
    // the pool heaves round its foot
    const heave = Math.max(0, 1 - Math.max(0, t - 0.6) / 0.4);
    p.disc(0, 0, 11 * heave * rise, LAVA[4], 0.9, 4 * heave * rise);
    p.disc(0, 0, 8 * heave * rise, LAVA[2], 1, 2.8 * heave * rise);
    for (let y = 0; y <= top && top > 1; y++) {
      const k = y / top;
      const sway = Math.sin(y * 0.3 - frame * 1.3) * (0.5 + k * 1.4);
      const half = (4.2 * (1 - k) ** 0.7 + 1.6 + 1.7 * Math.sin(k * 9 - frame * 1.7) * k) * (1 - fall * 0.5);
      for (let x = -Math.ceil(half); x <= half; x++) {
        const d = Math.abs(x) / (half + 0.5);
        if (d <= 1) p.px(x + sway, -y, rampAt(LAVA, d * d * 0.55 + k * 0.28 + 0.02));
      }
    }
    for (let i = 0; i < 22; i++) {
      const born = 0.08 + dice(i, 1) * 0.42;
      const flight = 0.3 + dice(i, 2) * 0.18;
      const s = t - born;
      if (s < 0) continue;
      const dx = (dice(i) - 0.5) * 46;
      const x = dx * Math.min(1, s / flight);
      if (s < flight) {
        const y = -thrown(s, 22 + dice(i, 3) * 28, flight);
        const c = 0.05 + (s / flight) * 0.6;
        p.px(x, y, rampAt(LAVA, c));
        p.px(x, y + (s < flight / 2 ? 1 : -1), rampAt(LAVA, c + 0.2));
        if (i % 3 === 0) p.px(x + 1, y, rampAt(LAVA, c + 0.15));
      } else {
        const r = (s - flight) / 0.14;
        if (r < 1) p.ring(dx, 0, 0.8 + 2.4 * r, LAVA[2], 0.8 * (1 - r), 1, 0.6 + 1.1 * r);
      }
    }
  },
};

/** Hot sparks let go by the lava, winding up. */
export const LAVA_SPARKS: OwnFx = {
  key: "deep-lava-sparks",
  w: 26,
  h: 58,
  ox: 13,
  oy: 55,
  frames: 22,
  ms: 2000,
  draw: (p, t) => {
    for (let i = 0; i < 5; i++) {
      const s = (t - dice(i, 1) * 0.3) / 0.7;
      if (s <= 0 || s >= 1) continue;
      const at = (k: number): [number, number] => [
        (dice(i) - 0.5) * 14 + Math.sin(k * (5 + 4 * dice(i, 2)) + i) * (1 + 4 * k),
        -(26 + 24 * dice(i, 3)) * k ** 0.8,
      ];
      const [x, y] = at(s);
      const [tx, ty] = at(Math.max(0, s - 0.05));
      p.px(tx, ty, LAVA[4], 0.6 * (1 - s));
      p.px(x, y, rampAt(LAVA, s * 0.8), s > 0.75 ? 0.6 : 1);
    }
  },
};

// Wisps let go one after another at the mouth, each spreading as it climbs.
function plume(p: Pad, t: number, ramp: readonly number[], many: number, up: number, thick: number): void {
  for (let i = 0; i < many; i++) {
    const s = (t + i / many) % 1;
    const x = (dice(i) - 0.5) * 5 + Math.sin(s * 5 + i * 2.1) * 3 * s + s * 4;
    const a = thick * Math.min(1, s * 7) * (1 - s) ** 1.2;
    p.disc(x, -up * s, 1.8 + s * 4.6, rampAt(ramp, s), a, 1.5 + s * 3.4);
  }
}

/** Steam out of a crack in the ash, lit from under at its foot. */
export const STEAM: OwnFx = {
  key: "deep-steam",
  w: 32,
  h: 46,
  ox: 13,
  oy: 41,
  frames: 20,
  ms: 2600,
  loop: true,
  draw: (p, t) => plume(p, t, [0xe08a58, 0xb49a92, 0xa29aa0, 0x8f8b96, 0x7e7c8a], 9, 34, 0.55),
};

/** Grit shaken loose: hops on the spot and lies still again. */
export const GRIT_HOP: OwnFx = {
  key: "deep-grit-hop",
  w: 34,
  h: 24,
  ox: 17,
  oy: 17,
  frames: 9,
  ms: 520,
  draw: (p, t) => {
    for (let i = 0; i < 11; i++) {
      const x = (dice(i) - 0.5) * 26 + (dice(i, 1) - 0.5) * 6 * t;
      const floor = (dice(i, 2) - 0.5) * 11;
      const up = thrown(t, 3 + dice(i, 3) * 7, 0.4 + dice(i, 4) * 0.35);
      const a = t > 0.75 ? (1 - t) * 4 : 1;
      if (up > 1) p.px(x, floor + 1, 0x141016, 0.35);
      p.px(x, floor - up, i % 3 ? 0x7c727a : 0xa89c9a, a);
      if (i % 3 === 0) {
        p.px(x + 1, floor - up, 0x5a525a, a);
        p.px(x, floor - up + 1, 0x443d46, a);
      }
    }
  },
};

/** Grit coming off the cave's roof: a thread of it, and a puff where it lands. */
export const ROOF_DUST: OwnFx = {
  key: "deep-roof-dust",
  w: 24,
  h: 72,
  ox: 12,
  oy: 66,
  frames: 20,
  ms: 1500,
  draw: (p, t) => {
    const fall = 0.34;
    for (let i = 0; i < 16; i++) {
      const born = dice(i, 1) ** 1.4 * 0.5;
      const s = (t - born) / fall;
      if (s < 0) continue;
      const x = (dice(i) - 0.5) * 6;
      if (s < 1) {
        const y = -62 * (1 - s * s);
        const a = Math.min(1, s * 5) * 0.9;
        p.px(x, y, i % 4 ? 0xa39a8c : 0xcfc4b0, a);
        if (s > 0.3) p.px(x, y - 1, 0x8b8478, a * 0.45);
        if (i % 5 === 0) p.px(x + 1, y, 0x6d675e, a);
      } else if (s < 1.7) {
        // it bounces, once and low
        const b = (s - 1) / 0.7;
        p.px(x + (dice(i) - 0.5) * 9 * b, -thrown(b, 3, 1), 0xa39a8c, 1 - b);
      }
    }
    const puff = (t - 0.4) / 0.6;
    if (puff > 0 && puff < 1)
      for (let i = 0; i < 6; i++)
        p.disc((i - 2.5) * (1 + 2.4 * puff), -1 - 2.4 * puff * dice(i), 1.2 + 1.8 * puff, 0x9a9184, 0.3 * (1 - puff), 1 + puff);
  },
};

/** What a torch spits: two or three sparks at a time, over and over. */
export const TORCH_SPARKS: OwnFx = {
  key: "deep-torch-sparks",
  w: 24,
  h: 42,
  ox: 12,
  oy: 38,
  frames: 30,
  ms: 3000,
  loop: true,
  draw: (p, t) => {
    for (let i = 0; i < 8; i++) {
      const s = ((t + dice(i, 1)) % 1) / 0.36;
      if (s >= 1) continue;
      const x = (dice(i) - 0.5) * 6 + Math.sin(s * 6 + i) * (1 + 3 * s) + (dice(i, 2) - 0.4) * 6 * s;
      const y = -(18 + 16 * dice(i, 3)) * s;
      p.px(x, y + 1, LAVA[4], 0.5 * (1 - s));
      p.px(x, y, rampAt(LAVA, 0.1 + s * 0.75), s > 0.8 ? 0.5 : 1);
    }
  },
};

/** A facet catches the light: a small star that opens and shuts. */
export const GLINT: OwnFx = {
  key: "deep-glint",
  w: 11,
  h: 11,
  ox: 5,
  oy: 5,
  frames: 9,
  ms: 620,
  draw: (p, t) => {
    const k = Math.sin(t * Math.PI);
    const arm = Math.round(4 * k);
    for (let i = 1; i <= arm; i++)
      for (const [x, y] of [
        [i, 0],
        [-i, 0],
        [0, i],
        [0, -i],
      ])
        p.px(x, y, 0x9ff0d2, (1 - i / 5.5) * k);
    if (k > 0.6)
      for (const [x, y] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ])
        p.px(x, y, 0x6fd8bc, 0.5);
    if (k > 0.15) p.px(0, 0, 0xf2fff8, Math.min(1, k * 1.4));
  },
};

// Crystal grown out of the cave's wall: its spars, [x of the foot, lean,
// height, half its width]; the light is on their left. Green and dull next to
// the star shards' blue (StarShards.ts), and with its foot in the stone, so
// none looks as if it could be picked up.
const SPARS: ReadonlyArray<ReadonlyArray<readonly [number, number, number, number]>> = [
  [
    [-4, -0.35, 7, 1.3],
    [4, 0.4, 6, 1.2],
    [0, 0.05, 11, 1.8],
  ],
  [
    [-3, -0.15, 9, 1.6],
    [3, 0.3, 7, 1.4],
  ],
  [
    [-5, -0.45, 5, 1.1],
    [-1, -0.1, 8, 1.5],
    [3, 0.25, 10, 1.6],
    [6, 0.5, 5, 1],
  ],
];
/** The wall crystals, a frame each: a picture, never played. */
export const WALL_CRYSTAL: OwnFx = {
  key: "deep-wall-crystal",
  w: 26,
  h: 18,
  ox: 12,
  oy: 15,
  frames: SPARS.length,
  ms: 1000,
  draw: (p, _t, frame) => {
    p.disc(0, 1, 8, 0x16202a, 0.75, 2);
    for (const [foot, lean, high, half] of SPARS[frame])
      for (let y = 0; y <= high; y++) {
        const wide = y > high - half * 1.6 ? Math.max(0, (high - y) / 1.6) : half;
        const mid = foot + lean * y;
        for (let x = -Math.ceil(wide) - 1; x <= Math.ceil(wide) + 1; x++) {
          if (Math.abs(x) > wide + 1) continue;
          const k = Math.abs(x) > wide ? 0x0f2a30 : x < 0 ? 0x7fd6bd : x === 0 ? 0x46a08f : 0x2a6a68;
          p.px(mid + x, -y, y < 2 ? 0x1f4c50 : k);
        }
      }
  },
};

/** A splinter of the dark lets go of the floor, a rim of light on it, and rises until it is gone. */
export const DARK_SHARD: OwnFx = {
  key: "deep-dark-shard",
  w: 26,
  h: 64,
  ox: 13,
  oy: 60,
  frames: 26,
  ms: 3000,
  draw: (p, t) => {
    for (let i = 0; i < 3; i++) {
      const s = (t - i * 0.12) / 0.76;
      if (s <= 0 || s >= 1) continue;
      const x = (i - 1) * 7 + Math.sin(s * 4 + i * 2) * 2;
      const y = -4 - (30 + 18 * dice(i, 1)) * s ** 1.3;
      const a = Math.min(1, s * 5) * (1 - s) ** 0.6;
      const size = i === 0 ? 3 : i === 1 ? 2 : 1;
      const turn = Math.floor(s * 6 + i) % 2;
      for (let d = -size; d <= size; d++) {
        const w = size - Math.abs(d);
        for (let e = -w; e <= w; e++) {
          // white on the side the light is: the floor's colour is the sprite's tint
          const [dx, dy] = turn ? [d, e] : [e, d];
          const rim = Math.abs(dx) + Math.abs(dy) === size && dx <= 0 && dy <= 0;
          p.px(x + dx, y + dy, rim ? 0xffffff : 0x0d0818, rim ? a * 0.95 : a);
        }
      }
      for (let k = 2; k < 6; k++) p.px(x, y + size + k, 0xffffff, a * 0.35 * (1 - k / 6));
    }
  },
};

// signs, not letters: strokes on five columns read as a K, an S and an X
const RUNES: ReadonlyArray<readonly string[]> = [
  // an eye
  ["...#...", "..#.#..", ".#...#.", "#..#..#", ".#...#.", "..#.#..", "...#..."],
  // falling
  ["#.....#", ".#...#.", "..#.#..", "#..#..#", ".#...#.", "..#.#..", "...#..."],
  // the way in
  ["#######", "#.....#", "#.###.#", "#.#.#.#", "#.#...#", "#.#####", "#......"],
  // a moon over a stone
  [".#####.", "#.....#", "#.....#", ".......", "...#...", "..###..", "...#..."],
  // the stair down
  ["###....", "..#....", "..###..", "....#..", "#...###", ".......", ".#.#.#."],
];
/** Runes cut in the abyss' walls, a frame each, white for the floor's tint: a picture, never played. */
export const RUNE: OwnFx = {
  key: "deep-rune",
  w: 11,
  h: 11,
  ox: 5,
  oy: 5,
  frames: RUNES.length,
  ms: 1000,
  draw: (p, _t, frame) => {
    const cells: Array<[number, number]> = [];
    RUNES[frame].forEach((row, y) => {
      for (const [x, ch] of [...row].entries()) if (ch === "#") cells.push([x - 3, y - 3]);
    });
    for (const [x, y] of cells)
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        p.px(x + dx, y + dy, 0xffffff, 0.18);
    for (const [x, y] of cells) p.px(x, y, 0xffffff);
  },
};
export const RUNE_LOOKS = RUNES.length;

/** Motes running down three arms into a way through (the abyss' stairs and its gate). */
export const INFLOW: OwnFx = {
  key: "deep-inflow",
  w: 80,
  h: 58,
  ox: 40,
  oy: 29,
  frames: 32,
  ms: 3200,
  loop: true,
  draw: (p, t) => {
    for (let i = 0; i < 15; i++) {
      const s = (t + (Math.floor(i / 3) + dice(i) * 0.6) / 5) % 1;
      const at = (k: number): [number, number] => {
        const r = 35 * (1 - k) ** 0.8 + 3;
        const turn = ((i % 3) / 3) * TAU + k * 4.4 + (dice(i, 1) - 0.5) * 0.5;
        return [Math.cos(turn) * r, Math.sin(turn) * r * 0.68];
      };
      const a = Math.min(1, s * 3) * (s > 0.92 ? (1 - s) * 12 : 1);
      for (let b = 7; b >= 1; b--) {
        const [x, y] = at(Math.max(0, s - b * 0.014));
        p.px(x, y, b > 3 ? 0x4b2a86 : 0x7a4fd0, a * 0.75 * (1 - b / 8));
      }
      const [x, y] = at(s);
      p.px(x, y, i % 4 ? 0xb98cf5 : 0xe9d9ff, a);
    }
  },
};

// black at the heart and pale at the skin, as the fire it wakes (propFx.ts PILLAR_FIRE)
const VOID = [0x140a28, 0x2c1658, 0x6a35b8, 0x9f62ec, 0xd3adff];
/** A pillar's fire waking: it leaps up and sinks to the size it keeps. */
export const FIRE_LEAP: OwnFx = {
  key: "deep-fire-leap",
  w: 48,
  h: 84,
  ox: 24,
  oy: 76,
  frames: 18,
  ms: 1100,
  draw: (p, t, frame) => {
    const up = t < 0.3 ? 1 - (1 - t / 0.3) ** 3 : Math.max(0, 1 - (t - 0.3) / 0.6) ** 1.3;
    const top = 66 * up;
    for (let y = 0; y <= top && top > 1; y++) {
      const k = y / top;
      const wave = Math.sin(y * 0.24 - frame * 1.5) * (0.4 + 2.2 * k);
      const half =
        (10 * Math.sin(Math.PI * Math.min(1, 0.3 + k * 0.7)) * (1 - k * 0.55) + 1 * Math.sin(y * 0.7 + frame * 2.3)) * (0.5 + 0.5 * up);
      for (let x = -Math.ceil(half); x <= half; x++) {
        const d = Math.abs(x) / (half + 0.4);
        if (d <= 1) p.px(x + wave, -y, rampAt(VOID, d ** 1.5 + k * 0.2), k > 0.8 ? 0.8 : 1);
      }
    }
    const ring = t / 0.45;
    if (ring < 1) p.ring(0, 2, 6 + 16 * ring, VOID[4], 0.7 * (1 - ring), 1, 2 + 5 * ring);
    for (let i = 0; i < 16; i++) {
      const s = (t - 0.12 - dice(i, 1) * 0.3) / 0.55;
      if (s <= 0 || s >= 1) continue;
      p.px(
        (dice(i) - 0.5) * (12 + 26 * s) + Math.sin(s * 7 + i) * 2,
        -20 - 50 * s * (0.5 + 0.5 * dice(i, 2)),
        rampAt(VOID, 0.99 - s * 0.6),
        1 - s * 0.6,
      );
    }
  },
};
