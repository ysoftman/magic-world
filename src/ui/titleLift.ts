import type Phaser from "phaser";
import { GAME_WIDTH } from "../config";
import { warmWork } from "../fx";
import { ART_PX, readableCanvas, texelsOf } from "../pixelart";

// The things in the title's picture that come loose of it: the big cloud and
// the rocks under the island are lifted off, the sky drawn in behind them, and
// moved as they are, every pixel the picture's own. The cutting takes 25ms, so
// it is done a piece a frame in the title's own queue, ahead of the battle's
// sheets (fx.ts warmWork), and each thing starts from where the picture has it.

// The picture's own big cloud, lifted off its sky (CLOUD, its box: the cloud
// runs off the top of the screen; another cloud stands in its corner from row
// `low` down, right of `near`) and let drift: a slow swing of SWING px to
// the left and back in five minutes, as further right it would lie behind the
// version. Its near end again, smaller, goes right round the screen and over
// the moon (PUFF, a box within the first), lower than the version's lines.
const CLOUD = { x: 520, y: 0, w: 622, h: 124, low: 86, near: 552 };
const SWING = { px: 170, ms: 300000 };
const PUFF = { x: 14, y: 28, w: 236, h: 96 };
const PUFF_Y = 60;
const PUFF_FROM = 236;
const PUFF_V = 8;
const PUFF_IN_MS = 4000;
const CLOUD_KEY = "title-cloud";

// the loose rocks: each one's box in the picture, with sky all round it
const ROCKS = [
  { x: 118, y: 342, w: 26, h: 32 },
  { x: 108, y: 374, w: 22, h: 22 },
  { x: 239, y: 388, w: 26, h: 34 },
  { x: 324, y: 328, w: 18, h: 22 },
];
const ROCK_BOB_PX = 4;
const rockKey = (i: number): string => `title-rock-${i}`;

const snap = (v: number): number => Math.round(v / ART_PX) * ART_PX;

type Loose = (ms: number) => void;

/** Cuts them loose; what comes back moves them, once they are. `behind` makes what the clouds are to pass over. */
export function loosen(scene: Phaser.Scene, picture: HTMLImageElement, behind: () => void): Loose {
  const blank = (x: number, y: number): Phaser.GameObjects.Image => scene.add.image(x, y, "__DEFAULT").setOrigin(0).setVisible(false);
  const sky = blank(CLOUD.x, CLOUD.y);
  behind();
  const cloud = blank(CLOUD.x, CLOUD.y);
  const puff = blank(PUFF_FROM, PUFF_Y);
  const rocks = ROCKS.map((r) => ({ box: r, sky: blank(r.x, r.y), rock: blank(r.x, r.y) }));
  let t = -1;
  const hang = (): void => {
    t = 0;
    if (scene.textures.exists(CLOUD_KEY)) {
      sky.setTexture(CLOUD_KEY, "sky").setVisible(true);
      cloud.setTexture(CLOUD_KEY, "cloud").setVisible(true);
      puff.setTexture(CLOUD_KEY, "puff").setVisible(true).setAlpha(0);
    }
    for (const [i, r] of rocks.entries()) {
      if (!scene.textures.exists(rockKey(i))) continue;
      r.sky.setTexture(rockKey(i), "sky").setVisible(true);
      r.rock.setTexture(rockKey(i), "rock").setVisible(true);
    }
  };
  // a few frames on: the first makes the scene, and one after it dresses the logo
  scene.time.delayedCall(60, () => warmWork(scene, cutOut(scene, picture), hang, true));
  let x = PUFF_FROM;
  return (ms) => {
    if (t < 0) return;
    t += ms;
    cloud.setX(Math.round(CLOUD.x - (SWING.px * (1 - Math.cos((t / SWING.ms) * Math.PI * 2))) / 2));
    x -= (PUFF_V * ms) / 1000;
    if (x < -PUFF.w) x = GAME_WIDTH;
    puff.setX(Math.round(x)).setAlpha(0.95 * Math.min(1, t / PUFF_IN_MS));
    // each at its own pace, up from where it hung
    for (const [i, r] of rocks.entries()) r.rock.setY(r.box.y - Math.round((ROCK_BOB_PX * (1 - Math.cos(t / (760 + i * 210)))) / 2));
  };
}

// The textures, kept for the game: a frame each for what was lifted and for the sky it left
function* cutOut(scene: Phaser.Scene, picture: HTMLImageElement): Generator<void> {
  if (!scene.textures.exists(CLOUD_KEY)) {
    // the first read of the picture is most of a frame's budget by itself
    const data = texelsOf(picture, CLOUD.x, CLOUD.y, CLOUD.w, CLOUD.h);
    yield;
    if (data) {
      const lifted = yield* liftOff(data, CLOUD.w, CLOUD.h, 17, 4, 8, (y) => (y < CLOUD.low ? CLOUD.w : CLOUD.near));
      yield;
      const texture = scene.textures.addCanvas(CLOUD_KEY, roundEnd(lifted));
      texture?.add("sky", 0, 0, 0, CLOUD.w, CLOUD.h);
      texture?.add("cloud", 0, 0, CLOUD.h, CLOUD.w, CLOUD.h);
      texture?.add("puff", 0, 0, CLOUD.h * 2, PUFF.w, PUFF.h);
      yield;
    }
  }
  for (const [i, r] of ROCKS.entries()) {
    if (scene.textures.exists(rockKey(i))) continue;
    const data = texelsOf(picture, r.x, r.y, r.w, r.h);
    if (!data) continue;
    const texture = scene.textures.addCanvas(rockKey(i), yield* liftOff(data, r.w, r.h, 40, 2));
    texture?.add("sky", 0, 0, 0, r.w, r.h);
    texture?.add("rock", 0, 0, r.h, r.w, r.h);
    yield;
  }
}

