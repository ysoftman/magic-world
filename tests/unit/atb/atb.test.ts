import { describe, expect, test } from "bun:test";
import {
  type AtbActor,
  type AtbClock,
  advanceAtb,
  announceAtb,
  atbShare,
  BOSS_FILL_MULT,
  COMPANION_FILL_MS,
  COMPANION_JITTER,
  COMPANION_START,
  createAtb,
  dropAtb,
  FOE_ACTORS,
  FOE_FILL_MS,
  FOE_JITTER,
  FOE_START,
  foeActor,
  HERO_FILL_MS,
  HERO_JITTER,
  HERO_START,
  heroFillMs,
  MAX_STEP_MS,
  spendAtb,
} from "../../../src/atb";

// a frame step that divides every expected fill time below evenly
const STEP_MS = 10;
// a pack's start, start stagger and fill time multiplier: test inputs, not the game's tuning
const START = 0.5;
const STAGGER = 0.25;
const FOE_MULT = 2;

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
    expect(clock.fill).toEqual({ hero: HERO_START, companion: COMPANION_START, foe: FOE_START, foe1: 0, foe2: 0, foe3: 0, foe4: 0 });
    // a one-foe fight's unused pack slots never fill
    expect(clock.ms).toEqual({
      hero: HERO_FILL_MS,
      companion: COMPANION_FILL_MS,
      foe: FOE_FILL_MS,
      foe1: Infinity,
      foe2: Infinity,
      foe3: Infinity,
      foe4: Infinity,
    });
  });

  test("the hero's SPD speeds its gauge by that share, its start as ever; none, a negative or a NaN SPD is 0", () => {
    const fast = createAtb({ companion: false, spd: 25 });
    expect(fast.ms.hero).toBe(HERO_FILL_MS / 1.25);
    expect(heroFillMs(25)).toBe(HERO_FILL_MS / 1.25);
    expect(fast.fill.hero).toBe(HERO_START);
    // no one else's
    expect(fast.ms.foe).toBe(FOE_FILL_MS);
    for (const spd of [undefined, 0, -10, Number.NaN]) expect(createAtb({ companion: false, spd }).ms.hero).toBe(HERO_FILL_MS);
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

  test("a pack of three starts slot i at FOE_START - i * stagger, each with the foe's fill time", () => {
    const clock = createAtb({ companion: false, foes: 3, stagger: STAGGER });
    expect(clock.fill.foe).toBe(FOE_START);
    expect(clock.fill.foe1).toBe(FOE_START - STAGGER);
    expect(clock.fill.foe2).toBe(FOE_START - 2 * STAGGER);
    expect([clock.ms.foe, clock.ms.foe1, clock.ms.foe2]).toEqual([FOE_FILL_MS, FOE_FILL_MS, FOE_FILL_MS]);
  });

  test("a start puts slot 0 there and the stagger counts down from it", () => {
    const clock = createAtb({ companion: false, foes: 3, start: START, stagger: STAGGER });
    expect([clock.fill.foe, clock.fill.foe1, clock.fill.foe2]).toEqual([START, START - STAGGER, START - 2 * STAGGER]);
    // the hero's and the companion's starts are not the pack's
    expect(clock.fill.hero).toBe(HERO_START);
  });

  test("a start that is not finite, or 1 or more, counts as FOE_START: a gauge started full never acts", () => {
    for (const start of [Number.NaN, Infinity, -Infinity, 1, 1.5]) {
      const clock = createAtb({ companion: false, foes: 2, start, stagger: STAGGER });
      expect([clock.fill.foe, clock.fill.foe1]).toEqual([FOE_START, FOE_START - STAGGER]);
    }
    // under 0 is a late first fill, and taken as given
    expect(createAtb({ companion: false, start: -STAGGER }).fill.foe).toBe(-STAGGER);
  });

  test("a pack of two leaves the third slot on empty and never filling", () => {
    const clock = createAtb({ companion: false, foes: 2, stagger: STAGGER });
    expect(clock.ms.foe1).toBe(FOE_FILL_MS);
    for (const slot of ["foe2", "foe3", "foe4"] as const) {
      expect(clock.ms[slot]).toBe(Infinity);
      expect(clock.fill[slot]).toBe(0);
    }
  });

  test("a pack of five starts every slot staggered, each with the foe's fill time", () => {
    const clock = createAtb({ companion: false, foes: 5, start: START, stagger: STAGGER });
    expect(FOE_ACTORS.map((a) => clock.fill[a])).toEqual([0, 1, 2, 3, 4].map((i) => START - i * STAGGER));
    expect(FOE_ACTORS.map((a) => clock.ms[a])).toEqual(FOE_ACTORS.map(() => FOE_FILL_MS));
  });

  test("foeMult multiplies every foe's fill time, on top of BOSS_FILL_MULT, and no one else's", () => {
    const pack = createAtb({ companion: true, foes: 3, foeMult: FOE_MULT });
    const mult = FOE_FILL_MS * FOE_MULT;
    expect([pack.ms.foe, pack.ms.foe1, pack.ms.foe2]).toEqual([mult, mult, mult]);
    expect(pack.ms.hero).toBe(HERO_FILL_MS);
    expect(pack.ms.companion).toBe(COMPANION_FILL_MS);
    const boss = createAtb({ companion: false, boss: true, foeMult: FOE_MULT });
    expect(boss.ms.foe).toBe(FOE_FILL_MS * BOSS_FILL_MULT * FOE_MULT);
  });

  test("foes outside 1..5 clamp to that range and a fraction floors", () => {
    const filling = (foes: number): AtbActor[] => FOE_ACTORS.filter((a) => createAtb({ companion: false, foes }).ms[a] !== Infinity);
    expect(filling(0)).toEqual(["foe"]);
    expect(filling(Number.NaN)).toEqual(["foe"]);
    expect(filling(2.7)).toEqual(["foe", "foe1"]);
    expect(filling(4)).toEqual(["foe", "foe1", "foe2", "foe3"]);
    expect(filling(5)).toEqual([...FOE_ACTORS]);
    expect(filling(8)).toEqual([...FOE_ACTORS]);
  });

  test("a foeMult not over 0 or not finite counts as 1, a non-finite or negative stagger as 0", () => {
    for (const foeMult of [0, -FOE_MULT, Number.NaN, Infinity]) {
      expect(createAtb({ companion: false, foeMult }).ms.foe).toBe(FOE_FILL_MS);
    }
    // a negative one would start slot 1 over FOE_START, slot 2 at 1 or over: never filling
    for (const stagger of [Number.NaN, Infinity, -STAGGER * 4]) {
      const clock = createAtb({ companion: false, foes: 2, stagger });
      expect([clock.fill.foe, clock.fill.foe1]).toEqual([FOE_START, FOE_START]);
    }
  });
});

