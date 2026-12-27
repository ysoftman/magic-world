import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type Phaser from "phaser";
import packed from "../../../src/assets/sheets/sheets.json";
import { bakeHeroSheets, fieldHeroIdle, fieldHeroWalk, sourceKey } from "../../../src/sheets";

// As much of a canvas as the hero's bake uses: a number a pixel, and one 2d
// context for good, as a browser's, so a transform left on it is still there
// when the texture made of the canvas is drawn over.
class FakeContext {
  #at = { sx: 1, sy: 1, x: 0, y: 0 };
  readonly #saved: { sx: number; sy: number; x: number; y: number }[] = [];
  readonly #canvas: FakeCanvas;

  constructor(canvas: FakeCanvas) {
    this.#canvas = canvas;
  }
  save(): void {
    this.#saved.push({ ...this.#at });
  }
  restore(): void {
    this.#at = this.#saved.pop() ?? this.#at;
  }
  translate(x: number, y: number): void {
    this.#at.x += this.#at.sx * x;
    this.#at.y += this.#at.sy * y;
  }
  // mirrors only: 1 or -1
  scale(sx: number, sy: number): void {
    this.#at.sx *= sx;
    this.#at.sy *= sy;
  }
  clearRect(x: number, y: number, w: number, h: number): void {
    this.#paint(x, y, w, h, () => 0);
  }
  // (image, dx, dy) or (image, sx, sy, sw, sh, dx, dy, dw, dh), at its own size
  drawImage(image: FakeCanvas, ...at: number[]): void {
    const [sx, sy, w, h, dx, dy] = at.length === 2 ? [0, 0, image.width, image.height, ...at] : at;
    this.#paint(dx, dy, w, h, (i, j) => image.pixel(sx + i, sy + j));
  }
  // the alpha alone: solid where a pixel has a number
  getImageData(x: number, y: number, w: number, h: number): { data: Uint8ClampedArray } {
    const data = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) data[i * 4 + 3] = this.#canvas.pixel(x + (i % w), y + Math.floor(i / w)) ? 255 : 0;
    return { data };
  }
  #paint(x: number, y: number, w: number, h: number, of: (i: number, j: number) => number): void {
    const { sx, sy, x: ox, y: oy } = this.#at;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        // a mirrored pixel spans the column (row) before its corner
        const px = ox + (sx < 0 ? -(x + i) - 1 : x + i);
        const py = oy + (sy < 0 ? -(y + j) - 1 : y + j);
        this.#canvas.set(px, py, of(i, j));
      }
    }
  }
}

class FakeCanvas {
  width = 0;
  height = 0;
  readonly #pixels: number[] = [];
  readonly #context = new FakeContext(this);

  getContext(): FakeContext {
    return this.#context;
  }
  pixel(x: number, y: number): number {
    return this.#pixels[y * this.width + x] ?? 0;
  }
  set(x: number, y: number, value: number): void {
    if (x >= 0 && x < this.width && y >= 0 && y < this.height) this.#pixels[y * this.width + x] = value;
  }
}

function fakeTexture(canvas: FakeCanvas) {
  const { width, height } = canvas;
  return { width, height, canvas, context: canvas.getContext(), refresh: () => {}, getSourceImage: () => canvas };
}

// a scene whose one loaded sheet is the hero's first at the maps' size, no
// two of its pixels alike, those `solid` has at (x, y) of a frame's cell
function sceneWithHeroField(solid: (frame: string, x: number, y: number) => boolean = () => true) {
  const { cell, cols, frames } = packed.heroField;
  const sheet = new FakeCanvas();
  sheet.width = cols * cell[0];
  sheet.height = Math.ceil(frames.length / cols) * cell[1];
  for (let y = 0; y < sheet.height; y++) {
    for (let x = 0; x < sheet.width; x++) {
      const frame = frames[Math.floor(y / cell[1]) * cols + Math.floor(x / cell[0])] ?? "";
      if (solid(frame, x % cell[0], y % cell[1])) sheet.set(x, y, 1 + y * sheet.width + x);
    }
  }

  const made = new Map([[sourceKey("heroField"), fakeTexture(sheet)]]);
  const textures = {
    exists: (key: string) => made.has(key),
    get: (key: string) => made.get(key),
    remove: (key: string) => made.delete(key),
    addCanvas: (key: string, canvas: FakeCanvas) => made.set(key, fakeTexture(canvas)).get(key),
  };
  return { scene: { textures } as unknown as Phaser.Scene, made };
}

