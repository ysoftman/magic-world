import { describe, expect, test } from "bun:test";
import {
  type AtbActor,
  type AtbClock,
  advanceAtb,
  atbShare,
  BOSS_FILL_MULT,
  COMPANION_FILL_MS,
  COMPANION_START,
  createAtb,
  FOE_FILL_MS,
  FOE_START,
  HERO_FILL_MS,
  HERO_START,
  MAX_STEP_MS,
  spendAtb,
} from "../../../src/atb";

// a frame step that divides every expected fill time below evenly
const STEP_MS = 10;

/** advances the clock totalMs in STEP_MS frames; each actor's first fill and the clock time it came at */
function run(clock: AtbClock, totalMs: number): { actor: AtbActor; at: number }[] {
  const fills: { actor: AtbActor; at: number }[] = [];
  for (let t = STEP_MS; t <= totalMs; t += STEP_MS) {
    for (const actor of advanceAtb(clock, STEP_MS)) fills.push({ actor, at: t });
  }
  return fills;
}

/** the end of the STEP_MS frame a gauge starting at start fills in */
const fillFrame = (start: number, fillMs: number): number => Math.ceil(((1 - start) * fillMs) / STEP_MS) * STEP_MS;

describe("createAtb", () => {
  test("starts each gauge at its START share with its fill time", () => {
    const clock = createAtb({ companion: true });
    expect(clock.fill).toEqual({ hero: HERO_START, companion: COMPANION_START, foe: FOE_START });
    expect(clock.ms).toEqual({ hero: HERO_FILL_MS, companion: COMPANION_FILL_MS, foe: FOE_FILL_MS });
  });

  test("an absent companion has no fill time and an empty gauge", () => {
    const clock = createAtb({ companion: false });
    expect(clock.ms.companion).toBe(Infinity);
    expect(clock.fill.companion).toBe(0);
  });

  test("a boss foe's fill time takes BOSS_FILL_MULT", () => {
    expect(createAtb({ companion: false, boss: true }).ms.foe).toBe(FOE_FILL_MS * BOSS_FILL_MULT);
    expect(createAtb({ companion: false, boss: false }).ms.foe).toBe(FOE_FILL_MS);
  });
});

