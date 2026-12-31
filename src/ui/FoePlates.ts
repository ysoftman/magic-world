import type Phaser from "phaser";
import { GAME_WIDTH } from "../config";
import { ART_PX, gridOutline, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { FRAME_LINE } from "./panelFrame";
import { BAR_TRACK, barShare } from "./StatusHud";

// Where a plate goes: over the foe's head, not under its feet. Under the feet
// there is no room: the shadows end by y 466 (BattleScene stand()), and the
// ITEM and SKILL lists start at y 474 and the menu rows at 500 on the
// backdrop under the fighters, the lists open while the clock runs (Active
// ATB), so a plate there would lie across them. Over the head the column is
// clear from the foe window's outline (y 202) down: a pack's foes stand in x
// 720..1152 (BattleScene FOE_XS), under the stat windows and the ATB
// window between them (to y 202), and no foe in a pack is a boss or giant
// (tops at 264..284).
// The highest heads in a pack (pack.ts FIELD_FOES) are the WASP's and the
// FROST MOTH's, fliers, at y 296, as high in either row of a pack of four
// or five (BattleScene BACK_ROW_LIFT and FRONT_ROW_DROP move only those on
// the ground, 16px up and 8 down); the lowest the SLIME's and the MAGMA
// SLIME's at 364, 372 in a front row (read off their textures' opaque rows
// as BattleScene footingOf does, 2x art, at rest).
//
// A plate: a window as the ATB gauges' (#0b0b2b, alpha 1, its white outline a
// 2px band outside the fill, gridOutline), 72 x 20 inside, 76 x 24 with the
// band: as wide as half a 128px foe (the BAT and the FIRE IMP, the widest in
// a pack), so three foes 190px apart keep 114px between plates, four 140px
// apart 64px and five 108px apart 32px (BattleScene FOE_XS), the back row's
// a step higher besides. In it, 4px in from each side, two bars 64px (32
// cells) long: HP over the ATB gauge, 2px apart.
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
// A foe's tag (tag(): "CHG" while it winds up a big blow), so a pack's foe
// that is not the target, and so not in the foe window, still shows it. In
// the foe window's CHG orange (#f97316), on a chip of its own: a little
// window as the plate is (#0b0b2b, white band), TAG_GAP over the plate, the
// mark moving up over the chip when the target has one. A chip, not outlined
// letters on the art: the tag pulses as the window's CHG does, and only over
// an opaque ground can its dim end be measured. 6.83:1 at full; at alpha a
// it blends to a x #f97316 + (1 - a) x #0b0b2b, 4.5:1 from a 0.784, so it
// pulses to 0.82 (209/255, 4.84:1), its luminance 0.33 to 0.22. (The window's
// own CHG pulses to 0.35, 1.74:1; left as it is.) At the window's pace, 320ms
// each way, real ms; still under the OS's reduced motion.
// retroStyle(4), not the window's 5: new lines are 4 or 6 (AGENTS.md: an odd
// size puts the glyphs' pixels on half pixels), and at 16px a glyph the most
// letters (TAG_MAX) make 64px, a chip 72 inside and 76 with its band, the
// plate's own width, so two chips are never nearer than their plates. 4px
// each side of the glyph cells and over them, 2 under: a cell's last row and
// column are blank, so the ink has 4px over and under it, 4 left and 6
// right (measured). 22px tall inside, 26 with the band.
const TAG_MAX = 4;
const TAG_GLYPH = 16;
const TAG_PAD_X = 4;
const TAG_PAD_TOP = 4;
const TAG_H = TAG_GLYPH + TAG_PAD_TOP + 2;
const TAG_GAP = 4;
const TAG_COLOR = "#f97316";
const TAG_BLINK_ALPHA = 0.82;
const TAG_BLINK_MS = 320;
// The whole stack, a tag's chip and the mark bobbing over it at its peak
// included, stays from y 208 down: 6px under the stat windows' outline (to
// 202). Over a pack's highest heads (296) it peaks at 210, so no pack foe
// moves it; a head higher than y 294 (none in a pack) would push the stack
// down onto it rather than into the foe window. The chip's room is kept with
// no tag up, so a plate never moves as a tag comes and goes.
const STACK_TOP_MIN = 208;
// Left and right: a plate's band keeps from x 680, 4px right of PARRY! (x
// 484..676, BattleScene timedNote, from y 326 up to 234 as it rises, over a
// flier's plate's 262..288), and 16px inside the screen's right edge. A foe
// left of x 718 would have its plate (and mark) moved right to that line;
// none stands there (the leftmost at 720, FOE_XS). It was x 808, right of
// FIRST STRIKE's OFF GUARD! (x 480..800, y 214..264, OPENING_WORD_Y), which
// kept five foes to x 848..1208; the plates are hidden while that word is
// up instead (BattleScene runBattle).
const PLATE_LEFT_MIN = 680;
const SCREEN_MARGIN = 16;
// The fighters' depth (0): drawn in the order made, so over the foes made
// before them and under what comes after and over the foes: the status pops
// (AGAIN!, PSN, a spell's name), the effect sheets, and at depth 1 and over
// the damage numbers, the PERFECT reticle (5), the stat windows (10) and
// the menu hint (30). A pop over a plate's 20px would otherwise lose a band
// of its glyphs (the damage numbers and a pop set over a plate keep under it
// now: bottomOver). Nothing on the menu rows, the lists or the message box is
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
  /** a tag chip's fill top (tag()), its band 2px over it */
  tagTop: number;
  /** the mark's top, its outline included, at rest (it bobs up from here) */
  markTop: number;
  /** the mark's top at rest over a tag's chip, when the target has a tag */
  markTagTop: number;
}

