import Phaser from "phaser";
import { ART_PX, readableCanvas } from "../pixelart";
import type { PixelText } from "../pixelText";
import { addCells, bakeShapes, cellOf, glintFrame, holdsStill, lightK, mix, SHAPES, type Spark } from "./cells";

// A big retro line cast in metal: its letters lit from above, a bright rim on
// top and a dark one below, a drop shadow, and a light that runs across them
// now and then. The title's logo, and the ending's last line. The letters come
// off the text's own glyph atlas (pixelText.ts), so they fill the very pixels
// the plain text did, and a line's width and place are the text's. The text
// itself stays, hidden, the line's one source.

/** What the letters are cast in, light to dark: the rim on top, the face from top to foot, the rim below, the shadow. */
export interface Metal {
  rim: number;
  top: number;
  foot: number;
  under: number;
  shadow: number;
}
export const GOLD: Metal = { rim: 0xfff7d6, top: 0xffe08a, foot: 0xffb03b, under: 0xc2571a, shadow: 0x7c2d12 };

// a glyph's grid pixels a side, and the cells each is cut into
const EM = 8;
const SUB = 4;
const LETTER = EM * SUB;
// the shadow, in cells right and down
const SHADOW = 2;

// a letter falls this far, this long after the one before
const DROP_PX = 72;
const DROP_MS = 300;
const DROP_GAP_MS = 55;
// how long the light takes across a letter's width, and its band's half width
// in cells; a letter it is over stands a cell higher
const SHINE_MS_A_LETTER = 95;
const SHINE_W = 9;
// a star on one of the corners every so often
const GLINT_GAP_MS = [900, 2400];
const GLINT_MS = 520;

interface Letter {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  index: number;
  lift: number;
}

// a glyph's on/off grid pixels, read off the text's atlas
function maskOf(text: PixelText, code: number): Uint8Array | null {
  const glyph = (text.fontData.chars as unknown as Record<number, { x: number; y: number; width: number; height: number }>)[code];
  const source = text.texture.getSourceImage();
  if (!glyph || glyph.width !== EM || !(source instanceof HTMLCanvasElement)) return null;
  const data = source.getContext("2d")?.getImageData(glyph.x, glyph.y, EM, EM).data;
  return data ? Uint8Array.from({ length: EM * EM }, (_, i) => (data[i * 4 + 3] ? 1 : 0)) : null;
}

/** The logo, once it is dressed. */
export interface Logo {
  /** its letters fall in from above, one after another; `land` gets each one's foot as it lands */
  enter(land: (x: number, y: number) => void): void;
  /** or a light runs across once, `ms` long, and leaves them behind it; `edge` gets a point of its edge a frame */
  reveal(ms: number, edge: (x: number, y: number) => void): void;
  /** a light runs across it */
  shine(): void;
  tick(ms: number): void;
}

/**
 * Dresses `text`, one line of retroStyle at a size whose cells are whole
 * pixels (a multiple of 4), in `metal`. Its texture is `key`, kept for the
 * game: the same words each time. Null, and the plain text left as it was, if
 * the atlas is not as expected.
 */