describe("advanceAtb", () => {
  test("each gauge fills from its start in its fill time, in hero, companion, foe order", () => {
    const clock = createAtb({ companion: true });
    expect(run(clock, FOE_FILL_MS)).toEqual([
      { actor: "hero", at: fillFrame(HERO_START, HERO_FILL_MS) },
      { actor: "companion", at: fillFrame(COMPANION_START, COMPANION_FILL_MS) },
      { actor: "foe", at: fillFrame(FOE_START, FOE_FILL_MS) },
    ]);
  });

  test("a gauge moves dtMs / its fill time per step", () => {
    const clock = createAtb({ companion: true });
    advanceAtb(clock, STEP_MS);
    expect(clock.fill.hero).toBeCloseTo(HERO_START + STEP_MS / HERO_FILL_MS, 12);
    expect(clock.fill.companion).toBeCloseTo(COMPANION_START + STEP_MS / COMPANION_FILL_MS, 12);
    expect(clock.fill.foe).toBeCloseTo(FOE_START + STEP_MS / FOE_FILL_MS, 12);
  });

  test("gauges filling in one step come earliest-filled first", () => {
    const clock = createAtb({ companion: true });
    // the foe is 10ms from full, the companion 30ms, the hero 50ms
    clock.fill.hero = 1 - 50 / HERO_FILL_MS;
    clock.fill.companion = 1 - 30 / COMPANION_FILL_MS;
    clock.fill.foe = 1 - 10 / FOE_FILL_MS;
    expect(advanceAtb(clock, MAX_STEP_MS)).toEqual(["foe", "companion", "hero"]);
  });

  test("gauges filling at the same moment come hero, companion, foe", () => {
    const clock = createAtb({ companion: true });
    clock.fill.hero = 1 - 60 / HERO_FILL_MS;
    clock.fill.companion = 1 - 60 / COMPANION_FILL_MS;
    clock.fill.foe = 1 - 60 / FOE_FILL_MS;
    expect(advanceAtb(clock, MAX_STEP_MS)).toEqual(["hero", "companion", "foe"]);
  });

  test("a hero spent on time ties the foe again despite summed frame steps", () => {
    const clock = createAtb({ companion: false });
    // the hero fills at 1000ms and, spent at once, again at 3000ms: with the foe
    const fills: { actor: AtbActor; at: number }[] = [];
    // a 60 fps frame: its float steps never sum to whole ms
    const frame = 1000 / 60;
    for (let i = 1; i <= 180; i++) {
      for (const actor of advanceAtb(clock, frame)) {
        fills.push({ actor, at: i });
        spendAtb(clock, actor);
      }
    }
    expect(fills).toEqual([
      { actor: "hero", at: 60 },
      { actor: "hero", at: 180 },
      { actor: "foe", at: 180 },
    ]);
  });

  test("a full gauge stays at 1 and is not reported again until spent", () => {
    const clock = createAtb({ companion: true });
    const heroMs = fillFrame(HERO_START, HERO_FILL_MS);
    run(clock, heroMs);
    expect(clock.fill.hero).toBe(1);
    const later = run(clock, MAX_STEP_MS * 5);
    expect(later.some((f) => f.actor === "hero")).toBe(false);
    expect(clock.fill.hero).toBe(1);
    expect(atbShare(clock, "hero")).toBe(1);
  });

  test("an absent companion never fills", () => {
    const clock = createAtb({ companion: false });
    const fills = run(clock, COMPANION_FILL_MS * 10);
    expect(fills.some((f) => f.actor === "companion")).toBe(false);
    expect(atbShare(clock, "companion")).toBe(0);
  });

  test("one step moves at most MAX_STEP_MS", () => {
    const clock = createAtb({ companion: true });
    expect(advanceAtb(clock, HERO_FILL_MS * 10)).toEqual([]);
    expect(clock.fill.hero).toBeCloseTo(HERO_START + MAX_STEP_MS / HERO_FILL_MS, 12);
    expect(clock.fill.foe).toBeCloseTo(FOE_START + MAX_STEP_MS / FOE_FILL_MS, 12);
    advanceAtb(clock, Infinity);
    expect(clock.fill.hero).toBeCloseTo(HERO_START + (2 * MAX_STEP_MS) / HERO_FILL_MS, 12);
  });

  test("a negative or NaN step moves nothing", () => {
    const clock = createAtb({ companion: true });
    expect(advanceAtb(clock, -MAX_STEP_MS)).toEqual([]);
    expect(advanceAtb(clock, Number.NaN)).toEqual([]);
    expect(clock.fill).toEqual({ hero: HERO_START, companion: COMPANION_START, foe: FOE_START });
  });

  test("a boss foe fills in FOE_FILL_MS * BOSS_FILL_MULT", () => {
    const clock = createAtb({ companion: false, boss: true });
    const foe = run(clock, FOE_FILL_MS * BOSS_FILL_MULT).find((f) => f.actor === "foe");
    expect(foe?.at).toBe(fillFrame(FOE_START, FOE_FILL_MS * BOSS_FILL_MULT));
  });
});

describe("spendAtb", () => {
  test("empties the actor's gauge and it refills in a full fill time", () => {
    const clock = createAtb({ companion: false });
    run(clock, fillFrame(HERO_START, HERO_FILL_MS));
    spendAtb(clock, "hero");
    expect(clock.fill.hero).toBe(0);
    expect(atbShare(clock, "hero")).toBe(0);
    const hero = run(clock, HERO_FILL_MS).find((f) => f.actor === "hero");
    expect(hero?.at).toBe(HERO_FILL_MS);
  });
});
