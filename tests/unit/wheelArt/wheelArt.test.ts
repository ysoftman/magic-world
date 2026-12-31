import { describe, expect, test } from "bun:test";
import { Disc, NEEDLE_FRAMES, Needle, type Share, spinWay, turnFor, wayTo, wedgeAt, wedgesOf } from "../../../src/ui/wheelArt";

const table = (...chances: number[]): Share[] =>
  ["BUST", "REFUND", "DOUBLE", "JACKPOT"].map((name, i) => ({ name, mult: [0, 1, 2, 5][i], chance: chances[i] }));
// the everyday odds, a LUCKY DAY's, and others the wheel should hold to as well
const TABLES = [table(0.4, 0.35, 0.2, 0.05), table(0.37, 0.35, 0.25, 0.03), table(0.45, 0.3, 0.24, 0.01), table(0.25, 0.25, 0.25, 0.25)];

describe("the wheel's wedges", () => {
  test("take up exactly each outcome's chance, once round", () => {
    for (const t of TABLES) {
      const wedges = wedgesOf(t);
      t.forEach((o, kind) => {
        const wide = wedges.filter((w) => w.kind === kind).reduce((sum, w) => sum + w.wide, 0);
        expect(wide).toBeCloseTo(o.chance, 10);
      });
      let at = 0;
      for (const w of wedges) {
        expect(w.from).toBeCloseTo(at, 10);
        at += w.wide;
      }
      expect(at).toBeCloseTo(1, 10);
    }
  });

  test("never lie beside one of their own kind", () => {
    for (const t of TABLES) {
      const kinds = wedgesOf(t).map((w) => w.kind);
      kinds.forEach((k, i) => {
        expect(k).not.toBe(kinds[(i + 1) % kinds.length]);
      });
    }
  });
});

describe("a spin", () => {
  test("stops on the outcome's wedge, the needle clear of both pins", () => {
    for (const t of TABLES.slice(0, 2)) {
      const wedges = wedgesOf(t);
      for (let kind = 0; kind < t.length; kind++)
        for (const roll of [0, 0.3, 0.7, 0.999])
          for (const inside of [0, 0.5, 1]) {
            const turn = turnFor(wedges, kind, roll, inside);
            expect(wedgeAt(wedges, turn).kind).toBe(kind);
            const needle = new Needle();
            needle.step(wedges, turn - 1e-6, turn, 0.016);
            expect(needle.lean).toBeCloseTo(0, 5);
          }
    }
  });

  test("goes the whole way, ever forward, and crawls at its end", () => {
    expect([spinWay(-1), spinWay(0), spinWay(1), spinWay(2)]).toEqual([0, 0, 1, 1]);
    for (let i = 1; i <= 200; i++) expect(spinWay(i / 200)).toBeGreaterThan(spinWay((i - 1) / 200));
    // no jump where the rise hands over to the fall
    expect(spinWay(0.1201) - spinWay(0.1199)).toBeLessThan(0.001);
    expect(1 - spinWay(0.8)).toBeLessThan(0.03);
  });

  test("turns at least as far as asked, to the place asked", () => {
    for (const [from, to] of [
      [0.9, 0.1],
      [0.2, 0.2],
      [3.7, 0.65],
    ]) {
      const way = wayTo(from, to, 1.2);
      expect(way).toBeGreaterThanOrEqual(1.2);
      expect(way).toBeLessThan(2.2);
      expect((((from + way - to) % 1) + 1.5) % 1).toBeCloseTo(0.5, 9);
    }
  });

  test("throws the needle about and lets it come to rest", () => {
    const wedges = wedgesOf(TABLES[0]);
    const end = turnFor(wedges, 3, 0, 0.5);
    const needle = new Needle();
    let most = 0;
    const at = (ms: number): number => end - 1.7 * (1 - spinWay(ms / 800));
    for (let ms = 16; ms <= 800; ms += 16) {
      needle.step(wedges, at(ms - 16), at(ms), 0.016);
      most = Math.max(most, needle.lean);
      expect(needle.frame()).toBeGreaterThanOrEqual(0);
      expect(needle.frame()).toBeLessThan(NEEDLE_FRAMES);
    }
    expect(most).toBeGreaterThan(0.3);
    for (let ms = 0; ms < 600; ms += 16) needle.step(wedges, end, end, 0.016);
    expect(needle.still()).toBe(true);
  });
});

test("what is drawn holds to the odds: the colours round the outer band", () => {
  for (const t of TABLES.slice(0, 2)) {
    const disc = new Disc(t);
    for (const _ of disc.paint());
    const px = new Uint32Array(disc.size * disc.size);
    disc.draw(px, 0.123, 0);
    // past the letters, short of the pins; the lines between wedges are left out of the count
    const seen = new Map<number, number>();
    for (let i = 0; i < 7200; i++) {
      const a = (i / 7200) * 2 * Math.PI;
      const [x, y] = [disc.size / 2 + Math.sin(a) * 128, disc.size / 2 - Math.cos(a) * 128];
      const c = px[Math.floor(y) * disc.size + Math.floor(x)];
      seen.set(c, (seen.get(c) ?? 0) + 1);
    }
    const bands = [0x4c4c72, 0x3c80de, 0x3fb06a, 0xffc94a].map(
      (c) => seen.get((0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16)) >>> 0) ?? 0,
    );
    const all = bands.reduce((a, b) => a + b, 0);
    bands.forEach((n, k) => {
      expect(Math.abs(n / all - t[k].chance)).toBeLessThan(0.012);
    });
  }
});
