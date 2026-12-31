import type Phaser from "phaser";
import { ART_PX } from "../pixelart";
import { calm, soft } from "./fxKit";
import { easeOut, snap } from "./hudFx";
import { FRAME_LINE, pickBand } from "./panelFrame";

// What moves on the talk box (DialogueBox.ts), whose frame and picked choice's
// band are every panel's (panelFrame.ts): the box unfolds as a
// talk opens and folds as it ends, the speaker's plate is lit while the line
// types, the band slides from choice to choice and has an arrow that nudges. All under the words (202), which neither move nor wait for it:
// the page types from the first frame and the keys are live throughout.

type G = Phaser.GameObjects.Graphics;
const CELL = ART_PX;

// the frame's two golds
const GOLD_LIT = FRAME_LINE;
const GOLD = 0xb07d36;

/** The two gold lines of the box's frame, over and beside the speaker's plate (x, y, w, h). The HOME hint's too (TownScene). */
export function drawTalkPlate(g: G, x: number, y: number, w: number, h: number): void {
  g.fillStyle(GOLD_LIT, 1)
    .fillRect(x - CELL, y - CELL, w + 2 * CELL, CELL)
    .fillRect(x - CELL, y, CELL, h)
    .fillRect(x + w - CELL, y + CELL, CELL, h - CELL);
  g.fillStyle(GOLD, 1)
    .fillRect(x, y, w, CELL)
    .fillRect(x, y + CELL, CELL, h - CELL)
    .fillRect(x + w, y, CELL, h);
}

const OPEN_MS = 110;
const SHUT_MS = 90;
// how much of the box is there on its first frame: the first row typed, and more
const FOLDED = 0.36;
const SLIDE_MS = 90;
// the band past its label, and over and under it: its right end fades out
// over 24px (pickBands), which is the least it can be drawn at
const BAND_LEFT = 12;
const BAND_RIGHT = 28;
const BAND_Y = 6;
const BAND_MIN = 28;
// the plate's light runs its length and rests before it runs again
const BEAD_MS = 900;
const BEAD_REST = 0.45;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What moves on one scene's talk box. */
export class TalkFx {
  private readonly scene: Phaser.Scene;
  private readonly border: Phaser.GameObjects.Rectangle;
  private readonly ground: Phaser.GameObjects.Rectangle;
  private readonly box: Box;
  private readonly b: number;
  private readonly plate: G;
  private readonly live: G;
  private readonly band: Phaser.GameObjects.Rectangle;
  // where the band is now (pickBand reads it as each frame is drawn)
  private readonly picked = { x: 0, y: 0, width: 0, visible: false };
  // 0 shut .. 1 open, and the height it was last drawn at
  private open = 0;
  private drawn = -1;
  private going = false;
  private plateBox: Box | null = null;
  private bead = 0;
  // the choices' band: the label it is from and to, how far along; `wipe` runs
  // it in over the time a confirm is still dropped
  private bar: { from: Box; to: Box; t: number; wipe: number; ms: number } | null = null;
  private clock = 0;
  private spark: { x: number; y: number; t: number } | null = null;
  private inked = false;

  /** `border` and `ground` are the box's two rectangles, their origin (0.5, 0); `glyph` a choice's. */
  constructor(
    scene: Phaser.Scene,
    border: Phaser.GameObjects.Rectangle,
    ground: Phaser.GameObjects.Rectangle,
    box: Box,
    b: number,
    glyph: number,
  ) {
    this.scene = scene;
    this.border = border;
    this.ground = ground;
    this.box = box;
    this.b = b;
    const layer = (depth: number): G => scene.add.graphics().setScrollFactor(0).setDepth(depth).setVisible(false);
    this.band = pickBand(scene, () => this.picked, { left: BAND_LEFT, right: (m) => m.width, h: glyph + 2 * BAND_Y, depth: 201.5 });
    this.live = layer(201.6);
    // over the plate's rectangle and under its name, which come at 202 in
    // that order: made between the two
    this.plate = layer(202);
  }

  /** The box up, unfolding unless it is up already (or folding: a talk that opens the next). */
  show(plate: Box | null): void {
    this.bar = null;
    this.bead = 0;
    this.plateBox = plate;
    this.plate.clear().setVisible(plate !== null);
    if (plate) drawTalkPlate(this.plate, plate.x, plate.y, plate.w, plate.h);
    for (const o of [this.border, this.ground]) o.setVisible(true);
    this.turn(1, calm() ? 0 : OPEN_MS, "Cubic.easeOut");
  }

  /** The box down; the words are its owner's to hide, and are gone by now. */
  hide(): void {
    this.bar = this.spark = null;
    this.picked.visible = false;
    this.live.clear().setVisible(false);
    this.plate.setVisible(false);
    this.turn(0, calm() ? 0 : SHUT_MS, "Quad.easeIn", () => {
      for (const o of [this.border, this.ground]) o.setVisible(false);
    });
  }

