import type { NpcId } from "./npcSheets";
import { readableCanvas } from "./pixelart";

// A walk for a keeper whose walk sheet has not come (npcSheets.ts WALK_URLS):
// four pictures cut out of its stand (its sheet's `idle`), the two feet moved
// under a body that is not redrawn. A step to a side alone: the stand is
// turned three quarters to the left and no back of it was drawn, so its walk
// goes left, or right mirrored, never up or down (npcWalk.ts keeps it to its
// row).
//
// - A foot is the box of the cell its boot fills under the hem or the shin
//   (Foot); what else reaches the ground there (the ELDER's staff, the
//   GUARD's spear, the HUNTER's bow, a cape's corners) is the body's, and
//   comes down with it on each step as a staff does.
// - The feet go behind the body, so a lifted boot goes up under the robe or
//   shortens its shin. Where the body rises off a planted boot, the boot's
//   top row is drawn again under it, or the ground showed through between.
//
// Boxes in the packed cells' texels (a map px each), read off the packed pngs;
// `cell` the cell they were read in: a sheet packed again to another cell
// stands still (paintSteps gives none) till they are read again.

/** The box a foot fills in the cell: columns x0..x1, from row `top` to the cell's bottom. */
export interface Foot {
  x0: number;
  x1: number;
  top: number;
}

/** What a stand-in walk is cut from: the cell, the two feet (the one ahead, at the left, first), and how high a foot is lifted. */
export interface StandIn {
  cell: readonly [number, number];
  feet: readonly [Foot, Foot];
  lift: number;
  /** columns x0..x1 down to row `bottom` that are the body's though in a foot's box (the ELDER's robe between his boots) */
  hem?: { x0: number; x1: number; bottom: number };
}

export const STAND_INS: Readonly<Record<NpcId, StandIn>> = {
  elder: {
    cell: [56, 64],
    feet: [
      { x0: 20, x1: 29, top: 55 },
      { x0: 34, x1: 45, top: 55 },
    ],
    lift: 3,
    hem: { x0: 27, x1: 35, bottom: 56 },
  },
  shop: {
    cell: [44, 64],
    feet: [
      { x0: 15, x1: 20, top: 55 },
      { x0: 21, x1: 28, top: 55 },
    ],
    lift: 3,
  },
  guard: {
    cell: [48, 72],
    feet: [
      { x0: 14, x1: 25, top: 58 },
      { x0: 26, x1: 37, top: 58 },
    ],
    lift: 3,
  },
  hunter: {
    cell: [52, 64],
    feet: [
      { x0: 15, x1: 24, top: 56 },
      { x0: 28, x1: 35, top: 56 },
    ],
    lift: 3,
  },
  // four rows of boot show under her coat and his cape, so two of lift
  gambler: {
    cell: [56, 72],
    feet: [
      { x0: 18, x1: 26, top: 60 },
      { x0: 27, x1: 34, top: 60 },
    ],
    lift: 2,
  },
  arena: {
    cell: [48, 72],
    feet: [
      { x0: 14, x1: 23, top: 60 },
      { x0: 24, x1: 31, top: 60 },
    ],
    lift: 2,
  },
  blacksmith: {
    cell: [56, 64],
    feet: [
      { x0: 16, x1: 26, top: 55 },
      { x0: 29, x1: 38, top: 55 },
    ],
    lift: 3,
  },
  peddler: {
    cell: [48, 72],
    feet: [
      { x0: 11, x1: 22, top: 58 },
      { x0: 23, x1: 32, top: 58 },
    ],
    lift: 3,
  },
};

/** How far a foot goes ahead of its place, and behind it, in a step. */
export const STRIDE = 3;
// A picture 117ms (seven 60Hz frames), two to a step, and the ground it goes
// over in one: a planted foot goes back STRIDE under the body a picture, and
// at 30px/s the body goes on 3.5, so it slides half a px (at the villagers'
// 48px/s, 2.6). Slower than they stroll, as these never go far.
export const STAND_IN_FRAME_MS = 7000 / 60;
export const STAND_IN_SPEED = 30;

/** A picture of the walk: how far down the body and each foot (the one ahead first) are moved, and how far across a foot is. */
export interface Step {
  body: number;
  feet: readonly [{ dx: number; dy: number }, { dx: number; dy: number }];
}

/**
 * The walk to the left, four pictures that loop: the body up a px over one
 * foot while the other is lifted past it, then down on both, the lifted one
 * set down ahead and the other behind on its toes; and the same on the other
 * foot. It starts with a foot lifted, so a stand goes straight into it.
 */
export function standInSteps(lift: number): readonly Step[] {
  const under = { dx: 0, dy: 0 };
  const lifted = { dx: 0, dy: -lift };
  const ahead = { dx: -STRIDE, dy: 0 };
  const behind = { dx: STRIDE, dy: -1 };
  return [
    { body: -1, feet: [under, lifted] },
    { body: 0, feet: [behind, ahead] },
    { body: -1, feet: [lifted, under] },
    { body: 0, feet: [ahead, behind] },
  ];
}

/** The walk's pictures cut from the stand `frame`, a canvas each of its size, or null where it is not the cell its boxes were read in. */
export function paintSteps(frame: HTMLCanvasElement, from: StandIn): HTMLCanvasElement[] | null {
  const [w, h] = from.cell;
  if (frame.width !== w || frame.height !== h) return null;
  const { hem, feet } = from;
  const cut = (paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement => {
    const canvas = readableCanvas(w, h);
    const ctx = canvas.getContext("2d");
    if (ctx) paint(ctx);
    return canvas;
  };
  const top = Math.min(...feet.map((f) => f.top));
  const boots = feet.map(({ x0, x1, top: y }) =>
    cut((ctx) => {
      ctx.drawImage(frame, x0, y, x1 - x0 + 1, h - y, x0, y, x1 - x0 + 1, h - y);
      if (hem) ctx.clearRect(hem.x0, 0, hem.x1 - hem.x0 + 1, hem.bottom + 1);
    }),
  );
  const body = cut((ctx) => {
    ctx.drawImage(frame, 0, 0);
    for (const { x0, x1, top: y } of feet) ctx.clearRect(x0, y, x1 - x0 + 1, h - y);
    if (hem) {
      const [hw, hh] = [hem.x1 - hem.x0 + 1, hem.bottom - top + 1];
      ctx.clearRect(hem.x0, top, hw, hh);
      ctx.drawImage(frame, hem.x0, top, hw, hh, hem.x0, top, hw, hh);
    }
  });
  return standInSteps(from.lift).map((step) =>
    cut((ctx) => {
      // the foot off the ground behind the one on it, and both behind the body
      const order = step.feet[0].dy <= step.feet[1].dy ? [0, 1] : [1, 0];
      for (const i of order) {
        const { dx, dy } = step.feet[i];
        if (dy > step.body) ctx.drawImage(boots[i], dx, step.body);
        ctx.drawImage(boots[i], dx, dy);
      }
      ctx.drawImage(body, 0, step.body);
    }),
  );
}
