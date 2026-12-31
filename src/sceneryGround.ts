import type Phaser from "phaser";
import packed from "./assets/scenery/ground.json";
import groundUrl from "./assets/scenery/ground.png";
import { cornerMask, TRANSITION_DEPTH, tileHash, transitionTileIndex } from "./autotile";
import { T_LAVA_A, T_LAVA_B, T_WATER_A, T_WATER_B, TILE } from "./levels";
import { reducedMotion } from "./npcSheets";
import { readableCanvas, texelsOf } from "./pixelart";
import { put } from "./sheets";

// The maps' water and lava as drawings, in the place of the grids' tiles, of
// their shore (shore16) and of the ash's crust over the lava.
// scripts/pack-ground.py cuts the drawings into pieces that go on at their own
// far edge and draws the banks.
//
// Two things lie on a pool, over the terrain layer and under the roads' edges
// and the objects: a piece of the liquid on each of its cells, each showing its
// own part of one large drawing, and round it the bank, the ground reaching a
// few px into those cells with a drop under its north side. Where the ground
// has a corner in the pool it is cut round, and a small piece lies under it.
//
// Nothing that reads the maps changes: the map data, the tiles' numbers and
// what collides are the grids', and the terrain layer still holds the grids'
// tiles underneath. With the picture not loaded layPools gives null, and they
// are what is seen, their shore round them and their two frames taking turns.

const CELLS = packed as Readonly<Record<string, { at: number[] }>>;
const SOURCE = "scenery:ground";

type Liquid = "water" | "lava";
type Grid = readonly (readonly number[])[];
const LIQUIDS: Readonly<Record<Liquid, ReadonlySet<number>>> = {
  water: new Set([T_WATER_A, T_WATER_B]),
  lava: new Set([T_LAVA_A, T_LAVA_B]),
};

/** What a pool wears in a region. */
interface Look {
  /** the water's five colours, dark to light; the lava is drawn in its own */
  water: readonly number[];
  /** the ground's edge over the pool: where it catches the light, and where it turns from it */
  lip: readonly [number, number];
  /** the drop under the north bank, four steps from its top to its foot */
  face: readonly number[];
  /** the sliver of bank to the pool's other sides */
  side: number;
  /** the bright line where the liquid meets it */
  line: number;
  /** the bank's shade on the liquid */
  cast: number;
}

// The town's are the grids' water's colours at four fifths of their chroma
// (OKLab), so its pond stands out less from the grass; the others are the grids'.
const TOWN = {
  water: [0x0f327f, 0x133b95, 0x1c46a0, 0x4070b9, 0x8dc4e6],
  face: [0x4a3826, 0x3a2b1e, 0x2b2220, 0x14204a],
  side: 0x0c1f3a,
  line: 0x8dc4e6,
  cast: 0x0c1f3a,
};
const FOREST = {
  water: [0x122f31, 0x163a3c, 0x1c4646, 0x2f5f5a, 0x8db8a0],
  face: [0x3b2e1f, 0x2e2419, 0x201b16, 0x0f2628],
  side: 0x0b1c1c,
  line: 0x8db8a0,
  cast: 0x0b1c1c,
};
// By tileset (the TileSkins' `tiles`), the look of its pools. The lips are for
// the skin's own ground; beside another (a road, a zone) they shift with it.
const LOOKS: Readonly<Record<Liquid, Readonly<Record<string, Look>>>> = {
  water: {
    tiles16: { ...TOWN, lip: [0x3a7a50, 0x143a2c] },
    "tiles16-autumn": { ...TOWN, lip: [0x6f7a3a, 0x33401c] },
    "tiles16-forest": { ...FOREST, lip: [0x48683c, 0x1c3020] },
    "tiles16-forestautumn": { ...FOREST, lip: [0x4f6032, 0x222e16] },
    "tiles16-snow": {
      water: [0x235a82, 0x2a6690, 0x35739d, 0x5d9ac0, 0xc4e6f5],
      lip: [0xdde9f1, 0x8299ae],
      face: [0x8aa4ba, 0x6e8ca6, 0x4f7391, 0x2f5f82],
      side: 0x1f4c70,
      line: 0xc4e6f5,
      cast: 0x1f4c70,
    },
    "tiles16-cave": {
      water: [0x0c1a2c, 0x102136, 0x162a42, 0x24405f, 0x6a8fb0],
      lip: [0x5c5446, 0x221f1a],
      face: [0x2c2822, 0x24211d, 0x1a1a1c, 0x0d1826],
      side: 0x0a1220,
      line: 0x6a8fb0,
      cast: 0x0a1220,
    },
  },
  lava: {
    // the volcano's: its ash is a tile of the town's set
    tiles16: {
      water: [],
      lip: [0x5e5250, 0x2a2224],
      face: [0x2b2123, 0x241a1c, 0x33191a, 0x5a2110],
      side: 0x2a1514,
      line: 0xfdba74,
      cast: 0x5a1a0a,
    },
  },
};

