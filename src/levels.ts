import { NESTS } from "./nest";
import { OVERWORLD_MAP } from "./overworldMap";
// seals.ts and shards.ts read TILE back from here, but only inside their
// functions, so the loop between the modules is safe at load
import { SEALS } from "./seals";
import { SHARD_CELLS } from "./shards";
export const TILE = 64;

export const T_GRASS = 0;
export const T_WATER_A = 1;
export const T_WATER_B = 2;
export const T_TREE = 3;
export const T_PATH = 4;
export const T_TALL = 5;
export const T_HOUSE = 6;
export const T_SOIL = 7;
// Volcano terrain, appended after art/tilesets.ts's variation frames (8..22).
// Lava swaps A/B on a timer the way water does; scorched ground marks the
// monster zones there the way tall grass does everywhere else.
export const T_ASH = 23;
export const T_LAVA_A = 24;
export const T_LAVA_B = 25;
export const T_ROCK = 26;
export const T_SCORCH = 27;

export const MAP_W = OVERWORLD_MAP.rows[0].length;
export const MAP_H = OVERWORLD_MAP.rows.length;

export const SOLID = new Set<number>([T_WATER_A, T_WATER_B, T_TREE, T_HOUSE, T_LAVA_A, T_LAVA_B, T_ROCK]);
/**
 * Tiles that draw a thing standing *on* the ground rather than the ground
 * itself. Their art is cropped to the object with a transparent background, so
 * they render on the scene's object layer (with ground painted underneath)
 * instead of the terrain layer — see buildTileLayers in sceneCommon.ts.
 */
export const OBJECT_TILES = new Set<number>([T_TREE, T_HOUSE, T_ROCK]);
export const TALL_GRASS = T_TALL;

export interface MonsterZone {
  cx: number;
  cy: number;
  w: number;
  h: number;
  // roamers in it: `count`, or with `most` anything from `count` to `most`,
  // rolled each time the field is made (rollZoneCount). A count of 1 is a
  // boss's room: the scenes, markZones and objective.ts tell it by that.
  count: number;
  most?: number;
  kind?: "slime" | "goblin" | "wolf" | "bat" | "wasp" | "spider" | "orc" | "frostMoth" | "yeti" | "magmaSlime" | "fireImp" | "salamander";
}

/**
 * How many roam `zone` this time its field is made: a number in the zone's
 * range, so a pack on the map is not the same size every visit (every zone
 * held 3 or 2 and the map read as "packs of three", while a battle's pack,
 * which pack.ts rolls on its own, runs to five). The field is made again
 * after every fight, so nothing is saved. The ranges, in the zones' rows:
 * 4..5 for a blind or shy kind and in a 3x2 box, 3..4 for one that gives
 * chase, 3..5 for the spiders, which see under two tiles. Measured with a
 * bot (2026-11, against the old 3s and 2s): a walk round each field met
 * roamers 1-10% more often in the cave, the forest and the volcano and 39%
 * more in the snow field (still the fewest), with 23-58% more of them out;
 * a hero inside a pack's notice who walked off 0.3s after its "!" was
 * caught no more often than before in each field (the cave's bats by the
 * way in aside, 76% then 94% of a few dozen tries: the way in ran beside
 * their box, and has a way round it since, DUNGEON_ZONES). That is the
 * walk's speed against the kind's (temper.ts), not the size of the pack.
 */
export const rollZoneCount = (zone: MonsterZone, rand: () => number = Math.random): number =>
  zone.most && zone.most > zone.count ? zone.count + Math.floor(rand() * (zone.most - zone.count + 1)) : zone.count;

/**
 * Where `n` roamers of `zone` start: over the middle 60% of the box, as
 * addRoamer places one, but a cell each of a grid laid over it (a shuffled
 * pick when it has a cell to spare), jittered inside the cell. Each placed
 * on its own at random, five in a 2x2 box came up stacked on a spot or two,
 * a heap of sprites and not a pack, and the field is made again after every
 * fight, right where the hero is set down.
 */
