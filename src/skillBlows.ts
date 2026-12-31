import { blowSheet } from "./blowFx";
import { dice } from "./fxPad";
import { type Bolt, type Brush, ease, jagged, type Ramp, type Round, span } from "./fxShapes";
import { DYING, EMBER, FLAME, VOLT } from "./spellFx";
import type { OwnFx } from "./ui/fxKit";

// The big skills' effects, drawn by this game's own code (fxShapes.ts), as the
// blows' (blowFx.ts) and the spells' are. All stand on the ground under the
// foe, their y 0 its line, and keep under the windows (UP) and off the menu's
// row (DOWN). Each is what lands: the skill's own play (skillFx.ts, techFx.ts)
// brings it on, throws its light and leaves its mark (blowLight.ts).

const TAU = Math.PI * 2;
const [UP, DOWN] = [226, 30];
// what comes down out of the sky: from the windows' lower edge (y 200)
const SKY = 256;

// dust, from its shade to its light; stone: rim, shade, face, light
const EARTH: Ramp = [0x4b3b34, 0x7b6659, 0x9d8675, 0xbaa593, 0xd3c2b1];
const STONE: Ramp = [0x17100f, 0x43332d, 0x75604f, 0xb8a088];

// stones thrown up out of the ground, landing and lying there till the last quarter
const debris = (b: Brush, t: number, n: number, reach: number, high: number, size: number, seed: number): void => {
  for (let i = 0; i < n; i++) {
    const q = Math.min(1, t / (0.42 + 0.34 * dice(i, seed)));
    const far = (((i + 0.7 * dice(i, seed + 1)) / n) * 2 - 1) * reach;
    const up = high * (0.35 + 0.65 * dice(i, seed + 2)) * (1 - 0.5 * Math.abs(far / reach)) * 4 * q * (1 - q);
    const r = size * (0.45 + 0.55 * dice(i, seed + 3)) * (1 - span(t, 0.78, 1));
    b.rock(far * (0.12 + 0.88 * q), 6 - r * 0.5 - up, r, STONE, seed + i * 3, (dice(i, seed + 4) - 0.5) * 14 * q);
  }
};

// dust rolling out both ways along the ground, low at its ends
const roll = (b: Brush, t: number, reach: number, r: number, seed: number): void => {
  const out = ease(t * 1.1 + 0.06, 2.4);
  const rounds: Round[] = [];
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const u = (i >> 1) / 12;
    const far = (0.1 + 0.9 * u + 0.08 * (dice(i, seed) - 0.5)) * reach * out;
    const big = r * (0.4 + 0.6 * dice(i, seed + 1)) * (1 - 0.35 * u) * (0.6 + 0.4 * ease(t * 4));
    rounds.push({ x: side * far, y: 8 - big * (0.6 + 0.9 * dice(i, seed + 4)) - 18 * t * dice(i, seed + 2), r: big });
  }
  b.flame(rounds, EARTH, span(t, 0.2, 1), seed + 3, { grain: 6.5, hot: 0.62 - 0.12 * t, lick: 1.25, sway: 6 });
};

// fire thrown up off the ground in tongues, burning down to soot
const blaze = (b: Brush, t: number, k: number, seed: number): void => {
  const out = ease(t * 1.5 + 0.12, 2.3);
  const lobes: Round[] = [];
  for (let i = 0; i < 11; i++) {
    const an = -Math.PI / 2 + ((i - 5) / 5) * 1.5 + (dice(i, seed) - 0.5) * 0.3;
    const far = (26 + 74 * out) * k * (0.6 + 0.6 * dice(i, seed + 1));
    const [x, y] = [Math.cos(an) * far * 1.25, Math.sin(an) * far - 14 * k - 34 * t * t];
    const r = (19 + 17 * dice(i, seed + 2)) * k * (1 - 0.3 * span(t, 0.4, 1));
    const [ux, uy] = [Math.cos(an) * 0.7, Math.sin(an) * 0.4 - 0.6];
    lobes.push({ x, y, r }, { x: x + ux * r, y: y + uy * r, r: r * 0.66 }, { x: x + ux * r * 1.8, y: y + uy * r * 1.8, r: r * 0.4 });
  }
  lobes.push({ x: 0, y: -44 * k, r: 62 * k * (1 - span(t, 0.04, 0.26)) });
  b.flame(lobes, t < 0.34 ? FLAME : DYING, span(t, 0.12, 0.86), seed + 3, {
    grain: 10 * k,
    tall: 1.7,
    dy: t * 5,
    hot: 1.05 - 0.45 * t,
    lick: 1.1,
    sway: 11,
  });
};

