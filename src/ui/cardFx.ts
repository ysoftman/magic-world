import type Phaser from "phaser";
import { ART_PX } from "../pixelart";
import { addCells, cellOf, holdsStill, lightK, mix, type Sparks } from "./cells";

// The title's save cards: they rise into place, and the picked one stands in
// a gold light. When the pick moves on, two lights run round the new card's
// rim from the side it came from and meet at the other, and the card and its
// hero hop. All of it keeps to the rim and the 22px clear above and below the
// row, never behind a line of text.

const W = 400;
const H = 100;
// how far the light reaches out from the card, px
const REACH = 16;
const COLS = (W + REACH * 2) / ART_PX;
const ROWS = (H + REACH * 2) / ART_PX;
const EDGE = REACH / ART_PX;
const RUN_MS = 420;
// a light's tail, in cells of the rim
const TAIL = 90;
const ROUND = ((W + H) * 2) / ART_PX;
const LAP_MS = 1500;
const LAP_GAP_MS = 6500;
const RISE_PX = 28;
const GOLD = 0xffd166;
const PALE = 0xfff6d8;

// the rim's cells in order, clockwise from the top left: the card's 2px frame,
// which lies just outside its W x H
const RIM: number[] = [];
for (let i = 0; i < W / ART_PX; i++) RIM.push((EDGE - 1) * COLS + EDGE + i);
for (let i = 0; i < H / ART_PX; i++) RIM.push((EDGE + i) * COLS + COLS - EDGE);
for (let i = 0; i < W / ART_PX; i++) RIM.push((ROWS - EDGE) * COLS + COLS - EDGE - 1 - i);
for (let i = 0; i < H / ART_PX; i++) RIM.push((ROWS - EDGE - 1 - i) * COLS + EDGE - 1);
// the middle of the right side and of the left
const RIGHT = (W + H / 2) / ART_PX;
const LEFT = (W * 2 + H * 1.5) / ART_PX;
// how far a running light's own glow reaches, in cells
const NEAR = 15;

type Card = { box: Phaser.GameObjects.Container; hero: readonly Phaser.GameObjects.Image[] };

export interface CardFx {
  /** the picked card is `i`; the first call only lights it */
  pick(i: number): void;
  /** the game starts from it: as bright as it gets, the light all round it */
  go(): void;
  tick(ms: number): void;
}

