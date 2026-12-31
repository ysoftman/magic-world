import { describe, expect, test } from "bun:test";
import { drawWipe, inOrder, TONES, WIPE_H, WIPE_KINDS, WIPE_W, type WipeKind, type WipeMap } from "../../../src/wipeMaps";

function draw(kind: WipeKind): WipeMap {
  const work = drawWipe(kind);
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
}
const maps = new Map(WIPE_KINDS.map((k) => [k, draw(k)]));

describe.each([...WIPE_KINDS])("%s", (kind) => {
  const { when, tone } = maps.get(kind) as WipeMap;

  test("has a time and a shade for every cell", () => {
    expect(when.length).toBe(WIPE_W * WIPE_H);
    expect(tone.length).toBe(WIPE_W * WIPE_H);
    expect(Math.max(...new Set(tone))).toBeLessThan(TONES);
    expect(new Set(tone).size).toBeGreaterThan(2);
  });

  // a cover that is all there halfway, or still open at nine tenths, is a cut and not a sweep
  test("covers the screen at an even pace", () => {
    const { from } = inOrder(when);
    const covered = (t: number): number => from[Math.round(t * 256)] / when.length;
    expect(covered(0.25)).toBeLessThan(0.4);
    expect(covered(0.5)).toBeGreaterThan(0.25);
    expect(covered(0.5)).toBeLessThan(0.8);
    expect(covered(0.9)).toBeGreaterThan(0.8);
  });
});

test("inOrder lists every cell once, each under its own time", () => {
  const { when } = maps.get("rock") as WipeMap;
  const { order, from } = inOrder(when);
  expect(new Set(order).size).toBe(when.length);
  expect(from[256]).toBe(when.length);
  for (let t = 0; t < 256; t += 17)
    for (let i = from[t]; i < from[t + 1]; i++) if (when[order[i]] !== t) throw new Error(`${i} is not of ${t}`);
});
