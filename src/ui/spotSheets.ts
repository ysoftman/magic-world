import { dice, type Pad, rampAt } from "../fxPad";
import type { OwnFx } from "./fxKit";

// The pictures of the field spots' effects (spotFx.ts plays them): a shrine's
// motes and the light its blessing raises round the hero, a seal's plates, its
// smoke and its breaking, a nest's breath, a star shard taken, a treasure's
// gold. Each is drawn cell by cell on fxPad's board; no Phaser in here, so
// tests/unit/spotSheets can draw them all.
//
// A ring or a blade of light goes by thinning (alpha), never by dropping
// every other cell: at one cell wide that reads as a dotted line.

/** Dark to bright, six steps: the last is the heart of a light. */
export type Ramp = readonly [number, number, number, number, number, number];
export const RAMPS = {
  /** a lit rune's, the SHRINE tag's #7dd3fc in it */
  blue: [0x0c2a4a, 0x1d5f96, 0x38a3e0, 0x7dd3fc, 0xc8efff, 0xffffff],
  gold: [0x5c3008, 0x9a5a0e, 0xd48e18, 0xf5b92c, 0xffe27a, 0xfff8dc],
  fury: [0x5a1410, 0xa61b16, 0xe23b1a, 0xfb8a2e, 0xffc56b, 0xfff1d0],
  /** sandstone: a paler stone is lost on the snow, where its shrine stands */
  stone: [0x35241a, 0x674a33, 0x9a7350, 0xcaa274, 0xe9d0a4, 0xfff6e2],
  lore: [0x2e1065, 0x5425a8, 0x7f4ae0, 0xa98bfa, 0xd6c7ff, 0xf6f1ff],
  /** a shut seal's, its tag's #f87171 in it */
  red: [0x3f0a0e, 0x7f1d1d, 0xc42424, 0xf87171, 0xfca5a5, 0xffe4e0],
  /** a rune plate awake (Seal.ts PLATE_LIT_PALETTE) */
  amber: [0x5a1c08, 0xa83a0c, 0xe8651a, 0xfb923c, 0xfdc58a, 0xfff1dc],
  star: [0x1e2a5e, 0x3560b0, 0x5f97e6, 0x8ecbff, 0xd0ecff, 0xffffff],
  /** a star shard's on snow (StarShards.ts SNOW_MOTE_PALETTE): dark at the heart */
  deep: [0x5b8fe0, 0x3f6fc8, 0x2f55b0, 0x2f55b0, 0x1e3a8a, 0x0b1440],
  /** gold on snow, where no light reads: as `deep`, dark at the heart */
  brass: [0xe8a83a, 0xc98420, 0xa8640f, 0x8f520c, 0x7a430a, 0x5c3008],
  /** the PEDDLER's flask */
  lilac: [0x4a0f3c, 0x8a1f6e, 0xd43fa8, 0xf58bd2, 0xffd0f0, 0xffffff],
  green: [0x0f3a2a, 0x1c6b4a, 0x2fa574, 0x5eead4, 0xb9f7e6, 0xffffff],
} satisfies Record<string, Ramp>;
export type RampName = keyof typeof RAMPS;

const TAU = Math.PI * 2;
const clamp = (u: number): number => Math.max(0, Math.min(1, u));
const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));
// 0 at a, 1 halfway, 0 again at b
const swell = (t: number, a: number, b: number): number => Math.sin(Math.PI * seg(t, a, b));
const out = (u: number): number => 1 - (1 - u) ** 3;

// a soft light in ten steps, an ellipse's where `ry` is given
function halo(p: Pad, x: number, y: number, rx: number, color: number, a: number, ry = rx): void {
  if (a <= 0.02) return;
  for (let dy = -Math.ceil(ry); dy <= ry; dy++)
    for (let dx = -Math.ceil(rx); dx <= rx; dx++) {
      const d = Math.hypot(dx / rx, dy / ry);
      if (d < 1) p.px(x + dx, y + dy, color, (a * Math.round((1 - d) ** 1.7 * 10)) / 10);
    }
}

// a ring lying on the floor: a bright edge and a dimmer one inside it
function hoop(p: Pad, x: number, y: number, r: number, squash: number, c: Ramp, a: number): void {
  if (r < 1.5 || a <= 0.02) return;
  p.ring(x, y, r, c[4], a, 1, Math.max(1, r * squash));
  if (r > 4) p.ring(x, y, r - 1, c[2], a * 0.55, 1, Math.max(1, (r - 1) * squash));
}

// light standing on (x, y), solid at its foot and thinning upward
function blade(p: Pad, x: number, y: number, h: number, c: Ramp, a: number): void {
  for (let d = 0; d < h; d++) {
    const u = d / h;
    p.px(x, y - d, u < 0.2 ? c[5] : u < 0.5 ? c[4] : c[3], a * (1 - u));
  }
}

// a four-point twinkle, its arms cooling to their tips
function twinkle(p: Pad, x: number, y: number, arm: number, c: Ramp, a = 1): void {
  if (arm < 0.5 || a <= 0) return;
  const n = Math.round(arm);
  for (let d = n; d >= 1; d--) {
    const tone = d / n > 0.7 ? c[3] : d / n > 0.35 ? c[4] : c[5];
    for (const [dx, dy] of [
      [d, 0],
      [-d, 0],
      [0, d],
      [0, -d],
    ])
      p.px(x + dx, y + dy, tone, a);
  }
  if (n >= 4)
    for (const [dx, dy] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ])
      p.px(x + dx, y + dy, c[4], a);
  p.px(x, y, c[5], a);
}

