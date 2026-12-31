import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import packed from "../../../src/assets/scenery/icons.json";
import type { PackedScenery } from "../../../src/scenerySheet";

const ROOT = `${import.meta.dir}/../../..`;
// what scripts/pack-icons.py packed: nothing at all while a sheet is missing
const PACKED: PackedScenery = packed;
// what bakeIcons bakes, read from its source: the module needs Phaser to run
const grids = [...readFileSync(`${ROOT}/src/art/icons.ts`, "utf8").matchAll(/makeTexture\(this, "(icon-\w+)"/g)].map((m) => m[1]);

describe("the packed item icons", () => {
  test("every icon there is a grid of, or none of them", () => {
    expect(grids.length).toBeGreaterThan(40);
    expect([[], grids.toSorted()]).toContainEqual(Object.keys(PACKED).sort());
  });

  // the panels draw one at half its size
  test("each is 64px and on the sheet", () => {
    const png = readFileSync(`${ROOT}/src/assets/scenery/icons.png`);
    const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)];
    for (const { at } of Object.values(PACKED)) {
      expect(at.slice(2)).toEqual([64, 64]);
      expect(at[0] + 64).toBeLessThanOrEqual(width);
      expect(at[1] + 64).toBeLessThanOrEqual(height);
    }
  });
});