export function dressLogo(scene: Phaser.Scene, text: PixelText, key: string, metal: Metal, every: [number, number]): Logo | null {
  const words = text.text;
  const cell = text.width / words.length / LETTER;
  const masks = [...words].map((ch) => (ch === " " ? null : maskOf(text, ch.charCodeAt(0))));
  if (!Number.isInteger(cell) || !masks.some(Boolean)) return null;
  bakeShapes(scene);
  const pitch = LETTER + SHADOW + 1;
  if (!scene.textures.exists(key)) {
    const canvas = readableCanvas(pitch * words.length, LETTER + SHADOW);
    const ctx = canvas.getContext("2d");
    const texture = scene.textures.addCanvas(key, canvas);
    if (!ctx || !texture) return null;
    const img = ctx.createImageData(canvas.width, canvas.height);
    const px = new Uint32Array(img.data.buffer);
    masks.forEach((mask, n) => {
      if (mask) cast(px, canvas.width, n * pitch, mask, metal);
      texture.add(String(n), 0, n * pitch, 0, LETTER + SHADOW, LETTER + SHADOW);
    });
    ctx.putImageData(img, 0, 0);
    texture.refresh();
  }

  const left = text.x - text.width * text.originX;
  const top = text.y - text.height * text.originY;
  const depth = text.depth;
  const letters: Letter[] = [];
  masks.forEach((mask, index) => {
    if (!mask) return;
    const x = left + index * LETTER * cell;
    letters.push({
      image: scene.add.image(x, top, key, String(index)).setOrigin(0).setScale(cell).setDepth(depth),
      x,
      y: top,
      index,
      lift: 0,
    });
  });
  text.setVisible(false);

  // the light: over the letters' faces only, a row of room above for a lifted one
  const cols = words.length * LETTER;
  const rows = LETTER + 1;
  const light = addCells(scene, `${key}-shine`, { x: left, y: top - cell, cols, rows, cell, depth });
  light.image.setVisible(false).setBlendMode(Phaser.BlendModes.ADD);
  const glint = scene.add
    .image(0, 0, SHAPES, "glint0")
    .setScale(ART_PX)
    .setDepth(depth)
    .setVisible(false)
    .setBlendMode(Phaser.BlendModes.ADD);
  // the corners a star can sit on: a glyph pixel with nothing over or left of it
  const corners = letters.flatMap(({ index, x }) => {
    const mask = masks[index] as Uint8Array;
    const found: Array<[number, number]> = [];
    for (let y = 0; y < EM; y++)
      for (let c = 0; c < EM; c++)
        if (mask[y * EM + c] && !(y && mask[(y - 1) * EM + c]) && !(c && mask[y * EM + c - 1]))
          found.push([x + c * SUB * cell + cell, top + y * SUB * cell + cell]);
    return found;
  });

  let shineAt = -1;
  let next = Phaser.Math.Between(every[0], every[1]);
  let star = Number.POSITIVE_INFINITY;
  let starWait = Phaser.Math.Between(GLINT_GAP_MS[0], GLINT_GAP_MS[1]);
  let falling: { age: number; land: (x: number, y: number) => void; left: Set<Letter> } | null = null;
  let writing: { age: number; ms: number; edge: (x: number, y: number) => void } | null = null;
  const still = holdsStill();

  // `u` 0..1 of the way, from off the left foot to off the right top: where its middle is, in cells
  const drawShine = (u: number): number => {
    const mid = -SHINE_W - LETTER / 2 + u * (cols + SHINE_W * 2 + LETTER);
    light.px.fill(0);
    const k = 0.85 * lightK();
    for (const l of letters) {
      const mask = masks[l.index] as Uint8Array;
      const x0 = l.index * LETTER;
      const near = Math.abs(mid - (x0 + LETTER / 2));
      l.lift = near < LETTER * 0.75 ? 1 : 0;
      l.image.setY(l.y - l.lift * cell);
      if (near > LETTER + SHINE_W) continue;
      for (let y = 0; y < LETTER; y++) {
        const row = (y >> 2) * EM;
        // slanted: the band's foot runs behind its top
        const at = mid - x0 + (LETTER / 2 - y) * 0.5;
        const from = Math.max(0, Math.ceil(at - SHINE_W));
        const to = Math.min(LETTER - 1, Math.floor(at + SHINE_W));
        for (let x = from; x <= to; x++) {
          if (!mask[row + (x >> 2)]) continue;
          const d = 1 - Math.abs(x - at) / SHINE_W;
          light.px[(y + 1 - l.lift) * cols + x0 + x] = cellOf(d > 0.55 ? 0xffffff : 0xfff0b8, (Math.ceil(d * 5) / 5) * k);
        }
      }
    }
    light.show();
    return mid;
  };

  const shine = (): void => {
    if (still || shineAt >= 0) return;
    shineAt = 0;
    light.image.setVisible(true);
  };

  return {
    shine,
    enter(land) {
      if (still) return;
      falling = { age: 0, land, left: new Set(letters) };
      for (const l of letters) l.image.setVisible(false);
    },
    reveal(ms, edge) {
      for (const l of letters) l.image.setAlpha(0);
      if (still) scene.tweens.add({ targets: letters.map((l) => l.image), alpha: 1, duration: ms });
      else {
        writing = { age: 0, ms, edge };
        light.image.setVisible(true);
      }
    },
    tick(ms) {
      if (still) return;
      if (writing) {
        writing.age += ms;
        const u = Math.min(1, writing.age / writing.ms);
        const mid = drawShine(u);
        for (const l of letters) {
          // as much of each letter as the light has passed
          const w = Phaser.Math.Clamp(Math.round(mid - l.index * LETTER), 0, LETTER + SHADOW);
          l.image.setAlpha(w ? 1 : 0).setCrop(0, 0, w, LETTER + SHADOW);
        }
        if (mid > 0 && mid < cols) writing.edge(left + mid * cell, top + Math.random() * LETTER * cell);
        if (u >= 1) {
          writing = null;
          light.image.setVisible(false);
          for (const l of letters) l.image.setCrop().setY(l.y);
        }
        return;
      }
      if (falling) {
        falling.age += ms;
        let n = 0;
        for (const l of letters) {
          const u = (falling.age - n++ * DROP_GAP_MS) / DROP_MS;
          if (u < 0 || !falling.left.has(l)) continue;
          if (u >= 1.35) falling.left.delete(l);
          // down fast, then one small bounce
          const y = u < 1 ? -DROP_PX * (1 - u * u) : -10 * Math.sin((Math.PI * Math.min(0.35, u - 1)) / 0.35);
          if (u >= 1 && l.lift === 0) {
            l.lift = 1;
            falling.land(l.x + (LETTER * cell) / 2, l.y + LETTER * cell);
          }
          l.image
            .setVisible(true)
            .setAlpha(Math.min(1, u * 2))
            .setY(l.y + Math.round(y / ART_PX) * ART_PX);
        }
        if (!falling.left.size) {
          falling = null;
          for (const l of letters) l.lift = 0;
          shine();
        }
        return;
      }
      if (shineAt >= 0) {
        shineAt += ms;
        if (shineAt >= words.length * SHINE_MS_A_LETTER + 300) {
          shineAt = -1;
          next = Phaser.Math.Between(every[0], every[1]);
          light.image.setVisible(false);
          for (const l of letters) l.image.setY(l.y);
        } else drawShine(shineAt / (words.length * SHINE_MS_A_LETTER + 300));
      } else {
        next -= ms;
        if (next <= 0) shine();
      }
      star += ms;
      if (star < GLINT_MS) {
        const k = Math.sin((Math.PI * star) / GLINT_MS);
        glint.setFrame(glintFrame(k)).setAlpha(k);
      } else {
        glint.setVisible(false);
        starWait -= ms;
        if (starWait <= 0) {
          const [x, y] = Phaser.Utils.Array.GetRandom(corners);
          glint.setPosition(x, y).setVisible(true).setAlpha(0);
          star = 0;
          starWait = Phaser.Math.Between(GLINT_GAP_MS[0], GLINT_GAP_MS[1]);
        }
      }
    },
  };
}

