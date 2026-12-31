import { dice, type Pad, rampAt } from "../fxPad";
import type { OwnFx } from "./fxKit";

// The panels' moments drawn by this game's own code (fxKit.ts), a cell a
// screen pixel as the icons are drawn. PanelStage.play puts them under the
// words. White ones take their colour from the sprite's tint.

const { PI, cos, sin, max, min, round, abs, floor } = Math;
const out = (t: number): number => 1 - (1 - t) ** 3;

/** hot metal, as it leaves the hammer and as it dies */
const HEAT = [0xffffff, 0xfff1b8, 0xffd35c, 0xffa726, 0xf26a12, 0xb53a08, 0x6a1f08] as const;

// a four-pointed star, `r` to its tips, thin at them
function star(p: Pad, x: number, y: number, r: number, color: number, a: number): void {
  for (let d = 0; d <= r; d++) {
    const fade = a * (1 - (d / (r + 1)) ** 2);
    for (const [dx, dy] of d
      ? [
          [d, 0],
          [-d, 0],
          [0, d],
          [0, -d],
        ]
      : [[0, 0]])
      p.px(x + dx, y + dy, color, fade);
  }
  const heart = floor(r / 3);
  for (let i = 1; i <= heart; i++)
    for (const [dx, dy] of [
      [i, i],
      [-i, i],
      [i, -i],
      [-i, -i],
    ])
      p.px(x + dx, y + dy, color, a * (1 - i / (heart + 1)));
}

/** The hammer on hot metal: a flat star, a ring over the anvil's face and a fan of sparks thrown up that rains down. */
export const STRIKE: OwnFx = {
  key: "panel-strike",
  w: 156,
  h: 104,
  ox: 78,
  oy: 76,
  frames: 18,
  ms: 640,
  draw: (p, t) => {
    const s = t * 0.64;
    if (s < 0.16) {
      const k = s / 0.16;
      p.ring(0, 0, 6 + 34 * out(k), HEAT[2], 0.55 * (1 - k), 1, 2 + 8 * out(k));
    }
    if (s < 0.11) {
      const k = 1 - s / 0.11;
      star(p, 0, 0, round(6 + 16 * k), HEAT[1], k);
      p.disc(0, 0, 2 + 4 * k, HEAT[0], k, 1.5 + 2 * k);
    }
    for (let i = 0; i < 46; i++) {
      const life = 0.26 + dice(i, 1) * 0.38;
      if (s >= life) continue;
      const turn = -PI * (0.05 + 0.9 * dice(i));
      const speed = 70 + 200 * dice(i, 2) ** 1.5;
      const at = (u: number): [number, number] => [cos(turn) * speed * u * (1 - 0.35 * u), sin(turn) * speed * 1.35 * u + 330 * u * u];
      const [x, y] = at(s);
      const [bx, by] = at(max(0, s - (i % 3 ? 0.022 : 0.036)));
      const cool = s / life;
      p.line(bx, by, x, y, rampAt(HEAT, cool * 0.95), 1 - cool ** 4);
      p.px(x, y, rampAt(HEAT, cool * 0.7), 1 - cool ** 4);
    }
  },
};

/** The three blows, from the start of SMITHING, in ms: STRIKE goes with each. */
export const BLOWS = [170, 440, 740] as const;
// the hammer's angle over the anvil at a time, in degrees: up, down hard, a small bounce
const SWING: ReadonlyArray<[number, number]> = [
  [0, 48],
  [80, 76],
  [170, 0],
  [210, 9],
  [240, 6],
  [350, 72],
  [440, 0],
  [480, 9],
  [510, 6],
  [640, 88],
  [740, 0],
  [780, 7],
  [900, 30],
];
const swingAt = (ms: number): number => {
  const i = max(
    1,
    SWING.findIndex(([at]) => at >= ms),
  );
  const [[t0, a0], [t1, a1]] = [SWING[i - 1], SWING[i]];
  const k = (ms - t0) / (t1 - t0);
  // down it gathers speed, up it slows
  return a0 + (a1 - a0) * (a1 < a0 ? k * k : 1 - (1 - k) ** 2);
};
/** A smith's hammer at work, its face coming down on (0, 0). */
export const SMITHING: OwnFx = {
  key: "panel-smithing",
  w: 80,
  h: 78,
  ox: 22,
  oy: 68,
  frames: 30,
  ms: 900,
  draw: (p, t) => {
    const ms = t * 900;
    const turn = (swingAt(ms) * PI) / 180;
    const show = min(1, ms / 70, (900 - ms) / 110);
    const [c, s] = [cos(turn), sin(turn)];
    // the hand, and what is along the shaft (u) and toward the hammer's face (v) from it
    for (let y = -p.oy; y < p.h - p.oy; y++)
      for (let x = -p.ox; x < p.w - p.ox; x++) {
        const [rx, ry] = [x - 38, y + 8];
        const [u, v] = [-rx * c - ry * s, -rx * s + ry * c];
        if (u >= 29 && u <= 45 && v >= -9 && v <= 8) {
          const edge = u < 30.5 || u > 43.5 || v < -7.5 || v > 6.5;
          p.px(x, y, edge ? 0x141826 : v > 3.5 ? 0xe8eef8 : u > 40 ? 0x5d687e : v < -4.5 ? 0xb9c4d6 : 0x8793a8, show);
        } else if (u > -12 && u < 29 && abs(v) <= 2.6) {
          p.px(x, y, abs(v) > 1.6 ? 0x2a170c : v < 0 ? 0xb07a45 : u < -4 ? 0x5a2f18 : 0x8a5930, show);
        }
      }
  },
};

