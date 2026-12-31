import { tileHash } from "./autotile";
import { T_ROCK } from "./levels";
import type { TileLayers } from "./sceneCommon";
import { picturedLooks } from "./sceneryNature";

// Walls more than a cell deep (the ABYSS's, carved out of solid rock) as a
// mass. A rock's picture leaves the corners and the top of its cell clear, so
// a deep wall was boulders in ranks with walkable-looking floor between them.
// Two more ranks of the same rocks go in behind, half a cell off the grid: one
// between each rock and the next above, one where four meet, the further back
// the darker. Every one lies inside cells that are rock, so the floor, what
// collides and the way through are as they were. The outer ring is
// addBorderDressing's, which thickens it outward.
//
// Tilemap layers, not images: some 250 rocks a floor, and a layer draws only
// those in view.

const BETWEEN = { dx: 0, dy: -0.5, shade: 0.62, depth: 0.3 };
const CORNER = { dx: -0.5, dy: -0.5, shade: 0.5, depth: 0.35 };
// a rock with rock all round it, and the floor under it: in the mass's own
// shade, so its edge toward the floor stands out
const WITHIN = 0.8;
const UNDER = 0.55;

const grey = (f: number): number => Math.round(0xff * f) * 0x010101;

/** Fills what shows between the rocks of `level`'s walls, drawn on `layers` (buildTileLayers). Nothing where the rocks are still the grids'. */
export function fillWalls({ terrain, objects }: TileLayers, level: readonly (readonly number[])[]): void {
  const looks = picturedLooks(objects.tileset[0].name, T_ROCK, false);
  if (!looks) return;
  // past the map's edge is rock
  const rock = (x: number, y: number): boolean => (level[y]?.[x] ?? T_ROCK) === T_ROCK;
  const within = (x: number, y: number): boolean => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!rock(x + dx, y + dy)) return false;
    return true;
  };
  const { tilemap } = objects;
  for (const [i, { dx, dy, shade, depth }] of [BETWEEN, CORNER].entries()) {
    const rank = tilemap.createBlankLayer(`rocks-behind-${i}`, objects.tileset[0], dx * tilemap.tileWidth, dy * tilemap.tileHeight);
    if (!rank) continue;
    rank.setDepth(objects.depth - depth);
    level.forEach((row, y) => {
      row.forEach((_, x) => {
        const met = [rock(x, y), rock(x, y - 1), dx === 0 || rock(x - 1, y), dx === 0 || rock(x - 1, y - 1)];
        if (met.includes(false)) return;
        // not the rock it peeks out from behind
        const front = objects.getTileAt(x, y)?.index;
        const others = looks.filter((look) => look !== front);
        rank.putTileAt(others[tileHash(x + 31 * (i + 1), y) % others.length], x, y);
      });
    });
    rank.setTint(grey(shade));
  }
  level.forEach((row, y) => {
    row.forEach((_, x) => {
      if (!within(x, y)) return;
      objects.setTint(grey(WITHIN), x, y, 1, 1);
      terrain.setTint(grey(UNDER), x, y, 1, 1);
    });
  });
}
