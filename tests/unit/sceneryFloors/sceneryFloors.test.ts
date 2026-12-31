import { describe, expect, test } from "bun:test";
import { T_GRASS, T_PATH, TILE } from "../../../src/levels";
import { FLOORS, floorPieces } from "../../../src/sceneryFloors";

const [G, P] = [T_GRASS, T_PATH];
const luma = (c: number): number => 0.299 * (c >> 16) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255);

describe("the drawn floors' colours", () => {
  // what stands on a floor has to stand out from it: check:art holds the grids'
  // tiles to the same (their own colours it cannot see here)
  test("no colour of a floor is more than 20 lighter or darker than their middle", () => {
    for (const looks of Object.values(FLOORS))
      for (const { ramp } of Object.values(looks)) {
        const lights = ramp.map(luma);
        for (const light of lights) expect(Math.abs(light - lights[2])).toBeLessThanOrEqual(20);
        expect(lights).toEqual(lights.toSorted((a, b) => a - b));
      }
  });
});

describe("where a floor lies", () => {
  const half = TILE / 2;

  test("one piece over each block of its cells", () => {
    const grid = [
      [P, P, G, P],
      [P, P, G, G],
      [G, P, G, G],
    ];
    expect(floorPieces(grid, P, [])).toEqual([
      [0, 0, 2 * TILE, 2 * TILE],
      [3 * TILE, 0, TILE, TILE],
      [TILE, 2 * TILE, TILE, TILE],
    ]);
  });

  test("the whole of each tile of its edge too, and nothing past the map", () => {
    const corners: [number, number][] = [
      [1, 1],
      [2, 1],
      [1, 2],
      [2, 2],
    ];
    const grid = [
      [G, G, G],
      [G, P, G],
      [G, G, G],
    ];
    expect(floorPieces(grid, P, corners)).toEqual([[half, half, 2 * TILE, 2 * TILE]]);
    expect(
      floorPieces([[P]], P, [
        [0, 0],
        [1, 1],
      ]),
    ).toEqual([[0, 0, TILE, TILE]]);
  });
});
