/** Paints a cell of a frame: its colour 0xRRGGBB and its alpha, 0..1. */
export type Put = (x: number, y: number, rgb: number, a?: number) => void;
/** A frame of the town's sheet (townFxArt.ts), its size in cells. */
export interface FrameArt {
  name: string;
  w: number;
  h: number;
  draw: (put: Put) => void;
}

/** A frame from rows of letters, each a colour of `palette`; any other is clear. */
export const grid = (name: string, rows: readonly string[], palette: Readonly<Record<string, number>>): FrameArt => ({
  name,
  w: Math.max(...rows.map((r) => r.length)),
  h: rows.length,
  draw: (put) => {
    for (const [y, row] of rows.entries()) for (let x = 0; x < row.length; x++) if (row[x] in palette) put(x, y, palette[row[x]]);
  },
});
