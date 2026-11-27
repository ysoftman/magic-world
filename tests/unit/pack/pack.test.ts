import { describe, expect, test } from "bun:test";
import { advanceAtb, createAtb, FOE_ACTORS, FOE_FILL_MS, FOE_START } from "../../../src/atb";
import { ENEMIES } from "../../../src/monsters";
import {
  FIELD_FOES,
  type FieldFoe,
  fieldFoe,
  PACK_FILL_MULT,
  PACK_FIRST_MS,
  PACK_GAP_MS,
  PACK_MAX,
  PACK_SIZE_WEIGHTS,
  type PackRegion,
  packGauges,
  packSize,
  rollPack,
} from "../../../src/pack";

const REGIONS = Object.keys(FIELD_FOES) as PackRegion[];

// the scenes' inline grass rolls as they were before FIELD_FOES held them:
// fieldFoe has to give exactly these for every roll
const OLD_ROLLS: Record<PackRegion, (roll: number) => FieldFoe<PackRegion>> = {
  dungeon: (roll) => (roll < 0.35 ? "slime" : roll < 0.7 ? "goblin" : "bat"),
  forest: (roll) => (roll < 0.35 ? "wasp" : roll < 0.7 ? "spider" : "orc"),
  snow: (roll) => (roll < 0.5 ? "frostMoth" : "yeti"),
  volcano: (roll) => (roll < 0.4 ? "magmaSlime" : roll < 0.75 ? "fireImp" : "salamander"),
};

/** a rand that gives these numbers in order and fails the test if drawn past them */
function seq(...draws: number[]): () => number {
  let i = 0;
  return () => {
    if (i >= draws.length) throw new Error(`rand drawn ${i + 1} times, ${draws.length} given`);
    return draws[i++];
  };
}

/** `count` rolls spread evenly over [0, 1), each in the middle of its slice */
const evenRolls = (count: number): number[] => Array.from({ length: count }, (_, i) => (i + 0.5) / count);

// one ordinary species of each field, the pack's usual leader
const LEADERS: Record<PackRegion, string> = { dungeon: "goblin", forest: "spider", snow: "yeti", volcano: "fireImp" };

describe("knobs", () => {
  test("the weights the battle and the sim import start at the spec's values", () => {
    expect(PACK_SIZE_WEIGHTS).toEqual({ 2: 0.35, 3: 0.45, 4: 0.13, 5: 0.07 });
    expect(PACK_FILL_MULT).toEqual({ 2: 1.5, 3: 2, 4: 2.8, 5: 3.3 });
    expect(PACK_GAP_MS).toEqual({ 2: 4000, 3: 4500, 4: 4500, 5: 4500 });
    expect(PACK_MAX).toBe(5);
  });

  test("every size a pack can be has a fill and a gap, and an ATB foe slot each", () => {
    expect(FOE_ACTORS.length).toBe(PACK_MAX);
    for (let n = 2; n <= PACK_MAX; n++) {
      expect(PACK_FILL_MULT[n]).toBeGreaterThan(0);
      expect(PACK_GAP_MS[n]).toBeGreaterThanOrEqual(0);
      expect(PACK_SIZE_WEIGHTS[n]).toBeGreaterThan(0);
    }
  });

  test("a pack's leader first strikes when a lone foe does", () => {
    expect(PACK_FIRST_MS).toBe(FOE_FILL_MS * (1 - FOE_START));
  });
});

describe("packGauges", () => {
  // the clock time (ms, in 10ms frames) each foe gauge of a fresh clock first fills at
  const firstFills = (clock: ReturnType<typeof createAtb>, totalMs: number): Record<string, number> => {
    const at: Record<string, number> = {};
    for (let t = 10; t <= totalMs; t += 10) for (const actor of advanceAtb(clock, 10)) if (!(actor in at)) at[actor] = t;
    return at;
  };

  test("a pack's leader first fills at PACK_FIRST_MS and each next one PACK_GAP_MS after", () => {
    for (const n of [2, 3, 4, 5]) {
      const clock = createAtb({ companion: false, foes: n, foeMult: PACK_FILL_MULT[n], ...packGauges(n) });
      const at = firstFills(clock, PACK_FIRST_MS + n * PACK_GAP_MS[n]);
      for (let i = 0; i < n; i++) expect(at[FOE_ACTORS[i]]).toBeCloseTo(PACK_FIRST_MS + i * PACK_GAP_MS[n], -1);
    }
  });

  test("every slot starts under a full gauge, so every foe acts", () => {
    for (const n of [2, 3, 4, 5]) {
      const { start, stagger } = packGauges(n);
      expect(start).toBeLessThan(1);
      expect(stagger).toBeGreaterThanOrEqual(0);
    }
  });

  test("its knobs stand in for the fill, the first and the gap, as sim:battle's do", () => {
    const fillMs = FOE_FILL_MS * 3;
    expect(packGauges(3, { fill: 3, firstMs: 1500, gapMs: 3000 })).toEqual({ start: 1 - 1500 / fillMs, stagger: 3000 / fillMs });
  });

  test("a lone foe starts at FOE_START with no stagger", () => {
    expect(packGauges(1)).toEqual({ start: FOE_START, stagger: 0 });
    expect(packGauges(0)).toEqual({ start: FOE_START, stagger: 0 });
  });
});