// One letter into `px` (`w` wide) at `x0`: its shadow, its face lit from above,
// and a rim a cell wide wherever its edge faces up, left, down or right
function cast(px: Uint32Array, w: number, x0: number, mask: Uint8Array, metal: Metal): void {
  const on = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < LETTER && y < LETTER && mask[(y >> 2) * EM + (x >> 2)] === 1;
  for (let y = 0; y < LETTER; y++)
    for (let x = 0; x < LETTER; x++) if (on(x, y)) px[(y + SHADOW) * w + x0 + x + SHADOW] = cellOf(metal.shadow);
  for (let y = 0; y < LETTER; y++) {
    // the face in seven steps, a glyph pixel each
    const face = mix(metal.top, metal.foot, (y >> 2) / (EM - 1));
    for (let x = 0; x < LETTER; x++) {
      if (!on(x, y)) continue;
      let c = face;
      if (!on(x, y + 1)) c = metal.under;
      else if (!on(x, y - 1)) c = metal.rim;
      else if (!on(x + 1, y)) c = mix(face, metal.under, 0.6);
      else if (!on(x - 1, y)) c = mix(face, metal.rim, 0.6);
      px[y * w + x0 + x] = cellOf(c);
    }
  }
}

/** The dust a letter kicks up where it lands, thrown to both sides. */
export function landingDust(x: number, y: number): Spark[] {
  return Array.from({ length: 6 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return {
      x: x + side * Phaser.Math.Between(4, 30),
      y: y - 2,
      vx: side * Phaser.Math.Between(30, 110),
      vy: -Phaser.Math.Between(20, 90),
      gravity: 260,
      ms: Phaser.Math.Between(260, 480),
      color: i % 3 ? 0xffd166 : 0xfff3c4,
    };
  });
}