/**
 * Lays out the plate, a tag's chip and the target mark over a foe whose art
 * is centred on `x` with its top opaque row at `topY` (at rest): the plate
 * HEAD_GAP over the head, the chip TAG_GAP over the plate, the mark MARK_GAP
 * over the plate or the chip, the stack moved down to keep from STACK_TOP_MIN
 * and right/left to keep between PLATE_LEFT_MIN and the screen's edge. Pure,
 * for checks without a scene.
 */
export function foePlateLayout(x: number, topY: number): PlateLayout {
  const half = PLATE_W / 2 + OUTLINE;
  const cx = Math.min(Math.max(even(x), PLATE_LEFT_MIN + half), GAME_WIDTH - SCREEN_MARGIN - half);
  // rounded up the screen: the plate never nears the head by the rounding
  const head = Math.floor(topY / ART_PX) * ART_PX;
  const plateTop = head - HEAD_GAP - OUTLINE - PLATE_H;
  const tagTop = plateTop - OUTLINE - TAG_GAP - OUTLINE - TAG_H;
  const markOver = (top: number): number => top - OUTLINE - MARK_GAP - (MARK_H + OUTLINE * 2);
  const markTagTop = markOver(tagTop);
  const down = Math.max(0, STACK_TOP_MIN - (markTagTop - MARK_BOB_PX));
  return { x: cx, plateTop: plateTop + down, tagTop: tagTop + down, markTop: markOver(plateTop) + down, markTagTop: markTagTop + down };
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
  // the tag shown (null: none), and its chip and letters while it is
  tagLabel: string | null;
  chip?: Phaser.GameObjects.Rectangle;
  tagText?: PixelText;
}