// a small picture in a ramp's steps ("0" dark .. "5" bright), its middle on (x, y)
function stamp(p: Pad, rows: readonly string[], x: number, y: number, c: Ramp, a: number): void {
  const [left, top] = [Math.round(x - rows[0].length / 2), Math.round(y - rows.length / 2)];
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] !== ".") p.px(left + i, top + j, c[Number(row[i])], a);
  });
}

interface Puff {
  x: number;
  y: number;
  r: number;
  /** 0..1, how much of it is left */
  a: number;
}
// Smoke, dust or breath: the puffs run together into one body, denser where
// they meet and lit from above in three `tones` (dark to pale). Laid one over
// another, see-through discs read as soap bubbles.
function cloud(p: Pad, puffs: readonly Puff[], tones: readonly [number, number, number], most: number): void {
  const live = puffs.filter((q) => q.a > 0.02 && q.r > 0.5);
  if (!live.length) return;
  const x0 = Math.floor(Math.min(...live.map((q) => q.x - q.r)));
  const x1 = Math.ceil(Math.max(...live.map((q) => q.x + q.r)));
  const y0 = Math.floor(Math.min(...live.map((q) => q.y - q.r)));
  const y1 = Math.ceil(Math.max(...live.map((q) => q.y + q.r)));
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      let thick = 0;
      let above = 0;
      for (const q of live) {
        const k = 1 - ((x - q.x) ** 2 + (y - q.y) ** 2) / (q.r * q.r);
        if (k <= 0) continue;
        thick += k * q.a;
        above += (k * q.a * (q.y - y)) / q.r;
      }
      if (thick < 0.12) continue;
      const lit = above / thick;
      p.px(x, y, tones[lit > 0.3 ? 2 : lit > -0.15 ? 1 : 0], (most * Math.min(4, Math.ceil(thick * 5))) / 4);
    }
}

// ---- what a blessing is made of: also what flies out of the shrine (spotFx.ts BITS)

const FLAME = [
  ["..2..", ".23..", ".243.", "23542", "24553", ".343."],
  ["..2..", "..32.", ".342.", "23542", "34552", ".343."],
];
const CHIP = [
  [".554..", "554432", "543321", ".3221.", "..11.."],
  ["..55..", ".55443", "544332", "43221.", ".211.."],
];
const COIN = [
  [".444.", "45532", "45532", "45432", ".322."],
  [".44.", "4532", "4532", "4432", ".32."],
  [".4.", "45.", "43.", "43.", ".2."],
  [".44.", "2354", "2354", "2344", ".23."],
];
const RUNE = [
  ["5.4", ".5.", "454", "3.3"],
  ["554", "..4", ".4.", "443"],
  [".5.", "4.4", ".4.", ".3."],
  ["5..", "554", "4.4", "..3"],
];
const SPLINTER = [["..5.", ".553", ".543", "5432", "543.", ".32."]];
const STICK = [
  ["44..", ".432", "..32"],
  ["..44", "234.", "32.."],
];
export const SHAPES = { flame: FLAME, chip: CHIP, coin: COIN, rune: RUNE, splinter: SPLINTER, stick: STICK };
export type ShapeName = keyof typeof SHAPES;

/** Shape `name`'s picture `frame` on `p`, its middle on (x, y). */
export function drawShape(p: Pad, name: ShapeName, frame: number, x: number, y: number, c: Ramp, a = 1): void {
  const pictures = SHAPES[name];
  stamp(p, pictures[Math.floor(frame) % pictures.length], x, y, c, a);
}
export { halo as drawHalo, twinkle as drawTwinkle };

// ---- a blessing, round the hero: the feet at (0, 0), the head 36 over them

export type Blessed = "fury" | "stone" | "greed" | "lore";
export const BLESSED: Record<Blessed, { ramp: RampName; shape: ShapeName }> = {
  fury: { ramp: "fury", shape: "flame" },
  stone: { ramp: "stone", shape: "chip" },
  greed: { ramp: "gold", shape: "coin" },
  lore: { ramp: "lore", shape: "rune" },
};

const SQUASH = 0.36;
// each blessing's way up round the hero at `u` (0..1) of a piece's life, each
// its own: FURY's flames leap, STONE's chips circle and close in, GREED's
// coins are thrown up and drop, LORE's runes wind up to the head. z over 0 is
// in front of the hero.
type Way = (i: number, u: number) => { x: number; y: number; z: number };
const WAYS: Record<Blessed, Way> = {
  fury: (i, u) => {
    const g = dice(i, 1) * TAU;
    const r = 17 - 5 * u;
    return { x: Math.cos(g) * r + Math.sin(u * 8 + i) * 1.6, y: Math.sin(g) * r * SQUASH - 48 * u ** 1.25, z: Math.sin(g) };
  },
  stone: (i, u) => {
    const g = (i / 12) * TAU + 4.6 * u;
    const r = 19 - 12 * seg(u, 0.62, 1) ** 2;
    return { x: Math.cos(g) * r, y: Math.sin(g) * r * SQUASH - 7 - 17 * out(u) - (i % 3) * 5, z: Math.sin(g) };
  },
  greed: (i, u) => {
    const vx = (dice(i, 1) - 0.5) * 46;
    return { x: vx * u, y: -2 - (92 + 34 * dice(i, 2)) * u + 88 * u * u, z: i % 3 ? 1 : -1 };
  },
  lore: (i, u) => {
    const g = (i / 12) * TAU * 2 + 5.4 * u;
    const r = 18 - 10 * u * u;
    return { x: Math.cos(g) * r, y: Math.sin(g) * r * SQUASH - 6 - 40 * u, z: Math.sin(g) };
  },
};
const PIECES = 12;
// how much of the run a piece lives, and the last one's start
const PIECE_LIFE = 0.55;
const PIECE_LAST = 0.3;

