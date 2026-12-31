import Phaser from "phaser";
import { ART_PX } from "../pixelart";
import { soft } from "./fxKit";
import { BAR_TRACK, barShare } from "./StatusHud";

// The battle's gauges as the fine art beside them is drawn: a fill in light,
// body and shade in a carved groove, all in the battle's 2px cells. The
// body, and so what a colour means, is what each bar's flat fill was; the
// light is over it and the shade under it. A loss leaves the length that
// went standing pale for a moment and then drains it, so how much a blow
// took is seen after the blow; a gain shows its whole length at once and
// fills up to it. Display only: a bar's value is its owner's, never read
// back from here.

/** A fill's light, body and shade, and the pale it leaves behind as it falls. */
export interface BarLook {
  fill: readonly [light: number, body: number, shade: number];
  ghost: number;
}
export const HP_LOOK: BarLook = { fill: [0x86efac, 0x22c55e, 0x15803d], ghost: 0xffe4e6 };
export const MP_LOOK: BarLook = { fill: [0xbfdbfe, 0x60a5fa, 0x2f6fd0], ghost: 0xe0e7ff };
// a foe's pale is warm: on its plate the grey-white under it is its gauge
export const FOE_HP_LOOK: BarLook = { fill: [0xfca5a5, 0xef4444, 0xa61b1b], ghost: 0xfde2b3 };
export const LIMIT_LOOK: BarLook = { fill: [0xfbcfe8, 0xf472b6, 0xb83280], ghost: 0xfde8f3 };
export const LIMIT_FULL_LOOK: BarLook = { fill: [0xfffbd6, 0xfde047, 0xca8a04], ghost: 0xfff7c2 };
// an ATB gauge spent goes out dark, not pale: pale is its fill
export const ATB_LOOK: BarLook = { fill: [0xffffff, 0xe2e8f0, 0x94a3b8], ghost: 0x64748b };
export const ATB_QUEUED_LOOK: BarLook = { fill: [0xfffbd6, 0xfde047, 0xca8a04], ghost: 0x8a6a1c };

// the groove: dark over the bar and left of it, light under it and right of
// it, and its bed (BAR_TRACK) in the shadow of its upper edge
const CUT_DARK = 0x04041a;
const CUT_LIGHT = 0x3d3d74;
const BED_SHADE = 0x1d1d38;
// the windows' fill, which cuts a bar into its notches
const WINDOW_COLOR = 0x0b0b2b;

// how long a loss stands pale before it drains, and the pace (a time
// constant) of the drain and of a gain filling up. Real ms: BATTLE SPEED
// hurries the fight, not its chrome.
const GHOST_HOLD_MS = 280;
const DRAIN_MS = 110;
const FILL_MS = 110;
// the fill's end lit after a change
const LIT_MS = 260;
// a full gauge's gleam (gleam()): a pass of light and the wait to the next
const GLEAM_MS = 620;
const GLEAM_EVERY_MS = 1700;
// what a gauge throws off as it fills up (flare()): its outline, going out
const FLARE_MS = 340;
const FLARE_CELLS = 3;

export interface BarOptions {
  depth: number;
  /** cut across into this many parts, by a cell between two */
  parts?: number;
  /** the carved edge a cell out from the bar; false where there is no room for it */
  edge?: boolean;
  /** a gain goes in at once: a gauge that creeps up by itself */
  live?: boolean;
}

/**
 * One gauge: `w` x `h` px from (x, y), its value set by set(). `ink` is its
 * fill, for a blink. Objects are the scene's; it listens to the scene's
 * updates only while something on it moves.
 */
export class Bar {
  readonly ink: Phaser.GameObjects.Graphics;
  private readonly groove: Phaser.GameObjects.Graphics;
  // cells across and down
  private readonly all: number;
  private readonly rows: number;
  // shares of the bar: the value, the fill drawn and the pale beyond it
  private share = 0;
  private fill = 0;
  private ghost = 0;
  private hold = 0;
  private lit = 0;
  private gleamAt: number | null = null;
  private flareAt: number | null = null;
  private fresh = true;
  private moving = false;
  private visible = true;
  private readonly soft = soft();