/** METEOR's rock, falling to the right inside its own fire (a loop, turned to its fall). */
export const METEOR_ROCK: OwnFx = {
  ...blowSheet("skill-meteor-rock", [190, 60, 50, 60], 8, 240, (b, t) => {
    const fire: Round[] = [{ x: 4, y: 0, r: 46 }];
    for (let i = 1; i < 11; i++) fire.push({ x: 4 - i * 16, y: Math.sin(t * TAU + i * 0.9) * i * 0.9, r: 47 - i * 3.6 });
    b.flame(fire, FLAME, 0, 41, { grain: 11, long: 2.6, dx: t * 6, wrap: 6, hot: 0.66, lick: 1.4 });
    b.rock(0, 0, 33, STONE, 45, t * TAU, [0xe8501a, 0xffb43a, 0xfff3b8]);
  }),
  loop: true,
};

/** METEOR's impact: the ground thrown up in fire, stones and rolling dust. */
export const METEOR_HIT = blowSheet("skill-meteor", [186, UP, 186, DOWN], 14, 730, (b, t) => {
  roll(b, t, 168, 25, 200);
  b.sparks({ x: 0, y: -20, n: 20, aim: -Math.PI / 2, spread: 1.5, reach: 170, ramp: EMBER, seed: 206, fall: 40, wide: 6, from: 30 }, t);
  blaze(b, t, 1.25, 210);
  debris(b, t, 11, 170, 170, 15, 220);
});

/** QUAKE's jolt: the ground heaved up in slabs, which stand and sink back. `k`: how big. */
const quake = (key: string, k: number, frames: number, ms: number, seed: number): OwnFx =>
  blowSheet(key, [180 * k, 126 * k, 180 * k, DOWN], frames, ms, (b, t) => {
    const up = ease(t * 7 + 0.35, 2.2) * (1 - ease(span(t, 0.55, 0.98), 1.4));
    // the light under it, in the gaps it opened
    const glow: Round[] = Array.from({ length: 9 }, (_, i) => ({
      x: (i - 4) * 32 * k,
      y: -6 * k,
      r: 20 * k * (1 - Math.abs(i - 4) * 0.12),
    }));
    b.flame(glow, t < 0.4 ? FLAME : DYING, span(t, 0.1, 0.7), seed, { grain: 8, tall: 1.8, dy: t * 6, hot: 0.95 - 0.5 * t, lick: 1.1 });
    // slabs broken off at every size, the far ones first; each set of three
    // leans its own way, so they read as ground heaved up and not a row of spikes
    for (let i = 0; i < 13; i++) {
      const at = ((i * 5) % 13) / 6 - 1;
      const near = i / 12;
      const high = (30 + 92 * dice(i, seed + 1) ** 1.4 * (1 - 0.55 * Math.abs(at))) * k * up;
      const wide = (30 + 34 * dice(i, seed + 3)) * k;
      const lean = at * 0.5 + (dice(i, seed + 2) - 0.5) * 0.9;
      b.slab(at * 138 * k, 2 + 10 * near, -Math.PI / 2 + lean, high, wide, STONE, seed + i);
    }
    roll(b, t, 172 * k, 21 * k, seed + 4);
    debris(b, t, Math.round(9 * k), 165 * k, 150 * k, 13 * k, seed + 8);
  });
