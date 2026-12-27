import {
  buildDungeon,
  buildForest,
  buildSnow,
  buildVolcano,
  DUNGEON_ZONES,
  FOREST_ZONES,
  type MonsterZone,
  SNOW_ZONES,
  SOLID,
  T_SOIL,
  T_TALL,
  TILE,
  VOLCANO_ZONES,
} from "./levels";
import type { PeddlerRegion } from "./peddler";

// Where the townspeople may stand and stroll: the villagers' cells
// (ui/Villagers.ts villagerGrid), the keepers' few steps from their places
// (npcWalk.ts) and the field's PEDDLER's. Rules alone, no Phaser.

// Kept clear of every fixed talk spot and map exit. Past 2 tiles a hero
// standing at a fixed spot (within ~40px of it) is always nearer to it than
// to any villager, so tryTalk's nearest-wins pick can't hand the ELDER's
// line to a passer-by; and nobody wanders onto a map exit.
const AVOID_RADIUS = 2 * TILE;
export const LABEL_MARGIN = 8;
// The figure's opaque box, centred on the sprite, round every picture it
// may wear: the grids' (32-cell art at 2px: columns 5..26, rows 1..29 of
// 64, x -22..+22 and y -30..+28, the side's mirror too) and the sheets'
// (villagerSheets.ts, their faintest edge texels too: x -21..+21 and y
// -32..+30, the TRAVELER's veil and the FARMER's hair 32px over the middle,
// every sheet's feet on the line 28 under it).
const BODY_W = 44;
const BODY_H = 64;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const overlaps = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Whether a townsperson standing at (cx, cy), on ground of `tile`, is clear:
 * on open ground, 2 tiles off every spot of `avoid`, out of every monster
 * zone and the ring of cells round it, and its body over no fixed tag.
 */
export function standsClear(
  tile: number | undefined,
  cx: number,
  cy: number,
  avoid: ReadonlyArray<{ x: number; y: number }>,
  zones: readonly MonsterZone[],
  labels: readonly Rect[],
): boolean {
  // tall grass is a monster zone, soil is the farm's crops
  if (tile === undefined || SOLID.has(tile) || tile === T_TALL || tile === T_SOIL) return false;
  if (avoid.some((p) => Math.hypot(p.x - cx, p.y - cy) < AVOID_RADIUS)) return false;
  // the whole ring of cells round each zone too (its tall grass reaches
  // into it, levels.ts ZONE_RIMS), so nobody brushes a roamer
  if (zones.some((z) => Math.abs(cx - z.cx) <= z.w / 2 + TILE / 2 && Math.abs(cy - z.cy) <= z.h / 2 + TILE / 2)) return false;
  // a villager strolling under a fixed tag (HOME, FOREST, SNOW PASS) wore it
  // for a moment
  return !overTag({ x: cx - BODY_W / 2, y: cy - BODY_H / 2, w: BODY_W, h: BODY_H }, labels, LABEL_MARGIN);
}

/** Whether `box` meets a tag of `labels`, or comes within `dx` px of one across or LABEL_MARGIN up or down. */
export const overTag = (box: Rect, labels: readonly Rect[], dx: number): boolean =>
  labels.some((r) => overlaps(box, { x: r.x - dx, y: r.y - LABEL_MARGIN, w: r.w + 2 * dx, h: r.h + 2 * LABEL_MARGIN }));

/** Tiles from a keeper's place. */
export interface Offset {
  dx: number;
  dy: number;
}
/** The way from a keeper's place to where it stands a while: the tiles gone through, that one last. */
export type Route = readonly Offset[];

/**
 * Every place a keeper can stroll to within `reach` steps of its own, each
 * with its shortest way there over tiles `open` to it: along its row alone
 * where its walk has no way up and down (`sideways`).
 */
export function strollRoutes(open: (at: Offset) => boolean, reach: number, sideways: boolean): Route[] {
  const steps = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    ...(sideways
      ? []
      : [
          { dx: 0, dy: 1 },
          { dx: 0, dy: -1 },
        ]),
  ];
  const seen = new Set(["0,0"]);
  const found: Route[] = [];
  let edge: Route[] = [[]];
  for (let i = 0; i < reach; i++) {
    const next: Route[] = [];
    for (const route of edge) {
      const from = route[route.length - 1] ?? { dx: 0, dy: 0 };
      for (const step of steps) {
        const at = { dx: from.dx + step.dx, dy: from.dy + step.dy };
        const key = `${at.dx},${at.dy}`;
        if (seen.has(key) || !open(at)) continue;
        seen.add(key);
        next.push([...route, at]);
      }
    }
    found.push(...next);
    edge = next;
  }
  return found;
}

// a tag two of its glyphs from the next on its line, or the two read as one
// ("GUARD FOREST"): retroStyle(5), 20px a glyph
const TAG_GAP = 40;
// what a keeper stands on, about its feet: as wide and as deep as the hero's
// body, its middle this far under the keeper's
const FEET_W = 40;
const FEET_H = 32;
const FEET_DY = 16;