// a bank's texels by number (pack-ground.py ROLES): none is the open liquid, 1
// the ground as it is
const ROLE_STEP = 20;
const [LIT, SHADED, BROW, FACE, SIDE, LINE, CAST] = [2, 3, 4, 5, 9, 10, 11];
const BANK_LOOKS = 4;
// the ground just behind its lip, and the bank's shade on the liquid
const BROW_SHADE = 0.82;
const CAST_ALPHA = 90;
// px of a dry cell with the pool on three sides of its corner the bank is drawn
// on, cutting that corner round (pack-ground.py)
const TUCK = 24;

// How far a pool's bank reaches into its cells, px, to the foot of its drop:
// what is drawn on the open liquid (Ambient.ts, the ripples) keeps so far off
// its edges.
export const BANK_REACH = { north: 18, sides: 11, south: 9 } as const;

let roles: Uint8ClampedArray | null = null;
let water: { of: Uint8ClampedArray; wide: number; tall: number } | null = null;

/** Whether the pools are drawn ones; the grids' tiles, shore and all, if not. */
export function groundDrawn(): boolean {
  return roles !== null;
}

/** Queue the drawings on a scene's loader (BootScene preload). */
export function preloadGround(scene: Phaser.Scene): void {
  scene.load.image(SOURCE, groundUrl);
}

/** Take the drawings apart, if they loaded (BootScene). What a region wears of them is made when a map first has it. */
export function bakeGround(scene: Phaser.Scene): void {
  if (!scene.textures.exists(SOURCE)) return;
  const image = scene.textures.get(SOURCE).getSourceImage() as HTMLImageElement;
  const [x, y, w, h] = CELLS.lava.at;
  const lava = readableCanvas(w, h);
  lava.getContext("2d")?.drawImage(image, x, y, w, h, 0, 0, w, h);
  put(scene, flowKey("lava", ""), lava);
  const [wx, wy, ww, wh] = CELLS.water.at;
  const level = texelsOf(image, wx, wy, ww, wh);
  const [bx, by, bw, bh] = CELLS.bank.at;
  const bank = texelsOf(image, bx, by, bw, bh);
  if (level && bank) [water, roles] = [{ of: level, wide: ww, tall: wh }, bank];
  scene.textures.remove(SOURCE);
}

const rgb = (c: number): [number, number, number] => [c >> 16, (c >> 8) & 255, c & 255];
const flowKey = (liquid: Liquid, tiles: string): string => (liquid === "lava" ? "ground-lava" : `ground-water-${tiles}`);

// A texture of `wide` x `tall` texels under `key`, its texels written by `fill`.
function painted(scene: Phaser.Scene, key: string, wide: number, tall: number, fill: (out: Uint8ClampedArray) => void): string {
  const canvas = readableCanvas(wide, tall);
  const ctx = canvas.getContext("2d");
  if (!ctx) return key;
  const out = ctx.createImageData(wide, tall);
  fill(out.data);
  ctx.putImageData(out, 0, 0);
  put(scene, key, canvas);
  return key;
}

function write(out: Uint8ClampedArray, i: number, [r, g, b]: readonly number[], alpha = 255): void {
  out[i] = r;
  out[i + 1] = g;
  out[i + 2] = b;
  out[i + 3] = alpha;
}

// The liquid's texture on `tiles`' maps: the lava's own, the water worn in the
// region's five colours.
function flowTexture(scene: Phaser.Scene, liquid: Liquid, tiles: string): string {
  const key = flowKey(liquid, tiles);
  if (scene.textures.exists(key) || !water) return key;
  const { of, wide, tall } = water;
  const ramp = LOOKS.water[tiles].water.map(rgb);
  // every lightness's colour, then one look-up a texel
  const colours = Array.from({ length: 256 }, (_, level) => {
    const at = (level / 255) * (ramp.length - 1);
    const i = Math.min(ramp.length - 2, Math.floor(at));
    return ramp[i].map((c, k) => Math.round(c + (ramp[i + 1][k] - c) * (at - i)));
  });
  return painted(scene, key, wide, tall, (out) => {
    for (let i = 0; i < out.length; i += 4) write(out, i, colours[of[i]]);
  });
}