export const QUAKE_JOLT = quake("skill-quake-jolt", 0.6, 9, 420, 240);
export const QUAKE_HEAVE = quake("skill-quake", 1, 14, 880, 260);

/** THUNDERCLAP's leader: a thin bolt feeling its way down to the ground. */
export const CLAP_LEAD = blowSheet("skill-clap-lead", [64, SKY, 64, DOWN], 4, 133, (b, t) => {
  const to = -SKY + (SKY + 4) * Math.min(1, 0.4 + t * 1.1);
  const line = jagged(30, -SKY - 20, 0, to, 9, 15, 281, 26);
  const twigs = line.at.slice(2, -1).map(([x, y], n) => jagged(x, y, x + (n % 2 ? 34 : -34), y + 24, 4, 6, 283 + n, 10));
  b.bolts(twigs, [0x4338ca, 0xfde047, 0xffffff], 1, 1);
  b.bolts([line], VOLT, 1, 1.4);
});

/** THUNDERCLAP: a bolt out of the sky onto the foe, arcs run off along the ground, a ring torn out of it. */
export const CLAP = blowSheet("skill-clap", [186, SKY, 186, DOWN], 13, 700, (b, t) => {
  const k = Math.floor(t * 7.4);
  const left = 1 - span(t, 0.22, 0.86) ** 1.3;
  roll(b, t, 165, 15, 280);
  const [arcs, twigs]: [Bolt[], Bolt[]] = [[], []];
  const fork = (arm: Bolt, an: number, long: number, seed: number): void => {
    for (let n = 1; n < arm.at.length - 1; n++) {
      const [x, y] = arm.at[n];
      const side = an + (n % 2 ? 0.7 : -0.7);
      twigs.push(jagged(x, y, x + Math.cos(side) * long, y + Math.sin(side) * long * 0.8, 4.5, 6, seed + n, 12));
    }
  };
  // struck three times: at once, and twice more, thinner
  if (t < 0.5) {
    const down = jagged(20 * (dice(k, 290) - 0.5), 4, 90 * (dice(k, 291) - 0.5), -SKY - 40, 34 * (1 - t), 20, 292 + k, 30);
    // widest where it comes from the sky too: run out past the top
    arcs.push(down);
    fork(down, 0.5, 40, 300 + k * 9);
    fork(down, Math.PI - 0.5, 34, 340 + k * 9);
  }
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    const long = (96 + 78 * dice(i, 380 + k)) * (0.6 + 0.4 * ease(t * 5 + 0.2));
    const root = 10 + 60 * span(t, 0.1, 0.6);
    const arm = jagged(
      side * root,
      0,
      side * Math.min(180, root + long),
      i < 2 ? -70 - 50 * dice(i, 384 + k) : 12 - 26 * dice(i, 388 + k),
      14,
      12,
      392 + k * 11 + i,
      22,
    );
    arcs.push(arm);
    fork(arm, side > 0 ? 0 : Math.PI, 26, 460 + k * 13 + i * 5);
  }
  const ring = ease(t * 2 + 0.08, 2.2);
  for (const an of [0.25, 0.25 + Math.PI])
    b.crescent({
      x: 0,
      y: 2,
      rx: 176 * ring,
      ry: 26 * ring,
      from: an,
      to: an + 2.7,
      wide: 11 * (1 - span(t, 0.08, 0.6)),
      ramp: [0x4338ca, 0xfde047, 0xffffff, 0xfff7b0],
    });
  b.bolts(twigs, [0x4338ca, 0xfde047, 0xffffff], left, 1.2);
  b.bolts(arcs, VOLT, left, 2.2);
  const heart = 1 - span(t, 0.02, 0.24);
  if (heart > 0)
    b.burst({
      x: 0,
      y: -44,
      r: 64 + 76 * heart,
      root: 34 * heart,
      hole: 0,
      points: 11,
      ramp: [0xffffff, 0xffffff, 0xfff7b0, 0xfde047, 0x4338ca],
      seed: 470 + k,
    });
  b.sparks(
    {
      x: 0,
      y: -20,
      n: 18,
      aim: -Math.PI / 2,
      spread: 1.7,
      reach: 150,
      ramp: [0xffffff, 0xfff7b0, 0xfde047, 0x6a6af4],
      seed: 480,
      fall: 60,
      wide: 5,
      from: 24,
    },
    t,
  );
});