/**
 * Whether a keeper may walk on to (x, y): on the same ground as its own
 * place (so off the road by it), clear as a villager has to be (standsClear:
 * 2 tiles off every other spot Z answers to, off the zones and the fixed
 * tags), a tile in from the map's edges, off what is solid without being a
 * tile (`solid`: the workplaces, the crate and the anvil, as centred boxes),
 * and with its own tag, if it carries one, clear of the fixed ones.
 */
export function keeperStands(
  x: number,
  y: number,
  home: { x: number; y: number },
  o: {
    level: readonly (readonly number[])[];
    avoid: ReadonlyArray<{ x: number; y: number }>;
    zones: readonly MonsterZone[];
    labels: readonly Rect[];
    solid?: ReadonlyArray<{ x: number; y: number; width: number; height: number }>;
    /** its own tag, carried with it: its box from where it stands */
    tag?: Rect;
  },
): boolean {
  const cell = (px: number, py: number): number | undefined => o.level[Math.floor(py / TILE)]?.[Math.floor(px / TILE)];
  const [w, h] = [(o.level[0]?.length ?? 0) * TILE, o.level.length * TILE];
  if (x < TILE || y < TILE || x > w - TILE || y > h - TILE) return false;
  if (cell(x, y) !== cell(home.x, home.y)) return false;
  if (!standsClear(cell(x, y), x, y, o.avoid, o.zones, o.labels)) return false;
  const under = o.solid?.some((b) => Math.abs(x - b.x) < (b.width + FEET_W) / 2 && Math.abs(y + FEET_DY - b.y) < (b.height + FEET_H) / 2);
  if (under) return false;
  return !o.tag || !overTag({ ...o.tag, x: o.tag.x + x, y: o.tag.y + y }, o.labels, TAG_GAP);
}

/**
 * Whether the hero can still get from anywhere to anywhere he could with
 * `cells` ([tx, ty] each) shut: for a keeper who is solid, who may stop
 * between any two tiles of a way for as long as the hero stands by him.
 */
export function leavesWay(level: readonly (readonly number[])[], cells: ReadonlyArray<readonly [number, number]>): boolean {
  const shut = new Set(cells.map(([x, y]) => `${x},${y}`));
  const walk = (x: number, y: number): boolean => level[y]?.[x] !== undefined && !SOLID.has(level[y][x]) && !shut.has(`${x},${y}`);
  const around = ([x, y]: readonly [number, number]): Array<[number, number]> => [
    [x + 1, y],
    [x - 1, y],
    [x, y + 1],
    [x, y - 1],
  ];
  const beside = cells.flatMap(around).filter(([x, y]) => walk(x, y));
  if (beside.length === 0) return true;
  // whatever joined through the shut cells joined two tiles beside them
  const seen = new Set([`${beside[0][0]},${beside[0][1]}`]);
  const queue = [beside[0]];
  for (let i = 0; i < queue.length; i++) {
    for (const [x, y] of around(queue[i])) {
      if (!walk(x, y) || seen.has(`${x},${y}`)) continue;
      seen.add(`${x},${y}`);
      queue.push([x, y]);
    }
  }
  return beside.every(([x, y]) => seen.has(`${x},${y}`));
}

// Each field's ground, for the steps he takes from his spot (pacing): a tile
// at most, as his spot was picked for what is round it (levels.ts), and in
// the cave and between the lava pools the ways past him are three or four
// tiles wide. Half a tile where no whole one is open: in the volcano lava
// lies east of him and the slimes' ring a tile west, and half way there his
// picture still ends where a slime's at its box's edge begins.
const PACES = [1, 0.5];
// `west`: never east of his spot. In the cave's view on the way in, on touch,
// his tag there ends 1px short of the menu column's discs (TouchControls), and
// a step east put it under them and off the screen's edge.
const GROUNDS: Readonly<Record<PeddlerRegion, { build: () => number[][]; zones: readonly MonsterZone[]; west?: boolean }>> = {
  dungeon: { build: buildDungeon, zones: DUNGEON_ZONES, west: true },
  forest: { build: buildForest, zones: FOREST_ZONES },
  snow: { build: buildSnow, zones: SNOW_ZONES },
  volcano: { build: buildVolcano, zones: VOLCANO_ZONES },
};

/**
 * The ways he may pace from `home` in `region` (npcWalk.ts): a tile, or half
 * of one (PACES), along his row alone where his walk has no other, on the
 * ground he stands on and off the monsters', and only where the hero can
 * still get by everywhere with him stopped half way.
 */
export function pacing(region: PeddlerRegion, home: { x: number; y: number }, sideways: boolean): Route[] {
  const { build, zones, west } = GROUNDS[region];
  const level = build();
  const [tx, ty] = [Math.floor(home.x / TILE), Math.floor(home.y / TILE)];
  const open = (x: number, y: number): boolean =>
    !(west && x > home.x) && keeperStands(x, y, home, { level, avoid: [], zones, labels: [] });
  const ways = PACES.map((pace) =>
    strollRoutes(
      ({ dx, dy }) =>
        open(home.x + dx * pace * TILE, home.y + dy * pace * TILE) &&
        leavesWay(level, [
          [tx, ty],
          [tx + dx, ty + dy],
        ]),
      1,
      sideways,
    ).map((route) => route.map(({ dx, dy }) => ({ dx: dx * pace, dy: dy * pace }))),
  );
  return ways.find((routes) => routes.length > 0) ?? [];
}
