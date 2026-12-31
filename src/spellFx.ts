import { blowSheet } from "./blowFx";
import type { Mark } from "./blowLight";
import { dice } from "./fxPad";
import { type Bolt, type Brush, ease, jagged, type Ramp, type Round, span } from "./fxShapes";
import type { OwnFx } from "./ui/fxKit";

// The spells' effects, drawn by this game's own code (fxShapes.ts), as the
// blows' are (blowFx.ts): each a shot, a loop flying to the right and turned
// to its aim (castProjectile), and the burst where it lands. A burst is whole
// at the contact and opens from its middle, the foe seen again inside the
// hit's freeze; the light it throws and the mark it leaves are blowLight.ts's.

const TAU = Math.PI * 2;

// one 240ms flight round, castProjectile's 8 frames of 30ms
const shot = (key: string, reach: [number, number, number, number], draw: (b: Brush, t: number, frame: number) => void): OwnFx => {
  const sheet = blowSheet(key, reach, 8, 240, (b, t) => draw(b, t, Math.round(t * 8)));
  return { ...sheet, loop: true };
};

// from the edge in: a rim dark enough to stand on snow, to a white heart; and
// the same burnt down to soot
export const FLAME: Ramp = [0xa8260f, 0xe8501a, 0xff8a2e, 0xffb43a, 0xffdc6a, 0xfff3b8, 0xffffff, 0xffffff];
export const DYING: Ramp = [0x3b1a1e, 0x7c2415, 0xc93418, 0xf06a22, 0xffa63a, 0xffdc6a, 0xfff3b8];
export const EMBER: Ramp = [0xfff3b0, 0xffc247, 0xff7a2a, 0xc93418];

const fireball = (key: string, k: number): OwnFx =>
  shot(key, [150 * k, 42 * k, 42 * k, 42 * k], (b, t) => {
    const head: Round = { x: 6 * k, y: 0, r: 22 * k };
    // the tail breaks up as it cools, its last lumps burnt dark
    const tail = (from: number, to: number): Round[] =>
      Array.from({ length: to - from }, (_, n) => {
        const i = from + n;
        return { x: (6 - i * 12) * k, y: Math.sin(t * TAU + i * 0.9) * i * 0.85 * k, r: (25 - i * 1.7) * k };
      });
    b.flame(tail(6, 12), DYING, 0, 25, { grain: 9 * k, long: 1.5, dx: t * 6, wrap: 6, hot: 0.6, lick: 1.7 });
    b.flame([head, ...tail(1, 9)], FLAME, 0, 5, { grain: 7 * k, long: 2.6, dx: t * 6, wrap: 6, hot: 0.6, lick: 1.4, head });
    for (let i = 0; i < 12; i++) {
      const age = (t + dice(i, 7)) % 1;
      const [x, y] = [-30 - age * 104, (dice(i, 8) - 0.5) * 64 * (0.4 + 0.6 * age)];
      const c = Math.floor(age * 3);
      b.cut((x - 14 * (1 - age)) * k, y * k, x * k, y * k, 6 * (1 - age * 0.6) * k, [EMBER[c], EMBER[c + 1]], 1, 0.7);
    }
  });
/** FIRE's shot: a white-hot head and its flame torn back off it. */
export const FIRE_SHOT = fireball("spell-fire-shot", 1.25);
/** The FIRE IMP's, thrown by a companion half the hero's size. */
export const FIRE_SPIT = fireball("spell-fire-spit", 0.6);

