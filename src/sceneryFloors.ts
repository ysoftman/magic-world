import type Phaser from "phaser";
import { cornerMask, coversOnlyPaintableGround, TRANSITION_DEPTH, tileHash, transitionTileIndex } from "./autotile";
import { bankLand, type Grid, groundPart, onGround, painted, rgb, wornIn, wornTexture, write } from "./groundSheet";
import { T_LAVA_A, T_LAVA_B, T_PATH, T_SCORCH, T_TALL, T_WATER_A, T_WATER_B, TILE } from "./levels";
import { texelsOf } from "./pixelart";

// The monster zones' and the roads' floors as drawings, in the place of the
// grids' tiles: one drawing over the whole of each, so no tile's pattern comes
// round every 64 px, and round a zone a hem of its own grass over the open
// ground (pack-ground.py).
//
// As with the pools nothing that reads the maps changes, and with the picture
// not loaded layFloors gives null and the grids' tiles are what is seen, their
// frayed edges round them (sceneCommon.ts).

/** What a floor is drawn with. */
interface Look {
  part: "thicket" | "path" | "scorch";
  /** its five colours, dark to light; the scorch has its own */
  ramp: readonly number[];
  /** a zone's edge: the packed tiles, its foot in the shade and its blades' tips in the light */
  hem?: { part: "hem" | "stones"; foot: number; tip: number };
}

const thicket = (...ramp: number[]): Look => ({ part: "thicket", ramp, hem: { part: "hem", foot: ramp[0], tip: ramp[3] } });
const path = (...ramp: number[]): Look => ({ part: "path", ramp });
const TOWN_PATH = path(0x645239, 0x6d5a3f, 0x745f43, 0x7a674a, 0x867254);
const FOREST_PATH = path(0x5a452c, 0x634c32, 0x6b5336, 0x72593b, 0x7e6545);

/** By tileset (the TileSkins' `tiles`) and tile. The colours are the grids' tiles', drawn a little further apart. */
export const FLOORS: Readonly<Record<string, Readonly<Record<number, Look>>>> = {
  // the town's and the volcano's
  tiles16: {
    [T_TALL]: thicket(0x154630, 0x174c34, 0x195238, 0x1c5a3e, 0x226747),
    [T_PATH]: TOWN_PATH,
    [T_SCORCH]: { part: "scorch", ramp: [], hem: { part: "hem", foot: 0x241d1f, tip: 0x40302c } },
  },
  "tiles16-autumn": { [T_TALL]: thicket(0x3a4a24, 0x3f5027, 0x43552b, 0x495c2f, 0x546837), [T_PATH]: TOWN_PATH },
  "tiles16-forest": { [T_TALL]: thicket(0x233b28, 0x253e29, 0x27412b, 0x2b4730, 0x345238), [T_PATH]: FOREST_PATH },
  "tiles16-forestautumn": { [T_TALL]: thicket(0x2f4221, 0x314522, 0x334725, 0x384e29, 0x42592f), [T_PATH]: FOREST_PATH },
  "tiles16-snow": {
    [T_TALL]: thicket(0x9ca494, 0xa5ad9d, 0xacb4a4, 0xb3bbaa, 0xbcc4b3),
    [T_PATH]: path(0x897e72, 0x92867b, 0x988c80, 0x9f9387, 0xaa9f93),
  },
  // no grass grows underground: a zone there is darker, trodden floor
  "tiles16-cave": {
    [T_TALL]: { ...path(0x2e2a27, 0x302c29, 0x322e2b, 0x37332f, 0x403a35), hem: { part: "stones", foot: 0x2e2a27, tip: 0x37332f } },
  },
};

const POOLS = [T_WATER_A, T_WATER_B, T_LAVA_A, T_LAVA_B];
const HEM_LOOKS = 4;
// a hem's texels by number (pack-ground.py HEM): none is the zone, 1 the ground as it is
const HEM_STEP = 20;
const [CAST, FOOT, TIP] = [2, 3, 4];
const CAST_SHADE = 0.88;

const lookOf = (tiles: string, tile: number): Look | null => (groundPart("hem") && FLOORS[tiles]?.[tile]) || null;

// `tile`'s whole floor on `tiles`' maps.
function floorTexture(scene: Phaser.Scene, tiles: string, tile: number): string {
  const key = `floor-${tiles}-${tile}`;
  const look = lookOf(tiles, tile);
  const part = look && groundPart(look.part);
  return part ? wornTexture(scene, key, part, look.ramp) : key;
}

