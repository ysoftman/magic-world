import { Brush, ease, type Ramp, span } from "./fxShapes";
import type { OwnFx } from "./ui/fxKit";

// A blow's effects, drawn by this game's own code (fxShapes.ts): FIGHT's cut,
// a crit, a blunt hit and a PARRY. They show what the blow does and then get
// out of its way: at the contact the shape is whole at once, and from the
// second or third frame, inside the hit's freeze, the body struck is in the
// clear again. No glow is painted over the picture: the light a blow throws is
// on the backdrop behind the fighters (blowLight.ts).
//
// Drawn at a screen px a cell, as fine as the fighters' own drawing: at 2 the
// outlines stood in steps beside theirs. Each faces right; a foe's blow on the
// hero is played mirrored. The boxes end 88px under the body's middle, clear
// of the menu's row, and as far over it as a 128px body has to the windows.
export const BLOW_CELL = 1;

// a blade's cold edge: its rim is dark enough to stand on snow
const STEEL: Ramp = [0x2f62d8, 0x7cc0ff, 0xffffff, 0xffffff, 0xffffff, 0xc4e6ff, 0x7cc0ff, 0x3f7fee, 0x2f62d8];
const GOLD: Ramp = [0xb8640e, 0xf5b62e, 0xffffff, 0xffffff, 0xfffbe0, 0xffef9a, 0xffd23f, 0xf0a21e, 0xb8640e];
const HEAT: Ramp = [0xffffff, 0xffffff, 0xffe08a, 0xff8a2e, 0xc93418];
const EMBER: Ramp = [0xffffff, 0xfff3b0, 0xffc247, 0xff7a2a, 0xd63a1e];

// a sheet by its reach from the anchor in px (left, up, right, down)
export function blowSheet(
  key: string,
  [left, up, right, down]: [number, number, number, number],
  frames: number,
  ms: number,
  draw: (b: Brush, t: number) => void,
): OwnFx {
  const at = (px: number): number => Math.round(px / BLOW_CELL);
  return {
    key,
    w: at(left + right),
    h: at(up + down),
    ox: at(left),
    oy: at(up),
    frames,
    ms,
    draw: (p, t) => draw(new Brush(p, BLOW_CELL), t),
  };
}

// a cut down across the foe and the glint where it bites, by its colours: the
// blade's rim to rim, the glint's and the sparks' from the heart out
const cut = (key: string, blade: Ramp, glint: Ramp, sparks: Ramp, big = 1): OwnFx =>
  blowSheet(key, [120, 124, 140, 88], 10, 450, (b, t) => {
    // the blade's head runs down the arc, and the cut thins out behind it
    const head = -1.35 + 2.3 * ease(t * 3.2 + 0.5, 2);
    const tail = -1.35 + 1.35 * ease(span(t, 0.12, 0.75), 1.4);
    const left = 1 - span(t, 0.14, 0.74);
    b.crescent({
      x: -84,
      y: -16,
      turn: 0.1,
      rx: 134,
      ry: 108,
      from: tail,
      to: head,
      wide: 52 * left ** 1.2,
      belly: 0.6,
      ramp: blade,
      a: 1 - span(t, 0.6, 0.8),
      thin: 0.25,
    });
    b.sparks(
      { x: 18, y: 4, n: Math.round(9 * big), aim: 0.1, spread: 1.2, reach: 116, ramp: sparks, seed: 3, fall: 34, wide: 6, from: 16 },
      t / 0.95,
    );
    const g = (1 - span(t, 0, 0.3 * big)) * big;
    b.cut(18 - 58 * g, 4 + 42 * g, 18 + 58 * g, 4 - 42 * g, 13 * g, glint);
    b.cut(18 - 28 * g, 4 - 36 * g, 18 + 28 * g, 4 + 36 * g, 10 * g, glint);
  });

/** FIGHT's cut. */
export const CUT = cut("blow-cut", STEEL, [0xffffff, 0xffffff, 0x9fd4ff, 0x3f7fee], [0xffffff, 0xe4f3ff, 0x9fd4ff, 0x5a94f0, 0x2f62d8]);
/** A PERFECT's: in gold, its glint bigger and longer. */
export const GOLD_CUT = cut(
  "blow-gold",
  GOLD,
  [0xffffff, 0xffffff, 0xffe88a, 0xf0a21e],
  [0xffffff, 0xfff6c8, 0xffdf6a, 0xf5a623, 0xb8640e],
  1.6,
);

