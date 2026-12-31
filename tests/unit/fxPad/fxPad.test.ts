import { describe, expect, test } from "bun:test";
import { dice, Pad, rampAt } from "../../../src/fxPad";

const cell = (p: Pad, x: number, y: number): number[] => [
  ...p.data.slice(((y + p.oy) * p.w + x + p.ox) * 4, ((y + p.oy) * p.w + x + p.ox) * 4 + 4),
];
const drawn = (p: Pad): number => p.data.filter((_, i) => i % 4 === 3).reduce((n, a) => n + (a ? 1 : 0), 0);

describe("fxPad", () => {
  test("dice is stable, spread over 0..1 and different by trait", () => {
    const all = Array.from({ length: 2000 }, (_, i) => dice(i));
    expect(all).toEqual(Array.from({ length: 2000 }, (_, i) => dice(i)));
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...all)).toBeLessThan(1);
    expect(Math.abs(all.reduce((a, b) => a + b) / 2000 - 0.5)).toBeLessThan(0.03);
    expect(dice(3, 0)).not.toBe(dice(3, 1));
  });

  test("a ramp keeps to its own colours at both ends", () => {
    expect([-1, 0, 0.5, 1, 2].map((t) => rampAt([1, 2, 3], t))).toEqual([1, 1, 2, 3, 3]);
  });

  test("draws about the anchor and drops what falls outside", () => {
    const p = new Pad(5, 4, 2, 3);
    p.px(0, 0, 0x102030);
    expect(cell(p, 0, 0)).toEqual([16, 32, 48, 255]);
    for (const [x, y] of [
      [-3, 0],
      [3, 0],
      [0, 1],
      [0, -4],
    ])
      p.px(x, y, 0xffffff);
    expect(drawn(p)).toBe(1);
    p.erase(0, 0);
    expect(drawn(p)).toBe(0);
  });

  test("lays over and adds light", () => {
    const p = new Pad(1, 1, 0, 0);
    p.px(0, 0, 0xff0000);
    p.px(0, 0, 0x0000ff, 0.5);
    expect(cell(p, 0, 0)).toEqual([128, 0, 128, 255]);
    p.glow(0, 0, 0x00ff00, 0.5);
    expect(cell(p, 0, 0)).toEqual([128, 128, 128, 255]);
  });

  test("a see-through line, disc and ring lay each cell once", () => {
    const p = new Pad(21, 21, 10, 10);
    p.line(-8, -5, 8, 4, 0xffffff, 0.5);
    p.disc(0, 7, 2, 0xffffff, 0.5);
    p.ring(6, -6, 3, 0xffffff, 0.5);
    expect(new Set(p.data.filter((_, i) => i % 4 === 3))).toEqual(new Set([0, 128]));
  });

  test("a ring is hollow and a flat disc is wider than tall", () => {
    const p = new Pad(21, 21, 10, 10);
    p.ring(0, 0, 6, 0xffffff);
    expect(cell(p, 0, 0)[3]).toBe(0);
    expect(cell(p, 6, 0)[3]).toBe(255);
    p.clear();
    p.disc(0, 0, 8, 0xffffff, 1, 3);
    expect([cell(p, 8, 0)[3], cell(p, 0, 3)[3], cell(p, 0, 4)[3]]).toEqual([255, 255, 0]);
  });
});
