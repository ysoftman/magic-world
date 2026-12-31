import type Phaser from "phaser";
import { TILE_VARIANTS } from "../art/tilesets";
import { TRANSITION_DEPTH, tileHash } from "../autotile";
import { warmWork } from "../fx";
import { T_GRASS, T_PATH, T_TALL, T_TREE, T_WATER_A, T_WATER_B, TILE } from "../levels";
import { ART_PX, readableCanvas, texelsOf } from "../pixelart";
import type { TileLayers } from "../sceneCommon";
import { floorPhase, floorTexels } from "../sceneryFloors";
import type { Season } from "../season";
import { type Flora, floraKinds, plant } from "./flora";
import type { Wind } from "./wind";

// The trees and the undergrowth of an outdoor field, moved by its wind
// (wind.ts). Nothing is drawn that was not drawn before: a tree or a patch of
// grass is still one tile of the map's own layers, or one image of the wall's
// dressing, and what moves it is the picture it shows, picked out of a strip of
// the same tree leaning further and further. So a wood in a gale costs what a
// still one does, but for the picking: some 200 numbers.
//
// A tree leans only while the view is being drawn: before and after it holds
// its own tile or frame, which its shadow and its reflection are made from
// (shadeFx.ts, waterFx.ts read what stands on the map by those).
//
// The strips are made here out of the tilesets as they stand, so whatever the
// trees and the ground are drawn with (sceneryNature.ts) sways. A tree leans by
// whole texels a row, its foot and its shadow where they were, and its leaves
// jostle in clumps of a few px: nothing is resampled.

const TICK_MS = 1000 / 14;

// How far a tree's top may go, px, and the pictures of each lean: one of it
// springing back and one at rest, two of a light breeze, three of each lean
// past that, its leaves in other places in each.
const MAX_LEAN = 5;
const TREE_FRAMES = 4 + (MAX_LEAN - 1) * 3;
const treeFrame = (lean: number, phase: number): number =>
  lean < 1 ? lean + 1 : lean === 1 ? 2 + (phase % 2) : 4 + (lean - 2) * 3 + (phase % 3);
const leanOf = (frame: number): number => (frame < 2 ? frame - 1 : frame < 4 ? 1 : 2 + Math.floor((frame - 4) / 3));
const AT_REST = treeFrame(0, 0);
// a leaning tree's cell has this much more room at each side: the widest crown
// ends a texel short of its tile
const TREE_ROOM = 8;
const TREE_W = TILE + TREE_ROOM * 2;

// the ground's leans: upright, and four bent further each
const GROUND_LEANS = 5;
const GROUND_COLS = 15;

// where the strips' tiles are numbered from, far over the tilesets' own
const TREE_GID = 1000;
const GROUND_GID = 2000;

/** A tree of the map: on its layer, or of the wall's dressing (`small`: at half size). */
export interface Tree {
  /** its cell's middle */
  x: number;
  y: number;
  small: boolean;
  /** one of the wall round the field, not a tree standing in it */
  wall: boolean;
  /** shaken by something else than the wind: px at its top, dying away */
  kick: number;
}

interface Leaning extends Tree {
  /** the frame of its strip it is drawn with */
  frame: number;
  lean: () => void;
  stand: () => void;
}

/** A patch of ground with something growing on it. */
interface Patch {
  x: number;
  y: number;
  /** null: it is out of the view */
  show: (lean: number | null) => void;
}

/** What grows where, for the effects that need to know. */
export interface Growth {
  trees: readonly Tree[];
  /** the world's px of each mushroom's cap */
  mushrooms: ReadonlyArray<{ x: number; y: number }>;
}

// a smooth field of -1..1 over the plane, one bump about every unit
function noise(x: number, y: number, salt: number): number {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - ix, y - iy];
  const at = (i: number, j: number): number => (tileHash(ix + i + salt * 131, iy + j + salt * 57) & 0xffff) / 0x7fff - 1;
  const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

