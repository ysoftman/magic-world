import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import regions from "../../../src/assets/heroRegions/regions.json";
import packed from "../../../src/assets/sheets/sheets.json";
import { shiftOf } from "../../../src/sheetLooks";

const ASSETS = `${import.meta.dir}/../../../src/assets`;

// an 8-bit PNG without interlacing (what the packers write), as RGBA or RGB bytes
function pixelsOf(file: string): { w: number; h: number; n: number; d: Uint8Array } {
  const png = readFileSync(`${ASSETS}/${file}`);
  const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
  const n = png[25] === 6 ? 4 : 3;
  expect([png[24], png[28]]).toEqual([8, 0]);
  const parts: Buffer[] = [];
  for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at)) {
    if (png.toString("latin1", at + 4, at + 8) === "IDAT") parts.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  }
  const raw = inflateSync(Buffer.concat(parts));
  const row = w * n;
  const d = new Uint8Array(row * h);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (row + 1)];
    for (let i = 0; i < row; i++) {
      const at = y * row + i;
      const a = i >= n ? d[at - n] : 0;
      const b = y > 0 ? d[at - row] : 0;
      const c = i >= n && y > 0 ? d[at - row - n] : 0;
      const [pa, pb, pc] = [Math.abs(b - c), Math.abs(a - c), Math.abs(a + b - 2 * c)];
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      d[at] = raw[y * (row + 1) + 1 + i] + [0, a, b, (a + b) >> 1, paeth][filter];
    }
  }
  return { w, h, n, d };
}

const linear = (v: number): number => (v <= 10.31475 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
// OKLab lightness, chroma and hue (degrees)
function lch(r8: number, g8: number, b8: number): [number, number, number] {
  const [r, g, b] = [linear(r8), linear(g8), linear(b8)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
const bytes = (hex: number): [number, number, number] => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];

const BLUE = { h: 0x734647, t: 0x4f5da4, b: 0x6e4030, p: 0x3a4890, c: 0xb23238 };

describe("the hero sheet's looks", () => {
  // a blond, a chestnut and a pale blond (art/hero.ts RED, GREEN, GOLD)
  test.each([0xe0b354, 0x9c4a1e, 0xfde68a])("hair of %d has that hue, whatever brown the sheet draws", (hair) => {
    const { cos, sin } = shiftOf("hair", "h", { ...BLUE, h: hair }, BLUE);
    const drawn = regions.colours.hair.h + (Math.atan2(sin, cos) * 180) / Math.PI;
    expect(drawn).toBeCloseTo(lch(...bytes(hair))[2], 1);
  });

  test("BLUE is the sheet as it is", () => {
    const { cos, k, mid, centre } = shiftOf("hair", "h", null, null);
    expect([cos, k, centre - mid]).toEqual([1, 1, 0]);
  });

  // an orange texel left out of the hair stays orange on white and black hair
  test.each(["hero", "heroWalk"] as const)("no glint inside the hair of %s is left out of it", (sheet) => {
    const art = pixelsOf(`sheets/${sheet}.png`);
    const map = pixelsOf(`heroRegions/${sheet}.png`);
    expect([map.w, map.h]).toEqual([art.w, art.h]);
    const { cell, cols, frames } = packed[sheet];
    const HAIR = regions.parts.indexOf("hair") + 1;
    // hair for the greater part, or nothing a look could colour (the outline)
    const hairy = (at: number): boolean => Math.round(map.d[at * map.n] / regions.step) === HAIR && map.d[at * map.n + 1] >= 128;
    const left: string[] = [];
    frames.forEach((name, f) => {
      const [x0, y0] = [(f % cols) * cell[0], Math.floor(f / cols) * cell[1]];
      for (let y = 4; y < cell[1] - 4; y++) {
        for (let x = 4; x < cell[0] - 4; x++) {
          const at = (y0 + y) * art.w + x0 + x;
          if (art.d[at * 4 + 3] < 200 || hairy(at)) continue;
          const [L, C, H] = lch(art.d[at * 4], art.d[at * 4 + 1], art.d[at * 4 + 2]);
          if (L < 0.6 || C / L < 0.145 || H < 45 || H > 110) continue;
          // the texels three away on every side (four, and the forehead between the bangs is in it whole)
          let [hair, all] = [0, 0];
          for (let k = -3; k <= 3; k++) {
            for (const by of [k - 3 * art.w, k + 3 * art.w, k * art.w - 3, k * art.w + 3]) {
              all++;
              if (hairy(at + by)) hair++;
            }
          }
          if (hair / all >= 0.9) left.push(`${name} ${x},${y}`);
        }
      }
    });
    expect(left).toEqual([]);
  });
});
