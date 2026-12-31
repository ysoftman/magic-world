import { blowSheet } from "./blowFx";
import { dice } from "./fxPad";
import { ease, type Ramp, span } from "./fxShapes";
import { EMBER } from "./spellFx";

// The weapon arts' cuts, drawn by this game's own code as FIGHT's is
// (blowFx.ts), each in its own colour: DOUBLE SLASH's and UPPERCUT's about the
// foe's middle, SPEAR SWEEP's about the hero's feet on the ground.

const ROSE: Ramp = [0xa01246, 0xf0376f, 0xff9dbb, 0xffffff, 0xffffff, 0xffc4d6, 0xf0376f, 0xa01246];
const PETAL: Ramp = [0xffffff, 0xffc4d6, 0xff6a96, 0xd81f5a];
const JADE: Ramp = [0x0c6b56, 0x22b48c, 0x9ff2d2, 0xffffff, 0xffffff, 0x9ff2d2, 0x22b48c, 0x0c6b56];
const FLARE: Ramp = [0xb8320e, 0xff7a1f, 0xffc247, 0xffffff, 0xffffff, 0xffe9a0, 0xff9a2e, 0xd9480f];

/** DOUBLE SLASH's first cut, down across the foe. */
export const SLASH_DOWN = blowSheet("tech-slash-down", [140, 132, 150, 88], 9, 380, (b, t) => {
  const left = 1 - span(t, 0.2, 0.86);
  b.crescent({
    x: -104,
    y: 66,
    turn: -0.18,
    rx: 186,
    ry: 178,
    from: -1.72 + 1.25 * ease(span(t, 0.14, 0.9), 1.5),
    to: -1.72 + 1.92 * ease(t * 3.4 + 0.55, 2),
    wide: 58 * left ** 1.1,
    belly: 0.58,
    ramp: ROSE,
    a: 1 - span(t, 0.7, 0.92),
  });
  b.sparks({ x: 34, y: 22, n: 8, aim: 0.7, spread: 0.8, reach: 104, ramp: PETAL, seed: 700, fall: 30, wide: 6, from: 14 }, t);
});

/** Its second, back up across the first: the two flash as an X, and petals of light are thrown off it. */
export const SLASH_UP = blowSheet("tech-slash-up", [150, 140, 170, 88], 11, 450, (b, t) => {
  const left = 1 - span(t, 0.16, 0.8);
  b.crescent({
    x: -108,
    y: -84,
    turn: 0.14,
    rx: 192,
    ry: 176,
    from: 1.62 - 1.86 * ease(t * 3.4 + 0.55, 2),
    to: 1.62 - 1.2 * ease(span(t, 0.12, 0.84), 1.5),
    wide: 60 * left ** 1.1,
    belly: 0.42,
    ramp: ROSE,
    a: 1 - span(t, 0.66, 0.88),
  });
  const g = 1 - span(t, 0.02, 0.42);
  if (g > 0) {
    b.burst({
      x: 6,
      y: 0,
      flat: 0.8,
      r: 40 + 66 * g,
      root: 30 * g,
      hole: 0,
      points: 10,
      ramp: [0xffffff, 0xffffff, 0xffc4d6, 0xf0376f, 0xa01246],
      seed: 706,
    });
    b.cut(6 - 128 * g, -76 * g, 6 + 128 * g, 76 * g, 17 * g, [0xffffff, 0xffffff, 0xff9dbb, 0xf0376f]);
    b.cut(6 - 128 * g, 76 * g, 6 + 128 * g, -76 * g, 17 * g, [0xffffff, 0xffffff, 0xff9dbb, 0xf0376f]);
  }
  b.sparks(
    { x: 6, y: 0, n: 17, aim: -0.3, spread: 2.4, reach: 140, ramp: PETAL, seed: 710, fall: 44, wide: 8, from: 26 },
    span(t, 0.02, 1),
  );
});

