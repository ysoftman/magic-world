import type Phaser from "phaser";
import { readableCanvas, texelsOf } from "../pixelart";
import { landmarkMarks, type MarkOffset } from "../sceneryLandmarks";

// The parts of the town's buildings that move, cut out of their own drawings
// (sceneryLandmarks.ts) and drawn again a frame at a time, so a banner that
// sways is the banner that hung there: the ARENA's two, the tent's pennant and
// wheel, the edge of the SHOP's awning. And their windows and lanterns put
// out: the drawings have every one lit, noon or midnight (paneOf).
//
// Boxes are px of the 128px drawing. A building on its grid (the drawing not
// loaded) has no moving part; its windows are found by their colour either way.

const BOX = 128;
type Texels = Uint8ClampedArray;

function texelsOfKey(scene: Phaser.Scene, key: string): Texels | null {
  if (!scene.textures.exists(key)) return null;
  const image = scene.textures.get(key).getSourceImage() as HTMLCanvasElement | HTMLImageElement;
  return image.width === BOX && image.height === BOX ? texelsOf(image, 0, 0, BOX, BOX) : null;
}

/** One picture of a part: RGBA texels, `w` across. */
interface Picture {
  w: number;
  h: number;
  px: Texels;
}
const picture = (w: number, h: number): Picture => ({ w, h, px: new Uint8ClampedArray(w * h * 4) });
/** Copies the texel at (sx, sy) of the drawing to (x, y) of a picture, `lit` times as bright. */
function copy(from: Texels, sx: number, sy: number, to: Picture, x: number, y: number, lit = 1): void {
  if (x < 0 || y < 0 || x >= to.w || y >= to.h || sx < 0 || sy < 0 || sx >= BOX || sy >= BOX) return;
  const [s, d] = [(sy * BOX + sx) * 4, (y * to.w + x) * 4];
  for (let i = 0; i < 3; i++) to.px[d + i] = from[s + i] * lit;
  to.px[d + 3] = from[s + 3];
}

// `pictures`, all of one size, as the frames 0.. of a texture `key`
function bake(scene: Phaser.Scene, key: string, pictures: readonly Picture[]): void {
  const { w, h } = pictures[0];
  const canvas = readableCanvas(w * pictures.length, h);
  const ctx = canvas.getContext("2d");
  for (const [i, p] of pictures.entries()) ctx?.putImageData(new ImageData(p.px as Uint8ClampedArray<ArrayBuffer>, w, h), i * w, 0);
  const texture = scene.textures.addCanvas(key, canvas);
  for (const i of pictures.keys()) texture?.add(i, 0, i * w, 0, w, h);
}

// The ARENA's banners: gold cloth with a red lozenge, from their rods down.
// `x0`..`x1` holds each with room to sway; under SPLIT it is two tails.
const BANNERS = [
  { x0: 5, x1: 34 },
  { x0: 95, x1: 124 },
] as const;
const [BANNER_TOP, BANNER_FOOT, SPLIT] = [35, 88, 78];
const isBanner = (px: Texels, x: number, y: number): boolean => {
  const i = (y * BOX + x) * 4;
  const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
  return (r > 196 && g > 122 && b < 150) || (r > 140 && g < 84 && b < 90);
};
// a banner's cloth, row by row: the gaps in it (the lozenge's dark rim) filled above the split
function clothOf(px: Texels, x0: number, x1: number): boolean[][] {
  const rows: boolean[][] = [];
  for (let y = BANNER_TOP; y < BANNER_FOOT; y++) {
    const row = Array.from({ length: x1 - x0 }, (_, i) => isBanner(px, x0 + i, y));
    const [first, last] = [row.indexOf(true), row.lastIndexOf(true)];
    rows.push(y < SPLIT ? row.map((_, i) => first >= 0 && i >= first && i <= last) : row);
  }
  return rows;
}

// The tent's pennant, right of its pole; it alone hangs over nothing.
const PENNANT = { x0: 65, x1: 86, y0: 3, y1: 17 } as const;

