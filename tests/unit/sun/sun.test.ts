import { describe, expect, test } from "bun:test";
import { castAt, daylightAt, lowSunAt, moonAt, regionOf, sunThrough } from "../../../src/ui/sun";

const TENTHS = Array.from({ length: 24 * 60 }, (_, i) => i / 60);

describe("castAt", () => {
  test("morning falls to the right, evening to the left, always up the screen", () => {
    expect(castAt(8).lean).toBeGreaterThan(0.5);
    expect(castAt(18).lean).toBeLessThan(-0.5);
    for (const h of TENTHS) expect(castAt(h).rise).toBeGreaterThan(0);
  });

  test("the noon shadow is the darkest and the shortest", () => {
    const noon = castAt(13);
    for (const h of TENTHS) expect(castAt(h).alpha).toBeLessThanOrEqual(noon.alpha);
    expect(Math.abs(noon.lean)).toBeLessThan(Math.abs(castAt(7).lean));
    expect(castAt(23).alpha).toBeLessThan(noon.alpha / 2 + 0.01);
  });

  test("it never jumps: no minute turns or darkens it by more than a step the eye passes over", () => {
    for (const h of TENTHS) {
      const [a, b] = [castAt(h), castAt((h + 1 / 60) % 24)];
      expect(Math.abs(b.alpha - a.alpha)).toBeLessThan(0.02);
      // the sun hands over to the moon only while neither casts
      if (a.alpha > 0.02 && b.alpha > 0.02) expect(Math.abs(b.lean - a.lean)).toBeLessThan(0.02);
    }
  });
});

describe("sunThrough", () => {
  test("a clear sky lets it all through, a storm and the cave none", () => {
    expect(sunThrough("town", "clear")).toBe(1);
    expect(sunThrough("town", "storm")).toBe(0);
    expect(sunThrough("dungeon", "none")).toBe(0);
    expect(sunThrough("forest", "clear")).toBeLessThan(sunThrough("town", "clear"));
  });
});

describe("the sky's light", () => {
  test("the low sun comes from the left in the morning, from the right in the evening, and never both", () => {
    expect(lowSunAt(7, "left")).toBeGreaterThan(0.9);
    expect(lowSunAt(18, "right")).toBeGreaterThan(0.9);
    for (const h of TENTHS) expect(lowSunAt(h, "left") * lowSunAt(h, "right")).toBe(0);
  });

  test("no clouds' shade by night", () => {
    expect(daylightAt(12)).toBe(1);
    for (const h of [0, 3, 5.5, 19.5, 23]) expect(daylightAt(h)).toBe(0);
  });

  test("the moon is in the water by night only, and comes and goes slowly", () => {
    expect(moonAt(23)).toBe(1);
    expect(moonAt(2)).toBe(1);
    for (const h of [6, 9, 12, 17, 19.5]) expect(moonAt(h)).toBe(0);
    for (const h of TENTHS) expect(Math.abs(moonAt(h) - moonAt((h + 1 / 60) % 24))).toBeLessThan(0.02);
  });

  test("both caves are under the cave's sky", () => {
    expect(regionOf("Abyss")).toBe("dungeon");
    expect(regionOf("Town")).toBe("town");
  });
});