describe("foeActor", () => {
  test("maps pack slots 0 to 4 to foe, foe1 .. foe4", () => {
    expect([0, 1, 2, 3, 4].map(foeActor)).toEqual(["foe", "foe1", "foe2", "foe3", "foe4"]);
  });

  test("throws for a slot without a gauge", () => {
    for (const slot of [-1, 5, 1.5]) expect(() => foeActor(slot)).toThrow(RangeError);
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
    // fill times set so the hero fills at 1000ms and, spent at once, again at
    // 3000ms: with the foe (whatever atb.ts's own are)
    clock.base.hero = clock.ms.hero = 1000 / (1 - HERO_START);
    clock.base.foe = clock.ms.foe = 3000 / (1 - FOE_START);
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
    expect(clock.fill).toEqual({ hero: HERO_START, companion: COMPANION_START, foe: FOE_START, foe1: 0, foe2: 0, foe3: 0, foe4: 0 });
  });

  test("a boss foe fills in FOE_FILL_MS * BOSS_FILL_MULT", () => {
    const clock = createAtb({ companion: false, boss: true });
    const foe = run(clock, FOE_FILL_MS * BOSS_FILL_MULT).find((f) => f.actor === "foe");
    expect(foe?.at).toBe(fillFrame(FOE_START, FOE_FILL_MS * BOSS_FILL_MULT));
  });

  test("a staggered pack's foes fill one after another, foe, foe1, foe2", () => {
    const clock = createAtb({ companion: false, foes: 3, stagger: STAGGER });
    const fills = run(clock, fillFrame(FOE_START - 2 * STAGGER, FOE_FILL_MS)).filter((f) => f.actor !== "hero");
    expect(fills).toEqual([
      { actor: "foe", at: fillFrame(FOE_START, FOE_FILL_MS) },
      { actor: "foe1", at: fillFrame(FOE_START - STAGGER, FOE_FILL_MS) },
      { actor: "foe2", at: fillFrame(FOE_START - 2 * STAGGER, FOE_FILL_MS) },
    ]);
  });

  test("a staggered pack of five's foes fill one after another, foe .. foe4", () => {
    const clock = createAtb({ companion: false, foes: 5, foeMult: FOE_MULT, start: START, stagger: STAGGER });
    const ms = FOE_FILL_MS * FOE_MULT;
    // up to the last one's first fill, each once
    const fills = run(clock, fillFrame(START - 4 * STAGGER, ms)).filter((f) => f.actor !== "hero" && f.actor !== "companion");
    const firsts = FOE_ACTORS.map((actor) => fills.find((f) => f.actor === actor));
    expect(firsts).toEqual(FOE_ACTORS.map((actor, i) => ({ actor, at: fillFrame(START - i * STAGGER, ms) })));
  });

  test("a pack started part way up fills that much sooner, its slots still one after another", () => {
    const clock = createAtb({ companion: false, foes: 3, foeMult: FOE_MULT, start: START, stagger: STAGGER });
    const ms = FOE_FILL_MS * FOE_MULT;
    const fills = run(clock, fillFrame(START - 2 * STAGGER, ms)).filter((f) => f.actor !== "hero");
    expect(fills).toEqual([
      { actor: "foe", at: fillFrame(START, ms) },
      { actor: "foe1", at: fillFrame(START - STAGGER, ms) },
      { actor: "foe2", at: fillFrame(START - 2 * STAGGER, ms) },
    ]);
    expect(fills[0].at).toBeLessThan(fillFrame(FOE_START, ms));
  });

  test("foeMult lengthens every foe's fill time", () => {
    const clock = createAtb({ companion: false, foes: 3, foeMult: FOE_MULT });
    const at = fillFrame(FOE_START, FOE_FILL_MS * FOE_MULT);
    expect(at).toBeGreaterThan(fillFrame(FOE_START, FOE_FILL_MS));
    const fills = run(clock, at).filter((f) => f.actor !== "hero");
    expect(fills).toEqual([
      { actor: "foe", at },
      { actor: "foe1", at },
      { actor: "foe2", at },
    ]);
  });

  test("gauges filling at the same moment come hero, companion, foe, foe1, foe2", () => {
    const clock = createAtb({ companion: true, foes: 3 });
    clock.fill.hero = 1 - 60 / HERO_FILL_MS;
    clock.fill.companion = 1 - 60 / COMPANION_FILL_MS;
    clock.fill.foe = 1 - 60 / FOE_FILL_MS;
    clock.fill.foe1 = 1 - 60 / FOE_FILL_MS;
    clock.fill.foe2 = 1 - 60 / FOE_FILL_MS;
    expect(advanceAtb(clock, MAX_STEP_MS)).toEqual(["hero", "companion", "foe", "foe1", "foe2"]);
  });

  test("pack gauges filling in one step come earliest-filled first", () => {
    const clock = createAtb({ companion: false, foes: 3 });
    // foe2 is 10ms from full, foe1 30ms, foe 50ms
    clock.fill.foe = 1 - 50 / FOE_FILL_MS;
    clock.fill.foe1 = 1 - 30 / FOE_FILL_MS;
    clock.fill.foe2 = 1 - 10 / FOE_FILL_MS;
    expect(advanceAtb(clock, MAX_STEP_MS)).toEqual(["foe2", "foe1", "foe"]);
  });

  test("unused pack slots never fill", () => {
    const one = createAtb({ companion: true });
    const two = createAtb({ companion: true, foes: 2 });
    const fillsOne = run(one, FOE_FILL_MS * 10).map((f) => f.actor);
    const fillsTwo = run(two, FOE_FILL_MS * 10).map((f) => f.actor);
    expect(fillsOne).not.toContain("foe1");
    expect(fillsOne).not.toContain("foe2");
    expect(fillsTwo).toContain("foe1");
    expect(fillsTwo).not.toContain("foe2");
    expect(atbShare(one, "foe1")).toBe(0);
    expect(atbShare(two, "foe2")).toBe(0);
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

describe("dropAtb", () => {
  test("a dropped foe's gauge empties and never fills again, full or mid-fill, while the rest go on", () => {
    const clock = createAtb({ companion: false, foes: 3, stagger: STAGGER });
    run(clock, fillFrame(FOE_START, FOE_FILL_MS));
    // foe full and waiting, foe2 part way up
    expect(clock.fill.foe).toBe(1);
    expect(clock.fill.foe2).toBeGreaterThan(0);
    expect(clock.fill.foe2).toBeLessThan(1);
    dropAtb(clock, "foe");
    dropAtb(clock, "foe2");
    expect(atbShare(clock, "foe")).toBe(0);
    expect(atbShare(clock, "foe2")).toBe(0);
    const later: AtbActor[] = [];
    for (let t = STEP_MS; t <= FOE_FILL_MS * 10; t += STEP_MS) {
      for (const actor of advanceAtb(clock, STEP_MS)) {
        later.push(actor);
        spendAtb(clock, actor);
      }
    }
    expect(later).not.toContain("foe");
    expect(later).not.toContain("foe2");
    expect(later).toContain("foe1");
    expect(atbShare(clock, "foe")).toBe(0);
    expect(atbShare(clock, "foe2")).toBe(0);
  });
});

describe("atbShare", () => {
  test("a staggered gauge below 0 draws as 0 until it rises past 0", () => {
    const clock = createAtb({ companion: false, foes: 3, stagger: STAGGER });
    expect(clock.fill.foe2).toBeLessThan(0);
    expect(atbShare(clock, "foe2")).toBe(0);
    run(clock, STAGGER * FOE_FILL_MS);
    expect(clock.fill.foe2).toBeLessThan(0);
    expect(atbShare(clock, "foe2")).toBe(0);
    run(clock, STAGGER * FOE_FILL_MS + STEP_MS);
    expect(atbShare(clock, "foe2")).toBeCloseTo(STEP_MS / FOE_FILL_MS, 12);
  });

  test("a gauge written above 1 draws as 1", () => {
    const clock = createAtb({ companion: false });
    clock.fill.foe = 1 + STAGGER;
    expect(atbShare(clock, "foe")).toBe(1);
  });
});

describe("per-action jitter", () => {
  // a rand that hands out these, in turn
  const seq = (...values: number[]): (() => number) => {
    let i = 0;
    return () => values[i++ % values.length];
  };

  test("a spend draws the next fill as base x (1 + J x (2r - 1))", () => {
    const clock = createAtb({ companion: true, jitter: { foe: 0.5, companion: 0.4 } });
    spendAtb(clock, "foe", seq(0));
    expect(clock.ms.foe).toBeCloseTo(FOE_FILL_MS * 0.5, 9);
    spendAtb(clock, "foe", seq(1));
    expect(clock.ms.foe).toBeCloseTo(FOE_FILL_MS * 1.5, 9);
    spendAtb(clock, "foe", seq(0.5));
    expect(clock.ms.foe).toBeCloseTo(FOE_FILL_MS, 9);
    spendAtb(clock, "companion", seq(0.75));
    expect(clock.ms.companion).toBeCloseTo(COMPANION_FILL_MS * 1.2, 9);
    expect(clock.base.foe).toBe(FOE_FILL_MS);
    expect(clock.fill.foe).toBe(0);
  });

  test("the defaults: the foes and the companion jitter, the hero never", () => {
    const clock = createAtb({ companion: true, foes: 3 });
    expect(clock.jitter.hero).toBe(HERO_JITTER);
    expect(clock.jitter.companion).toBe(COMPANION_JITTER);
    for (const a of FOE_ACTORS) expect(clock.jitter[a]).toBe(FOE_JITTER);
    expect(HERO_JITTER).toBe(0);
    spendAtb(clock, "hero", seq(0));
    expect(clock.ms.hero).toBe(HERO_FILL_MS);
    spendAtb(clock, "foe1", seq(0));
    expect(clock.ms.foe1).toBeCloseTo(clock.base.foe1 * (1 - FOE_JITTER), 9);
  });

  test("the first fill is the base's: start shares and a pack's stagger stay as set", () => {
    const clock = createAtb({ companion: true, foes: 3, start: START, stagger: STAGGER, foeMult: FOE_MULT });
    expect(clock.ms).toEqual(clock.base);
    const fills = run(clock, fillFrame(START - 2 * STAGGER, FOE_FILL_MS * FOE_MULT)).filter((f) => f.actor.startsWith("foe"));
    expect(fills).toEqual([
      { actor: "foe", at: fillFrame(START, FOE_FILL_MS * FOE_MULT) },
      { actor: "foe1", at: fillFrame(START - STAGGER, FOE_FILL_MS * FOE_MULT) },
      { actor: "foe2", at: fillFrame(START - 2 * STAGGER, FOE_FILL_MS * FOE_MULT) },
    ]);
  });

  test("a gauge fills in the time its spend drew", () => {
    const clock = createAtb({ companion: false, jitter: { foe: 0.5 } });
    clock.fill.foe = 1;
    spendAtb(clock, "foe", seq(0.1));
    const drawn = FOE_FILL_MS * (1 + 0.5 * (2 * 0.1 - 1));
    const foe = run(clock, FOE_FILL_MS * 2).find((f) => f.actor === "foe");
    expect(foe?.at).toBe(fillFrame(0, drawn));
  });

  test("evenly drawn, the mean fill is the base's", () => {
    const clock = createAtb({ companion: false, jitter: { foe: 0.5 } });
    const n = 1000;
    let sum = 0;
    for (let k = 0; k < n; k++) {
      spendAtb(clock, "foe", seq((k + 0.5) / n));
      sum += clock.ms.foe;
    }
    expect(sum / n).toBeCloseTo(FOE_FILL_MS, 6);
  });

  test("a jitter is cut to 0..0.9, a non-finite one taken as the default", () => {
    expect(createAtb({ companion: true, jitter: { foe: 2, companion: -1, hero: 0.3 } }).jitter).toMatchObject({
      foe: 0.9,
      companion: 0,
      hero: 0.3,
    });
    const nan = createAtb({ companion: true, jitter: { foe: Number.NaN, companion: Number.POSITIVE_INFINITY } });
    expect(nan.jitter.foe).toBe(FOE_JITTER);
    expect(nan.jitter.companion).toBe(COMPANION_JITTER);
  });

  test("a dropped foe stays dropped, whatever a spend draws", () => {
    const clock = createAtb({ companion: false, foes: 2 });
    dropAtb(clock, "foe1");
    spendAtb(clock, "foe1", seq(0));
    expect(clock.ms.foe1).toBe(Infinity);
    expect(run(clock, FOE_FILL_MS * 10).some((f) => f.actor === "foe1")).toBe(false);
  });
});

describe("announceAtb", () => {
  const always = (r: number) => () => r;
  // a jittered foe, spent with a draw of r and run msRun ms
  const drawn = (r: number, msRun = 0): AtbClock => {
    const clock = createAtb({ companion: false, jitter: { foe: 0.5 } });
    clock.fill.foe = 1;
    spendAtb(clock, "foe", always(r));
    run(clock, msRun);
    return clock;
  };
  // ms from now to the foe's next fill
  const nextFill = (clock: AtbClock): number => run(clock, FOE_FILL_MS * 2).find((f) => f.actor === "foe")?.at ?? Infinity;

  test("a short draw runs on to end at the base time from the spend, the bar not jumping", () => {
    const clock = drawn(0, 300);
    expect(clock.ms.foe).toBeCloseTo(FOE_FILL_MS * 0.5, 9);
    const before = clock.fill.foe;
    expect(announceAtb(clock, "foe")).toBe(true);
    expect(clock.fill.foe).toBe(before);
    expect(300 + nextFill(clock)).toBeCloseTo(FOE_FILL_MS, -1);
  });

  test("a long draw is cut to the base time too: the jitter's mean stays the base", () => {
    const clock = drawn(1, 300);
    expect(clock.ms.foe).toBeCloseTo(FOE_FILL_MS * 1.5, 9);
    announceAtb(clock, "foe");
    expect(300 + nextFill(clock)).toBeCloseTo(FOE_FILL_MS, -1);
  });

  test("once a fill: a second call does nothing, and the next spend clears it", () => {
    const clock = drawn(0.2, 200);
    announceAtb(clock, "foe");
    const once = clock.ms.foe;
    run(clock, 400);
    announceAtb(clock, "foe");
    expect(clock.ms.foe).toBe(once);
    clock.fill.foe = 1;
    spendAtb(clock, "foe", always(0));
    expect(clock.announced.foe).toBe(false);
    announceAtb(clock, "foe");
    expect(clock.ms.foe).toBeCloseTo(FOE_FILL_MS, 9);
  });

  test("a full gauge (queued to act) is left as it is, and says so", () => {
    const clock = drawn(0);
    clock.fill.foe = 1;
    const ms = clock.ms.foe;
    expect(announceAtb(clock, "foe")).toBe(false);
    expect(clock.ms.foe).toBe(ms);
    expect(clock.fill.foe).toBe(1);
  });

  test("a fill already past its base is left to run", () => {
    const clock = drawn(1);
    // as if 2.7s of a 3.6s fill had run in a long action
    clock.fill.foe = 0.75;
    const ms = clock.ms.foe;
    announceAtb(clock, "foe");
    expect(clock.ms.foe).toBe(ms);
  });

  test("a first fill, a pack's staggered one and a dropped foe are left as they are", () => {
    const clock = createAtb({ companion: false, foes: 3, start: START, stagger: STAGGER });
    for (const a of ["foe", "foe2"] as const) {
      announceAtb(clock, a);
      expect(clock.ms[a]).toBe(clock.base[a]);
    }
    dropAtb(clock, "foe1");
    announceAtb(clock, "foe1");
    expect(clock.ms.foe1).toBe(Infinity);
  });
});