  constructor(
    private readonly scene: Phaser.Scene,
    readonly x: number,
    readonly y: number,
    readonly w: number,
    readonly h: number,
    private look: BarLook,
    private readonly options: BarOptions,
  ) {
    this.all = w / ART_PX;
    this.rows = h / ART_PX;
    this.groove = scene.add.graphics({ x, y }).setDepth(options.depth);
    this.ink = scene.add.graphics({ x, y }).setDepth(options.depth);
    this.ink.once(Phaser.GameObjects.Events.DESTROY, () => this.rest());
    this.carve();
  }

  /**
   * Its value now. The first is simply there, as is any with `jump` (the
   * window turned to another foe): neither was lost or won.
   */
  set(cur: number, max: number, jump = false): void {
    const share = barShare(cur, max, this.w);
    if (this.fresh || jump) {
      this.fresh = false;
      if (share === this.share && this.fill === share && this.ghost === share) return;
      this.share = this.fill = this.ghost = share;
      this.lit = 0;
      this.draw();
      return;
    }
    if (share === this.share) return;
    this.share = share;
    if (share < this.fill) {
      this.ghost = Math.max(this.ghost, this.fill);
      this.hold = this.options.live ? 0 : GHOST_HOLD_MS;
      this.fill = share;
      this.lit = 1;
    } else if (this.options.live) {
      this.fill = share;
      // (a gauge filling again over what it spent)
      this.ghost = Math.max(this.ghost, share);
    } else this.lit = 1;
    if (this.fill !== this.ghost || this.fill !== this.share || this.lit > 0) this.move();
    this.draw();
  }

  setLook(look: BarLook): this {
    if (look === this.look) return this;
    this.look = look;
    this.draw();
    return this;
  }

  setVisible(visible: boolean): this {
    if (visible === this.visible) return this;
    this.visible = visible;
    this.groove.setVisible(visible);
    this.ink.setVisible(visible);
    return this;
  }

  /** A light passing along it now and then, while `on` (a gauge full and waiting to be used). */
  gleam(on: boolean): void {
    if (on === (this.gleamAt !== null)) return;
    this.gleamAt = on && !this.soft ? 0 : null;
    if (this.gleamAt !== null) this.move();
    this.draw();
  }

  /** Its outline going out once, in its own light: it has just filled up. */
  flare(): void {
    if (this.soft) return;
    this.flareAt = 0;
    this.move();
  }

  destroy(): void {
    this.groove.destroy();
    this.ink.destroy();
  }

  private move(): void {
    if (this.moving) return;
    this.moving = true;
    this.scene.events.on(Phaser.Scenes.Events.UPDATE, this.step, this);
  }

  private rest(): void {
    if (!this.moving) return;
    this.moving = false;
    this.scene.events.off(Phaser.Scenes.Events.UPDATE, this.step, this);
  }

  private step(_time: number, delta: number): void {
    // a tab back from the background hands over seconds at once
    const dt = Math.min(50, delta);
    const cell = 1 / this.all;
    if (this.fill < this.share) {
      this.fill += (this.share - this.fill) * (1 - Math.exp(-dt / FILL_MS));
      if (this.share - this.fill < cell / 2) this.fill = this.share;
      this.ghost = Math.max(this.ghost, this.fill);
    }
    if (this.ghost > this.fill) {
      this.hold -= dt;
      if (this.hold <= 0) {
        this.ghost += (this.fill - this.ghost) * (1 - Math.exp(-dt / DRAIN_MS));
        if (this.ghost - this.fill < cell / 2) this.ghost = this.fill;
      }
    }
    if (this.fill === this.share) this.lit = Math.max(0, this.lit - dt / LIT_MS);
    if (this.gleamAt !== null) this.gleamAt = (this.gleamAt + dt) % GLEAM_EVERY_MS;
    if (this.flareAt !== null) {
      this.flareAt += dt;
      if (this.flareAt >= FLARE_MS) this.flareAt = null;
    }
    this.draw();
    if (this.fill === this.share && this.ghost === this.fill && this.lit === 0 && this.gleamAt === null && this.flareAt === null)
      this.rest();
  }