describe("FIELD_FOES", () => {
  test("holds only ordinary species: no boss, giant or rare one", () => {
    for (const region of REGIONS) {
      for (const [kind] of FIELD_FOES[region]) {
        const def = ENEMIES[kind];
        expect(def).toBeDefined();
        expect(!!def.boss || !!def.giant || !!def.rare).toBe(false);
      }
    }
  });

  test("bounds climb and the last one is 1, so every roll in [0, 1) lands on a species", () => {
    for (const region of REGIONS) {
      const bounds = FIELD_FOES[region].map(([, bound]) => bound);
      for (let i = 1; i < bounds.length; i++) expect(bounds[i]).toBeGreaterThan(bounds[i - 1]);
      expect(bounds[bounds.length - 1]).toBe(1);
    }
  });
});

describe("fieldFoe", () => {
  test("gives what each scene's old inline roll gave, at the boundaries", () => {
    // the exact numbers are the point: each side of every old threshold
    const rolls = [0, 0.3499999, 0.35, 0.4, 0.4999999, 0.5, 0.6999999, 0.7, 0.7499999, 0.75, 0.9999999];
    for (const region of REGIONS) for (const roll of rolls) expect(fieldFoe(region, roll)).toBe(OLD_ROLLS[region](roll));
  });

  test("gives what each scene's old inline roll gave over the whole of [0, 1)", () => {
    for (const region of REGIONS) for (const roll of evenRolls(10000)) expect(fieldFoe(region, roll)).toBe(OLD_ROLLS[region](roll));
  });

  test("gives the table's last species for a roll of 1 or more, as the old else branch did", () => {
    for (const region of REGIONS) expect(fieldFoe(region, 1)).toBe(OLD_ROLLS[region](1));
  });
});

describe("packSize", () => {
  test("comes out 2 to 5 in the weights' shares over evenly spread rolls", () => {
    const sizes = evenRolls(100).map((roll) => packSize(seq(roll)));
    expect(sizes.filter((n) => n === 2).length).toBe(35);
    expect(sizes.filter((n) => n === 3).length).toBe(45);
    expect(sizes.filter((n) => n === 4).length).toBe(13);
    expect(sizes.filter((n) => n === 5).length).toBe(7);
  });

  test("steps up a size at each weight's share of the roll", () => {
    expect(packSize(seq(0))).toBe(2);
    expect(packSize(seq(0.3499999))).toBe(2);
    expect(packSize(seq(0.35))).toBe(3);
    expect(packSize(seq(0.7999999))).toBe(3);
    expect(packSize(seq(0.8))).toBe(4);
    expect(packSize(seq(0.9299999))).toBe(4);
    expect(packSize(seq(0.93))).toBe(5);
    expect(packSize(seq(0.9999999))).toBe(5);
  });

  test("takes weights that do not sum to 1 by their shares", () => {
    const weights = { 2: 3, 3: 1 };
    const sizes = evenRolls(100).map((roll) => packSize(seq(roll), weights));
    expect(sizes.filter((n) => n === 2).length).toBe(75);
    expect(sizes.filter((n) => n === 3).length).toBe(25);
  });

  test("never comes out a size weighted 0", () => {
    for (const roll of evenRolls(50)) expect(packSize(seq(roll), { 2: 0, 3: 1 })).toBe(3);
    for (const roll of evenRolls(50)) expect(packSize(seq(roll), { 2: 1, 3: 0 })).toBe(2);
  });

  test("is a lone fight, drawing nothing, when no size weighs anything", () => {
    expect(packSize(seq(), {})).toBe(1);
    expect(packSize(seq(), { 2: 0, 3: 0 })).toBe(1);
  });

  test("keeps a size past the ATB's foe slots to PACK_MAX", () => {
    expect(packSize(seq(0.5), { 7: 1 })).toBe(PACK_MAX);
  });
});

