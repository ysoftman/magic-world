// Texels moved about in code, for the cells of a battle no sheet draws
// (battleBends.ts).

/** A cell's texels, four bytes each. */
export interface Texels {
  data: Uint8ClampedArray;
  w: number;
  h: number;
}

// (r, g, b, a) at `i` of `from` over what is at `o` of `to`
function over(from: Uint8ClampedArray, i: number, to: Uint8ClampedArray, o: number): void {
  const a = from[i + 3];
  if (!a) return;
  const under = (to[o + 3] * (255 - a)) / 255;
  const all = a + under;
  for (let c = 0; c < 3; c++) to[o + c] = (from[i + c] * a + to[o + c] * under) / all;
  to[o + 3] = all;
}

// a piece smaller than this left on its own by a part's move: an edge of it
// that lay outside its outline
const SCRAP_PX = 14;

/** Clears the pieces of a picture under SCRAP_PX, corners joining. */
export function sweep({ data, w, h }: Texels): void {
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !data[start * 4 + 3]) continue;
    const piece = [start];
    seen[start] = 1;
    for (let k = 0; k < piece.length; k++) {
      const [x, y] = [piece[k] % w, Math.floor(piece[k] / w)];
      for (let ny = Math.max(0, y - 1); ny <= Math.min(h - 1, y + 1); ny++) {
        for (let nx = Math.max(0, x - 1); nx <= Math.min(w - 1, x + 1); nx++) {
          const n = ny * w + nx;
          if (seen[n] || !data[n * 4 + 3]) continue;
          seen[n] = 1;
          piece.push(n);
        }
      }
    }
    if (piece.length < SCRAP_PX) for (const n of piece) data[n * 4 + 3] = 0;
  }
}

/**
 * A flame, its tongues rising from row `core`: their tips `tip` px sideways,
 * less the lower, and `tall` of their height.
 */
export function bent(
  { data, w, h }: Texels,
  { core = 0 }: { core?: number; steps?: readonly unknown[] },
  { flame: [tip, tall] }: { flame: readonly [number, number] },
): Texels {
  const out: Texels = { data: new Uint8ClampedArray(data.length), w, h };
  for (let y = 0; y < h; y++) {
    const high = Math.max(0, core - y) / Math.max(1, core);
    const dx = Math.round(tip * high * high * 2);
    const oy = y < core ? Math.round(core - (core - y) * tall) : y;
    if (oy < 0 || oy >= h) continue;
    for (let x = Math.max(0, -dx); x < Math.min(w, w - dx); x++) over(data, (y * w + x) * 4, out.data, (oy * w + x + dx) * 4);
  }
  return out;
}
