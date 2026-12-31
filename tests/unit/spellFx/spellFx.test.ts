import { describe, expect, test } from "bun:test";
import { BLOW_CELL } from "../../../src/blowFx";
import { Pad } from "../../../src/fxPad";
import { BOLT_BURST, FIRE_BURST, ICE_BURST, NOVA_BLAST, NOVA_LAST, SPELL_LOOKS, SPELL_SHEETS } from "../../../src/spellFx";
import type { OwnFx } from "../../../src/ui/fxKit";

const BURSTS = [FIRE_BURST, ICE_BURST, BOLT_BURST, NOVA_BLAST, NOVA_LAST];
const frameOf = (fx: OwnFx, f: number): Pad => {
  const p = new Pad(fx.w, fx.h, fx.ox, fx.oy);
  fx.draw(p, f / (fx.loop ? fx.frames : fx.frames - 1), f);
  return p;
};
const ink = (p: Pad): number => p.data.reduce((n, v, i) => (i % 4 === 3 ? n + v / 255 : n), 0);
const seen = (p: Pad, x: number, y: number): boolean => p.data[((y + p.oy) * p.w + x + p.ox) * 4 + 3] > 200;

describe("the spells' sheets", () => {
  test("a burst is there as it lands and gone by its end", () => {
    for (const fx of BURSTS) {
      const most = Math.max(...Array.from({ length: fx.frames }, (_, f) => ink(frameOf(fx, f))));
      expect(ink(frameOf(fx, 0)) / most, `${fx.key} at once`).toBeGreaterThan(0.25);
      expect(ink(frameOf(fx, fx.frames - 1)) / most, `${fx.key} at its end`).toBeLessThan(0.02);
    }
  });

  test("a shot loops, with something to show in every frame", () => {
    for (const { shot } of Object.values(SPELL_LOOKS)) {
      expect(shot.loop, shot.key).toBe(true);
      const all = Array.from({ length: shot.frames }, (_, f) => ink(frameOf(shot, f)));
      expect(Math.min(...all) / Math.max(...all), shot.key).toBeGreaterThan(0.6);
    }
  });

  test("a frame drawn twice is the same", () => {
    for (const fx of SPELL_SHEETS) expect(frameOf(fx, 2).data).toEqual(frameOf(fx, 2).data);
  });

  test("the foe's face is in the clear by the middle of the burst", () => {
    for (const fx of BURSTS) {
      const p = frameOf(fx, Math.floor(fx.frames / 2));
      let on = 0;
      for (let y = -36; y < 0; y += 2) for (let x = -40; x < 0; x += 2) if (seen(p, x, y)) on++;
      expect(on / 360, fx.key).toBeLessThan(0.25);
    }
  });

  test("none reaches down to the menu's row", () => {
    // NOVA's second blast lands 28px lower
    for (const fx of BURSTS) expect((fx.h - fx.oy) * BLOW_CELL + (fx === NOVA_BLAST ? 28 : 0)).toBeLessThanOrEqual(92);
  });

  test("no two share a key", () => {
    expect(new Set(SPELL_SHEETS.map((fx) => fx.key)).size).toBe(SPELL_SHEETS.length);
  });
});