/**
 * A tile's worth of the floor `tile` has on `tiles`' maps, RGBA: of its drawing
 * as it lies from (x0, y0) on the map, px, or the grids' tile where it has none.
 */
export function floorTexels(scene: Phaser.Scene, tiles: string, tile: number, x0 = 0, y0 = 0): Uint8ClampedArray | null {
  const look = lookOf(tiles, tile);
  const part = look && groundPart(look.part);
  if (!part) return texelsOf(scene.textures.get(tiles).getSourceImage() as HTMLCanvasElement, tile * TILE, 0, TILE, TILE);
  const colour = wornIn(part, look.ramp);
  const out = new Uint8ClampedArray(TILE * TILE * 4);
  for (let i = 0; i < out.length; i += 4) {
    const at = i / 4;
    const x = (x0 + (at % TILE)) % part.wide;
    const y = (y0 + Math.floor(at / TILE)) % part.tall;
    write(out, i, colour((y * part.wide + x) * 4));
  }
  return out;
}

/** How far into its drawing the floor `tile` is at (x, y) on `tiles`' maps, px; null where the grids' tile is what is there. */
export function floorPhase(tiles: string, tile: number, x: number, y: number): readonly [number, number] | null {
  const look = lookOf(tiles, tile);
  const part = look && groundPart(look.part);
  const within = (at: number, size: number): number => ((at % size) + size) % size;
  return part && [within(x, part.wide), within(y, part.tall)];
}

// The hems of `zone` over `land`: every tile of them, in the ground's own
// texels where they are the ground. Made once a page.
function hemTexture(scene: Phaser.Scene, tiles: string, zone: number, land: number): string {
  const key = `floor-hem-${tiles}-${zone}-${land}`;
  if (scene.textures.exists(key)) return key;
  const hem = lookOf(tiles, zone)?.hem;
  const part = hem && groundPart(hem.part);
  const floor = floorTexels(scene, tiles, land);
  if (!part || !floor) return key;
  const { of, wide, tall } = part;
  return painted(scene, key, wide, tall, (out) => {
    for (let i = 0; i < out.length; i += 4) {
      const role = Math.round(of[i] / HEM_STEP);
      if (role === 0) continue;
      if (role === FOOT || role === TIP) {
        write(out, i, rgb(role === FOOT ? hem.foot : hem.tip));
        continue;
      }
      const at = onGround(i, wide);
      const dim = role === CAST ? CAST_SHADE : 1;
      write(out, i, [floor[at] * dim, floor[at + 1] * dim, floor[at + 2] * dim]);
    }
  });
}

/**
 * The texture of `tiles`' roads' edges (autotile.ts): `road`, or where the path
 * is a drawing `road` without the path in it, its edge and the ground beside it
 * only, to lie over the drawing.
 */
export function roadTexture(scene: Phaser.Scene, { tiles, road }: { tiles: string; road: string }): string {
  if (!lookOf(tiles, T_PATH)) return road;
  const key = `floor-${road}`;
  if (scene.textures.exists(key)) return key;
  const { width, height } = scene.textures.get(road).source[0];
  const from = texelsOf(scene.textures.get(road).getSourceImage() as HTMLCanvasElement, 0, 0, width, height);
  const tile = texelsOf(scene.textures.get(tiles).getSourceImage() as HTMLCanvasElement, T_PATH * TILE, 0, TILE, TILE);
  if (!from || !tile) return road;
  // the path in it is in the path tile's colours, and nothing else in it is
  const colourAt = (t: Uint8ClampedArray, i: number): number => (t[i] << 16) | (t[i + 1] << 8) | t[i + 2];
  const dirt = new Set<number>();
  for (let i = 0; i < tile.length; i += 4) dirt.add(colourAt(tile, i));
  return painted(scene, key, width, height, (out) => {
    for (let i = 0; i < out.length; i += 4) if (!dirt.has(colourAt(from, i))) write(out, i, [from[i], from[i + 1], from[i + 2]]);
  });
}

type Rect = readonly [x: number, y: number, w: number, h: number];
type Corner = readonly [gx: number, gy: number];

/**
 * What the floor `tile` covers on `grid`, as few pieces as it goes in a row at a
 * time: its own cells and the whole of each tile of its edge, half a cell off
 * them, at the corners `edge`. Every piece is one more thing drawn a frame, on
 * the screen or not.
 */
