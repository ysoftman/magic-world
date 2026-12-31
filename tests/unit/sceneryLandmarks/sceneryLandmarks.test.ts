import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import type Phaser from "phaser";
import packed from "../../../src/assets/scenery/landmarks.json";
import { houseCover, type LandmarkMarks, landmarkMarks, seenThrough, workplaceTexture } from "../../../src/sceneryLandmarks";

// what scripts/pack-landmarks.py packed: nothing at all while no sheet is kept
const PACKED: Record<string, LandmarkMarks & { at: number[] }> = packed;
const KEYS = Object.keys(PACKED);
const ROOT = `${import.meta.dir}/../../..`;

const WORKPLACES = ["hut-elder", "stall-shop", "forge", "gate-arena", "tent-gambler", "lodge-hunter"];
const HOUSES = ["house", "house-1", "house-2", "house-3"];
const SETS = [
  [...WORKPLACES, ...WORKPLACES.map((key) => `${key}-winter`)],
  [...HOUSES, ...HOUSES.flatMap((_, level) => [`house-${level}-snow`, `house-${level}-autumn`])],
  ["abyss-gate", "abyss-gate-glow"],
];

describe("the packed buildings", () => {
  test("a set and its other looks are all in or all out", () => {
    for (const set of SETS) {
      const lacking = set.filter((key) => !(key in PACKED));
      expect([[], set]).toContainEqual(lacking);
    }
  });

  test("each takes the place of a grid", () => {
    const source = readFileSync(`${ROOT}/src/art/landmarks.ts`, "utf8");
    // the winter looks are baked from the workplaces' grids under their own names
    // and an autumn look is a drawing's own: no grid has any grass on it
    for (const key of KEYS.filter((k) => !k.endsWith("-autumn"))) expect(source).toContain(`"${key.replace(/-winter$/, "")}"`);
  });

  test("each box is on the sheet, clear of the others", () => {
    const png = readFileSync(`${ROOT}/src/assets/scenery/landmarks.png`);
    const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)];
    const boxes = Object.values(PACKED).map((packedOne) => packedOne.at);
    for (const [i, [x, y, w, h]] of boxes.entries()) {
      expect(x + w).toBeLessThanOrEqual(width);
      expect(y + h).toBeLessThanOrEqual(height);
      for (const [bx, by, bw, bh] of boxes.slice(i + 1)) {
        expect(x < bx + bw && bx < x + w && y < by + bh && by < y + h).toBe(false);
      }
    }
  });

  test("the marks are on their buildings", () => {
    for (const { at, roof, lights = [], lanterns = [], torches = [], hearth } of Object.values(PACKED)) {
      const [, , w, h] = at;
      if (roof !== undefined) expect(roof).toBeWithin(0, h);
      for (const { dx, dy } of [...lights, ...lanterns, ...torches, ...(hearth ? [hearth] : [])]) {
        expect(Math.abs(dx)).toBeLessThan(w / 2);
        expect(Math.abs(dy)).toBeLessThan(h / 2);
      }
    }
  });

  test("the grids' places hold until the sheet is up", () => {
    for (const key of KEYS) expect(landmarkMarks(key)).toBeNull();
    for (const key of WORKPLACES) {
      expect(workplaceTexture(key, null)).toBe(key);
      expect(workplaceTexture(key, "autumn")).toBe(key);
      expect(workplaceTexture(key, "winter")).toBe(`${key}-winter`);
    }
    expect([null, "autumn" as const, "winter" as const].map((look) => houseCover(2, look))).toEqual([null, null, "house-2-snow"]);
  });
});

describe("a fire behind its opening", () => {
  // the HEARTH effect's frame: 24 x 22 cells of 2px, standing on its foot
  const cropOf = (opening: number[]) => {
    let started = () => {};
    let crop: number[] = [];
    const fire = {
      originX: 0.5,
      originY: 1,
      scaleX: 2,
      frame: { realWidth: 24, realHeight: 22 },
      once: (_: string, then: () => void) => {
        started = then;
      },
      setCrop: (...box: number[]) => {
        crop = box;
      },
    };
    seenThrough(fire as unknown as Phaser.GameObjects.Sprite, opening);
    expect(crop).toEqual([]);
    started();
    return crop;
  };

  test("cut on the sides it is wider than", () => {
    expect(cropOf([-16, -30, 12, 0])).toEqual([4, 7, 14, 15]);
  });

  test("whole in an opening it fits", () => {
    const [x, y, w, h] = cropOf([-40, -60, 40, 6]);
    expect([x, y]).toEqual([0, 0]);
    expect(w).toBeGreaterThanOrEqual(24);
    expect(h).toBeGreaterThanOrEqual(22);
  });
});