// One tree (`size` px a side) in each of its frames, into `out`, a strip
// `width` texels wide, from its row `top` on.
function* leanTree(src: Uint32Array, size: number, out: Uint32Array, width: number, top: number): Generator<void> {
  const k = size / TILE;
  // its top row, and the row its trunk stands still from: over its shadow
  let head = 0;
  while (head < size && !src.subarray(head * size, (head + 1) * size).some((c) => c >>> 24 > 40)) head++;
  const foot = size * 0.84;
  const room = TREE_ROOM * k;
  const cell = TREE_W * k;
  for (let frame = 0; frame < TREE_FRAMES; frame++) {
    const lean = leanOf(frame) * k;
    // how hard its leaves are blown about, and where in that they are
    const stir = [0, 0.75, 1, 1.25, 1.5, 1.6][Math.max(0, leanOf(frame))] * (0.5 + 0.5 * k);
    const phase = frame * 2.3;
    for (let y = 0; y < size; y++) {
      const up = clamp((foot - y) / (foot - head), 0, 1);
      const bend = lean * up ** 1.35;
      const crown = clamp((up - 0.2) / 0.25, 0, 1) * stir;
      for (let x = 0; x < cell; x++) {
        const [u, v] = [(x - room) / (8 * k), y / (7 * k)];
        const sx = Math.round(x - room + bend + (crown && crown * noise(u + phase, v, 1)));
        const sy = Math.round(y + (crown && 0.8 * crown * noise(u, v + phase, 2)));
        if (sx < 0 || sx >= size || sy < 0 || sy >= size) continue;
        out[(top + y) * width + frame * cell + x] = src[sy * size + sx];
      }
    }
    yield;
  }
}

const texels = (source: HTMLCanvasElement | HTMLImageElement, x: number, w: number, h: number): Uint32Array | null => {
  const data = texelsOf(source, x, 0, w, h);
  return data && new Uint32Array(data.buffer, data.byteOffset, w * h);
};

// `paint` fills a strip of w x h texels a piece at a time, kept as `key` for the page
function* bakeStrip(scene: Phaser.Scene, key: string, w: number, h: number, paint: (out: Uint32Array) => Iterable<void>): Generator<void> {
  if (scene.textures.exists(key)) return;
  const canvas = readableCanvas(w, h);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(w, h);
  yield* paint(new Uint32Array(image.data.buffer));
  ctx.putImageData(image, 0, 0);
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, canvas);
}

// The trees of `tiles`, whole in the first rows and at half size under them,
// where the wall's dressing has made that one (sceneCommon halfTile).
function bakeTrees(scene: Phaser.Scene, tiles: string, key: string): Generator<void> {
  const looks = TILE_VARIANTS.tree;
  const width = TREE_W * TREE_FRAMES;
  return bakeStrip(scene, key, width, TILE * looks.length * 1.5, function* (out) {
    const strip = scene.textures.get(tiles).getSourceImage() as HTMLCanvasElement;
    for (const [i, index] of looks.entries()) {
      const whole = texels(strip, index * TILE, TILE, TILE);
      if (whole) yield* leanTree(whole, TILE, out, width, i * TILE);
      const half = `${tiles}#${index}@half`;
      const small =
        scene.textures.exists(half) && texels(scene.textures.get(half).getSourceImage() as HTMLCanvasElement, 0, TILE / 2, TILE / 2);
      if (small) yield* leanTree(small, TILE / 2, out, width, (looks.length + i / 2) * TILE);
    }
  });
}

// one more tileset for a layer already made: Phaser's own way of giving it
// them, which its types keep private
function addTileset(layer: Phaser.Tilemaps.TilemapLayer, strip: Phaser.Tilemaps.Tileset): void {
  (layer as unknown as { setTilesets(sets: Phaser.Tilemaps.Tileset[]): void }).setTilesets([...layer.tileset, strip]);
}

// tree `look`'s frame in the strip
const treeName = (look: number, frame: number, small: boolean): string => `${small ? "half" : "tree"}-${look}-${frame}`;