/** A glint: a star that opens, holds a frame and shuts. White, for a tint. */
export const GLINT: OwnFx = {
  key: "panel-glint",
  w: 23,
  h: 23,
  ox: 11,
  oy: 11,
  frames: 10,
  ms: 420,
  draw: (p, t) => {
    const k = sin(PI * min(1, t * 1.05));
    if (k > 0.05) star(p, 0, 0, round(10 * k), 0xffffff, min(1, k * 1.4));
  },
};

/** A thin ring going out, broken as it thins, with motes on it. White, for a tint. */
export const RING: OwnFx = {
  key: "panel-ring",
  w: 75,
  h: 75,
  ox: 37,
  oy: 37,
  frames: 14,
  ms: 460,
  draw: (p, t) => {
    const r = 8 + 28 * out(t);
    for (let i = 0; i < 220; i++) {
      const a = (i / 220) * 2 * PI;
      // its gaps widen from a few places round it
      const gap = abs(sin(a * 2.5 + 0.7)) < t * 1.25 - 0.25;
      if (!gap) p.px(cos(a) * r, sin(a) * r, 0xffffff, (1 - t) ** 0.8);
    }
    for (let i = 0; i < 12; i++) {
      const a = dice(i) * 2 * PI;
      const far = r + 2 - dice(i, 1) * 10 * t;
      p.px(cos(a) * far, sin(a) * far, 0xffffff, (1 - t) * 0.9);
    }
  },
};

/** A piece put on: four clasps close on the icon, meet it, and a gleam goes over it. White, for a tint. */
export const CLASP: OwnFx = {
  key: "panel-clasp",
  w: 65,
  h: 65,
  ox: 32,
  oy: 32,
  frames: 16,
  ms: 520,
  draw: (p, t) => {
    const shut = min(1, t / 0.32);
    const r = round(30 - 12 * out(shut));
    const a = t < 0.32 ? 0.35 + 0.65 * shut : max(0, 1 - (t - 0.32) / 0.45);
    const arm = 7;
    for (const [sx, sy] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ])
      for (let i = 0; i <= arm; i++) {
        const fade = a * (1 - (i / (arm + 3)) ** 2);
        p.px(sx * (r - i), sy * r, 0xffffff, fade);
        if (i) p.px(sx * r, sy * (r - i), 0xffffff, fade);
        if (i < arm - 1) {
          p.px(sx * (r - i - 1), sy * (r - 1), 0xffffff, fade * 0.4);
          if (i) p.px(sx * (r - 1), sy * (r - i - 1), 0xffffff, fade * 0.4);
        }
      }
    if (t > 0.3) {
      const k = (t - 0.3) / 0.7;
      const ring = 18 + 12 * out(k);
      for (let i = 0; i < 150; i++) {
        const turn = (i / 150) * 2 * PI;
        if (abs(sin(turn * 2)) > 0.25 + k * 0.7) p.px(cos(turn) * ring, sin(turn) * ring, 0xffffff, (1 - k) * 0.7);
      }
    }
  },
};

