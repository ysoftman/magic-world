import type Phaser from "phaser";
import { calm, FxPool, warmOwn } from "./fxKit";
import { atDepth, bakeBits, burst, eachFrame, flow, follow, inView, isBaked, OVER_HERO } from "./spotFx";
import { wink } from "./spotSheets";
import { over } from "./standing";

// The PEDDLER's goods (ui/Peddler.ts) catch the light while he has any left:
// the flask in his hand, the roll and the buckles of his pack. A sale is
// coins one way and what was bought the other.

const GLINT = wink("lilac", 3);
const BRASS = wink("gold", 3);
// from where he stands, in his sheet's picture unflipped: flask, roll, buckle
const GOODS = [
  { x: -18, y: 5, fx: GLINT },
  { x: 16, y: -4, fx: BRASS },
  { x: -15, y: 9, fx: GLINT },
  { x: 14, y: 10, fx: BRASS },
];
const EVERY_MS = 780;
// two close together, then a wait
const RESTS = [0, 900, 0, 1700];

/** `faces`: 1 where the picture has the flask at the left unflipped, -1 at the right. */
export function peddlerFx(
  npc: Phaser.GameObjects.Sprite,
  hero: { x: number; y: number },
  opts: { faces: 1 | -1; left: () => boolean },
): { sold: () => void } {
  const scene = npc.scene;
  const still = calm();
  bakeBits(scene);
  warmOwn(scene, GLINT, BRASS, wink("green", 6));
  const pools = new Map([GLINT, BRASS].map((fx) => [fx, new FxPool(scene, fx, 2)]));
  let next = 0;
  let count = 0;
  let was = { x: npc.x, y: npc.y };
  if (!still)
    eachFrame(scene, (time) => {
      const walked = npc.x !== was.x || npc.y !== was.y;
      was = { x: npc.x, y: npc.y };
      if (time < next || walked || !opts.left() || !inView(scene, npc.x, npc.y) || !isBaked(scene, BRASS)) return undefined;
      const at = GOODS[count % GOODS.length];
      next = time + EVERY_MS + RESTS[count++ % RESTS.length];
      const side = opts.faces * (npc.flipX ? -1 : 1);
      const lit = pools.get(at.fx)?.play(Math.round(npc.x + at.x * side), Math.round(npc.y + at.y));
      // on him, behind a hero who stands before him
      if (lit) atDepth(lit, over(npc));
      return undefined;
    });
  return {
    sold: () => {
      flow(scene, {
        from: { x: hero.x, y: hero.y },
        to: () => ({ x: npc.x, y: npc.y + 4 }),
        ramp: "gold",
        shape: "coin",
        n: 7,
        wide: 26,
        ms: 460,
        land: () =>
          flow(scene, {
            from: { x: npc.x, y: npc.y + 2 },
            to: () => hero,
            ramp: "green",
            n: 8,
            wide: 30,
            ms: 520,
            delay: 240,
            land: () => follow(burst(scene, wink("green", 6), hero.x, hero.y - 6, OVER_HERO), hero, -6),
          }),
      });
    },
  };
}