/** UPPERCUT: a bow of fire up the foe's front, a star torn open at its head (0.16 in) and the air driven up after it. */
export const UPPER = blowSheet("tech-upper", [140, 172, 150, 88], 14, 560, (b, t) => {
  const rise = ease(Math.min(1, t / 0.17), 1.5);
  // lines of air driven up the way the fist went
  for (let i = 0; i < 9; i++) {
    const q = span(t, 0.1 + 0.05 * dice(i, 720), 0.62 + 0.2 * dice(i, 721));
    if (q <= 0 || q >= 1) continue;
    const x = -62 + i * 16 + 10 * dice(i, 722);
    const y = 60 - 190 * ease(q, 2);
    b.cut(x, y + 58 * (1 - q), x + 6, y - 20, 7 * (1 - q), [0xffffff, 0xffe9a0, 0xff9a2e], 1, 0.7);
  }
  b.crescent({
    x: -112,
    y: -62,
    rx: 118,
    ry: 142,
    from: 1.5 - 2.35 * rise,
    to: 1.5 - 1.7 * ease(span(t, 0.17, 0.7), 1.5),
    wide: 50 * (1 - span(t, 0.2, 0.74)),
    belly: 0.36,
    ramp: FLARE,
    a: 1 - span(t, 0.6, 0.78),
  });
  if (t < 0.13) return;
  const g = 1 - span(t, 0.17, 0.52);
  if (g > 0)
    b.burst({
      x: 2,
      y: -48,
      flat: 0.86,
      r: 50 + 74 * g,
      root: 38 * g,
      hole: 0,
      points: 11,
      ramp: [0xffffff, 0xffffff, 0xfff3b8, 0xffb43a, 0xe8501a],
      seed: 726,
    });
  b.sparks(
    { x: 2, y: -48, n: 18, aim: -1.4, spread: 1.7, reach: 128, ramp: EMBER, seed: 730, fall: 90, wide: 7, from: 28 },
    span(t, 0.13, 1),
  );
});

/** SPEAR SWEEP: a long low bow round the hero's front and through the foe's legs, the dust of the floor driven off along it. */
export const SWEEP = blowSheet("tech-sweep", [214, 110, 262, 32], 13, 700, (b, t) => {
  const q = ease(t * 1.3 + 0.1, 2.2);
  const puffs = Array.from({ length: 25 }, (_, i) => ({
    x: -170 + (i + 0.8 * dice(i, 743)) * 15 * (0.75 + 0.35 * q) + 60 * q,
    y: -2 - (3 + 14 * dice(i, 740)) * q,
    r: (7 + 10 * dice(i, 741)) * (0.4 + 0.7 * ease(t * 3)),
  }));
  b.cloud(puffs, [0xa9a6b4, 0xd3d0d8, 0xffffff], span(t, 0.12, 0.92), 742, 0.9, 7);
  const head = Math.PI - 3.55 * ease(Math.min(1, t * 4.2 + 0.34), 1.7);
  const tail = Math.PI - 3.0 * ease(span(t, 0.2, 0.74), 1.6);
  const wide = 50 * (1 - span(t, 0.2, 0.76) ** 1.2);
  const bow = { x: 14, y: -34, from: head, to: tail, ramp: JADE, a: 1 - span(t, 0.62, 0.78) };
  b.crescent({ ...bow, rx: 212, ry: 60, wide, belly: 0.42 });
  b.crescent({ ...bow, x: 4, y: -52, rx: 168, ry: 44, wide: wide * 0.36, belly: 0.36 });
  // where it goes through the foe
  const g = 1 - span(t, 0.12, 0.46);
  if (t > 0.04 && g > 0) {
    b.cut(92 - 110 * g, -14 - 4 * g, 92 + 128 * g, -36 - 26 * g, 20 * g, [0xffffff, 0xffffff, 0x9ff2d2, 0x22b48c]);
    b.cut(92 - 30 * g, -26 - 66 * g, 92 + 30 * g, -26 + 50 * g, 14 * g, [0xffffff, 0xffffff, 0x9ff2d2, 0x22b48c]);
  }
  const chips: Ramp = [0xffffff, 0x9ff2d2, 0x22b48c, 0x0c6b56];
  if (t > 0.04)
    b.sparks(
      { x: 92, y: -24, n: 15, aim: -0.5, spread: 1, reach: 156, ramp: chips, seed: 744, fall: 40, wide: 7, from: 18 },
      span(t, 0.04, 1),
    );
});
