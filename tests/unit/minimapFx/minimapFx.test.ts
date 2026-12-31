import { expect, test } from "bun:test";
import type Phaser from "phaser";
import { T_GRASS, T_PATH, T_ROCK, T_TALL, T_TREE, T_WATER_A } from "../../../src/levels";
import { paintMap, pixelRing } from "../../../src/ui/minimapFx";

const COLORS: Record<number, number> = {
  [T_GRASS]: 0x1e7a34,
  [T_WATER_A]: 0x2563eb,
  [T_TREE]: 0x14532d,
  [T_PATH]: 0xb08968,
  [T_TALL]: 0x3fae49,
  [T_ROCK]: 0x1c1917,
};
// a block of each kind of tile, 4 x 4 tiles, in a row
const KINDS = Object.keys(COLORS).map(Number);
const MAP = Array.from({ length: 4 }, () => KINDS.flatMap((t) => [t, t, t, t]));

// paints MAP at `cell` px a tile and hands back its picture
function painted(cell: number): { data: Uint8ClampedArray; w: number; h: number } {
  const w = Math.floor(MAP[0].length * cell);
  const h = Math.floor(MAP.length * cell);
  const data = new Uint8ClampedArray(w * h * 4);
  const ctx = { createImageData: () => ({ data }), putImageData: () => {} } as unknown as CanvasRenderingContext2D;
  paintMap(ctx, MAP, (t) => COLORS[t], w, h, cell);
  return { data, w, h };
}

test("every texel of the map is painted, at whole and at broken tile sizes", () => {
  for (const cell of [5, 5.71, 6.67]) {
    const { data } = painted(cell);
    for (let i = 3; i < data.length; i += 4) expect(data[i]).toBe(255);
  }
});

// the marks and the hero's dot were picked against the plain colours, so the
// shading must not move a kind of ground off its own
test("each kind of tile keeps its colour on the whole", () => {
  const cell = 6;
  const { data, w } = painted(cell);
  KINDS.forEach((kind, i) => {
    const sum = [0, 0, 0];
    let n = 0;
    for (let y = 0; y < 4 * cell; y++) {
      for (let x = i * 4 * cell; x < (i + 1) * 4 * cell; x++) {
        for (let c = 0; c < 3; c++) sum[c] += data[(y * w + x) * 4 + c];
        n++;
      }
    }
    const want = [COLORS[kind] >> 16, (COLORS[kind] >> 8) & 255, COLORS[kind] & 255];
    sum.forEach((v, c) => {
      expect(Math.abs(v / n - want[c])).toBeLessThan(16);
    });
  });
});

test("a ring is round, whole and hollow", () => {
  const cells = new Set<string>();
  const g = {
    fillRect(x: number, y: number, w: number, h: number) {
      for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) cells.add(`${x + dx},${y + dy}`);
      return g;
    },
  };
  pixelRing(g as unknown as Phaser.GameObjects.Graphics, 0, 0, 7, 5);
  expect(cells.has("0,0")).toBe(false);
  for (const cell of ["6,0", "-7,0", "0,-7", "0,6"]) expect(cells.has(cell)).toBe(true);
  // the same in both halves, about the seam between -1 and 0
  for (const cell of cells) {
    const [x, y] = cell.split(",").map(Number);
    expect(cells.has(`${-1 - x},${y}`)).toBe(true);
    expect(cells.has(`${x},${-1 - y}`)).toBe(true);
  }

  // near a corner of the map it stays on the map
  cells.clear();
  pixelRing(g as unknown as Phaser.GameObjects.Graphics, 2, 3, 7, 5, { w: 8, h: 9 });
  expect(cells.size).toBeGreaterThan(0);
  for (const cell of cells) {
    const [x, y] = cell.split(",").map(Number);
    expect(x >= 0 && x < 8 && y >= 0 && y < 9).toBe(true);
  }
});