/** FLAME PILLAR's column, up out of the ground through the foe, roaring, then blown out from the foot. */
export const PILLAR = blowSheet("skill-pillar", [96, SKY, 96, DOWN], 14, 800, (b, t) => {
  const high = ease(t * 6 + 0.3, 2) * 262;
  // its foot leaves the ground as it goes out
  const low = 120 * ease(span(t, 0.62, 1), 1.6);
  const fire: Round[] = [];
  for (let i = 0; i < 12; i++) {
    const u = i / 11;
    fire.push({
      x: Math.sin(u * 5 - t * 16) * (5 + 13 * u),
      y: -18 - low - (high - low) * u,
      r: (33 - 12 * u + 6 * Math.sin(u * 9 - t * 22)) * (1 - 0.35 * span(t, 0.55, 1)),
    });
  }
  // spread along the ground at its foot
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++)
      fire.push({ x: side * (20 + i * 15) * ease(t * 5 + 0.3), y: 2 - (18 - i * 3.4) * 0.8, r: (19 - i * 3.2) * (1 - span(t, 0.4, 0.8)) });
  b.sparks({ x: 0, y: -60, n: 22, aim: -Math.PI / 2, spread: 1.1, reach: 160, ramp: EMBER, seed: 500, fall: -20, wide: 5, from: 24 }, t);
  b.flame(fire, t < 0.66 ? FLAME : DYING, span(t, 0.5, 1), 505, {
    grain: 12,
    tall: 2.3,
    dy: t * 11,
    hot: 0.62 - 0.12 * t,
    lick: 1.45,
    sway: 13,
  });
});

// SMITE's gold, from its rim in
const HOLY: Ramp = [0xd98a12, 0xffc93c, 0xffe98a, 0xfffbe0, 0xffffff];

// a ring drawn flat on the floor round the foe, with its marks
const seal = (b: Brush, r: number, turn: number, wide: number, a = 1): void => {
  for (const half of [0, Math.PI]) {
    b.crescent({ x: 0, y: 4, rx: r, ry: r * 0.2, from: half, to: half + Math.PI, wide, belly: 0.5, ramp: HOLY, a });
    b.crescent({ x: 0, y: 4, rx: r * 0.72, ry: r * 0.14, from: half + 1.5, to: half + 1.5 + Math.PI, wide: wide * 0.7, ramp: HOLY, a });
  }
  for (let i = 0; i < 8; i++) {
    const an = turn + (i / 8) * TAU;
    const [c, s] = [Math.cos(an) * r, Math.sin(an) * r * 0.2];
    b.cut(c * 0.76, 4 + s * 0.76, c * 1.12, 4 + s * 1.12, wide, HOLY, a);
  }
};

/** SMITE's sign: a seal closes on the floor under the foe, and a thread of light comes down onto it. */
export const SMITE_SIGN = blowSheet("skill-smite-sign", [132, SKY, 132, DOWN], 8, 300, (b, t) => {
  const q = ease(t * 1.3);
  seal(b, 138 - 46 * q, t * 1.4, 3 + 3 * t, Math.min(1, t * 5));
  b.shaft(0, -SKY + (1 - q) * 0, 4 - (1 - q) * 210, 2 + 9 * t, 1, HOLY, t);
});

