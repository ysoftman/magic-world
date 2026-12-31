import type Phaser from "phaser";
import { dice } from "../fxPad";
import {
  T_ASH,
  T_GRASS,
  T_HOUSE,
  T_LAVA_A,
  T_LAVA_B,
  T_PATH,
  T_ROCK,
  T_SCORCH,
  T_SOIL,
  T_TALL,
  T_TREE,
  T_WATER_A,
  T_WATER_B,
} from "../levels";

// How the minimap (Minimap.ts) is painted: each tile 5..7 game pixels across,
// a texel each, so a tree is a crown, water has a shore and a path an edge
// rather than all being flat squares. Colours are the map's own, shaded about
// their own middle: the marks and the hero's dot were chosen against them.

type G = Phaser.GameObjects.Graphics;

const WATER = new Set([T_WATER_A, T_WATER_B]);
const LAVA = new Set([T_LAVA_A, T_LAVA_B]);
const RAISED = new Set([T_TREE, T_ROCK, T_HOUSE]);

// `color` with each channel `by` of the way to white, or to black below 0
function shade(color: number, by: number): number {
  const to = by > 0 ? 255 : 0;
  const k = Math.abs(by);
  const ch = (shift: number): number => {
    const v = (color >> shift) & 255;
    return Math.round(v + (to - v) * k);
  };
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** The map as a picture `w` x `h`, `cell` px a tile, in `colorOf`'s colours. */
export function paintMap(
  ctx: CanvasRenderingContext2D,
  map: readonly number[][],
  colorOf: (tile: number) => number,
  w: number,
  h: number,
  cell: number,
): void {
  const image = ctx.createImageData(w, h);
  const at = (tx: number, ty: number): number | undefined => map[ty]?.[tx];
  // what lies under a tree or a boulder: the map's commonest open ground
  const count = new Map<number, number>();
  for (const row of map) for (const t of row) if (!RAISED.has(t) && !WATER.has(t) && !LAVA.has(t)) count.set(t, (count.get(t) ?? 0) + 1);
  const open = [T_GRASS, T_ASH, T_PATH, T_TALL, T_SCORCH].reduce((a, b) => ((count.get(b) ?? 0) > (count.get(a) ?? 0) ? b : a));
  for (let y = 0; y < h; y++) {
    const ty = Math.min(map.length - 1, Math.floor(y / cell));
    const top = Math.ceil(ty * cell);
    const foot = Math.ceil((ty + 1) * cell) - 1;
    for (let x = 0; x < w; x++) {
      const tx = Math.min(map[0].length - 1, Math.floor(x / cell));
      const left = Math.ceil(tx * cell);
      const right = Math.ceil((tx + 1) * cell) - 1;
      const tile = map[ty][tx];
      const same = (dx: number, dy: number): boolean => {
        const t = at(tx + dx, ty + dy);
        if (t === undefined) return true;
        return t === tile || (WATER.has(tile) && WATER.has(t)) || (LAVA.has(tile) && LAVA.has(t));
      };
      const [n, s, wst, e] = [y === top, y === foot, x === left, x === right];
      const grain = dice(x + y * w, 7);
      let color = colorOf(tile);
      if (RAISED.has(tile)) {
        const corner = (n || s) && (wst || e);
        const alone = !same(wst ? -1 : 1, 0) || !same(0, n ? -1 : 1);
        if (corner && tile !== T_HOUSE) color = alone ? shade(colorOf(open), -0.25) : shade(color, -0.3);
        else if (s) color = shade(color, -0.35);
        else if (n || (wst && y < foot - 1)) color = shade(color, 0.16);
        else if (grain > 0.8) color = shade(color, 0.08);
      } else if (WATER.has(tile) || LAVA.has(tile)) {
        const molten = LAVA.has(tile);
        if (n && !same(0, -1)) color = shade(color, molten ? -0.35 : 0.4);
        else if ((s && !same(0, 1)) || (wst && !same(-1, 0)) || (e && !same(1, 0))) color = shade(color, molten ? -0.2 : 0.18);
        // ripples: short level strokes, two or three px each
        else if (dice(Math.floor(x / 3) + y * w, 3) > 0.86) color = molten ? 0xfb923c : shade(color, 0.16);
      } else if (tile === T_SOIL) color = shade(color, (y - top) % 2 ? -0.18 : 0.06);
      else if (tile === T_TALL || tile === T_SCORCH) color = shade(color, grain > 0.78 ? 0.14 : grain < 0.16 ? -0.14 : 0);
      else {
        const edge =
          tile === T_PATH && open !== T_PATH && ((n && !same(0, -1)) || (s && !same(0, 1)) || (wst && !same(-1, 0)) || (e && !same(1, 0)));
        // a raised tile's shadow falls on the ground under it
        const above = at(tx, ty - 1);
        if (n && above !== undefined && RAISED.has(above)) color = shade(color, -0.28);
        else if (edge) color = shade(color, -0.12);
        else color = shade(color, grain > 0.9 ? 0.06 : grain < 0.1 ? -0.06 : 0);
      }
      const i = (y * w + x) * 4;
      image.data[i] = color >> 16;
      image.data[i + 1] = (color >> 8) & 255;
      image.data[i + 2] = color & 255;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

/** A ring of whole px about (x, y), from `inner` to `outer`, cut off at the edges of (0, 0, box.w, box.h). */
export function pixelRing(g: G, x: number, y: number, outer: number, inner: number, box?: { w: number; h: number }): void {
  const [cx, cy] = [Math.round(x), Math.round(y)];
  const span = (r: number, dy: number): number => (Math.abs(dy + 0.5) >= r ? 0 : Math.round(Math.sqrt(r * r - (dy + 0.5) ** 2)));
  const row = (from: number, to: number, at: number): void => {
    const [a, b] = box ? [Math.max(0, from), Math.min(box.w, to)] : [from, to];
    if (b > a && (!box || (at >= 0 && at < box.h))) g.fillRect(a, at, b - a, 1);
  };
  const top = Math.ceil(outer);
  for (let dy = -top; dy < top; dy++) {
    const [o, i] = [span(outer, dy), span(inner, dy)];
    if (i <= 0) row(cx - o, cx + o, cy + dy);
    else {
      row(cx - o, cx - i, cy + dy);
      row(cx + i, cx + o, cy + dy);
    }
  }
}

/** A star of four thin arms about (x, y), `r` px each: a mark coming up. */
export function pixelGlint(g: G, x: number, y: number, r: number): void {
  const [cx, cy, a] = [Math.round(x), Math.round(y), Math.round(r)];
  if (a <= 0) return;
  g.fillRect(cx - a, cy - 1, a * 2, 2).fillRect(cx - 1, cy - a, 2, a * 2);
}
