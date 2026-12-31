import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import packed from "../../../src/assets/scenery/fishing.json";
import type { PackedScenery } from "../../../src/scenerySheet";

// what scripts/pack-fishing.py packed: nothing at all while no sheet is kept
const PACKED: PackedScenery = packed;
const VIEWS = ["fishing-pond", "fishing-pond-autumn", "fishing-lake"];

describe("the packed fishing views", () => {
  test("every view and the float, or none of them", () => {
    expect([[], [...VIEWS, "fishing-float"].sort()]).toContainEqual(Object.keys(PACKED).sort());
  });

  // the panel lays its float, its effects and its lines by this size
  test("each view is 600 x 82", () => {
    for (const key of VIEWS) if (key in PACKED) expect(PACKED[key].at.slice(2)).toEqual([600, 82]);
  });

  test("each box is on the sheet", () => {
    const png = readFileSync(`${import.meta.dir}/../../../src/assets/scenery/fishing.png`);
    const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)];
    for (const { at } of Object.values(PACKED)) {
      expect(at[0] + at[2]).toBeLessThanOrEqual(width);
      expect(at[1] + at[3]).toBeLessThanOrEqual(height);
    }
  });
});