export function zoneSpots(zone: MonsterZone, n: number, rand: () => number = Math.random): Array<{ x: number; y: number }> {
  const w = zone.w * 0.6;
  const h = zone.h * 0.6;
  const cols = Math.max(1, Math.ceil(Math.sqrt((n * w) / h)));
  const rows = Math.max(1, Math.ceil(n / cols));
  const cells = Array.from({ length: cols * rows }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells.slice(0, n).map((c) => ({
    x: zone.cx - w / 2 + ((c % cols) + 0.5 + (rand() - 0.5) * 0.5) * (w / cols),
    y: zone.cy - h / 2 + (Math.floor(c / cols) + 0.5 + (rand() - 0.5) * 0.5) * (h / rows),
  }));
}

// The town's packs roll as the fields' do (rollZoneCount). No temper here
// (TownScene passes no hunt), so a pack only meets a hero who walks into
// it: slimes go to 5, the wolves (near twice a slime's HP and ATK) to 4.
export const MONSTER_ZONES: MonsterZone[] = [
  // the first SLIMES of a new game: the grass off the high street's west end,
  // on the first screen and out of the GAMBLER's talk circle
  { cx: 1 * TILE, cy: 6 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 5 },
  // the corner past the cave, wild ground no walk through the town crosses. A
  // row down from the map's top, where a pack's heads (the TROLL KING's most
  // of all) were up under the HUD
  { cx: 25 * TILE, cy: 2 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "wolf" },
  // the meadow south of the low street, a tile of open grass off it
  { cx: 11 * TILE, cy: 14 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 5 },
  { cx: 15 * TILE, cy: 14 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 5 },
  // east of the volcano road, two rows under the forest lane
  { cx: 24 * TILE, cy: 15 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "wolf" },
];

// Battle ends leave the hero standing where the fight started — inside the
// monster zone, so the post-battle encounter lock expiring right there pulls
// them straight into another fight. This finds the nearest walkable tile
// outside every zone (within `maxTiles` tiles) for the scene to teleport to.
export function escapeFromZones(
  zones: MonsterZone[],
  x: number,
  y: number,
  walkable: (tx: number, ty: number) => boolean,
  maxTiles = 6,
): { x: number; y: number } | null {
  // Clearance from the zone edge: half a tile, so the hero's 40x32 body
  // never reaches back into the zone (or into the dungeon exit trigger).
  const pad = TILE * 0.5;
  const inZone = (px: number, py: number, p: number): boolean =>
    zones.some((z) => Math.abs(px - z.cx) <= z.w / 2 + p && Math.abs(py - z.cy) <= z.h / 2 + p);
  if (!inZone(x, y, TILE * 0.25)) return null;
  let best: { x: number; y: number; d: number } | null = null;
  const cx = Math.floor(x / TILE);
  const cy = Math.floor(y / TILE);
  for (let ty = cy - maxTiles; ty <= cy + maxTiles; ty++) {
    for (let tx = cx - maxTiles; tx <= cx + maxTiles; tx++) {
      const wx = tx * TILE + TILE / 2;
      const wy = ty * TILE + TILE / 2;
      if (inZone(wx, wy, pad)) continue;
      if (!walkable(tx, ty)) continue;
      const d = Math.hypot(wx - x, wy - y);
      if (!best || d < best.d) best = { x: wx, y: wy, d };
    }
  }
  return best ? { x: best.x, y: best.y } : null;
}

const CHARS: Record<string, number> = {
  G: T_GRASS,
  W: T_WATER_A,
  T: T_TREE,
  P: T_PATH,
  h: T_TALL,
  H: T_HOUSE,
  S: T_SOIL,
  A: T_ASH,
  L: T_LAVA_A,
  R: T_ROCK,
};

// index -> char, the reverse of CHARS, for the map editor's export/save
const TILE_CHARS: Record<number, string> = Object.fromEntries(Object.entries(CHARS).map(([c, i]) => [i, c]));

export const mapToRows = (map: number[][]): string[] => map.map((row) => row.map((t) => TILE_CHARS[t] ?? "G").join(""));

const rowsToMap = (rows: string[]): number[][] =>
  Array.from({ length: MAP_H }, (_, y) => Array.from({ length: MAP_W }, (_, x) => CHARS[rows[y]?.[x]] ?? T_GRASS));

const MAP_KEY = "magic-world-map";

export interface MapOverride {
  tiles: string[];
  landmarks: Record<string, { x: number; y: number }>;
}

let mapOverride: MapOverride | null = null;

// Landmarks the in-game map editor (F2) can move. Every consumer reads .x/.y
// when its scene is created, so an override only has to mutate these objects
// before that — nothing copies the numbers at module load.
export const EDITABLE_POS: Record<string, { x: number; y: number }> = {};

export function saveMapOverride(override: MapOverride): void {
  mapOverride = override;
  localStorage.setItem(MAP_KEY, JSON.stringify(override));
}

export function clearMapOverride(): void {
  mapOverride = null;
  localStorage.removeItem(MAP_KEY);
}

/** Back to the shipped town (the editor's R), its landmarks too: the next build of the level reads only the ground anew. */
export function resetMap(): void {
  clearMapOverride();
  for (const [name, pos] of Object.entries(LANDMARKS)) Object.assign(EDITABLE_POS[name], pos);
}

export function hasMapOverride(): boolean {
  return mapOverride !== null;
}

// Called once at boot, before any scene is created.
export function loadMapOverride(): void {
  try {
    const raw = localStorage.getItem(MAP_KEY);
    if (!raw) return;
    const data = JSON.parse(raw) as MapOverride;
    if (!Array.isArray(data.tiles)) return;
    // drawn over a town of another size (28 x 20 up to 2026-12): nothing in it
    // is where this one's monsters and villagers expect it. Put by under its
    // size, not dropped: the editor's next save or R would take it with it
    const [w, h] = [data.tiles[0]?.length ?? 0, data.tiles.length];
    if (w !== MAP_W || h !== MAP_H) {
      try {
        localStorage.setItem(`${MAP_KEY}-${w}x${h}`, raw);
        localStorage.removeItem(MAP_KEY);
      } catch {
        /* no room for the copy: it stays where it is, unread */
      }
      return;
    }
    mapOverride = data;
    for (const [name, pos] of Object.entries(data.landmarks ?? {})) {
      const target = EDITABLE_POS[name];
      if (target && typeof pos?.x === "number" && typeof pos?.y === "number") {
        target.x = pos.x;
        target.y = pos.y;
      }
    }
  } catch {
    // a bad override is dropped; with storage blocked (site data off) the
    // read above threw and so would the removal, which would stop the boot
    mapOverride = null;
    try {
      localStorage.removeItem(MAP_KEY);
    } catch {
      /* nothing stored to drop */
    }
  }
}

// A 2x2 zone's ragged rim: a 4x4 mask with the zone's own cells at (1..2,
// 1..2), each one lumpy in its own way so no patch reads as a box.
const ZONE_RIMS = [
  [".h..", "hhh.", ".hh.", "...."],
  ["....", ".hhh", "hhh.", "...."],
  ["..h.", ".hh.", ".hhh", "...."],
  ["....", ".hh.", "hhh.", "..h."],
  [".h..", ".hhh", ".hh.", "..h."],
];

// Tall grass is how the map shows where monsters roam, so it is stamped from
// MONSTER_ZONES rather than positioned by hand — the two drifted apart when the
// map was resized and zones ended up marked in the wrong place, or not at all.
// A 2x2 zone also gets a rim from ZONE_RIMS, picked by where it sits, so the
// patch is a clump rather than a square (sceneCommon frays its edge as well).
// The rim only covers open `ground` — never a road, water, a tree — and never
// a cell in `keepClear` (landmarks, chests); the roamers keep to the rect.
// The box itself is stamped over whatever lies there, a road or a rock too,
// so a field's road keeps a tile of open ground from every box and rim.
function markZones(
  map: number[][],
  zones: MonsterZone[],
  marker = T_TALL,
  ground = T_GRASS,
  keepClear: ReadonlyArray<{ x: number; y: number }> = [],
): void {
  const inMap = (tx: number, ty: number): boolean => tx >= 0 && tx < map[0].length && ty >= 0 && ty < map.length;
  const clear = new Set(keepClear.map((p) => `${Math.floor(p.x / TILE)},${Math.floor(p.y / TILE)}`));
  for (const z of zones) {
    const x0 = Math.round((z.cx - z.w / 2) / TILE);
    const y0 = Math.round((z.cy - z.h / 2) / TILE);
    const x1 = Math.round((z.cx + z.w / 2) / TILE);
    const y1 = Math.round((z.cy + z.h / 2) / TILE);
    for (let ty = y0; ty < y1; ty++) {
      for (let tx = x0; tx < x1; tx++) {
        if (inMap(tx, ty)) map[ty][tx] = marker;
      }
    }
    if (x1 - x0 !== 2 || y1 - y0 !== 2) continue;
    const rim = ZONE_RIMS[(x0 * 3 + y0 * 7) % ZONE_RIMS.length];
    rim.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        const tx = x0 - 1 + dx;
        const ty = y0 - 1 + dy;
        if (row[dx] === "h" && inMap(tx, ty) && map[ty][tx] === ground && !clear.has(`${tx},${ty}`)) map[ty][tx] = marker;
      }
    });
  }
}