const sideKeys = (way: "left" | "right"): string[] => [...fieldHeroWalk(way).frames, fieldHeroIdle(way)];

// the left's textures that are not the right's mirrored
function notMirrored(made: ReadonlyMap<string, { canvas: FakeCanvas }>): string[] {
  const rights = sideKeys("right");
  return sideKeys("left").filter((key, at) => {
    const [left, right] = [made.get(key)?.canvas, made.get(rights[at])?.canvas];
    if (!left || !right || left.width !== right.width || left.height !== right.height) return true;
    for (let y = 0; y < left.height; y++) {
      for (let x = 0; x < left.width; x++) if (left.pixel(x, y) !== right.pixel(right.width - 1 - x, y)) return true;
    }
    return false;
  });
}

// the browser's canvas, for the time of a suite
function withFakeCanvas(): void {
  const names = ["document", "HTMLCanvasElement"] as const;
  const own = names.map((name) => Object.getOwnPropertyDescriptor(globalThis, name));
  beforeAll(() => {
    Object.defineProperty(globalThis, "document", { value: { createElement: () => new FakeCanvas() }, configurable: true });
    Object.defineProperty(globalThis, "HTMLCanvasElement", { value: FakeCanvas, configurable: true });
  });
  afterAll(() => {
    for (const [at, name] of names.entries()) {
      const was = own[at];
      if (was) Object.defineProperty(globalThis, name, was);
      else Reflect.deleteProperty(globalThis, name);
    }
  });
}

describe("the map hero's side frames", () => {
  withFakeCanvas();

  test("the left's are the right's mirrored", () => {
    const { scene, made } = sceneWithHeroField();
    bakeHeroSheets(scene);
    expect(sideKeys("left")).toContain("heroField-left-run0");
    expect(notMirrored(made)).toEqual([]);
  });

  test("and still are baked again over the same textures, as on a new look", () => {
    const { scene, made } = sceneWithHeroField();
    bakeHeroSheets(scene);
    const first = sideKeys("left").map((key) => made.get(key));
    bakeHeroSheets(scene);
    for (const [at, key] of sideKeys("left").entries()) expect(made.get(key) === first[at]).toBe(true);
    expect(notMirrored(made)).toEqual([]);
  });
});

// The first sheet steps with one foot down and in two of its three frames up:
// the second step is the first with the body turned under the head.
describe("the map hero's walks down and up on its first sheet", () => {
  withFakeCanvas();

  for (const way of ["down", "up"] as const) {
    test(`${way}: the second step is the first, its body mirrored under the same head`, () => {
      const { scene, made } = sceneWithHeroField();
      bakeHeroSheets(scene);
      const { frames } = fieldHeroWalk(way);
      expect(frames).toHaveLength(4);
      for (const at of [0, 1]) {
        const [first, second] = [made.get(frames[at])?.canvas, made.get(frames[at + 2])?.canvas];
        if (!first || !second) throw new Error(`${frames[at]} or ${frames[at + 2]} is not baked`);
        const { width, height } = first;
        // rows as the first has them, then rows mirrored, and nothing else
        const same = (y: number): boolean => [...Array(width).keys()].every((x) => second.pixel(x, y) === first.pixel(x, y));
        const turned = (y: number): boolean => [...Array(width).keys()].every((x) => second.pixel(x, y) === first.pixel(width - 1 - x, y));
        const neck = [...Array(height).keys()].findIndex((y) => !same(y));
        expect(neck).toBeGreaterThan(height * 0.4);
        expect(neck).toBeLessThan(height * 0.5);
        expect([...Array(height).keys()].slice(neck).every(turned)).toBe(true);
      }
    });
  }

  test("every frame's head is over the middle, wherever the sheet has it", () => {
    // a figure 20 wide, further left in up0 than in up1
    const left = (frame: string): number => (frame === "up0" ? 22 : 31);
    const { scene, made } = sceneWithHeroField((frame, x, y) => y >= 10 && y < 80 && x >= left(frame) && x < left(frame) + 20);
    bakeHeroSheets(scene);
    for (const key of [...fieldHeroWalk("up").frames, fieldHeroIdle("up")]) {
      const canvas = made.get(key)?.canvas;
      if (!canvas) throw new Error(`${key} is not baked`);
      const solid = [...Array(canvas.width).keys()].filter((x) => canvas.pixel(x, 20));
      expect([solid[0], solid.length]).toEqual([canvas.width / 2 - 10, 20]);
    }
  });
});
