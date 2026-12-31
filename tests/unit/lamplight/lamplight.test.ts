import { describe, expect, test } from "bun:test";
import { castBy, type Lamp, waver } from "../../../src/ui/lamplight";

const NONE = { lean: 0.6, rise: 0.34, alpha: 0 };
const MOON = { lean: 0.6, rise: 0.34, alpha: 0.18 };
const lamp = (x: number, y: number, level = 1): Lamp => ({ x, y, radius: 40, level });

describe("castBy", () => {
  test("falls away from the lamp, on every side of it", () => {
    expect(castBy([lamp(0, 0)], 50, 0, NONE).lean).toBeGreaterThan(0.2);
    expect(castBy([lamp(0, 0)], -50, 0, NONE).lean).toBeLessThan(-0.2);
    // below the lamp it comes toward the viewer, above it goes up the screen
    expect(castBy([lamp(0, 0)], 0, 50, NONE).rise).toBeLessThan(-0.1);
    expect(castBy([lamp(0, 0)], 0, -50, NONE).rise).toBeGreaterThan(0.1);
  });

  test("no lamp near, the sky's own", () => {
    const far = castBy([lamp(0, 0)], 900, 0, MOON);
    expect(far.lean).toBeCloseTo(MOON.lean);
    expect(far.rise).toBeCloseTo(MOON.rise);
    expect(far.alpha).toBe(MOON.alpha);
    expect(castBy([], 0, 0, NONE).alpha).toBe(0);
  });

  test("between two alike it is short, and the brighter wins", () => {
    const even = castBy([lamp(-50, 0), lamp(50, 0)], 0, 0, NONE);
    expect(Math.abs(even.lean)).toBeLessThan(0.01);
    expect(castBy([lamp(-50, 0), lamp(50, 0, 0.3)], 0, 0, NONE).lean).toBeGreaterThan(0.1);
  });

  test("it never jumps as one walks past, lamp to lamp", () => {
    const street = [lamp(0, 0), lamp(120, -30, 0.7), lamp(260, 20)];
    let was = castBy(street, -150, 24, MOON);
    for (let x = -149; x < 420; x++) {
      const now = castBy(street, x, 24, MOON);
      expect(Math.abs(now.lean - was.lean)).toBeLessThan(0.04);
      expect(Math.abs(now.rise - was.rise)).toBeLessThan(0.04);
      expect(Math.abs(now.alpha - was.alpha)).toBeLessThan(0.02);
      was = now;
    }
  });
});

describe("waver", () => {
  test("stays in its bounds and moves smoothly", () => {
    for (let ms = 0; ms < 20000; ms += 16) {
      expect(Math.abs(waver(ms, 1.3))).toBeLessThanOrEqual(1);
      expect(Math.abs(waver(ms + 16, 1.3) - waver(ms, 1.3))).toBeLessThan(0.15);
    }
  });
});
