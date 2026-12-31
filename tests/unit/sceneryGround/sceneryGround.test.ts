import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import packed from "../../../src/assets/scenery/ground.json";
import { bankLand, tuckPieces } from "../../../src/groundSheet";
import { T_ASH, T_GRASS, T_LAVA_A, T_PATH, T_SCORCH, T_WATER_A, TILE } from "../../../src/levels";
import { poolPieces } from "../../../src/sceneryGround";

const WATER = new Set([T_WATER_A]);
const [G, P, W] = [T_GRASS, T_PATH, T_WATER_A];

describe("the packed grounds", () => {
  test("each part is on the picture, and the edges are fourteen ways in four looks", () => {
    const png = readFileSync(`${import.meta.dir}/../../../src/assets/scenery/ground.png`);
    const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)];
    expect(Object.keys(packed).sort()).toEqual(["bank", "hem", "lava", "path", "scorch", "stones", "thicket", "water"]);
    for (const { at } of Object.values(packed)) {
      expect(at[0] + at[2]).toBeLessThanOrEqual(width);
      expect(at[1] + at[3]).toBeLessThanOrEqual(height);
    }
    for (const { at } of [packed.bank, packed.hem, packed.stones]) expect(at.slice(2)).toEqual([14 * TILE, 4 * TILE]);
    // the smallest GL_MAX_TEXTURE_SIZE a phone has
    expect(Math.max(width, height)).toBeLessThanOrEqual(2048);
  });
});

describe("where the pools lie", () => {
  test("a piece on every cell of a pool, and none on the ground", () => {
    const grid = [
      [G, W, G],
      [W, W, G],
    ];
    expect(poolPieces(grid, WATER)).toEqual([
      [TILE, 0, TILE],
      [0, TILE, TILE],
      [TILE, TILE, TILE],
    ]);
  });

  test("a small piece under each of the ground's corners in a pool, on its one dry cell's side", () => {
    const grid = [
      [W, W, W],
      [W, G, W],
      [W, G, W],
    ];
    const [tuck] = tuckPieces(grid, WATER)[0].slice(2);
    expect(tuckPieces(grid, WATER)).toEqual([
      [TILE, TILE, tuck],
      [TILE * 2 - tuck, TILE, tuck],
    ]);
    // two pools corner to corner, a straight side and the map's edge have none
    expect(
      tuckPieces(
        [
          [W, G, G],
          [G, W, W],
        ],
        WATER,
      ),
    ).toEqual([]);
  });

  test("a bank is the ground most of its dry cells are, the map's own where that is even", () => {
    const grid = [
      [P, P],
      [W, G],
    ];
    expect(bankLand(grid, 1, 1, WATER, G)).toBe(P);
    expect(
      bankLand(
        [
          [P, G],
          [W, W],
        ],
        1,
        1,
        WATER,
        G,
      ),
    ).toBe(G);
    // past the map's edge there is no cell to go by
    expect(bankLand([[W]], 0, 0, WATER, G)).toBe(G);
    expect(
      bankLand(
        [
          [T_SCORCH, T_SCORCH],
          [T_LAVA_A, T_LAVA_A],
        ],
        1,
        1,
        new Set([T_LAVA_A]),
        T_ASH,
      ),
    ).toBe(T_SCORCH);
  });

  test("a bank beside a monster zone is the zone's floor, whatever its other dry cells are", () => {
    const grid = [
      [T_ASH, T_ASH],
      [T_LAVA_A, T_SCORCH],
    ];
    expect(bankLand(grid, 1, 1, new Set([T_LAVA_A]), T_ASH)).toBe(T_SCORCH);
  });
});