// The field's trees, on the objects' layer and in the wall's dressing, and
// what readies the leaning ones once those are baked: a second tileset on the
// layer, whose tiles are wider than a cell and set back by as much, and frames
// for the images that say they are as big as the images' own.
function treesOf(scene: Phaser.Scene, layers: TileLayers, tiles: string): { trees: Leaning[]; dress: (key: string) => void } {
  const looks = TILE_VARIANTS.tree as readonly number[];
  const trees: Leaning[] = [];
  // each look's frames in the strip, whole and at half size
  const pictures = looks.map((): Record<"whole" | "half", Phaser.Textures.Frame[]> => ({ whole: [], half: [] }));
  const { objects } = layers;
  const { width, height } = objects.layer;
  const rim = (x: number, y: number): boolean => x < 1 || y < 1 || x >= width - 1 || y >= height - 1;
  objects.forEachTile((tile) => {
    const look = looks.indexOf(tile.index);
    // (one that a log or a bush is drawn in the place of is there unseen: sceneryField.ts)
    if (look < 0 || !tile.visible) return;
    const own = tile.index;
    const first = TREE_GID + look * TREE_FRAMES;
    trees.push({
      x: tile.pixelX + TILE / 2,
      y: tile.pixelY + TILE / 2,
      small: false,
      wall: rim(tile.x, tile.y),
      kick: 0,
      frame: AT_REST,
      lean() {
        tile.index = first + this.frame;
      },
      stand() {
        tile.index = own;
      },
    });
  });
  for (const child of scene.children.list) {
    if (child.type !== "Image") continue;
    const image = child as Phaser.GameObjects.Image;
    // (one turned round, as the grids' may be, would lean into the wind)
    if (image.flipX || !image.texture.key.startsWith(tiles)) continue;
    const small = image.texture.key.endsWith("@half");
    const named = small ? image.texture.key.slice(0, -5) : image.texture.key === tiles ? image.frame.name : "";
    const look = looks.findIndex((index) => named === `${tiles}#${index}`);
    if (look < 0) continue;
    const own = image.frame;
    const leaning = pictures[look][small ? "half" : "whole"];
    trees.push({
      x: image.x,
      y: image.y,
      small,
      wall: true,
      kick: 0,
      frame: AT_REST,
      lean() {
        image.frame = leaning[this.frame] ?? own;
      },
      stand() {
        image.frame = own;
      },
    });
  }
  const dress = (key: string): void => {
    const strip = objects.tilemap.addTilesetImage(key, key, TREE_W, TILE, 0, 0, TREE_GID, { x: TREE_ROOM, y: 0 });
    if (!strip) return;
    addTileset(objects, strip);
    const texture = scene.textures.get(key);
    for (let look = 0; look < looks.length; look++)
      for (let frame = 0; frame < TREE_FRAMES; frame++)
        for (const small of [false, true]) {
          const k = small ? 0.5 : 1;
          const name = treeName(look, frame, small);
          const top = small ? looks.length * TILE + look * TILE * k : look * TILE;
          const [w, h] = [TREE_W * k, TILE * k];
          if (!texture.has(name)) texture.add(name, 0, frame * w, top, w, h)?.setTrim(TILE * k, h, -TREE_ROOM * k, 0, w, h);
          pictures[look][small ? "half" : "whole"][frame] = texture.get(name);
        }
  };
  return { trees, dress };
}

const any = <T>(pool: readonly T[], hash: number): T | undefined => pool[(hash >>> 8) % pool.length];

// Flowers of a kind come up together, a few cells across, with grass between
// the clumps: one to every other cell, they made a pattern of the ground.
function openFlora(kinds: ReturnType<typeof floraKinds>, x: number, y: number, hash: number): Flora | undefined {
  if (kinds.bloom.length && noise(x / 3, y / 3, 5) > 0.12 && hash % 100 < 64)
    return kinds.bloom[Math.floor(((0.5 + 0.5 * noise(x / 7, y / 7, 6)) * 0.999 * kinds.bloom.length) / 2) * 2 + ((hash >>> 9) & 1)];
  return hash % 100 < kinds.bare ? undefined : any(kinds.meadow, hash);
}

// the pictures of fieldPropSpots.ts's LooseKinds
const ON_GRASS = /^field-(mushrooms|fern|tuft|reeds|drift)\b/;

const isWet = (tile: number | undefined): boolean => tile === T_WATER_A || tile === T_WATER_B;

