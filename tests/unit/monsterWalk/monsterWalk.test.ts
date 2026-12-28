import { describe, expect, test } from "bun:test";
import packed from "../../../src/assets/sheets/sheets.json";
import { bent, MONSTER_STEPS, pressed, STEPS, type Texels, WAYS } from "../../../src/monsterSteps";
import { ENEMIES } from "../../../src/monsters";
import { MIN_STEP_MS, nextPhase, PACES, stepAt, stepsDrawn, walkArt, wayOf } from "../../../src/monsterWalk";

interface Sheet {
  cell: number[];
  foot: number;
  cols: number;
  frames: string[];
}
const PACKED = packed as Record<string, Sheet>;
const KINDS = [...new Set(Object.values(ENEMIES).map((e) => e.texture))].filter((key) => `${key}Field` in PACKED);
const WALKS = WAYS.flatMap((way) => [1, 2, 3, 4].map((i) => `${way}${i}`));
const STANDS = ["idle", "back", "side"];
// a sheet of six steps a way, as pack-sheets.py MAP names its cells
const SIX = [
  "idle down1 down2 down3 down4 down5 down6",
  "back up1 up2 up3 up4 up5 up6",
  "side side1 side2 side3 side4 side5 side6",
  "idle2 back2 sideOut sideBlink notice alert alert2",
].flatMap((row) => row.split(" "));

describe("what a monster steps with", () => {
  test("every kind with a map sheet has steps, and a pace", () => {
    expect(KINDS.length).toBeGreaterThanOrEqual(23);
    // "none" here: a sheet packed to another cell than monsterSteps.ts was read off
    expect(KINDS.filter((key) => walkArt(key) === "none")).toEqual([]);
    expect(KINDS.filter((key) => !(key in PACES))).toEqual([]);
  });

  test("the sheet's own walks once it has all twelve, whatever its cell", () => {
    const sheet = { cell: [99, 99], foot: 6, cols: 4, frames: [...WALKS, ...STANDS, "alert"] };
    expect(walkArt("goblin", { goblinField: sheet })).toBe("sheet");
    expect(walkArt("goblin", { goblinField: { ...sheet, frames: sheet.frames.filter((f) => f !== "side3") } })).toBe("none");
    expect(walkArt("goblin", { goblinField: { ...sheet, frames: WALKS } })).toBe("none");
  });

  test("six steps a way as well as four, and none of either with one left out", () => {
    const sheet = { cell: [99, 99], foot: 6, cols: 7, frames: SIX };
    expect(stepsDrawn(SIX)).toBe(6);
    expect(stepsDrawn([...WALKS, ...STANDS, "alert"])).toBe(4);
    expect(stepsDrawn(STANDS)).toBe(0);
    expect(walkArt("goblin", { goblinField: sheet })).toBe("sheet");
    // side5 too: the first four are all there, but they are not a round
    for (const gone of ["down1", "up6", "side3", "side5"]) {
      const frames = SIX.filter((name) => name !== gone);
      expect([gone, stepsDrawn(frames)]).toEqual([gone, 0]);
      expect([gone, walkArt("goblin", { goblinField: { ...sheet, frames } })]).toEqual([gone, "none"]);
    }
    const short = SIX.filter((name) => name !== "side5" && name !== "side6");
    expect(walkArt("goblin", { goblinField: { ...sheet, frames: short } })).toBe("none");
  });

  test("bent out of three pictures only at the cell the boxes were read off", () => {
    const { cell } = MONSTER_STEPS.cursedGoblin;
    const sheet = { cell: [...cell], foot: 10, cols: 3, frames: STANDS };
    expect(walkArt("cursedGoblin", { cursedGoblinField: sheet })).toBe("bent");
    expect(walkArt("cursedGoblin", { cursedGoblinField: { ...sheet, cell: [cell[0] + 2, cell[1]] } })).toBe("none");
    expect(walkArt("cursedGoblin", { cursedGoblinField: { ...sheet, frames: ["idle", "back"] } })).toBe("none");
    expect(walkArt("cursedGoblin", {})).toBe("none");
    expect(walkArt("nobody", { nobodyField: sheet })).toBe("none");
  });
});