// The cloud's canvas (liftOff's, the sky over the cloud) with the puff added
// under both: the cloud's near end, its cut side rounded into three heads
function roundEnd(from: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = readableCanvas(CLOUD.w, CLOUD.h * 2 + PUFF.h);
  const ctx = canvas.getContext("2d");
  if (!ctx) return from;
  ctx.drawImage(from, 0, 0);
  const img = from.getContext("2d")?.getImageData(PUFF.x, CLOUD.h + PUFF.y, PUFF.w, PUFF.h);
  if (!img) return canvas;
  const heads = [
    { x: PUFF.w - 62, y: 26, r: 24 },
    { x: PUFF.w - 40, y: 52, r: 26 },
    { x: PUFF.w - 30, y: 76, r: 20 },
  ];
  for (let y = 0; y < PUFF.h; y++)
    for (let x = PUFF.w - 62; x < PUFF.w; x++) {
      const [u, v] = [snap(x), snap(y)];
      if (!heads.some((h) => Math.hypot((u - h.x) / 1.3, v - h.y) < h.r) && (u > heads[2].x || v < 56))
        img.data[(y * PUFF.w + x) * 4 + 3] = 0;
    }
  ctx.putImageData(img, 0, CLOUD.h * 2);
  return canvas;
}

// Two pictures, one over the other: the box's sky with the thing in it gone
// (only where it was), and the thing. What it is made of is every pixel unlike
// the sky by more than `unlike` (its three channels summed), the sky taken to
// run straight across from one edge of a row to the other, and all that lies
// between two such in a column: a rock is as violet as the dusk in places.
// `soft`: how far round it the picture's blurred edge goes with it, in px;
// `foot`: its foot is the lowest of this many columns either side, for a cloud
// whose foot all but fades into the sky; `end`: where a row of the box ends.
function* liftOff(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  unlike: number,
  soft: number,
  foot = 0,
  end: (y: number) => number = () => w,
): Generator<void, HTMLCanvasElement> {
  const canvas = readableCanvas(w, h * 2);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const img = ctx.createImageData(w, h * 2);
  const out = img.data;
  const thing = new Uint8Array(w * h);
  // the sky at each row's right end; the left end's again where something else stands there
  const right = new Uint8Array(h * 3);
  for (let y = 0; y < h; y++) {
    const [a, b] = [y * w * 4, (y * w + end(y) - 1) * 4];
    const off = Math.abs(data[a] - data[b]) + Math.abs(data[a + 1] - data[b + 1]) + Math.abs(data[a + 2] - data[b + 2]);
    for (let c = 0; c < 3; c++) right[y * 3 + c] = data[(off > unlike ? a : b) + c];
  }
  const skyAt = (x: number, y: number, c: number): number => {
    const a = data[y * w * 4 + c];
    return a + ((right[y * 3 + c] - a) * x) / (end(y) - 1);
  };
  const tops = new Int16Array(w).fill(-1);
  const feet = new Int16Array(w).fill(-1);
  for (let x = 0; x < w; x++) {
    if (x % 200 === 199) yield;
    let first = -1;
    let last = -1;
    for (let y = 0; y < h && x < end(y); y++) {
      const i = (y * w + x) * 4;
      const off = Math.abs(data[i] - skyAt(x, y, 0)) + Math.abs(data[i + 1] - skyAt(x, y, 1)) + Math.abs(data[i + 2] - skyAt(x, y, 2));
      if (off <= unlike) continue;
      if (first < 0) first = y;
      last = y;
    }
    // a speck of the sky's own grain is no thing
    if (last - first > 3) [tops[x], feet[x]] = [first, last];
  }
  for (let x = 0; x < w; x++) {
    if (tops[x] < 0) continue;
    const last = Math.max(...feet.subarray(Math.max(0, x - foot), x + foot + 1));
    for (let y = tops[x]; y <= last && x < end(y); y++) thing[y * w + x] = 1;
  }
  yield;
  const near = grown(thing, w, h, soft);
  yield;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (near[i]) {
        for (let c = 0; c < 3; c++) out[i * 4 + c] = skyAt(x, y, c);
        out[i * 4 + 3] = 255;
      }
      if (thing[i]) {
        for (let c = 0; c < 4; c++) out[(w * h + i) * 4 + c] = data[i * 4 + c];
      }
    }
  yield;
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// `mask` with every pixel within `by` of it, square: along the rows, then down the columns
function grown(mask: Uint8Array, w: number, h: number, by: number): Uint8Array {
  const run = (from: Uint8Array, to: Uint8Array, lines: number, length: number, line: number, along: number): Uint8Array => {
    for (let l = 0; l < lines; l++)
      // how far back the last one was, `by` ahead of the pixel being set
      for (let i = 0, since = 2 * by + 1; i < length + by; i++) {
        since = i < length && from[l * line + i * along] ? 0 : since + 1;
        if (i >= by && since <= 2 * by) to[l * line + (i - by) * along] = 1;
      }
    return to;
  };
  return run(run(mask, new Uint8Array(w * h), h, w, w, 1), new Uint8Array(w * h), w, h, 1, w);
}
