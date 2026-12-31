import Phaser from "phaser";
import { abyssResume } from "./abyss";
import { ACHIEVEMENTS, announceLooks, claimAchievements } from "./achievements";
import { Sfx } from "./audio";
import {
  buildTransitionLayer,
  dropImagesAt,
  pickVariant,
  ROAD_TEXTURE_KEY,
  relayTransitionCell,
  SHORE_TEXTURE_KEY,
  TRANSITION_DEPTH,
  tileHash,
} from "./autotile";
import { SKILLS, type Skill } from "./battleRules";
import { GAME_WIDTH } from "./config";
import { type EliteKind, rollElite } from "./elite";
import { warmFx } from "./fx";
import { econDay, GameState, onSaved } from "./gameState";
import { keyLetter } from "./keyLetter";
import {
  type MonsterZone,
  OBJECT_TILES,
  SOLID,
  T_GRASS,
  T_LAVA_A,
  T_LAVA_B,
  T_PATH,
  T_ROCK,
  T_SCORCH,
  T_TALL,
  T_WATER_A,
  T_WATER_B,
  TILE,
} from "./levels";
import { ENEMIES } from "./monsters";
import { faceByHeading, type MapLook, mapLook, startled, stepOn, walksOnMap } from "./monsterWalk";
import { nestSpent } from "./nest";
import { enterField, leaveFields, OMEN_REGION_NAMES, OMENS, omenEliteExtra, omenHere, omenOn } from "./omen";
import { meet, overrunLines, settleOverrun } from "./overrun";
import { peddlerRegion, peddlerSold } from "./peddler";
import {
  ART_PX,
  FIELD_TOAST_Y,
  holdToastsWhile,
  makeTexture,
  pumpToasts,
  readableCanvas,
  retroStyle,
  shadeTagsUnder,
  showToast,
  TOAST_LONGEST_UP_MS,
  tagShadeLines,
  texelsOf,
  toastShowing,
} from "./pixelart";
import { PixelText } from "./pixelText";
import { askBackdrop } from "./sceneryBackdrops";
import { layFloors, roadTexture } from "./sceneryFloors";
import { groundDrawn, layPools } from "./sceneryGround";
import { picturedLooks, SCENERY_INDEXES } from "./sceneryNature";
import { TILE_VARIANTS } from "./scenes/BootScene";
import { SHARDS_PER_REGION, type ShardRegion, shardsFound } from "./shards";
import { fieldStance } from "./sheetMonsters";
import { fieldHeroIdle, fieldHeroOn, fieldHeroWalk, SHEET_HERO, wantCuts } from "./sheets";
import { shrineSpent } from "./shrine";
import { SKILL_SHEET_KEYS } from "./skillFx";
import { TAG_DEPTH, tagInker } from "./tagInk";
import { TECH_SHEET_KEYS } from "./techFx";
import { TEMPER_CALM_MS, TEMPER_HAVEN, TEMPER_LEASH, TEMPER_LOSE, type Temper, temperOf } from "./temper";
import { raiseTitle } from "./ui/areaTitle";
import type { CompanionSprite } from "./ui/CompanionSprite";
import type { DialogueBox } from "./ui/DialogueBox";
import { keyNames } from "./ui/Gamepad";
import { helpOpen } from "./ui/HelpPopup";
import { placeHeroGear } from "./ui/HeroGear";
import type { Minimap } from "./ui/Minimap";
import { comeBack, fieldLevelUp, markUp, overrunHit, setOff, warmMoments } from "./ui/momentFx";
import { nightOver } from "./ui/NightOverlay";
import { STATUS_HUD_HEIGHT, type StatusHud } from "./ui/StatusHud";
import { wipeInNext, wipeOut } from "./ui/sceneWipe";
import { stand } from "./ui/standing";
import { hasTouchButtons, isTouchDevice, TAG_UNDER_BUTTON_ALPHA, tagUnderTouchButton } from "./ui/TouchControls";
import { type WarpWalker, warmWarp, warping, warpOut } from "./ui/warpFx";
import { showUnlockTip, type TipPlace, tipTold } from "./unlockTips";
import type { Weather } from "./weather";

type LastMove = "down" | "up" | "right" | "left";

const WALK_DIRECTIONS: readonly LastMove[] = ["down", "up", "right", "left"];
const WALK_FRAME_COUNT = 4;
const WALK_FRAME_RATE = 10;

// Every variant set starts with the base index the map data actually stores
// (TILE_VARIANTS.grass[0] === T_GRASS and so on), so the first entry doubles as
// the set's key and as the "plain" look.
const VARIANT_SETS: readonly (readonly number[])[] = [
  TILE_VARIANTS.grass,
  TILE_VARIANTS.waterA,
  TILE_VARIANTS.waterB,
  TILE_VARIANTS.path,
  TILE_VARIANTS.tree,
];
const VARIANTS_BY_BASE = new Map<number, readonly number[]>(VARIANT_SETS.map((set) => [set[0], set]));

/** Every index a base tile can end up rendering as, its variation frames included. */
function renderIndexes(base: number): readonly number[] {
  return VARIANTS_BY_BASE.get(base) ?? [base];
}

// Collision is split across the two layers below, so these two lists have to
// be exact: an index on both separates twice, an index on neither is walked
// straight through. Terrain keeps the solid *ground* (water); the object layer
// keeps the solid *objects* (tree, house). Variation frames are expanded into
// both, because putTileAt re-derives a tile's collision from its own layer's
// collide index list — paint a variant that was never registered and it turns
// walkable with nothing to warn you.
const SOLID_TERRAIN_INDEXES: number[] = [...SOLID].filter((tile) => !OBJECT_TILES.has(tile)).flatMap(renderIndexes);
const SOLID_OBJECT_INDEXES: number[] = [...[...OBJECT_TILES].filter((tile) => SOLID.has(tile)).flatMap(renderIndexes), ...SCENERY_INDEXES];

const TERRAIN_LAYER_DEPTH = 0;
/**
 * The object layer sits above the transition overlay (TRANSITION_DEPTH = 1),
 * which is the whole point of splitting the tilemap: the overlay may run its
 * rounded coastline/road edge straight through a tree's cell and the tree is
 * still drawn on top of it, intact. Anything in a scene that has to cover an
 * object tile (TownScene's house art) belongs above this.
 */
export const OBJECT_LAYER_DEPTH = TRANSITION_DEPTH + 1;

/** The two tilemap layers a roaming scene renders its map with, plus what fills in under an object. */
export interface TileLayers {
  /** Ground only — grass/water/path/tall grass/soil. Owns the collision for solid ground (water). */
  terrain: Phaser.Tilemaps.TilemapLayer;
  /** Trees and houses on a transparent background, empty (-1) everywhere else. Owns their collision. */
  objects: Phaser.Tilemaps.TilemapLayer;
  /** Ground index painted underneath an object tile — grass outdoors, cave floor in the dungeon. */
  ground: number;
  /** Lays the transition art (shore, road, frayed edges) again round cell (tx, ty), given its new ground: paintTile's. */
  relayOverlays: (tx: number, ty: number, ground: number) => void;
}

/**
 * Texture keys a map is drawn from. A scene can swap in a palette-swapped set
 * (SNOW_SKIN in art/tilesets.ts) baked from the same grids in the same order,
 * so every tile index, variation and transition mask keeps its meaning.
 */
export interface TileSkin {
  tiles: string;
  shore: string;
  road: string;
}

const DEFAULT_SKIN: TileSkin = { tiles: "tiles16", shore: SHORE_TEXTURE_KEY, road: ROAD_TEXTURE_KEY };

/** Tile index pairs the water tick swaps. Add a pair per water variation. */
export type TileSwapPair = readonly [number, number];

// waterA[i] and waterB[i] are the same ripple layout one row apart, so pairing
// them by position is what keeps the animation in phase.
export const WATER_TILE_PAIRS: readonly TileSwapPair[] = TILE_VARIANTS.waterA.map((a, i): TileSwapPair => [a, TILE_VARIANTS.waterB[i]]);

/**
 * Walkability read straight off `level`, the logical grid — the only place
 * that still knows a cell holds a tree or a house. Since those render on the
 * object layer, a terrain-layer lookup finds the *ground* under them and
 * happily calls it walkable, so nothing here may go through a tilemap layer.
 * Out of bounds is not walkable.
 */
export function isWalkableCell(level: readonly (readonly number[])[], tx: number, ty: number): boolean {
  const tile = level[ty]?.[tx];
  return tile !== undefined && !SOLID.has(tile);
}

// Where a fight's return may set the hero down (escapeFromZones): floor that
// is under none of `keepOff` (world points: the field's stones and stalls,
// which have bodies, and a seal's plates, which count a hero set down on one
// as a step and put the lit runes out)
export function isLandingCell(
  level: readonly (readonly number[])[],
  tx: number,
  ty: number,
  keepOff: readonly { x: number; y: number }[],
): boolean {
  return isWalkableCell(level, tx, ty) && !keepOff.some((p) => Math.floor(p.x / TILE) === tx && Math.floor(p.y / TILE) === ty);
}

/**
 * The grid the terrain layer actually renders: every object tile swapped for
 * the ground that shows under it, now that trees and houses draw on their own
 * layer with a transparent background.
 *
 * Everything that reasons about ground has to agree on this one grid — the
 * terrain layer, its variations and the transition overlays alike. Hand the
 * overlays `level` instead and they draw a coastline against a tile the ground
 * layer never painted (the dungeon, whose walls are trees over cave floor, is
 * where that shows up first).
 */
function terrainGrid(level: readonly (readonly number[])[], ground: number): number[][] {
  return level.map((row) => row.map((tile) => (OBJECT_TILES.has(tile) ? ground : tile)));
}

/**
 * Builds a scene's map as two tilemap layers off one Tilemap:
 *
 *   depth 0  terrain   ground tiles, water collision
 *   depth 1  overlay   transition art (buildTerrainOverlays, no physics)
 *   depth 2  objects   trees and houses, their collision
 *
 * The caller has to add a collider against *both* layers. `tint` is the value
 * the scene would have passed layer.setTint: a Phaser 4 TilemapLayer has no
 * readable tint to copy off, so it is threaded through here instead and every
 * piece of the map — ground, objects and transition art — gets graded together.
 * `skin` picks the textures all three are drawn from (see TileSkin).
 */
export function buildTileLayers(
  scene: Phaser.Scene,
  level: readonly (readonly number[])[],
  { ground = T_GRASS, tint, skin = DEFAULT_SKIN }: { ground?: number; tint?: number; skin?: TileSkin } = {},
): TileLayers {
  const groundGrid = terrainGrid(level, ground);
  const map = scene.make.tilemap({ data: groundGrid, tileWidth: TILE, tileHeight: TILE });
  const tileset = map.addTilesetImage(skin.tiles, skin.tiles, TILE, TILE)!;

  const terrain = map.createLayer(0, tileset, 0, 0)! as Phaser.Tilemaps.TilemapLayer;
  terrain.setDepth(TERRAIN_LAYER_DEPTH);
  // Registered before the first putTileAt below, never after: putTileAt reads
  // this list to decide whether the tile it just painted collides.
  terrain.setCollision(SOLID_TERRAIN_INDEXES);
  applyTileVariations(terrain, groundGrid);

  const objects = map.createBlankLayer("objects", tileset, 0, 0)! as Phaser.Tilemaps.TilemapLayer;
  objects.setDepth(OBJECT_LAYER_DEPTH);
  objects.setCollision(SOLID_OBJECT_INDEXES);
  const layers: TileLayers = { terrain, objects, ground, relayOverlays: () => undefined };
  for (let y = 0; y < level.length; y++) {
    const row = level[y];
    for (let x = 0; x < row.length; x++) if (OBJECT_TILES.has(row[x])) putObject(layers, x, y, row[x]);
  }

  // After the painting, not before: setTint stamps the colour onto each tile
  // it finds, so a cell still empty at that point would never be graded.
  if (tint !== undefined) {
    terrain.setTint(tint);
    objects.setTint(tint);
  }
  layers.relayOverlays = buildTerrainOverlays(scene, groundGrid, skin, ground, tint);
  return layers;
}

/**
 * Repaints one logical cell across both layers — the map editor's brush and
 * TownScene's landmark footprints are what call this. Keeps the pair
 * consistent: an object tile draws on the object layer with its ground filled
 * in underneath, anything else draws on the terrain layer and clears whatever
 * object stood above it. Collision comes back off each layer's collide index
 * list, which buildTileLayers registered the variation frames into as well.
 * The transition art round the cell is laid again from its new ground: left
 * as built, its opaque tiles half a tile off the grid kept covering their
 * quarters of the cell, and a brush showed only on the quarters none covered.
 *
 * `level` itself is the caller's to update — this only touches the render.
 */
export function paintTile(layers: TileLayers, tx: number, ty: number, index: number): void {
  const isObject = OBJECT_TILES.has(index);
  const ground = isObject ? layers.ground : index;
  layers.terrain.putTileAt(pickVariant(renderIndexes(ground), tx, ty), tx, ty);
  // -1 rather than removeTileAt: it keeps the same Tile object (and so the
  // scene's tint) instead of dropping in a fresh untinted one.
  if (isObject) putObject(layers, tx, ty, index);
  else layers.objects.putTileAt(-1, tx, ty);
  layers.relayOverlays(tx, ty, ground);
}

function putObject(layers: TileLayers, tx: number, ty: number, index: number): void {
  const { width, height } = layers.objects.layer;
  const border = tx === 0 || ty === 0 || tx === width - 1 || ty === height - 1;
  const pictured = picturedLooks(layers.objects.tileset[0].name, index, border);
  let looks = pictured ?? renderIndexes(index);
  // two of the same boulder side by side are a stamp
  if (pictured && index === T_ROCK) {
    const beside = layers.objects.getTileAt(tx - 1, ty)?.index;
    looks = looks.filter((look) => look !== beside);
  }
  layers.objects.putTileAt(pickVariant(looks, tx, ty), tx, ty);
}

/**
 * Repaints a render layer with one deterministic variation per cell, so the
 * same speckle stops landing on every tile of the same terrain. `level` (the
 * logical grid the map file, the minimap and the F2 editor all read) is left
 * alone — only the layer's rendered indexes change, and `pickVariant` hashes
 * the coordinates, so a scene restart repaints the identical pattern.
 */
