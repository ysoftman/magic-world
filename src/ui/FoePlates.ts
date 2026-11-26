import type Phaser from "phaser";
import { GAME_WIDTH } from "../config";
import { ART_PX, gridOutline } from "../pixelart";
import { BAR_TRACK, barShare } from "./StatusHud";

// Where a plate goes: over the foe's head, not under its feet. Under the feet
// there is no room: the shadows end by y 466 (BattleScene stand()), and the
// ITEM and SKILL lists start at y 474 and the menu rows at 500 on the
// backdrop under the fighters, the lists open while the clock runs (Active
// ATB), so a plate there would lie across them. Over the head the column is
// clear from the foe window's outline (y 202) down: a pack's foes stand in x
// 820..1120 (AGENTS.md, the pack spec), right of the ATB window's gap (x
// 496..784), and no foe in a pack is a boss or giant (tops at 264..284).
// The highest heads in a pack (pack.ts FIELD_FOES) are the WASP's and the
// FROST MOTH's, fliers, at y 296; the lowest the SALAMANDER's at 376
// (measured in the battle, 2x art, at rest).
//
// A plate: a window as the ATB gauges' (#0b0b2b, alpha 1, its white outline a
// 2px band outside the fill, gridOutline), 72 x 20 inside, 76 x 24 with the
// band: as wide as half a 128px foe (the BAT and the FIRE IMP, the widest in
// a pack), so three foes 150px apart keep 74px between plates. In it, 4px in
// from each side, two bars 64px (32 cells) long: HP over the ATB gauge, 2px
// apart.
const PLATE_W = 72;
const PLATE_H = 20;
const PLATE_COLOR = 0x0b0b2b;
const OUTLINE = ART_PX;
const PAD = 4;
const BAR_W = PLATE_W - PAD * 2;
// HP the thicker (6px), the gauge 4px: told apart by size and place as well
// as colour. HP in the foe window's red (BattleScene statBar, 0xef4444: 3.65:1
// on the dark track, 5.09:1 on the window, over 3:1 for a graphic), the gauge
// in the ATB window's fill (AtbGauges FILL_COLOR, 11:1 on the track): red is
// the foe's HP a window away, the pale bar its gauge.
const HP_H = 6;
const BAR_GAP = 2;
const ATB_H = 4;
const HP_COLOR = 0xef4444;
const ATB_COLOR = 0xe2e8f0;
// The plate's band ends HEAD_GAP over the head's top at rest: a flier
// hovers 8px up (BattleScene FLY_BOB_PX) and a foe on the ground breathes 4,
// so the head never meets the plate.
const HEAD_GAP = 10;
// The target's mark: a gold triangle pointing down at the plate and the foe
// under it, five rows of 2px cells 20, 16, 12, 8 and 4px wide (20 x 10), in a
// 2px outline (24 x 14 all told), MARK_GAP over the plate's band. The gold is
// the READY and full-LIMIT gold (#fde047); its outline #1a1028, the outline of
// text on the art (AGENTS.md), 13.9:1 against it, so it reads on the town's
// day sky and the cave's dark alike.
const MARK_ROWS = 5;
const MARK_W = MARK_ROWS * 4;
const MARK_H = MARK_ROWS * ART_PX;
const MARK_GAP = 4;
const MARK_COLOR = 0xfde047;
const MARK_EDGE = 0x1a1028;
// It bobs up MARK_BOB_PX and back, MARK_BOB_MS each way, in whole 2px cells
// as the art is (a tween on y left it on odd pixels half the time), but not
// under the OS's reduced motion. Real ms: BATTLE SPEED hurries the fight, not
// its chrome (as the fighters' breathing and the READY blink).
const MARK_BOB_PX = 4;
const MARK_BOB_MS = 500;
// The whole stack, the bobbing mark at its peak included, stays from y 208
// down: 6px under the stat windows' outline (to 202). Over a pack's highest
// heads (296) it peaks at 240, 32px clear, so no pack foe moves it; a head
// over 264 (none in a pack) would push the stack down onto it rather than
// into the foe window.
const STACK_TOP_MIN = 208;
// Left and right: a plate's band keeps from x 808, 8px right of FIRST
// STRIKE's OFF GUARD! (x 480..800, centred at x 640, y 216..264 as it rises,
// BattleScene OPENING_WORD_Y), and 16px inside the screen's right edge. A
// foe left of x 846 has its plate (and mark) moved right to that line, still
// over the foe (half a 104..128px body).
const PLATE_LEFT_MIN = 808;
const SCREEN_MARGIN = 16;
// The fighters' depth (0): drawn in the order made, so over the foes made
// before them and under what comes after and over the foes: the status pops
// (AGAIN!, PSN, a spell's name), the effect sheets, and at depth 1 and over
// the damage numbers, the PERFECT reticle (5), the stat windows (10) and
// the menu hint (30). A pop over a plate's 20px would otherwise lose a band
// of its glyphs. Nothing on the menu rows, the lists or the message box is
// near, all of them under the foes' feet.
const DEPTH = 0;
// the OS's reduced-motion setting, as BattleScene and fx.ts read it
const reducedMotion = (): boolean => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
// a coordinate on the battle's 2px art grid
const even = (v: number): number => Math.round(v / ART_PX) * ART_PX;