/** On the floor under the hero: a ring running out over a circle that writes itself, turns and fades. */
export const blessFloor = (kind: Blessed): OwnFx => {
  const c: Ramp = RAMPS[BLESSED[kind].ramp];
  return {
    key: `spot-bless-floor-${kind}`,
    w: 66,
    h: 28,
    ox: 33,
    oy: 14,
    frames: 20,
    ms: 1300,
    draw: (p, t) => {
      const on = seg(t, 0, 0.12) * (1 - seg(t, 0.6, 1));
      halo(p, 0, 0, 31, c[2], 0.75 * on, 12);
      hoop(p, 0, 0, 5 + 27 * out(seg(t, 0, 0.5)), SQUASH, c, 0.95 * (1 - seg(t, 0.2, 0.55)));
      // the circle: drawn round from the front, marks between its two rings
      const drawn = out(seg(t, 0.04, 0.34));
      for (const [r, tone] of [
        [23, c[4]],
        [16, c[3]],
      ])
        for (let j = 0, n = Math.ceil(r * TAU); j < n * drawn; j++) {
          const g = (j / n) * TAU + Math.PI / 2;
          p.px(Math.cos(g) * r, Math.sin(g) * r * SQUASH, tone, on);
        }
      for (let j = 0; j < 8; j++) {
        if (j / 8 > drawn) break;
        const g = (j / 8) * TAU + t * 1.6;
        const [x, y] = [Math.cos(g), Math.sin(g) * SQUASH];
        p.line(x * 18, y * 18, x * 21, y * 21, c[5], on);
      }
    },
  };
};

/** Over the hero: blades of light off the circle, the blessing's own pieces rising, a star as they meet. */
export const blessRise = (kind: Blessed): OwnFx => {
  const { ramp, shape } = BLESSED[kind];
  const c: Ramp = RAMPS[ramp];
  const way = WAYS[kind];
  // behind the hero (its body 16 wide, 36 tall) nothing shows
  const hidden = (q: { x: number; y: number; z: number }): boolean => q.z < 0 && Math.abs(q.x) < 9 && q.y > -36 && q.y < 0;
  return {
    key: `spot-bless-${kind}`,
    w: 62,
    h: 72,
    ox: 31,
    oy: 62,
    frames: 24,
    ms: 1400,
    draw: (p, t, frame) => {
      const lit = seg(t, 0, 0.1) * (1 - seg(t, 0.3, 0.62));
      for (let j = 0; j < 20; j++) {
        const g = ((j + 0.5) / 20) * TAU;
        const r = 8 + 14 * out(seg(t, 0, 0.35));
        const q = { x: Math.cos(g) * r, y: Math.sin(g) * r * SQUASH, z: Math.sin(g) };
        if (!hidden(q)) blade(p, q.x, q.y, (5 + 20 * dice(j, 3) ** 1.6) * lit, c, lit * (q.z < 0 ? 0.5 : 0.85));
      }
      for (let i = 0; i < PIECES; i++) {
        const u = (t - (i / PIECES) * PIECE_LAST) / PIECE_LIFE;
        if (u < 0 || u > 1) continue;
        // the light it trails
        for (let k = 5; k >= 1; k--) {
          const v = u - k * 0.028;
          const q = way(i, v);
          if (v > 0 && !hidden(q)) p.px(q.x, q.y, c[k < 3 ? 3 : 2], 0.7 * (1 - k / 6));
        }
        const q = way(i, u);
        if (hidden(q)) continue;
        halo(p, q.x, q.y, 5, c[2], 0.35 * (1 - u));
        drawShape(p, shape, kind === "lore" ? i : i + frame / 2, q.x, q.y, c, Math.min(1, (1 - u) * 4));
      }
      const s = swell(t, 0.62, 0.92);
      halo(p, 0, -44, 12, c[3], 0.6 * s);
      twinkle(p, 0, -44, 8 * s, c);
      // and its glitter, falling
      for (let i = 0; i < 12; i++) {
        const u = seg(t, 0.72 + 0.03 * dice(i, 4), 1);
        if (u <= 0 || u >= 1) continue;
        const x = (dice(i, 5) - 0.5) * 44 * out(u);
        p.px(x, -44 - 9 * dice(i, 6) * Math.sin(u * Math.PI) + 22 * u * u, i % 3 ? c[4] : c[5], 1 - u);
      }
    },
  };
};

// ---- what lies round a spot all day: loops, each mote's life a whole run

