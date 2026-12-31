import { expect, test } from "bun:test";
import { packPictures, STEP_CLIPS, stepPictures, TONE_LUMA } from "../../../src/ui/stepSprites";

const pictures = stepPictures();

test("every picture has its cells, in tones there are, and something drawn", () => {
  for (const [name, p] of pictures) {
    expect([name, p.cells.length]).toEqual([name, p.w * p.h]);
    expect([name, [...p.cells].every((c) => c < TONE_LUMA.length)]).toEqual([name, true]);
    expect([name, [...p.cells].some((c) => c > 0)]).toEqual([name, true]);
  }
});

test("a clip keeps one size, so it stands still as it plays", () => {
  for (const [name, frames] of Object.entries(STEP_CLIPS))
    expect([name, new Set(frames.map((p) => `${p.w}x${p.h}`)).size]).toEqual([name, 1]);
});

test("the pictures are packed on one strip apart from each other", () => {
  const { w, h, at } = packPictures(pictures, 250);
  expect(w).toBeLessThanOrEqual(250);
  const taken = new Uint8Array(w * h);
  for (const [name, p] of pictures) {
    const spot = at.get(name);
    if (!spot) throw new Error(`${name} has no place`);
    expect([name, spot.x + p.w <= w && spot.y + p.h <= h]).toEqual([name, true]);
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        const i = (spot.y + y) * w + spot.x + x;
        expect([name, taken[i]]).toEqual([name, 0]);
        taken[i] = 1;
      }
  }
});
