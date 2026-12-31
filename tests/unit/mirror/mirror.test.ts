import { describe, expect, test } from "bun:test";
import { DROP, mirrorBox } from "../../../src/ui/mirror";

const T = 64;
// a pool by its rows, W the water
const pool =
  (...rows: string[]) =>
  (x: number, y: number): boolean =>
    rows[y]?.[x] === "W";
// one of the hero's width, on the grass of row 0 with its middle at `x`
const at = (x: number, ground = T - 4) => ({ left: x - 35, w: 70, ground });

describe("mirrorBox", () => {
  const wide = pool("......", ".WWWW.", ".WWWW.", ".WWWW.", "......");

  test("lies in the water under who stands at the north bank", () => {
    const box = mirrorBox(at(3 * T), wide);
    expect(box).not.toBeNull();
    if (!box) return;
    expect(box.x0).toBe(3 * T - 35);
    expect(box.x1).toBe(3 * T + 35);
    // under the drawn bank, and never over the picture's own foot
    expect(box.y0).toBeGreaterThanOrEqual(T + 16);
    expect(box.y0).toBeGreaterThanOrEqual(T - 4 + DROP);
    expect(box.y1).toBeLessThanOrEqual(4 * T);
  });

  test("keeps off the bank at the pool's sides", () => {
    const box = mirrorBox(at(T + 10), wide);
    expect(box?.x0).toBeGreaterThan(T + 8);
    const east = mirrorBox(at(5 * T - 10), wide);
    expect(east?.x1).toBeLessThan(5 * T - 8);
  });

  test("stops at the south bank of a pool one cell deep", () => {
    const box = mirrorBox(at(3 * T), pool("......", ".WWWW.", "......"));
    expect(box?.y1).toBeLessThan(2 * T);
  });

  test("shows nothing away from the bank, beside the pool or south of it", () => {
    expect(mirrorBox(at(3 * T, -10), wide)).toBeNull();
    expect(mirrorBox({ left: 0, w: 40, ground: T - 4 }, wide)).toBeNull();
    expect(mirrorBox(at(3 * T, 5 * T - 4), wide)).toBeNull();
  });

  test("with a point of land between two arms, takes the one its middle is over", () => {
    const arms = pool("......", ".W.WW.", ".WWWW.");
    const box = mirrorBox({ left: T + 60, w: 3 * T, ground: T - 4 }, arms);
    expect(box?.x0).toBe(3 * T + 14);
  });
});
