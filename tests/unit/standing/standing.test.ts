import { expect, test } from "bun:test";
import { STAND_DEPTH, type Standing, settle } from "../../../src/ui/standing";

// one in the line, counting the depths it is given
const someone = (y: number, feet: Standing["feet"] = 0) => {
  const it = {
    y,
    depth: 0,
    scene: {} as unknown,
    sets: 0,
    setDepth(depth: number) {
      it.depth = depth;
      it.sets++;
    },
  };
  return { it, feet, at: 0 };
};

test("the lowest feet stand in front, whoever joined first", () => {
  const [low, high, mid] = [someone(300), someone(100), someone(180, 28)];
  settle([low, high, mid]);
  expect(high.it.depth).toBe(STAND_DEPTH);
  expect(mid.it.depth).toBeGreaterThan(high.it.depth);
  expect(low.it.depth).toBeGreaterThan(mid.it.depth);
});

test("a depth is set only where a place changed hands", () => {
  const line = [someone(100), someone(200), someone(300)];
  const [a, b, c] = line;
  settle(line);
  a.it.y = 150;
  settle(line);
  expect([a, b, c].map((s) => s.it.sets)).toEqual([1, 1, 1]);
  a.it.y = 250;
  settle(line);
  expect([a, b, c].map((s) => s.it.sets)).toEqual([2, 2, 1]);
  expect(a.it.depth).toBeGreaterThan(b.it.depth);
});

test("two level with each other keep their places", () => {
  const line = [someone(100), someone(100)];
  const [a, b] = line;
  settle(line);
  settle(line);
  expect(b.it.depth).toBeGreaterThan(a.it.depth);
  expect(a.it.sets + b.it.sets).toBe(2);
});

test("a hop does not move one drawn off its feet", () => {
  const hopper = someone(90, () => 200);
  const other = someone(150);
  settle([hopper, other]);
  expect(hopper.it.depth).toBeGreaterThan(other.it.depth);
});

test("what was destroyed leaves the line", () => {
  const line = [someone(100), someone(200), someone(300)];
  line[1].it.scene = undefined;
  settle(line);
  expect(line.map((s) => s.it.y)).toEqual([100, 300]);
});

test("a hundred in a line stay under what goes over a person", () => {
  const line = Array.from({ length: 100 }, (_, i) => someone(i));
  settle(line);
  expect(line[99].it.depth).toBeLessThan(STAND_DEPTH + 0.1);
});
