import { SOLID } from "./levels";

// The way a rune plate's light runs over the floor to its seal's stone
// (ui/sealFx.ts), found on the field's own tiles so that it follows whatever
// map is drawn.

type Cell = readonly [number, number];

/**
 * The tiles from `from` to beside `to` over open floor, the straightest of
 * the shortest ways; empty when there is none.
 */
export function leyPath(grid: readonly (readonly number[])[], from: Cell, to: Cell): [number, number][] {
  const way: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const key = (x: number, y: number): string => `${x},${y}`;
  // how far each tile is from the stone
  const far = new Map([[key(to[0], to[1]), 0]]);
  const queue: [number, number][] = [[to[0], to[1]]];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const [dx, dy] of way) {
      const tile = grid[y + dy]?.[x + dx];
      if (tile === undefined || SOLID.has(tile) || far.has(key(x + dx, y + dy))) continue;
      far.set(key(x + dx, y + dy), (far.get(key(x, y)) ?? 0) + 1);
      queue.push([x + dx, y + dy]);
    }
  }
  if (!far.has(key(from[0], from[1]))) return [];
  const path: [number, number][] = [[from[0], from[1]]];
  let last: [number, number] | undefined;
  for (;;) {
    const [x, y] = path[path.length - 1];
    const left = far.get(key(x, y)) ?? 0;
    if (left === 0) return path;
    const next = way.filter(([dx, dy]) => far.get(key(x + dx, y + dy)) === left - 1);
    // straight on while it can
    last = next.find((d) => d === last) ?? next[0];
    path.push([x + last[0], y + last[1]]);
  }
}
