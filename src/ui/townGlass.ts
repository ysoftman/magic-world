// Where the lit glass of a window or a lantern is on a building's drawing
// (townParts.ts puts it out by day). Nothing here needs Phaser to run.

/** px round its mark a lamp's glass is looked for in */
export const REACH = 20;
// the bars of a window stepped over, but not the frame round it
const GAP = 4;
// The least texels of a pane, a lantern's 34. The flowers in a box under a
// window have the glass's own gold, in specks of 9 and less.
const PANE = 12;

/**
 * The texels of lit glass about (mx, my) in `px` (RGBA, `size` square), found
 * from there out. By its colour, gold to white: never the red of a roof or the
 * white of snow, which is the bluer. A glint, all but white, only where it
 * touches the gold: an awning's cream is as pale.
 */
export function glassAbout(px: ArrayLike<number>, size: number, mx: number, my: number): Array<[number, number]> {
  const isLit = (x: number, y: number, glint: boolean): boolean => {
    const i = (y * size + x) * 4;
    const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
    if (px[i + 3] <= 200) return false;
    return (r >= 186 && g >= 118 && r - b >= 46) || (glint && r >= 236 && g >= 226 && r - b >= 6);
  };
  // texels not yet in a piece, by their place in the drawing
  const loose = new Set<number>();
  const found: Array<[number, number]> = [];
  const take = (x: number, y: number, glint: boolean): void => {
    if (Math.abs(x - mx) > REACH || Math.abs(y - my) > REACH || x < 0 || y < 0 || x >= size || y >= size) return;
    if (loose.has(y * size + x) || !isLit(x, y, glint)) return;
    loose.add(y * size + x);
    found.push([x, y]);
  };
  const about = ([x, y]: [number, number], d: number): Array<[number, number]> => [
    [x + d, y],
    [x - d, y],
    [x, y + d],
    [x, y - d],
  ];
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) take(mx + x, my + y, false);
  // (`found` grows as it is gone through)
  for (const at of found) for (let d = 1; d <= GAP; d++) for (const [x, y] of about(at, d)) take(x, y, d === 1);
  return found.flatMap((from) => {
    const piece: Array<[number, number]> = [];
    const add = ([x, y]: [number, number]): void => {
      // (one off a side is another row's far end, out of REACH and so never loose)
      if (loose.delete(y * size + x)) piece.push([x, y]);
    };
    add(from);
    for (const at of piece) for (const next of about(at, 1)) add(next);
    return piece.length < PANE ? [] : piece;
  });
}
