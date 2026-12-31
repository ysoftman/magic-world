import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  ARENA_POS,
  BLACKSMITH_POS,
  BOUNTY_BOARD_POS,
  buildLevel,
  CAVE_POS,
  EDITABLE_POS,
  FARM_POS,
  FISH_POS,
  FOREST_POS,
  GAMBLER_POS,
  HOUSE_POS,
  HUNTER_POS,
  hasMapOverride,
  loadMapOverride,
  MAP_H,
  MAP_W,
  MONSTER_ZONES,
  NPC_POS,
  PLAYER_SPAWN,
  RANK_BOARD_POS,
  resetMap,
  SHOP_POS,
  SNOW_POS,
  saveMapOverride,
  T_GRASS,
  T_PATH,
  T_WATER_A,
  TILE,
  VOLCANO_POS,
  WORKPLACE_LANDMARKS,
  workplaceCells,
} from "../../../src/levels";
import { loadTreasureMaps, resettleTreasureMaps } from "../../../src/treasure";
import { VILLAGERS } from "../../../src/ui/Villagers";

const TALKS = {
  NPC_POS,
  SHOP_POS,
  BLACKSMITH_POS,
  GAMBLER_POS,
  HUNTER_POS,
  ARENA_POS,
  RANK_BOARD_POS,
  BOUNTY_BOARD_POS,
  FISH_POS,
  FARM_POS,
  HOME: { x: HOUSE_POS.x + TILE, y: HOUSE_POS.y + TILE },
};
const EXITS = { CAVE_POS, FOREST_POS, SNOW_POS, VOLCANO_POS };
const cell = (p: { x: number; y: number }): [number, number] => [Math.floor(p.x / TILE), Math.floor(p.y / TILE)];

/** the cells of `kinds` joined to (tx, ty), side by side */
function joined(level: number[][], [tx, ty]: [number, number], open: (tile: number, x: number, y: number) => boolean): Set<string> {
  const seen = new Set([`${tx},${ty}`]);
  const queue: Array<[number, number]> = [[tx, ty]];
  for (const [x, y] of queue)
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const [nx, ny] = [x + dx, y + dy];
      const tile = level[ny]?.[nx];
      if (tile === undefined || seen.has(`${nx},${ny}`) || !open(tile, nx, ny)) continue;
      seen.add(`${nx},${ny}`);
      queue.push([nx, ny]);
    }
  return seen;
}

describe("the town's layout", () => {
  const level = buildLevel();

  test("every place to talk is 120px or more from the next", () => {
    const all = Object.entries(TALKS);
    for (const [a, p] of all)
      for (const [b, q] of all) if (a < b) expect(`${a} ${b} ${Math.hypot(p.x - q.x, p.y - q.y) >= 120}`).toBe(`${a} ${b} true`);
  });

  test("one road from the spawn passes every way out and every keeper", () => {
    const road = joined(level, cell(PLAYER_SPAWN), (t) => t === T_PATH);
    expect(road.size).toBe(level.flat().filter((t) => t === T_PATH).length);
    for (const [name, p] of Object.entries({ ...EXITS, NPC_POS, SHOP_POS, BLACKSMITH_POS, GAMBLER_POS, HUNTER_POS, ARENA_POS })) {
      const [tx, ty] = cell(p);
      const by = [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => road.has(`${tx + dx},${ty + dy}`)));
      expect(`${name} ${by}`).toBe(`${name} true`);
    }
  });

  test("the workplaces stand on grass", () => {
    const cells = workplaceCells();
    expect(cells.length).toBe(WORKPLACE_LANDMARKS.length * 4);
    for (const [tx, ty] of cells) expect(`${tx},${ty} ${buildLevel()[ty][tx]}`).toBe(`${tx},${ty} ${T_GRASS}`);
  });

  test("no road touches water, not even at a corner: its shore would not be drawn", () => {
    for (let y = 0; y < MAP_H; y++)
      for (let x = 0; x < MAP_W; x++) {
        if (level[y][x] !== T_PATH) continue;
        const wet = [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => level[y + dy]?.[x + dx] === T_WATER_A));
        expect(`${x},${y} ${wet}`).toBe(`${x},${y} false`);
      }
  });

  test("a monster zone keeps a tile off the roads, and off the map's top row", () => {
    for (const z of MONSTER_ZONES) {
      const [x0, y0] = [Math.round((z.cx - z.w / 2) / TILE), Math.round((z.cy - z.h / 2) / TILE)];
      expect(y0).toBeGreaterThan(0);
      for (let y = y0 - 1; y <= y0 + z.h / TILE; y++)
        for (let x = x0 - 1; x <= x0 + z.w / TILE; x++) expect(`${x},${y} ${level[y]?.[x] === T_PATH}`).toBe(`${x},${y} false`);
    }
  });

  test("a villager comes in at the map's edge, on open ground its patch joins", () => {
    for (const { name, area, home } of VILLAGERS) {
      expect(`${name} ${home.tx === 0 || home.tx === MAP_W - 1 || home.ty === 0 || home.ty === MAP_H - 1}`).toBe(`${name} true`);
      const open = joined(level, [home.tx, home.ty], (t) => t === T_GRASS || t === T_PATH);
      expect(open.has(cell(PLAYER_SPAWN).join())).toBe(true);
      expect(area.x1 < MAP_W && area.y1 < MAP_H).toBe(true);
    }
  });
});