/** Motes of light off a stone's steps, up past its rune: (0, 0) its foot. */
export const motes = (key: string, ramp: RampName, n: number, high: number): OwnFx => {
  const c: Ramp = RAMPS[ramp];
  return {
    key,
    w: 52,
    h: high + 10,
    ox: 26,
    oy: high + 4,
    frames: 40,
    ms: 3200,
    loop: true,
    draw: (p, t) => {
      for (let i = 0; i < n; i++) {
        const u = (t + i / n + dice(i, 7) * 0.05) % 1;
        const x = (dice(i, 1) - 0.5) * 44 + Math.sin((u + dice(i, 2)) * TAU) * 2.2;
        // slow off the stone and quicker up, the nearer ones starting lower
        const y = 2 - 9 * dice(i, 3) - (high - 12) * u ** 1.25;
        const a = Math.min(1, u * 6, (1 - u) * 2.4);
        // it opens to a cross as it passes the rune, a dot before and after
        const arm = i % 3 === 0 ? 2.4 * swell(u, 0.25, 0.75) : i % 3 === 1 ? 1.2 * swell(u, 0.2, 0.6) : 0;
        halo(p, x, y, 3.5, c[2], 0.5 * a);
        if (arm > 0.6) twinkle(p, x, y, arm, c, a);
        else p.px(x, y, c[u < 0.6 ? 4 : 3], a);
      }
    },
  };
};

// a seal's: near black, its lit side the plum of the volcano's dusk
const SMOKE = [0x160d20, 0x2c1638, 0x4d2148] as const;

/** A broken seal's: dark smoke seeping off the stone, red glints in it. (0, 0) the stone's foot. */
export const SEAL_SMOKE: OwnFx = {
  key: "spot-seal-smoke",
  w: 56,
  h: 62,
  ox: 28,
  oy: 54,
  frames: 40,
  ms: 3600,
  loop: true,
  draw: (p, t) => {
    const puffs = Array.from({ length: 15 }, (_, i): Puff => {
      const u = (t + i / 15) % 1;
      const x = (dice(i, 1) - 0.5) * 34 * (1 + 0.35 * u) + Math.sin((u + dice(i, 2)) * TAU) * 2.5;
      return { x, y: 3 - 12 * dice(i, 3) - 36 * u, r: 3 + 4 * swell(u, -0.3, 1.1), a: 0.8 * Math.min(1, u * 5, (1 - u) * 1.8) };
    });
    cloud(p, puffs, SMOKE, 0.5);
    for (let i = 0; i < 7; i++) {
      const u = (t + i / 7 + 0.07) % 1;
      const x = (dice(i, 11) - 0.5) * 30 + Math.sin((u * 2 + dice(i, 12)) * TAU) * 1.6;
      const y = -4 - 40 * u;
      const a = Math.min(1, u * 6, (1 - u) * 2);
      halo(p, x, y, 3, RAMPS.red[2], 0.6 * a);
      p.px(x, y, RAMPS.red[u < 0.5 ? 4 : 3], a);
    }
  },
};

/**
 * What a nest breathes out of its mouth: (0, 0) the mouth's sill. `tones` dark
 * to pale; `glint` a speck that flies in it (the volcano's sparks), or none.
 */
export const nestBreath = (region: string, tones: readonly [number, number, number], glint?: number): OwnFx => ({
  key: `spot-nest-breath-${region}`,
  w: 44,
  h: 34,
  ox: 22,
  oy: 20,
  frames: 36,
  ms: 3600,
  loop: true,
  draw: (p, t) => {
    // one breath out over the first two thirds, then a rest
    const puffs = Array.from({ length: 13 }, (_, i): Puff => {
      const u = seg(t, 0.02 + 0.3 * dice(i, 1), 0.55 + 0.35 * dice(i, 2));
      const way = (i / 12 - 0.5) * 2;
      // out low over the sill, then up
      const x = way * (5 + 11 * out(u));
      const y = -2 + 8 * Math.sin(u * Math.PI) * (1 - 0.6 * Math.abs(way)) - 13 * u * u;
      return { x, y, r: 2 + 3.2 * out(u), a: 0.9 * Math.min(1, u * 6) * (1 - u) };
    });
    cloud(p, puffs, tones, 0.55);
    if (glint !== undefined)
      for (let i = 0; i < 6; i++) {
        const u = seg(t, 0.06 + 0.3 * dice(i, 5), 0.6 + 0.3 * dice(i, 6));
        if (u > 0 && u < 1) p.px((dice(i, 7) - 0.5) * 30 * out(u), -2 - 14 * u, glint, 1 - u);
      }
  },
});

/** Gold dust winking up off buried treasure: (0, 0) its X. `brass` on snow. */
export const goldDust = (ramp: "gold" | "brass"): OwnFx => ({
  key: `spot-dust-${ramp}`,
  w: 32,
  h: 34,
  ox: 16,
  oy: 26,
  frames: 36,
  ms: 2700,
  loop: true,
  draw: (p, t) => {
    for (let i = 0; i < 9; i++) {
      const u = (t + i / 9) % 1;
      const g = dice(i, 1) * TAU;
      const x = Math.cos(g) * (4 + 8 * dice(i, 2)) + Math.sin((u + dice(i, 3)) * TAU) * 1.4;
      const y = Math.sin(g) * 4 - 20 * u;
      const a = Math.min(1, u * 5, (1 - u) * 2);
      if (i % 3 === 0) twinkle(p, x, y, 2 * swell(u, 0.15, 0.8), RAMPS[ramp], a);
      p.px(x, y, rampAt(RAMPS[ramp].slice(3).reverse(), u), a);
    }
  },
});