/**
 * A pack battle's foe plates: over each foe's head a small window with its HP
 * bar and its ATB gauge, a short tag on a chip over it while there is one
 * (CHG), and over the target's a gold mark (▼) that bobs. Display only:
 * BattleScene says where each foe stands (add), what its bars show (set),
 * what its tag says (tag), which one is the target (target) and when one is
 * gone (remove). Slots are the pack's (0..4), as atb.ts foeActor numbers
 * them. Its objects are the scene's and go with its SHUTDOWN.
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
   * The plate of pack slot `slot` (0..4), over the foe whose art is centred on
   * `x`, stands on `feetY` and has its top opaque row at `topY`, both at rest
   * (a flier's feet are its lowest pixel, FLY_LIFT over the ground). Made
   * over what was made before it (DEPTH): add it after the foe's sprite. Its
   * HP starts full and its gauge empty, till set(). A slot added again moves
   * its plate, its tag with it. The feet (`_feetY`) place nothing today: the
   * plates go over the head (see the note at the top of this file); the
   * argument is kept so a layout under the feet needs no new call.
   */
  add(slot: number, x: number, _feetY: number, topY: number): void {
    const label = this.plates.get(slot)?.tagLabel ?? null;
    this.removePlate(slot);
    const layout = foePlateLayout(x, topY);
    const left = layout.x - PLATE_W / 2;
    const top = layout.plateTop;
    const rect = (y: number, h: number, color: number): Phaser.GameObjects.Rectangle =>
      this.scene.add
        .rectangle(left + PAD, y, BAR_W, h, color)
        .setOrigin(0, 0)
        .setDepth(DEPTH);
    const back = gridOutline(this.scene.add.rectangle(left, top, PLATE_W, PLATE_H, PLATE_COLOR).setOrigin(0, 0), FRAME_LINE).setDepth(
      DEPTH,
    );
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
      tagLabel: null,
    };
    this.plates.set(slot, plate);
    this.showPlate(plate);
    if (label) this.makeTag(plate, label);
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
   * A short tag on slot `slot`'s plate, on a chip over it: `label`, its first
   * TAG_MAX letters ("CHG" while the foe winds up a big blow), pulsing as the
   * foe window's CHG does (still under the OS's reduced motion); null or ""
   * takes it away. The same label again changes nothing. If the foe is the
   * target, the mark moves up over the chip and back down when it goes. A slot
   * with no plate is ignored.
   */
  tag(slot: number, label: string | null): void {
    const plate = this.plates.get(slot);
    if (!plate) return;
    const text = label ? label.slice(0, TAG_MAX) : null;
    if (text === plate.tagLabel) return;
    this.dropTag(plate);
    if (text) this.makeTag(plate, text);
    if (this.targetSlot === slot) this.placeMark();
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
   * The lowest edge (the outline band's) of the plates shown over any of x
   * `left`..`right` whose top (the band's) is over y `below`, null over none.
   * The tag's chip and the mark are over the plate and no wider, so nothing of
   * the stack is under this. A damage number there keeps under it (BattleScene
   * popupTop): popped over the head 40px right of the foe's middle, it lay
   * across the plate's bars and right beside the target's mark, which read as
   * a minus ("-18" for 18, QA 2026-11-28).
   */
  bottomOver(left: number, right: number, below = Number.POSITIVE_INFINITY): number | null {
    if (!this.visible) return null;
    const half = PLATE_W / 2 + OUTLINE;
    let bottom: number | null = null;
    for (const { layout } of this.plates.values()) {
      if (layout.x + half <= left || layout.x - half >= right || layout.plateTop - OUTLINE >= below) continue;
      const edge = layout.plateTop + PLATE_H + OUTLINE;
      bottom = bottom === null ? edge : Math.max(bottom, edge);
    }
    return bottom;
  }

  /**
   * Takes away slot `slot`'s plate and its tag (a foe felled or fled). The
   * mark goes with it if that foe was the target, till target() names the
   * next one.
   */
  remove(slot: number): void {
    if (!this.removePlate(slot)) return;
    if (this.targetSlot === slot) this.target(null);
  }

  /** shows or hides every plate, tag and the mark, each as it was last set */
  setVisible(visible: boolean): void {
    this.visible = visible;
    for (const plate of this.plates.values()) this.showPlate(plate);
    this.mark.setVisible(this.markShown());
  }

  /** destroys every plate, tag and the mark; the instance is not used again */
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
    this.dropTag(plate);
    for (const obj of [plate.back, plate.hpTrack, plate.hp, plate.atbTrack, plate.atb]) obj.destroy();
    this.plates.delete(slot);
    return true;
  }

  private showPlate(plate: Plate): void {
    for (const obj of [plate.back, plate.hpTrack, plate.hp, plate.atbTrack, plate.atb, plate.chip, plate.tagText])
      obj?.setVisible(this.visible);
  }

  // The tag's chip (as wide as its letters, 4px each side) and its letters,
  // made over the plate when the tag comes up (the letters after the chip,
  // over it), with a pulse of their own, made new each time as READY's is
  private makeTag(plate: Plate, text: string): void {
    const { x, tagTop } = plate.layout;
    const w = text.length * TAG_GLYPH + TAG_PAD_X * 2;
    plate.chip = gridOutline(this.scene.add.rectangle(x - w / 2, tagTop, w, TAG_H, PLATE_COLOR).setOrigin(0, 0), FRAME_LINE).setDepth(
      DEPTH,
    );
    plate.tagText = this.scene.add
      .pixelText(x, tagTop + TAG_PAD_TOP, text, retroStyle(4, TAG_COLOR))
      .setOrigin(0.5, 0)
      .setDepth(DEPTH);
    plate.tagLabel = text;
    if (this.motion) {
      this.scene.tweens.add({ targets: plate.tagText, alpha: TAG_BLINK_ALPHA, duration: TAG_BLINK_MS, yoyo: true, repeat: -1 });
    }
    this.showPlate(plate);
  }

  private dropTag(plate: Plate): void {
    if (plate.tagText) this.scene.tweens.killTweensOf(plate.tagText);
    plate.tagText?.destroy();
    plate.chip?.destroy();
    plate.tagText = undefined;
    plate.chip = undefined;
    plate.tagLabel = null;
  }

  private markShown(): boolean {
    return this.visible && this.targetSlot !== null && this.plates.has(this.targetSlot);
  }

  // Puts the mark over the target's plate, or over its tag's chip while it
  // has one, with a bob of its own, made new each time: a tween made once and
  // restart()ed took 0 for a start value it never read (Phaser 4.2.1
  // TweenData.reset, as AtbGauges' READY blink)
  private placeMark(): void {
    this.bob?.remove();
    this.bob = undefined;
    const plate = this.targetSlot === null ? undefined : this.plates.get(this.targetSlot);
    this.mark.setVisible(this.markShown());
    if (!plate) return;
    const x = plate.layout.x;
    const markTop = plate.tagLabel ? plate.layout.markTagTop : plate.layout.markTop;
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
