import Phaser from "phaser";
import { earnedCount, lookNeeds, lookUnlocked } from "../achievements";
import { sheetLookPicture } from "../art/hero";
import { Sfx } from "../audio";
import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { keyLetter } from "../keyLetter";
import { DIM_TEXT, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { HERO_LOOKS } from "../scenes/BootScene";
import { bindKeyHint, keyHint } from "./Gamepad";
import { addMark } from "./markArt";
import { PICK_FILL, panelFrame, pickFrame } from "./panelFrame";

// Sized off Press Start 2P (chars x size x 4px). Eight looks in two rows of
// four: 144px frames 170px apart span x 313..967 inside the 760px panel (x
// 260..1020), 53px clear of each side, and clear of the touch d-pad (x<=258)
// and Z (x>=1076) that stay up over the picker; a name at retroStyle(5) is at
// most 140px ("CRIMSON"). The title "CHOOSE YOUR LOOK" at retroStyle(8) is
// 512px; the detail line under the rows, "EARN 38 ACHIEVEMENTS TO UNLOCK
// (12/38)" at its longest, 38 glyphs at retroStyle(4) = 608px (x 336..944);
// the touch hint 512px. Rows: title 152, frames 184..324 and 364..504, names
// 340 and 520, detail 550, hint 580, the panel 112..608 (below the HUD band).
const PANEL_W = 760;
const PANEL_H = 496;
const PANEL_TOP = 112;
const COLS = 4;
const SPACING = 170;
const ROW_GAP = 180;
const FRAME_W = 144;
const FRAME_H = 140;
const FRAME_Y = PANEL_TOP + 142;
const NAME_DY = 86;
// The sprite sheet's hero (art/hero.ts sheetLookPicture), where it loaded:
// in a 120x124 box on the frame's middle, 8px inside its top and bottom,
// made the first time the picker opens (the grid's hero-look-<i>@hd else).
const PICTURE_W = 120;
const PICTURE_H = 124;
// a locked look's medal and count (32px a glyph), side by side: x -51..51 of
// its middle. The number alone did not say what it counted.
const NEED_DX = 19;
const MEDAL_DX = -33;
const NEED_DY = -6;
const DETAIL_Y = PANEL_TOP + 438;
const PICKED = "#ffd166";
// a look still to earn: its hero as a flat shape, the count it opens at on it
const SILHOUETTE = 0x44446f;
const HINT = (): string => keyHint("HJKL: MOVE   Z: OK   ESC: BACK", "TAP A HERO  -  TAP OUTSIDE: BACK");

const lookX = (i: number): number => GAME_WIDTH / 2 + ((i % COLS) - (COLS - 1) / 2) * SPACING;
const lookY = (i: number): number => FRAME_Y + Math.floor(i / COLS) * ROW_GAP;

// The hero's look, chosen at NEW GAME (TitleScene) and at HOME (TownScene):
// one idle frame per look, LEFT/RIGHT (or H/L) and UP/DOWN (J/K) to move,
// 1-8 to jump, Z/ENTER/SPACE to take it, ESC to back out; on touch a tap on
// a hero takes it and a tap outside the panel backs out. The last four looks
// open with achievements (achievements.ts LOOK_MILESTONES): a locked one shows
// as a silhouette with its count, can be moved to (the line under the rows
// says what it takes) but not taken. Input is queued and acted on in
// update(), like the other panels, so the Z that confirms is spent here and
// can't also reach the scene's own Z (TownScene's HOME rest).
export class LookPicker {
  private root: Phaser.GameObjects.Container;
  private frames: Phaser.GameObjects.Rectangle[] = [];
  private heroes: Phaser.GameObjects.Image[] = [];
  private names: PixelText[] = [];
  private needs: PixelText[] = [];
  // a locked look's medal and padlock
  private locks: Phaser.GameObjects.Image[][] = [];
  private detail: PixelText;
  private active = false;
  private index = 0;
  private done: (look: number | null) => void = () => {};
  private step = 0;
  private jump: number | null = null;
  private confirmQueued = false;
  private cancelQueued = false;
  // the key that opened the picker (ENTER/Z on the title, which also start a
  // game) is still being dispatched when open() runs; anything older is ignored
  private openedAt = 0;
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    // swallows taps meant for whatever is under the panel; a tap on it backs out
    const dim = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.5).setInteractive();
    dim.on("pointerdown", () => {
      this.cancelQueued = true;
    });
    const panel = panelFrame(scene.add.rectangle(GAME_WIDTH / 2, PANEL_TOP + PANEL_H / 2, PANEL_W, PANEL_H, 0x0b0b2b, 1)).setInteractive();
    this.detail = scene.add.pixelText(GAME_WIDTH / 2, DETAIL_Y, "", retroStyle(4, PICKED)).setOrigin(0.5);
    const children: Array<Phaser.GameObjects.Rectangle | PixelText | Phaser.GameObjects.Image> = [
      dim,
      panel,
      scene.add.pixelText(GAME_WIDTH / 2, PANEL_TOP + 40, "CHOOSE YOUR LOOK", retroStyle(8, PICKED)).setOrigin(0.5),
      this.detail,
      bindKeyHint(scene.add.pixelText(GAME_WIDTH / 2, PANEL_TOP + PANEL_H - 28, "", retroStyle(4, "#8ecbff")), HINT).setOrigin(0.5),
    ];
    HERO_LOOKS.forEach((look, i) => {
      const frame = scene.add.rectangle(lookX(i), lookY(i), FRAME_W, FRAME_H, 0x000000, 0).setInteractive({ useHandCursor: true });
      frame.on("pointerdown", () => {
        this.jump = i;
        this.confirmQueued = true;
      });
      // the look at twice the cells (art/hero.ts drawLookPreviews) at 2x: its
      // cells 2px as the battle's hero, its middle on an even x (lookX is
      // odd) so they sit on the screen's 2px grid
      const hero = scene.add.image(Math.floor(lookX(i) / 2) * 2, lookY(i) - 2, `hero-look-${i}@hd`).setScale(2);
      const name = scene.add.pixelText(lookX(i), lookY(i) + NAME_DY, look.name, retroStyle(5, "#f5f5f5")).setOrigin(0.5);
      const need = scene.add
        .pixelText(lookX(i) + NEED_DX, lookY(i) + NEED_DY, String(lookNeeds(i)), retroStyle(8, PICKED))
        .setStroke("#0b0b2b", 4)
        .setOrigin(0.5);
      this.frames.push(frame);
      this.heroes.push(hero);
      this.names.push(name);
      this.needs.push(need);
      // the wall and floor it stands before; the number and the medal level, the
      // disc 4px over its picture's middle; the padlock in the frame's top right
      const niche = addMark(scene, lookX(i), lookY(i), "niche").setVisible(true);
      const medal = addMark(scene, lookX(i) + MEDAL_DX, lookY(i) + NEED_DY + 4, "medal-amber");
      const star = addMark(scene, lookX(i) + MEDAL_DX, lookY(i) + NEED_DY, "lit-star");
      const lock = addMark(scene, lookX(i) + FRAME_W / 2 - 16, lookY(i) - FRAME_H / 2 + 16, "lock");
      this.locks.push([medal, star, lock]);
      children.push(niche, frame, hero, medal, star, lock, need, name);
    });
    // each child too: input hit-tests a container's children by their own
    // scroll factor, so in the scrolled town a tap would miss the frames
    for (const c of children) c.setScrollFactor(0);
    this.root = scene.add.container(0, 0, children).setScrollFactor(0).setDepth(160).setVisible(false);

    scene.input.keyboard?.on("keydown", (e: KeyboardEvent) => {
      if (!this.active || e.repeat || e.timeStamp <= this.openedAt) return;
      // by keyCode (keyLetter): e.key is the input source's, "ㅗ" for H under a
      // Korean one. Cmd and Alt chords are the browser's
      if (e.metaKey || e.altKey) return;
      const key = keyLetter(e);
      if (key === "arrowleft" || key === "h") this.step -= 1;
      else if (key === "arrowright" || key === "l") this.step += 1;
      else if (key === "arrowup" || key === "k") this.step -= COLS;
      else if (key === "arrowdown" || key === "j") this.step += COLS;
      else if (/^[1-9]$/.test(key) && Number(key) <= HERO_LOOKS.length) this.jump = Number(key) - 1;
      else if (key === "z" || e.key === "Enter" || e.key === " ") this.confirmQueued = true;
      else if (e.key === "Escape") this.cancelQueued = true;
    });
  }

  /** Shows the picker on `current`; `done` gets the chosen index, or null when backed out of. */
  open(current: number, done: (look: number | null) => void): void {
    this.active = true;
    this.openedAt = performance.now();
    this.done = done;
    // a look out of range, or one not earned (bakeHero shows BLUE for it too)
    this.index = HERO_LOOKS[current] && lookUnlocked(current) ? current : 0;
    this.step = 0;
    this.jump = null;
    this.confirmQueued = false;
    this.cancelQueued = false;
    this.heroes.forEach((hero, i) => {
      const sheet = sheetLookPicture(this.scene, i, PICTURE_W, PICTURE_H);
      if (sheet) hero.setTexture(sheet).setScale(1).setY(lookY(i));
    });
    this.render();
    this.root.setVisible(true);
  }

  isActive(): boolean {
    return this.active;
  }

  update(): void {
    if (!this.active) return;
    if (this.jump !== null || this.step !== 0) {
      const n = HERO_LOOKS.length;
      const next = this.jump ?? (((this.index + this.step) % n) + n) % n;
      this.jump = null;
      this.step = 0;
      if (next !== this.index) {
        this.index = next;
        Sfx.move();
        this.render();
      }
    }
    if (this.cancelQueued) {
      this.close(null);
      return;
    }
    if (this.confirmQueued) {
      this.confirmQueued = false;
      // a locked look stays on show with what it takes, as a spent STEAL does
      if (!lookUnlocked(this.index)) {
        Sfx.error();
        return;
      }
      Sfx.buy();
      this.close(this.index);
    }
  }

  destroy(): void {
    this.root.destroy();
  }

  private close(look: number | null): void {
    this.active = false;
    this.confirmQueued = false;
    this.cancelQueued = false;
    this.root.setVisible(false);
    this.done(look);
  }

  private render(): void {
    this.frames.forEach((f, i) => {
      const picked = i === this.index;
      const open = lookUnlocked(i);
      // 2px on the screen's grid (the picked one was 3px): its gold says it
      // a tint over the niche behind it, not in its place
      pickFrame(f, picked).setFillStyle(PICK_FILL, picked ? 0.45 : 0);
      if (open) this.heroes[i].clearTint();
      else this.heroes[i].setTint(SILHOUETTE).setTintMode(Phaser.TintModes.FILL);
      this.needs[i].setVisible(!open);
      for (const o of this.locks[i]) o.setVisible(!open);
      this.names[i].setColor(picked ? PICKED : open ? "#f5f5f5" : DIM_TEXT);
    });
    const need = lookNeeds(this.index);
    this.detail.setText(lookUnlocked(this.index) ? "" : `EARN ${need} ACHIEVEMENTS TO UNLOCK (${earnedCount()}/${need})`);
  }
}