/** One wink of light: a pack's buckle, a potion, a shard in sight. */
export const wink = (ramp: RampName, arm = 4): OwnFx => ({
  key: `spot-wink-${ramp}-${arm}`,
  w: arm * 2 + 5,
  h: arm * 2 + 5,
  ox: arm + 2,
  oy: arm + 2,
  frames: 9,
  ms: 520,
  draw: (p, t) => {
    const s = swell(t, 0, 1);
    halo(p, 0, 0, arm, RAMPS[ramp][2], 0.5 * s);
    twinkle(p, 0, 0, arm * s, RAMPS[ramp], Math.min(1, s * 1.6));
  },
});

// ---- a rune plate, its middle at (0, 0): 24 across, its ring 8 out

/** Stepped on in its turn: the ring leaps off the slab, light standing up out of it. */
export const PLATE_WAKE: OwnFx = {
  key: "spot-plate-wake",
  w: 62,
  h: 62,
  ox: 31,
  oy: 36,
  frames: 18,
  ms: 900,
  draw: (p, t) => {
    const c = RAMPS.amber;
    const lit = seg(t, 0, 0.08) * (1 - seg(t, 0.35, 0.95));
    halo(p, 0, 0, 25, c[2], 0.7 * lit);
    hoop(p, 0, 0, 9 + 20 * out(seg(t, 0.02, 0.6)), 0.84, c, 1 - seg(t, 0.15, 0.6));
    const lift = 14 * seg(t, 0.3, 1) ** 2;
    // the far side first
    for (const front of [false, true])
      for (let j = 0; j < 22; j++) {
        const g = ((j + 0.5) / 22) * TAU;
        if (Math.sin(g) > 0 !== front) continue;
        const h = (6 + 20 * dice(j, 2) ** 1.4) * out(seg(t, 0.02, 0.2)) * (1 - seg(t, 0.45, 1));
        blade(p, Math.cos(g) * 9, Math.sin(g) * 8 - lift, h, c, lit * (front ? 0.95 : 0.55));
      }
    for (let i = 0; i < 14; i++) {
      const u = seg(t, 0.05 + 0.035 * i, 0.5 + 0.035 * i);
      if (u <= 0 || u >= 1) continue;
      const g = dice(i, 8) * TAU;
      p.px(Math.cos(g) * (6 + 6 * dice(i, 9)) + Math.sin(u * 7 + i) * 1.5, Math.sin(g) * 7 - 24 * u, c[u < 0.4 ? 5 : 4], 1 - u);
    }
    twinkle(p, 0, 0, 9 * (1 - seg(t, 0, 0.25)), c);
  },
};

/** Stepped on out of its turn: the light in it jolts inward, breaks and goes out in smoke. */
export const PLATE_REFUSE: OwnFx = {
  key: "spot-plate-refuse",
  w: 62,
  h: 60,
  ox: 31,
  oy: 33,
  frames: 15,
  ms: 700,
  draw: (p, t) => {
    const c = RAMPS.red;
    halo(p, 0, 0, 27, c[2], 0.8 * (1 - seg(t, 0.1, 0.6)));
    // from well outside the hero who stands on it
    const r = 25 - 12 * seg(t, 0, 0.5) ** 1.5;
    const gaps = seg(t, 0.16, 0.55);
    if (gaps < 1)
      for (let j = 0, n = Math.ceil(r * TAU); j < n; j++) {
        const g = (j / n) * TAU;
        // it comes apart into five arcs, and those into nothing
        if ((Math.sin(g * 5 + 1) + 1) / 2 < gaps) continue;
        p.px(Math.cos(g) * r, Math.sin(g) * r * 0.86, c[t < 0.12 ? 5 : 3]);
        p.px(Math.cos(g) * (r - 1), Math.sin(g) * (r - 1) * 0.86, c[2]);
      }
    for (let i = 0; i < 14; i++) {
      const u = seg(t, 0.04 + 0.01 * i, 0.55 + 0.35 * dice(i, 4));
      if (u <= 0 || u >= 1) continue;
      const g = (i / 14) * TAU + dice(i, 1);
      const far = 13 + (7 + 8 * dice(i, 2)) * out(u);
      p.px(Math.cos(g) * far, Math.sin(g) * far * 0.7 - 7 * Math.sin(u * Math.PI) + 5 * u, c[u < 0.35 ? 4 : u < 0.7 ? 3 : 1], 1 - u * u);
    }
    const puffs = Array.from({ length: 10 }, (_, i): Puff => {
      const u = seg(t, 0.15 + 0.25 * dice(i, 6), 0.65 + 0.35 * dice(i, 3));
      const side = i % 2 ? 1 : -1;
      return { x: side * (7 + 12 * dice(i, 11)), y: 6 - 9 * dice(i, 12) - 16 * u, r: 2 + 3.4 * swell(u, -0.3, 1.2), a: u > 0 ? 1 - u : 0 };
    });
    cloud(p, puffs, SMOKE, 0.55);
  },
};

// ---- a seal's stone: its foot at (0, 0), its rune 24 up, its top 42

// the cracks its light breaks out along, off the rune
const CRACKS: readonly (readonly (readonly [number, number])[])[] = [
  [
    [0, -24],
    [-3, -29],
    [-2, -34],
    [-6, -40],
  ],
  [
    [0, -24],
    [4, -28],
    [7, -35],
    [6, -41],
  ],
  [
    [0, -24],
    [-6, -22],
    [-10, -25],
    [-15, -23],
  ],
  [
    [0, -24],
    [5, -20],
    [11, -21],
    [15, -18],
  ],
  [
    [0, -24],
    [-2, -16],
    [-7, -11],
    [-9, -4],
  ],
  [
    [0, -24],
    [3, -15],
    [2, -9],
    [7, -3],
  ],
];
// the moment it gives way, of the run
const BLOW = 0.24;

