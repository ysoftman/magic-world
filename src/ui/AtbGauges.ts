import type Phaser from "phaser";
import type { AtbActor } from "../atb";
import { GAME_WIDTH } from "../config";
import { retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { plateFrame } from "./panelFrame";
import { BAR_TRACK, barShare } from "./StatusHud";

// The ATB gauges' window sits in the gap between the two stat windows (x
// 496..784), the one stretch of the top that is not a window: the hero's is
// full from its name (y 40) to STREAK (to 194) and a 12-glyph name at size 7
// runs to x 400, the foe's rows reach COMBO (168) and its tags x 1232. The gap
// holds the NIGHT note at its tallest (three outlined lines, y 36..116) or the
// ARENA / PRACTICE / ABYSS label (64..92), and under them nothing: the damage
// numbers, the status pops and AMBUSH! keep their tops at y 216 or lower
// (BattleScene POPUP_TOP). So the window ends where the stat windows do (200)
// and grows up from there, 124 at its tallest (its outline from 122, 6px
// under the NIGHT note). It is 256px wide, x 512..768, 16px off either stat
// window (gridOutline moves each outline out a px: 12px between). A window, not bare
// outlined lines as the note's: three bars on the backdrop's sky would be lit
// one way in the town's day and another on the snow's night; on the window's
// #0b0b2b every colour here is measured.
const PANEL_W = 256;
const PANEL_X = GAME_WIDTH / 2 - PANEL_W / 2;
const PANEL_BOTTOM = 200;
// Rows of retroStyle(4) (16px glyphs) 22px apart, 6px between them as in the
// stat windows, 8px inside the window's top and bottom: with a companion
// three rows, y 132 / 154 / 176 in a window from y 124; without one two, y
// 154 / 176 from 146. Bottom-up, so the foe's row stays at 176 either way.
const PAD_Y = 8;
const ROW_H = 16;
const ROW_PITCH = 22;
// A row: its label 20px inside the window (AGENTS.md), x 532, "HERO" and
// "ALLY" 4 x 16 = 64px to 596 ("FOE" 48), then the bar 12px on, x 608..748,
// which ends 20px inside the window's right edge too. The bar is the stat
// windows' (STAT_BAR_H 8, BAR_TRACK, 2px cells through barShare), 4px under
// its label's top, level with the glyphs' middle as the LIMIT bar is.
const LABEL_X = PANEL_X + 20;
const BAR_X = LABEL_X + 64 + 12;
const BAR_W = 140;
const BAR_H = 8;
const BAR_DY = 4;
/**
 * The window's rows: the hero, the companion and one FOE row. In a pack the
 * FOE row is the hero's target (BattleScene passes that foe's share as
 * "foe"); the pack's other gauges are on their plates (FoePlates), not here.
 */
export type GaugeRow = Extract<AtbActor, "hero" | "companion" | "foe">;

// Who each row is, coloured as the stat windows name them: the hero's name
// (#ffd166, 13.3:1 on the window), the foe's (#ff5555, 6.1:1), and a
// friendly green for the companion, which has no window (#86efac, 13.6:1).
const LABELS: Record<GaugeRow, readonly [string, string]> = {
  hero: ["HERO", "#ffd166"],
  companion: ["ALLY", "#86efac"],
  foe: ["FOE", "#ff5555"],
};
// One fill for all three, light on the dark track (11:1): green, blue, red
// and pink already mean HP, MP, the foe's HP and LIMIT a window away. The
// HERO bar's gold is a queued pick's (RESERVED_COLOR).
const FILL_COLOR = 0xe2e8f0;
// A full gauge waiting to act shows READY in the bar's place, in the full
// LIMIT gauge's gold (BattleScene LIMIT_FULL_COLOR, 14.5:1 on the window), x
// 608..688 (5 x 16). In place, not beside: label, bar and an 80px READY with
// 12px gaps would leave the bar 48px of the 216 between the window's 20px
// margins, and a full bar says nothing READY does not. It blinks at the full
// LIMIT gauge's pace, but not under the OS's reduced motion, and its dim end
// stays readable: over the opaque #0b0b2b the gold at alpha a blends to
// a x #fde047 + (1 - a) x #0b0b2b, 4.5:1 from a 0.525. At LIMIT's 0.45 it was
// 3.6:1; at 0.55 (140/255 in 8 bits) 4.86:1, its luminance still falling from
// 0.75 to 0.22, a blink as plain as LIMIT's.
const READY_COLOR = "#fde047";
const BLINK_ALPHA = 0.55;
const BLINK_MS = 420;
// A pick queued for the hero's READY (BattleScene reserve): the HERO bar
// filled in READY's gold, the bar still showing how far it is (READY's
// gold on BAR_TRACK, 10.4:1, near the plain fill's 11.1:1): the gold
// says what goes when it is full, as the gold button and line under the
// menu name it.
const RESERVED_COLOR = 0xfde047;
// the stat windows' depth (BattleScene STAT_DEPTH): over the effect sheets
// (0) and the damage numbers (1), under the menu hint (30)
const DEPTH = 10;
// the OS's reduced-motion setting, as BattleScene and fx.ts read it
const reducedMotion = (): boolean => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

interface Row {
  label: PixelText;
  track: Phaser.GameObjects.Rectangle;
  bar: Phaser.GameObjects.Rectangle;
  ready: PixelText;
  // what is drawn: the bar's share in whole cells, and READY or the bar
  share: number;
  isReady: boolean;
}

/**
 * The battle's ATB gauges: a small window between the two stat windows with
 * a row for the hero, the companion (when there is one) and the foe, each a
 * label and a bar that fills 0..1, or READY while its gauge is full and its
 * owner waits to act. Its objects are the scene's and go with its SHUTDOWN.
 */
export class AtbGauges {
  private readonly panel: Phaser.GameObjects.Rectangle;
  private readonly rows: Partial<Record<GaugeRow, Row>> = {};
  private visible = true;
  private readonly motion = !reducedMotion();

  /** builds the gauges on `scene`; `companion` false: no companion gauge */
  constructor(
    private readonly scene: Phaser.Scene,
    companion: boolean,
  ) {
    const actors: GaugeRow[] = companion ? ["hero", "companion", "foe"] : ["hero", "foe"];
    const h = PAD_Y * 2 + ROW_H + ROW_PITCH * (actors.length - 1);
    const top = PANEL_BOTTOM - h;
    this.panel = plateFrame(scene.add.rectangle(PANEL_X, top, PANEL_W, h, 0x0b0b2b).setOrigin(0, 0)).setDepth(DEPTH);
    actors.forEach((actor, i) => {
      const y = top + PAD_Y + i * ROW_PITCH;
      const [name, color] = LABELS[actor];
      this.rows[actor] = {
        label: scene.add.pixelText(LABEL_X, y, name, retroStyle(4, color)).setDepth(DEPTH),
        track: scene.add
          .rectangle(BAR_X, y + BAR_DY, BAR_W, BAR_H, BAR_TRACK)
          .setOrigin(0, 0)
          .setDepth(DEPTH),
        bar: scene.add
          .rectangle(BAR_X, y + BAR_DY, BAR_W, BAR_H, FILL_COLOR)
          .setOrigin(0, 0)
          .setScale(0, 1)
          .setDepth(DEPTH),
        ready: scene.add.pixelText(BAR_X, y, "READY", retroStyle(4, READY_COLOR)).setDepth(DEPTH).setVisible(false),
        share: 0,
        isReady: false,
      };
    });
  }

  /** share 0..1; ready: full and waiting to act (the hero's menu is up) */
  set(actor: GaugeRow, share: number, ready: boolean): void {
    const row = this.rows[actor];
    if (!row) return;
    const snapped = barShare(share, 1, BAR_W);
    if (snapped === row.share && ready === row.isReady) return;
    if (snapped !== row.share) row.bar.setScale(snapped, 1);
    if (ready !== row.isReady) {
      // READY comes up at full alpha with a blink of its own, made new each
      // time: a tween made paused and never played has no start value yet,
      // and restart() wrote that 0 to the alpha and blinked 0..0.45 from it
      // (Phaser 4.2.1 TweenData.reset)
      this.scene.tweens.killTweensOf(row.ready);
      row.ready.setAlpha(1);
      if (ready && this.motion) {
        this.scene.tweens.add({ targets: row.ready, alpha: BLINK_ALPHA, duration: BLINK_MS, yoyo: true, repeat: -1 });
      }
    }
    row.share = snapped;
    row.isReady = ready;
    this.show(row);
  }

  /** the HERO bar in gold while a pick is queued for its READY, else its own fill */
  setReserved(reserved: boolean): void {
    this.rows.hero?.bar.setFillStyle(reserved ? RESERVED_COLOR : FILL_COLOR);
  }

  /** shows or hides the whole window, each row as its last set() left it */
  setVisible(visible: boolean): void {
    this.visible = visible;
    this.panel.setVisible(visible);
    for (const row of Object.values(this.rows)) this.show(row);
  }

  private show(row: Row): void {
    row.label.setVisible(this.visible);
    row.track.setVisible(this.visible && !row.isReady);
    row.bar.setVisible(this.visible && !row.isReady);
    row.ready.setVisible(this.visible && row.isReady);
  }
}
