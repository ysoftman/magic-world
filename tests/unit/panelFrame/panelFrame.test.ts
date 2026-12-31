import { describe, expect, test } from "bun:test";
import { DIM_TEXT } from "../../../src/pixelart";
import {
  type Band,
  buttonBands,
  FRAME_OUT,
  frameBands,
  GROUND,
  groundBands,
  PICK_FILL,
  PLATE_OUT,
  pickBands,
  plateBands,
} from "../../../src/ui/panelFrame";

const light = (c: number): number => {
  const [r, g, b] = [c >> 16, (c >> 8) & 255, c & 255].map((v) =>
    v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const box = (bands: Band[]): number[] => [
  Math.min(...bands.map((b) => b[0])),
  Math.min(...bands.map((b) => b[1])),
  Math.max(...bands.map((b) => b[0] + b[2])),
  Math.max(...bands.map((b) => b[1] + b[3])),
];
// the colour each 2px cell of the bands ends as
const paint = (bands: Band[]): Map<string, number> => {
  const out = new Map<string, number>();
  for (const [x, y, w, h, c] of bands) for (let i = x; i < x + w; i += 2) for (let j = y; j < y + h; j += 2) out.set(`${i} ${j}`, c);
  return out;
};

describe("panelFrame", () => {
  test("every band is on the 2px grid and has a size", () => {
    for (const bands of [
      frameBands(960, 442),
      groundBands(960, 442),
      plateBands(464, 176),
      pickBands(560, 36),
      buttonBands(120, 36, 0xffffff),
    ])
      for (const [x, y, w, h] of bands) {
        expect([x, y, w, h].every((v) => v % 2 === 0)).toBe(true);
        expect(Math.min(w, h)).toBeGreaterThan(0);
      }
  });

  test("the frame reaches FRAME_OUT past the panel and 4px into it, but for its studs", () => {
    expect(box(frameBands(960, 440))).toEqual([-FRAME_OUT, -FRAME_OUT, 960 + FRAME_OUT, 440 + FRAME_OUT]);
    expect(box(plateBands(464, 176))).toEqual([-PLATE_OUT, -PLATE_OUT, 464 + PLATE_OUT, 176 + PLATE_OUT]);
    for (const key of paint(frameBands(960, 440)).keys()) {
      const [x, y] = key.split(" ").map(Number);
      const deep = Math.min(x, 958 - x, y, 438 - y);
      const nearCorner = Math.min(x, 958 - x) < 10 && Math.min(y, 438 - y) < 10;
      expect(deep < 4 || nearCorner).toBe(true);
    }
  });

  test("the studs are the same at all four corners, flush with the outer edge", () => {
    const cells = paint(frameBands(960, 440));
    const stud = (x: number, y: number): (number | undefined)[] =>
      Array.from({ length: 49 }, (_, i) => cells.get(`${x + (i % 7) * 2} ${y + ((i / 7) | 0) * 2}`));
    const first = stud(-6, -6);
    for (const [x, y] of [
      [952, -6],
      [-6, 432],
      [952, 432],
    ])
      expect(stud(x, y)).toEqual(first);
  });

  test("the ground covers the panel once, and the dimmest text is read on it and on the picked row", () => {
    expect(groundBands(960, 442).reduce((n, b) => n + b[3], 0)).toBe(442);
    const text = light(Number.parseInt(DIM_TEXT.slice(1), 16)) + 0.05;
    for (const c of [...GROUND, PICK_FILL]) expect(text / (light(c) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});