// The tent's wheel: its hub, and the radius inside its rim. Four gold wedges
// and four red, so a quarter turn brings it round.
const WHEEL = { x: 96.2, y: 97.2, r: 14.4 } as const;
export const WHEEL_FRAMES = 9;
// The lower edge of the SHOP's awning, its scallops.
const AWNING = { x0: 4, x1: 124, y0: 42, y1: 55 } as const;

const TURN = Math.PI * 2;
export const SWAY_FRAMES = 8;

/** A part up on its building: the texture its frames are in, and where its middle is from the building's. */
export interface Part {
  kind: "banner" | "pennant" | "wheel" | "awning";
  texture: string;
  frames: number;
  dx: number;
  dy: number;
}

type Builder = (px: Texels) => Array<{ kind: Part["kind"]; x0: number; y0: number; pictures: Picture[] }>;
const BUILDERS: Readonly<Record<string, Builder>> = {
  "gate-arena": (px) =>
    BANNERS.map(({ x0, x1 }) => {
      const cloth = clothOf(px, x0, x1);
      const pictures = Array.from({ length: SWAY_FRAMES }, (_, f) => {
        const p = picture(x1 - x0, BANNER_FOOT - BANNER_TOP);
        const at = (f / SWAY_FRAMES) * TURN;
        for (const [y, row] of cloth.entries()) {
          // held at the rod, freer the further down, the sway running down it
          const t = y / cloth.length;
          const shift = Math.round(2.6 * t ** 1.3 * Math.sin(at - t * 2.4));
          for (const [x, on] of row.entries())
            if (on) copy(px, x0 + x, BANNER_TOP + y, p, x + shift, y, 1 + 0.16 * Math.sqrt(t) * Math.sin(at - t * 5 + x * 0.16));
        }
        return p;
      });
      return { kind: "banner" as const, x0, y0: BANNER_TOP, pictures };
    }),
  "tent-gambler": (px) => {
    const { x0, x1, y0, y1 } = PENNANT;
    const room = 3;
    const flag = Array.from({ length: SWAY_FRAMES }, (_, f) => {
      const p = picture(x1 - x0, y1 - y0 + room * 2);
      const at = (f / SWAY_FRAMES) * TURN;
      for (let x = x0; x < x1; x++) {
        const t = (x - x0) / (x1 - x0);
        const lift = Math.round(2.6 * t * Math.sin(at - t * 4.2));
        for (let y = y0; y < y1; y++)
          if (px[(y * BOX + x) * 4 + 3] > 60) copy(px, x, y, p, x - x0, y - y0 + room + lift, 1 + 0.18 * t * Math.sin(at - t * 4.2 + 1));
      }
      return p;
    });
    const n = Math.ceil(WHEEL.r) * 2 + 1;
    const [left, top] = [Math.round(WHEEL.x) - (n - 1) / 2, Math.round(WHEEL.y) - (n - 1) / 2];
    const wheel = Array.from({ length: WHEEL_FRAMES }, (_, f) => {
      const p = picture(n, n);
      const a = -(f / WHEEL_FRAMES) * (Math.PI / 2);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const [dx, dy] = [left + x - WHEEL.x, top + y - WHEEL.y];
          if (Math.hypot(dx, dy) > WHEEL.r) continue;
          const [sx, sy] = [WHEEL.x + dx * Math.cos(a) - dy * Math.sin(a), WHEEL.y + dx * Math.sin(a) + dy * Math.cos(a)];
          copy(px, Math.round(sx), Math.round(sy), p, x, y);
        }
      return p;
    });
    return [
      { kind: "pennant", x0, y0: y0 - room, pictures: flag },
      { kind: "wheel", x0: left, y0: top, pictures: wheel },
    ];
  },
  "stall-shop": (px) => {
    const { x0, x1, y0, y1 } = AWNING;
    const pictures = Array.from({ length: SWAY_FRAMES }, (_, f) => {
      const p = picture(x1 - x0, y1 - y0);
      for (let x = x0; x < x1; x++) {
        const drop = Math.round(1.3 * Math.sin((f / SWAY_FRAMES) * TURN - x * 0.12));
        for (let y = y0; y < y1; y++) copy(px, x, y === y0 ? y : y - drop, p, x - x0, y - y0);
      }
      return p;
    });
    return [{ kind: "awning", x0, y0, pictures }];
  },
};

