import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import packed from "../../../src/assets/scenery/field-props.json";
import { FIELD_PROPS, type FieldRegion, isSolid, TREES_FOR } from "../../../src/fieldPropSpots";
import * as levels from "../../../src/levels";
import { NESTS } from "../../../src/nest";
import type { PackedScenery } from "../../../src/scenerySheet";
import { SEALS } from "../../../src/seals";
import { SHARD_CELLS } from "../../../src/shards";

// what scripts/pack-field-props.py packed: nothing at all while no sheet is kept
const PACKED: PackedScenery = packed;
const { TILE, T_GRASS, T_TALL, T_TREE, T_WATER_A, T_WATER_B } = levels;
type Cell = readonly [number, number];
interface Point {
  x: number;
  y: number;
}

const cellOf = ({ x, y }: Point): Cell => [Math.floor(x / TILE), Math.floor(y / TILE)];
const spotsOf = (region: "forest" | "snow"): Cell[] => [
  SEALS[region].at,
  ...SEALS[region].plates,
  NESTS[region].at,
  ...SHARD_CELLS[region],
];
const MAPS: Record<FieldRegion, { level: number[][]; zones: readonly levels.MonsterZone[]; points: Cell[]; looks: string[] }> = {
  town: {
    level: levels.buildLevel(),
    zones: levels.MONSTER_ZONES,
    points: Object.values(levels.EDITABLE_POS).map(cellOf),
    looks: ["town", "autumn", "winter"],
  },
  forest: {
    level: levels.buildForest(),
    zones: levels.FOREST_ZONES,
    points: [
      ...[levels.FOREST_ENTRY, levels.FOREST_SHRINE_POS, levels.FOREST_PEDDLER_POS, ...levels.FOREST_TREASURE_POS].map(cellOf),
      ...spotsOf("forest"),
    ],
    looks: ["forest", "forestautumn", "winter"],
  },
  snow: {
    level: levels.buildSnow(),
    zones: levels.SNOW_ZONES,
    points: [
      ...[levels.SNOW_ENTRY, levels.SNOW_SHRINE_POS, levels.SNOW_PEDDLER_POS, levels.SNOW_FISH_POS, ...levels.SNOW_TREASURE_POS].map(
        cellOf,
      ),
      ...spotsOf("snow"),
    ],
    looks: ["winter"],
  },
};
const REGIONS = Object.keys(MAPS) as FieldRegion[];
const AROUND = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy] as const));

describe("the field props", () => {
  test.each(REGIONS)("%s: what one bumps into takes the place of trees inside the map", (region) => {
    const { level } = MAPS[region];
    for (const [kind, tx, ty] of FIELD_PROPS[region]) {
      if (!isSolid(kind)) continue;
      const cells = Array.from({ length: TREES_FOR[kind] }, (_, i) => level[ty][tx + i]);
      expect([kind, tx, ty, ...cells]).toEqual([kind, tx, ty, ...cells.map(() => T_TREE)]);
      expect(tx > 0 && ty > 0 && tx + cells.length < level[0].length && ty < level.length - 1).toBe(true);
    }
  });

  test.each(REGIONS)("%s: the rest lies on open ground, off the points, the zones and tall grass", (region) => {
    const { level, zones, points } = MAPS[region];
    const wrong: string[] = [];
    for (const [kind, tx, ty] of FIELD_PROPS[region]) {
      if (isSolid(kind)) continue;
      const say = (what: string): number => wrong.push(`${kind} ${tx},${ty}: ${what}`);
      if (level[ty][tx] !== T_GRASS) say("not on open ground");
      if (points.some(([x, y]) => Math.abs(x - tx) < 2 && Math.abs(y - ty) < 2)) say("at a point");
      const [cx, cy] = [(tx + 0.5) * TILE, (ty + 0.5) * TILE];
      const off = TILE / 2 + 24;
      if (zones.some((z) => Math.abs(cx - z.cx) < z.w / 2 + off && Math.abs(cy - z.cy) < z.h / 2 + off)) say("in a zone");
      const near = AROUND.map(([dx, dy]) => level[ty + dy]?.[tx + dx]);
      if (near.includes(T_TALL)) say("by tall grass");
      if (kind === "reeds" && !near.includes(T_WATER_A) && !near.includes(T_WATER_B)) say("not by water");
    }
    expect(wrong).toEqual([]);
  });

  test("no two share a cell", () => {
    for (const region of REGIONS) {
      const cells = FIELD_PROPS[region].flatMap(([kind, tx, ty]) =>
        Array.from({ length: isSolid(kind) ? TREES_FOR[kind] : 1 }, (_, i) => `${tx + i},${ty}`),
      );
      expect(cells.filter((cell, i) => cells.indexOf(cell) !== i)).toEqual([]);
    }
  });

  test("every kind is drawn for each look its maps have, but what winter puts away", () => {
    if (Object.keys(PACKED).length === 0) return;
    const lacking = REGIONS.flatMap((region) =>
      MAPS[region].looks.flatMap((look) =>
        [...new Set(FIELD_PROPS[region].map(([kind]) => kind))]
          .filter((kind) => !(`field-${kind}-${look}` in PACKED) && (look === "winter" || !(`field-${kind}` in PACKED)))
          .map((kind) => `${kind}-${look}`),
      ),
    );
    expect([...new Set(lacking)]).toEqual(["mushrooms-winter"]);
  });

  test("nothing is packed that no map lays", () => {
    const laid = new Set(
      REGIONS.flatMap((region) =>
        FIELD_PROPS[region].flatMap(([kind]) => [`field-${kind}`, ...MAPS[region].looks.map((look) => `field-${kind}-${look}`)]),
      ),
    );
    expect(Object.keys(PACKED).filter((key) => !laid.has(key))).toEqual([]);
  });

  test("a prop is no wider than the trees it takes the place of", () => {
    for (const [key, { at }] of Object.entries(PACKED)) {
      const kind = key.split("-")[1];
      expect(at[2]).toBeLessThanOrEqual((kind in TREES_FOR ? TREES_FOR[kind as keyof typeof TREES_FOR] : 1) * TILE);
      expect(at[3]).toBeLessThanOrEqual(TILE);
    }
  });

  test("each box is on the sheet", () => {
    const png = readFileSync(`${import.meta.dir}/../../../src/assets/scenery/field-props.png`);
    const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)];
    for (const { at } of Object.values(PACKED)) {
      expect(at[0] + at[2]).toBeLessThanOrEqual(width);
      expect(at[1] + at[3]).toBeLessThanOrEqual(height);
    }
  });
});