describe("rollPack", () => {
  test("a pack of n is n - 1 more foes, the leader not counted in", () => {
    // size roll, then one roll a foe
    expect(rollPack("dungeon", { kind: "goblin" }, seq(0.1, 0.1))).toEqual(["slime"]);
    expect(rollPack("dungeon", { kind: "goblin" }, seq(0.5, 0.5, 0.9))).toEqual(["goblin", "bat"]);
    expect(rollPack("dungeon", { kind: "goblin" }, seq(0.85, 0.1, 0.5, 0.9))).toEqual(["slime", "goblin", "bat"]);
    expect(rollPack("dungeon", { kind: "goblin" }, seq(0.95, 0.9, 0.5, 0.1, 0.1))).toEqual(["bat", "goblin", "slime", "slime"]);
  });

  test("draws the rest from the field's table in its shares", () => {
    for (const region of REGIONS) {
      // size 2 every time (0.1), then the one foe's roll spread over [0, 1)
      const counts = new Map<string, number>();
      for (const roll of evenRolls(100)) {
        const [kind] = rollPack(region, { kind: LEADERS[region] }, seq(0.1, roll));
        counts.set(kind, (counts.get(kind) ?? 0) + 1);
      }
      let below = 0;
      for (const [kind, bound] of FIELD_FOES[region]) {
        expect(counts.get(kind)).toBe(Math.round((bound - below) * 100));
        below = bound;
      }
    }
  });

  test("comes out sized by the weights over evenly spread size rolls", () => {
    const lengths = evenRolls(100).map((roll) => rollPack("forest", { kind: "orc" }, seq(roll, 0.5, 0.5, 0.5, 0.5)).length);
    expect(lengths.filter((n) => n === 1).length).toBe(35);
    expect(lengths.filter((n) => n === 2).length).toBe(45);
    expect(lengths.filter((n) => n === 3).length).toBe(13);
    expect(lengths.filter((n) => n === 4).length).toBe(7);
  });

  test("never brings a rare variant, a boss or a giant into the rest", () => {
    for (const region of REGIONS) {
      for (const roll of evenRolls(200)) {
        for (const kind of rollPack(region, { kind: LEADERS[region] }, seq(0.99, roll, 1 - roll, roll, 1 - roll))) {
          const def = ENEMIES[kind];
          expect(!!def.boss || !!def.giant || !!def.rare).toBe(false);
        }
      }
    }
  });

  test("is empty, drawing nothing, for a boss, a giant or a rare one leading", () => {
    // seq() throws if drawn at all
    for (const kind of ["king", "mossGolem", "iceGolem", "flameDrake"]) expect(rollPack("dungeon", { kind }, seq())).toEqual([]);
    expect(rollPack("dungeon", { kind: "troll" }, seq())).toEqual([]);
    // the runners and the jackpot roamers
    expect(rollPack("dungeon", { kind: "cursedGoblin" }, seq())).toEqual([]);
    expect(rollPack("forest", { kind: "silverWasp" }, seq())).toEqual([]);
    expect(rollPack("snow", { kind: "auroraMoth" }, seq())).toEqual([]);
    expect(rollPack("volcano", { kind: "gildedImp" }, seq())).toEqual([]);
  });

  test("is empty, drawing nothing, for an elite or a keeper leading", () => {
    for (const elite of ["fierce", "sturdy", "swift"] as const) {
      expect(rollPack("forest", { kind: "orc", elite }, seq())).toEqual([]);
    }
    expect(rollPack("snow", { kind: "yeti", keeper: true }, seq())).toEqual([]);
  });

  test("rolls a pack for a lead whose elite roll came to nothing", () => {
    expect(rollPack("volcano", { kind: "salamander", elite: null, keeper: false }, seq(0.1, 0.1))).toEqual(["magmaSlime"]);
  });

  test("is empty for a species ENEMIES does not know", () => {
    expect(rollPack("dungeon", { kind: "nobody" }, seq())).toEqual([]);
  });

  test("is empty when the weights make every fight a lone one", () => {
    expect(rollPack("dungeon", { kind: "slime" }, seq(0.5), { 1: 1 })).toEqual([]);
  });
});
