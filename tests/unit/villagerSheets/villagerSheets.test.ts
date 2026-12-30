import { describe, expect, test } from "bun:test";
import packed from "../../../src/assets/sheets/sheets.json";
import {
  FIRST_STEP,
  framesMs,
  gridWalk,
  sheetWalk,
  VILLAGER_FEET,
  type VillagerKey,
  type VillagerWalk,
  villagerWalk,
  walkSheet,
  walkTexture,
} from "../../../src/villagerSheets";

const ROWS = ["down", "up", "right", "left"] as const;
const row = (way: string): string[] => [0, 1, 2, 3, 4, 5, 6].map((i) => `${way}${i}`);
const ALL = ROWS.flatMap(row);
const NO_LEFT = ALL.filter((name) => !name.startsWith("left"));
const NO_RIGHT = ALL.filter((name) => !name.startsWith("right"));
const CELL = [42, 68];
const MS = framesMs(8);
const PACKED = packed as Record<string, { cell: number[]; foot: number; frames: string[] }>;

// where the feet line of a walk's texture lands under the sprite's y
const feetUnder = (walk: VillagerWalk, cell: readonly number[], foot: number): number => cell[1] - foot - walk.originY * cell[1];

describe("a sheet's walks", () => {
  test("a stand and six steps each way, a texture a frame", () => {
    const walk = sheetWalk("farmerWalk", NO_LEFT, CELL, 6, MS);
    expect(walk?.ways.down.stand).toBe("farmerWalk-down0");
    expect(walk?.ways.down.steps).toEqual(
      row("down")
        .slice(1)
        .map((name) => `farmerWalk-${name}`),
    );
    expect(walk?.ways.up.steps).toHaveLength(6);
    expect(walk?.ways.right.flip).toBe(false);
  });

  test("the left is the right flipped where its row is not packed", () => {
    const walk = sheetWalk("farmerWalk", NO_LEFT, CELL, 6, MS);
    expect(walk?.ways.left).toEqual({ ...(walk?.ways.right as object), flip: true } as VillagerWalk["ways"]["left"]);
  });

  test("the right is the left flipped where its row is not packed", () => {
    const walk = sheetWalk("farmerWalk", NO_RIGHT, CELL, 6, MS);
    expect(walk?.ways.left).toEqual({
      stand: "farmerWalk-left0",
      steps: row("left")
        .slice(1)
        .map((name) => `farmerWalk-${name}`),
      flip: false,
    });
    expect(walk?.ways.right).toEqual({ ...(walk?.ways.left as object), flip: true } as VillagerWalk["ways"]["right"]);
  });

  test("the left its own row where all of it is packed", () => {
    const walk = sheetWalk("fisherWalk", ALL, CELL, 6, MS);
    expect(walk?.ways.left.stand).toBe("fisherWalk-left0");
    expect(walk?.ways.left.steps.at(-1)).toBe("fisherWalk-left6");
    expect(walk?.ways.left.flip).toBe(false);
    // a row short of a frame is not its own
    const short = sheetWalk(
      "fisherWalk",
      ALL.filter((name) => name !== "left4"),
      CELL,
      6,
      MS,
    );
    expect(short?.ways.left.flip).toBe(true);
  });

  test("none where a way it walks lacks a frame", () => {
    expect(
      sheetWalk(
        "farmerWalk",
        NO_LEFT.filter((name) => name !== "up3"),
        CELL,
        6,
        MS,
      ),
    ).toBeNull();
    expect(
      sheetWalk(
        "farmerWalk",
        NO_LEFT.filter((name) => name !== "right0"),
        CELL,
        6,
        MS,
      ),
    ).toBeNull();
    expect(sheetWalk("farmerWalk", [...row("down"), ...row("up")], CELL, 6, MS)).toBeNull();
    expect(sheetWalk("farmerWalk", ["idle", "side", "back"], CELL, 6, MS)).toBeNull();
  });

  test("its feet on the grids' line whatever its cell", () => {
    for (const [cell, foot] of [
      [[42, 68], 6],
      [[50, 80], 12],
      [[40, 70], 10],
      [[60, 100], 20],
    ] as const) {
      const walk = sheetWalk("w", NO_LEFT, cell, foot, MS);
      expect(walk && feetUnder(walk, cell, foot)).toBeCloseTo(VILLAGER_FEET, 9);
    }
  });

  test("a picture of it as long as it is told, a whole number of 60Hz frames", () => {
    expect(sheetWalk("farmerWalk", NO_LEFT, CELL, 6, MS)?.frameMs).toBe(MS);
    expect(MS).toBeCloseTo(133.3, 1);
  });

  test("set out in the picture where a foot goes past the other, on a sheet and on the grids' two", () => {
    const walk = sheetWalk("farmerWalk", NO_LEFT, CELL, 6, MS);
    expect(walk?.ways.down.steps[FIRST_STEP]).toBe("farmerWalk-down3");
    const grid = gridWalk("farmer").ways.down.steps;
    expect(grid[FIRST_STEP % grid.length]).toBe("villager-farmer-down-0");
  });
});

describe("the grids' walks", () => {
  test("two steps each way, the side flipped for the left", () => {
    const walk = gridWalk("traveler");
    expect(walk.ways.down).toEqual({
      stand: "villager-traveler-down-idle",
      steps: ["villager-traveler-down-0", "villager-traveler-down-1"],
      flip: false,
    });
    expect(walk.ways.right.stand).toBe("villager-traveler-side-idle");
    expect(walk.ways.left).toEqual({ ...walk.ways.right, flip: true });
    expect(walk.originY).toBe(0.5);
  });

  test("a villager whose sheet did not bake walks on them", () => {
    for (const who of ["farmer", "fisher", "traveler"] as VillagerKey[]) expect(villagerWalk(who)).toEqual(gridWalk(who));
  });
});

describe("the packed sheets", () => {
  const sheets = (["farmer", "fisher", "traveler"] as VillagerKey[]).map(walkSheet).filter((sheet) => sheet in PACKED);

  test("every villager's is packed", () => {
    expect(sheets).toEqual(["farmerWalk", "fisherWalk", "travelerWalk"]);
  });

  test("every packed one walks, its frames all there and its feet on the line", () => {
    for (const sheet of sheets) {
      const { cell, foot, frames } = PACKED[sheet];
      const walk = sheetWalk(sheet, frames, cell, foot, MS);
      expect(walk).not.toBeNull();
      if (!walk) continue;
      const shown = Object.values(walk.ways).flatMap((w) => [w.stand, ...w.steps]);
      for (const key of shown) expect(frames.map((name) => walkTexture(sheet, name))).toContain(key);
      expect(feetUnder(walk, cell, foot)).toBeCloseTo(VILLAGER_FEET, 9);
    }
  });
});
