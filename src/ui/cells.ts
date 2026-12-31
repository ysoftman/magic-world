import type Phaser from "phaser";
import { GameState } from "../gameState";
import { ART_PX, readableCanvas } from "../pixelart";

// The pieces the title's, the ending's and the scene change's effects are made
// of (titleFx.ts, logoFx.ts, endingFx.ts, sceneWipe.ts): small canvases drawn
// a cell at a time, one atlas of shapes, and a fixed pool of sparks. No sheet
// is baked and no canvas is larger than the thing it moves, so a title that is
// baking the battle's sheets (fx.ts warmBattleFx) has nothing to wait for.

/** The OS's reduced motion: what repeats holds still or is left out. */
export const holdsStill = (): boolean => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** How strong a light that comes and goes may be: 1, or a third of it with FLASHES off or under reduced motion. */
export const lightK = (): number => (GameState.flashes && !holdsStill() ? 1 : 0.35);

/** A cell as the canvas holds it (ABGR), `a` 0..1. */
export const cellOf = (rgb: number, a = 1): number =>
  ((Math.round(Math.max(0, Math.min(1, a)) * 255) << 24) | ((rgb & 255) << 16) | (rgb & 0xff00) | ((rgb >> 16) & 255)) >>> 0;

/** `a` to `b` by `t` 0..1, a channel at a time. */
export function mix(a: number, b: number, t: number): number {
  const c = (s: number): number => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return (c(16) << 16) | (c(8) << 8) | c(0);
}

export interface Cells {
  /** row by row, cellOf() values; cleared by the caller */
  readonly px: Uint32Array;
  readonly image: Phaser.GameObjects.Image;
  /** puts `px` on the screen */
  show(): void;
}

/** A canvas of `cols` x `rows` cells at (x, y), its top left. Goes with the scene, texture and all. */
export function addCells(
  scene: Phaser.Scene,
  key: string,
  at: { x: number; y: number; cols: number; rows: number; cell?: number; depth?: number },
): Cells {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const canvas = readableCanvas(at.cols, at.rows);
  const ctx = canvas.getContext("2d");
  const texture = scene.textures.addCanvas(key, canvas);
  const img = ctx?.createImageData(at.cols, at.rows) ?? new ImageData(at.cols, at.rows);
  const image = scene.add
    .image(at.x, at.y, key)
    .setOrigin(0)
    .setScale(at.cell ?? ART_PX)
    .setDepth(at.depth ?? 0)
    .setScrollFactor(0);
  scene.events.once("shutdown", () => {
    image.destroy();
    scene.textures.remove(key);
  });
  return {
    px: new Uint32Array(img.data.buffer),
    image,
    show: () => {
      ctx?.putImageData(img, 0, 0);
      texture?.refresh();
    },
  };
}

// The atlas: every shape the effects move about, white where it is tinted.
// Baked once a game (a millisecond) and kept.
export const SHAPES = "fx-shapes";
// a stepped round light, this many texels across
export const GLOW = 64;
// four-pointed stars, their arms this long
const GLINT_ARMS = [0, 1, 2, 3, 5];
const GLINT = 11;

/** A glint's frame at `k` 0..1 of its brightest. */
export const glintFrame = (k: number): string => `glint${Math.max(0, Math.min(GLINT_ARMS.length - 1, Math.floor(k * GLINT_ARMS.length)))}`;

/** Makes the atlas if it is not there: the shapes below, and any the caller draws (`more`, its own key). */
export function bakeShapes(scene: Phaser.Scene): void {
  if (scene.textures.exists(SHAPES)) return;
  const canvas = readableCanvas(GLOW + 2 + (GLINT + 1) * GLINT_ARMS.length, GLOW);
  const ctx = canvas.getContext("2d");
  const texture = scene.textures.addCanvas(SHAPES, canvas);
  if (!ctx || !texture) return;
  const img = ctx.createImageData(canvas.width, canvas.height);
  const px = new Uint32Array(img.data.buffer);
  const put = (x: number, y: number, a: number): void => {
    px[y * canvas.width + x] = cellOf(0xffffff, a);
  };
  const c = (GLOW - 1) / 2;
  for (let y = 0; y < GLOW; y++)
    for (let x = 0; x < GLOW; x++) {
      const r = Math.hypot(x - c, y - c) / (GLOW / 2);
      // in twelve steps, as the picture's own halos are
      if (r < 1) put(x, y, Math.ceil((1 - r) ** 2 * 12) / 12);
    }
  texture.add("glow", 0, 0, 0, GLOW, GLOW);
  GLINT_ARMS.forEach((arm, i) => {
    const x0 = GLOW + 1 + i * (GLINT + 1);
    const m = (GLINT - 1) / 2;
    for (let d = -arm; d <= arm; d++) {
      const a = 1 - Math.abs(d) / (arm + 1);
      put(x0 + m + d, m, a);
      put(x0 + m, m + d, a);
    }
    texture.add(`glint${i}`, 0, x0, 0, GLINT, GLINT);
  });
  // one white texel, with white round it so no edge of it blends into nothing
  for (let y = GLINT + 1; y < GLINT + 4; y++) for (let x = GLOW + 1; x < GLOW + 4; x++) put(x, y, 1);
  texture.add("px", 0, GLOW + 2, GLINT + 2, 1, 1);
  ctx.putImageData(img, 0, 0);
  texture.refresh();
}

export interface Spark {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  /** px/s², down */
  gravity?: number;
  ms: number;
  color: number;
  /** its side in px */
  size?: number;
  alpha?: number;
  /** drawn to this point as it goes, there as it goes out */
  to?: { x: number; y: number };
}

/**
 * Up to `max` square sparks at a time, flown by `tick`; one asked for when all
 * are out is dropped. Made with the scene and gone with it.
 */
export class Sparks {
  private readonly idle: Phaser.GameObjects.Image[];
  private readonly out: Array<{ image: Phaser.GameObjects.Image; s: Spark; age: number }> = [];

  constructor(scene: Phaser.Scene, max: number, depth = 0) {
    bakeShapes(scene);
    this.idle = Array.from({ length: max }, () =>
      scene.add.image(0, 0, SHAPES, "px").setDepth(depth).setScrollFactor(0).setBlendMode("ADD").setVisible(false),
    );
  }

  fly(s: Spark): void {
    const image = this.idle.pop();
    if (!image) return;
    image
      .setPosition(s.x, s.y)
      .setTint(s.color)
      .setScale(s.size ?? ART_PX)
      .setAlpha(s.alpha ?? 1)
      .setVisible(true);
    this.out.push({ image, s, age: 0 });
  }

  tick(ms: number): void {
    for (let i = this.out.length - 1; i >= 0; i--) {
      const o = this.out[i];
      o.age += ms;
      const u = o.age / o.s.ms;
      if (u >= 1) {
        this.idle.push(o.image.setVisible(false));
        this.out[i] = this.out[this.out.length - 1];
        this.out.pop();
        continue;
      }
      const t = o.age / 1000;
      let x = o.s.x + (o.s.vx ?? 0) * t;
      let y = o.s.y + (o.s.vy ?? 0) * t + ((o.s.gravity ?? 0) * t * t) / 2;
      if (o.s.to) {
        const k = u * u * u;
        x += (o.s.to.x - x) * k;
        y += (o.s.to.y - y) * k;
      }
      // on the art's grid, as everything round it is
      o.image
        .setPosition(Math.round(x / ART_PX) * ART_PX, Math.round(y / ART_PX) * ART_PX)
        .setAlpha((o.s.alpha ?? 1) * Math.min(1, (1 - u) * 2));
    }
  }
}