// Clipped to `map`'s own size: every map but the town's is smaller than
// MAP_W x MAP_H, and a cell past a field's edge inside the town's bound threw
// (a row past the foot) or widened its row (a cell past the east edge)
function stamp(map: number[][], x0: number, y0: number, rows: string[]): void {
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const c = CHARS[rows[y][x]];
      if (c === undefined) continue;
      const tx = x0 + x;
      const ty = y0 + y;
      if (ty >= 0 && ty < map.length && tx >= 0 && tx < map[ty].length) map[ty][tx] = c;
    }
  }
}

// a field drawn as it lies, a row a line in CHARS' letters
const drawn = (rows: readonly string[]): number[][] => rows.map((row) => Array.from(row, (c) => CHARS[c] ?? T_GRASS));

// a field's seal stone and plates, nest and star shards, as points for
// markZones to keep its rims off
const marks = (region: keyof typeof SEALS): Array<{ x: number; y: number }> =>
  [SEALS[region].at, ...SEALS[region].plates, NESTS[region].at, ...SHARD_CELLS[region]].map(([tx, ty]) => ({
    x: tx * TILE + TILE / 2,
    y: ty * TILE + TILE / 2,
  }));

export function buildLevel(): number[][] {
  // a map edited in-game wins outright: it is already the finished grid, so
  // markZones below is deliberately skipped for it — an override is trusted
  // as final and never has code-driven state re-stamped onto it (the same way
  // MapEditor takes landmark positions straight from the override rather than
  // recomputing them). Don't "fix" this without re-checking that. Anything
  // that must apply to both paths belongs in the scene that owns the tilemap
  // layer, not here — tile variation and autotile transitions both need the
  // layer, which doesn't exist yet at this point.
  if (mapOverride) return rowsToMap(mapOverride.tiles);
  const map = rowsToMap(OVERWORLD_MAP.rows);
  // tall grass still comes from MONSTER_ZONES rather than the rows in the map
  // file, so moving a zone in code can never drift from the grass marking it
  markZones(map, MONSTER_ZONES, T_TALL, T_GRASS, townRimClear(map));
  return map;
}

// The town's rims keep a tile of open ground from every road and landmark,
// as the fields' roads keep theirs from every box and rim: a rim cell next
// to a road had a hero walking the road a step from the grass, and one next
// to a keeper put the grass in the talk circle (the SHOP's, the
// BLACKSMITH's, the GAMBLER's). Every cell round a road or a landmark's
// tile, as points for markZones. The boxes themselves are placed clear of
// both (MONSTER_ZONES).
function townRimClear(map: readonly (readonly number[])[]): Array<{ x: number; y: number }> {
  const cells: Array<[number, number]> = Object.values(EDITABLE_POS).map((p) => [Math.floor(p.x / TILE), Math.floor(p.y / TILE)]);
  map.forEach((row, ty) => {
    row.forEach((t, tx) => {
      if (t === T_PATH) cells.push([tx, ty]);
    });
  });
  return cells.flatMap(([tx, ty]) =>
    [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ x: (tx + dx) * TILE + TILE / 2, y: (ty + dy) * TILE + TILE / 2 }))),
  );
}

// on the high street, four tiles west of the ELDER: the first screen holds
// him, the shops, HOME, both boards and the cave's mouth
// mutable copies: the map editor moves these at runtime, the data file stays
const LANDMARKS = OVERWORLD_MAP.landmarks;

export const PLAYER_SPAWN = { ...LANDMARKS.PLAYER_SPAWN };
export const NPC_POS = { ...LANDMARKS.NPC_POS };
export const HOUSE_POS = { ...LANDMARKS.HOUSE_POS };
export const SHOP_POS = { ...LANDMARKS.SHOP_POS };
// Landmark positions, laid out in the map editor along with the grid above.
// Two things each of them has to keep: a walkable tile (the editor will not
// stop you dropping one on water), and 120px of clearance from the next
// interactive spot, or a Z press near the seam picks the wrong one.
//
// FOREST, SNOW PASS and VOLCANO are roads running off the map: each sits on
// the road's last tile at the edge, with two walkable road tiles inward of it
// (a returning hero is set down there, off the trigger) and its signpost one
// tile in, beside the road (TownScene.addMapExit). The CAVE is the one exit in
// the middle of the map; the high street runs by its mouth and a returning
// hero steps out two and a half tiles south of it, on the road down.
//
// The town is two streets joined by three roads. The high street's keepers
// stand on its north side, the low street's on its own, each facing the
// hero; HOME has the block between the first two roads with the square under
// its door, the farm the one west of it with the pond over the low street, and
// what fights (HUNTER, ARENA, GUARD, ABYSS) the east.
export const CAVE_POS = { ...LANDMARKS.CAVE_POS };
// hero record board, in the garden over the farm: its tag on the row under
// the high street, clear of the road
export const RANK_BOARD_POS = { ...LANDMARKS.RANK_BOARD_POS };

// monster hunter offering side bounties, on the low street under the BOUNTY
// BOARD, the hunt's two givers a block's height apart
export const HUNTER_POS = { ...LANDMARKS.HUNTER_POS };

// gambler offering the lucky wheel, at the high street's west end
export const GAMBLER_POS = { ...LANDMARKS.GAMBLER_POS };

// bounty board, between the BLACKSMITH and the HUNTER, on the way from the
// shops to the cave and to every other exit
export const BOUNTY_BOARD_POS = { ...LANDMARKS.BOUNTY_BOARD_POS };