/** The third plate's: light runs out in cracks, the seal bursts, and what was under it breathes out. */
export const SEAL_BREAK: OwnFx = {
  key: "spot-seal-break",
  w: 124,
  h: 100,
  ox: 62,
  oy: 78,
  frames: 28,
  ms: 1700,
  draw: (p, t) => {
    const c = RAMPS.red;
    const after = seg(t, BLOW, 1);
    halo(p, 0, -24, t < BLOW ? 8 + 14 * (t / BLOW) : 44, c[2], t < BLOW ? 0.8 * (t / BLOW) : 0.9 * (1 - seg(after, 0, 0.45)));
    // it rolls out over the floor
    if (t > BLOW) {
      hoop(p, 0, 0, 8 + 50 * out(seg(after, 0, 0.55)), 0.34, c, 1 - seg(after, 0.15, 0.55));
      hoop(p, 0, 0, 4 + 42 * out(seg(after, 0.06, 0.65)), 0.34, c, 0.6 * (1 - seg(after, 0.15, 0.6)));
    }
    // smoke first, so the pieces fly out over it
    const puffs = Array.from({ length: 24 }, (_, i): Puff => {
      const u = seg(after, 0.02 + 0.4 * dice(i, 1), 0.5 + 0.5 * dice(i, 2));
      const x = (dice(i, 3) - 0.5) * 32 * (1 + 0.9 * u);
      return { x, y: -2 - 26 * dice(i, 4) - 24 * u, r: 3.4 + 4.6 * swell(u, -0.4, 1.2), a: u > 0 ? (1 - u) * Math.min(1, u * 8) : 0 };
    });
    cloud(p, puffs, SMOKE, 0.62);
    const run = out(seg(t, 0, BLOW * 0.85));
    const hot = 1 - seg(t, BLOW, BLOW + 0.3);
    if (hot > 0)
      for (const crack of CRACKS)
        for (let i = 1; i < crack.length; i++) {
          const u = clamp(run * (crack.length - 1) - (i - 1));
          if (u <= 0) break;
          const [[x0, y0], [x1, y1]] = [crack[i - 1], crack[i]];
          p.line(x0, y0, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, c[t < BLOW ? 5 : 3], hot);
        }
    if (t >= BLOW) twinkle(p, 0, -24, 18 * (1 - seg(after, 0, 0.16)), c);
    for (let i = 0; i < 30; i++) {
      const u = seg(after, 0, 0.3 + 0.4 * dice(i, 6));
      if (u <= 0 || u >= 1) continue;
      const g = dice(i, 7) * TAU;
      const far = (20 + 34 * dice(i, 8)) * out(u);
      const [x, y] = [Math.cos(g) * far, -24 + Math.sin(g) * far * 0.8 + 20 * u * u];
      p.line(x, y, x - Math.cos(g) * 3 * (1 - u), y - Math.sin(g) * 3 * (1 - u), c[u < 0.3 ? 5 : u < 0.6 ? 4 : 3], 1 - u * u);
    }
    // the seal itself, in pieces
    for (let i = 0; i < 12; i++) {
      const u = seg(after, 0, 0.65 + 0.3 * dice(i, 9));
      if (u <= 0 || u >= 1) continue;
      const vx = (dice(i, 10) - 0.5) * 96;
      drawShape(p, "splinter", 0, vx * u, -24 - (30 + 34 * dice(i, 12)) * u + (58 + 16 * dice(i, 13)) * u * u, c, Math.min(1, (1 - u) * 3));
    }
  },
};

/** A keeper gone: pale light rises out of the stone and thins away over it. */
export const SEAL_FREE: OwnFx = {
  key: "spot-seal-free",
  w: 48,
  h: 92,
  ox: 24,
  oy: 82,
  frames: 26,
  ms: 1900,
  draw: (p, t) => {
    const c = RAMPS.star;
    const lit = seg(t, 0, 0.15) * (1 - seg(t, 0.55, 1));
    halo(p, 0, -24, 20, c[2], 0.7 * lit, 30);
    for (let x = -9; x <= 9; x++) {
      const k = 1 - Math.abs(x) / 10;
      const h = (30 + 46 * out(seg(t, 0.05, 0.5))) * (0.55 + 0.45 * dice(x + 9, 1));
      // its foot round, on the ring's floor
      const foot = Math.round(3 * Math.sqrt(Math.max(0, 1 - (x / 10) ** 2)));
      for (let d = 0; d < h; d++) p.px(x, foot - d, c[k > 0.6 ? 4 : 3], 0.38 * lit * k * (1 - d / h));
    }
    hoop(p, 0, 0, 4 + 18 * out(seg(t, 0.05, 0.5)), 0.34, c, 0.9 * (1 - seg(t, 0.2, 0.6)));
    for (let i = 0; i < 18; i++) {
      const u = seg(t, 0.04 * dice(i, 2) + i * 0.028, 0.45 + i * 0.03);
      if (u <= 0 || u >= 1) continue;
      const x = (dice(i, 3) - 0.5) * 26 * (1 - 0.4 * u) + Math.sin(u * 6 + i) * 2;
      const y = -6 - 66 * u;
      if (i % 3 === 0) twinkle(p, x, y, 3 * swell(u, 0, 1), c, 1 - u * 0.5);
      else p.px(x, y, c[u < 0.5 ? 5 : 4], 1 - u);
    }
  },
};