// Puts what grows on the ground: a second tileset on the terrain's layer, each
// of its tiles the ground's own with something growing on it. The zones' lies
// under a drawn floor where there is one (sceneryFloors.ts): there it is bobs
// of its own over that, with no ground to them.
function patchesOf(
  scene: Phaser.Scene,
  layers: TileLayers,
  level: readonly (readonly number[])[],
  tiles: string,
  season: Season,
): { patches: Patch[]; mushrooms: { x: number; y: number }[] } {
  const none = { patches: [], mushrooms: [] };
  const kinds = floraKinds(season, tiles);
  // each on one of the grass's four looks, which hardly differ: on all of them
  // the strip would be four times the size
  const { grass } = TILE_VARIANTS;
  const open = [...new Set([...kinds.meadow, ...kinds.bloom, ...kinds.shade])];
  const grounds: { on: number; flora: Flora }[] = [
    ...open.map((flora, i) => ({ on: grass[i % grass.length], flora })),
    ...kinds.tall.map((flora) => ({ on: T_TALL, flora })),
  ];
  const floored = floorPhase(tiles, T_TALL, 0, 0) !== null;
  const key = `${tiles}@flora-${season}`;
  const rows = Math.ceil((grounds.length * GROUND_LEANS) / GROUND_COLS);
  const cells = TILE / ART_PX;
  const baking = bakeStrip(scene, key, GROUND_COLS * TILE, rows * TILE, function* (out) {
    const strip = scene.textures.get(tiles).getSourceImage() as HTMLCanvasElement;
    const bare = new Map([...grass, T_TALL].map((on) => [on, texels(strip, on * TILE, TILE, TILE)]));
    const floor = floored && floorTexels(scene, tiles, T_TALL);
    if (floor) bare.set(T_TALL, new Uint32Array(floor.buffer));
    const grown = new Uint32Array(cells * cells);
    for (const [i, { on, flora }] of grounds.entries()) {
      const ground = bare.get(on);
      if (!ground) continue;
      for (let lean = 0; lean < GROUND_LEANS; lean++) {
        grown.fill(0);
        plant(grown, cells, flora, lean, ground);
        const n = i * GROUND_LEANS + lean;
        const at = Math.floor(n / GROUND_COLS) * TILE * GROUND_COLS * TILE + (n % GROUND_COLS) * TILE;
        for (let y = 0; y < TILE && !(floored && on === T_TALL); y++)
          out.set(ground.subarray(y * TILE, (y + 1) * TILE), at + y * GROUND_COLS * TILE);
        grown.forEach((color, cell) => {
          if (!color) return;
          const left = at + (cell % cells) * ART_PX;
          for (let y = 0; y < ART_PX; y++) {
            const row = left + (Math.floor(cell / cells) * ART_PX + y) * GROUND_COLS * TILE;
            out.fill(color, row, row + ART_PX);
          }
        });
      }
      yield;
    }
  });
  // all at once: it is there when the field fades in
  for (const _ of baking);
  const { terrain } = layers;
  const strip = scene.textures.exists(key) && terrain.tilemap.addTilesetImage(key, key, TILE, TILE, 0, 0, GROUND_GID);
  if (!strip) return none;
  addTileset(terrain, strip);
  const texture = scene.textures.get(key);
  // All of it as its first frame: the next map to take it for a tileset counts
  // its tiles from the corner of the frames it has, and with the zones' alone
  // the open ground was drawn from the wrong ones, with holes in it.
  const { width, height } = texture.source[0];
  if (!texture.has("whole")) texture.add("whole", 0, 0, 0, width, height);
  const zones = floored ? scene.add.blitter(0, 0, key).setDepth(TRANSITION_DEPTH + 0.02) : undefined;
  const leansOf = (i: number): Phaser.Textures.Frame[] =>
    Array.from({ length: GROUND_LEANS }, (_, lean) => {
      const n = i * GROUND_LEANS + lean;
      if (!texture.has(`${n}`)) texture.add(`${n}`, 0, (n % GROUND_COLS) * TILE, Math.floor(n / GROUND_COLS) * TILE, TILE, TILE);
      return texture.get(`${n}`);
    });

  const patches: Patch[] = [];
  const mushrooms: { x: number; y: number }[] = [];
  // what is laid on the grass already (sceneryField.ts), by its cell: nothing
  // grows through it, and its mushrooms are lit as the ground's own
  const laid = new Set<string>();
  for (const child of scene.children.list) {
    if (child.type !== "Image") continue;
    const { x, y, height, texture } = child as Phaser.GameObjects.Image;
    if (!ON_GRASS.test(texture.key)) continue;
    laid.add(`${Math.floor(x / TILE)},${Math.floor((y - 1) / TILE)}`);
    if (texture.key.startsWith("field-mushrooms")) mushrooms.push({ x, y: y - height * 0.6 });
  }
  terrain.forEachTile((tile) => {
    const { x, y } = tile;
    const here = level[y]?.[x];
    if ((here !== T_GRASS && here !== T_TALL) || laid.has(`${x},${y}`)) return;
    // a road's, a pond's or a drawn zone's edge is drawn over the quarters of
    // the cells beside it (autotile.ts), and would cut what grows there
    let treed = false;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const near = level[y + dy]?.[x + dx];
        if (near === T_PATH || isWet(near) || (floored && here === T_GRASS && near === T_TALL)) return;
        if (near === T_TREE && !(dx && dy)) treed = true;
      }
    const hash = tileHash(x + 7, y + 31);
    const flora = here === T_TALL ? any(kinds.tall, hash) : treed ? any(kinds.shade, hash) : openFlora(kinds, x, y, hash);
    if (!flora) return;
    const i = grounds.findIndex((g) => g.flora === flora);
    if (i < 0) return;
    const first = GROUND_GID + i * GROUND_LEANS;
    const middle = { x: tile.pixelX + TILE / 2, y: tile.pixelY + TILE / 2 };
    if (zones && here === T_TALL) {
      const leans = leansOf(i);
      // in the light the field's ground is in (buildTileLayers' tint)
      const bob = zones.create(tile.pixelX, tile.pixelY, leans[0]).setTint(tile.tint);
      patches.push({
        ...middle,
        show: (lean) => {
          bob.alpha = lean === null ? 0 : 1;
          if (lean !== null) bob.setFrame(leans[lean]);
        },
      });
    } else
      patches.push({
        ...middle,
        show: (lean) => {
          if (lean !== null) tile.index = first + lean;
        },
      });
    for (const [cx, cy] of flora.caps ?? []) mushrooms.push({ x: tile.pixelX + cx * ART_PX, y: tile.pixelY + cy * ART_PX });
  });
  return { patches, mushrooms };
}