/** SMITE: a shaft of light down through the foe, a star where it strikes, rays and gold thrown up. */
export const SMITE_FALL = blowSheet("skill-smite", [176, SKY, 176, DOWN], 14, 900, (b, t) => {
  const fade = 1 - span(t, 0.3, 0.72);
  seal(b, 104 + 62 * ease(t * 1.8), 0.6 + t * 2, 9 * (1 - span(t, 0.3, 0.9)));
  // rays standing up off the seal, by the side of the shaft
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 27 + (dice(i, 520) - 0.5) * 12;
    const up = (70 + 110 * dice(i, 521)) * ease(t * 4 + 0.2) * (1 - Math.abs(i - 4) * 0.1);
    const gone = 60 * span(t, 0.3, 0.8);
    b.cut(x, 6 - gone, x * 1.08, 6 - up - gone, 8 * (1 - span(t, 0.2 + 0.2 * dice(i, 522), 0.8)), [0xffc93c, 0xffe98a, 0xffffff], 1, 0.3);
  }
  b.shaft(0, -SKY, 10, (112 * (1 - 0.72 * ease(t * 1.7)) + 4) * fade, 0.86, HOLY, t);
  const heart = 1 - span(t, 0.04, 0.3);
  if (heart > 0)
    b.burst({
      x: 0,
      y: -58,
      flat: 0.58,
      r: 56 + 92 * heart,
      root: 40 * heart,
      hole: 0,
      points: 8,
      ramp: [0xffffff, 0xffffff, 0xfffbe0, 0xffc93c, 0xd98a12],
      seed: 525,
    });
  b.sparks(
    {
      x: 0,
      y: -14,
      n: 24,
      aim: -Math.PI / 2,
      spread: 1.5,
      reach: 165,
      ramp: [0xffffff, 0xfff3b0, 0xffc93c, 0xd98a12],
      seed: 530,
      fall: 30,
      wide: 6,
      from: 26,
    },
    t,
  );
});

// VOID's: the violet round its black
const GLOOM: Ramp = [0x2a0a4e, 0x5b16a0, 0x9b3be8, 0xd9a4ff, 0xffffff];
const PITCH: Ramp = [0xffffff, 0xc77dff, 0x5b16a0, 0x07030f];
const GLASS: Ramp = [0xd9a4ff, 0x140826, 0x2d1450, 0x7a34c4];

// crushed: a white point that snaps, its ring run out (`q` 0 to 1)
const snap = (b: Brush, q: number): void => {
  if (q <= 0 || q >= 1) return;
  for (const half of [0, Math.PI])
    b.crescent({
      x: 0,
      y: 0,
      rx: 20 + 120 * ease(q),
      ry: 16 + 62 * ease(q),
      from: half,
      to: half + Math.PI,
      wide: 14 * (1 - q),
      ramp: [0x5b16a0, 0xd9a4ff, 0xffffff, 0x9b3be8],
    });
  b.burst({
    x: 0,
    y: 0,
    r: 84 * (1 - q),
    root: 20 * (1 - q),
    hole: 0,
    points: 4,
    ramp: [0xffffff, 0xffffff, 0xf0d6ff, 0xb45cf5, 0x5b16a0],
    seed: 568,
  });
};

/** Dark pulled in to a point of the foe that swells black: VOID's and BLACK HOLE's. */
export const VOID_PULL = blowSheet("skill-void-pull", [150, 150, 150, 84], 9, 340, (b, t) => {
  for (let i = 0; i < 26; i++) {
    const q = (t * 1.5 + dice(i, 540)) % 1;
    if (t * 1.5 + dice(i, 540) > 1.9) continue;
    const an = i * 2.4 + q * 1.1;
    const far = 148 * (1 - q) ** 1.5 + 12;
    const long = 14 + 34 * (1 - q);
    b.cut(
      Math.cos(an) * (far + long),
      Math.sin(an) * (far + long) * 0.8,
      Math.cos(an + 0.12) * far,
      Math.sin(an + 0.12) * far * 0.8,
      6 * (0.4 + 0.6 * dice(i, 541)),
      [0x5b16a0, 0x9b3be8, 0xd9a4ff],
      Math.min(1, q * 4),
      0.8,
    );
  }
  b.ball(0, 0, 5 + 21 * ease(t, 1.6) + 2 * Math.sin(t * 40), PITCH, 2.4);
});

