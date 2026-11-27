import { describe, expect, test } from "bun:test";
import {
  ATTR_CAP,
  ATTR_KEYS,
  type Attrs,
  attrGains,
  attrsFor,
  BASE_ATTRS,
  BOOST_MAX,
  EQUIP_ATTRS,
  heroCrit,
  levelAttrs,
  regenHeal,
} from "../../../src/attributes";
import { MAX_LEVEL } from "../../../src/config";
import type { EquipmentKey } from "../../../src/gameState";

const NONE: Attrs = { spd: 0, crit: 0, regen: 0 };

describe("levelAttrs", () => {
  test("a Lv1 hero's are the battle's from before: SPD 0, CRIT 10 (CRIT_CHANCE), REGEN 0", () => {
    expect(levelAttrs(1)).toEqual({ spd: 0, crit: 10, regen: 0 });
    expect(levelAttrs(1)).toEqual({ ...BASE_ATTRS });
    expect(heroCrit(levelAttrs(1).crit)).toBe(0.1);
    // a level under 1 reads as 1
    expect(levelAttrs(0)).toEqual(levelAttrs(1));
  });

  test("each level up raises one attribute by one at most, and none ever falls", () => {
    for (let level = 2; level <= MAX_LEVEL; level++) {
      const a = levelAttrs(level - 1);
      const b = levelAttrs(level);
      const rise = ATTR_KEYS.map((k) => b[k] - a[k]);
      expect(rise.every((d) => d === 0 || d === 1)).toBe(true);
      expect(rise.reduce((s, d) => s + d, 0)).toBeLessThanOrEqual(1);
    }
  });

  test("the top level's, and no more past it", () => {
    expect(levelAttrs(MAX_LEVEL)).toEqual({ spd: 15, crit: 17, regen: 2 });
    expect(levelAttrs(MAX_LEVEL + 5)).toEqual(levelAttrs(MAX_LEVEL));
  });

  test("CRIT stays the base's to Lv9 (ICE's --skill-table floor, attributes.ts)", () => {
    expect(levelAttrs(9).crit).toBe(BASE_ATTRS.crit);
  });
});

describe("attrsFor", () => {
  test("no gear and no tonic: the level's", () => {
    for (const level of [1, 12, MAX_LEVEL]) expect(attrsFor(level, [], NONE)).toEqual(levelAttrs(level));
  });

  test("adds each worn piece's and the tonics'", () => {
    const gear: EquipmentKey[] = ["mythrilSword", "mythrilShield", "swiftRing"];
    const got = attrsFor(12, gear, { spd: 3, crit: 2, regen: 1 });
    const base = levelAttrs(12);
    expect(got).toEqual({ spd: base.spd + (EQUIP_ATTRS.swiftRing?.spd ?? 0) + 3, crit: base.crit + 2, regen: base.regen + 1 });
  });

  test("the tonics count up to BOOST_MAX, never under 0", () => {
    const over = attrsFor(1, [], { spd: BOOST_MAX.spd + 9, crit: -4, regen: BOOST_MAX.regen });
    expect(over).toEqual({ spd: BASE_ATTRS.spd + BOOST_MAX.spd, crit: BASE_ATTRS.crit, regen: BASE_ATTRS.regen + BOOST_MAX.regen });
  });

  test("everything stacked stays at or under ATTR_CAP", () => {
    for (const ring of ["swiftRing", "luckyCharm", "vitalRing"] as EquipmentKey[]) {
      const got = attrsFor(MAX_LEVEL, [ring], { ...BOOST_MAX });
      for (const k of ATTR_KEYS) expect(got[k]).toBeLessThanOrEqual(ATTR_CAP[k]);
    }
    const huge = attrsFor(MAX_LEVEL, [], { spd: 999, crit: 999, regen: 999 });
    for (const k of ATTR_KEYS) expect(huge[k]).toBeLessThanOrEqual(ATTR_CAP[k]);
  });
});

describe("heroCrit", () => {
  test("CRIT as odds, times a sword's multiplier, cut at ATTR_CAP.crit", () => {
    expect(heroCrit(BASE_ATTRS.crit)).toBe(0.1);
    expect(heroCrit(20)).toBe(0.2);
    expect(heroCrit(20, 2)).toBe(0.4);
    expect(heroCrit(40, 2)).toBe(ATTR_CAP.crit / 100);
  });
});

describe("regenHeal", () => {
  test("REGEN's share of max HP, at least 1, never past max", () => {
    expect(regenHeal(200, 100, 2)).toBe(4);
    expect(regenHeal(40, 10, 1)).toBe(1);
    expect(regenHeal(200, 198, 5)).toBe(2);
  });

  test("none with no REGEN, at full HP or fallen", () => {
    expect(regenHeal(200, 100, 0)).toBe(0);
    expect(regenHeal(200, 200, 3)).toBe(0);
    expect(regenHeal(200, 0, 3)).toBe(0);
  });
});

describe("attrGains", () => {
  test("names what a level up raised, in ATTR_KEYS order", () => {
    expect(attrGains(1, 2)).toEqual(["SPD +1%"]);
    expect(attrGains(2, 3)).toEqual([]);
    expect(attrGains(9, 10)).toEqual(["CRIT +1%"]);
    expect(attrGains(13, 14)).toEqual(["REGEN +1%"]);
    expect(attrGains(1, MAX_LEVEL)).toEqual(["SPD +15%", "CRIT +7%", "REGEN +2%"]);
  });

  test("a jump of up to eight levels joins to 28 glyphs or fewer (BattleScene levelUpLine)", () => {
    for (let from = 1; from < MAX_LEVEL; from++)
      for (let to = from + 1; to <= Math.min(MAX_LEVEL, from + 8); to++)
        expect(attrGains(from, to).join("  ").length).toBeLessThanOrEqual(28);
  });
});
