import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import packed from "../../../src/assets/sheets/sheets.json";
import { beaten, beatsOf, bend, type Cut, cutOf, cutsOf, HERO_CUTS, type Stance, stanceOf, toward } from "../../../src/battleBends";
import { BETWEEN_POSES, type FoePose, MOVE_POSES, POSED_FOES } from "../../../src/foePoses";
import type { Texels } from "../../../src/monsterSteps";
import { PACES } from "../../../src/monsterWalk";

interface Sheet {
  cell: number[];
  foot: number;
  cols: number;
  frames: string[];
}
const PACKED = packed as Record<string, Sheet>;
const KINDS = Object.keys(POSED_FOES);
const BEATING = KINDS.filter((kind) => beatsOf(kind).length > 0);

// A packed sheet's pixels: 8-bit RGBA without interlace, as pack-sheets.py writes them.
function pixelsOf(key: string): Texels {
  const file = readFileSync(new URL(`../../../src/assets/sheets/${key}.png`, import.meta.url));
  const [w, h] = [file.readUInt32BE(16), file.readUInt32BE(20)];
  expect([key, file[24], file[25], file[28]]).toEqual([key, 8, 6, 0]);
  const parts: Buffer[] = [];
  for (let at = 8; at < file.length; at += file.readUInt32BE(at) + 12)
    if (file.toString("latin1", at + 4, at + 8) === "IDAT") parts.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
  const raw = inflateSync(Buffer.concat(parts));
  const data = new Uint8ClampedArray(w * h * 4);
  const row = w * 4;
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const left = x >= 4 ? data[y * row + x - 4] : 0;
      const up = y > 0 ? data[(y - 1) * row + x] : 0;
      const corner = x >= 4 && y > 0 ? data[(y - 1) * row + x - 4] : 0;
      const p = left + up - corner;
      const [a, b, c] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
      const paeth = a <= b && a <= c ? left : b <= c ? up : corner;
      data[y * row + x] = (raw[y * (row + 1) + 1 + x] + [0, left, up, (left + up) >> 1, paeth][filter]) & 255;
    }
  }
  return { data, w, h };
}

// ...and its frames by their names
function framesOf(key: string): Map<string, Texels> {
  const { cell, cols, frames } = PACKED[key];
  const [w, h] = cell;
  const sheet = pixelsOf(key);
  return new Map(
    frames.map((name, i) => {
      const data = new Uint8ClampedArray(w * h * 4);
      const from = (Math.floor(i / cols) * h * sheet.w + (i % cols) * w) * 4;
      for (let y = 0; y < h; y++) data.set(sheet.data.subarray(from + y * sheet.w * 4, from + (y * sheet.w + w) * 4), y * w * 4);
      return [name, { data, w, h }];
    }),
  );
}

const solid = ({ data }: Texels, i: number): boolean => data[i * 4 + 3] >= 128;
const inked = (from: Texels): number => {
  let n = 0;
  for (let i = 0; i < from.w * from.h; i++) if (solid(from, i)) n++;
  return n;
};
const topOf = (from: Texels): number => {
  for (let i = 0; i < from.w * from.h; i++) if (solid(from, i)) return Math.floor(i / from.w);
  return from.h;
};
const lowestOf = (from: Texels): number => {
  for (let i = from.w * from.h - 1; i >= 0; i--) if (solid(from, i)) return Math.floor(i / from.w);
  return -1;
};

// a species' cuts, as sheets.ts bakeCuts makes them
function cutAll(key: string, cuts: Readonly<Partial<Record<string, Cut>>>): { drawn: Map<string, Texels>; cut: Map<string, Texels> } {
  const drawn = framesOf(key);
  const foot = PACKED[key].foot;
  const cut = new Map<string, Texels>();
  const own = new Map(drawn);
  const idle = drawn.get("idle");
  for (const pose of beatsOf(key)) {
    const beat = idle && !drawn.has(pose) ? beaten(key, pose, idle) : null;
    if (beat) {
      cut.set(pose, beat);
      own.set(pose, beat);
    }
  }
  const stances = new Map<string, Stance>();
  for (const [name, recipe] of Object.entries(cuts)) {
    if (drawn.has(name) || !recipe) continue;
    const made = cutOf(recipe, key, (n) => own.get(n) ?? null, foot, stances);
    if (made) cut.set(name, made);
  }
  return { drawn, cut };
}