// what of a building's drawing is taken off it, to be drawn as a part over it
const BARE: Readonly<Record<string, (px: Texels) => void>> = {
  // the logs the banners hang on, carried on behind them in their own shade
  "gate-arena": (px) => {
    const src = px.slice();
    for (const { x0, x1 } of BANNERS) {
      const cloth = clothOf(src, x0, x1);
      const left = Math.min(...cloth.map((row) => row.indexOf(true)).filter((i) => i >= 0));
      for (const [y, row] of cloth.entries())
        for (const [x, on] of row.entries()) {
          if (!on) continue;
          const from = ((BANNER_TOP + y) * BOX + x0 + ((x - left) % Math.max(1, left - 1))) * 4;
          const to = ((BANNER_TOP + y) * BOX + x0 + x) * 4;
          for (let i = 0; i < 3; i++) px[to + i] = src[from + i] * 0.62;
        }
    }
  },
  "tent-gambler": (px) => {
    const { x0, x1, y0, y1 } = PENNANT;
    for (let y = y0; y < y1; y++) px.fill(0, (y * BOX + x0) * 4, (y * BOX + x1) * 4);
  },
};

const summerKey = (key: string): string => key.replace(/-(winter|autumn)$/, "");
const isDrawn = (key: string): boolean => landmarkMarks(summerKey(key)) !== null;

/** The texture to stand a building up in: its own, or one with the parts that move off it (partsOf draws them). */
export function stillTexture(scene: Phaser.Scene, key: string): string {
  const strip = BARE[summerKey(key)];
  if (!strip || !isDrawn(key)) return key;
  const bare = `${key}@still`;
  if (scene.textures.exists(bare)) return bare;
  const px = texelsOfKey(scene, key)?.slice();
  if (!px) return key;
  strip(px);
  const canvas = readableCanvas(BOX, BOX);
  canvas.getContext("2d")?.putImageData(new ImageData(px as Uint8ClampedArray<ArrayBuffer>, BOX, BOX), 0, 0);
  scene.textures.addCanvas(bare, canvas);
  return bare;
}

const known = new Map<string, Part[]>();
/** The moving parts of the building drawn as `key` ("-winter" and "-autumn" for its other looks), their frames baked the first time. */
export function partsOf(scene: Phaser.Scene, key: string): readonly Part[] {
  const had = known.get(key);
  if (had) return had;
  const build = BUILDERS[summerKey(key)] ?? (() => []);
  const px = isDrawn(key) ? texelsOfKey(scene, key) : null;
  const parts = (px ? build(px) : []).map(({ kind, x0, y0, pictures }, i): Part => {
    const texture = `${key}@${kind}-${i}`;
    bake(scene, texture, pictures);
    const { w, h } = pictures[0];
    return { kind, texture, frames: pictures.length, dx: x0 + w / 2 - BOX / 2, dy: y0 + h / 2 - BOX / 2 };
  });
  known.set(key, parts);
  return parts;
}

// Lit glass by its colour: gold to white, never the red of a roof or the
// white of snow. Found from the lamp's mark out, stepping over the bars of a
// window (GAP) but not the frame round it.
const isLit = (px: Texels, x: number, y: number): boolean => {
  const i = (y * BOX + x) * 4;
  return px[i + 3] > 200 && px[i] >= 186 && px[i + 1] >= 118 && px[i] - px[i + 2] >= 46;
};
const [REACH, GAP] = [20, 4];
// Unlit glass, dark to light: a window's is the evening blue of the houses'
// slate, a lantern's grey
const GLASS = { window: [0x1b2236, 0x263250, 0x34456b, 0x4c648f], lantern: [0x23222c, 0x3a3a48, 0x565868, 0x7c8092] } as const;