/** FIRE's burst: flame thrown out round the body, licking up and burning out in holes, down to soot. */
export const FIRE_BURST = blowSheet("spell-fire", [140, 164, 140, 84], 11, 420, (b, t) => {
  const out = ease(t * 1.6 + 0.1, 2.2);
  const lobes: Round[] = [];
  for (let i = 0; i < 9; i++) {
    const an = -Math.PI / 2 + ((i - 4) / 4) * 2.25 + (dice(i, 31) - 0.5) * 0.5;
    const far = (22 + 56 * out) * (0.62 + 0.6 * dice(i, 32));
    const [x, y] = [Math.cos(an) * far * 1.08, Math.sin(an) * far * 0.8 + 6 - 26 * t * t];
    const r = (17 + 16 * dice(i, 33)) * (0.8 + 0.2 * ease(t * 5)) * (1 - 0.25 * span(t, 0.4, 1));
    // each a tongue: its foot, and two rounds on to its tip, thrown out and up
    const [ux, uy] = [Math.cos(an) * 0.75, Math.sin(an) * 0.35 - 0.6];
    lobes.push({ x, y, r }, { x: x + ux * r, y: y + uy * r, r: r * 0.66 }, { x: x + ux * r * 1.8, y: y + uy * r * 1.8, r: r * 0.4 });
  }
  // the ball it lands as, gone by the third frame
  lobes.push({ x: 0, y: 0, r: 50 * (1 - span(t, 0.05, 0.28)) });
  b.sparks({ x: 0, y: -4, n: 16, aim: -Math.PI / 2, spread: 2.1, reach: 122, ramp: EMBER, seed: 35, fall: -22, wide: 5, from: 30 }, t);
  b.flame(lobes, t < 0.36 ? FLAME : DYING, span(t, 0.12, 0.88), 9, {
    grain: 9,
    tall: 1.7,
    dy: t * 5,
    hot: 1.02 - 0.4 * t,
    lick: 1.1,
    sway: 11,
  });
});

// rim, shade, face, light
const ICE: Ramp = [0x1f5fc4, 0x5fb2f2, 0xa9e2ff, 0xffffff];

const glint = (b: Brush, x: number, y: number, r: number, ramp: Ramp): void => {
  b.cut(x - r, y, x + r, y, r * 0.3, ramp);
  b.cut(x, y - r, x, y + r, r * 0.3, ramp);
};

// deeper than the burst's: alone on the snow it was one more pale thing
const LANCE: Ramp = [0x123a94, 0x2f7fe0, 0x8ed4ff, 0xffffff];

/** ICE's shot: a long crystal and the splinters flying with it, cold air drawn off behind. */
export const ICE_SHOT = shot("spell-ice-shot", [156, 52, 50, 42], (b, t) => {
  for (let i = 0; i < 10; i++) {
    const age = (t + dice(i, 51)) % 1;
    const [x, y] = [-30 - age * 94, (dice(i, 52) - 0.5) * 62 * (0.5 + 0.5 * age)];
    const k = Math.sin(Math.min(1, age * 1.3 + 0.15) * Math.PI);
    if (i % 3 === 0) glint(b, x, y, 10 * k, [0xffffff, 0xc4e6ff, 0x3f8fe6]);
    else if (i % 3 === 1) b.cut(x - 44 * k, y, x + 8, y, 4 * k, [0xffffff, 0x8ed4ff], 0.9, 0.8);
    else b.shard(x, y, Math.PI * (0.7 + 0.6 * dice(i, 54)), 16 * k, 9 * k, LANCE);
  }
  // a cluster grown from one root, the small ones behind the long one, each
  // a little ahead of itself and back once a flight
  const bob = (k: number): number => Math.sin((t + k) * TAU) * 3;
  b.shard(-88 + bob(0.2), 8, 0.42, 58, 17, LANCE, { belly: 0.4, root: 0.35 });
  b.shard(-88 + bob(0.7), -8, -0.46, 66, 18, LANCE, { belly: 0.4, root: 0.35 });
  b.shard(-84 + bob(0.45), 5, 0.17, 98, 21, LANCE, { belly: 0.4, root: 0.35 });
  b.shard(-84 + bob(0.95), -6, -0.18, 90, 22, LANCE, { belly: 0.4, root: 0.35 });
  b.shard(-92, 0, 0, 156, 32, LANCE, { belly: 0.36, root: 0.35 });
  // a gleam run down its ridge once a flight
  const g = -46 + 88 * t;
  b.cut(g - 18, -3, g + 18, -3, 9 * Math.sin(t * Math.PI), [0xffffff]);
});

