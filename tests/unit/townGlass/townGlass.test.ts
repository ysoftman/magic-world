import { expect, test } from "bun:test";
import { glassAbout } from "../../../src/ui/townGlass";

const SIZE = 64;
const [WALL, GOLD, GLINT, SNOW, CREAM] = [
  [60, 50, 80],
  [255, 200, 90],
  [254, 250, 222],
  [242, 247, 251],
  [250, 240, 225],
];

/** A wall with boxes of colour on it: x, y, width, height. */
function wall(...boxes: Array<[number[], number, number, number, number]>): Uint8ClampedArray {
  const px = new Uint8ClampedArray(SIZE * SIZE * 4);
  const fill = (rgb: number[], x0: number, y0: number, w: number, h: number): void => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) px.set([...rgb, 255], (y * SIZE + x) * 4);
  };
  fill(WALL, 0, 0, SIZE, SIZE);
  for (const box of boxes) fill(...box);
  return px;
}
const count = (px: Uint8ClampedArray): number => glassAbout(px, SIZE, 32, 32).length;

test("the panes on both sides of a bar are one window's glass", () => {
  expect(count(wall([GOLD, 24, 26, 7, 12], [GOLD, 33, 26, 7, 12]))).toBe(2 * 7 * 12);
});

test("flowers in the box under it are not glass", () => {
  const [pane, flowers] = [[GOLD, 26, 24, 12, 12] as const, [GOLD, 28, 38, 3, 3] as const];
  const found = glassAbout(wall([...pane], [...flowers]), SIZE, 32, 32);
  expect(found.length).toBe(12 * 12);
  expect(found.every(([, y]) => y < 36)).toBe(true);
});

test("a glint in a pane is glass, the snow on its sill and the cream beside its frame are not", () => {
  expect(count(wall([GOLD, 26, 26, 12, 12], [GLINT, 28, 28, 4, 3], [SNOW, 26, 38, 12, 2], [CREAM, 40, 20, 12, 20]))).toBe(12 * 12);
});

test("the edge of a bar in its light goes with it, wood and a red flower do not", () => {
  const [lit, wood, flower] = [
    [178, 108, 27],
    [180, 139, 84],
    [219, 116, 75],
  ];
  const pane = [GOLD, 26, 26, 12, 12] as [number[], number, number, number, number];
  expect(count(wall([lit, 25, 26, 14, 12], pane))).toBe(14 * 12);
  expect(count(wall([wood, 25, 26, 14, 12], pane))).toBe(12 * 12);
  expect(count(wall([flower, 26, 38, 12, 1], pane))).toBe(12 * 12);
});

test("a wall has none", () => {
  expect(count(wall())).toBe(0);
});