function applyTileVariations(layer: Phaser.Tilemaps.TilemapLayer, grid: readonly (readonly number[])[]): void {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const variants = VARIANTS_BY_BASE.get(row[x]);
      if (variants) layer.putTileAt(pickVariant(variants, x, y), x, y);
    }
  }
}

export const WATER_ANIM_DELAY = 400;

/**
 * Swap every water tile in the layer to its partner index on a loop, which is
 * what makes the water ripple. Each pair swaps both ways and a tile is visited
 * once per tick, so overlapping pairs can never double-swap back to the start.
 * The drawn pools lie over those tiles and move on their own (layPools).
 */
export function startWaterAnimation(
  scene: Phaser.Scene,
  layer: Phaser.Tilemaps.TilemapLayer,
  pairs: readonly TileSwapPair[] = WATER_TILE_PAIRS,
  delay = WATER_ANIM_DELAY,
): void {
  if (groundDrawn()) return;
  const nextIndex = new Map<number, number>();
  for (const [a, b] of pairs) {
    nextIndex.set(a, b);
    nextIndex.set(b, a);
  }
  scene.time.addEvent({
    delay,
    loop: true,
    callback: () => {
      layer.forEachTile((tile) => {
        const swapped = nextIndex.get(tile.index);
        if (swapped !== undefined) tile.index = swapped;
      });
    },
  });
}

// The two terrain pairs that own transition art. Both read the *ground* grid,
// which only ever holds base indexes, so variation frames can't confuse them.
const SHORE_IDS: ReadonlySet<number> = new Set([T_WATER_A, T_WATER_B]);
const ROAD_IDS: ReadonlySet<number> = new Set([T_PATH]);

/**
 * Draws the coastline and road-edge overlays over an already-built terrain
 * layer, the drawn pools and floors in the place of the shore, the crust and
 * the zones' frayed edges where there are drawings (sceneryGround.ts,
 * sceneryFloors.ts). Purely decorative:
 * Containers of Images at TRANSITION_DEPTH
 * (above the terrain layer, below the object layer and every shadow and
 * actor) with no physics of their own, so walkability still comes from the
 * tilemap layers alone. The scene owns them — a restart tears the old ones
 * down with the rest of the display list.
 *
 * Returns TileLayers.relayOverlays, which keeps `groundGrid` (its own copy,
 * terrainGrid's) in step with a painted cell and lays each overlay again
 * round it.
 */
function buildTerrainOverlays(
  scene: Phaser.Scene,
  groundGrid: number[][],
  skin: TileSkin,
  ground: number,
  tint?: number,
): TileLayers["relayOverlays"] {
  const transition = (textureKey: string, ids: ReadonlySet<number>): Overlay => {
    const container = buildTransitionLayer(scene, groundGrid, textureKey, ids);
    return { container, relay: (tx, ty) => relayTransitionCell(container, groundGrid, tx, ty, textureKey, ids) };
  };
  const floors = layFloors(scene, groundGrid, skin.tiles, ground);
  const pools = layPools(scene, groundGrid, skin.tiles, ground);
  const overlays: Overlay[] = [
    ...(floors ? [floors] : []),
    pools ?? transition(skin.shore, SHORE_IDS),
    transition(roadTexture(scene, skin), ROAD_IDS),
    // monster zones fray into the open ground round them, and the ground
    // crusts over a lava pool's edge (the volcano's ash)
    ...(floors ? [] : [buildFrayedEdges(scene, groundGrid, skin.tiles, ZONE_MARKERS, new Set([ground]), FRINGE_BLADES, "blades")]),
    ...(pools ? [] : [buildFrayedEdges(scene, groundGrid, skin.tiles, new Set([ground]), LAVA_IDS, CRUST_LUMPS, "crust")]),
  ];
  // The cave/forest/snow grade their whole terrain with a tint, and a Phaser 4
  // TilemapLayer has no readable tint to copy — so the caller hands over the
  // same value it gave setTint and the transition art gets graded with the
  // ground instead of sitting on it at full brightness.
  const grade = (images: readonly Phaser.GameObjects.GameObject[]): void => {
    if (tint === undefined) return;
    for (const image of images) (image as Phaser.GameObjects.Image).setTint(tint);
  };
  for (const overlay of overlays) grade(overlay.container.list);
  return (tx, ty, tile) => {
    groundGrid[ty][tx] = tile;
    for (const overlay of overlays) grade(overlay.relay(tx, ty));
  };
}

// One overlay of buildTerrainOverlays: its images, and how to lay them again
// round a cell whose ground changed, giving back the ones it added.
interface Overlay {
  container: Phaser.GameObjects.Container;
  relay: (tx: number, ty: number) => readonly Phaser.GameObjects.GameObject[];
}

// The four sides of a cell a frayed edge can cross: step to the neighbour,
// and the turn that faces a fringe (drawn rising from its bottom edge) into it.
const FRAY_SIDES = [
  [0, -1, 0],
  [1, 0, 90],
  [0, 1, 180],
  [-1, 0, 270],
] as const;

// Monster-zone markings: the town's, forest's and snow's tall grass, the
// volcano's scorch. Each gets a frayed edge (buildFrayedEdges).
const ZONE_MARKERS: ReadonlySet<number> = new Set([T_TALL, T_SCORCH]);
const LAVA_IDS: ReadonlySet<number> = new Set([T_LAVA_A, T_LAVA_B]);
// Heights in 2px cells (ART_PX), one per 2px column along a tile edge, up to
// six (12px) and low at both ends so the two sides of a corner don't run into
// each other. Pointed blades for grass; rounder lumps for the ash crusting
// over lava (the 4px lumps they were, halved and smoothed between columns).
// On 4px columns every blade was a square-topped 4px bar.
const FRINGE_BLADES = [
  [0, 1, 3, 1, 0, 2, 5, 3, 1, 2, 4, 6, 3, 1, 0, 1, 3, 5, 2, 0, 2, 4, 1, 3, 6, 4, 1, 0, 2, 3, 1, 0],
  [0, 2, 1, 0, 3, 6, 4, 2, 0, 1, 3, 2, 5, 3, 1, 4, 6, 3, 1, 0, 2, 4, 3, 1, 2, 5, 4, 2, 1, 3, 1, 0],
  [0, 1, 2, 5, 3, 1, 0, 2, 4, 6, 2, 1, 3, 1, 0, 2, 5, 4, 1, 3, 6, 3, 1, 0, 1, 4, 2, 1, 3, 2, 1, 0],
];
const CRUST_LUMPS = [
  [0, 1, 2, 3, 4, 4, 4, 5, 6, 6, 6, 6, 5, 4, 3, 2, 2, 3, 4, 5, 6, 6, 6, 6, 5, 4, 4, 4, 3, 2, 1, 0],
  [0, 1, 3, 4, 4, 4, 3, 2, 2, 3, 4, 5, 6, 6, 6, 6, 6, 6, 5, 4, 3, 2, 2, 3, 4, 4, 4, 4, 3, 2, 1, 0],
  [1, 2, 2, 3, 4, 5, 6, 6, 6, 6, 5, 4, 4, 4, 3, 3, 4, 4, 4, 5, 6, 6, 5, 4, 3, 2, 2, 2, 2, 2, 1, 0],
];

// A tile cut down to the shape `heights` rises from its bottom edge, taken
// from the skin's own baked tile so every season and region frays in its own
// colours. Baked once per skin, tile and shape; textures outlive a restart.
function fringeTexture(scene: Phaser.Scene, tilesKey: string, tile: number, heights: readonly number[], key: string): string {
  if (scene.textures.exists(key)) return key;
  const src = scene.textures.get(tilesKey).getSourceImage() as HTMLCanvasElement;
  const tex = scene.textures.createCanvas(key, TILE, TILE);
  if (!tex) return key;
  const ctx = tex.getContext();
  ctx.drawImage(src, tile * TILE, 0, TILE, TILE, 0, 0, TILE, TILE);
  heights.forEach((h, col) => {
    ctx.clearRect(col * ART_PX, 0, ART_PX, TILE - h * ART_PX);
  });
  tex.refresh();
  return key;
}

/**
 * A ragged edge between two terrains with no transition art: on every `into`
 * cell beside a `from` one, the `from` tile reaches in from the shared edge
 * (turned to face it) in one of `shapes`, so the boundary stops being a ruled
 * line — a monster zone's grass fraying into the meadow, ash crusting over a
 * lava pool. Over the road and shore overlays, under the object layer.
 */
function buildFrayedEdges(
  scene: Phaser.Scene,
  groundGrid: readonly (readonly number[])[],
  tilesKey: string,
  from: ReadonlySet<number>,
  into: ReadonlySet<number>,
  shapes: readonly (readonly number[])[],
  name: string,
): Overlay {
  const container = scene.add.container(0, 0).setDepth(TRANSITION_DEPTH);
  const variants = shapes.map((_, i) => i);
  // what cell (x, y) frays into its neighbour across `side`, or null
  const fringe = (x: number, y: number, [dx, dy, angle]: (typeof FRAY_SIDES)[number]): Phaser.GameObjects.Image | null => {
    const tile = groundGrid[y]?.[x];
    const nx = x + dx;
    const ny = y + dy;
    const next = groundGrid[ny]?.[nx];
    if (tile === undefined || !from.has(tile) || next === undefined || !into.has(next)) return null;
    const v = pickVariant(variants, x * 2 + dx, y * 2 + dy);
    const key = fringeTexture(scene, tilesKey, tile, shapes[v], `${tilesKey}-${name}-${tile}-${v}`);
    return scene.add.image(nx * TILE + TILE / 2, ny * TILE + TILE / 2, key).setAngle(angle);
  };
  for (let y = 0; y < groundGrid.length; y++) {
    for (let x = 0; x < groundGrid[y].length; x++) {
      for (const side of FRAY_SIDES) {
        const image = fringe(x, y, side);
        if (image) container.add(image);
      }
    }
  }
  // A cell's ground decides the fringes drawn on it and on its four
  // neighbours, so those five cells are cleared and drawn again: each from
  // every side a fringe can reach it across.
  const relay = (tx: number, ty: number): Phaser.GameObjects.Image[] =>
    [[tx, ty], ...FRAY_SIDES.map(([dx, dy]) => [tx + dx, ty + dy])].flatMap(([nx, ny]) => {
      dropImagesAt(container, nx * TILE + TILE / 2, ny * TILE + TILE / 2);
      const added: Phaser.GameObjects.Image[] = [];
      for (const side of FRAY_SIDES) {
        const image = fringe(nx - side[0], ny - side[1], side);
        if (!image) continue;
        container.add(image);
        added.push(image);
      }
      return added;
    });
  return { container, relay };
}

// Border dressing (addBorderDressing): a darker filler between neighbouring
// wall objects, a hair outward, behind them; and in front, now and then, a
// full one or a small one (a shrub, a stone, half a wall tile) set in toward
// the field.
const BORDER_BACK_DEPTH = OBJECT_LAYER_DEPTH - 0.2;
const BORDER_FRONT_DEPTH = OBJECT_LAYER_DEPTH + 0.2;
const BORDER_BACK_SHADE = 0.72;
// how far the near-side clumps reach toward the walkable ground, in tiles
const BORDER_FRONT_REACH = 0.45;

const shade = (f: number): number => {
  const c = (shift: number): number => Math.round(0xff * f) << shift;
  return c(16) | c(8) | c(0);
};

// one tile of a baked tileset as an image frame, named the way autotile names
// its transition frames so the two never register the same tile twice
function tileFrame(scene: Phaser.Scene, textureKey: string, index: number): string {
  const key = `${textureKey}#${index}`;
  const texture = scene.textures.get(textureKey);
  if (!texture.has(key)) texture.add(key, 0, index * TILE, 0, TILE, TILE);
  return key;
}

// halfTile keeps a tile's most saturated colour through its 2x2 blocks when
// it covers no more than this share of the tile
const ACCENT_SHARE = 0.03;

/**
 * Tile `index` of a tileset (32 cells, ART_PX) at half its size: 16 cells,
 * still ART_PX, a texture of its own kept for the page. Each cell is one 2x2
 * block of the tile's: the tile's outline (its darkest colour) where the block
 * meets the empty space round it, so the outline stays whole; else its accent
 * where the block has any, so a line one or two cells wide stays a line;
 * else the colour most of the block is, the darker of two on a tie; empty
 * where most of it is. The accent is the tile's most saturated colour when it
 * is a rare one (ACCENT_SHARE): the boulder's lava crack (1.5% of it, chroma
 * 222), which the majority dropped from block after block. No tree has one:
 * their most saturated colour is a canopy tone, 15-19% of the tile, and the
 * cave's crack is a dark grey seam.
 *
 * The dressing used to setScale() the tile (0.55-1.19), which stretched its
 * 2px cells to 1.1-2.4px and drew uneven 1px and 3px steps along every wall.
 * Resampled to round(32 x scale) cells instead, it doubled or dropped rows and
 * columns of the drawing: outlines two cells thick or broken, the boulder's
 * crack three cells wide. So the dressing has two sizes, the tile as drawn
 * and this half.
 *
 * The tile's texels are read off the tileset's own canvas, a read-frequently
 * one (makeTilesetTexture). On a GPU canvas the first read of a tileset waited
 * on the GPU, 1-7ms of a map's first create (the forest's 4-7ms, the
 * volcano's 5-7ms; 0.3ms or less now).
 */