/** ICE's burst: crystals shot up round the body, then broken off it. */
export const ICE_BURST = blowSheet("spell-ice", [132, 148, 132, 84], 11, 420, (b, t) => {
  const grown = ease(t * 6 + 0.55, 2.4);
  const off = ease(span(t, 0.3, 1), 1.8);
  b.burst({
    x: 0,
    y: 0,
    r: 74 + 40 * grown,
    root: 34,
    hole: 116 * span(t, 0, 0.3) ** 0.8,
    points: 15,
    ramp: [0xffffff, 0xffffff, 0xe2f6ff, 0xa9e2ff, 0x5fb2f2],
    seed: 62,
  });
  for (let i = 0; i < 12; i++) {
    const an = -Math.PI / 2 + ((i - 5.5) / 5.5) * 2.45 + (dice(i, 63) - 0.5) * 0.3;
    // the tall ones stand up; those under the body stay clear of the menu's row
    const rise = Math.max(0, -Math.sin(an));
    const long = (34 + 26 * dice(i, 64)) * (1 + 0.95 * rise) * (i % 2 ? 1 : 0.68);
    const root = 22 + 10 * dice(i, 65) + off * (34 + 40 * dice(i, 66));
    const turn = an + off * (dice(i, 67) - 0.5) * 1.6;
    const left = 1 - span(t, 0.45 + 0.2 * dice(i, 68), 0.95);
    b.shard(
      Math.cos(an) * root,
      Math.sin(an) * root * (rise > 0 ? 0.92 : 0.7) + 24 * off * off,
      turn,
      long * grown * (0.35 + 0.65 * left),
      (15 + 10 * rise + 5 * dice(i, 69)) * left,
      ICE,
    );
  }
  b.sparks(
    {
      x: 0,
      y: 0,
      n: 14,
      aim: -Math.PI / 2,
      spread: 3,
      reach: 112,
      ramp: [0xffffff, 0xe2f6ff, 0x9fd4ff, 0x3f7fee],
      seed: 71,
      fall: 44,
      wide: 6,
      from: 24,
    },
    span(t, 0.05, 1),
  );
  for (let i = 0; i < 6; i++) {
    const u = span(t, 0.2 + i * 0.09, 0.55 + i * 0.09);
    const r = 13 * Math.sin(u * Math.PI);
    if (r > 1) glint(b, (dice(i, 72) - 0.5) * 190, -70 + (dice(i, 73) - 0.5) * 130, r, [0xffffff, 0xffffff, 0x9fd4ff]);
  }
});

// from the edge in: white in BOLT's yellow in an indigo rim (all yellow, it
// sank into the foe flashed in its own yellow)
export const VOLT: Ramp = [0x4338ca, 0x6a6af4, 0xfde047, 0xfff7b0, 0xffffff];

/** BOLT's shot: a javelin of lightning, thrown anew every other frame, forks swept back off its bends. */
export const BOLT_SHOT = shot("spell-bolt-shot", [132, 50, 44, 44], (b, _t, frame) => {
  const k = Math.floor(frame / 2);
  const spear = jagged(44, 0, -124, (dice(k, 80) - 0.5) * 22, 15, 17, 88 + k * 11, 27);
  const list: Bolt[] = [spear];
  for (let i = 1; i < 5; i++) {
    const [x, y] = spear.at[Math.min(i, spear.at.length - 2)];
    // off the outer side of the bend
    const side = Math.sign(y) || 1;
    const long = 26 + 22 * dice(i, 92 + k);
    list.push(jagged(x, y, x - long * 0.86, y + side * long * 0.6, 7, 5, 100 + k * 13 + i));
  }
  b.bolts(list, VOLT);
  for (let i = 0; i < 5; i++) {
    const [x, y] = [30 - 110 * dice(i, 104 + k), (dice(i, 108 + k) - 0.5) * 66];
    b.cut(x - 9, y, x + 3, y, 3.5, [0xfff7b0, 0x6a6af4]);
  }
});