/** Where a foe's plate and mark go, in screen px on the 2px grid. */
export interface PlateLayout {
  /** the plate's and the mark's centre x */
  x: number;
  /** the plate's fill top (its outline band starts 2px over it) */
  plateTop: number;
  /** the mark's top, its outline included, at rest (it bobs up from here) */
  markTop: number;
}

/**
 * Lays out the plate and the target mark over a foe whose art is centred on
 * `x` with its top opaque row at `topY` (at rest): the plate HEAD_GAP over the
 * head, the mark MARK_GAP over the plate, the stack moved down to keep from
 * STACK_TOP_MIN and right/left to keep between PLATE_LEFT_MIN and the screen's
 * edge. Pure, for checks without a scene.
 */
export function foePlateLayout(x: number, topY: number): PlateLayout {
  const half = PLATE_W / 2 + OUTLINE;
  const cx = Math.min(Math.max(even(x), PLATE_LEFT_MIN + half), GAME_WIDTH - SCREEN_MARGIN - half);
  // rounded up the screen: the plate never nears the head by the rounding
  const head = Math.floor(topY / ART_PX) * ART_PX;
  const plateTop = head - HEAD_GAP - OUTLINE - PLATE_H;
  const markTop = plateTop - OUTLINE - MARK_GAP - (MARK_H + OUTLINE * 2);
  const down = Math.max(0, STACK_TOP_MIN - (markTop - MARK_BOB_PX));
  return { x: cx, plateTop: plateTop + down, markTop: markTop + down };
}

interface Plate {
  layout: PlateLayout;
  back: Phaser.GameObjects.Rectangle;
  hpTrack: Phaser.GameObjects.Rectangle;
  hp: Phaser.GameObjects.Rectangle;
  atbTrack: Phaser.GameObjects.Rectangle;
  atb: Phaser.GameObjects.Rectangle;
  // what is drawn: each bar's share in whole cells
  hpShare: number;
  atbShare: number;
}

/**
 * A pack battle's foe plates: over each foe's head a small window with its HP
 * bar and its ATB gauge, and over the target's plate a gold mark (▼) that
 * bobs. Display only: BattleScene says where each foe stands (add), what its
 * bars show (set), which one is the target (target) and when one is gone
 * (remove). Slots are the pack's (0..2), as atb.ts foeActor numbers them. Its
 * objects are the scene's and go with its SHUTDOWN.
 */
export class FoePlates {
  private readonly plates = new Map<number, Plate>();
  private readonly mark: Phaser.GameObjects.Graphics;
  private bob?: Phaser.Tweens.Tween;
  private targetSlot: number | null = null;
  private visible = true;
  private readonly motion = !reducedMotion();

  /** makes the mark (hidden till a target is set) on `scene`; no plates yet */
  constructor(private readonly scene: Phaser.Scene) {
    this.mark = scene.add.graphics().setDepth(DEPTH).setVisible(false);
    // the outline: each gold row's band 2px wider each side and 2px taller
    // above and below, so their union rings the stepped triangle
    for (let i = 0; i < MARK_ROWS; i++) {
      const w = MARK_W - i * 4;
      this.mark.fillStyle(MARK_EDGE, 1).fillRect(-w / 2 - OUTLINE, i * ART_PX, w + OUTLINE * 2, ART_PX + OUTLINE * 2);
    }
    for (let i = 0; i < MARK_ROWS; i++) {
      const w = MARK_W - i * 4;
      this.mark.fillStyle(MARK_COLOR, 1).fillRect(-w / 2, OUTLINE + i * ART_PX, w, ART_PX);
    }
  }