describe("what a save or the map editor kept of another town", () => {
  const kept = new Map<string, string>();
  const real = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  beforeEach(() => {
    kept.clear();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => kept.get(k) ?? null,
        setItem: (k: string, v: string) => void kept.set(k, v),
        removeItem: (k: string) => void kept.delete(k),
      },
    });
  });
  afterEach(() => {
    resetMap();
    if (real) Object.defineProperty(globalThis, "localStorage", real);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });

  const grass = (w: number, h: number) => Array.from({ length: h }, () => Array.from({ length: w }, () => T_GRASS));

  test("a layout of a town of another size is put by, not played and not lost", () => {
    const forest = { ...EDITABLE_POS.FOREST_POS };
    const raw = JSON.stringify({ tiles: grass(28, 20), landmarks: { FOREST_POS: { x: 1760, y: 480 } } });
    kept.set("magic-world-map", raw);
    loadMapOverride();
    expect(hasMapOverride()).toBe(false);
    expect({ ...EDITABLE_POS.FOREST_POS }).toEqual(forest);
    // neither the editor's save nor its R reaches the copy
    saveMapOverride({ tiles: grass(MAP_W, MAP_H), landmarks: {} });
    resetMap();
    expect([...kept]).toEqual([["magic-world-map-28x20", raw]]);
  });

  test("a layout of this town's size is played, and R puts its landmarks back", () => {
    const forest = { ...EDITABLE_POS.FOREST_POS };
    kept.set("magic-world-map", JSON.stringify({ tiles: grass(MAP_W, MAP_H), landmarks: { FOREST_POS: { x: 160, y: 480 } } }));
    loadMapOverride();
    expect(hasMapOverride()).toBe(true);
    expect({ ...EDITABLE_POS.FOREST_POS }).toEqual({ x: 160, y: 480 });
    resetMap();
    expect(hasMapOverride()).toBe(false);
    expect({ ...EDITABLE_POS.FOREST_POS }).toEqual(forest);
  });

  test("a treasure map past the new edges is moved, not lost", () => {
    const maps = loadTreasureMaps([
      { region: "town", tx: 27, ty: 19 },
      { region: "town", tx: -1, ty: 3 },
    ]);
    expect(maps).toEqual([{ region: "town", tx: MAP_W - 1, ty: MAP_H - 1 }]);
    expect(resettleTreasureMaps(maps)).toBe(1);
    expect(buildLevel()[maps[0].ty][maps[0].tx]).toBe(T_GRASS);
  });
});