/**
 * A building's window or lantern put out: a texture of its panes alone, dark,
 * to lay over the drawing (REACH px round its mark), or null where no lit
 * glass is there.
 */
export function paneOf(scene: Phaser.Scene, key: string, at: MarkOffset, kind: "window" | "lantern"): string | null {
  const texture = `${key}@out-${at.dx},${at.dy}`;
  let pane = panes.get(texture);
  if (pane === undefined) {
    pane = putOut(scene, key, at, kind, texture);
    panes.set(texture, pane);
  }
  return pane;
}
const panes = new Map<string, string | null>();

function putOut(scene: Phaser.Scene, key: string, at: MarkOffset, kind: "window" | "lantern", texture: string): string | null {
  const px = texelsOfKey(scene, key);
  if (!px) return null;
  const [mx, my] = [BOX / 2 + at.dx, BOX / 2 + at.dy];
  const n = REACH * 2 + 1;
  const seen = new Uint8Array(n * n);
  const queue: Array<[number, number]> = [];
  const take = (x: number, y: number): void => {
    const [i, j] = [x - mx + REACH, y - my + REACH];
    if (i < 0 || j < 0 || i >= n || j >= n || x < 0 || y < 0 || x >= BOX || y >= BOX) return;
    if (seen[j * n + i] || !isLit(px, x, y)) return;
    seen[j * n + i] = 1;
    queue.push([x, y]);
  };
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) take(mx + x, my + y);
  for (let q = 0; q < queue.length; q++) {
    const [x, y] = queue[q];
    for (let d = 1; d <= GAP; d++)
      for (const [dx, dy] of [
        [d, 0],
        [-d, 0],
        [0, d],
        [0, -d],
      ])
        take(x + dx, y + dy);
  }
  if (queue.length < 12) return null;
  const p = picture(n, n);
  const top = Math.min(...queue.map(([, y]) => y));
  for (const [x, y] of queue) {
    const s = (y * BOX + x) * 4;
    const luma = px[s] * 0.299 + px[s + 1] * 0.587 + px[s + 2] * 0.114;
    // the drawing's own steps of light, and the sky across it aslant
    const sheen = kind === "window" && (x - mx + (y - top) + 40) % 13 < 3 ? 1 : 0;
    const tone = GLASS[kind][Math.min(3, (luma > 224 ? 2 : luma > 176 ? 1 : 0) + sheen)];
    const d = ((y - my + REACH) * n + x - mx + REACH) * 4;
    p.px.set([tone >> 16, (tone >> 8) & 255, tone & 255, 255], d);
  }
  bake(scene, texture, [p]);
  return texture;
}

// A chimney: a flat top of CHIMNEY_W px that stands over what is either side of it
const CHIMNEY_W = [8, 28];
/**
 * Where smoke leaves a building's drawing, from its middle, or null for one
 * with no chimney: read off its outline, so a house drawn anew needs no mark.
 */
export function chimneyOf(scene: Phaser.Scene, key: string): MarkOffset | null {
  const px = texelsOfKey(scene, key);
  if (!px) return null;
  const top = Array.from({ length: BOX }, (_, x) => {
    for (let y = 0; y < BOX; y++) if (px[(y * BOX + x) * 4 + 3] > 200) return y;
    return BOX;
  });
  let best: { x: number; y: number } | null = null;
  for (let x = 1; x < BOX; x++) {
    // a wall going up...
    if (top[x - 1] - top[x] < 5) continue;
    let end = x;
    while (end + 1 < BOX && Math.abs(top[end + 1] - top[x]) <= 3) end++;
    const w = end - x + 1;
    // ...and down again on the far side
    if (w < CHIMNEY_W[0] || w > CHIMNEY_W[1] || (top[end + 1] ?? BOX) - top[end] < 5) continue;
    const y = Math.min(...top.slice(x, end + 1));
    if (!best || y < best.y) best = { x: (x + end + 1) / 2, y };
  }
  return best && { dx: Math.round(best.x - BOX / 2), dy: best.y - BOX / 2 };
}
