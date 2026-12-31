import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import packed from "../../../src/assets/scenery/props.json";
import type { PackedScenery } from "../../../src/scenerySheet";

// what scripts/pack-props.py packed: nothing at all while no sheet is kept
const PACKED: PackedScenery = packed;
const ROOT = `${import.meta.dir}/../../..`;

// px across and down of the grids' textures: what stands a prop up, bumps into
// it or writes its tag reads them
const SIZES: Record<string, readonly [number, number]> = {
  shrine: [96, 96],
  "shrine-spent": [96, 96],
  seal: [96, 96],
  nest: [64, 48],
  "nest-still": [64, 48],
  "seal-plate": [48, 48],
  "seal-plate-lit": [48, 48],
};
const CROPS = ["corn", "bean", "pumpkin", "moonflower"].flatMap((crop) => [`crop-${crop}-young`, `crop-${crop}`]);
// swapped for one another in play
const SETS = [
  ["chest", "chest-open"],
  ["shrine", "shrine-spent", "seal"],
  ["seal-plate", "seal-plate-lit"],
  ["nest", "nest-still"],
  ["abyss-stairs-down", "abyss-stairs-up"],
  ["crop-sprout", ...CROPS],
];
const GRIDS = ["art/props.ts", "art/caveDecor.ts", "ui/Nest.ts", "ui/Seal.ts", "scenes/AbyssScene.ts"];

describe("the packed props", () => {
  test("those swapped in play are all in or all out", () => {
    for (const set of SETS) {
      const lacking = set.filter((key) => !(key in PACKED));
      expect([[], set]).toContainEqual(lacking);
    }
  });

  test("each takes the place of a grid, at its size", () => {
    const source = GRIDS.map((file) => readFileSync(`${ROOT}/src/${file}`, "utf8")).join("\n");
    for (const [key, { at }] of Object.entries(PACKED)) {
      expect(source).toContain(`"${key}"`);
      expect(at.slice(2)).toEqual([...(SIZES[key] ?? [64, 64])]);
    }
  });

  test("each box is on the sheet, clear of the others", () => {
    const png = readFileSync(`${ROOT}/src/assets/scenery/props.png`);
    const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)];
    const boxes = Object.values(PACKED).map(({ at }) => at);
    for (const [i, [x, y, w, h]] of boxes.entries()) {
      expect(x + w).toBeLessThanOrEqual(width);
      expect(y + h).toBeLessThanOrEqual(height);
      for (const [bx, by, bw, bh] of boxes.slice(i + 1)) {
        expect(x < bx + bw && bx < x + w && y < by + bh && by < y + h).toBe(false);
      }
    }
  });
});