const meanOf = (texels: Uint8ClampedArray): number[] =>
  [0, 1, 2].map((c) => {
    let sum = 0;
    for (let i = c; i < texels.length; i += 4) sum += texels[i];
    return sum / (texels.length / 4);
  });

// The banks where `land` meets the liquid: every tile of them, in the ground's
// own texels (its tile in the skin's tileset) and the look's colours, those of
// its lip as far off `land` as they are off the map's `ground`. Made once a page.
function bankTexture(scene: Phaser.Scene, liquid: Liquid, tiles: string, land: number, ground: number): string {
  const key = `ground-bank-${liquid}-${tiles}-${land}`;
  const from = roles;
  if (scene.textures.exists(key) || !from) return key;
  const set = scene.textures.get(tiles).getSourceImage() as HTMLCanvasElement;
  const floor = texelsOf(set, land * TILE, 0, TILE, TILE);
  const own = texelsOf(set, ground * TILE, 0, TILE, TILE);
  if (!floor || !own) return key;
  const look = LOOKS[liquid][tiles];
  const [here, there] = [meanOf(floor), meanOf(own)];
  const [lit, shaded] = look.lip.map((c) => rgb(c).map((v, i) => v + here[i] - there[i]));
  const plain = new Map<number, readonly number[]>([
    [LIT, lit],
    [SHADED, shaded],
    [SIDE, rgb(look.side)],
    [LINE, rgb(look.line)],
    [CAST, rgb(look.cast)],
    ...look.face.map((c, i): [number, readonly number[]] => [FACE + i, rgb(c)]),
  ]);
  const [, , wide, tall] = CELLS.bank.at;
  return painted(scene, key, wide, tall, (out) => {
    for (let i = 0; i < out.length; i += 4) {
      const role = Math.round(from[i] / ROLE_STEP);
      if (role === 0) continue;
      const colour = plain.get(role);
      if (colour) {
        write(out, i, colour, role === CAST ? CAST_ALPHA : 255);
        continue;
      }
      // a bank's tile lies half a cell off the ground's own
      const x = (((i / 4) % wide) + TILE / 2) % TILE;
      const y = (Math.floor(i / 4 / wide) + TILE / 2) % TILE;
      const texel = [...floor.subarray((y * TILE + x) * 4, (y * TILE + x) * 4 + 3)];
      write(out, i, role === BROW ? texel.map((c) => c * BROW_SHADE) : texel);
    }
  });
}

// the four cells round corner (gx, gy), as cornerMask reads them
const roundCorner = (gx: number, gy: number): [number, number][] => [
  [gx - 1, gy - 1],
  [gx, gy - 1],
  [gx - 1, gy],
  [gx, gy],
];

/** The ground a bank at corner (gx, gy) is made of: what most of its dry cells are, `ground` with none over the rest. */
export function bankLand(grid: Grid, gx: number, gy: number, wet: ReadonlySet<number>, ground: number): number {
  const count = new Map<number, number>([[ground, 0.5]]);
  for (const [x, y] of roundCorner(gx, gy)) {
    const tile = grid[y]?.[x];
    if (tile !== undefined && !wet.has(tile)) count.set(tile, (count.get(tile) ?? 0) + 1);
  }
  return [...count].reduce((most, next) => (next[1] > most[1] ? next : most))[0];
}

/** A piece of a liquid: where it lies on the map, px, and how far across and down it is. */
type Piece = readonly [x: number, y: number, size: number];

/** A piece for each cell of the pools in `grid`. */
export function poolPieces(grid: Grid, wet: ReadonlySet<number>): Piece[] {
  return grid.flatMap((row, y) => row.flatMap((tile, x): Piece[] => (wet.has(tile) ? [[x * TILE, y * TILE, TILE]] : [])));
}

/** A piece under each of the ground's corners that is cut round: a TUCK of the one dry cell at a corner with the pool on its other three. */
export function tuckPieces(grid: Grid, wet: ReadonlySet<number>): Piece[] {
  const pieces: Piece[] = [];
  for (let gy = 1; gy < grid.length; gy++)
    for (let gx = 1; gx < grid[0].length; gx++) {
      const dry = roundCorner(gx, gy).filter(([x, y]) => !wet.has(grid[y][x]));
      if (dry.length !== 1) continue;
      const [[x, y]] = dry;
      pieces.push([gx * TILE - (x < gx ? TUCK : 0), gy * TILE - (y < gy ? TUCK : 0), TUCK]);
    }
  return pieces;
}