// ---- a nest: its foot at (0, 0)

/** The hero gone in, or driven out: dust off the mound and sticks knocked loose. */
export const NEST_DUST: OwnFx = {
  key: "spot-nest-dust",
  w: 72,
  h: 44,
  ox: 36,
  oy: 34,
  frames: 16,
  ms: 800,
  draw: (p, t) => {
    const puffs = Array.from({ length: 22 }, (_, i): Puff => {
      const u = seg(t, 0.02 + 0.16 * dice(i, 1), 0.6 + 0.4 * dice(i, 2));
      const side = (i / 21 - 0.5) * 2;
      return { x: side * (13 + 16 * out(u)), y: 2 - 3 * dice(i, 3) - 13 * dice(i, 4) * u, r: 2.4 + 3.4 * out(u), a: u > 0 ? 1 - u : 0 };
    });
    cloud(p, puffs, [0x7a6650, 0xb09870, 0xdccaa4], 0.8);
    for (let i = 0; i < 9; i++) {
      const u = seg(t, 0, 0.55 + 0.35 * dice(i, 6));
      if (u <= 0 || u >= 1) continue;
      const x = (i / 8 - 0.5) * 24 + (dice(i, 7) - 0.5) * 44 * u;
      stamp(
        p,
        STICK[(i + Math.floor(u * 8)) % 2],
        x,
        -8 - 8 * dice(i, 9) - (22 + 34 * dice(i, 10)) * u + (40 + 12 * dice(i, 8)) * u * u,
        [0x4c3820, 0x4c3820, 0x76582f, 0xa07c48, 0xc49a60, 0xe0c08c],
        Math.min(1, (1 - u) * 3),
      );
    }
  },
};

// ---- stars: where it lay is (0, 0)

/** A star let go: a flash with long arms, a ring, its glitter thrown `reach` wide. */
export const starPop = (key: string, ramp: RampName, reach: number): OwnFx => {
  const c: Ramp = RAMPS[ramp];
  const size = Math.ceil(reach * 1.35) * 2 + 3;
  return {
    key,
    w: size,
    h: size,
    ox: size >> 1,
    oy: size >> 1,
    frames: 18,
    ms: 850,
    draw: (p, t) => {
      const f = swell(t, -0.12, 0.45);
      halo(p, 0, 0, reach * 0.9, c[2], 0.75 * f);
      p.ring(0, 0, 3 + reach * out(seg(t, 0.02, 0.6)), c[4], 0.9 * (1 - seg(t, 0.12, 0.55)));
      p.ring(0, 0, 2 + reach * out(seg(t, 0.02, 0.6)), c[2], 0.5 * (1 - seg(t, 0.12, 0.55)));
      const arm = reach * 0.62 * f;
      // the arms' roots are three cells thick
      for (let d = 1; d < arm * 0.5; d++)
        for (const s of [-1, 1]) {
          p.px(d * s, 1, c[4], f);
          p.px(d * s, -1, c[4], f);
          p.px(1, d * s, c[4], f);
          p.px(-1, d * s, c[4], f);
          if (d < arm * 0.36) for (const q of [-1, 1]) p.px(d * s, d * q, c[4], f);
        }
      twinkle(p, 0, 0, arm, c);
      const n = Math.round(reach * 0.75);
      for (let i = 0; i < n; i++) {
        const u = seg(t, 0.03, 0.6 + 0.4 * dice(i, 1));
        if (u <= 0 || u >= 1) continue;
        const g = (i / n) * TAU + dice(i, 2) * 0.6;
        const far = reach * (0.55 + 0.7 * dice(i, 3)) * out(u);
        const [x, y] = [Math.cos(g) * far, Math.sin(g) * far + 4 * u * u];
        // every third winks as it goes
        if (i % 3 === 0) twinkle(p, x, y, 2.6 * Math.abs(Math.sin(u * 9 + i)) * (1 - u * 0.5), c, 1 - u * u);
        else p.px(x, y, c[i % 2 ? 5 : 4], 1 - u * u);
      }
    },
  };
};

/** The twelfth shard's: stars streak down round the hero (its feet at (0, 0)) and burst where they land. */
export const STARFALL: OwnFx = {
  key: "spot-starfall",
  w: 150,
  h: 112,
  ox: 75,
  oy: 92,
  frames: 32,
  ms: 2100,
  draw: (p, t) => {
    const c = RAMPS.star;
    for (let i = 0; i < 11; i++) {
      const from = i * 0.055;
      const u = seg(t, from, from + 0.2);
      const g = i * 2.4;
      const r = 20 + 34 * dice(i, 1);
      const [lx, ly] = [Math.cos(g) * r, Math.sin(g) * r * 0.36];
      // down the same slant, all of them
      if (u > 0 && u < 1) {
        const v = 1 - u;
        const [x, y] = [lx + 34 * v, ly - 92 * v];
        for (let k = 14; k >= 1; k--) p.px(x + k * 0.38, y - k, c[k < 4 ? 5 : k < 8 ? 4 : 3], (1 - k / 15) * Math.min(1, u * 5));
        twinkle(p, x, y, 2, c);
      }
      const land = seg(t, from + 0.2, from + 0.42);
      if (land > 0 && land < 1) {
        halo(p, lx, ly, 9, c[2], 0.7 * (1 - land), 5);
        hoop(p, lx, ly, 2 + 9 * out(land), 0.4, c, 1 - land);
        twinkle(p, lx, ly - 2, 6 * (1 - land), c);
        for (let k = 0; k < 5; k++)
          p.px(lx + (k - 2) * 4 * out(land), ly - 9 * dice(i * 5 + k, 3) * Math.sin(land * Math.PI), c[4], 1 - land);
      }
    }
    if (t > 0.6) hoop(p, 0, 0, 6 + 46 * out(seg(t, 0.6, 0.92)), 0.36, c, 1 - seg(t, 0.68, 0.96));
  },
};

