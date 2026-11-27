import { describe, expect, test } from "bun:test";
import { ATTR_CAP, BASE_ATTRS, heroCrit } from "../../../src/attributes";
import { CRIT_CHANCE, edgeOf, KEEN_CRIT_MULT } from "../../../src/battleRules";

// the sword's edge (battleRules edgeOf) on the hero's CRIT: FIGHT's and a
// one-hit weapon tech's crit odds

describe("edgeOf", () => {
  test("a Lv1 hero's CRIT is CRIT_CHANCE, as the battle had it", () => {
    expect(heroCrit(BASE_ATTRS.crit)).toBe(CRIT_CHANCE);
    expect(edgeOf(null).crit).toBe(CRIT_CHANCE);
    expect(edgeOf("sword").crit).toBe(CRIT_CHANCE);
  });

  test("the hero's CRIT, the MYTHRIL SWORD's (KEEN) twice it, cut at ATTR_CAP.crit", () => {
    expect(edgeOf("mythrilSword").crit).toBe(CRIT_CHANCE * KEEN_CRIT_MULT);
    expect(edgeOf("ironSword", 25).crit).toBe(0.25);
    expect(edgeOf("mythrilSword", 30).crit).toBe(ATTR_CAP.crit / 100);
  });
});