function halfTile(scene: Phaser.Scene, textureKey: string, index: number): { key: string; frame?: string } {
  const key = `${textureKey}#${index}@half`;
  if (scene.textures.exists(key)) return { key };
  const source = scene.textures.get(textureKey).getSourceImage() as HTMLCanvasElement;
  const data = texelsOf(source, index * TILE, 0, TILE, TILE);
  if (!data) return { key: textureKey, frame: tileFrame(scene, textureKey, index) };
  const cells = TILE / ART_PX;
  // the colour (RGBA as one number, 0 for empty) of cell (x, y) of the tile
  const cell = (x: number, y: number): number => {
    const j = (y * ART_PX * TILE + x * ART_PX) * 4;
    return data[j + 3] ? ((data[j] << 24) | (data[j + 1] << 16) | (data[j + 2] << 8) | 0xff) >>> 0 : 0;
  };
  const luma = (c: number): number => 0.299 * (c >>> 24) + 0.587 * ((c >>> 16) & 255) + 0.114 * ((c >>> 8) & 255);
  const chroma = (c: number): number => {
    const rgb = [c >>> 24, (c >>> 16) & 255, (c >>> 8) & 255];
    return Math.max(...rgb) - Math.min(...rgb);
  };
  let outline = 0;
  const tally = new Map<number, number>();
  for (let y = 0; y < cells; y++)
    for (let x = 0; x < cells; x++) {
      const c = cell(x, y);
      if (!c) continue;
      tally.set(c, (tally.get(c) ?? 0) + 1);
      if (!outline || luma(c) < luma(outline)) outline = c;
    }
  const solidCells = [...tally.values()].reduce((a, b) => a + b, 0);
  const [vivid = 0, vividCells = 0] = [...tally].sort((a, b) => chroma(b[0]) - chroma(a[0]))[0] ?? [];
  const accent = vividCells <= solidCells * ACCENT_SHARE ? vivid : 0;
  const half = cells / 2;
  const size = half * ART_PX;
  const canvas = readableCanvas(size, size);
  const ctx = canvas.getContext("2d");
  if (!ctx) return { key: textureKey, frame: tileFrame(scene, textureKey, index) };
  const out = ctx.createImageData(size, size);
  for (let ty = 0; ty < half; ty++)
    for (let tx = 0; tx < half; tx++) {
      const block = [cell(2 * tx, 2 * ty), cell(2 * tx + 1, 2 * ty), cell(2 * tx, 2 * ty + 1), cell(2 * tx + 1, 2 * ty + 1)];
      const solid = block.filter((c) => c);
      let pick = 0;
      if (solid.length >= 2) {
        if (solid.length < 4 && solid.includes(outline)) pick = outline;
        else if (accent && solid.includes(accent)) pick = accent;
        else {
          const count = new Map<number, number>();
          for (const c of solid) count.set(c, (count.get(c) ?? 0) + 1);
          pick = [...count].sort((a, b) => b[1] - a[1] || luma(a[0]) - luma(b[0]))[0][0];
        }
      }
      for (let dy = 0; dy < ART_PX; dy++)
        for (let dx = 0; dx < ART_PX; dx++) {
          const i = ((ty * ART_PX + dy) * size + tx * ART_PX + dx) * 4;
          out.data.set([pick >>> 24, (pick >>> 16) & 255, (pick >>> 8) & 255, pick & 255], i);
        }
    }
  ctx.putImageData(out, 0, 0);
  scene.textures.addCanvas(key, canvas);
  return { key };
}

// where to put an image `px` px a side so its top-left corner, and so every
// cell, sits on the 2px grid: the nearest centre to `at` that does
const onGrid = (at: number, px: number): number => Math.round((at - px / 2) / ART_PX) * ART_PX + px / 2;

/**
 * Dresses a field's outer wall — the ring of trees or rocks round its edge —
 * so it reads as a wood or a rock face instead of one object stamped every
 * tile: behind the ring, a darker one between each pair; in front, here and
 * there a second rank or a shrub or stone (the wall tile at half size), set
 * in toward the field on the north, west and east (never the south, where it
 * would be drawn under a hero standing behind it). Drawn from the skin's own
 * wall tile, so seasons follow; picked by coordinate hash, so a cell always
 * dresses the same. Nothing collides — the walkable ground is exactly what it
 * was — and nothing is put within two tiles of `clear` (the exit gap and its
 * sign, the cave mouth).
 */
export function addBorderDressing(
  scene: Phaser.Scene,
  level: readonly (readonly number[])[],
  skin: TileSkin = DEFAULT_SKIN,
  clear: ReadonlyArray<{ x: number; y: number }> = [],
): void {
  const h = level.length;
  const w = level[0]?.length ?? 0;
  const near = (x: number, y: number): boolean =>
    clear.some((p) => Math.abs(Math.floor(p.x / TILE) - x) <= 2 && Math.abs(Math.floor(p.y / TILE) - y) <= 2);
  // a wall tile, whole or at half size, its centre moved at most a pixel so
  // its cells sit on the 2px grid. A grid may be turned round for one more
  // look; a picture has its light from the left, and looks of its own, those
  // of the wall itself in the rank behind, which is there to fill it
  const dress = (tile: number, hash: number, half: boolean, behind: boolean, x: number, y: number): Phaser.GameObjects.Image => {
    const pictured = picturedLooks(skin.tiles, tile, behind);
    const looks = pictured ?? renderIndexes(tile);
    const index = looks[hash % looks.length];
    const { key, frame } = half ? halfTile(scene, skin.tiles, index) : { key: skin.tiles, frame: tileFrame(scene, skin.tiles, index) };
    const px = half ? TILE / 2 : TILE;
    const turned = !pictured && ((hash >>> (behind ? 6 : 5)) & 1) === 1;
    return scene.add.image(onGrid(x, px), onGrid(y, px), key, frame).setFlipX(turned);
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x > 0 && y > 0 && x < w - 1 && y < h - 1) continue;
      const tile = level[y][x];
      if (!OBJECT_TILES.has(tile) || near(x, y)) continue;
      const hash = tileHash(x, y);
      // along the edge, and in toward the field
      const [ax, ay] = y === 0 || y === h - 1 ? [1, 0] : [0, 1];
      const [ix, iy] = y === 0 ? [0, 1] : y === h - 1 ? [0, -1] : x === 0 ? [1, 0] : [-1, 0];
      const cx = x * TILE + TILE / 2;
      const cy = y * TILE + TILE / 2;
      const nx = x + ax;
      const ny = y + ay;
      if (hash % 3 !== 0 && OBJECT_TILES.has(level[ny]?.[nx] ?? -1) && !near(nx, ny)) {
        dress(tile, hash >>> 3, false, true, cx + (ax * TILE) / 2 - ix * 12, cy + (ay * TILE) / 2 - iy * 12)
          .setTint(shade(BORDER_BACK_SHADE))
          .setDepth(BORDER_BACK_DEPTH);
      }
      const front = (hash >>> 12) % 5;
      const corner = (x === 0 || x === w - 1) && (y === 0 || y === h - 1);
      // in a deep wall (the ABYSS's) it would stand on more wall, lit
      const onWall = level[y + iy]?.[x + ix] === T_ROCK;
      if (iy === -1 || corner || front > 2 || onWall) continue;
      const small = front > 0;
      const jitter = ((hash >>> 15) % 25) - 12;
      const reach = small ? BORDER_FRONT_REACH + 0.1 : BORDER_FRONT_REACH;
      dress(tile, hash >>> 18, small, false, cx + ix * TILE * reach + ax * jitter, cy + iy * TILE * reach + ay * jitter)
        .setTint(shade(small ? 0.85 : 0.95))
        .setDepth(BORDER_FRONT_DEPTH);
    }
  }
}

/**
 * Register the four-direction hero walk cycles. Animations live on the global
 * anims manager, so the exists() guard keeps re-entering a scene cheap.
 */
export function createWalkAnimations(scene: Phaser.Scene): void {
  const sheet = fieldHeroOn(scene);
  for (const dir of WALK_DIRECTIONS) {
    const key = `walk-${dir}`;
    if (scene.anims.exists(key)) continue;
    // the hero's sprite sheet (sheets.ts) has its own frames and pace a way
    const walk = sheet ? fieldHeroWalk(dir) : null;
    const frames: Phaser.Types.Animations.AnimationFrame[] = walk
      ? walk.frames.map((frame) => ({ key: frame }))
      : Array.from({ length: WALK_FRAME_COUNT }, (_, i) => ({ key: `hero-${dir}-${i}` }));
    scene.anims.create({ key, frames, frameRate: walk?.rate ?? WALK_FRAME_RATE, repeat: -1 });
  }
}

/** The map hero's texture stood facing `way`: its sprite sheet's (sheets.ts) where it has one. */
export const heroIdleTexture = (scene: Phaser.Scene, way: LastMove): string =>
  fieldHeroOn(scene) ? fieldHeroIdle(way) : `hero-idle-${way}`;

/**
 * The map hero's body: 40x32 from its sprite's middle down, whatever the
 * size of its texture (the grid's 64px, a sprite sheet's cell, whose feet
 * are as far under the middle: scripts/pack-sheets.py `feet`).
 */
export function setHeroBody(hero: Phaser.Physics.Arcade.Sprite): void {
  hero.body?.setSize(40, 32).setOffset((hero.width - 40) / 2, hero.height / 2);
}

// px a second on each axis, so a diagonal is that on both
const WALK_SPEED = 240;

/** What goes about a map with the hero: its shadow, the companion, the gear drawn over it. */
export interface HeroFollowers {
  shadow: Phaser.GameObjects.Ellipse;
  companion: CompanionSprite;
  weapon: Phaser.GameObjects.Sprite;
  shield: Phaser.GameObjects.Sprite;
}

/**
 * The hero's walk on a map: the arrows or HJKL, the walk cycle of the way
 * it goes (up or down wins a diagonal) and, stood still, the idle frame of
 * the way it last went, which the gear is placed for too (placeHeroGear).
 * Built in create(), where the scene's other keys are, on a hero that
 * starts facing down; its keys go at the scene's shutdown.
 */
export class HeroWalk implements WarpWalker {
  private facing: LastMove = "down";
  readonly hero: Phaser.Physics.Arcade.Sprite;
  private readonly followers: HeroFollowers;
  // a warp has the hero (warpFx.ts): stood, whatever is held
  private held = false;
  private readonly keys: Record<LastMove, Phaser.Input.Keyboard.Key[]>;

  constructor(scene: Phaser.Scene, hero: Phaser.Physics.Arcade.Sprite, followers: HeroFollowers) {
    this.hero = hero;
    this.followers = followers;
    const kb = scene.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    const [left, right, up, down, h, j, k, l] = [K.LEFT, K.RIGHT, K.UP, K.DOWN, K.H, K.J, K.K, K.L].map((code) => kb.addKey(code));
    this.keys = { left: [left, h], right: [right, l], up: [up, k], down: [down, j] };
  }

  /**
   * A frame's walk, and the shadow, the companion and the gear after it;
   * whether the hero walked. `still` (the scene has begun to leave) stands
   * the hero whatever is held.
   */
  step(still = false): boolean {
    const held = (way: LastMove): boolean => this.keys[way].some((key) => key.isDown);
    let vx = 0;
    let vy = 0;
    if (!still && !this.held) {
      if (held("left")) vx = -WALK_SPEED;
      else if (held("right")) vx = WALK_SPEED;
      if (held("up")) vy = -WALK_SPEED;
      else if (held("down")) vy = WALK_SPEED;
    }
    this.hero.setVelocity(vx, vy);
    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      if (Math.abs(vx) > Math.abs(vy)) this.facing = vx < 0 ? "left" : "right";
      else this.facing = vy < 0 ? "up" : "down";
      this.hero.anims.play(`walk-${this.facing}`, true);
    } else {
      this.idle();
    }
    const { shadow, companion } = this.followers;
    shadow.setPosition(this.hero.x, this.hero.y + 28);
    companion.update(this.hero.x, this.hero.y);
    this.placeGear();
    return moving;
  }

  /** The way the hero looks: the way it last walked. */
  faces(): LastMove {
    return this.facing;
  }

  /** Stopped where it stands, its walk cycle frozen: under a panel, a talk or the help. */
  halt(): void {
    this.hero.setVelocity(0, 0);
    this.hero.anims.stop();
  }

  /** Stopped and turned to the idle frame of the way it last went. */
  idle(): void {
    this.halt();
    this.hero.setTexture(heroIdleTexture(this.hero.scene, this.facing));
  }

  // the gear in the hero's hands; none over the sprite sheet's hero, whose frames are whole pictures
  private placeGear(): void {
    const { weapon, shield } = this.followers;
    if (fieldHeroOn(this.hero.scene)) {
      weapon.setVisible(false);
      shield.setVisible(false);
    } else placeHeroGear(weapon, shield, this.hero, this.facing);
  }

  /**
   * A warp's (warpFx.ts): the hero stood and turned to the camera, the one
   * pose its sheets are baked from, gear and all, till the walk is given back.
   */
  hold(on: boolean): void {
    this.held = on;
    if (!on) return;
    this.facing = "down";
    this.idle();
    this.placeGear();
  }

  /** The hero, its shadow and gear, and its companion (as the hero unless given): as a warp shows them. */
  setAlpha(alpha: number, companion = alpha): void {
    const { shadow, weapon, shield } = this.followers;
    for (const o of [this.hero, shadow, weapon, shield]) o.setAlpha(alpha);
    this.followers.companion.setAlpha(companion);
  }
}

// How long an area's title (scrollFactor 0, just under the HUD) stays up after
// entry: it covers the map's rows 0-1 while the camera sits at the top.
const AREA_TITLE_HOLD_MS = 2600;
const AREA_TITLE_FADE_MS = 600;

/**
 * Fades a map tag in once the area title (fadeAreaTitle) has faded out. On
 * entry the camera is at the top of the map or by the stair the hero came
 * in on, where a tag there and the title would print over each other;
 * fading in as the title faded out, both showed half through.
 */
export function fadeInAfterAreaTitle(scene: Phaser.Scene, target: PixelText): void {
  target.setAlpha(0);
  scene.tweens.add({ targets: target, alpha: 1, delay: AREA_TITLE_HOLD_MS + AREA_TITLE_FADE_MS, duration: AREA_TITLE_FADE_MS });
}

/**
 * Floating "TOWN" marker over a sub-map's exit zone, so the way back home is
 * visible from a distance. Sits under the player (depth 10) but over terrain.
 * Every exit is on row 1, so the label is set 8px lower than a tile above the
 * exit: at the top of its 8px bob it used to touch the map's top edge (y=0),
 * past the label-inside-the-map rule now that row 0 can scroll into view.
 * It comes in after the area title (fadeInAfterAreaTitle), while the hero is
 * standing right by the exit anyway; with `titled` false (back from a fight,
 * no title shown) it is just there.
 */