  private turn(to: number, ms: number, ease: string, done?: () => void): void {
    this.scene.tweens.killTweensOf(this);
    this.going = to === 0;
    if (ms === 0 || this.open === to) {
      this.open = to;
      this.fold();
      done?.();
      return;
    }
    this.fold();
    this.scene.tweens.add({ targets: this, open: to, duration: ms, ease, onUpdate: () => this.fold(), onComplete: () => done?.() });
  }

  // the box at `open`: its top where it stands, its foot on its way
  private fold(): void {
    const { w, h } = this.box;
    const tall = snap(h * (FOLDED + (1 - FOLDED) * this.open));
    // solid all the way up; going, it thins out over its last frames
    const fade = this.going ? Math.min(1, this.open * 2) : 1;
    for (const o of [this.border, this.ground]) o.setAlpha(fade);
    if (tall === this.drawn) return;
    this.drawn = tall;
    this.border.setSize(w + 2 * this.b, tall + 2 * this.b);
    this.ground.setSize(w, tall);
  }

  /** The band behind the marked choice, whose label is `to`; the first one runs in over `wipe` ms, the rest slide there. */
  mark(to: Box, wipe: number): void {
    if (!this.bar) this.bar = { from: to, to, t: 1, wipe: calm() ? 1 : 0, ms: wipe };
    else if (calm()) this.bar = { ...this.bar, from: to, to, t: 1, wipe: 1 };
    else this.bar = { ...this.bar, from: this.barAt(this.bar), to, t: 0 };
    this.clock = 0;
    this.placeBand(this.bar);
  }

  private barAt({ from, to, t }: { from: Box; to: Box; t: number }): Box {
    const k = easeOut(t);
    return { ...to, x: snap(from.x + (to.x - from.x) * k), w: snap(from.w + (to.w - from.w) * k) };
  }

  /** The page has been turned at the mark's place. */
  turned(x: number, y: number): void {
    if (!calm()) this.spark = { x, y, t: 0 };
  }

  /** Once a frame while the talk is up; `typing` while its line is. */
  step(typing: boolean): void {
    const dt = Math.min(50, this.scene.game.loop.delta);
    const plate = typing && !calm() ? this.plateBox : null;
    if (this.inked) this.live.clear();
    this.inked = false;
    if (plate) {
      this.bead = (this.bead + dt / BEAD_MS) % 1;
      const run = this.bead / (1 - BEAD_REST);
      if (run < 1) {
        const long = Math.min(plate.w, 16);
        const at = snap(plate.x - long + (plate.w + long) * run);
        const [l, r] = [Math.max(plate.x, at), Math.min(plate.x + plate.w, at + long)];
        if (r > l) this.ink(0xffffff, soft() ? 0.5 : 0.9, l, plate.y, r - l, CELL);
      }
    } else this.bead = 0;
    if (this.bar) this.moveBand(this.bar, dt);
    if (this.spark) {
      const s = this.spark;
      s.t += dt / 200;
      if (s.t >= 1) this.spark = null;
      else {
        const far = 6 + 8 * easeOut(s.t);
        for (const [dx, dy] of [
          [-1, -1],
          [1, -1],
          [-1, 0.4],
          [1, 0.4],
        ]) {
          this.ink(GOLD_LIT, (1 - s.t) * (soft() ? 0.5 : 1), snap(s.x + dx * far) - 1, snap(s.y + dy * far) - 1, CELL, CELL);
        }
      }
    }
    if (this.live.visible !== this.inked) this.live.setVisible(this.inked);
  }

  private ink(color: number, a: number, x: number, y: number, w: number, h: number): void {
    this.inked = true;
    this.live.fillStyle(color, a).fillRect(x, y, w, h);
  }

  // the band is `left` px before its mark's x and `right` past it: run in, it
  // starts as its own fading end
  private placeBand(bar: NonNullable<typeof this.bar>): Box {
    const at = this.barAt(bar);
    this.picked.x = at.x;
    this.picked.y = at.y + at.h / 2;
    this.picked.width = Math.max(BAND_MIN, (BAND_LEFT + at.w + BAND_RIGHT) * bar.wipe) - BAND_LEFT;
    this.picked.visible = true;
    return at;
  }

  private moveBand(bar: NonNullable<typeof this.bar>, dt: number): void {
    bar.t = Math.min(1, bar.t + dt / SLIDE_MS);
    bar.wipe = Math.min(1, bar.wipe + dt / bar.ms);
    this.clock += dt;
    const { x, y, h } = this.placeBand(bar);
    // the arrow, in the first of the label's two leading spaces: a glyph is as
    // wide as it is tall
    const half = Math.floor(h / CELL / 2) - 1;
    const nudge = !calm() && this.clock % 760 > 380 ? CELL : 0;
    const left = x + snap((h - half * CELL) / 2) - CELL + nudge;
    const mid = snap(y + h / 2);
    for (let i = 0; i <= half; i++) {
      const tall = (half - i) * CELL;
      this.ink(i === 0 ? 0xfff1c2 : 0xffd166, 1, left + i * CELL, mid - tall - CELL, CELL, tall + CELL);
      this.ink(0xd99a16, 1, left + i * CELL, mid, CELL, tall + CELL);
    }
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this);
    this.band.destroy();
    this.plate.destroy();
    this.live.destroy();
  }
}
