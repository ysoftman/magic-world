import type Phaser from "phaser";
import { ART_PX, makeTexture, readableCanvas } from "../pixelart";
import type { PixelText } from "../pixelText";
import { calm } from "./fxKit";

// An area's name as the hero walks in (sceneCommon fadeAreaTitle): it settles
// from just above, a rule draws out to either side with the region's own mark
// at its root, and a gleam runs over its letters once. It goes as the title
// always has, after `hold`. The widest, "ABYSS B999", is 320px: x 270..1010
// with its rules, inside the row of what is left under it (208..1072).

const RULE = "title-rule";
const RULE_W = 76; // cells
const GAP = 34; // from the name to the mark's middle, px
const SETTLE_MS = 240;
const DRAW_MS = 420;
const LETTER_MS = 42;

interface Mark {
  rows: readonly string[];
  palette: Record<string, number>;
}
// 11 x 11 at ART_PX, outlined as the name is: a crystal, a leaf, a snow star, a flame, an eye
const INK = 0x1a1028;
const MARKS: Record<string, Mark> = {
  Dungeon: {
    rows: [
      "....kkk....",
      "...kaakk...",
      "..kaaabkk..",
      ".kaaabbbkk.",
      "kaaabbbbck.",
      "kaabbbbcck.",
      "kkabbbccckk",
      ".kkbbccckk.",
      "..kkbcckk..",
      "...kkckk...",
      "....kkk....",
    ],
    palette: { k: INK, a: 0xfff3c4, b: 0xffd166, c: 0xb8792a },
  },
  Forest: {
    rows: [
      "......kkkkk",
      "....kkkaabk",
      "...kkaaabbk",
      "..kkaabacbk",
      ".kkaabacbbk",
      ".kaabacbbkk",
      ".kabacbbbk.",
      ".kbacbbbkk.",
      ".kacbbbkk..",
      "kackkkkk...",
      "kkkk.......",
    ],
    palette: { k: INK, a: 0xd8ffb0, b: 0x4ade80, c: 0x1f8f4e },
  },
  Snow: {
    rows: [
      "....kkk....",
      ".kkkkakkkk.",
      ".kbkkakkbk.",
      ".kkbkakbkk.",
      "kkkkbabkkkk",
      "kaaaaaaaaak",
      "kkkkbabkkkk",
      ".kkbkakbkk.",
      ".kbkkakkbk.",
      ".kkkkakkkk.",
      "....kkk....",
    ],
    palette: { k: INK, a: 0xffffff, b: 0x8fe4ff },
  },
  Volcano: {
    rows: [
      "....kkk....",
      "....kbkk...",
      "...kkbbkk..",
      "..kkbbbbkk.",
      ".kkbbabbbk.",
      ".kbbaaabbkk",
      "kkbaaaabbbk",
      "kbbaaaaabbk",
      "kbbbaaabbbk",
      "kkbbbbbbbkk",
      ".kkkkkkkkk.",
    ],
    palette: { k: INK, a: 0xfff1a8, b: 0xfb7a2c },
  },
  Abyss: {
    rows: [
      "....kkk....",
      "...kkbkk...",
      "..kkbabkk..",
      ".kkbakabkk.",
      "kkbakkkabkk",
      "kbakkakkabk",
      "kkbakkkabkk",
      ".kkbakabkk.",
      "..kkbabkk..",
      "...kkbkk...",
      "....kkk....",
    ],
    palette: { k: INK, a: 0xeadcff, b: 0x9d5cff },
  },
};

// a rule drawn from its root at the left: a line thinning out, and three beads along it
function bakeRule(scene: Phaser.Scene): void {
  if (scene.textures.exists(RULE)) return;
  const canvas = readableCanvas(RULE_W * ART_PX, 8 * ART_PX);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const cell = (x: number, y: number, a: number, c = "255,255,255"): void => {
    ctx.fillStyle = `rgba(${c},${a})`;
    ctx.fillRect(x * ART_PX, y * ART_PX, ART_PX, ART_PX);
  };
  const beads = [10, 26, 50];
  const bead = (x: number, y: number): boolean => beads.some((b) => Math.abs(x - b) + Math.abs(y - 3) < 3);
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < RULE_W; x++) {
      const on = y === 3 || y === 4 || bead(x, y) || bead(x, y - 1);
      const by = [-1, 0, 1].some((dx) =>
        [-1, 0, 1].some((dy) => y + dy === 3 || y + dy === 4 || bead(x + dx, y + dy) || bead(x + dx, y + dy - 1)),
      );
      // gone in steps, not a smooth fade
      const a = Math.ceil((1 - x / RULE_W) * 6) / 6;
      if (on) cell(x, y, a);
      else if (by) cell(x, y, a, "26,16,40");
    }
  scene.textures.addCanvas(RULE, canvas);
}

/** Brings `title` in; what it adds beside it, so the caller can treat the map's tags under it alike. Stands still with reduced motion. */
export function raiseTitle(scene: Phaser.Scene, title: PixelText, hold: number, fade: number): Phaser.GameObjects.Image[] {
  const mark = MARKS[scene.sys.settings.key];
  if (!mark) return [];
  bakeRule(scene);
  const key = `title-mark-${scene.sys.settings.key}`;
  if (!scene.textures.exists(key)) makeTexture(scene, key, mark.rows, mark.palette, ART_PX);
  const still = calm();
  const [x, y] = [title.x, title.y];
  const half = title.width / 2;
  const colour = title.tintTopLeft;
  const sides = [-1, 1].map((side) => {
    const root = x + side * (half + GAP);
    const rule = scene.add
      .image(root + side * 14, y, RULE)
      .setOrigin(0, 0.5)
      .setTint(colour)
      .setScale(side, 1);
    const sign = scene.add.image(root, y, key).setFlipX(side < 0);
    for (const o of [rule, sign]) o.setScrollFactor(0).setDepth(title.depth);
    if (!still) {
      rule.setScale(0, 1);
      scene.tweens.add({ targets: rule, scaleX: side, duration: DRAW_MS, delay: 120, ease: "Cubic.easeOut" });
      sign.setScale(0);
      scene.tweens.add({ targets: sign, scale: 1, duration: 260, delay: 60, ease: "Back.easeOut" });
    }
    return [rule, sign];
  });
  const added = sides.flat();
  scene.tweens.add({ targets: added, alpha: 0, delay: hold, duration: fade, onComplete: () => added.forEach((o) => void o.destroy()) });
  if (still) return added;
  title.setAlpha(0).setY(y - 14);
  scene.tweens.add({ targets: title, alpha: 1, y, duration: SETTLE_MS, ease: "Quad.easeOut" });
  // one letter white at a time, left to right
  const n = title.text.length;
  let lit = -1;
  scene.tweens.addCounter({
    from: 0,
    to: n + 1,
    delay: SETTLE_MS + 160,
    duration: (n + 1) * LETTER_MS,
    onUpdate: (tw) => {
      const at = Math.floor(tw.getValue() ?? 0);
      if (at === lit) return;
      lit = at;
      // -1 gives the letter back to the name's own colour
      if (at > 0) title.setCharacterTint(at - 1, 1, undefined, -1);
      if (at < n) title.setCharacterTint(at, 1, undefined, 0xffffff, 0xffffff, 0xffffff, 0xffffff);
    },
    onComplete: () => title.setCharacterTint(0, -1, undefined, -1),
  });
  return added;
}
