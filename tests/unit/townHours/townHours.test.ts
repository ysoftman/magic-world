import { describe, expect, test } from "bun:test";
import { type BoardState, boardMark, hearthAt, type LampKind, lampHours, litAt } from "../../../src/ui/townHours";

const LAMPS: LampKind[] = ["window", "window", "window", "window", "lantern", "hearth", "lantern", "lantern", "lantern", "sign", "sign"];
const lit = (hour: number, kinds: LampKind[] = LAMPS): number => kinds.filter((kind, i) => litAt(hour, lampHours(kind, i))).length;

describe("the town's lamps", () => {
  test("none is lit through the day", () => {
    for (let h = 6.5; h < 18; h += 0.1) expect(lit(h)).toBe(0);
  });

  test("they come on one by one, and all are lit by the time it is dark", () => {
    const steps = new Set<number>();
    for (let h = 18; h <= 20; h += 0.02) steps.add(lit(h));
    expect(steps.size).toBeGreaterThan(6);
    expect(lit(20)).toBe(LAMPS.length);
    expect(lit(22.5)).toBe(LAMPS.length);
  });

  test("the windows go dark in the small hours, the lanterns burn on", () => {
    const windows = LAMPS.map((kind, i) => ({ kind, on: litAt(3, lampHours(kind, i)) }));
    for (const { kind, on } of windows) expect(on).toBe(kind !== "window");
  });
});

test("a hearth burns highest at the meals and never goes out", () => {
  for (let h = 0; h < 24; h += 0.25) {
    expect(hearthAt(h, false)).toBeGreaterThan(0);
    expect(hearthAt(h, true)).toBeLessThanOrEqual(1);
    expect(hearthAt(h, true)).toBeGreaterThanOrEqual(hearthAt(h, false));
  }
  expect(hearthAt(18.8, false)).toBe(1);
  expect(hearthAt(3, false)).toBeLessThan(0.2);
});

test("the board has a note till its first look of the day, and a tick for a job done", () => {
  const read: BoardState = {
    bounty: { day: 9, have: 1, need: 3, claimed: false },
    delivery: { day: 9, material: "fur", need: 2, done: false },
    inventory: { fur: 1 },
  };
  expect(boardMark({ bounty: null, delivery: null, inventory: {} }, 9)).toBe("new");
  expect(boardMark(read, 9)).toBeNull();
  expect(boardMark(read, 10)).toBe("new");
  expect(boardMark({ ...read, inventory: { fur: 2 } }, 9)).toBe("ready");
  expect(boardMark({ ...read, bounty: { day: 8, have: 3, need: 3, claimed: false } }, 9)).toBe("ready");
  const done: BoardState = {
    ...read,
    bounty: { day: 9, have: 3, need: 3, claimed: true },
    delivery: { day: 9, material: "fur", need: 2, done: true },
  };
  expect(boardMark({ ...done, inventory: { fur: 5 } }, 9)).toBeNull();
});