/** A crit, over FIGHT's cut or a hit of its own: a star torn open round the body, and a second cut back up across the first. */
export const CRIT = blowSheet("blow-crit", [150, 168, 190, 88], 11, 450, (b, t) => {
  const q = ease(t * 2.6 + 0.25, 2.2);
  b.burst({
    x: 6,
    y: 2,
    r: 120 + 50 * q,
    root: 46 + 34 * q,
    hole: 172 * span(t, 0.03, 0.5) ** 0.75,
    points: 17,
    ramp: HEAT,
    seed: 60,
    aim: -0.45,
    lean: 0.45,
    flat: 0.86,
  });
  const left = 1 - span(t, 0.14, 0.72);
  b.crescent({
    x: -150,
    y: -150,
    rx: 218,
    ry: 218,
    from: 1.5 - 1.5 * ease(t * 4 + 0.6, 2),
    to: 1.5 - 0.95 * ease(span(t, 0.16, 0.78), 1.4),
    wide: 34 * left ** 1.2,
    belly: 0.55,
    ramp: [0xc93418, 0xff8a2e, 0xffe08a, 0xffffff, 0xffffff, 0xffffff, 0xffe08a, 0xff8a2e],
    a: 1 - span(t, 0.6, 0.8),
  });
  b.sparks({ x: 0, y: 0, n: 16, aim: -0.35, spread: 2, reach: 165, ramp: EMBER, seed: 11, fall: 60, wide: 6, from: 30 }, span(t, 0.02, 1));
});

/** A blunt hit: a foe's on the hero, a companion's on a foe. */
export const HIT = blowSheet("blow-hit", [104, 100, 112, 88], 9, 450, (b, t) => {
  const q = ease(t * 2.6 + 0.3, 2.2);
  b.burst({
    x: 0,
    y: 0,
    r: 66 + 30 * q,
    root: 26 + 18 * q,
    hole: 98 * span(t, 0.03, 0.55) ** 0.75,
    points: 13,
    ramp: HEAT,
    seed: 70,
    aim: 0,
    lean: 0.35,
  });
  b.sparks({ x: 0, y: 0, n: 9, aim: 0, spread: 1.6, reach: 96, ramp: EMBER, seed: 21, fall: 46, wide: 5, from: 20 }, t / 0.95);
});

/** A PARRY where the edges met: a glint, a bow of light toward the foe and the sparks thrown back at it. */
export const PARRY = blowSheet("blow-parry", [110, 124, 170, 92], 12, 600, (b, t) => {
  const q = ease(span(t, 0, 0.6), 2.2);
  b.crescent({
    x: -46 + 16 * q,
    y: 0,
    rx: 62 + 34 * q,
    ry: 84 + 30 * q,
    from: -1.25,
    to: 1.25,
    wide: 20 * (1 - q) + 2,
    ramp: [0xffffff, 0xffffff, 0xcfe8ff, 0x7fb8ff, 0x4a7fe0],
    a: 1 - span(t, 0.3, 0.62),
    thin: 0.6,
  });
  b.sparks(
    {
      x: 10,
      y: 0,
      n: 18,
      aim: -0.45,
      spread: 1.3,
      reach: 150,
      ramp: [0xffffff, 0xfff3b0, 0xffd04a, 0xff9a2a, 0xc8571e],
      seed: 31,
      fall: 110,
      wide: 5,
      from: 8,
    },
    t,
  );
  const g = 1 - span(t, 0.04, 0.42);
  const s = g * (0.6 + 0.4 * ease(t * 8));
  const gold: Ramp = [0xffffff, 0xffffff, 0xfff0b0, 0xffc84a];
  b.cut(8 - 96 * s, 0, 8 + 120 * s, 0, 11 * g, gold);
  b.cut(8, -118 * s, 8, 88 * s, 11 * g, gold);
  for (const k of [-34, 34]) b.cut(8 - 34 * g, k * g, 8 + 34 * g, -k * g, 8 * g, [0xffffff, 0xfff0b0]);
});

/**
 * Dust kicked back off the ground by a foot, in white to be tinted: low rolls
 * going out both ways, the most of it behind (left), worn away as they slow.
 */
export const DUST = blowSheet("blow-dust", [60, 38, 46, 6], 9, 420, (b, t) => {
  const q = ease(t, 2.4);
  const rounds = [-1, -0.62, -0.3, 0.05, 0.45, 0.85].map((k, i) => ({
    x: k * 38 * (0.3 + 0.7 * q) - 4,
    y: -5 - [2, 9, 5, 15, 7, 3][i] * q,
    r: [7, 10, 7, 11, 9, 6][i] * (0.6 + 0.5 * ease(t * 3)),
  }));
  b.cloud(rounds, [0xbab6c0, 0xdcd9dd, 0xffffff], span(t, 0.06, 1), 82, 0.85, 8);
});

export const BLOWS: readonly OwnFx[] = [CUT, GOLD_CUT, CRIT, HIT, PARRY, DUST];