// Fishing spot on the pond's west bank, with its signpost two tiles west and
// one up, its tag clear of the water and of the street's end
export const FISH_POS = { ...LANDMARKS.FISH_POS };
export const FISH_SIGN_POS = { ...LANDMARKS.FISH_SIGN_POS };

// Farm plot centre, on the tilled field itself, open to the low street, with
// the signpost on the grass a tile west of its fence.
export const FARM_POS = { ...LANDMARKS.FARM_POS };
export const FARM_SIGN_POS = { ...LANDMARKS.FARM_SIGN_POS };

// The four tilled plots, on the corners of the 3x2 field so the middle column
// stays clear for the hero to stand on FARM_POS. Derived from FARM_POS rather
// than listed, so moving the farm in the editor moves its plots with it.
// Index matches GameState.farm.
export const farmPlots = (): Array<{ x: number; y: number }> => [
  { x: FARM_POS.x - TILE, y: FARM_POS.y - TILE },
  { x: FARM_POS.x + TILE, y: FARM_POS.y - TILE },
  { x: FARM_POS.x - TILE, y: FARM_POS.y },
  { x: FARM_POS.x + TILE, y: FARM_POS.y },
];

export const DUNGEON_W = 24;
export const DUNGEON_H = 16;
export const DUNGEON_ENTRY = { x: 10 * TILE + TILE / 2, y: 1 * TILE + TILE / 2 };

export const DUNGEON_ZONES: MonsterZone[] = [
  // Slimes and goblins, half each: the goblins give chase, the slimes don't.
  // Both boxes lie on whole tiles, as buildDungeon's markZones marks them: a
  // 3-wide box centred on a tile is marked half a tile east of where its
  // roamers go. The west one is on rows 5-6, under the north-west pool: on
  // rows 4-5 its box took in two of the pool's cells, (2,4) and (3,4), and
  // its slimes stood on the water. The east one is a tile clear of the bats'
  // box at x 11-12 (it was half a tile).
  { cx: 3.5 * TILE, cy: 6 * TILE, w: 3 * TILE, h: 2 * TILE, count: 4, most: 5 },
  { cx: 15.5 * TILE, cy: 6 * TILE, w: 3 * TILE, h: 2 * TILE, count: 4, most: 5 },
  // The king's room is x 7..12, rows 11-12, under the doorway at (9..10, 10);
  // rows 13-14 under it are the cave's south passage, open from x 1 to 18.
  // A box on rows 12..14 took the king's body (36px under its middle) down
  // to y 924, across the whole passage. In this one its body ends at y 860,
  // so row 14 stays free, and the 96px sprite's top comes 8px into the room's
  // top wall (12 at the top of a hop). Centred on row 12 it came 40px in.
  { cx: 10 * TILE, cy: 12.25 * TILE, w: 3 * TILE, h: 1.5 * TILE, count: 1 },
  // clear of the entry spawn at (10.5, 3.5) — this zone used to cover it, so
  // walking into the cave dropped the player straight onto a bat. The way in
  // runs down past its west side, and the column at x=8, two tiles clear of
  // the box, is the way round it. A pillar at (8-9,4) closed that column, and
  // a bot walking from the way in by the path that keeps off the zones met the
  // bats 5 times in 8 on the way to the king's door, 5 in 8 to the nest and
  // every time to the shrine; round by x=8, none in 8 to any of them
  // (2026-11-27). The shortest way to the shrine still passes them.
  { cx: 12 * TILE, cy: 5 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "bat" },
  { cx: 21 * TILE, cy: 10 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "bat" },
  { cx: 4 * TILE, cy: 12 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "bat" },
];

// The stair down to the ABYSS (abyss.ts), shown once the FLAME DRAKE has
// fallen: in the cave's south-east pocket, its deepest corner, reached past
// the bats by the gap at (22,12) or clear of them by the one at (20,13). Its
// "ABYSS" tag (100px) sits at x 1198..1298, y 838..872 — over the pocket's
// mouth and its boulder, clear of the chest and inside the map.
export const ABYSS_STAIRS_POS = { x: 19 * TILE + TILE / 2, y: 14 * TILE + TILE / 2 };

export const TREASURE_POS: Array<{ id: string; x: number; y: number }> = [
  { id: "dungeon-1", x: 7 * TILE + TILE / 2, y: 4 * TILE + TILE / 2 },
  { id: "dungeon-2", x: 17 * TILE + TILE / 2, y: 10 * TILE + TILE / 2 },
  // In the stair's pocket, off the way in: it stood in the gap at (22,12),
  // where it read as a wall across the only way to the stair (a player took
  // the stair for gone). Three tiles east of the stair, its corner.
  { id: "dungeon-3", x: 22 * TILE + TILE / 2, y: 14 * TILE + TILE / 2 },
];

// The field shrines (shrine.ts, ui/Shrine.ts), one a field and off its road:
// each stands on open floor more than a tile clear of every monster zone and
// three or more from the chests, and is solid (the stone's own body, not a
// tile). The cave's is in the middle hall's south-east nook, east of the seal; the
// forest's on the north bank of the pond past the road's end; the snow
// field's under the rocks south-east of the golem's basin; the volcano's
// west of the way in, on the way to the nest (east of the crater's moat, at
// (18,13), a day's round of shrine, nest, stall and drake was 49 steps, and is
// 38 from here). On row 1 a stone's Z cue, over its tag, would lie under the
// HUD. Their "SHRINE" tags (120px) sit over the stones,
// inside every map and with no other tag near. None is in a map's south-east
// corner or against its east wall: with the camera hard against those the
// stone at (22,15) in the forest and (20,14) in the snow sat under the touch
// Z and ESC discs, and the tag of one at (22,6) in the cave under the touch
// menu's column.
// The cave's stood at (1,8) after that: clear of the discs for a hero beside
// it, but on the way in (the camera at the map's top) it lay under the touch
// D-pad, as it did from 41 of the cave's 247 cells. At (14,9) no cell the
// hero can stand on puts the stone or its tag under any disc.
export const DUNGEON_SHRINE_POS = { x: 14 * TILE + TILE / 2, y: 9 * TILE + TILE / 2 };
export const FOREST_SHRINE_POS = { x: 20 * TILE + TILE / 2, y: 12 * TILE + TILE / 2 };
export const SNOW_SHRINE_POS = { x: 17 * TILE + TILE / 2, y: 14 * TILE + TILE / 2 };
export const VOLCANO_SHRINE_POS = { x: 8 * TILE + TILE / 2, y: 2 * TILE + TILE / 2 };

