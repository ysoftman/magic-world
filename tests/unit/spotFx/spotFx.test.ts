import { describe, expect, test } from "bun:test";
import { Pad } from "../../../src/fxPad";
import { SOLID } from "../../../src/levels";
import { leyPath } from "../../../src/leyPath";
import { SEAL_REGIONS, SEALS } from "../../../src/seals";
import { REGIONS } from "../../../src/treasure";
import type { OwnFx } from "../../../src/ui/fxKit";
import * as sheets from "../../../src/ui/spotSheets";

const ALL: OwnFx[] = [
  ...(Object.keys(sheets.BLESSED) as sheets.Blessed[]).flatMap((k) => [sheets.blessFloor(k), sheets.blessRise(k)]),
  sheets.motes("m", "blue", 13, 58),
  sheets.nestBreath("dungeon", [0x565a72, 0x7d829c, 0xa9aec6], 0xffa03c),
  sheets.starPop("p", "star", 26),
  sheets.wink("gold", 6),
  sheets.goldDust("gold"),
  sheets.goldDust("brass"),
  sheets.digSoil("dungeon", [0x33323c, 0x55535f, 0x807d8a]),
  sheets.digMound("dungeon", [0x33323c, 0x55535f, 0x807d8a]),
  ...Object.values(sheets).filter((v): v is OwnFx => typeof v === "object" && "draw" in v),
];
const ink = (p: Pad): number => p.data.reduce((n, a, i) => n + (i % 4 === 3 && a ? 1 : 0), 0);
// how many cells of a frame's rim are inked: light cut off by its own sheet
const rim = (p: Pad): number => {
  let n = 0;
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) if ((x % (p.w - 1) === 0 || y % (p.h - 1) === 0) && p.data[(y * p.w + x) * 4 + 3] > 90) n++;
  return n;
};

describe("the field spots' sheets", () => {
  test.each(ALL.map((fx) => [fx.key, fx] as const))("%s draws, keeps inside its frame and ends empty", (_key, fx) => {
    const p = new Pad(fx.w, fx.h, fx.ox, fx.oy);
    let most = 0;
    for (let f = 0; f < fx.frames; f++) {
      p.clear();
      fx.draw(p, f / (fx.loop ? fx.frames : fx.frames - 1), f);
      most = Math.max(most, ink(p));
      expect(rim(p)).toBeLessThanOrEqual(6);
    }
    expect(most).toBeGreaterThan(10);
    if (!fx.loop) expect(ink(p)).toBe(0);
  });

  test("no two share a key", () => {
    expect(new Set(ALL.map((f) => f.key)).size).toBe(ALL.length);
  });
});

describe("a rune plate's line to its stone", () => {
  test.each(SEAL_REGIONS)("%s: over open floor, a tile at a time, all the way", (region) => {
    const grid = REGIONS[region].grid();
    const { at, plates } = SEALS[region];
    for (const plate of plates) {
      const path = leyPath(grid, plate, at);
      expect(path[0]).toEqual([...plate]);
      expect(path.at(-1)).toEqual([...at]);
      path.slice(1).forEach(([x, y], i) => {
        expect(Math.abs(x - path[i][0]) + Math.abs(y - path[i][1])).toBe(1);
        expect(SOLID.has(grid[y][x])).toBe(false);
      });
    }
  });

  test("nothing where there is no way", () => {
    const wall = [...SOLID][0];
    expect(leyPath([[1, wall, 1]], [0, 0], [2, 0])).toEqual([]);
  });
});
