import { expect, test } from "bun:test";
import { tagContrast, tagInk, tagInker } from "../../../src/tagInk";

// every colour a map tag has, and the darkest each field gets (NightOverlay.ts
// at 23:00: the town, its winter, the forest, the snow and the winter forest,
// the volcano, the cave)
const TAGS = [0x9f9fd0, 0xffd166, 0xf87171, 0xfbbf24, 0xfacc15, 0x7dd3fc, 0x38bdf8, 0xf472b6, 0xc084fc, 0x6ee7b7, 0x808096, 0xffffff];
const NIGHTS = [0xa1b6eb, 0x8a9cca, 0x96a9da, 0x7f8fb9, 0x99ade0, 0x90a3d2];
const DAY = 0xffffff;
const parts = (c: number): number[] => [16, 8, 0].map((shift) => (c >> shift) & 0xff);

test("every tag reads against its outline on every night", () => {
  for (const cast of NIGHTS) for (const color of TAGS) expect(tagContrast(tagInk(color, cast))).toBeGreaterThanOrEqual(4.5);
});

test("by day a tag is its own colour, and by night no part of it is brighter", () => {
  for (const color of TAGS) {
    expect(tagInk(color, DAY)).toBe(color);
    for (const cast of NIGHTS) {
      const ink = parts(tagInk(color, cast));
      parts(color).forEach((day, i) => {
        expect(ink[i]).toBeLessThanOrEqual(day);
      });
    }
  }
});

test("a tag that reads in the dark takes all of it", () => {
  expect(tagInk(0xffffff, 0x7f8fb9)).toBe(0x7f8fb9);
});

test("the morning gives a tag its own colour back, and the scene's new one is kept", () => {
  const tag = {
    tintTopLeft: 0xf87171,
    setTint(color: number) {
      this.tintTopLeft = color;
    },
  };
  const ink = tagInker();
  ink([tag], NIGHTS[3]);
  expect(tag.tintTopLeft).not.toBe(0xf87171);
  ink([tag], NIGHTS[3]);
  ink([tag], DAY);
  expect(tag.tintTopLeft).toBe(0xf87171);
  ink([tag], NIGHTS[3]);
  tag.setTint(0x9f9fd0);
  ink([tag], NIGHTS[3]);
  ink([tag], DAY);
  expect(tag.tintTopLeft).toBe(0x9f9fd0);
});