/** BOLT's burst: the stroke it came by still on the air, and arcs leaping out of the body, twigs off them. */
export const BOLT_BURST = blowSheet("spell-bolt", [132, 152, 150, 84], 11, 420, (b, t) => {
  const k = Math.floor(t * 5.4);
  const [arcs, twigs]: [Bolt[], Bolt[]] = [[], []];
  const reach = 0.66 + 0.34 * ease(t * 5 + 0.3);
  for (let i = 0; i < 5; i++) {
    const an = -Math.PI / 2 + ((i - 2 + 0.7 * (dice(i, 110 + k) - 0.5)) / 5) * TAU;
    const [cos, sin] = [Math.cos(an), Math.sin(an) * (Math.sin(an) > 0 ? 0.55 : 0.95)];
    const long = (84 + 52 * dice(i, 116 + k)) * reach;
    const root = 4 + 40 * span(t, 0.08, 0.5);
    // short of the STUN it calls up beside the body
    const far = cos < -0.3 ? Math.min(root + long, 112) : root + long;
    const arm = jagged(cos * root, sin * root, cos * far, sin * far, 15, 12, 122 + k * 17 + i, 21);
    arcs.push(arm);
    for (let n = 1; n < arm.at.length - 1; n += 2) {
      const [x, y] = arm.at[n];
      const side = an + (n % 4 === 1 ? 0.75 : -0.75);
      const twig = 22 + 24 * dice(i * 7 + n, 128 + k);
      twigs.push(jagged(x, y, x + Math.cos(side) * twig, y + Math.sin(side) * twig * 0.8, 3.5, 5, 140 + k * 19 + i * 5 + n, 11));
    }
  }
  // from the body back to where it came from
  if (t < 0.34) arcs.push(jagged(-4, 0, -112, -14 + 16 * dice(k, 150), 18 * (1 - span(t, 0, 0.45)), 17, 152 + k, 24));
  const left = 1 - span(t, 0.25, 1) ** 1.4;
  b.bolts(twigs, [0x4338ca, 0xfde047, 0xffffff], left, 1.1);
  b.bolts(arcs, VOLT, left, 1.9);
  // the strike itself, a star on the body for its first three frames
  const heart = 1 - span(t, 0.02, 0.32);
  if (heart > 0)
    b.burst({
      x: 0,
      y: 0,
      r: 40 + 46 * heart,
      root: 20 * heart,
      hole: 0,
      points: 9,
      ramp: [0xffffff, 0xffffff, 0xfff7b0, 0xfde047, 0x4338ca],
      seed: 158 + k,
    });
  b.sparks(
    {
      x: 0,
      y: 0,
      n: 13,
      aim: -Math.PI / 2,
      spread: 3,
      reach: 118,
      ramp: [0xffffff, 0xfff7b0, 0xfde047, 0x6a6af4],
      seed: 160,
      fall: 56,
      wide: 5,
      from: 24,
    },
    t,
  );
});

// from the edge in, burning; burnt out; and the orb's, from its depths out
const ASTRAL: Ramp = [0x4a0a78, 0x9a1fc4, 0xd946ef, 0xf0abfc, 0xfbe4ff, 0xffffff, 0xffffff];
const SPENT: Ramp = [0x2a0a4e, 0x4a0a78, 0x7a16a8, 0xb430da, 0xe879f9, 0xf0abfc];
const ORB: Ramp = [0x3b0a66, 0x6414a8, 0xa52ad8, 0xe45cf5, 0xf9ccff, 0xffffff];

/** NOVA's shot: a sun of violet light, its fire drawn off behind, two bands turning round it. */
export const NOVA_SHOT = shot("spell-nova-shot", [132, 84, 98, 80], (b, t) => {
  // half of each band passes behind it
  const band = (k: number, turn: number, front: boolean): void => {
    for (const half of [0, 0.5]) {
      const from = ((t + k + half) % 1) * TAU;
      if (from < Math.PI !== front) continue;
      b.crescent({
        x: 0,
        y: 0,
        rx: 92,
        ry: 24,
        turn,
        from,
        to: from + 2,
        wide: 9,
        belly: 0.75,
        ramp: [0x9a1fc4, 0xf0abfc, 0xffffff, 0xf0abfc],
      });
    }
  };
  band(0, 0.42, false);
  band(0.3, -0.5, false);
  const fire: Round[] = [{ x: -4, y: 0, r: 60 }];
  for (let i = 1; i < 6; i++) fire.push({ x: -22 - i * 17, y: Math.sin(t * TAU + i) * i * 1.6, r: 46 - i * 6 });
  b.flame(fire, ASTRAL, 0, 15, { grain: 11, long: 1.6, dx: t * 6, wrap: 6, hot: 0.5, lick: 1.1 });
  b.orb(0, 0, 50, ORB, t);
  band(0, 0.42, true);
  band(0.3, -0.5, true);
  glint(b, 0, 0, 20 + 5 * Math.sin(t * TAU), [0xffffff, 0xffffff, 0xf5b8ff]);
});

