import { TILE } from "../levels";

// Where a pool shows what stands at its bank (ui/waterFx.ts). No Phaser, so it
// is tested as it is (tests/unit/mirror).

// how far the bank comes into a pool's outer cells, px (sceneryGround.ts BANK_REACH, and a little for its round corners)
const BANK = { north: 18, sides: 14, south: 12 };
// A picture's foot lies this far under the feet it is of: twice the bank's
// height, once down to the water and once more under it.
export const DROP = 20;

/** Whether the map's cell is water. */
export type Wet = (tx: number, ty: number) => boolean;

/** Where on the water `it` shows, in map px, or null where it does not: the run of cells under the bank it stands at. */
export function mirrorBox(
  it: { left: number; w: number; ground: number },
  wet: Wet,
): { x0: number; x1: number; y0: number; y1: number } | null {
  const row = Math.floor((it.ground - 6) / TILE) + 1;
  const [first, last] = [Math.floor(it.left / TILE), Math.floor((it.left + it.w - 1) / TILE)];
  const shore = (c: number): boolean => wet(c, row) && !wet(c, row - 1);
  let from = first;
  // of two runs, a point of land between them, the one its middle is over
  const mid = Math.floor((it.left + it.w / 2) / TILE);
  if (shore(mid)) {
    from = mid;
    while (from > first && shore(from - 1)) from--;
  } else while (from <= last && !shore(from)) from++;
  if (from > last) return null;
  let to = from;
  while (to < last && shore(to + 1)) to++;
  let end = row;
  const all = (r: number): boolean => {
    for (let c = from; c <= to; c++) if (!wet(c, r)) return false;
    return true;
  };
  while (end < row + 2 && all(end + 1)) end++;
  const x0 = Math.max(it.left, from * TILE + (wet(from - 1, row) ? 0 : BANK.sides));
  const x1 = Math.min(it.left + it.w, (to + 1) * TILE - (wet(to + 1, row) ? 0 : BANK.sides));
  const y0 = Math.max(it.ground + DROP, row * TILE + BANK.north);
  const y1 = (end + 1) * TILE - (all(end + 1) ? 0 : BANK.south);
  return x1 - x0 > 6 && y1 > y0 ? { x0, x1, y0, y1 } : null;
}
