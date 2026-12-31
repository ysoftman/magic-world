import type Phaser from "phaser";
import { TILE_VARIANTS } from "./art/tilesets";
import packed from "./assets/scenery/nature.json";
import natureUrl from "./assets/scenery/nature.png";
import { T_ROCK, T_TREE, TILE } from "./levels";
import { readableCanvas } from "./pixelart";
import { put } from "./sheets";

// Pictures for the maps' trees and rocks, a texel a screen px as the
// characters' sheets are, in the place of the 2px grids of the tilesets
// (src/art/tilesets.ts). scripts/pack-nature.py cuts them out of the supplied
// sheet, sets each in a cell of the size and on the foot row of the grid it
// takes the place of, and tones one tree for every region and season that
// wears it, so all this does is copy cells over the tiles of each skin's
// tileset. The props' pictures are sceneryProps.ts's.
//
// Nothing that reads the maps changes: the map data, the tile numbers in it
// and what collides are the grids'. What has no cell here, or all of it where
// the picture did not load, keeps its grid. So a new picture is a line of the
// packer's LOOKS under the name asked for below, and no code.
//
// The grids have four trees and one rock, so a wall of rocks was one stamp.
// Here a rock has up to four looks: its own tile's and SCENERY_INDEXES,
// numbers after the grids' last that no map holds and only a tileset with the
// pictures has, which putObject (sceneCommon) picks among by cell
// (picturedLooks). None is turned round: every picture is lit from the top
// left, a rock's left a fifth lighter than its right.

// each cell in nature.png: x, y, its width and its height
const CELLS = packed as Readonly<Record<string, readonly number[]>>;
const SOURCE = "scenery:nature";

// The look a tileset's trees and rocks wear: cells "tree-<look>-1" to -4, and
// "rock-<look>-1" and up. A tileset not named draws none of them on its maps
// (the snow's and the forest's rocks, the cave's trees only hold their index).
const TREES: Readonly<Record<string, string>> = {
  tiles16: "town",
  "tiles16-forest": "forest",
  "tiles16-snow": "snow",
  "tiles16-autumn": "autumn",
  "tiles16-forestautumn": "forestautumn",
};
// tiles16 is the town's and the volcano's
const ROCKS: Readonly<Record<string, string>> = { tiles16: "volcano", "tiles16-cave": "cave" };

// Kept out of TILE_VARIANTS, whose numbers the grids' tilesets all hold
// (check:art); 31 tiles are 1984px of the 2048 a phone is sure to take.
/** Tiles only a pictured tileset has: a rock's looks past its own tile's. Solid, as T_ROCK is. */
export const SCENERY_INDEXES = [28, 29, 30] as const;

// by tileset, what a tree's or a rock's tile may be drawn as now its pictures are in
const looksIn = new Map<string, ReadonlyMap<number, readonly number[]>>();

// Along a map's border the trees are its wall: the two broad crowns for the
// most part, the open one now and then, and never the narrow third, which left
// a gap beside it that looked like a way out.
const BORDER_TREES = [0, 1, 0, 1, 3];

/** The tiles `tile` (T_TREE, T_ROCK) is drawn as where `tiles` has their pictures, on the map's `border` or inside it; null where it has its grids. */
export function picturedLooks(tiles: string, tile: number, border: boolean): readonly number[] | null {
  const looks = looksIn.get(tiles)?.get(tile) ?? null;
  return looks && border && tile === T_TREE ? BORDER_TREES.map((i) => looks[i]) : looks;
}

/** Queue the picture on a scene's loader (BootScene preload). */
export function preloadNature(scene: Phaser.Scene): void {
  scene.load.image(SOURCE, natureUrl);
}

/** The trees and rocks there is a picture of, over their tiles in the tilesets (BootScene, after those baked). */
export function bakeNature(scene: Phaser.Scene): void {
  if (!scene.textures.exists(SOURCE)) return;
  const atlas = scene.textures.get(SOURCE).getSourceImage() as HTMLImageElement;
  const draw = (name: string, on: HTMLCanvasElement, x: number): void => {
    const [left, top, w, h] = CELLS[name];
    const ctx = on.getContext("2d");
    ctx?.clearRect(x, 0, w, h);
    ctx?.drawImage(atlas, left, top, w, h, x, 0, w, h);
  };
  const cell = (name: string): HTMLCanvasElement => {
    const canvas = readableCanvas(CELLS[name][2], CELLS[name][3]);
    draw(name, canvas, 0);
    return canvas;
  };

  for (const tiles of new Set([...Object.keys(TREES), ...Object.keys(ROCKS)])) {
    const looks = new Map([
      [T_TREE, treeCells(tiles)],
      [T_ROCK, rockCells(tiles)],
    ]);
    const all = [...looks.values()].flat();
    if (!all.length || !scene.textures.exists(tiles)) continue;
    const grids = scene.textures.get(tiles).getSourceImage() as HTMLCanvasElement;
    const strip = readableCanvas(Math.max(grids.width, ...all.map(([index]) => (index + 1) * TILE)), TILE);
    strip.getContext("2d")?.drawImage(grids, 0, 0);
    for (const [index, name] of all) {
      draw(name, strip, index * TILE);
      // the wall's dressing at half size, under the key sceneCommon's halfTile
      // keeps its own: that one picks a colour for each 2px cell of a grid
      put(scene, `${tiles}#${index}@half`, cell(`${name}@half`));
    }
    put(scene, tiles, strip);
    looksIn.set(tiles, new Map([...looks].filter(([, of]) => of.length).map(([tile, of]) => [tile, of.map(([index]) => index)])));
  }

  // copied out of, and nothing draws it
  scene.textures.remove(SOURCE);
}

// a tileset's tree tiles with the cell each takes, or none where one lacks
function treeCells(tiles: string): [number, string][] {
  const cells = TILE_VARIANTS.tree.map((index, i): [number, string] => [index, `tree-${TREES[tiles]}-${i + 1}`]);
  return cells.every(([, name]) => name in CELLS) ? cells : [];
}

// its rock's, as many looks as there are pictures from the first on
function rockCells(tiles: string): [number, string][] {
  const cells = [T_ROCK, ...SCENERY_INDEXES].map((index, i): [number, string] => [index, `rock-${ROCKS[tiles]}-${i + 1}`]);
  const lacks = cells.findIndex(([, name]) => !(name in CELLS));
  return lacks < 0 ? cells : cells.slice(0, lacks);
}