describe("the cuts of every foe with a sheet", () => {
  for (const kind of KINDS)
    test(kind, () => {
      const { drawn, cut } = cutAll(kind, cutsOf(kind));
      const has = (name: string): boolean => drawn.has(name) || cut.has(name);
      // all of the blow and the hurt; the breath and the gathering only of one that breathes
      const asked = [...MOVE_POSES, ...BETWEEN_POSES].filter((pose) => pose !== "blink");
      const none = BEATING.includes(kind) ? ["gather", "uncurl"] : [];
      expect(asked.filter((pose) => !has(pose))).toEqual(none as FoePose[]);
      const foot = PACKED[kind].foot;
      const flat = stanceOf(drawn.get("idle") as Texels, foot).tall;
      for (const [name, picture] of cut) {
        const from = drawn.get(cutsOf(kind)[name as FoePose]?.of.find((n) => drawn.has(n)) ?? "idle") as Texels;
        // the same cell, and about as much of the body in it: nothing cut off or left out
        expect([name, picture.w, picture.h]).toEqual([name, from.w, from.h]);
        const share = inked(picture) / inked(from);
        expect(share > 0.8 && share < 1.2 ? name : `${name} ${share}`).toBe(name);
        // it stands where its picture does, give or take a texel, but for a wing beaten under its feet
        if (!BEATING.includes(kind)) expect(Math.abs(lowestOf(picture) - lowestOf(from))).toBeLessThanOrEqual(2);
      }
      // a raised club goes no nearer the foe's window than its wind-up does
      const [coil, charge] = [cut.get("coil"), drawn.get("charge")];
      if (coil && charge) expect(topOf(coil)).toBeGreaterThanOrEqual(topOf(charge) - 1);
      expect(flat).toBeGreaterThan(20);
    });

  test("one that beats by itself has a time for it", () => {
    expect(BEATING.length).toBeGreaterThanOrEqual(6);
    for (const kind of BEATING) expect([kind, "ms" in PACES[kind]]).toEqual([kind, true]);
  });
});

describe("the hero's cuts", () => {
  test("all of them, in its cell", () => {
    const { drawn, cut } = cutAll("hero", HERO_CUTS);
    expect([...cut.keys()].sort()).toEqual(Object.keys(HERO_CUTS).sort());
    for (const [name, picture] of cut) {
      const from = drawn.get(HERO_CUTS[name as keyof typeof HERO_CUTS].of[0]) as Texels;
      const share = inked(picture) / inked(from);
      expect(share > 0.85 && share < 1.15 ? name : `${name} ${share}`).toBe(name);
    }
  });

  test("its breath sinks, a little and then a little more", () => {
    const { drawn, cut } = cutAll("hero", HERO_CUTS);
    const [rest, half, low] = [drawn.get("atk0"), cut.get("breath"), cut.get("breath2")].map((p) => topOf(p as Texels));
    expect(half).toBeGreaterThan(rest);
    expect(low).toBeGreaterThan(half);
    expect(low - rest).toBeLessThanOrEqual(8);
  });
});

describe("a bend", () => {
  // a plain post standing on row 90 of a 100 px cell
  const post = (x0: number, x1: number, y0: number): Texels => {
    const data = new Uint8ClampedArray(100 * 100 * 4);
    for (let y = y0; y < 90; y++) for (let x = x0; x < x1; x++) data.set([200, 100, 50, 255], (y * 100 + x) * 4);
    return { data, w: 100, h: 100 };
  };

  test("reads how a picture stands", () => {
    const { at, lean, tall } = stanceOf(post(40, 60, 30), 10);
    expect(at).toBeCloseTo(50);
    expect(lean).toBeCloseTo(0);
    expect(tall).toBeCloseTo(54, -1);
  });

  test("goes part of the way, past it and away from it, and no further than a body gives", () => {
    const [from, to] = [
      { at: 50, lean: 0, tall: 60 },
      { at: 40, lean: -4, tall: 57 },
    ];
    expect(Math.abs(toward(from, to, 0).shift)).toBe(0);
    expect(toward(from, to, 0)).toMatchObject({ tall: 1, wide: 1 });
    expect(toward(from, to, 0.5).shift).toBeCloseTo(-5);
    expect(toward(from, to, -0.5).shift).toBeCloseTo(5);
    expect(toward(from, to, 0.5).lean).toBeLessThan(0);
    expect(toward(from, { ...to, tall: 6 }, 1).tall).toBe(0.9);
    expect(toward(from, { ...to, lean: -500 }, 1).lean).toBeCloseTo(-60 * 0.16);
  });

  test("keeps a body asked out of its cell inside it", () => {
    const from = post(4, 24, 6);
    const stance = stanceOf(from, 10);
    const out = bend(from, 10, stance, { shift: -30, lean: -10, tall: 1.2, wide: 1 });
    expect(inked(out)).toBeGreaterThan(inked(from) * 0.95);
  });
});
