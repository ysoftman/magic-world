import { describe, expect, test } from "bun:test";
import { ACHIEVEMENTS } from "../../../src/achievements";
import {
  drawMark,
  EMBLEM_SIZE,
  EMBLEMS,
  type Emblem,
  ENAMEL_NAMES,
  emblemRows,
  layMarks,
  MARKS,
  RING_STEPS,
  ringStep,
} from "../../../src/art/marks";
import { MEDALS } from "../../../src/ui/markArt";

describe("panel marks", () => {
  test("every figure is a full square of its three letters", () => {
    for (const name of Object.keys(EMBLEMS) as Emblem[]) {
      const rows = emblemRows(name);
      expect([name, rows.length]).toEqual([name, EMBLEM_SIZE]);
      for (const row of rows) expect([name, /^[.#+]+$/.test(row), row.length]).toEqual([name, true, EMBLEM_SIZE]);
    }
  });

  test("every mark draws something, and none of them share a cell on the sheet", () => {
    const { height, at } = layMarks(512);
    const boxes = Object.entries(MARKS).map(([name, { w, h }]) => {
      expect([name, drawMark(name).data.some((v) => v > 0)]).toEqual([name, true]);
      const [x, y] = at[name];
      expect(x + w <= 512 && y + h <= height).toBe(true);
      return { x, y, w, h };
    });
    boxes.forEach((a, i) => {
      for (const b of boxes.slice(i + 1)) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h).toBe(false);
    });
  });

  test("each achievement has its own medal, drawn both earned and not", () => {
    expect(Object.keys(MEDALS).sort()).toEqual(ACHIEVEMENTS.map((a) => a.id).sort());
    for (const [figure, enamel] of Object.values(MEDALS)) {
      expect(ENAMEL_NAMES).toContain(enamel);
      expect(MARKS[`lit-${figure}`] && MARKS[`dim-${figure}`]).toBeDefined();
    }
    const looks = Object.values(MEDALS).map((m) => m.join(" "));
    expect(looks.filter((m, i) => looks.indexOf(m) !== i)).toEqual([]);
  });

  test("a ring shows a start at once and is never whole before the end", () => {
    expect([ringStep(0, 10), ringStep(1, 9999), ringStep(5, 10), ringStep(9998, 9999)]).toEqual([0, 1, RING_STEPS / 2, RING_STEPS - 1]);
  });
});
