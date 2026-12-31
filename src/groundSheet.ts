import type Phaser from "phaser";
import packed from "./assets/scenery/ground.json";
import groundUrl from "./assets/scenery/ground.png";
import { T_SCORCH, T_TALL, TILE } from "./levels";
import { readableCanvas, texelsOf } from "./pixelart";
import { put } from "./sheets";

// The picture scripts/pack-ground.py packs, and what its two users share: the
// pools (sceneryGround.ts) and the zones' and roads' floors (sceneryFloors.ts).

const CELLS = packed as Readonly<Record<string, { at: number[] }>>;
const SOURCE = "scenery:ground";

export type Grid = readonly (readonly number[])[];

/** A part of the picture, RGBA. */
export interface Texels {
  of: Uint8ClampedArray;
  wide: number;
  tall: number;
}

let parts: Readonly<Record<string, Texels>> | null = null;

/** A part by its name (ground.json); null where the picture did not load. */
export const groundPart = (name: string): Texels | null => parts?.[name] ?? null;

/** Queue the picture on a scene's loader (BootScene preload). */
export function preloadGround(scene: Phaser.Scene): void {
  scene.load.image(SOURCE, groundUrl);
}

/** Take the picture apart, if it loaded (BootScene): all of it or none. What a region wears of it is made when a map first has it. */
export function bakeGround(scene: Phaser.Scene): void {
  if (!scene.textures.exists(SOURCE)) return;
  const image = scene.textures.get(SOURCE).getSourceImage() as HTMLImageElement;
  const read = Object.entries(CELLS).map(([name, { at }]): [string, Texels | null] => {
    const [x, y, wide, tall] = at;
    const of = texelsOf(image, x, y, wide, tall);
    return [name, of && { of, wide, tall }];
  });
  if (read.every(([, part]) => part)) parts = Object.fromEntries(read) as Record<string, Texels>;
  scene.textures.remove(SOURCE);
}

export const rgb = (c: number): [number, number, number] => [c >> 16, (c >> 8) & 255, c & 255];

/** Sets the texel at byte `i` of `out`. */
export function write(out: Uint8ClampedArray, i: number, [r, g, b]: readonly number[], alpha = 255): void {
  out[i] = r;
  out[i + 1] = g;
  out[i + 2] = b;
  out[i + 3] = alpha;
}

/** A texture of `wide` x `tall` texels under `key`, its texels written by `fill`. */
export function painted(scene: Phaser.Scene, key: string, wide: number, tall: number, fill: (out: Uint8ClampedArray) => void): string {
  const canvas = readableCanvas(wide, tall);
  const ctx = canvas.getContext("2d");
  if (!ctx) return key;
  const out = ctx.createImageData(wide, tall);
  fill(out.data);
  ctx.putImageData(out, 0, 0);
  put(scene, key, canvas);
  return key;
}

/** `part` in `ramp`'s five colours, dark to light, or in its own with none: the colour of the texel at byte `i`. */
export function wornIn({ of }: Texels, ramp: readonly number[]): (i: number) => readonly number[] {
  if (ramp.length === 0) return (i) => [of[i], of[i + 1], of[i + 2]];
  const steps = ramp.map(rgb);
  // every lightness's colour, then one look-up a texel
  const colours = Array.from({ length: 256 }, (_, level) => {
    const at = (level / 255) * (steps.length - 1);
    const k = Math.min(steps.length - 2, Math.floor(at));
    return steps[k].map((c, n) => Math.round(c + (steps[k + 1][n] - c) * (at - k)));
  });
  return (i) => colours[of[i]];
}

/** The whole of `part` so, under `key`: made once a page. */
export function wornTexture(scene: Phaser.Scene, key: string, part: Texels, ramp: readonly number[]): string {
  if (scene.textures.exists(key)) return key;
  const colour = wornIn(part, ramp);
  return painted(scene, key, part.wide, part.tall, (out) => {
    for (let i = 0; i < out.length; i += 4) write(out, i, colour(i));
  });
}

/** Where texel `i` of an edge's tile falls on the ground's own: an edge's tile lies half a cell off it. */
export function onGround(i: number, wide: number): number {
  const x = (((i / 4) % wide) + TILE / 2) % TILE;
  const y = (Math.floor(i / 4 / wide) + TILE / 2) % TILE;
  return (y * TILE + x) * 4;
}

/** The four cells round corner (gx, gy), as autotile.ts cornerMask reads them. */
export const roundCorner = (gx: number, gy: number): [number, number][] => [
  [gx - 1, gy - 1],
  [gx, gy - 1],
  [gx - 1, gy],
  [gx, gy],
];

/**
 * The ground an edge at corner (gx, gy) lies on: what most of its cells outside
 * `own` are, `ground` with none over the rest. A monster zone among them is it
 * whatever the rest: its hem runs on along a pool beside it (sceneryFloors.ts),
 * and a bank in the open ground's colours cut the zone off in a straight line.
 */
export function bankLand(grid: Grid, gx: number, gy: number, own: ReadonlySet<number>, ground: number): number {
  const count = new Map<number, number>([[ground, 0.5]]);
  for (const [x, y] of roundCorner(gx, gy)) {
    const tile = grid[y]?.[x];
    if (tile === undefined || own.has(tile)) continue;
    if (tile === T_TALL || tile === T_SCORCH) return tile;
    count.set(tile, (count.get(tile) ?? 0) + 1);
  }
  return [...count].reduce((most, next) => (next[1] > most[1] ? next : most))[0];
}

// px of the ground's cell at a corner with a pool or a zone on its other three:
// so much of it the corner's round edge may cut away (pack-ground.py TUCK)
const TUCK = 24;

/** A piece of a drawing: where it lies on the map, px, and how far across and down it is. */
export type Piece = readonly [x: number, y: number, size: number];

/** A piece under each of the ground's corners that is cut round: a TUCK of the one cell at a corner with `own` on its other three. */
export function tuckPieces(grid: Grid, own: ReadonlySet<number>): Piece[] {
  const pieces: Piece[] = [];
  for (let gy = 1; gy < grid.length; gy++)
    for (let gx = 1; gx < grid[0].length; gx++) {
      const dry = roundCorner(gx, gy).filter(([x, y]) => !own.has(grid[y][x]));
      if (dry.length !== 1) continue;
      const [[x, y]] = dry;
      pieces.push([gx * TILE - (x < gx ? TUCK : 0), gy * TILE - (y < gy ? TUCK : 0), TUCK]);
    }
  return pieces;
}