export function floorPieces(grid: Grid, tile: number, edge: readonly Corner[]): Rect[] {
  const half = TILE / 2;
  const [wide, tall] = [grid[0].length * 2, grid.length * 2];
  // by half cells, as an edge's tiles lie
  const open = Array.from({ length: tall }, (_, y) => Array.from({ length: wide }, (__, x) => grid[y >> 1][x >> 1] === tile));
  for (const [gx, gy] of edge)
    for (const y of [2 * gy - 1, 2 * gy])
      for (const x of [2 * gx - 1, 2 * gx]) if (y >= 0 && y < tall && x >= 0 && x < wide) open[y][x] = true;
  const pieces: Rect[] = [];
  for (let y = 0; y < tall; y++)
    for (let x = 0; x < wide; x++) {
      if (!open[y][x]) continue;
      let w = 1;
      while (open[y][x + w]) w++;
      let h = 1;
      while (y + h < tall && open[y + h].slice(x, x + w).every(Boolean)) h++;
      for (let k = 0; k < h; k++) open[y + k].fill(false, x, x + w);
      pieces.push([x * half, y * half, w * half, h * half]);
    }
  return pieces;
}

/** What layFloors laid, as buildTerrainOverlays keeps its overlays (sceneCommon). */
export interface FloorOverlay {
  container: Phaser.GameObjects.Container;
  relay: () => readonly Phaser.GameObjects.GameObject[];
}

/**
 * Lays the drawn floors of `grid`, on a map drawn from tileset `tiles` over
 * `ground`; null, and nothing laid, with no drawings. To be laid before the
 * pools (layPools): a zone's floor goes on a little under a pool beside it.
 */
export function layFloors(scene: Phaser.Scene, grid: Grid, tiles: string, ground: number): FloorOverlay | null {
  const kinds = [T_PATH, T_TALL, T_SCORCH].filter((tile) => lookOf(tiles, tile));
  if (kinds.length === 0) return null;
  const container = scene.add.container(0, 0).setDepth(TRANSITION_DEPTH);
  // the corners round `own`'s cells that have a tile of its edge
  const edgeOf = (own: ReadonlySet<number>, has: (gx: number, gy: number) => boolean): Corner[] => {
    const corners: Corner[] = [];
    for (let gy = 0; gy <= grid.length; gy++)
      for (let gx = 0; gx <= grid[0].length; gx++)
        if (transitionTileIndex(cornerMask(grid, gx, gy, own)) !== null && has(gx, gy)) corners.push([gx, gy]);
    return corners;
  };
  const floor = (tile: number, edge: readonly Corner[]): void => {
    // each piece shows its own part of the one drawing
    for (const [x, y, w, h] of floorPieces(grid, tile, edge)) {
      const piece = scene.add.tileSprite(x, y, w, h, floorTexture(scene, tiles, tile)).setOrigin(0);
      container.add(piece.setTilePosition(x, y));
    }
  };
  const zone = (tile: number): void => {
    // a pool beside a zone has a bank of its own
    const own = new Set([tile, ...POOLS]);
    const edge = edgeOf(own, (gx, gy) => cornerMask(grid, gx, gy, new Set([tile])) !== 0);
    floor(tile, edge);
    for (const [gx, gy] of edge) {
      const mask = cornerMask(grid, gx, gy, own);
      const key = hemTexture(scene, tiles, tile, bankLand(grid, gx, gy, own, ground));
      const look = (tileHash(gx, gy) >>> 3) % HEM_LOOKS;
      const frame = `${mask}-${look}`;
      const texture = scene.textures.get(key);
      if (!texture.has(frame)) texture.add(frame, 0, (mask - 1) * TILE, look * TILE, TILE, TILE);
      container.add(scene.add.image(gx * TILE - TILE / 2, gy * TILE - TILE / 2, key, frame).setOrigin(0));
    }
  };
  const relay = (): readonly Phaser.GameObjects.GameObject[] => {
    container.removeAll(true);
    for (const tile of kinds) {
      if (tile !== T_PATH) {
        zone(tile);
        continue;
      }
      // the road's edge is autotile.ts's, with no path in it (roadTexture)
      const own = new Set([tile]);
      floor(
        tile,
        edgeOf(own, (gx, gy) => coversOnlyPaintableGround(grid, gx, gy, own)),
      );
    }
    return container.list;
  };
  relay();
  return { container, relay };
}
