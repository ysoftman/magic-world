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

// a scene whose one loaded sheet is the hero's first at the maps' size, no two of its pixels alike
function sceneWithHeroField() {
  const { cell, cols, frames } = packed.heroField;
  const sheet = new FakeCanvas();
  sheet.width = cols * cell[0];
  sheet.height = Math.ceil(frames.length / cols) * cell[1];
  for (let y = 0; y < sheet.height; y++) for (let x = 0; x < sheet.width; x++) sheet.set(x, y, 1 + y * sheet.width + x);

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

describe("the map hero's side frames", () => {
  const own = Object.getOwnPropertyDescriptor(globalThis, "document");
  beforeAll(() => {
    Object.defineProperty(globalThis, "document", { value: { createElement: () => new FakeCanvas() }, configurable: true });
  });
  afterAll(() => {
    if (own) Object.defineProperty(globalThis, "document", own);
    else Reflect.deleteProperty(globalThis, "document");
  });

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