// violet fire thrown out in a ring, the body seen again through its middle
const nova = (key: string, box: [number, number, number, number], k: number, seed: number, frames: number, ms: number): OwnFx =>
  blowSheet(key, box, frames, ms, (b, t) => {
    const out = ease(t * 1.5 + 0.12, 2.4);
    const n = k > 1 ? 15 : 11;
    const ring: Round[] = Array.from({ length: n }, (_, i) => {
      const an = ((i + 0.6 * dice(i, seed)) / n) * TAU;
      const far = 94 * k * out * (0.82 + 0.3 * dice(i, seed + 1));
      return {
        x: Math.cos(an) * far,
        y: Math.sin(an) * far * (Math.sin(an) > 0 ? 0.5 : 0.78),
        r: (15 + 11 * dice(i, seed + 2)) * k * (1 - 0.5 * t),
      };
    });
    // the orb gone off, for its first two frames
    ring.push({ x: 0, y: 0, r: 52 * k * (1 - span(t, 0.02, 0.26)) });
    for (const an of [0.5, 0.5 + Math.PI])
      b.crescent({
        x: 0,
        y: 0,
        rx: 116 * k * ease(t * 2 + 0.05, 2.4),
        ry: 50 * k * ease(t * 2 + 0.05, 2.4),
        from: an + t,
        to: an + t + 2.7 * (1 - 0.4 * t),
        wide: 10 * k * (1 - span(t, 0.1, 0.85)),
        ramp: [0x7a16a8, 0xd946ef, 0xffffff, 0xf0abfc],
      });
    b.flame(ring, t < 0.4 ? ASTRAL : SPENT, span(t, 0.14, 0.9), seed + 3, {
      grain: 8 * k,
      hot: 1.05 - 0.5 * t,
      lick: 1.15,
      sway: 9 * k,
      dy: t * 3,
    });
    b.sparks(
      {
        x: 0,
        y: 0,
        n: Math.round(12 * k),
        aim: -Math.PI / 2,
        spread: 2.6,
        reach: 100 * k,
        ramp: [0xffffff, 0xfbe4ff, 0xe879f9, 0x9a1fc4],
        seed: seed + 5,
        fall: 26,
        wide: 5,
        from: 22,
      },
      t,
    );
    // a long star through it all, shut before the ring has burnt out
    const ray = 1 - span(t, 0.04, 0.42);
    if (ray > 0) {
      b.cut(-150 * k * ray, 0, 150 * k * ray, 0, 13 * k * ray, [0xffffff, 0xffffff, 0xf5b8ff, 0xd946ef]);
      b.cut(0, -110 * k * ray, 0, 56 * k * ray, 11 * k * ray, [0xffffff, 0xffffff, 0xf5b8ff, 0xd946ef], 1, 0.66);
    }
  });

/** NOVA's first blasts, 40px off the foe's middle; and the last, the big one on it. */
export const NOVA_BLAST = nova("spell-nova", [104, 92, 104, 60], 0.72, 170, 9, 360);
export const NOVA_LAST = nova("spell-nova-last", [172, 150, 172, 84], 1.35, 180, 11, 460);

/** A spell's shot, its burst where it lands, its light and the mark on the ground. */
export interface SpellLook {
  shot: OwnFx;
  burst: OwnFx;
  light: number;
  power: number;
  /** what its light turns the picture to: snow is too bright to be lit any other colour */
  stain: number;
  mark?: Mark;
}
export const SPELL_LOOKS: Record<string, SpellLook> = {
  FIRE: { shot: FIRE_SHOT, burst: FIRE_BURST, light: 0xffa04a, stain: 0xff9a3c, power: 0.8, mark: "scorch" },
  ICE: { shot: ICE_SHOT, burst: ICE_BURST, light: 0x9fdcff, stain: 0x58b4ff, power: 0.55, mark: "frost" },
  BOLT: { shot: BOLT_SHOT, burst: BOLT_BURST, light: 0xc4c0ff, stain: 0x9a8cff, power: 0.8, mark: "volt" },
  NOVA: { shot: NOVA_SHOT, burst: NOVA_BLAST, light: 0xe6a8ff, stain: 0xc050ff, power: 0.5 },
};

export const SPELL_SHEETS: OwnFx[] = [...Object.values(SPELL_LOOKS).flatMap((s) => [s.shot, s.burst]), NOVA_LAST, FIRE_SPIT];