export function addTownExitLabel(scene: Phaser.Scene, x: number, y: number, titled = true): void {
  const label = scene.add
    .pixelText(x, y - TILE + 8, "TOWN", retroStyle(5, "#ffd166"))
    .setOrigin(0.5, 1)
    .setStroke("#1a1028", 4)
    .setDepth(9);
  scene.tweens.add({ targets: label, y: label.y - 8, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  if (titled) fadeInAfterAreaTitle(scene, label);
}

/**
 * While `up()` holds — a panel, the help or a talk up — the map's name tags
 * go and the scene's toasts wait (pixelart.holdToastsWhile).
 *
 * Tags: panels are translucent, so a tag behind one showed through as ghost
 * letters among its lines ("HUNT 5 SLIMES" over SLIMES), and a talk's name
 * plate sat right on them; neither needs a tag. They are every world-space
 * text the scene holds when it first updates, and every world-space
 * container with text in it — notes made later, like a chest's "+GOLD",
 * aren't — put back to full when `up()` ends.
 * Hidden again every frame: the TOWN sign's fade-in tween, still running
 * when a panel opened just after arriving, brought it back under the panel.
 * `shown` runs each frame they're up, after that, for a scene's own fades.
 *
 * Toasts: an unlock tip or achievement printed over a panel's title hid
 * both; news now comes out once the panel closes (pixelart's toastHolds).
 *
 * With no panel up, a toast dims the tags on its line as it comes in (to
 * 1 - its alpha, after `shown`) and gives them back as it goes: a tag text
 * whose box meets the toast's, widened two of its glyphs a side (closer than
 * that, two lines on one row read as one phrase). Its line is fixed on the
 * screen and the map scrolls under it, so where the camera stood a tag sat
 * in it: the town's line (y 100..124) ran over BLACKSMITH as "BLAOVERRUN
 * SLIME", and FISHING, half under the HUD, met "TODAY: CALM DAY ...". Every
 * field's line (y 176) is the same toast, so one place covers them all.
 *
 * The other lines fixed on a field's screen for its first seconds do the
 * same while they show (pixelart's shadeTagsUnder): its title, the line of
 * what it still holds under it (areaLeft) and the weather caption, and the
 * town's HOME hint while the hero stands at the door (TownScene). Walking
 * down from the cave's entry, the line's SHRINE lay on the SEAL tag at 1.8s,
 * and THE CAVE crossed it before (2026-11). A tag under two lines, or a line
 * and a touch button, takes the least of what each allows.
 *
 * On a touch screen a tag under one of its buttons (the d-pad, Z, ESC, the
 * MENU column) steps back the same way, to TAG_UNDER_BUTTON_ALPHA
 * (ui/TouchControls.ts, where the cases are): the disc's own 0.5 black left
 * it reading into the button's glyph.
 */
type MapTag = PixelText | Phaser.GameObjects.Container;
const isText = (o: Phaser.GameObjects.GameObject): o is PixelText => o instanceof PixelText;
const isMapTag = (o: Phaser.GameObjects.GameObject): o is MapTag =>
  (isText(o) && o.scrollFactorX === 1) || (o instanceof Phaser.GameObjects.Container && o.scrollFactorX === 1 && o.list.some(isText));
// two of the toast's retroStyle(5) glyphs, and a little over and under
const TOAST_TAG_PAD_X = 40;
const TOAST_TAG_PAD_Y = 4;

// the tags on the toast's line now, or on one of the lines marked with
// pixelart's shadeTagsUnder (a field's title, the line under it, the weather
// caption), with the alpha each may show at most: the least of 1 - each
// line's alpha it is under
function tagsUnderLines(scene: Phaser.Scene, tags: MapTag[]): Map<PixelText, number> {
  const under = new Map<PixelText, number>();
  const toast = scene.children.getByName("__toast") as PixelText | null;
  // the lines are fixed to the screen; a tag's box is in the world
  const cam = scene.cameras.main;
  for (const line of [toast, ...tagShadeLines(scene)]) {
    if (!line?.visible || line.alpha <= 0 || !line.text) continue;
    const box = line.getBounds();
    const left = box.x - TOAST_TAG_PAD_X + cam.scrollX;
    const right = box.right + TOAST_TAG_PAD_X + cam.scrollX;
    const top = box.y - TOAST_TAG_PAD_Y + cam.scrollY;
    const bottom = box.bottom + TOAST_TAG_PAD_Y + cam.scrollY;
    for (const tag of tags) {
      if (!isText(tag) || !tag.visible) continue;
      const b = tag.getBounds();
      if (b.right > left && b.x < right && b.bottom > top && b.y < bottom) under.set(tag, Math.min(under.get(tag) ?? 1, 1 - line.alpha));
    }
  }
  return under;
}

// ...and those under a touch button now, at most TAG_UNDER_BUTTON_ALPHA (none on a keyboard)
function tagsUnderButtons(scene: Phaser.Scene, tags: MapTag[], under: Map<PixelText, number>): void {
  if (!hasTouchButtons(scene)) return;
  const cam = scene.cameras.main;
  for (const tag of tags) {
    if (!isText(tag) || !tag.visible) continue;
    const b = tag.getBounds();
    if (!tagUnderTouchButton(scene, b.x - cam.scrollX, b.y - cam.scrollY, b.width, b.height)) continue;
    under.set(tag, Math.min(under.get(tag) ?? 1, TAG_UNDER_BUTTON_ALPHA));
  }
}

export function whilePanelUp(scene: Phaser.Scene, up: () => boolean, shown?: () => void): void {
  holdToastsWhile(scene, up);
  let tags: MapTag[] | null = null;
  // the name tags among them: over the dark, in the ink it leaves them
  // (tagInk.ts). The labels kept under the hero (9, addTownExitLabel) stay.
  const ink = tagInker();
  let names: PixelText[] = [];
  let off = false;
  // the tags a line or a touch button dimmed last frame: the alpha each had
  // of its own then, and the alpha it was dimmed to
  let dimmed = new Map<PixelText, { own: number; set: number }>();
  const step = (): void => {
    if (!tags) {
      tags = scene.children.list.filter(isMapTag);
      names = tags.filter(isText).filter((t) => t.depth === 11);
      for (const t of names) t.setDepth(TAG_DEPTH);
    }
    ink(names, nightOver(scene));
    const hide = up();
    if (hide || off) {
      off = hide;
      for (const t of tags) t.setAlpha(hide ? 0 : 1);
      dimmed.clear();
    }
    if (!hide) {
      // Back to its own alpha first, so the scene's fades (`shown`, a tween)
      // set theirs and the lines' and the buttons' dimming go on top of it
      // each frame. Its own, not 1: one a tween has changed since keeps the
      // tween's, and one nothing drives keeps what it had. Put back to 1, the
      // TOWN tag, held at 0 until the area title is gone (fadeInAfterAreaTitle)
      // and under that title on the way in, would come up over it as it fades.
      for (const [t, { own, set }] of dimmed) if (t.alpha === set) t.setAlpha(own);
      shown?.();
      const under = tagsUnderLines(scene, tags);
      tagsUnderButtons(scene, tags, under);
      const next = new Map<PixelText, { own: number; set: number }>();
      for (const [t, most] of under) {
        const own = t.alpha;
        const set = Math.min(own, most);
        t.setAlpha(set);
        next.set(t, { own, set: t.alpha });
      }
      dimmed = next;
    }
    pumpToasts(scene);
  };
  // after the physics step has moved the hero, whatever else update() did
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, step);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, step));
}

/**
 * The way back to town from a field (forest, snow, volcano): the entry path
 * runs out through a gap in the top border, a signpost two tiles west of the
 * entry names it, and addExitArrow marks the gap once the hero is close. The
 * tag comes in after the area title, as above; with `titled` false (a field
 * built again round a hero who never left, a fight's or a season's, no title
 * shown) it is just there.
 */
export function addTownExitSign(scene: Phaser.Scene, hero: { x: number; y: number }, x: number, y: number, titled = true): void {
  const signX = x - 2 * TILE;
  stand(scene, scene.add.image(signX, y, "sign"));
  const tag = scene.add
    .pixelText(signX, y - 48, "TOWN", retroStyle(5, "#ffd166"))
    .setOrigin(0.5)
    .setStroke("#1a1028", 4)
    .setDepth(11);
  if (titled) fadeInAfterAreaTitle(scene, tag);
  // the gap is the two path tiles left of the entry's centre, on row 0
  addExitArrow(scene, hero, x - TILE / 2, TILE / 2, -90);
}

const EXIT_ARROW_KEY = "exit-arrow";
const EXIT_ARROW_PALETTE = { o: 0x3b2a1a, f: 0xfff3c4 };
// pointing east; turned with setAngle a quarter at a time, so square. On 2px
// cells (ART_PX) as it is, 44px as the 11-cell grid through Scale2x was, its
// outline one cell: through Scale2x it stayed 4px thick, two thirds of the
// arm.
// biome-ignore format: one row per line so the art reads as a grid
const EXIT_ARROW = [
  "......................",
  "......................",
  "....oooo..............",
  "....offfo.............",
  "....offffo............",
  "....offfffo...........",
  "....offffffo..........",
  ".....offffffo.........",
  "......offffffo........",
  ".......offffffo.......",
  "........offffffo......",
  "........offffffo......",
  ".......offffffo.......",
  "......offffffo........",
  ".....offffffo.........",
  "....offffffo..........",
  "....offfffo...........",
  "....offffo............",
  "....offfo.............",
  "....oooo..............",
  "......................",
  "......................",
];
// full strength within a tile of the exit, gone by two and a half
const EXIT_ARROW_NEAR = TILE;
const EXIT_ARROW_FAR = 2.5 * TILE;
const EXIT_ARROW_ALPHA = 0.8;

/**
 * A chevron painted on a map exit's last tile, pointing off the map. It
 * shows only as the hero walks up to it and never pulses, so reduced motion
 * needs no case of its own. Ground level (under the hero and NPCs at 10), and
 * cream rather than the GUIDE ARROW's magenta — which is gone by then anyway,
 * since it hides once its goal is in view. Returned for the town's map
 * editor to carry along with the exit.
 */
export function addExitArrow(
  scene: Phaser.Scene,
  hero: { x: number; y: number },
  x: number,
  y: number,
  angle: number,
): Phaser.GameObjects.Image {
  if (!scene.textures.exists(EXIT_ARROW_KEY)) makeTexture(scene, EXIT_ARROW_KEY, EXIT_ARROW, EXIT_ARROW_PALETTE, ART_PX);
  const arrow = scene.add.image(x, y, EXIT_ARROW_KEY).setAngle(angle).setDepth(9).setAlpha(0);
  const onUpdate = (): void => {
    const d = Phaser.Math.Distance.Between(hero.x, hero.y, arrow.x, arrow.y);
    arrow.setAlpha(EXIT_ARROW_ALPHA * Phaser.Math.Clamp((EXIT_ARROW_FAR - d) / (EXIT_ARROW_FAR - EXIT_ARROW_NEAR), 0, 1));
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, onUpdate);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, onUpdate));
  return arrow;
}

const WALK_OUT_FADE = 200;

/**
 * A walk off the map, by an exit, a stair or one of the town's ways out:
 * the hero stops, the door sounds, the camera fades out (FieldKeys.leaving
 * from here on) and `next`, the scene change, runs as the fade ends. The
 * scene's own flag, set before, is what keeps a second way out or a fight
 * from starting over it.
 */
export function walkOut(scene: Phaser.Scene, hero: Phaser.Physics.Arcade.Sprite, next: () => void): void {
  Sfx.night();
  hero.setVelocity(0, 0);
  scene.cameras.main.fadeOut(WALK_OUT_FADE, 0, 0, 0);
  wipeOut(scene, hero, WALK_OUT_FADE);
  scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
    wipeInNext(scene);
    next();
  });
}

/**
 * The way down into the ABYSS (abyss.ts), the cave's stair and the town's
 * gate alike: a dive at B1, or — once a GUARDIAN has fallen, or a dive was
 * left by its stair up — the question whether to start at the checkpoint or
 * the portal instead, the deeper (abyssResume). Y or the first choice dives
 * from there; N, ESC (the last choice, as on any question) or the second
 * from B1, as ever, which leaves a portal waiting. Two lines of at most 27
 * glyphs ("A CHECKPOINT WAITS AT B996.", "A PORTAL WAITS AT B999." 23) and
 * two choices: all a touch question holds (DialogueBox). `leaving` sets the
 * scene's own flag as the hero blinks out (warpFx.ts's warpOut).
 */
export function askAbyssDive(scene: Phaser.Scene, walk: HeroWalk, dialogue: DialogueBox, leaving: () => void): void {
  // the look or gear may have changed since the scene's warm (warpFx.ts)
  warmWarp(scene);
  const dive = (start: number): void => {
    leaving();
    // a new dive, never a stale { fromBattle } replayed by Phaser; blinked out
    // of rather than walked
    warpOut(scene, walk, () => scene.scene.start("Abyss", { start }));
  };
  const resume = abyssResume(GameState.abyssPortal, GameState.abyssCheckpoint);
  if (!resume) {
    dive(1);
    return;
  }
  const what = resume.portal ? "A PORTAL" : "A CHECKPOINT";
  dialogue.ask([`${what} WAITS AT B${resume.floor}.`, "START THERE?"], "ABYSS", [`B${resume.floor}`, "B1"], (i) =>
    dive(i === 0 ? resume.floor : 1),
  );
}

/**
 * W on a field: the dialogue box asks WARP HOME? and YES blinks the hero out
 * (warpFx.ts's warpOut) and starts the town, which sets it down in front of
 * HOME and blinks it in (TownScene's fromWarp). Free, with no cooldown. `leaving`
 * runs as the hero starts to blink out and is the scene's own: its exit flag
 * (which holds off the fights and the exits, as walkOut's callers' do) and
 * anything the way out keeps (the ABYSS's portal); `done` runs as the fade ends,
 * before the town starts. NO and ESC (the last choice) close the box. Four
 * glyphs of text, two choices: all a touch question holds (DialogueBox).
 */
export function askWarpHome(scene: Phaser.Scene, walk: HeroWalk, dialogue: DialogueBox, leaving: () => void, done?: () => void): void {
  // the look or gear may have changed since the scene's warm (warpFx.ts)
  warmWarp(scene);
  dialogue.ask(["WARP HOME?"], "", ["YES", "NO"], (i) => {
    if (i !== 0) return;
    leaving();
    // data of its own, never a stale { fromForest } replayed by Phaser
    warpOut(scene, walk, () => {
      done?.();
      scene.scene.start("Town", { fromWarp: true });
    });
  });
}