/** VOID: a black star torn open, a black sun burning violet in it, crushed to a point and gone. */
export const VOID_BURST = blowSheet("skill-void", [152, 132, 154, 92], 17, 960, (b, t) => {
  const crush = ease(span(t, 0.62, 0.8), 1.4);
  const r = (26 + 40 * ease(t * 4)) * (1 - crush);
  // its corona, blown outward
  const rounds: Round[] = [];
  for (let i = 0; i < 14; i++) {
    const an = (i / 14) * TAU + t * 1.6;
    const far = r * 0.86 + 16 * ease(t * 3) * dice(i, 550);
    const big = (20 + 13 * dice(i, 551)) * (1 - crush);
    for (const [k, m] of [
      [0, 1],
      [0.8, 0.62],
      [1.5, 0.34],
    ])
      rounds.push({
        x: Math.cos(an + k * 0.24) * (far + k * big),
        y: Math.sin(an + k * 0.24) * (far + k * big) * (Math.sin(an) > 0 ? 0.82 : 1),
        r: big * m,
      });
  }
  if (crush < 1)
    b.flame(rounds, GLOOM, span(t, 0.5, 0.95), 555, { grain: 11, dx: t * 3, dy: t * 5, hot: 0.92 - 0.35 * t, lick: 1.2, sway: 6 });
  for (let i = 0; i < 12; i++) {
    const q = ease(Math.min(1, t * (1.1 + 0.5 * dice(i, 560))), 2.2);
    const an = i * 0.524 + dice(i, 561) * 0.4;
    const far = 30 + 122 * q;
    const size = (20 + 20 * dice(i, 562)) * (1 - span(t, 0.35, 0.72));
    b.shard(Math.cos(an) * far, Math.sin(an) * far * 0.82, an + t * (dice(i, 563) - 0.5) * 9, size, size * 0.5, GLASS, {
      belly: 0.4,
      root: 0.1,
    });
  }
  const star = 1 - span(t, 0.05, 0.2);
  if (star > 0) {
    b.burst({
      x: 0,
      y: -8,
      flat: 0.6,
      r: 60 + 104 * star,
      root: 58 * star,
      hole: 0,
      points: 7,
      ramp: [0x07030f, 0x07030f, 0x5b16a0, 0xd9a4ff, 0xffffff],
      seed: 566,
    });
  }
  b.ball(0, 0, r, PITCH, 3);
  snap(b, span(t, 0.74, 1));
});

/** BLACK HOLE: a disk of burning gas turning round a black ball, the near side over it, drawn in as it closes. */
export const HOLE = blowSheet("skill-hole", [148, 54, 148, 54], 18, 890, (b, t) => {
  const open = ease(Math.min(1, t * 3), 2) * (1 - ease(span(t, 0.84, 1), 1.5));
  if (open <= 0.02) return;
  const disk = (lo: number): void => {
    for (let k = 0; k < 3; k++) {
      const rx = (146 - k * 34) * open;
      for (let i = 0; i < 2; i++) {
        const from = ((t * (1.6 + k * 0.5) + i / 2 + k * 0.21) % 1) * TAU;
        for (const turn of [0, TAU]) {
          const [p, q] = [Math.max(lo, from - turn), Math.min(lo + Math.PI, from - turn + 2.7)];
          if (q - p < 0.12) continue;
          b.crescent({
            x: 0,
            y: 0,
            rx,
            ry: rx * 0.27,
            turn: -0.2,
            from: p,
            to: q,
            wide: 27 - k * 4,
            belly: 0.62,
            ramp: k < 1 ? [0x5b16a0, 0x9b3be8, 0xd9a4ff, 0x7a24d0] : [0x9b3be8, 0xf0d6ff, 0xffffff, 0xc77dff, 0x5b16a0],
          });
        }
      }
    }
  };
  disk(Math.PI);
  b.ball(0, 0, 42 * open, PITCH, 3);
  disk(0);
});