// Where the PEDDLER stands on the day a field is his (peddler.ts,
// ui/Peddler.ts): by the road in each, so he is met on the way in, on open
// floor clear of the monster zones, the chests, the shrine and the star
// shards, and solid as the shrine is. The cave's is east of the north pool,
// the forest's between its road and the grove west of it, the snow field's between the
// two eastern zones, the volcano's under the east lava pool, beside the way
// down from the way in (at (14,5), in it, he shut the lane past the slimes).
// In the narrows at (13,4), one step from where the way in sets the hero
// down, his tag lay over the hero and his Z cue was up on arrival.
export const DUNGEON_PEDDLER_POS = { x: 18 * TILE + TILE / 2, y: 3 * TILE + TILE / 2 };
export const FOREST_PEDDLER_POS = { x: 14 * TILE + TILE / 2, y: 6 * TILE + TILE / 2 };
export const SNOW_PEDDLER_POS = { x: 16 * TILE + TILE / 2, y: 7 * TILE + TILE / 2 };
export const VOLCANO_PEDDLER_POS = { x: 15 * TILE + TILE / 2, y: 6 * TILE + TILE / 2 };

// The cave's walls and pillars are T_ROCK, the volcano's boulder: a tree
// skinned grey still read as a tree. art/tilesets.ts CAVE_SKIN draws it as
// plain cave rock with no lava crack. Same solidity as the trees it replaced,
// so the layout, its reachability and every zone are unchanged.
export function buildDungeon(): number[][] {
  const map: number[][] = Array.from({ length: DUNGEON_H }, () => Array<number>(DUNGEON_W).fill(T_PATH));

  for (let x = 0; x < DUNGEON_W; x++) {
    map[0][x] = T_ROCK;
    map[DUNGEON_H - 1][x] = T_ROCK;
  }
  for (let y = 0; y < DUNGEON_H; y++) {
    map[y][0] = T_ROCK;
    map[y][DUNGEON_W - 1] = T_ROCK;
  }

  // pools of overlapping 2x2s (see the forest's ponds), none a rectangle
  stamp(map, 1, 2, ["WW.", "WWW", ".WW"]);
  stamp(map, 14, 2, [".WW", "WWW", "WW."]);
  stamp(map, 1, 9, [".WW", "WWW", "WW."]);
  stamp(map, 14, 9, [".WW", "WWW", "WW."]);

  stamp(map, 4, 7, [".R", "R."]);

  for (let x = 6; x <= 13; x++) {
    if (x === 9 || x === 10) continue; // doorway down into the boss room
    map[10][x] = T_ROCK;
  }
  map[11][6] = T_ROCK;
  map[12][6] = T_ROCK;
  map[11][13] = T_ROCK;
  map[12][13] = T_ROCK;

  stamp(map, 21, 3, ["WW", "WW", ".W"]);
  stamp(map, 19, 5, [".R", "RR"]);
  // (20,13) and, by the west wall, (3,14) stay open: with rocks there the only
  // ways to the stair's pocket and to the south-west corner's shard ran along
  // the bats' boxes
  stamp(map, 19, 13, ["R"]);
  stamp(map, 21, 12, ["R"]);
  stamp(map, 17, 14, ["RR"]);
  stamp(map, 20, 2, ["R"]);
  stamp(map, 23, 12, ["R", "R"]);

  // The monster zones' floor a darker stone (art/tilesets.ts CAVE_TALL_PALETTE),
  // marked as the fields' tall grass is: the cave showed none, and a pack was
  // only seen once it moved. The king's room stays bare, as the forest's
  // golem's clearing does, so the KING SLIME is still a surprise. The rims
  // keep off every point a walk here is for: the way in and the cell it sets
  // the hero down on, the chests, the shrine, the stall, the stair, the
  // seal's stone and plates, the nest and the star shards.
  markZones(
    map,
    DUNGEON_ZONES.filter((z) => z.count > 1),
    T_TALL,
    T_PATH,
    [
      DUNGEON_ENTRY,
      { x: DUNGEON_ENTRY.x, y: DUNGEON_ENTRY.y + 2 * TILE },
      ...TREASURE_POS,
      DUNGEON_SHRINE_POS,
      DUNGEON_PEDDLER_POS,
      ABYSS_STAIRS_POS,
      ...marks("dungeon"),
    ],
  );

  return map;
}

// Forest: 26x18, glades between walls of trees. The road runs from the way in
// down the middle to the golem's clearing; west of its grove lie the pond and
// the spiders' and orcs' glades, east of it the wasps' and the shrine's. Each
// joins the next: only the shard's nook at (17,16) is walked back out of.
export const FOREST_W = 26;
export const FOREST_H = 18;
export const FOREST_ENTRY = { x: 12 * TILE + TILE / 2, y: 1 * TILE + TILE / 2 };

// World-map position of the forest entrance, where the eastern lane runs off
// the map's east edge
export const FOREST_POS = { ...LANDMARKS.FOREST_POS };

export const FOREST_ZONES: Array<MonsterZone & { kind?: "wasp" | "spider" | "orc" }> = [
  { cx: 3 * TILE, cy: 3 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "wasp" },
  { cx: 21 * TILE, cy: 3 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "wasp" },
  // the west spiders, out of the walk round the pond from the chest at (4,7)
  // to the seal's plate on the west wall (1,9): in a box at (4-5, 9-10) that
  // walk was in their notice (1.75 tiles) from every side, and a careful walk
  // there met them 4 times in 6. At (6-7, 10-11) the nearest cell of it,
  // (4,8), is 147px from where they can stand, and the seal's stone keeps a
  // tile and a half clear
  { cx: 7 * TILE, cy: 11 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 5, kind: "spider" },
  { cx: 21 * TILE, cy: 9 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 5, kind: "spider" },
  { cx: 6 * TILE, cy: 14 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "orc" },
  { cx: 14 * TILE, cy: 13 * TILE, w: 3 * TILE, h: 2 * TILE, count: 1 }, // moss golem boss
];