describe("the step it is on", () => {
  const legs = { px: 40 };

  test("goes by the ground covered, whatever the frame rate", () => {
    let slow = 0;
    let fast = 0;
    for (let i = 0; i < 30; i++) slow = nextPhase(slow, legs, 1, 1000 / 60);
    for (let i = 0; i < 60; i++) fast = nextPhase(fast, legs, 0.5, 1000 / 120);
    expect(slow).toBeCloseTo(3, 6);
    expect(fast).toBeCloseTo(slow, 6);
    expect(nextPhase(1.5, legs, 0, 16)).toBe(1.5);
  });

  test("comes round after its stride, and never reaches the fifth", () => {
    expect(nextPhase(3.5, legs, 10, 1000)).toBeCloseTo(0.5, 6);
    let phase = 0;
    for (let i = 0; i < 1000; i++) {
      phase = nextPhase(phase, legs, 3.7, 16.7);
      expect(Math.floor(phase)).toBeLessThan(STEPS);
    }
  });

  test("shows no frame for less than MIN_STEP_MS at a run", () => {
    // 340px a second over a 40px stride would be 29ms each
    expect(nextPhase(0, legs, 0.34 * MIN_STEP_MS, MIN_STEP_MS)).toBeCloseTo(1, 6);
  });

  // the frames of a walk of `count` in the order they come up
  const shown = (count: number, pace: Parameters<typeof nextPhase>[1], px: number, ms: number, ticks: number): number[] => {
    const seen: number[] = [];
    let phase = 0;
    for (let i = 0; i < ticks; i++) {
      const at = stepAt(phase, count);
      if (seen.at(-1) !== at) seen.push(at);
      phase = nextPhase(phase, pace, px, ms);
    }
    return seen;
  };

  test("a round is all of a sheet's steps in turn, over the same ground and time", () => {
    const six = [0, 1, 2, 3, 4, 5];
    // two strides of 40px, a quarter of a px at a time
    expect(shown(6, legs, 0.25, 16, 320)).toEqual([...six, ...six]);
    expect(shown(4, legs, 0.25, 16, 320)).toEqual([0, 1, 2, 3, 0, 1, 2, 3]);
    // at a run, two of the shortest rounds
    expect(shown(6, legs, 40, 1, 2 * STEPS * MIN_STEP_MS)).toEqual([...six, ...six]);
    // two beats of the wings
    expect(shown(6, { ms: 50 }, 0, 1, 2 * STEPS * 50)).toEqual([...six, ...six]);
  });

  test("four steps are shown as they were", () => {
    for (let phase = 0; phase < STEPS; phase += 0.01) expect(stepAt(phase, 4)).toBe(Math.floor(phase));
  });

  test("wings beat by the clock, stood still too", () => {
    expect(nextPhase(0, { ms: 50 }, 0, 100)).toBeCloseTo(2, 6);
    expect(nextPhase(0, { ms: 50 }, 99, 100)).toBeCloseTo(2, 6);
  });
});

describe("the way it is drawn", () => {
  test("by the longer axis", () => {
    expect(wayOf(0, 1, null)).toBe("down");
    expect(wayOf(0, -1, null)).toBe("up");
    expect(wayOf(-1, 0, null)).toBe("side");
    expect(wayOf(1, 0, "up")).toBe("side");
  });

  test("near the diagonal it keeps the one it has", () => {
    const at = (deg: number): [number, number] => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    for (const deg of [40, 45, 50]) {
      expect(wayOf(...at(deg), "side")).toBe("side");
      expect(wayOf(...at(deg), "down")).toBe("down");
    }
    expect(wayOf(...at(60), "side")).toBe("down");
    expect(wayOf(...at(30), "down")).toBe("side");
    // over the top to the other way up at once
    expect(wayOf(0.7, -0.7, "down")).toBe("up");
  });
});

// a picture filled to its feet line, every texel its own colour
function filled(w: number, h: number, foot: number): Texels {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h - foot; y++) for (let x = 0; x < w; x++) data.set([x, y, (x * y) % 251, 255], (y * w + x) * 4);
  return { data, w, h };
}
const same = (a: Texels, b: Texels): boolean => a.data.every((v, i) => v === b.data[i]);
// the lowest row with anything in it
function lowest({ data, w, h }: Texels): number {
  for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) return y;
  return -1;
}

describe("the bent steps", () => {
  const still = Object.keys(MONSTER_STEPS).filter((key) => walkArt(key) === "bent");

  test("every frame moves from the last, on the cell it came on", () => {
    for (const key of still) {
      const { cell, walks } = MONSTER_STEPS[key];
      const { foot } = PACKED[`${key}Field`];
      const [w, h] = cell;
      for (const way of WAYS) {
        const walk = walks[way];
        const from = filled(w, h, foot);
        const battle = filled(w * 2, h * 2, foot * 2);
        const frames =
          "press" in walk
            ? walk.press.map((press) => pressed(battle, foot * 2, w, h, foot, press))
            : walk.steps.map((step) => bent(from, walk, step));
        expect(frames).toHaveLength(STEPS);
        frames.forEach((frame, i) => {
          expect([key, way, i, frame.w, frame.h]).toEqual([key, way, i, w, h]);
          expect([key, way, i, same(frame, frames[(i + 1) % STEPS])]).toEqual([key, way, i, false]);
        });
      }
    }
  });

  test("a limb's box lies on its cell", () => {
    for (const key of still) {
      const { cell, walks } = MONSTER_STEPS[key];
      for (const way of WAYS) {
        const walk = walks[way];
        if ("press" in walk) continue;
        for (const { box } of walk.limbs ?? []) {
          const [x0, y0, x1, y1] = box;
          expect([key, way, x0 >= 0 && y0 >= 0 && x0 < x1 && y0 < y1 && x1 <= cell[0] && y1 <= cell[1]]).toEqual([key, way, true]);
        }
      }
    }
  });

  test("a slime is pressed about its feet, and only its leap leaves the ground", () => {
    const battle = filled(80, 100, 20);
    const line = 50 - 10 - 1;
    expect(lowest(pressed(battle, 20, 40, 50, 10, { of: "idle", size: [1.1, 0.8] }))).toBe(line);
    expect(lowest(pressed(battle, 20, 40, 50, 10, { of: "idle", size: [0.9, 1.1] }))).toBe(line);
    expect(lowest(pressed(battle, 20, 40, 50, 10, { of: "idle", size: [1, 1], up: 8 }))).toBe(line - 8);
  });
});
