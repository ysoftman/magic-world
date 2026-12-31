import { describe, expect, test } from "bun:test";
import { floraKinds, plant } from "../../../src/ui/flora";
import { Wind } from "../../../src/ui/wind";

// from a view of `width` px at the world's `left`, for `s` seconds
const blowFor = (wind: Wind, s: number, left = 0, width = 1280): void => {
  for (let i = 0; i < s * 60; i++) wind.step(1 / 60, left, left + width);
};

describe("the wind", () => {
  test("a gust reaches the right of the view before its left", () => {
    const wind = new Wind(() => 0);
    wind.blow(1360, 1);
    blowFor(wind, 1.2);
    expect(wind.gustAt(1200)).toBeGreaterThan(0.5);
    expect(wind.gustAt(300)).toBe(0);
    blowFor(wind, 1.4);
    expect(wind.gustAt(300)).toBeGreaterThan(0.5);
    expect(wind.gustAt(1200)).toBeLessThan(0.5);
  });

  test("its front passes over every tree once", () => {
    const wind = new Wind(() => 0.5);
    wind.blow(1360, 1);
    const trees = [40, 333, 777, 1199];
    const met = trees.map(() => 0);
    for (let i = 0; i < 60 * 3; i++) {
      wind.step(1 / 60, 0, 1280);
      // the first gust alone: the next may be on its way by now
      const sweep = wind.sweeps[0];
      trees.forEach((x, n) => {
        if (sweep && x <= sweep.from && x > sweep.to) met[n]++;
      });
    }
    expect(met).toEqual([1, 1, 1, 1]);
  });

  test("it stays within 0..1, blows harder in a storm, and old gusts are let go", () => {
    const mean = (mood: number): number => {
      const wind = new Wind(() => mood);
      let sum = 0;
      for (let i = 0; i < 60 * 120; i++) {
        wind.step(1 / 60, 0, 1280);
        const now = wind.at(640);
        expect(now).toBeGreaterThanOrEqual(0);
        expect(now).toBeLessThanOrEqual(1);
        sum += now;
      }
      expect(wind.sweeps.length).toBeLessThan(5);
      return sum / (60 * 120);
    };
    expect(mean(1)).toBeGreaterThan(mean(0.15) * 1.5);
  });

  test("none at all with less motion asked for", () => {
    const wind = new Wind(() => 1, true);
    blowFor(wind, 30);
    expect(wind.at(640)).toBe(0);
    expect(wind.sweeps.length).toBe(0);
  });
});

describe("the undergrowth", () => {
  const CELLS = 32;
  const luma = (c: number): number => 0.299 * (c & 255) + 0.587 * ((c >>> 8) & 255) + 0.114 * ((c >>> 16) & 255);
  const abgr = (rgb: number): number => (0xff000000 | ((rgb & 255) << 16) | (rgb & 0xff00) | (rgb >>> 16)) >>> 0;
  const GROUNDS = { "tiles16-forest": 0x2f4b30, "tiles16-forestautumn": 0x3d5226, "tiles16-snow": 0xaebfce };

  for (const [tiles, season] of [
    ["tiles16-forest", "spring"],
    ["tiles16-forest", "summer"],
    ["tiles16-forestautumn", "autumn"],
    ["tiles16-snow", "winter"],
  ] as const)
    test(`${season}'s stays on its tile and close to its ground`, () => {
      const kinds = floraKinds(season, tiles);
      const bare = abgr(GROUNDS[tiles]);
      const ground = new Uint32Array(64 * 64).fill(bare);
      for (const flora of [...kinds.meadow, ...kinds.shade, ...kinds.tall]) {
        const shapes = [0, 4].map((lean) => {
          const out = new Uint32Array(CELLS * CELLS);
          plant(out, CELLS, flora, lean, ground);
          return out;
        });
        for (const out of shapes) {
          const grown = [...out].filter((c) => c);
          expect(grown.length).toBeGreaterThan(8);
          // the walkers over it must not be lost in it: AGENTS.md's 20 of
          // brightness, for what covers more than the few cells of a cap
          const far = grown.filter((c) => Math.abs(luma(c) - luma(bare)) > 45).length;
          expect(far / (CELLS * CELLS)).toBeLessThan(0.035);
          expect(grown.length / (CELLS * CELLS)).toBeLessThan(0.4);
        }
      }
    });

  test("what stands bends with the wind", () => {
    const { tall } = floraKinds("spring", "tiles16-forest");
    const ground = new Uint32Array(64 * 64).fill(abgr(0x263f2a));
    const [still, blown] = [0, 4].map((lean) => {
      const out = new Uint32Array(CELLS * CELLS);
      plant(out, CELLS, tall[0], lean, ground);
      return out;
    });
    expect(blown).not.toEqual(still);
  });
});