/** BLACK HOLE's end: what it swallowed thrown out again. */
export const HOLE_POP = blowSheet("skill-hole-pop", [160, 130, 160, 88], 10, 360, (b, t) => {
  for (let i = 0; i < 13; i++) {
    const q = ease(Math.min(1, t * (1.2 + 0.5 * dice(i, 570))), 2.4);
    const an = i * 0.483 + dice(i, 571) * 0.4;
    const far = 22 + 120 * q;
    const size = (26 + 24 * dice(i, 572)) * (1 - span(t, 0.3, 1));
    b.shard(Math.cos(an) * far, Math.sin(an) * far * 0.6, an, size, size * 0.4, GLASS, { belly: 0.4, root: 0.1 });
  }
  const star = 1 - span(t, 0.03, 0.4);
  if (star > 0)
    b.burst({
      x: 0,
      y: 0,
      flat: 0.6,
      r: 50 + 90 * star,
      root: 44 * star,
      hole: 0,
      points: 9,
      ramp: [0xffffff, 0xffffff, 0xf0d6ff, 0xb45cf5, 0x5b16a0],
      seed: 576,
    });
  snap(b, span(t, 0.1, 1));
});

/** HEAVY CLEAVE's blade: a thick ember arc over the top and down into the floor. */
export const CLEAVE_ARC = blowSheet("skill-cleave-arc", [196, 220, 86, 4], 9, 300, (b, t) => {
  // the edge comes down in the first 0.43 of it (the slam), the rest is its tail drawn after it
  const head = -2.3 + 2.67 * ease(Math.min(1, t / 0.43), 1.4);
  const tail = -2.75 + 3.12 * ease(span(t, 0.2, 1), 1.5);
  const wide = 62 * (1 - 0.7 * span(t, 0.43, 1));
  const arc = { x: -62, y: -58, rx: 136, ry: 152, from: tail, to: head };
  b.crescent({ ...arc, rx: 142, ry: 159, wide: wide * 1.15, belly: 0.8, ramp: [0xe8501a, 0xc93418, 0x7c2415], thin: 0.4 });
  b.crescent({ ...arc, wide: wide * 0.8, belly: 0.84, ramp: [0xffffff, 0xffffff, 0xfff3b8, 0xffb43a, 0xff7a1f] });
});

/** HEAVY CLEAVE's slam: the floor split along the blade's line, fire in the split, slabs thrown up. */
export const CLEAVE_SLAM = blowSheet("skill-cleave", [162, 170, 172, DOWN], 13, 760, (b, t) => {
  roll(b, t, 160, 22, 580);
  const up = ease(t * 6 + 0.4) * (1 - ease(span(t, 0.5, 0.95), 1.4));
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    const at = 22 + i * 19;
    b.slab(
      side * at,
      8 + (i % 3) * 3,
      -Math.PI / 2 + side * (0.45 + 0.25 * dice(i, 584)),
      (72 - i * 7) * up,
      34 + 12 * dice(i, 585),
      STONE,
      586 + i,
    );
  }
  b.sparks({ x: 0, y: -12, n: 22, aim: -Math.PI / 2, spread: 1.25, reach: 175, ramp: EMBER, seed: 590, fall: 60, wide: 6, from: 20 }, t);
  const heart = 1 - span(t, 0.03, 0.26);
  if (heart > 0)
    b.burst({
      x: 0,
      y: -18,
      r: 48 + 88 * heart,
      root: 32 * heart,
      hole: 0,
      points: 10,
      ramp: [0xffffff, 0xffffff, 0xfff3b8, 0xffb43a, 0xe8501a],
      seed: 594,
    });
  debris(b, t, 9, 150, 150, 14, 600);
});
