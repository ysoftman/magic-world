import { describe, expect, test } from "bun:test";
import { Pad } from "../../../src/fxPad";
import * as sheets from "../../../src/skillBlows";
import * as cuts from "../../../src/techBlows";
import type { OwnFx } from "../../../src/ui/fxKit";

const ALL: OwnFx[] = [...Object.values(sheets), ...Object.values(cuts)];
const LANDS = [
  sheets.METEOR_HIT,
  sheets.QUAKE_JOLT,
  sheets.QUAKE_HEAVE,
  sheets.CLAP,
  sheets.PILLAR,
  sheets.SMITE_FALL,
  sheets.VOID_BURST,
  sheets.HOLE_POP,
  sheets.CLEAVE_SLAM,
  cuts.SLASH_DOWN,
  cuts.SLASH_UP,
];
const MID = [sheets.VOID_PULL, sheets.VOID_BURST, sheets.HOLE, sheets.HOLE_POP, cuts.SLASH_DOWN, cuts.SLASH_UP, cuts.UPPER];
const frameOf = (fx: OwnFx, f: number): Pad => {
  const p = new Pad(fx.w, fx.h, fx.ox, fx.oy);
  fx.draw(p, f / (fx.loop ? fx.frames : fx.frames - 1), f);
  return p;
};
const ink = (p: Pad): number => p.data.reduce((n, v, i) => (i % 4 === 3 ? n + v / 255 : n), 0);

describe("the moves' own sheets", () => {
  test("what lands is there at once and gone by its end", () => {
    for (const fx of LANDS) {
      const most = Math.max(...Array.from({ length: fx.frames }, (_, f) => ink(frameOf(fx, f))));
      expect(ink(frameOf(fx, 0)) / most, `${fx.key} at once`).toBeGreaterThan(0.2);
      expect(ink(frameOf(fx, fx.frames - 1)) / most, `${fx.key} at its end`).toBeLessThan(0.03);
    }
  });

  test("a frame drawn twice is the same", () => {
    for (const fx of ALL) expect(frameOf(fx, 2).data, fx.key).toEqual(frameOf(fx, 2).data);
  });

  test("none goes over the windows' lower edge (y 200) or down to the menu's row (y 490)", () => {
    for (const fx of ALL) {
      if (fx === sheets.METEOR_ROCK) continue;
      const at = MID.includes(fx) ? 400 : 456;
      expect(at - fx.oy, `${fx.key} top`).toBeGreaterThanOrEqual(200);
      expect(at + fx.h - fx.oy, `${fx.key} foot`).toBeLessThanOrEqual(492);
    }
  });

  test("no two share a key", () => {
    expect(new Set(ALL.map((fx) => fx.key)).size).toBe(ALL.length);
  });
});
