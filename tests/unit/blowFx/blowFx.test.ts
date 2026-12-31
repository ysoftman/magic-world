import { describe, expect, test } from "bun:test";
import { BLOW_CELL, BLOWS, CRIT, CUT, GOLD_CUT, HIT } from "../../../src/blowFx";
import { Pad } from "../../../src/fxPad";
import type { OwnFx } from "../../../src/ui/fxKit";

const frameOf = (fx: OwnFx, f: number): Pad => {
  const p = new Pad(fx.w, fx.h, fx.ox, fx.oy);
  fx.draw(p, f / (fx.frames - 1), f);
  return p;
};
// how much of the round `r` px about (x, y) is covered, 0..1
const covered = (p: Pad, x: number, y: number, r: number): number => {
  let [on, all] = [0, 0];
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      all++;
      on += p.data[((y + dy + p.oy) * p.w + x + dx + p.ox) * 4 + 3] / 255;
    }
  return on / all;
};
const ink = (p: Pad): number => p.data.reduce((n, v, i) => (i % 4 === 3 ? n + v / 255 : n), 0);

describe("the blows' sheets", () => {
  test("each is there at the contact and gone by its end", () => {
    for (const fx of BLOWS) {
      const most = Math.max(...Array.from({ length: fx.frames }, (_, f) => ink(frameOf(fx, f))));
      expect(ink(frameOf(fx, 0)) / most, `${fx.key} at once`).toBeGreaterThan(0.25);
      expect(ink(frameOf(fx, fx.frames - 1)) / most, `${fx.key} at its end`).toBeLessThan(0.02);
    }
  });

  test("a frame drawn twice is the same", () => {
    for (const fx of BLOWS) expect(frameOf(fx, 2).data).toEqual(frameOf(fx, 2).data);
  });

  test("the body struck is in the clear within the freeze", () => {
    // the head and chest of a 128px body; at 45ms a frame the third is up from 90ms
    for (const fx of [HIT, CUT, GOLD_CUT]) expect(covered(frameOf(fx, 3), -22, -20, 26), fx.key).toBeLessThan(0.15);
    expect(covered(frameOf(CRIT, 4), -30, -24, 24)).toBeLessThan(0.15);
  });

  test("none reaches down to the menu's row", () => {
    for (const fx of BLOWS) expect((fx.h - fx.oy) * BLOW_CELL).toBeLessThanOrEqual(92);
  });
});
