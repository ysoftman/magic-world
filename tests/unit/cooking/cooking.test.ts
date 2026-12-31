import { describe, expect, test } from "bun:test";
import { INGREDIENTS, type IngredientKey, newPantry, PANTRY_MAX, pantryLines } from "../../../src/cooking";

// retroStyle(4): 16px a glyph. HOME's and the kitchen's panels are 960px wide
// and keep 20px clear on each side.
const GLYPH = 16;
const INSIDE = 960 - 2 * 20;

describe("the pantry as HOME's panels write it", () => {
  const full = newPantry();
  for (const k of Object.keys(full) as IngredientKey[]) full[k] = PANTRY_MAX;

  test("a full pantry stays inside the panels", () => {
    for (const line of pantryLines(full)) expect(line.length * GLYPH).toBeLessThanOrEqual(INSIDE);
  });

  test("every ingredient is written once, with its count", () => {
    const parts = pantryLines(full).flatMap((line) => line.split("  "));
    expect(parts.sort()).toEqual(
      Object.values(INGREDIENTS)
        .map((name) => `${name} ${PANTRY_MAX}`)
        .sort(),
    );
  });
});