export const FOREST_TREASURE_POS: Array<{ id: string; x: number; y: number }> = [
  { id: "forest-1", x: 4 * TILE + TILE / 2, y: 7 * TILE + TILE / 2 },
  { id: "forest-2", x: 21 * TILE + TILE / 2, y: 6 * TILE + TILE / 2 },
  { id: "forest-3", x: 9 * TILE + TILE / 2, y: 4 * TILE + TILE / 2 },
  { id: "forest-4", x: 16 * TILE + TILE / 2, y: 13 * TILE + TILE / 2 },
];

// The gap in the top wall is the way back to town (sceneCommon's
// addTownExitSign). The road ends on the seal's plate at (17,10), "where the
// road gives out" (seals.ts), and keeps a tile of grass from every box and
// rim. The inner walls step a tile aside from row to row: straight up a column
// they read as planted. No water is a tile wide: the shoreline art sharpens
// that into a spike.
// biome-ignore format: the map as it lies, a row a line
const FOREST_ROWS = [
  "TTTTTTTTTTTPPTTTTTTTTTTTTT",
  "TGGGGGGGGGGPPGTTTTGGGGGTTT",
  "TGGGGGGGGGGPPGGGTTGGGGGGTT",
  "TGGGGGGTTGGPPPPGGTTGGGGGTT",
  "TGGGGTTTGGGGGGPPPTGGGGGGTT",
  "TWWGGTTGGGGGGGGPPGGGGGGTTT",
  "TWWWGGGGGGGGTGGGPPGGGGGGTT",
  "TGWWGGGGGGTTTGGGPPGGGGGTTT",
  "TGGGGGGGGGTTGGGGPPGGGGGGTT",
  "TGGGGGGGGGGTTGGGPPGGGGGGGT",
  "TGTGGGGGGGGGGGGGPPGGGGGGGT",
  "TGTTGGGGGGGTTGGTGGGGGGGGGT",
  "TGGTTGGGGTTTGGGGGGGGGGGGGT",
  "TGGTGGGGGTGGGGGGGGGGWWGGGT",
  "TGTTGGGGGTTGGGGGTGGWWWWGTT",
  "TGGTGGGGGGTGGGTTGGGWWWWTTT",
  "TGGGGGGGGGGGGGGTGGGWWWTTTT",
  "TTTTTTTTTTTTTTTTTTTTTTTTTT",
];

export function buildForest(): number[][] {
  const map = drawn(FOREST_ROWS);
  // same marking rule as the overworld; the boss clearing stays unmarked so
  // the MOSS GOLEM is still a surprise. (7,12) stays grass: the west
  // spiders' rim took it and the orcs' took (7,13) under it, and the two
  // patches ran together into one down x 6-7
  markZones(
    map,
    FOREST_ZONES.filter((z) => z.count > 1),
    T_TALL,
    T_GRASS,
    [FOREST_ENTRY, ...FOREST_TREASURE_POS, ...marks("forest"), { x: 7 * TILE + TILE / 2, y: 12 * TILE + TILE / 2 }],
  );
  return map;
}

// Snow Field: post-game area past the MOSS GOLEM, reached from a mountain
// pass on the overworld's north edge
export const SNOW_W = 24;
export const SNOW_H = 16;
export const SNOW_ENTRY = { x: 12 * TILE + TILE / 2, y: 1 * TILE + TILE / 2 };

// World-map position of the pass, where the first of the town's three roads
// runs off the map's north edge ("the pass is north of the village", says the
// HUNTER).
export const SNOW_POS = { ...LANDMARKS.SNOW_POS };

// World-map position of the volcano road's end: the cave's road, on past the
// low street and a bend east, off the map's bottom edge, a tile clear of the
// ragged rim of the wolf zone to its east. Opens once the GLACIER GOLEM falls.
export const VOLCANO_POS = { ...LANDMARKS.VOLCANO_POS };

// ARENA keeper, on the low street between the HUNTER and the cave's road:
// 192px from the HUNTER, the nearest other talk spot (see arena.ts for what
// it runs)
export const ARENA_POS = { ...LANDMARKS.ARENA_POS };

// BLACKSMITH, next to the SHOP on the high street, 192px from it
// (ui/Blacksmith.ts forges monster materials into gear)
export const BLACKSMITH_POS = { ...LANDMARKS.BLACKSMITH_POS };

// The ABYSS's gate (TownScene, once the ABYSS is open), two tiles east of the
// cave's mouth at the high street's end: 128px from the CAVE and 205px from
// where a hero coming up out of the cave or the ABYSS is set down (two and a
// half tiles south of the mouth), so a Z there isn't taken for it. Its tag
// is a row under the CAVE's, not beside it: on one line the two would read as
// one, "CAVE ABYSS".
export const ABYSS_GATE_POS = { ...LANDMARKS.ABYSS_GATE_POS };

// Filled here rather than at the declaration because it needs every landmark
// above to exist first. The map editor moves whatever is listed.
// Terrain a landmark owns, as tile offsets from its own tile. The map editor
// moves these with it, so dragging the house/pond/field takes its ground along
// instead of leaving a hole behind and dropping the art on bare grass.
export const LANDMARK_TILES: Record<string, { tile: number; cells: Array<[number, number]> }> = {
  HOUSE_POS: {
    tile: T_HOUSE,
    cells: [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ],
  },
  FARM_POS: {
    tile: T_SOIL,
    cells: [
      [-1, -1],
      [0, -1],
      [1, -1],
      [-1, 0],
      [0, 0],
      [1, 0],
    ],
  },
  // a 4x3 pool short of its north-west corner, so its shore is not a rounded
  // rectangle and the street's end stays a cell off it: a road beside water,
  // or corner to corner with it, has no shore drawn
  FISH_POS: {
    tile: T_WATER_A,
    cells: [
      [2, -1],
      [3, -1],
      [4, -1],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
    ],
  },
};