// ---- a treasure dug up: the chest's floor at (0, 0)

/** The X dug: clods thrown up in arcs out of a cloud of the ground's own dust. `tones` dark to pale. */
export const digSoil = (region: string, tones: readonly [number, number, number]): OwnFx => ({
  key: `spot-dig-${region}`,
  w: 88,
  h: 62,
  ox: 44,
  oy: 48,
  frames: 18,
  ms: 800,
  draw: (p, t) => {
    const puffs = Array.from({ length: 24 }, (_, i): Puff => {
      const u = seg(t, 0.18 * dice(i, 1), 0.55 + 0.45 * dice(i, 2));
      const side = (i / 23 - 0.5) * 2;
      return {
        x: side * (8 + 22 * out(u)),
        y: 2 - 5 * dice(i, 3) - (6 + 16 * dice(i, 4) * (1 - side * side)) * out(u),
        r: 3 + 4.4 * out(u),
        a: u > 0 ? (1 - u) ** 0.8 : 0,
      };
    });
    cloud(p, puffs, tones, 0.85);
    for (let i = 0; i < 20; i++) {
      const u = seg(t, 0.02 * dice(i, 5), 0.5 + 0.4 * dice(i, 6));
      if (u <= 0 || u >= 1) continue;
      const x = (dice(i, 7) - 0.5) * 70 * u;
      const y = -(44 + 70 * dice(i, 8)) * u + (52 + 66 * dice(i, 8)) * u * u;
      // clods of two sizes, lit from the upper left
      const big = i % 3 === 0;
      const a = Math.min(1, (1 - u) * 4);
      p.px(x, y, tones[2], a);
      p.px(x + 1, y, tones[1], a);
      p.px(x, y + 1, tones[big ? 1 : 0], a);
      p.px(x + 1, y + 1, tones[0], a);
      if (big) {
        p.px(x - 1, y, tones[1], a);
        p.px(x - 1, y + 1, tones[0], a);
        p.px(x, y - 1, tones[2], a);
      }
    }
  },
});

/** The turned earth the chest stands in: one picture, held. */
export const digMound = (region: string, tones: readonly [number, number, number]): OwnFx => ({
  key: `spot-mound-${region}`,
  w: 44,
  h: 14,
  ox: 22,
  oy: 6,
  frames: 1,
  ms: 1000,
  loop: true,
  draw: (p) => {
    for (let x = -19; x <= 19; x++) {
      const k = Math.sqrt(1 - (x / 20) ** 2);
      const [top, foot] = [-Math.round(3 * k + 1.6 * dice(x + 30, 1)), Math.round(4 * k + 1.2 * dice(x + 30, 2))];
      for (let y = top; y <= foot; y++) p.px(x, y, tones[y === top ? 2 : y < foot - 1 && dice(x + 30, y + 20) > 0.35 ? 1 : 0]);
    }
  },
});

/** Gold light standing up out of the open chest, turning slowly, then drawn back in. */
export const CHEST_LIGHT: OwnFx = {
  key: "spot-chest-light",
  w: 84,
  h: 72,
  ox: 42,
  oy: 62,
  frames: 24,
  ms: 1500,
  draw: (p, t) => {
    const c = RAMPS.gold;
    const on = seg(t, 0, 0.16) * (1 - seg(t, 0.6, 1));
    halo(p, 0, -10, 34, c[3], 0.32 * on, 24);
    // a fan of rays off the chest's mouth, each its own width and length,
    // swaying: worked out cell by cell, so none crosses itself
    for (let y = -46; y < 0; y++)
      for (let x = -40; x <= 40; x++) {
        const far = Math.hypot(x, y);
        const g = Math.atan2(x, -y);
        let k = 0;
        for (let j = 0; j < 7; j++) {
          const len = (28 + 20 * dice(j, 1)) * out(seg(t, 0, 0.3));
          const off = Math.abs(g - (j - 3) * 0.4 - Math.sin(t * 5 + j) * 0.07) / (0.07 + 0.09 * dice(j, 2));
          if (off < 1 && far > 4 && far < len) k = Math.max(k, (1 - far / len) * (off < 0.5 ? 1 : 0.55));
        }
        if (k > 0) p.px(x, y - 8, c[4], (on * 0.6 * Math.ceil(k * 6)) / 6);
      }
    for (let i = 0; i < 16; i++) {
      const u = seg(t, 0.06 + 0.03 * i, 0.5 + 0.032 * i);
      if (u <= 0 || u >= 1) continue;
      const x = (dice(i, 3) - 0.5) * 44 * out(u);
      const y = -10 - 42 * u * (0.6 + 0.4 * dice(i, 4));
      if (i % 4 === 0) twinkle(p, x, y, 3.4 * swell(u, 0, 1), c, 1 - u * 0.5);
      else p.px(x, y, c[u < 0.5 ? 5 : 4], 1 - u);
    }
  },
};