// Two tiles: the Z disc (screen y 532..636) clears a chest on row 14 only when
// the map's foot sits 128px higher.
export const TOUCH_CAMERA_FOOT = TILE * 2;
// With the camera this far past the map's east edge, the edge sits at
// screen x 1184: 12px left of the touch menu's tap band (x >= 1196) and 4px
// right of the Z disc (x <= 1180). The town's FOREST exit is the last tile
// of a road on that edge, and with the camera stopped at the map its tile and
// its tag lay under the menu column; its VOLCANO exit, three tiles in from
// the south-east corner, stayed under the Z disc with the foot alone.
export const TOUCH_CAMERA_RIGHT = 96;

/**
 * Bounds the main camera to a w x h map plus, while the status HUD is up, a
 * STATUS_HUD_HEIGHT strip above it. The HUD covers the top 88px of the screen,
 * so with the map alone as bounds the first row could never scroll out from
 * under it -- the TOWN exit marker on row 1 lived behind the HUD. The strip is
 * empty, and it is behind the HUD whenever the camera can reach it. Tracks
 * the HUD toggle (S), so a hidden HUD doesn't leave a bare band at the top.
 * Physics bounds are the caller's and stay the map itself.
 *
 * `touchFoot` lets the camera sink TOUCH_CAMERA_FOOT below the map's foot on
 * touch, for the fields with something in the bottom-right corner (a chest,
 * a stair) that the Z and ESC discs would otherwise sit on. `touchRight`
 * lets it run TOUCH_CAMERA_RIGHT past the east edge as well, for a map with
 * a way out on that edge (the town's). Both strips are empty, as the HUD's
 * is, and the right one lies mostly behind the touch menu's column.
 */
export function boundCameraToMap(scene: Phaser.Scene, w: number, h: number, touchFoot = false, touchRight = false): void {
  const cam = scene.cameras.main;
  const touch = isTouchDevice();
  const foot = touchFoot && touch ? TOUCH_CAMERA_FOOT : 0;
  const right = touchRight && touch ? TOUCH_CAMERA_RIGHT : 0;
  let inset = -1;
  const apply = (): void => {
    const next = GameState.hudVisible ? STATUS_HUD_HEIGHT : 0;
    if (next === inset) return;
    inset = next;
    cam.setBounds(0, -inset, w + right, h + inset + foot);
  };
  apply();
  scene.events.on(Phaser.Scenes.Events.UPDATE, apply);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, apply));
}

/**
 * Fades an area's title out a few seconds after entry. With the camera able
 * to rise above the map, the title would otherwise sit over rows 0-1 for good.
 * Timed to leave with Ambient's weather caption beneath it (0.3s in, 2.6s
 * held, 0.3s out), and before the TOWN marker comes in. Outlined like that
 * caption: it lies straight on the map's top rows, and the bare green of THE
 * FOREST sank into the forest's canopy at night.
 */
export function fadeAreaTitle(scene: Phaser.Scene, title: PixelText, region?: ShardRegion): void {
  shadeTagsUnder(scene, title.setStroke("#1a1028", 4));
  raiseTitle(scene, title, AREA_TITLE_HOLD_MS, AREA_TITLE_FADE_MS);
  scene.tweens.add({ targets: title, alpha: 0, delay: AREA_TITLE_HOLD_MS, duration: AREA_TITLE_FADE_MS });
  // the field's omen, if today's lies here (omen.ts): held from this walk in,
  // and said once in a toast as the title shows
  const omen = region ? enterField(region, econDay(), GameState) : null;
  if (omen) showToast(scene, `${OMENS[omen].name}: ${OMENS[omen].says}!`, FIELD_TOAST_Y);
  const left = region ? areaLeft(region) : "";
  if (!left) return;
  const line = scene.add
    .pixelText(GAME_WIDTH / 2, AREA_LEFT_Y, left, retroStyle(4, "#dbe7f3"))
    .setOrigin(0.5)
    .setStroke("#1a1028", 4)
    .setScrollFactor(0)
    .setDepth(95);
  shadeTagsUnder(scene, line);
  // a toast is news and may wrap down onto this row: the line gives way
  const yieldToToast = (): void => {
    line.setVisible(!toastOver(scene, AREA_LEFT_Y - 12));
  };
  const done = (): void => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, yieldToToast);
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, yieldToToast);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, done);
  scene.tweens.add({
    targets: line,
    alpha: 0,
    delay: AREA_TITLE_HOLD_MS,
    duration: AREA_TITLE_FADE_MS,
    onComplete: () => {
      done();
      scene.events.off(Phaser.Scenes.Events.SHUTDOWN, done);
      line.destroy();
    },
  });
}

// Under the title, its weather caption (y 144..164) and the toast line (y
// 176..196, lower when it wraps): what this field still holds today, so a walk in says what there
// is to do besides fight. Its widest, every part left under an omen, is 54
// glyphs: 864px at retroStyle(4), x 208..1072.
const AREA_LEFT_Y = STATUS_HUD_HEIGHT + 128;

// the scene's toast (pixelart.ts showToast, "__toast") is up and reaches down to `y`
function toastOver(scene: Phaser.Scene, y: number): boolean {
  const toast = scene.children.getByName("__toast") as PixelText | null;
  return !!toast && toast.alpha > 0 && toast.y + toast.height > y;
}

/**
 * What `region` still has for the hero today, as the line under its title:
 * "GOLD RUSH   STARS 1/3   SEAL   SHRINE   NEST   PEDDLER", the day's omen
 * if it lies here (omen.ts) and then each part only while it is
 * left (a shard unfound, the seal's keeper unbeaten, the shrine not prayed at
 * today, the nest not gone into today, the PEDDLER here with something
 * unsold), "" when nothing is. The shards, the seal, the nest and the
 * PEDDLER are named only once each has opened and the town's tip has told of
 * it (fieldGates.ts, unlockTips.ts tipTold); the shrine stands in plain sight.
 */
export function areaLeft(region: ShardRegion): string {
  const day = econDay();
  // the omen first, by its name: fadeAreaTitle has just entered the field
  const omen = omenHere();
  const parts: string[] = omen ? [OMENS[omen].name] : [];
  const stars = shardsFound(GameState.shards, region);
  if (tipTold("shards") && stars < SHARDS_PER_REGION) parts.push(`STARS ${stars}/${SHARDS_PER_REGION}`);
  // (the seals' tip is the PEDDLER's too)
  const seals = tipTold("seals");
  if (seals && GameState.seals[region] !== "done") parts.push("SEAL");
  if (!shrineSpent(GameState, region, day)) parts.push("SHRINE");
  if (tipTold("nests") && !nestSpent(GameState, region, day)) parts.push("NEST");
  const peddlerHere = seals && peddlerRegion(day, GameState) === region;
  if (peddlerHere && !(peddlerSold(GameState, day, 0) && peddlerSold(GameState, day, 1))) parts.push("PEDDLER");
  return parts.join("   ");
}

// Where a field's last fight began, and the sky over it: the battle comes back
// with { fromBattle } and the field puts the hero there again, rather than at
// its entrance, which every fight used to send them back to, long walks to a
// chest, a treasure map's X or the boss cut short each time. Held per scene
// (Phaser reuses the instance) and not in GameState.pos, which is the town's.
export interface FightSpot {
  x: number;
  y: number;
  weather: Weather;
}
const fightSpots = new WeakMap<Phaser.Scene, FightSpot>();

// when each scene last came back from a fight (takeFightSpot), by the game's clock
const cameBack = new WeakMap<Phaser.Scene, number>();
const BACK_TALK_GRACE_MS = 1200;

/**
 * True for a moment after `scene` came back from a fight. The Z that paged
 * the fight's last lines is often pressed once more: beside a stone, the
 * shrine or the PEDDLER it opened their talk at once, and a keeper's reward
 * toast waited behind it. Their talks (ui/Seal.ts, Shrine.ts, Peddler.ts,
 * Nest.ts) don't start while this holds; the same length as the fields'
 * grace before a fight.
 */
export function justBackFromFight(scene: Phaser.Scene): boolean {
  const at = cameBack.get(scene);
  return at !== undefined && scene.game.loop.time - at < BACK_TALK_GRACE_MS;
}

// A find's hold on fights (each map scene's holdFights: a chest, a dig, a
// star shard, a prayer, a purchase), what is left of it in ms. The grace a
// fight's return gets (ENTRY_GRACE, 1.2s) was the old toast's 1.3s; with news
// up for its length, "DUG UP 420G, 2 FROST SCALE & AN IRON SHIELD!" is up
// 3.4s, and a roamer met at 1.2s took the hero off to a fight with the line
// half read (the scene's toasts go with it). So past the grace fights wait
// while a toast is up (the find's, or the SAVED behind it), to the longest a
// toast is up from the find. Spent only as the grace is (checkEncounter,
// never under a panel), so a find made in a panel holds from its close,
// when its news goes up.
const findHolds = new WeakMap<Phaser.Scene, number>();
// the scenes whose findHolds entry is cleared at their SHUTDOWN (a scene's instance is reused)
const findHoldsWatched = new WeakSet<Phaser.Scene>();

/** A find on `scene`: its fights wait for the toast as well as the grace (drainFightGrace). */
export function holdFightsForToast(scene: Phaser.Scene): void {
  findHolds.set(scene, TOAST_LONGEST_UP_MS);
  if (findHoldsWatched.has(scene)) return;
  findHoldsWatched.add(scene);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    findHolds.delete(scene);
    findHoldsWatched.delete(scene);
  });
}

/**
 * A map scene's fight grace (its encounterCooldown, `cooldown`) less one
 * frame's `step`: what is left. Once the grace is out, a find's toast still
 * up (holdFightsForToast) keeps it just above 0, so the roamers' touch and
 * startBattle, which read it, wait as the random encounter does.
 */
export function drainFightGrace(scene: Phaser.Scene, cooldown: number, step: number): number {
  const hold = findHolds.get(scene);
  if (hold !== undefined) {
    if (hold > step) findHolds.set(scene, hold - step);
    else findHolds.delete(scene);
  }
  const left = cooldown - step;
  if (left > 0 || !findHolds.has(scene)) return left;
  if (toastShowing(scene)) return 1;
  findHolds.delete(scene);
  return left;
}

/** Notes where `scene`'s hero is as a fight starts (as its fade ends). */
export function noteFightSpot(scene: Phaser.Scene, spot: FightSpot): void {
  fightSpots.set(scene, spot);
}

/**
 * The spot noteFightSpot() kept, when this start is the battle's return
 * ({ fromBattle }); undefined for any other way in, and taken once. A fall
 * goes to the town instead and leaves it, so the next way in drops it. Also
 * empties the start's data: Phaser hands a start that passes none the last
 * one's, and the town's walk-ins pass none, so they would replay this
 * { fromBattle } and set the hero down at an old fight.
 */
export function takeFightSpot(scene: Phaser.Scene, data?: { fromBattle?: boolean }): FightSpot | undefined {
  const spot = data?.fromBattle ? fightSpots.get(scene) : undefined;
  if (spot) comeBack(scene);
  if (spot) cameBack.set(scene, scene.game.loop.time);
  else cameBack.delete(scene);
  fightSpots.delete(scene);
  scene.sys.settings.data = {};
  return spot;
}

/**
 * A monster wandering its zone on a map, which starts the scene's fight with
 * its `kind` when the hero meets it. It walks to a spot in its box (the zone,
 * 8px in from each side), waits a moment and picks another (wanderRoamers).
 */
export interface Roamer<K extends string = string> {
  sprite: Phaser.Physics.Arcade.Sprite;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  targetX: number;
  targetY: number;
  wait: number;
  speed: number;
  kind: K;
  // the way it last walked (a unit vector, 0,0 before its first walk): its
  // back while it stands (firstStrike)
  headX: number;
  headY: number;
  // what it does about the hero and where that has got to (temper.ts);
  // none for one that walks its box whoever is by
  stalk?: Stalk;
}

/** A roamer with a temper's dealings with the hero (wanderRoamers). */
interface Stalk {
  temper: Temper;
  // walking its box ("roam"), stood under its "!" ("alert"), after the hero
  // or off from it ("chase", "flee"), spent and walking back ("home")
  mode: "roam" | "alert" | "chase" | "flee" | "home";
  // ms: left of the mode it is in (up, in "home"), and till it can see again
  clock: number;
  calm: number;
  // a charge's line (Temper.locked)
  dirX: number;
  dirY: number;
  // over the map's walls: it flies (monsters.ts `flying`)
  flies: boolean;
  mark: PixelText | null;
}

/**
 * A roamer of `kind`, drawn as `texture`, somewhere in the middle 60% of
 * `zone`, in `group` (the hero's overlap with it is the scene's), walking
 * as its kind does (monsterWalk.ts; hopping, if it has no steps); a `boss`
 * is slower. A boss is half as big again by
 * its texture (48 cells, 96px, src/art/monsters.ts), drawn at 1x in the
 * field's 2px cells as every roamer is: it was 64px art at 1.5x, 3px cells.
 * One with a sprite sheet is its sheet's frames instead (sheetMonsters.ts).
 * The scene keeps it in its roamers, for wanderRoamers and for the fight it
 * starts.
 */
export function addRoamer<K extends string>(
  scene: Phaser.Scene,
  group: Phaser.Physics.Arcade.Group,
  zone: MonsterZone,
  kind: K,
  texture: string,
  boss = false,
): Roamer<K> {
  const x = zone.cx + (Math.random() - 0.5) * zone.w * 0.6;
  const y = zone.cy + (Math.random() - 0.5) * zone.h * 0.6;
  const sprite = group.create(x, y, texture) as Phaser.Physics.Arcade.Sprite;
  stand(scene, sprite, fieldStance(scene, texture).feet);
  // the hit box low in the middle of the art, in proportion to the grid's
  // texture: a boss's 96px gets the 60 x 36 it had as 64px art at 1.5x. Set
  // about the texture's middle (the same box on a square texture): one drawn
  // from its sprite sheet is a cell of another size, its feet where the grid
  // had them about the middle, and keeps the box of the grid it stands in
  // for (sheetMonsters.ts fieldStance)
  const k = boss ? 1.5 : fieldStance(scene, texture).size / 64;
  sprite.body?.setSize(40 * k, 24 * k).setOffset(sprite.width / 2 - 20 * k, sprite.height / 2);
  const roamer: Roamer<K> = {
    sprite,
    minX: zone.cx - zone.w / 2 + 8,
    maxX: zone.cx + zone.w / 2 - 8,
    minY: zone.cy - zone.h / 2 + 8,
    maxY: zone.cy + zone.h / 2 - 8,
    targetX: x,
    targetY: y,
    wait: 300 + Math.random() * 800,
    speed: (boss ? 40 : 56) + Math.random() * 40,
    kind,
    headX: 0,
    headY: 0,
  };
  const temper = boss ? null : temperOf(kind);
  if (temper) {
    const stalk: Stalk = {
      temper,
      mode: "roam",
      clock: 0,
      calm: TEMPER_CALM_MS + Math.random() * 1000,
      dirX: 0,
      dirY: 0,
      flies: !!ENEMIES[kind]?.flying,
      mark: null,
    };
    roamer.stalk = stalk;
    // the "!" goes with it, should it fall mid-chase (an OVERRUN)
    sprite.once(Phaser.GameObjects.Events.DESTROY, () => stalk.mark?.destroy());
  }
  hopUnlessWalking(scene, sprite);
  return roamer;
}

