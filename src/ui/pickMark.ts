import type Phaser from "phaser";
import { ART_PX } from "../pixelart";
import { calm, soft } from "./fxKit";
import { PICK_FILL } from "./panelFrame";

// What marks the picked cell of the battle's lists and the menu's queued
// button: a dark plate with a gold rim under the words, which are on the
// backdrop. A ">" 24px left of a word was the whole of the lists' mark, and
// the queued button's letters turning from white to gold the menu's.
// Display only: BattleScene says which words (at), and when one is taken or
// refused (burst).

/** the lists' is their ">"'s gold (the panels' paler line went grey as it breathed), a queued pick's the READY's, a refusal's red */
const CURSOR_RIM = 0xffd166;
export const QUEUED_RIM = 0xfde047;
export const REFUSED_RIM = 0xff5555;

// The plate is the panels' picked row (pickBand), lighter at its head and
// darker at its foot, in a dark cell that parts it from the backdrop. It
// covers: DIM_TEXT, a skill out of MP, is measured on PICK_FILL.
const EDGE = 0x0b0b2b;
const PLATE_HEAD = 0x2e2e78;
const PLATE_FOOT = 0x070738;
// The rim is a cell, a dark cell round it. Up and down it is RIM_Y off the
// middle of the words' ink, INK_UP over the text's own (a glyph's last row is
// empty): with the rows of the SKILL list 32px apart the dark cell ends where
// the next row's outline starts.
const RIM_Y = 16;
const INK_UP = 2;
const PAD_X = 8;

// the plate's slide to the next cell, its opening, the rim's breath
const SLIDE_MS = 90;
const OPEN_MS = 110;
const BREATH_MS = 760;
const BREATH_ALPHA = 0.7;
// a pick's rim going out from its words
const BURST_MS = 260;
const BURST_PX = 12;

/** The words marked: from x `left` to `right`, their middle row at `y`. */
export interface MarkSpan {
  left: number;
  right: number;
  y: number;
}

const snap = (v: number): number => Math.round(v / ART_PX) * ART_PX;

/** Made before the words it goes under. Its objects and tweens are the scene's. */
export class PickMark {
  private readonly plate: Phaser.GameObjects.Graphics;
  private readonly rim: Phaser.GameObjects.Graphics;
  private span: MarkSpan | null = null;
  private slide?: Phaser.Tweens.Tween;
  private color = CURSOR_RIM;

  constructor(private readonly scene: Phaser.Scene) {
    this.plate = scene.add.graphics().setVisible(false);
    this.rim = scene.add.graphics().setVisible(false);
    if (!calm())
      scene.tweens.add({ targets: this.rim, alpha: BREATH_ALPHA, duration: BREATH_MS, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  /**
   * Under the words at `to`: slid there from a row over or under it, opened
   * there if it was away or in another column (slid across, it lay over half
   * a word for two frames).
   */
  at(to: MarkSpan, color = CURSOR_RIM): void {
    const was = this.span;
    const from = was && was.left < to.right && to.left < was.right ? was : null;
    if (was && was.left === to.left && was.right === to.right && was.y === to.y && color === this.color) return;
    this.slide?.remove();
    this.slide = undefined;
    const start = from ?? { left: to.left + (to.right - to.left) * 0.3, right: to.right - (to.right - to.left) * 0.3, y: to.y };
    this.color = color;
    this.span = to;
    this.plate.setVisible(true);
    this.rim.setVisible(true);
    if (calm()) {
      this.draw(to);
      return;
    }
    this.draw(start);
    const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
    this.slide = this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: from ? SLIDE_MS : OPEN_MS,
      ease: "Quad.easeOut",
      onUpdate: (tween) => {
        const t = tween.getValue() ?? 1;
        this.draw({ left: mix(start.left, to.left, t), right: mix(start.right, to.right, t), y: mix(start.y, to.y, t) });
      },
      onComplete: () => this.draw(to),
    });
  }

  hide(): void {
    this.slide?.remove();
    this.slide = undefined;
    this.span = null;
    this.plate.setVisible(false);
    this.rim.setVisible(false);
  }

  /** The rim going out once from the words at `span`: taken, or in `color` REFUSED_RIM, refused. */
  burst(span: MarkSpan, color = QUEUED_RIM): void {
    if (soft()) return;
    const g = this.scene.add.graphics();
    // over the plate and under the words, as the rim is
    this.scene.children.moveAbove(g, this.rim);
    this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: BURST_MS,
      ease: "Quad.easeOut",
      onUpdate: (tween) => {
        const t = tween.getValue() ?? 1;
        g.clear();
        this.ring(g, span, snap(BURST_PX * t), color, 1 - t);
        this.ring(g, span, snap(BURST_PX * t * 0.5), color, (1 - t) * 0.6);
      },
      onComplete: () => g.destroy(),
    });
  }

  private draw(span: MarkSpan): void {
    const p = ART_PX;
    const [left, right, y] = [snap(span.left - PAD_X), snap(span.right + PAD_X), snap(span.y - INK_UP)];
    const [w, top, h] = [right - left, y - RIM_Y, RIM_Y * 2];
    const g = this.plate.clear();
    // the dark round the rim, its corners cut
    g.fillStyle(EDGE, 0.94)
      .fillRect(left, top - p, w, p)
      .fillRect(left, top + h, w, p)
      .fillRect(left - p, top, p, h)
      .fillRect(right, top, p, h)
      .fillRect(left, top, w, h)
      .fillStyle(PICK_FILL)
      .fillRect(left + p, top + p, w - p * 2, h - p * 2)
      .fillStyle(PLATE_HEAD)
      .fillRect(left + p, top + p, w - p * 2, p)
      .fillStyle(PLATE_FOOT)
      .fillRect(left + p, top + h - p * 3, w - p * 2, p * 2);
    this.rim.clear();
    this.ring(this.rim, span, 0, this.color, 1);
  }

  // the rim round the words, `out` px further out than its place; its corner
  // cells are left out, as the plate's are
  private ring(g: Phaser.GameObjects.Graphics, span: MarkSpan, out: number, color: number, alpha: number): void {
    const p = ART_PX;
    const [left, right] = [snap(span.left - PAD_X) - out, snap(span.right + PAD_X) + out];
    const mid = snap(span.y - INK_UP);
    const [top, foot] = [mid - RIM_Y - out, mid + RIM_Y + out];
    g.fillStyle(color, alpha)
      .fillRect(left + p, top, right - left - p * 2, p)
      .fillRect(left + p, foot - p, right - left - p * 2, p)
      .fillRect(left, top + p, p, foot - top - p * 2)
      .fillRect(right - p, top + p, p, foot - top - p * 2);
  }
}