/** Call it once the cards are made and before anything is drawn over them. */
export function dressCards(scene: Phaser.Scene, cards: readonly Card[], sparks: Sparks): CardFx {
  const still = holdsStill();
  const k = lightK();
  const light = addCells(scene, "title-card-light", { x: 0, y: 0, cols: COLS, rows: ROWS });
  // light, so the picture the town opens through (sceneWipe.ts pictureOf) is without it
  light.image.setBlendMode("ADD");
  const halo = new Uint32Array(COLS * ROWS);
  // each cell of it: where it is and how strong
  const lit: Array<{ i: number; x: number; y: number; a: number }> = [];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const dx = Math.max(EDGE - x, 0, x - (COLS - EDGE - 1));
      const dy = Math.max(EDGE - y, 0, y - (ROWS - EDGE - 1));
      const d = Math.hypot(dx, dy) / EDGE;
      // in steps, as the picture's lamps are
      if (d <= 0 || d >= 1) continue;
      const a = Math.ceil((1 - d) ** 2 * 8) / 8;
      lit.push({ i: y * COLS + x, x, y, a });
      halo[y * COLS + x] = cellOf(GOLD, a * 0.6);
    }
  const base = cards.map((c) => ({ y: c.box.y, hero: c.hero.map((h) => h.y) }));

  let at = -1;
  let from = LEFT;
  let run = -1;
  let lap = -1;
  let next = LAP_GAP_MS / 2;
  let t = 0;

  const draw = (heads: Array<{ s: number; dir: number }>, all = 0): void => {
    light.px.set(halo);
    for (const h of heads) {
      const at = RIM[((Math.round(h.s) % ROUND) + ROUND) % ROUND];
      const [hx, hy] = [at % COLS, Math.floor(at / COLS)];
      for (const c of lit) {
        const near = 1 - Math.hypot(c.x - hx, c.y - hy) / NEAR;
        if (near > 0) light.px[c.i] = cellOf(mix(GOLD, PALE, near * 0.6), Math.min(1, c.a * (0.6 + near * 2.4)));
      }
    }
    for (let i = 0; i < ROUND; i++) {
      let b = all;
      for (const h of heads) {
        const behind = ((((h.s - i) * h.dir) % ROUND) + ROUND) % ROUND;
        if (behind < TAIL) b = Math.max(b, 1 - behind / TAIL);
      }
      if (b > 0) light.px[RIM[i]] = cellOf(mix(GOLD, PALE, b), b);
    }
    light.show();
  };

  const settle = (i: number): void => {
    scene.tweens.killTweensOf([cards[i].box, ...cards[i].hero]);
    cards[i].box.setY(base[i].y).setAlpha(1);
    for (const [n, h] of cards[i].hero.entries()) h.setY(base[i].hero[n]);
  };

  const hop = (i: number): void => {
    settle(i);
    const { box, hero } = cards[i];
    scene.tweens.chain({
      targets: box,
      tweens: [
        { y: base[i].y - 6, duration: 80, ease: "Quad.easeOut" },
        { y: base[i].y, duration: 220, ease: "Bounce.easeOut" },
      ],
    });
    hero.forEach((h, n) => {
      scene.tweens.add({ targets: h, y: base[i].hero[n] - 10, duration: 130, delay: 60, ease: "Quad.easeOut", yoyo: true });
    });
  };

  if (!still)
    cards.forEach(({ box }, i) => {
      // never at 0: a card not drawn takes no tap, and the tap would start the game
      box.setAlpha(0.02).setY(base[i].y + RISE_PX);
      scene.tweens.add({ targets: box, y: base[i].y, alpha: 1, delay: 420 + i * 80, duration: 320, ease: "Back.easeOut" });
    });
  draw([]);

  return {
    pick(i) {
      if (i === at) return;
      const first = at < 0;
      from = cards[i].box.x > (cards[at]?.box.x ?? 0) ? LEFT : RIGHT;
      at = i;
      if (first || still) return;
      hop(i);
      run = 0;
      lap = -1;
      next = LAP_GAP_MS;
    },
    go() {
      if (at < 0) return;
      settle(at);
      draw([], 1);
      light.image.setAlpha(k);
      const { x, y } = cards[at].box;
      // caught in flight by the frame the next scene is made in
      for (let i = 0; i < 26; i++) {
        const s = RIM[Math.floor((i / 26) * ROUND)];
        const [px, py] = [((s % COLS) - COLS / 2) * ART_PX, (Math.floor(s / COLS) - ROWS / 2) * ART_PX];
        sparks.fly({
          x: x + px * 1.03,
          y: y + py * 1.16,
          vx: px * 0.5,
          vy: py * 1.4,
          ms: 420,
          color: i % 3 ? GOLD : PALE,
          size: i % 4 ? 2 : 4,
        });
      }
    },
    tick(ms) {
      if (at < 0) return;
      t += ms;
      const { box } = cards[at];
      light.image.setPosition(box.x - W / 2 - REACH, box.y - H / 2 - REACH);
      light.image.setAlpha(box.alpha * (still ? 0.8 : 0.72 + 0.28 * Math.sin(t / 620)) * (0.5 + 0.5 * k));
      if (still) return;
      if (run >= 0) {
        run += ms;
        const u = Math.min(1, run / RUN_MS);
        const far = (1 - (1 - u) ** 2) * (ROUND / 2);
        draw([
          { s: from + far, dir: 1 },
          { s: from - far, dir: -1 },
        ]);
        if (u < 1) return;
        run = -1;
        lap = -2;
        const x = box.x + (from === LEFT ? W / 2 : -W / 2);
        // up and down the gap between two cards, 20px wide
        for (let i = 0; i < 16; i++)
          sparks.fly({
            x,
            y: box.y,
            vx: (from === LEFT ? 1 : -1) * (8 + (i % 4) * 11),
            vy: (i - 7.5) * 17,
            ms: 300 + (i % 4) * 70,
            color: i % 2 ? GOLD : PALE,
            size: i % 3 ? 2 : 4,
          });
        return;
      }
      if (lap === -2) {
        // the two lights' tails go out where they met
        lap = -1;
        draw([]);
      }
      if (lap < 0) {
        next -= ms;
        if (next > 0) return;
        next = LAP_GAP_MS;
        lap = 0;
      }
      lap += ms;
      if (lap >= LAP_MS) {
        lap = -1;
        draw([]);
      } else draw([{ s: (lap / LAP_MS) * (ROUND + TAIL) - 1, dir: 1 }]);
    },
  };
}