Object.assign(EDITABLE_POS, {
  PLAYER_SPAWN,
  NPC_POS,
  HOUSE_POS,
  SHOP_POS,
  CAVE_POS,
  RANK_BOARD_POS,
  HUNTER_POS,
  GAMBLER_POS,
  BOUNTY_BOARD_POS,
  FISH_POS,
  FISH_SIGN_POS,
  FARM_POS,
  FARM_SIGN_POS,
  FOREST_POS,
  SNOW_POS,
  VOLCANO_POS,
  ARENA_POS,
  BLACKSMITH_POS,
  ABYSS_GATE_POS,
});

// The keepers whose workplace TownScene draws behind them: a 2x2-tile building
// on the two rows north of the keeper's tile, its left column over the
// keeper's. Solid to the hero; the villagers and anything that picks a free
// tile (the treasure map) keep off its cells (workplaceCells).
export const WORKPLACE_LANDMARKS = ["NPC_POS", "SHOP_POS", "BLACKSMITH_POS", "ARENA_POS", "GAMBLER_POS", "HUNTER_POS"] as const;
export const workplaceCells = (): Array<[number, number]> =>
  WORKPLACE_LANDMARKS.flatMap((k) => {
    const tx = Math.floor(EDITABLE_POS[k].x / TILE);
    const ty = Math.floor(EDITABLE_POS[k].y / TILE);
    return [
      [tx, ty - 2],
      [tx + 1, ty - 2],
      [tx, ty - 1],
      [tx + 1, ty - 1],
    ] as Array<[number, number]>;
  });

// The moths' boxes are six tiles, not four: a pack of four or five moths
// (each 64px of wings) in a 2x2 box stood heaped, as the town's slimes did
// before sceneCommon's roamSpot, and still did after it. A box an odd number
// of tiles across has its centre on a tile's middle, so the box and its
// grass (markZones) are the same cells; such a box has no rim.
export const SNOW_ZONES: Array<MonsterZone & { kind?: "frostMoth" | "yeti" }> = [
  // the west moths, a tile clear of the road at x 9. At (5-7, 6-7) the ways
  // to the ice hole (3,4), the chest (3,7) and the seal's plate (1,9) all
  // pass a tile and a half north and west of them; at (5-7, 4-5) the walk to
  // the hole that kept a tile off them was 22 steps, not 9
  { cx: 6.5 * TILE, cy: 7 * TILE, w: 3 * TILE, h: 2 * TILE, count: 4, most: 5, kind: "frostMoth" },
  // (18-20, 3-4), a tile and a half of the seal's plate at (16,1), the star
  // shard at (22,1) and the chest at (21,6)
  { cx: 19.5 * TILE, cy: 4 * TILE, w: 3 * TILE, h: 2 * TILE, count: 4, most: 5, kind: "frostMoth" },
  // the west YETIs, north-east of the south-west pond: the seal's plate at
  // (1,9) and the way down the west wall to the star shard at (5,14) are out
  // of their notice (3.5 tiles)
  { cx: 6 * TILE, cy: 10 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "yeti" },
  { cx: 19 * TILE, cy: 9 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "yeti" },
  // clear of the entry spawn at (12.5, 3.5), same rule as DUNGEON_ZONES. Two
  // wide and three deep (11-12, 5-7): the road runs a tile off its west,
  // north and east sides (x 9, row 3, x 14), so it grew down, to a tile over
  // the road's foot at row 9
  { cx: 12 * TILE, cy: 6.5 * TILE, w: 2 * TILE, h: 3 * TILE, count: 4, most: 5, kind: "frostMoth" },
  { cx: 12 * TILE, cy: 12 * TILE, w: 3 * TILE, h: 2 * TILE, count: 1 }, // glacier golem boss
];

// Ice fishing spot on the north-west frozen pond's south bank (3,4) — clear
// of the frostMoth zone at (5-7, 6-7) and reachable straight off the entry
// path at (9,3-5) by walking west across open grass.
export const SNOW_FISH_POS = { x: 3 * TILE + TILE / 2, y: 4 * TILE + TILE / 2 };

export const SNOW_TREASURE_POS: Array<{ id: string; x: number; y: number }> = [
  { id: "snow-1", x: 3 * TILE + TILE / 2, y: 7 * TILE + TILE / 2 },
  { id: "snow-2", x: 21 * TILE + TILE / 2, y: 6 * TILE + TILE / 2 },
  { id: "snow-3", x: 8 * TILE + TILE / 2, y: 13 * TILE + TILE / 2 },
];

export function buildSnow(): number[][] {
  const map: number[][] = Array.from({ length: SNOW_H }, () => Array<number>(SNOW_W).fill(T_GRASS));

  for (let x = 0; x < SNOW_W; x++) {
    map[0][x] = T_TREE;
    map[SNOW_H - 1][x] = T_TREE;
  }
  for (let y = 0; y < SNOW_H; y++) {
    map[y][0] = T_TREE;
    map[y][SNOW_W - 1] = T_TREE;
  }

  // winding path: in through a gap in the top border (the way back to town),
  // across, down x 14 between the zones and west to the boss basin's mouth
  // at (11,10). Every road cell keeps a tile of open ground from each zone's
  // box and rim (markZones stamps a box over a road). It ran east under the
  // north-east moths and down x 19 once, where the east YETI box took (19,8),
  // and the road went in and out of the YETIs' snow. x 14 is out of their
  // notice (3.5 tiles from the box) and passes the PEDDLER (16,7) and the
  // seal's plate (15,10) a tile or two off.
  stamp(map, 11, 0, ["PP", "PP", "PP", "PP"]);
  stamp(map, 9, 3, ["PPPPPP"]);
  stamp(map, 9, 4, ["P", "P"]);
  stamp(map, 14, 4, ["P", "P", "P", "P", "P", "P"]);
  stamp(map, 11, 9, ["PPP"]);

  // frozen ponds, two overlapping 2x2 pools each (see the forest's); the
  // first keeps (3,3) beside the ice-fishing hole
  stamp(map, 2, 1, [".WW", "WWW", "WW."]);
  stamp(map, 20, 10, [".WW", "WWW", "WW."]);
  stamp(map, 2, 11, ["WW.", "WWW", ".WW"]);

  // wind-carved rock clusters
  stamp(map, 7, 2, ["T"]);
  stamp(map, 16, 2, [".T.", "TTT"]);
  stamp(map, 22, 3, ["T"]);
  stamp(map, 8, 6, ["T.T", ".T."]);
  stamp(map, 2, 8, ["T"]);
  stamp(map, 16, 11, [".T.", "TTT"]);
  stamp(map, 10, 10, ["T.T"]);
  stamp(map, 21, 8, ["T"]);
  // one tree, (6,14) open: with both the shard at (5,14) was a dead end
  stamp(map, 7, 14, ["T"]);
  stamp(map, 14, 14, ["T"]);

  // same marking rule as the forest; the boss basin stays unmarked so the
  // GLACIER GOLEM is still a surprise
  markZones(
    map,
    SNOW_ZONES.filter((z) => z.count > 1),
    T_TALL,
    T_GRASS,
    // and (4,10): the YETIs' rim there touched the pond's corner, and water
    // with tall grass at a side or a corner is drawn without its shore
    [SNOW_ENTRY, SNOW_FISH_POS, ...SNOW_TREASURE_POS, { x: 4 * TILE + TILE / 2, y: 10 * TILE + TILE / 2 }],
  );

  return map;
}