  /**
   * The plate of pack slot `slot` (0..2), over the foe whose art is centred on
   * `x`, stands on `feetY` and has its top opaque row at `topY`, both at rest
   * (a flier's feet are its lowest pixel, FLY_LIFT over the ground). Made
   * over what was made before it (DEPTH): add it after the foe's sprite. Its
   * HP starts full and its gauge empty, till set(). A slot added again moves
   * its plate. The feet (`_feetY`) place nothing today: the plates go over
   * the head (see the note at the top of this file); the argument is kept so
   * a layout under the feet needs no new call.
   */
  add(slot: number, x: number, _feetY: number, topY: number): void {
    this.removePlate(slot);
    const layout = foePlateLayout(x, topY);
    const left = layout.x - PLATE_W / 2;
    const top = layout.plateTop;
    const rect = (y: number, h: number, color: number): Phaser.GameObjects.Rectangle =>
      this.scene.add
        .rectangle(left + PAD, y, BAR_W, h, color)
        .setOrigin(0, 0)
        .setDepth(DEPTH);
    const back = gridOutline(this.scene.add.rectangle(left, top, PLATE_W, PLATE_H, PLATE_COLOR).setOrigin(0, 0), 0xffffff).setDepth(DEPTH);
    const hpY = top + PAD;
    const atbY = hpY + HP_H + BAR_GAP;
    const plate: Plate = {
      layout,
      back,
      hpTrack: rect(hpY, HP_H, BAR_TRACK),
      hp: rect(hpY, HP_H, HP_COLOR),
      atbTrack: rect(atbY, ATB_H, BAR_TRACK),
      atb: rect(atbY, ATB_H, ATB_COLOR).setScale(0, 1),
      hpShare: 1,
      atbShare: 0,
    };
    this.plates.set(slot, plate);
    this.showPlate(plate);
    if (this.targetSlot === slot) this.placeMark();
  }

  /**
   * Slot `slot`'s bars: `hp` the share of HP left 0..1, `atb` its gauge 0..1
   * (full: about to act). Each in whole 2px cells as the stat windows' bars
   * (barShare: any HP left shows a cell, any short of full leaves one dark).
   * A slot with no plate is ignored.
   */
  set(slot: number, hp: number, atb: number): void {
    const plate = this.plates.get(slot);
    if (!plate) return;
    const hpShare = barShare(hp, 1, BAR_W);
    const atbShare = barShare(atb, 1, BAR_W);
    if (hpShare !== plate.hpShare) plate.hp.setScale(hpShare, 1);
    if (atbShare !== plate.atbShare) plate.atb.setScale(atbShare, 1);
    plate.hpShare = hpShare;
    plate.atbShare = atbShare;
  }

  /**
   * The gold mark over slot `slot`'s plate, the hero's target; null, or a slot
   * with no plate, hides it. It follows the plate if the slot is added again.
   */
  target(slot: number | null): void {
    if (slot === this.targetSlot) return;
    this.targetSlot = slot;
    this.placeMark();
  }

  /**
   * Takes away slot `slot`'s plate (a foe felled or fled). The mark goes with
   * it if that foe was the target, till target() names the next one.
   */
  remove(slot: number): void {
    if (!this.removePlate(slot)) return;
    if (this.targetSlot === slot) this.target(null);
  }

  /** shows or hides every plate and the mark, each as it was last set */
  setVisible(visible: boolean): void {
    this.visible = visible;
    for (const plate of this.plates.values()) this.showPlate(plate);
    this.mark.setVisible(this.markShown());
  }

  /** destroys every plate and the mark; the instance is not used again */
  destroy(): void {
    for (const slot of [...this.plates.keys()]) this.removePlate(slot);
    this.bob?.remove();
    this.bob = undefined;
    this.mark.destroy();
    this.targetSlot = null;
  }

  private removePlate(slot: number): boolean {
    const plate = this.plates.get(slot);
    if (!plate) return false;
    for (const obj of [plate.back, plate.hpTrack, plate.hp, plate.atbTrack, plate.atb]) obj.destroy();
    this.plates.delete(slot);
    return true;
  }

  private showPlate(plate: Plate): void {
    for (const obj of [plate.back, plate.hpTrack, plate.hp, plate.atbTrack, plate.atb]) obj.setVisible(this.visible);
  }

  private markShown(): boolean {
    return this.visible && this.targetSlot !== null && this.plates.has(this.targetSlot);
  }

  // Puts the mark over the target's plate with a bob of its own, made new
  // each time: a tween made once and restart()ed took 0 for a start value
  // it never read (Phaser 4.2.1 TweenData.reset, as AtbGauges' READY blink)
  private placeMark(): void {
    this.bob?.remove();
    this.bob = undefined;
    const plate = this.targetSlot === null ? undefined : this.plates.get(this.targetSlot);
    this.mark.setVisible(this.markShown());
    if (!plate) return;
    const { x, markTop } = plate.layout;
    this.mark.setPosition(x, markTop);
    if (!this.motion) return;
    this.bob = this.scene.tweens.addCounter({
      from: 0,
      to: MARK_BOB_PX,
      duration: MARK_BOB_MS,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
      onUpdate: (tween) => this.mark.setY(markTop - even(tween.getValue() ?? 0)),
    });
  }
}