/**
 * Sets the trees and the undergrowth of a field swaying in `wind`: `tiles` is
 * the skin's tileset (TileSkin), `level` the map's grid. After the map's
 * layers and its border's dressing are up. Snow weighs a tree down: it bends
 * less.
 */
export function addSway(
  scene: Phaser.Scene,
  wind: Wind,
  {
    layers,
    level,
    tiles,
    season,
    laden,
  }: {
    layers: TileLayers;
    level: readonly (readonly number[])[];
    tiles: string;
    season: Season;
    laden: boolean;
  },
): Growth {
  const { trees, dress } = treesOf(scene, layers, tiles);
  const { patches, mushrooms } = patchesOf(scene, layers, level, tiles, season);
  const stiff = laden ? 0.75 : 1;
  let dressed = false;
  // the trees in the view that lean
  const seen: Leaning[] = [];
  const tick = (): void => {
    const { clock } = wind;
    const { x: left, right, y: top, bottom } = scene.cameras.main.worldView;
    seen.length = 0;
    for (const tree of dressed ? trees : []) {
      if (tree.x < left - TILE || tree.x > right + TILE || tree.y < top - TILE || tree.y > bottom + TILE) continue;
      const own = (tree.x * 7 + tree.y * 13) % 31;
      const lean = (MAX_LEAN + 0.3) * wind.at(tree.x) * stiff + 0.55 * Math.sin(clock * 1.5 + own) + tree.kick * Math.cos(clock * 17);
      tree.kick = tree.kick < 0.3 ? 0 : tree.kick * 0.84;
      tree.frame = treeFrame(clamp(Math.round(lean), -1, MAX_LEAN), Math.floor(clock * (lean < 1.5 ? 1.6 : 7) + own));
      // at rest it is as its own picture has it
      if (tree.frame !== AT_REST) seen.push(tree);
    }
    for (const patch of patches) {
      if (patch.x < left - TILE || patch.x > right + TILE || patch.y < top - TILE || patch.y > bottom + TILE) {
        patch.show(null);
        continue;
      }
      // a slow ripple runs over it even in a breath of wind
      const lean = 4.4 * wind.at(patch.x) + 0.75 * Math.sin(clock * 1.7 + patch.x * 0.013 + patch.y * 0.021) - 0.1;
      patch.show(clamp(Math.round(lean), 0, GROUND_LEANS - 1));
    }
  };
  for (const patch of patches) patch.show(0);
  if (!wind.calm) {
    const key = `${tiles}@sway`;
    const up = (): void => {
      dress(key);
      dressed = true;
    };
    if (scene.textures.exists(key)) up();
    else warmWork(scene, bakeTrees(scene, tiles, key), up, true);
    let wait = 0;
    const step = (_time: number, delta: number): void => {
      wait += delta;
      if (wait < TICK_MS) return;
      wait %= TICK_MS;
      tick();
    };
    const lean = (): void => {
      for (const tree of seen) tree.lean();
    };
    const stand = (): void => {
      for (const tree of seen) tree.stand();
    };
    scene.events.on("update", step).on("prerender", lean).on("render", stand);
    scene.events.once("shutdown", () => scene.events.off("update", step).off("prerender", lean).off("render", stand));
  }
  return { trees, mushrooms };
}