/** A piece taken off, or the last of something: a puff of dust falls from under it. */
export const DUST: OwnFx = {
  key: "panel-dust",
  w: 65,
  h: 41,
  ox: 32,
  oy: 20,
  frames: 12,
  ms: 460,
  draw: (p, t) => {
    for (let i = 0; i < 16; i++) {
      const way = dice(i) * 2 - 1;
      const life = 0.6 + dice(i, 1) * 0.4;
      if (t >= life) continue;
      const k = t / life;
      const x = way * (10 + 18 * out(k));
      const y = 8 - (6 + dice(i, 2) * 8) * out(k) + 10 * k * k;
      p.disc(x, y, 1 + 2.4 * sin(PI * min(1, k + 0.25)) * dice(i, 3), i % 3 ? 0x8a93b8 : 0xb8c0de, 0.55 * (1 - k));
    }
  },
};

// three chevrons, one after another, up or down
const chevrons = (key: string, way: 1 | -1, ramp: readonly number[]): OwnFx => ({
  key,
  w: 15,
  h: 35,
  ox: 7,
  oy: 17,
  frames: 16,
  ms: 640,
  draw: (p, t) => {
    for (let i = 0; i < 3; i++) {
      const k = (t - i * 0.16) / 0.62;
      if (k <= 0 || k >= 1) continue;
      const y = way * (10 - 22 * out(k));
      for (let x = -4; x <= 4; x++)
        for (let thick = 0; thick < 2; thick++)
          p.px(x, y + way * (abs(x) + thick), rampAt(ramp, k), sin(PI * k) ** 0.6 * (thick ? 0.6 : 1));
    }
  },
});
/** A figure went up; it went down. */
export const RISE = chevrons("panel-rise", 1, [0xf0fff4, 0x86efac, 0x4ade80]);
export const FALL = chevrons("panel-fall", -1, [0xfff0f0, 0xff8a8a, 0xe05252]);

/** A drink: bubbles let go of the flask, wobble up and burst. White, for a tint. */
export const FIZZ: OwnFx = {
  key: "panel-fizz",
  w: 45,
  h: 65,
  ox: 22,
  oy: 50,
  frames: 20,
  ms: 760,
  draw: (p, t) => {
    for (let i = 0; i < 15; i++) {
      const k = (t - dice(i, 1) * 0.4) / (0.42 + dice(i, 2) * 0.18);
      if (k <= 0 || k >= 1) continue;
      const x = (dice(i) - 0.5) * 26 + sin(k * 7 + i) * 2.4;
      const y = 8 - 46 * k * (0.6 + 0.4 * dice(i, 3));
      const r = 1 + round(dice(i, 4) * 2.2);
      if (k > 0.86) {
        for (const [dx, dy] of [
          [r + 1, 0],
          [-r - 1, 0],
          [0, r + 1],
          [0, -r - 1],
        ])
          p.px(x + dx, y + dy, 0xffffff, (1 - k) * 6);
        continue;
      }
      if (r === 1) p.disc(x, y, 1, 0xffffff, 0.85);
      else {
        p.ring(x, y, r, 0xffffff, 0.85);
        p.px(x - r / 2, y - r / 2, 0xffffff, 1);
      }
    }
  },
};

/** A tonic's draught: light climbs round the flask in two strands. White, for a tint. */
export const DRAUGHT: OwnFx = {
  key: "panel-draught",
  w: 61,
  h: 71,
  ox: 30,
  oy: 52,
  frames: 24,
  ms: 960,
  draw: (p, t) => {
    const fade = min(1, t * 8) * (1 - max(0, (t - 0.55) / 0.45) ** 1.5);
    for (let strand = 0; strand < 2; strand++)
      for (let i = 0; i < 46; i++) {
        const k = i / 46;
        if (k > t * 2.2) break;
        const a = k * 7.5 + strand * PI + t * 9;
        const r = 22 - 10 * k;
        // the far side of the turn is fainter
        const near = sin(a) > 0;
        p.px(cos(a) * r, 14 - 58 * k + sin(a) * 4, 0xffffff, fade * (near ? 1 : 0.35) * (1 - k * 0.5));
        if (near && i % 2) p.px(cos(a) * r, 15 - 58 * k + sin(a) * 4, 0xffffff, fade * 0.45);
      }
    for (let i = 0; i < 14; i++) {
      const k = (t * 1.3 + dice(i)) % 1;
      p.px((dice(i, 1) - 0.5) * 40, 16 - 60 * k, 0xffffff, fade * sin(PI * k) * 0.9);
    }
    const ring = 10 + 18 * out(min(1, t * 2));
    if (t < 0.5) p.ring(0, 16, ring, 0xffffff, (1 - t * 2) * 0.9, 1, ring * 0.24);
  },
};