// A map monster's hop: up ROAMER_HOP_PX and down again every ROAMER_HOP_MS, in
// whole 2px cells, each from its own moment so a pack does not bob as one.
// It squashed before (1.12 x 0.88), which drew its 2px cells 2.2px wide and
// 1.8px tall, unevenly.
const ROAMER_HOP_PX = 4;
const ROAMER_HOP_MS = 560;

/**
 * The hop of a map monster with no steps of its own (monsterWalk.ts), for the
 * sprite as made, in its kind's texture: a roamer's, the runner's and the
 * town's TROLL KING's. One that walks does not hop, and nothing does under
 * the OS's reduced-motion setting.
 *
 * The picture is lifted, not the sprite: its display origin goes down the
 * texture by the lift and its body's offset with it, so the hit box the
 * hero meets stays where it was (Arcade places a body at y + offset -
 * displayOrigin).
 */
export function hopUnlessWalking(scene: Phaser.Scene, sprite: Phaser.Physics.Arcade.Sprite): void {
  if (walksOnMap(scene, sprite.texture.key) || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const body = sprite.body as Phaser.Physics.Arcade.Body | null;
  const [originY, offsetY] = [sprite.displayOriginY, body?.offset.y ?? 0];
  let lift = 0;
  const tween = scene.tweens.addCounter({
    from: 0,
    to: 1,
    duration: ROAMER_HOP_MS,
    delay: Math.random() * ROAMER_HOP_MS,
    repeat: -1,
    onUpdate: (tw) => {
      const up = Math.round((Math.sin(Math.PI * (tw.getValue() ?? 0)) * ROAMER_HOP_PX) / ART_PX) * ART_PX;
      if (up === lift) return;
      lift = up;
      sprite.setDisplayOrigin(sprite.displayOriginX, originY + up);
      body?.setOffset(body.offset.x, offsetY + up);
    },
  });
  sprite.once(Phaser.GameObjects.Events.DESTROY, () => tween.remove());
}

/** What the roamers hunt, and the ground they do it over (wanderRoamers). */
export interface Hunt {
  hero: { x: number; y: number };
  level: readonly (readonly number[])[];
  // the way in, about which the hero is not seen (TEMPER_HAVEN)
  haven?: { x: number; y: number };
}

// a roamer's feet under its sprite's middle, for the cell it stands in
const ROAMER_FEET_DY = 16;
// the "!" over one that has seen the hero: red for one coming, the runner's
// yellow for one going (ui/Runner.ts)
const MARK_DY = 40;
const MARK_COLORS: Record<Temper["way"], string> = { bold: "#f87171", shy: "#fde047" };
// it stays over the first of the chase, so a 200ms windup still shows it
const MARK_OVER_MS = 350;
// one spent walks home at this (px a second) or its own pace, and after
// HOME_STUCK_MS on the way goes over whatever it was walking round
const HOME_SPEED = 100;
const HOME_STUCK_MS = 3000;
// the same sound from a whole pack that saw the hero at once
const ALERT_SFX_GAP_MS = 400;
let alertSfxAt = 0;

// A roamer's picture as it goes (monsterWalk.ts): its steps for the way it
// walks and as fast as it goes, its stand when it stops, and under the "!"
// the one its sheet draws for that. A frame late: last frame's heading and
// velocity. Kept by sprite, not on the Roamer: the abyss copies its roamers,
// and the town makes its TROLL KING's by hand.
const roamerLooks = new WeakMap<Phaser.GameObjects.Sprite, MapLook>();

function drawRoamer(r: Roamer, delta: number): void {
  const { sprite: s, headX: x, headY: y } = r;
  let look = roamerLooks.get(s);
  if (!look) {
    look = mapLook(s.scene, s.texture.key);
    roamerLooks.set(s, look);
  }
  if (r.stalk?.mode === "alert" && startled(s, look, x)) return;
  faceByHeading(s, look, x, y);
  const v = s.body?.velocity;
  const speed = v ? Math.hypot(v.x, v.y) : 0;
  stepOn(s, look, speed > 0, (speed * delta) / 1000, delta);
}

/**
 * A frame of every roamer's wander: a pause, then a walk at its speed to a
 * new spot in its box, kept inside the box whatever pushed it. The scenes
 * run it under a panel and on the way out as well: a roamer left on its
 * last velocity walked off across the map until the title came.
 *
 * With a `hunt` the kinds with a temper (temper.ts) look out for the hero
 * as they go: the scenes pass it only while the hero is free to walk, and
 * without it whatever was chasing goes home.
 */
export function wanderRoamers(roamers: readonly Roamer[], delta: number, hunt?: Hunt): void {
  for (const r of roamers) {
    drawRoamer(r, delta);
    const st = r.stalk;
    if (st && st.mode !== "roam") {
      if (hunt) pursue(r, st, delta, hunt);
      else if (st.mode === "home") goHome(r, st, delta);
      else spend(r, st);
      continue;
    }
    const s = r.sprite;
    if (st) {
      st.calm -= delta;
      if (hunt && st.calm <= 0 && !sheltered(hunt) && sees(r, st.temper, hunt.hero)) {
        alert(r, st, hunt.hero);
        continue;
      }
    }
    if (r.wait > 0) {
      r.wait -= delta;
      if (r.wait <= 0) roamSpot(r, roamers);
      continue;
    }
    const dx = r.targetX - s.x;
    const dy = r.targetY - s.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      s.setVelocity(0, 0);
      r.wait = 500 + Math.random() * 900;
    } else {
      s.setVelocity((dx / dist) * r.speed, (dy / dist) * r.speed);
      r.headX = dx / dist;
      r.headY = dy / dist;
    }
    s.x = Phaser.Math.Clamp(s.x, r.minX, r.maxX);
    s.y = Phaser.Math.Clamp(s.y, r.minY, r.maxY);
  }
}

// A roamer's next spot in its box: of ROAM_PICKS spots at random, the one
// farthest from the rest of its box, each where it is bound (its spot) or,
// out after the hero, where it is. Each walking to a spot of its own at
// random, a pack in a 2x2 box (112px a side to walk) stood heaped up, as
// zoneSpots found of their first spots. Looked at every half second in the
// town (2026-11), a box of five had 2.7 pairs under 32px apart a look, and
// such a pair in 97% of looks; four picks make that 1.0 and 66%, and a box
// of three's 0.70 and 57% 0.14 and 12%. Four and not more: the farthest of
// many is the box's edge (within 12px of it, a model of the walk put 38% of
// spots at random, 50% for four picks, 59% for ten, 74% for thirty), and a
// pack always at its edge would draw its box. Only where it walks to: its
// pause, its pace and its heading are as they were, and so is everything
// firstStrike reads.
const ROAM_PICKS = 4;
function roamSpot(r: Roamer, roamers: readonly Roamer[]): void {
  let best = -1;
  for (let i = 0; i < ROAM_PICKS; i++) {
    const x = r.minX + Math.random() * (r.maxX - r.minX);
    const y = r.minY + Math.random() * (r.maxY - r.minY);
    let near = Number.POSITIVE_INFINITY;
    for (const o of roamers) {
      if (o === r || o.minX !== r.minX || o.maxX !== r.maxX || o.minY !== r.minY || o.maxY !== r.maxY) continue;
      const bound = !o.stalk || o.stalk.mode === "roam" || o.stalk.mode === "home";
      near = Math.min(near, Math.hypot(x - (bound ? o.targetX : o.sprite.x), y - (bound ? o.targetY : o.sprite.y)));
    }
    if (near > best) {
      best = near;
      r.targetX = x;
      r.targetY = y;
    }
  }
}

function sheltered(hunt: Hunt): boolean {
  return !!hunt.haven && Math.hypot(hunt.hero.x - hunt.haven.x, hunt.hero.y - hunt.haven.y) < TEMPER_HAVEN;
}

// Within its notice and not behind it: the cone at its back is the one an
// AMBUSH comes from (firstStrike), so what the hero can walk up on unseen
// is exactly what it can strike first. One yet to take a step has no back.
function sees(r: Roamer, temper: Temper, hero: { x: number; y: number }): boolean {
  const dx = hero.x - r.sprite.x;
  const dy = hero.y - r.sprite.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= temper.notice) return false;
  return dist === 0 || (r.headX * dx + r.headY * dy) / dist > -FIRST_STRIKE_COS;
}

function alert(r: Roamer, st: Stalk, hero: { x: number; y: number }): void {
  const s = r.sprite;
  const way = st.temper.way;
  s.setVelocity(0, 0);
  st.mode = "alert";
  st.clock = st.temper.windup;
  // turned to the hero, or away to run: no back to walk into from here on
  const dx = hero.x - s.x;
  const dy = hero.y - s.y;
  const dist = Math.hypot(dx, dy) || 1;
  const sign = way === "bold" ? 1 : -1;
  r.headX = (sign * dx) / dist;
  r.headY = (sign * dy) / dist;
  st.mark = s.scene.add
    .pixelText(s.x, s.y - MARK_DY, "!", retroStyle(6, MARK_COLORS[way]))
    .setOrigin(0.5, 1)
    .setStroke("#1a1028", 4)
    .setDepth(11);
  markUp(s.scene, st.mark, way);
  const now = s.scene.game.loop.time;
  if (way === "bold" && now - alertSfxAt >= ALERT_SFX_GAP_MS) {
    alertSfxAt = now;
    Sfx.emit("roamer:alert");
  }
}

// a frame of one that has seen the hero: its windup, its chase or flight, its walk home
function pursue(r: Roamer, st: Stalk, delta: number, hunt: Hunt): void {
  const s = r.sprite;
  const temper = st.temper;
  if (st.mode === "home") {
    goHome(r, st, delta, hunt.level);
    return;
  }
  st.clock -= delta;
  const dx = hunt.hero.x - s.x;
  const dy = hunt.hero.y - s.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (st.mode === "alert") {
    st.mark?.setPosition(s.x, s.y - MARK_DY);
    if (st.clock > 0) return;
    st.mode = temper.way === "bold" ? "chase" : "flee";
    st.clock = temper.grit;
    st.dirX = dx / dist;
    st.dirY = dy / dist;
    const off = st.mode === "chase" ? 1 : -1;
    setOff(s.scene, s.x, s.y + ROAMER_FEET_DY, off * st.dirX, off * st.dirY, temper.way, !!st.flies);
  }
  if (st.clock <= 0 || dist > temper.notice * TEMPER_LOSE) {
    spend(r, st);
    return;
  }
  if (st.mark && temper.grit - st.clock > MARK_OVER_MS) dropMark(st);
  const sign = st.mode === "chase" ? 1 : -1;
  const [ux, uy] = temper.locked ? [st.dirX, st.dirY] : [(sign * dx) / dist, (sign * dy) / dist];
  r.headX = ux;
  r.headY = uy;
  const moved = walkRoamer(r, ux * temper.speed, uy * temper.speed, delta, st.flies ? undefined : hunt.level);
  // a charge that has run into something is over
  if (temper.locked && !moved) spend(r, st);
  // one with nowhere left to run turns on the hero: no back to strike
  else if (st.mode === "flee" && !moved) {
    r.headX = -ux;
    r.headY = -uy;
  }
  st.mark?.setPosition(s.x, s.y - MARK_DY);
}

// Sets the roamer's velocity for this frame, less whatever of it would take
// its feet into a wall of `level` (none for one that flies) or past its
// leash; whether any is left.
function walkRoamer(r: Roamer, vx: number, vy: number, delta: number, level?: readonly (readonly number[])[]): boolean {
  const s = r.sprite;
  const dt = delta / 1000;
  const open = (x: number, y: number): boolean =>
    x >= r.minX - TEMPER_LEASH &&
    x <= r.maxX + TEMPER_LEASH &&
    y >= r.minY - TEMPER_LEASH &&
    y <= r.maxY + TEMPER_LEASH &&
    (!level || isWalkableCell(level, Math.floor(x / TILE), Math.floor((y + ROAMER_FEET_DY) / TILE)));
  if (!open(s.x + vx * dt, s.y)) vx = 0;
  if (!open(s.x + vx * dt, s.y + vy * dt)) vy = 0;
  s.setVelocity(vx, vy);
  return vx !== 0 || vy !== 0;
}

function dropMark(st: Stalk): void {
  st.mark?.destroy();
  st.mark = null;
}

// done with the hero: home to a spot in its box, seeing nothing on the way
function spend(r: Roamer, st: Stalk): void {
  dropMark(st);
  st.mode = "home";
  st.clock = 0;
  r.targetX = r.minX + Math.random() * (r.maxX - r.minX);
  r.targetY = r.minY + Math.random() * (r.maxY - r.minY);
}

function goHome(r: Roamer, st: Stalk, delta: number, level?: readonly (readonly number[])[]): void {
  const s = r.sprite;
  st.clock += delta;
  const dx = r.targetX - s.x;
  const dy = r.targetY - s.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    s.setVelocity(0, 0);
    st.mode = "roam";
    r.wait = 300 + Math.random() * 600;
    st.calm = TEMPER_CALM_MS;
    return;
  }
  const speed = Math.max(HOME_SPEED, r.speed);
  r.headX = dx / dist;
  r.headY = dy / dist;
  walkRoamer(r, r.headX * speed, r.headY * speed, delta, st.flies || st.clock > HOME_STUCK_MS ? undefined : level);
}