// Volcano: the last region, past the GLACIER GOLEM. Same 24x16 frame and
// top-centre entry as the snow field, walled in basalt instead of trees, with
// the boss in a lava-ringed crater at the bottom that one bridge leads into.
export const VOLCANO_W = 24;
export const VOLCANO_H = 16;
export const VOLCANO_ENTRY = { x: 12 * TILE + TILE / 2, y: 1 * TILE + TILE / 2 };

// Roamers float over terrain (no collider), so every zone keeps an ash tile
// between it and the nearest lava or the sprites would wade through it.
// The zone at the foot of the way down from the entry (three tiles wide
// between the pools, where the guide arrow sends every hero) is slimes,
// which pay a hero no mind; the FIRE IMPs, which give chase, have the
// north-east pocket, off the way to the crater. Under the way down, one step
// out of the entry's haven was inside their notice with lava on both sides:
// a walk from the entry to the bridge met an imp 10 times in 10 (none since).
export const VOLCANO_ZONES: Array<MonsterZone & { kind?: "magmaSlime" | "fireImp" | "salamander" }> = [
  { cx: 5 * TILE, cy: 4 * TILE, w: 2 * TILE, h: 2 * TILE, count: 4, most: 5, kind: "magmaSlime" },
  { cx: 19 * TILE, cy: 4 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "fireImp" },
  // clear of the entry spawn at (12.5, 3.5), same rule as DUNGEON_ZONES
  { cx: 12 * TILE, cy: 7 * TILE, w: 2 * TILE, h: 2 * TILE, count: 4, most: 5, kind: "magmaSlime" },
  { cx: 5 * TILE, cy: 10 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "salamander" },
  { cx: 19 * TILE, cy: 10 * TILE, w: 2 * TILE, h: 2 * TILE, count: 3, most: 4, kind: "salamander" },
  // flame drake boss: the crater floor is x 9..14, y 11..14, and the 1.5x
  // sprite roaming this box stays inside it, a row clear of the bridge
  { cx: 12 * TILE, cy: 13 * TILE, w: 3 * TILE, h: 2 * TILE, count: 1 },
];

export const VOLCANO_TREASURE_POS: Array<{ id: string; x: number; y: number }> = [
  { id: "volcano-1", x: 21 * TILE + TILE / 2, y: 2 * TILE + TILE / 2 },
  { id: "volcano-2", x: 2 * TILE + TILE / 2, y: 13 * TILE + TILE / 2 },
  { id: "volcano-3", x: 21 * TILE + TILE / 2, y: 13 * TILE + TILE / 2 },
];

export function buildVolcano(): number[][] {
  const map: number[][] = Array.from({ length: VOLCANO_H }, () => Array<number>(VOLCANO_W).fill(T_ASH));

  for (let x = 0; x < VOLCANO_W; x++) {
    map[0][x] = T_ROCK;
    map[VOLCANO_H - 1][x] = T_ROCK;
  }
  for (let y = 0; y < VOLCANO_H; y++) {
    map[y][0] = T_ROCK;
    map[y][VOLCANO_W - 1] = T_ROCK;
  }

  // the way back to town: a gap in the top wall above the entry
  stamp(map, 11, 0, ["AA"]);
  // twin lava pools flanking the entry, dripping south — not quite mirrored,
  // and a tile off the way out: with lava at (10,3) and (14,3) the only ways
  // round the slimes ran between it and the zone that takes the hero to town
  // (VolcanoScene, 2x2 on the entry), with not a pixel to spare
  stamp(map, 8, 3, [".......LL", "LLL...LL.", "LL.....LL"]);
  // ...and the vents along the side walls
  stamp(map, 1, 5, ["L..", "LL.", "LLL", "L.."]);
  stamp(map, 20, 6, [".LL", "LLL", "..L", "..L"]);

  // the crater: a lava moat on three sides, basalt on the fourth, and a
  // two-tile bridge at x 11-12 as the only way in
  stamp(map, 8, 10, ["LLL..LLL"]);
  for (let y = 11; y <= 14; y++) {
    map[y][8] = T_LAVA_A;
    map[y][15] = T_LAVA_A;
  }
  // The moat bulges out here and there, so its walls aren't ruled lines: low
  // on both sides, under the ways south past the salamanders to the chests
  // and a star shard. Up at (7,12) and (16,11) they narrowed those
  // ways to the half tile beside the salamanders' boxes: no walk there could
  // keep a tile off them (temper.ts salamander).
  stamp(map, 7, 13, ["L", "L"]);
  stamp(map, 16, 13, ["L"]);

  // basalt outcrops
  stamp(map, 7, 2, ["R"]);
  stamp(map, 16, 2, ["R"]);
  stamp(map, 6, 7, ["R"]);
  stamp(map, 17, 7, ["R"]);
  stamp(map, 3, 12, ["R"]);
  stamp(map, 20, 12, ["R"]);

  // scorched ground marks the zones the way tall grass does elsewhere; the
  // crater stays unmarked so the FLAME DRAKE is still a surprise
  markZones(
    map,
    VOLCANO_ZONES.filter((z) => z.count > 1),
    T_SCORCH,
    T_ASH,
    [VOLCANO_ENTRY, ...VOLCANO_TREASURE_POS],
  );

  return map;
}
