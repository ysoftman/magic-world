// What the skills' and techs' sheet tables (skillSheets.ts, techSheets.ts)
// share: wrappers that reshape a pixelfx effect before fx.ts bakes it, and
// how far a sheet may reach on the battle screen. Only pixelfx comes in
// here, so the tables, which fx.ts imports, never import back from fx.ts.
//
// A wrapper is itself a pixelfx effect module: it creates the effect it
// wraps (createFx) and draws it into the frame pixelfx hands its own draw
// (a painter's `frame`, the one field read here), or into a frame of its
// own that it then copies across. That frame may hold more than one texel to
// an effect pixel (hiresPaint.ts densityOf, a battle sheet's res): what a
// wrapper measures in effect pixels it measures in that many texels.
import { clearFrame, createFx, type FxFrame, type FxModule } from "pixelfx";
import { densityOf, finish, hiFrame, thinOf } from "./hiresPaint";

// the painter pixelfx hands an effect's draw: only its frame is read here
interface Painting {
  frame: FxFrame;
}

// How far a sheet may reach from the point it is played on, in art cells
// (4px, every battler's cell, a boss's and a giant's too): the stat windows
// end at y 200, so nothing goes over y 224 above the ground or 204 above a
// flier (its feet at 392), and the menu rows start under the ground, so
// nothing goes under y 488. From the foe's feet a sheet keeps to 46 cells up
// (a flier's) and 8 down (a foe on the ground's); from the ground under it,
// 58 up and 8 down.
export const FEET_UP = 46;
export const GROUND_UP = 58;
export const DOWN = 8;

/**
 * The crop of `mod`'s canvas round the point `focus` (the effect's pixels
 * from its anchor) that is put on the foe's feet or the ground: `left`, `up`,
 * `right` and `down` cells of it.
 */
export function around(
  mod: FxModule,
  focus: [number, number],
  left: number,
  up: number,
  right: number,
  down: number,
): [number, number, number, number] {
  const [ax, ay] = mod.meta.origin;
  const [x, y] = [ax + focus[0], ay + focus[1]];
  return [x - left, y - up, x + right, y + down];
}

// ordered dither thresholds (4x4 Bayer), as pixelfx's own fades use
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/**
 * `mod` with its solid pixels dithered away over the last `edge` pixels of
 * the frame on every side, as fx.ts fades the glow (EDGE_FADE): smoke, a
 * flame's crown, a falling star, sparks or a ring the crop cuts off thin out
 * into the backdrop instead of ending on a straight line under the stat
 * windows. Each layer is dithered as it is drawn, so a sheet's `layer` works.
 * In a hi-res frame the band is as wide in effect pixels and dithered texel
 * by texel, finer.
 */
export function soften(mod: FxModule, edgePx = 8): FxModule {
  return {
    meta: mod.meta,
    create(o: Record<string, unknown>) {
      const inner = createFx(mod, o);
      const dither = (f: FxFrame): void => {
        const edge = edgePx * densityOf(f);
        for (let y = 0; y < f.h; y++)
          for (let x = 0; x < f.w; x++) {
            const e = Math.min(x, y, f.w - 1 - x, f.h - 1 - y);
            if (e >= edge) {
              x = Math.max(x, f.w - edge - 1);
              continue;
            }
            const i = y * f.w + x;
            if (f.color[i] && (e + 0.5) / edge <= BAYER[((y & 3) << 2) | (x & 3)]) f.color[i] = 0;
          }
      };
      return {
        update: (dt: number): void => inner.update(dt),
        drawBack: (p: Painting): void => {
          inner.draw(p.frame, "back");
          finish(p.frame);
          dither(p.frame);
        },
        draw: (p: Painting): void => {
          inner.draw(p.frame, "front");
          finish(p.frame);
          dither(p.frame);
        },
      };
    },
  } as FxModule;
}

const addLight = (d: number, l: number): number =>
  (255 << 24) |
  (Math.min(255, ((d >>> 16) & 255) + ((l >>> 16) & 255)) << 16) |
  (Math.min(255, ((d >>> 8) & 255) + ((l >>> 8) & 255)) << 8) |
  Math.min(255, (d & 255) + (l & 255));

/**
 * `mod` with its columns from..to (effect pixels right of its origin)
 * squeezed into `len`, a column dropped every so often (nearest neighbour):
 * an effect of a fixed length, fitted to the gap between the hero and the
 * foe. Both layers come out together, so a squeezed sheet has no `layer`.
 */
export function squeezeX(mod: FxModule, from: number, to: number, len: number): FxModule {
  const cut = to - from - len;
  const [w, h] = mod.meta.size;
  return {
    meta: { ...mod.meta, size: [w - cut, h] },
    create(o: Record<string, unknown>) {
      const inner = createFx(mod, o);
      let tmp: FxFrame | undefined;
      return {
        update: (dt: number): void => inner.update(dt),
        draw: (p: Painting): void => {
          const dst = p.frame;
          // from, len and cut in the frame's texels
          const k = densityOf(dst);
          const [F, N, CUT] = [from * k, len * k, cut * k];
          if (!tmp || tmp.w !== dst.w + CUT || tmp.h !== dst.h || tmp.ox !== dst.ox || tmp.oy !== dst.oy)
            tmp = hiFrame(dst.w + CUT, dst.h, dst.ox, dst.oy, k, { thin: thinOf(dst) });
          clearFrame(tmp);
          inner.draw(tmp);
          finish(tmp);
          for (let c = 0; c < dst.w; c++) {
            const x = c + dst.ox;
            const sx = x < F ? x : x < F + N ? F + Math.floor(((x - F) * (to - from)) / len) : x + CUT;
            const sc = sx - dst.ox;
            for (let r = 0; r < dst.h; r++) {
              const i = r * tmp.w + sc;
              const j = r * dst.w + c;
              if (tmp.color[i]) dst.color[j] = tmp.color[i];
              if (tmp.light[i] & 0xffffff) dst.light[j] = addLight(dst.light[j], tmp.light[i]);
            }
          }
        },
      };
    },
  } as FxModule;
}