  private carve(): void {
    const { w, h } = this;
    const p = ART_PX;
    const g = this.groove;
    if (this.options.edge !== false)
      g.fillStyle(CUT_DARK).fillRect(0, -p, w, p).fillRect(-p, 0, p, h).fillStyle(CUT_LIGHT).fillRect(0, h, w, p).fillRect(w, 0, p, h);
    g.fillStyle(BAR_TRACK).fillRect(0, 0, w, h).fillStyle(BED_SHADE).fillRect(0, 0, w, p);
    this.notch(g);
  }

  // the cells between two parts, in the window's own colour, over the bed and
  // the fill alike
  private notch(g: Phaser.GameObjects.Graphics): void {
    const parts = this.options.parts ?? 1;
    const part = (this.all - (parts - 1)) / parts;
    g.fillStyle(WINDOW_COLOR);
    for (let i = 1; i < parts; i++) g.fillRect(Math.round(i * (part + 1) - 1) * ART_PX, 0, ART_PX, this.h);
  }

  // whole cells, and never at odds with the figures (barShare): any left
  // shows one, any short of full leaves one dark
  private cells(share: number): number {
    if (share <= 0) return 0;
    if (share >= 1) return this.all;
    return Math.min(this.all - 1, Math.max(1, Math.round(share * this.all)));
  }

  private draw(): void {
    const g = this.ink;
    const p = ART_PX;
    const [light, body, shade] = this.look.fill;
    const { all, h } = this;
    const fill = this.cells(this.fill);
    // the pale: what a loss took, or what a gain has still to fill
    const end = Math.max(this.cells(this.ghost), this.cells(this.share));
    g.clear();
    if (end > fill) g.fillStyle(this.look.ghost, this.ghost > this.share ? 1 : 0.55).fillRect(fill * p, 0, (end - fill) * p, h);
    if (fill > 0) {
      const w = fill * p;
      g.fillStyle(body).fillRect(0, 0, w, h);
      g.fillStyle(light).fillRect(0, 0, w, p);
      // two cells deep (a pack's plate): its light and its body, no shade
      if (this.rows > 2) g.fillStyle(shade).fillRect(0, h - p, w, p);
      // the end of it, a cell of light: where the bar stands is what is read
      if (fill > 1 && fill < all) g.fillStyle(light).fillRect(w - p, 0, p, this.rows > 2 ? h - p : h);
      if (this.lit > 0 && !this.soft) g.fillStyle(0xffffff, this.lit * 0.75).fillRect(Math.max(0, w - p * 3), 0, Math.min(w, p * 3), h);
      if (this.gleamAt !== null && this.gleamAt < GLEAM_MS) this.shine(g, fill);
    }
    this.notch(g);
    if (this.flareAt !== null) {
      const t = this.flareAt / FLARE_MS;
      // a cell out from the bar at first, FLARE_CELLS at the end
      const by = (1 + Math.floor(t * FLARE_CELLS)) * p;
      g.fillStyle(light, 1 - t)
        .fillRect(-by + p, -by, this.w + by * 2 - p * 2, p)
        .fillRect(-by + p, h + by - p, this.w + by * 2 - p * 2, p)
        .fillRect(-by, -by + p, p, h + by * 2 - p * 2)
        .fillRect(this.w + by - p, -by + p, p, h + by * 2 - p * 2);
    }
  }

  // the gleam: a slanted band of white, a cell further left each row down
  private shine(g: Phaser.GameObjects.Graphics, fill: number): void {
    const wide = 4;
    const at = Math.round(((this.gleamAt ?? 0) / GLEAM_MS) * (fill + wide + this.rows)) - wide;
    g.fillStyle(0xffffff, 0.8);
    for (let row = 0; row < this.rows; row++) {
      const from = Math.max(0, at - row);
      const to = Math.min(fill, at - row + wide);
      if (to > from) g.fillRect(from * ART_PX, row * ART_PX, (to - from) * ART_PX, ART_PX);
    }
  }
}