// FIRST STRIKE: who gets a blow in before the battle's first turn, by how a
// roamer and the hero meet. The fights met most often had nothing to decide
// before the menu; this is the walk up to them.
// - "hero": the hero walks into a roamer's back: one walking away from it,
//   or one stood still that last walked away from it. The battle opens on a
//   free FIGHT.
// - "foe": the roamer reaches a hero whose back is to it (looking away, as it
//   last walked: stood still or walking off). The foe opens with one blow.
// - null: face to face, from the side, or a roamer yet to take a step.
// A roamer faces the way it walks (monsterWalk.ts turns its picture), so its back
// is where it is walking, or last walked, from: what the
// player reads is "it is going away from me", or "it stopped with its back
// to me". Moving counted alone at first, and a hero walking up as people do
// met 6% of its fights on an AMBUSH: a roamer walks a second or two at a time
// and stands 0.5-1.4s between, and the hero mostly reached one standing.
// Both tests are a 60-degree cone either side
// (FIRST_STRIKE_COS), wide enough to be meant and narrow enough that a
// side-swipe is neither. A boss or a giant is never surprised and never
// surprises; the grass's random fights, the seals' keepers and the nests
// have no walk-up and pass none (a runner run down is an AMBUSH of its own,
// Runner.ts). An OVERRUN comes first (meetFoe):
// a foe that falls in the field has no battle to open.
export type Opening = "hero" | "foe";
const FIRST_STRIKE_COS = 0.5;
const FACING: Record<LastMove, readonly [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/** Who opens the fight `roamer` and the hero are starting (the roamers' overlap), or null. */
export function firstStrike(walk: HeroWalk, roamer: Roamer): Opening | null {
  const def = ENEMIES[roamer.kind];
  if (!def || def.boss || def.giant) return null;
  const dx = roamer.sprite.x - walk.hero.x;
  const dy = roamer.sprite.y - walk.hero.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return null;
  const [fx, fy] = FACING[walk.faces()];
  // 1 when the hero looks straight at the roamer, -1 with its back to it
  const looking = (fx * dx + fy * dy) / dist;
  if (looking <= -FIRST_STRIKE_COS) return "foe";
  const v = roamer.sprite.body?.velocity;
  const speed = v ? Math.hypot(v.x, v.y) : 0;
  // 1 when the roamer walks (or last walked) straight away from the hero
  const leaving = v && speed > 1 ? (v.x * dx + v.y * dy) / (speed * dist) : (roamer.headX * dx + roamer.headY * dy) / dist;
  return looking >= FIRST_STRIKE_COS && leaving >= FIRST_STRIKE_COS ? "hero" : null;
}

/** The keys every map scene reads alike, besides walking (FieldKeys). */
export type FieldKey = "S" | "CTRL+S" | "M" | "CTRL+M" | "I" | "B" | "A" | "Q" | "CTRL+O" | ":q" | "W";

/**
 * S (the HUD) and CTRL+S (save), M (the minimap) and CTRL+M (mute), the panels' I B
 * A Q (the quests) and CTRL+O (the settings; a bare O does nothing), and :q
 * (quit), vim's, a q right after a ":". The browser's
 * own CTRL+S and CTRL+O are held off by holdCtrlChords, which a new CTRL
 * chord joins. A keydown only queues its key and update() takes it, each at
 * its own point in the frame, so a frame still handles them in the scene's
 * own order (the town reads M after its quit guard, the fields before it).
 *
 * Built in create(): every entry (back from a fight, quit and continue, a new
 * season) runs the same scene instance again, and a key queued while the last
 * run faded out would otherwise act on this run's first frame. The scene's
 * keys go at its shutdown, these listeners with them.
 *
 * A repeat keydown is dropped. Phaser sends a Key's DOWN for the first
 * keydown of a press only, so a repeat here is a key held through the scene
 * switch, and would act on the new scene's first frame: an I held through a
 * field's exit or a fight's end opened the town's bag on arrival, and an S
 * or an M held so flipped the HUD or the map straight back. Built before
 * the scene's TouchControls, so touch gets a button for each of these its
 * MENU has. `toastY` is the scene's toast line (the town's sits under the
 * HUD, the fields' lower). `warp` registers W, the warp home (takeWarpKey):
 * the five fields pass it, the town does not, HOME being in it.
 */
export class FieldKeys {
  private readonly queued = new Set<FieldKey>();
  private readonly scene: Phaser.Scene;
  private readonly toastY: number;

  constructor(scene: Phaser.Scene, { toastY = FIELD_TOAST_Y, warp = false }: { toastY?: number; warp?: boolean } = {}) {
    this.scene = scene;
    this.toastY = toastY;
    holdCtrlChords();
    const kb = scene.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    // A Key's DOWN comes under any modifier, so a Mac's Cmd+S (its browser's
    // "save page") flipped the HUD and Cmd+A opened the feats: Cmd and Alt
    // chords are the browser's and the OS's, never these keys. A bare letter
    // (a FieldKey given as is) skips CTRL too, which is S, M and O's chord
    // (CTRL+A is select all on Windows).
    const on = (code: number, key: FieldKey | ((e: KeyboardEvent) => FieldKey | null)): void => {
      kb.addKey(code).on(Phaser.Input.Keyboard.Events.DOWN, (_k: Phaser.Input.Keyboard.Key, e: KeyboardEvent) => {
        if (e.metaKey || e.altKey) return;
        const taken = typeof key === "function" ? key(e) : e.ctrlKey ? null : key;
        if (taken && !e.repeat) this.queued.add(taken);
      });
    };
    on(K.S, (e) => (e.ctrlKey ? "CTRL+S" : "S"));
    on(K.M, (e) => (e.ctrlKey ? "CTRL+M" : "M"));
    on(K.I, "I");
    on(K.B, "B");
    on(K.A, "A");
    // the touch column's O and a pad's Start send it with Ctrl (sendKey)
    on(K.O, (e) => (e.ctrlKey ? "CTRL+O" : null));
    // a q is the quests, or vim's :q (quit) right after a ":": read here alone so
    // one keydown never queues both. Q is added bare for the touch column's button
    kb.addKey(K.Q);
    let colon = false;
    const q = (e: KeyboardEvent): void => {
      if (keyLetter(e) === "q" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) this.queued.add(colon ? ":q" : "Q");
      if (e.key !== "Shift") colon = e.key === ":";
    };
    kb.on("keydown", q);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => kb.off("keydown", q));
    // W, the warp home: the fields only, the town is where it goes
    if (warp) on(K.W, "W");
  }

  /** Whether `key` was pressed since it was last taken; taking it clears it. */
  take(key: FieldKey): boolean {
    return this.queued.delete(key);
  }

  /**
   * Whether the scene has begun to leave: every way off a map (a fight, an
   * exit or a stair, a new season) fades its camera out and changes scene
   * as the fade ends, and the town's rest fades out the same way before it
   * fades back in. :q (takeQuitKey), the panel keys (FieldPanels) and the
   * scenes' own (the help, a treasure map's or the ice hole's Z, the town's
   * talk and look picker) are dropped meanwhile, as under a panel: a bag or
   * a question opened in a fight's 300ms fade was still up as the battle
   * took over, and a dig in it saved. The quit's wait for the title has no
   * fade; the scenes hold it with their `quitting`. A portal's warp, out or
   * in (warpFx.ts), holds it too: 820ms of blinking out before its fade, and
   * the hero not yet there while it blinks in.
   */
  leaving(): boolean {
    if (warping(this.scene)) return true;
    const fade = this.scene.cameras.main.fadeEffect;
    return fade.direction && (fade.isRunning || fade.isComplete);
  }

  /**
   * S, CTRL+S and M, which answer under a panel too, so a scene takes them
   * ahead of its quit and panel gates: the HUD on or off (kept with the
   * settings; boundCameraToMap follows it), a save, and the sound, said on
   * the toast line.
   */
  takeSystemKeys(hud: StatusHud): void {
    if (this.take("S")) {
      const visible = !hud.isVisible();
      hud.setVisible(visible);
      GameState.hudVisible = visible;
      GameState.saveSettings();
    }
    if (this.take("CTRL+S")) GameState.save();
    if (this.take("CTRL+M")) {
      const muted = Sfx.toggleMuted();
      showToast(this.scene, muted ? "SOUND: OFF" : "SOUND: ON", this.toastY);
    }
  }

  /** M: the minimap, unless `blocked()` — a panel, a talk or the help is up. */
  takeMapKey(minimap: Minimap, blocked: () => boolean): void {
    if (this.take("M") && !blocked()) minimap.toggle();
  }

  /**
   * :q: the quit question (askQuitToTitle), never while `blocked()` — over an
   * open panel the question's ESC would close that panel too — nor once the
   * scene is leaving().
   */
  takeQuitKey(dialogue: DialogueBox, blocked: () => boolean, quit: () => void): void {
    if (this.take(":q") && !blocked() && !this.leaving()) askQuitToTitle(dialogue, quit);
  }

  /**
   * W: the warp home question (askWarpHome), never while `blocked()` — a
   * panel, a talk, the help, a scene already on its way out or to the title —
   * nor once the scene is leaving() (a fight's fade, a warp). A W pressed
   * under a panel is dropped, not kept for when it closes.
   */
  takeWarpKey(blocked: () => boolean, ask: () => void): void {
    if (this.take("W") && !blocked() && !this.leaving()) ask();
  }
}

// the CTRL chords FieldKeys and the title take, by keyCode as Phaser reads keys
const CTRL_CHORDS: readonly number[] = [
  Phaser.Input.Keyboard.KeyCodes.S,
  Phaser.Input.Keyboard.KeyCodes.O,
  Phaser.Input.Keyboard.KeyCodes.M,
];
let chordsHeld = false;

/**
 * Keeps the browser off CTRL+S and CTRL+O, the game's save and settings: on
 * Windows and Linux they open its "save page" and "open file" dialogs.
 * Phaser holds back a captured key's default only while no modifier is down
 * (KeyboardManager), so the chords are held here, on window after Phaser's
 * own listener: one ahead of it would hide the key from the game, Phaser
 * dropping an event already defaultPrevented. On window it sees every
 * scene's keydowns (a fight's, a fade's) and a held chord's repeats, which
 * never reach a Key's DOWN. Ctrl alone, not Cmd: a macOS browser has no
 * CTRL+O or CTRL+S of its own, and its Cmd+O stays its own. Called by the
 * title and FieldKeys, scenes being up only once Phaser's listener is in;
 * the first call adds the listener.
 */
export function holdCtrlChords(): void {
  if (chordsHeld) return;
  chordsHeld = true;
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey && CTRL_CHORDS.includes(e.keyCode)) e.preventDefault();
  });
}

/** The keys that open a panel, in the order a frame reads them. */
type PanelKey = Extract<FieldKey, "I" | "B" | "A" | "Q" | "CTRL+O">;
const PANEL_KEYS: readonly PanelKey[] = ["I", "B", "A", "Q", "CTRL+O"];

/** What FieldPanels asks of a panel: whether it is up, its frame, its teardown. */
export interface FieldPanel {
  isActive(): boolean;
  update(): void;
  destroy(): void;
}

/** A panel one of I B A Q CTRL+O opens and closes. */
export interface KeyedPanel extends FieldPanel {
  open(): void;
  close(): void;
}

/**
 * Every panel a map scene puts over its map: the bag (I), the bestiary (B),
 * the trophies (A), the quests (Q) and the settings (CTRL+O), which their
 * keys open and close, and the scene's own, which it opens itself (its
 * dialogue box, the ice hole, the town's shop and the rest). Any of them up,
 * or the help, is the scene's uiBlocking() (blocking()): the scene stands its
 * hero still and runs them (update()) instead.
 *
 * Each is add()ed as the scene builds it, so they are built in the scene's
 * own order as before — a panel registers its key listeners and draws as it
 * is made, which settles which of two listeners on a shared key (ESC, Z, the
 * arrows) hears a press first — and run in that order: the town's dialogue
 * box first, so a talk's answer that opens the shop has the shop running that
 * same frame. Built in create() on the scene's FieldKeys, which queue the
 * keys; the scene's SHUTDOWN handler calls destroy().
 *
 * Built in every map scene, they also start the hero's moves' battle sheets
 * baking a while after it opens (warmMoves).
 */
export class FieldPanels {
  private readonly panels: FieldPanel[] = [];
  private readonly keyed = new Map<PanelKey, KeyedPanel>();
  private readonly scene: Phaser.Scene;
  private readonly keys: FieldKeys;

  constructor(scene: Phaser.Scene, keys: FieldKeys) {
    this.scene = scene;
    this.keys = keys;
    warmMoments(scene);
    scene.time.delayedCall(MOVES_WARM_MS, () => warmMoves(scene));
  }

  /** `panel`, with the key that opens it if it has one; returned for the scene to keep. */
  add<P extends KeyedPanel>(panel: P, key: PanelKey): P;
  add<P extends FieldPanel>(panel: P): P;
  add(panel: FieldPanel, key?: PanelKey): FieldPanel {
    this.panels.push(panel);
    if (key) this.keyed.set(key, panel as KeyedPanel);
    return panel;
  }

  /** A panel or the help up: the scene's uiBlocking(). */
  blocking(): boolean {
    return this.panels.some((p) => p.isActive()) || helpOpen(this.scene);
  }

  /**
   * A frame under a panel: a panel key closes its own panel when that is the
   * one up and is dropped otherwise (it would open a second one over it),
   * then every panel runs.
   */
  update(): void {
    for (const key of PANEL_KEYS) {
      const panel = this.keyed.get(key);
      if (this.keys.take(key) && panel?.isActive()) panel.close();
    }
    for (const panel of this.panels) panel.update();
  }

  /**
   * With none up: the first panel key pressed opens its panel and the
   * scene's update() ends there for the frame (true); the rest wait and are
   * dropped under it. All are taken and dropped once the scene is leaving
   * (FieldKeys.leaving).
   */
  takeOpenKey(): boolean {
    const leaving = this.keys.leaving();
    for (const key of PANEL_KEYS) {
      if (!this.keys.take(key) || leaving) continue;
      this.keyed.get(key)?.open();
      return true;
    }
    return false;
  }

  destroy(): void {
    for (const panel of this.panels) panel.destroy();
  }
}

// How long a map scene runs before it starts on the moves' sheets
// (warmMoves): past its first frames, the town's first already its longest
// (its create), and the sheets its own create queued.
const MOVES_WARM_MS = 1500;