/** How far each liquid's drawing has moved `ms` into the game, px across and down, a whole pixel at a time. */
const MOVES: Readonly<Record<Liquid, (ms: number) => readonly [number, number]>> = {
  // thick and very slow: it creeps one way, now held back and now let go
  lava: (ms) => [Math.floor(ms * 0.002 + Math.sin(ms / 2600) * 3), Math.round(Math.sin(ms / 4100) * 2)],
  // a pond has no current: it sways where it lies
  water: (ms) => [Math.round(Math.sin(ms / 1100) * 3), Math.round(Math.sin(ms / 1700 + 1) * 1.5)],
};

// Lays pieces of a liquid and moves the drawing on them, all of a scene's as
// one. Only where each reads its texture from changes: nothing is drawn again.
function flowOf(scene: Phaser.Scene, liquid: Liquid, tiles: string): (pieces: readonly Piece[]) => Phaser.GameObjects.TileSprite[] {
  let laid: Phaser.GameObjects.TileSprite[] = [];
  let [dx, dy] = [0, 0];
  const place = (): void => {
    for (const piece of laid) piece.setTilePosition(piece.x + dx, piece.y + dy);
  };
  if (!reducedMotion()) {
    const move = (time: number): void => {
      const [x, y] = MOVES[liquid](time);
      if (x === dx && y === dy) return;
      [dx, dy] = [x, y];
      place();
    };
    scene.events.on("update", move);
    scene.events.once("shutdown", () => scene.events.off("update", move));
  }
  return (pieces) => {
    for (const piece of laid) piece.destroy();
    const texture = flowTexture(scene, liquid, tiles);
    laid = pieces.map(([x, y, size]) => scene.add.tileSprite(x, y, size, size, texture).setOrigin(0));
    place();
    return laid;
  };
}

/** What layPools laid, as buildTerrainOverlays keeps its overlays (sceneCommon). */
export interface PoolOverlay {
  container: Phaser.GameObjects.Container;
  relay: (tx: number, ty: number) => (Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite)[];
}

/**
 * Lays the drawn water and lava of `grid` with their banks, on a map drawn from
 * tileset `tiles` over `ground`, and sets them moving; null, and nothing laid,
 * with no drawings. `relay` lays them again round a cell whose tile changed.
 */
export function layPools(scene: Phaser.Scene, grid: Grid, tiles: string, ground: number): PoolOverlay | null {
  const liquids = (Object.keys(LIQUIDS) as Liquid[]).filter((liquid) => tiles in LOOKS[liquid]);
  if (!groundDrawn() || liquids.length === 0) return null;
  const container = scene.add.container(0, 0).setDepth(TRANSITION_DEPTH);
  const lays = liquids.map((liquid) => ({ wet: LIQUIDS[liquid], lay: flowOf(scene, liquid, tiles) }));
  const flows = (): Phaser.GameObjects.TileSprite[] => {
    const pieces = lays.flatMap(({ wet, lay }) => lay([...poolPieces(grid, wet), ...tuckPieces(grid, wet)]));
    container.addAt(pieces, 0);
    return pieces;
  };
  const banks = (gx: number, gy: number): Phaser.GameObjects.Image[] =>
    liquids.flatMap((liquid) => {
      const mask = cornerMask(grid, gx, gy, LIQUIDS[liquid]);
      if (transitionTileIndex(mask) === null) return [];
      const key = bankTexture(scene, liquid, tiles, bankLand(grid, gx, gy, LIQUIDS[liquid], ground), ground);
      const look = (tileHash(gx, gy) >>> 3) % BANK_LOOKS;
      const frame = `${mask}-${look}`;
      const texture = scene.textures.get(key);
      if (!texture.has(frame)) texture.add(frame, 0, (mask - 1) * TILE, look * TILE, TILE, TILE);
      const image = scene.add.image(gx * TILE - TILE / 2, gy * TILE - TILE / 2, key, frame).setOrigin(0);
      container.add(image);
      return [image];
    });

  flows();
  for (let gy = 0; gy <= grid.length; gy++) for (let gx = 0; gx <= (grid[0]?.length ?? 0); gx++) banks(gx, gy);
  return {
    container,
    relay: (tx, ty) => [
      ...flows(),
      ...roundCorner(tx + 1, ty + 1).flatMap(([gx, gy]) => {
        for (const image of container.list.filter((o) => o.type === "Image") as Phaser.GameObjects.Image[])
          if (image.x === gx * TILE - TILE / 2 && image.y === gy * TILE - TILE / 2) image.destroy();
        return banks(gx, gy);
      }),
    ],
  };
}