/**
 * The battle sheets of every move the hero knows (skillFx.ts, techFx.ts),
 * queued on `scene`'s warm (fx.ts warmFx: a slice of each frame) the most
 * recently learned first, as a battle queues them. At two texels to a cell a
 * move's sheet a battle has not got to is baked as it is cast, 20-116ms (Bun),
 * and a Lv30 hero's 34 took a battle some 4.4s: baked on the map before the
 * first fight, a battle finds them in. They outlast the scene (textures are
 * the game's); one it leaves unbaked, the next scene or the battle bakes.
 */
export function warmMoves(scene: Phaser.Scene): void {
  const sheetsOf = (s: Skill): string[] => (s.style === "blow" ? SKILL_SHEET_KEYS[s.name] : TECH_SHEET_KEYS[s.name]);
  const known = SKILLS.filter((s) => GameState.player.level >= s.learnLevel).sort((a, b) => b.learnLevel - a.learnLevel);
  if (known.length) warmFx(scene, known.flatMap(sheetsOf));
}

// how often a map scene claims what it has earned (FieldToasts.update)
const CLAIM_EVERY_MS = 1000;
// the time since a scene's last claim, kept across its runs as each scene's
// own counter was: Phaser reuses the instance, and nothing reset it
const sinceClaim = new WeakMap<Phaser.Scene, number>();

/**
 * The toasts every map scene shows alike, on its toast line (`toastY`).
 *
 * SAVED after each save, but a quiet one (quietSave) or one made while
 * `savedHeld()`, by default `blocked()`: a save made in a panel (an equip, a
 * potion, a companion picked) is already told on the panel's own message
 * line, and this toast landed on its top rows (the bag's MATERIALS header).
 *
 * Once a second, with nothing `blocked()` (a panel, a talk or the help up),
 * the achievements the state now meets, the place's next unlock tip (`tip`,
 * unlockTips.ts) and any look the achievements unlock. Earned anywhere, a
 * boss's trophy toasts on the way back from its fight rather than once the
 * hero wanders back to town, the one scene that used to look. A tip or
 * trophy drawn over a panel covered its top rows; the claim just waits for
 * it to close. Either is saved quietly, or the SAVED toast would queue up
 * behind its own news.
 *
 * Built first in create(): its SHUTDOWN unsubscribe has to run before the
 * scene's SHUTDOWN save, or that save would toast on a scene tearing down,
 * and SHUTDOWN listeners run in the order they were added.
 */
// the day whose omen the town has told (FieldToasts), this session
let omenToldDay = -1;

export class FieldToasts {
  private quiet = false;
  private readonly scene: Phaser.Scene;
  private readonly toastY: number;
  private readonly tip?: TipPlace;
  private readonly blocked: () => boolean;

  constructor(
    scene: Phaser.Scene,
    {
      toastY = FIELD_TOAST_Y,
      tip,
      blocked,
      savedHeld = blocked,
    }: { toastY?: number; tip?: TipPlace; blocked: () => boolean; savedHeld?: () => boolean },
  ) {
    this.scene = scene;
    this.toastY = toastY;
    this.tip = tip;
    this.blocked = blocked;
    // the town: no field's omen holds here (omen.ts), and the day's is told
    // once, by update()
    if (tip === "town") leaveFields();
    // what the fights here stand before, on its way as the map opens
    askBackdrop(scene.scene.key);
    const unsubscribe = onSaved(() => {
      if (!this.quiet && !savedHeld()) showToast(scene, "SAVED", toastY);
    });
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe);
  }

  /** A line on this scene's toast row. */
  toast(text: string): void {
    showToast(this.scene, text, this.toastY);
  }

  /** A save with no SAVED toast, for one whose news the scene toasts itself. */
  quietSave(): void {
    this.quiet = true;
    GameState.save();
    this.quiet = false;
  }

  /** The once-a-second claim; the scene's update() calls this every frame. */
  update(delta: number): void {
    const since = (sinceClaim.get(this.scene) ?? 0) + delta;
    sinceClaim.set(this.scene, since);
    if (since < CLAIM_EVERY_MS || this.blocked()) return;
    sinceClaim.set(this.scene, 0);
    const earned = claimAchievements();
    const tipped = this.tip !== undefined && showUnlockTip(this.scene, this.tip, this.toastY);
    // today's omen (omen.ts), once a day's stay in the town and after any tip
    // of this claim: "TODAY: GOLD RUSH OVER THE VOLCANO!" 34 glyphs
    // ...and only onto an empty toast row: the queue behind a toast holds
    // three, and a new hero's first day has tips and trophies enough to push
    // one of them out. Not before the omens have come and the town's tip
    // has said so (fieldGates.ts, unlockTips.ts "omens"; the journal's omen
    // line waits for it too, ui/QuestLog.ts): a new game's town said "TODAY:
    // CALM DAY OVER THE CAVE!" in its first two seconds, an omen and a field
    // no word had named. Held, it comes the day the tip is seen, a claim
    // after it.
    const omen = tipTold("omens") ? omenOn(econDay(), GameState) : null;
    if (this.tip === "town" && omen && !tipped && omenToldDay !== econDay() && !toastOver(this.scene, 0)) {
      omenToldDay = econDay();
      showToast(this.scene, `TODAY: ${OMENS[omen.kind].name} OVER THE ${OMEN_REGION_NAMES[omen.region]}!`, this.toastY);
    }
    if (tipped || earned.length > 0) this.quietSave();
    // showToast keeps one line per scene, so several earned in the same
    // claim (an 8-hit combo that also fells a boss) go in one toast
    const names = earned.map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.name).filter((n): n is string => !!n);
    if (names.length > 0) {
      showToast(this.scene, names.length === 1 ? `ACHIEVEMENT: ${names[0]}!` : `ACHIEVEMENTS: ${names.join(", ")}!`, this.toastY);
    }
    announceLooks(this.scene, earned, this.toastY);
  }
}

// long enough for the SAVED toast to be readable before the title
export const QUIT_SAVE_DELAY = 700;

/**
 * :q on a field: its dialogue box asks, so a touch can tap YES or NO, and Y,
 * N and ESC (the last choice) still answer as the old centre prompt took
 * them. YES runs `quit`, the scene's own (saveAndQuit below); NO just closes
 * the box. The box counts as the scene's uiBlocking(), so the hero and the
 * panel keys stand still under it as under any talk, and the map's tags go.
 */
export function askQuitToTitle(dialogue: DialogueBox, quit: () => void): void {
  Sfx.error();
  dialogue.ask(["QUIT TO TITLE?"], "", ["YES", "NO"], (i) => {
    if (i === 0) quit();
  });
}

/**
 * Save, let the SAVED toast show, then back to the title: YES above, or the
 * settings' QUIT chip on touch, which has no :q. Saved here rather than by the
 * scene's SHUTDOWN handler: that one runs after the toast subscription is
 * torn down, so the player never saw the confirmation. The SHUTDOWN save
 * then just repeats this one. The scene sets its `quitting` first, which
 * keeps its update() from moving the hero or opening a panel meanwhile.
 */
export function saveAndQuit(scene: Phaser.Scene): void {
  GameState.save();
  scene.time.delayedCall(QUIT_SAVE_DELAY, () => scene.scene.start("Title"));
}

/**
 * A map scene's SHUTDOWN, whichever way it left (a fight, an exit or a
 * stair, a new season, the title): save, then destroy `parts` in order —
 * its panels, the minimap, the night, the companion, the help, the touch
 * buttons and whatever else of it holds listeners or game objects. Added
 * once they are all built, at the end of create(), so after FieldToasts'
 * unsubscribe: the save shows no SAVED on a scene tearing down. The town
 * notes the hero's spot for it in a SHUTDOWN listener added just before.
 */
export function saveOnShutdown(scene: Phaser.Scene, parts: ReadonlyArray<{ destroy(): void } | undefined>): void {
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    GameState.save();
    for (const part of parts) part?.destroy();
  });
}

// overruns this close together are one sweep, and the status line adds them
// up ("OVERRUN x6: +760G +524EXP  +2 ITEMS", 40 glyphs at most): each line
// alone was gone 0.6-1.3s later under the next, the sum never read
const OVERRUN_CHAIN_MS = 3000;
// The first overrun a save ever sees (GameState.seenTips "overrun", as the
// battle's first-time lines) says what it was and where it is turned off:
// before, the status line alone came up and the name was only on a settings
// row. News (a "!"), naming the settings as the input in use opens them; at
// retroStyle(5) touch's "O" is 50 glyphs, x 140..1140, clear of the touch
// MENU column (x>=1222) on a field's line, and a keyboard's "CTRL+O" 55
// (x 90..1190) and a pad's "START" 54 have no column. It waits for an empty
// toast row (OVERRUN_TIP_POLL_MS), so it comes after the status line and its
// news: put in the line behind them, a sweep's status lines (one every
// 0.35s, each its own topic) pushed it off the front of the three that wait,
// and a five-slime sweep showed x2, x4 and x5 but never the tip. Marked seen
// only once shown, so a fight or an exit before then leaves it for the next.
// The first status line is up 1.3s, so the tip follows it by about 0.5s.
const overrunTip = (): string => `OVERRUN! WEAK FOES FALL AT A TOUCH. TURN OFF IN ${isTouchDevice() ? "O" : keyNames("CTRL+O")}.`;
const OVERRUN_TIP_POLL_MS = 200;
// the scenes with the tip waiting to go up
const overrunTipWaits = new WeakSet<Phaser.Scene>();

let sweep: { scene: string; at: number; count: number; gold: number; exp: number; items: number } | null = null;

function tellOverrunOnce(scene: Phaser.Scene, toasts: FieldToasts): void {
  if (!GameState.seenTips || GameState.seenTips.includes("overrun") || overrunTipWaits.has(scene)) return;
  overrunTipWaits.add(scene);
  // the scene's clock goes at SHUTDOWN and its instance is reused: clear the mark with it
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => overrunTipWaits.delete(scene));
  // two polls in a row with the row empty: between two toasts it is empty
  // for a frame while the next waits its turn, and the tip must go up at
  // once rather than wait in that line (a toast up is never pushed off; the
  // next status line waits behind it)
  let idle = 0;
  const poll = scene.time.addEvent({
    delay: OVERRUN_TIP_POLL_MS,
    loop: true,
    callback: () => {
      idle = toastShowing(scene) ? 0 : idle + 1;
      if (idle < 2) return;
      poll.remove();
      overrunTipWaits.delete(scene);
      const seen = GameState.seenTips;
      if (!seen || seen.includes("overrun")) return;
      seen.push("overrun");
      toasts.quietSave();
      toasts.toast(overrunTip());
    },
  });
}

/**
 * A foe of `kind` met in the open (a roamer touched, or the grass's roll):
 * "overrun" if it fell on the spot (overrun.ts: paid, saved and toasted
 * here, the scene has only its cooldown to set), else the elite roll made
 * for the meeting, which goes to the battle as its data's `elite`. Not for a
 * seal's keeper or a runner, which are always fought.
 *
 * The foe falls where it stood: the roamer of that kind the hero touches is
 * taken out of `roamers` and its sprite is the one knocked back; out of the
 * grass a picture of it appears a step ahead of the hero for the same end
 * (momentFx.ts overrunHit).
 */
export function meetFoe(
  scene: Phaser.Scene,
  toasts: FieldToasts,
  kind: string,
  hero: Phaser.Physics.Arcade.Sprite,
  roamers: Roamer[],
): EliteKind | null | "overrun" {
  // WILD HUNT (omen.ts): one roll more for an elite, by rollElite's own
  // rules but for its chance (the first number it draws is given as 0); an
  // elite is never overrun, so it goes straight to its fight
  if (Math.random() < omenEliteExtra()) {
    const draws = [0];
    const rand = (): number => draws.pop() ?? Math.random();
    const forced = rollElite(ENEMIES[kind] ?? ENEMIES.slime, { arena: false, practice: false, abyss: false }, rand);
    if (forced) return forced;
  }
  const met = meet(kind, GameState.overrun);
  if (!met.overrun) return met.elite;
  const result = settleOverrun(met.enemy);
  toasts.quietSave();
  const { status, news } = overrunLines(result);
  const now = Date.now();
  if (!sweep || sweep.scene !== scene.scene.key || now - sweep.at > OVERRUN_CHAIN_MS)
    sweep = { scene: scene.scene.key, at: now, count: 0, gold: 0, exp: 0, items: 0 };
  sweep.at = now;
  sweep.count += 1;
  sweep.gold += result.payout.gold;
  sweep.exp += result.payout.exp;
  sweep.items += result.payout.found.length;
  const items = sweep.items > 0 ? `  +${sweep.items} ITEM${sweep.items > 1 ? "S" : ""}` : "";
  toasts.toast(sweep.count === 1 ? status : `OVERRUN x${sweep.count}: +${sweep.gold}G +${sweep.exp}EXP${items}`);
  for (const line of news) toasts.toast(line);
  tellOverrunOnce(scene, toasts);
  if (result.levels) Sfx.levelup();
  else {
    Sfx.strike();
    scene.time.delayedCall(120, () => Sfx.pickup());
  }
  const roamer = roamers.find((r) => r.kind === kind && scene.physics.overlap(hero, r.sprite));
  if (roamer) roamers.splice(roamers.indexOf(roamer), 1);
  const body = roamer?.sprite.body as Phaser.Physics.Arcade.Body | undefined;
  if (body) body.enable = false;
  // out of the grass: a step ahead the way the hero walks (it rolls only
  // while walking), not always to its right
  const v = hero.body?.velocity ?? { x: 1, y: 0 };
  const [ax, ay] = Math.abs(v.x) >= Math.abs(v.y) ? [Math.sign(v.x) || 1, 0] : [0, Math.sign(v.y)];
  const texture = (ENEMIES[kind] ?? ENEMIES.slime).texture;
  const sprite = roamer?.sprite ?? stand(scene, scene.add.image(hero.x + ax * 40, hero.y + ay * 40, texture));
  scene.tweens.killTweensOf(sprite);
  // its feet: a grid's texture's bottom row, not a sheet's cell's
  overrunHit(scene, sprite, hero, fieldStance(scene, texture).feet, sweep.count);
  if (result.levels) fieldLevelUp(scene, hero);
  return "overrun";
}

/**
 * Asks for the drawings the fighters of the battle against `kinds` move in
 * (sheets.ts wantCuts), as the field fades out on them: some 200KB each, here
 * by the time it opens.
 */
export function askCuts(...kinds: readonly string[]): void {
  for (const who of [SHEET_HERO, ...kinds.map((kind) => ENEMIES[kind]?.texture)]) if (who) void wantCuts(who);
}
