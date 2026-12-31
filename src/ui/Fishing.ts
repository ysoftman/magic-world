import Phaser from "phaser";
import * as geyser from "pixelfx/fx/water/geyser";
import * as ripples from "pixelfx/fx/water/ripples";
import * as splash from "pixelfx/fx/water/splash";
import { TOTAL_FISH } from "../achievements";
import { Sfx } from "../audio";
import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { addIngredient, isRareFish } from "../cooking";
import { DERBY_MULT, isEventToday } from "../events";
import { ARCTIC_FISH, type FishDef, GameState, isNight, POND_FISH } from "../gameState";
import { DIM_TEXT, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { FLOAT_KEY, fishingView } from "../sceneryFishing";
import { isWet, WEATHER_LABEL, weatherToday } from "../weather";
import { type FieldFx, fieldFxSprite, playFieldFx, warmFieldFx } from "./fieldFx";
import { bindKeyHint, keyHint } from "./Gamepad";
import { skyOverlay } from "./NightOverlay";
import { buttonFrame, panelFrame } from "./panelFrame";
import { isTouchDevice } from "./TouchControls";

// Sized off the widest lines, all Press Start 2P at retroStyle(n) = n*4 px a
// glyph: "NIGHT ICE FISHING" (17 x 32 = 544), "CAUGHT: GLACIER TROUT!" (22 x
// 24 = 528) and the keyboard hint (33 x 20 = 660) each keep >= 20px inside 700.
const PANEL_W = 700;
const PANEL_H = 340;
const PANEL_TOP = GAME_HEIGHT / 2 - PANEL_H / 2;
const WATER_Y = PANEL_TOP + 146;
// The drawn view over the water (sceneryFishing.ts), 600 x 82, y 284..366,
// the float's place 52 down it: 12px under the count, 4 under touch's LOG
// chip (to y 280) and 10 over the status line.
const VIEW_TOP = WATER_Y - 52;
// The drawn float goes under the water it lies in: what of it is past this
// line is not shown (sink), a quarter of it at rest and all but its top at a bite.
const WATERLINE = WATER_Y + 2;
// The wait for a bite. At 1.0-2.6s a catch came every ~3.5s, ~22k G an hour
// with no risk from Lv1 on — nine times hunting the town's grass and enough
// for the whole shop in five minutes. 4-10s (with the reaction and the 1.4s
// result hold, ~8.75s a catch) brings it to ~9k G an hour of rolls, of which
// a catch pays FISH_GOLD_SHARE.
const CAST_MIN = 4000;
const CAST_MAX = 10000;
// What a catch pays: this share of the fish's roll (gameState.ts POND_FISH,
// ARCTIC_FISH), a derby's x1.5 on it, rounded once, 1G at least. The whole
// roll (~21.7G a catch by day, ~25.0G at night) came to ~8.9k G an hour by
// day, 11.2k in the rain, 10.3k at night, 13.4k in a derby and 19.3k with
// all three: from Lv1 and with no risk, more than hunting the forest (~3.0k
// without the win streak, ui/Runner.ts) or even the snow field (~6.5k), so
// the pond paid for everything until the volcano, and for the house before
// the FLAME DRAKE (home.ts). At 0.35, ~7.6G a catch: ~3.1k by day, 3.9k in
// the rain, 3.6k at night, 4.7k in a derby, 6.7k with all three — about the
// forest's hunt, as the safe choice with no EXP. The log keeps the roll
// itself (GameState.logFish), so old saves' records stand.
const FISH_GOLD_SHARE = 0.35;
const fishGold = (roll: number, derby: boolean): number => Math.max(1, Math.round(roll * FISH_GOLD_SHARE * (derby ? DERBY_MULT : 1)));
// Weather on the water (weather.ts) changes only the wait before a bite, not
// the window to react (BITE_WINDOW) or the odds per catch. Rain or a storm
// stirs the town pond's fish: 3/4 the wait, so a ~8.75s cycle becomes ~7s —
// about 25% more fish an hour. A blizzard on the snow field slows the ice
// hole (5/4: ~10.5s, ~17% fewer).
const WET_BITE_WAIT = 0.75;
const BLIZZARD_BITE_WAIT = 1.25;
// How long a bite waits for Z, at the town pond and the snow field's ice
// hole alike. At 700ms a player slower than that landed nothing at all: no
// FISH or RARE FISH for the kitchen, no log, none of its achievements,
// though the "!", the float's drop, the splash and the hit sound all tell
// the bite at once. 1.2s takes in a slow reaction. The gold an hour is the
// wait's (4-10s): a quick hand still lands in ~0.35s, so the ~8.75s cycle
// and FISH_GOLD_SHARE's figures stand, and a slow one now makes ~9.4s a
// catch instead of none. Mashing Z gains nothing new: it caught every bite
// at 700ms already, a press before the bite being dropped as it comes
// (update()) at no cost.
const BITE_WINDOW = 1200;
const RESULT_HOLD = 1400;
// Fake nibbles: 0-2 small twitches of the float during the wait, so 4-10s of
// nothing doesn't read as a frozen panel. Made unlike a real bite on purpose:
// only the float's parts dip NIBBLE_DIP px (a bite drops the whole float
// 12px), with no "!", no sound and no status line, never in the first
// NIBBLE_START or last NIBBLE_LEAD ms of the wait. A Z pressed during one is
// dropped like any other press before the bite (see update()).
const NIBBLES_MAX = 2;
const NIBBLE_START = 800;
const NIBBLE_LEAD = 900;
const NIBBLE_GAP = 600;
const NIBBLE_DIP = 4;
// log rows: "GLACIER TROUT  BEST  42G" is 24 glyphs (the pay padded to 3),
// an unseen night row "???            NIGHT ONLY" 25 — the block is
// centered on the 25
const NAME_COL = 13;
const LOG_W = 25 * 5 * 4;
const LOG_TOP = PANEL_TOP + 120;
const LOG_GAP = 36;

// touch has no TAB: the page switch is the LOG/BACK chip there (see the
// constructor), so its hints leave TAB out
const FISH_HINT = (): string => keyHint("Z: REEL   HL/TAB: LOG   ESC: QUIT", "Z: REEL   ESC: QUIT");
const LOG_HINT = (): string => keyHint("HL/TAB: BACK   ESC: QUIT", "ESC: QUIT");

// one entry per bonusItem value, so a new one is a compile error here
// instead of a silently mislabeled toast — same shape as gameState.ts's
// EQUIP_BONUS/EQUIP_TEXTURE tables
const BONUS_LABEL: Record<NonNullable<FishDef["bonusItem"]>, string> = {
  potion: "POTION",
  hiPotion: "HI-POTION",
};

// The pond's water (pixelfx sheets, ui/fieldFx.ts): rings out from the float
// while it waits, and a splash as a fish takes it. Drawn like the pond, the
// float and the panel round them, at the screen's own pixel, one pixelfx pixel
// to one: that puts them in scale with the 12px float and inside the 280x34
// pond. At the field's 2px cell the rings ran 14px past the pond's rim and the
// splash's spray up to the count.
// Its still water (step 1) is the pond's own blue as it shows through the
// panel (0x1e40af at 0.8 over 0x0b0b2b), so an effect in it lays no second
// patch of water on the pond: only what moves and its light show.
const POND_RAMP = ["#0a1630", "#1a3594", "#1b5596", "#2a7fc4", "#45a9e3", "#86d3f5", "#cdf1ff", "#ffffff"];
const RIPPLES: FieldFx = {
  key: "fx-fish-ripples",
  sheet: {
    fx: ripples,
    opts: { palette: POND_RAMP },
    frames: 32,
    // the rings at their widest, 60 x 16 round the float, and their light
    crop: [4, 12, 132, 48],
  },
  // a ring every 0.5s, the loop's own pace
  ms: 2000,
  loop: true,
};
const SPLASH: FieldFx = {
  key: "fx-fish-splash",
  // a white hit, a crown tearing into droplets that arc out and plink down in
  // rings, a jet bouncing back, foam; with no stone dropped in first, from
  // just before the hit to the last rings
  sheet: { fx: splash, opts: { stone: false }, span: [0.15, 1.65], frames: 15, crop: [22, 20, 152, 100] },
  // its 1.5s at 1.4x, done inside the bite's 1.2s window (a catch cuts it
  // short for the GEYSER's column)
  ms: 1100,
};
// A catch: the fish pulled out throws up a column of water from where the
// float went under, a foam head on it, drops raining back into the pond
// (water/geyser at a 44px column, from the pool's last heave to the sputter).
// The miss ("IT GOT AWAY...") has none. Its crop stops 60 over the water, 4px
// under the FISH CAUGHT count, and 22 under it, 12 over the status line; the
// widest drops, landing past 60 a side, are left off: 17 frames, a row of
// 2040x82. Its glow at 0.6, the first frame's flash otherwise a halo out to
// the count.
const GEYSER: FieldFx = {
  key: "fx-fish-geyser",
  sheet: {
    fx: geyser,
    opts: { palette: POND_RAMP, height: 44, light: 0.6 },
    span: [1.05, 3.4],
    frames: 17,
    crop: [32, 86, 152, 168],
  },
  // its 2.35s at 1.75x, done inside the 1.4s result
  ms: 1350,
};
// over the pond (152), under the float and the "!" (153)
const WATER_FX_DEPTH = 152.5;

type FishState = "cast" | "bite" | "result" | "log";

export class FishingUI {
  private scene: Phaser.Scene;
  private active = false;
  private dirty = false;
  private state: FishState = "cast";
  private castAt = 0;
  // scene-clock times of this cast's fake nibbles, earliest first
  private nibbles: number[] = [];
  private nibbleTween?: Phaser.Tweens.Tween;
  private biteUntil = 0;
  private resultUntil = 0;

  private dim: Phaser.GameObjects.Rectangle;
  private panel: Phaser.GameObjects.Rectangle;
  private title: PixelText;
  // the drawn view, or the ellipse with none
  private water: Phaser.GameObjects.Image | Phaser.GameObjects.Ellipse;
  // what lies in the view, and takes the light of the sky there (startCast)
  private inView: Array<Phaser.GameObjects.Image | Phaser.GameObjects.Sprite> = [];
  private float: Phaser.GameObjects.Image | null;
  private bobber: Phaser.GameObjects.Container;
  private biteMark: PixelText;
  private status: PixelText;
  private badge: PixelText;
  private count: PixelText;
  private hint: PixelText;
  private pageChip?: PixelText;
  private pageBack?: Phaser.GameObjects.Rectangle;
  private logRows: PixelText[] = [];
  private bobTween?: Phaser.Tweens.Tween;
  // the pond's rings, splash and catch
  private rings: Phaser.GameObjects.Sprite;
  private spray: Phaser.GameObjects.Sprite;
  private jet: Phaser.GameObjects.Sprite;

  private zQueued = false;
  private escQueued = false;
  private tabQueued = false;
  private arctic: boolean;
  private table: FishDef[];

  constructor(scene: Phaser.Scene, arctic = false) {
    this.scene = scene;
    this.arctic = arctic;
    this.table = arctic ? ARCTIC_FISH : POND_FISH;

    this.dim = scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.5)
      .setScrollFactor(0)
      .setDepth(150)
      .setVisible(false);
    this.panel = panelFrame(scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, PANEL_W, PANEL_H, 0x0b0b2b, 1))
      .setScrollFactor(0)
      .setDepth(151)
      .setVisible(false);
    this.title = scene.add
      .pixelText(GAME_WIDTH / 2, PANEL_TOP + 34, "", retroStyle(8, "#38bdf8"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    const view = fishingView(scene, arctic);
    const picture = view ? scene.add.image(GAME_WIDTH / 2, VIEW_TOP, view).setOrigin(0.5, 0) : null;
    this.float = view ? scene.add.image(0, -2, FLOAT_KEY) : null;
    this.water = picture ?? scene.add.ellipse(GAME_WIDTH / 2, WATER_Y, 280, 34, 0x1e40af, 0.8).setStrokeStyle(2, 0x60a5fa);
    this.water.setScrollFactor(0).setDepth(152).setVisible(false);
    this.bobber = scene.add.container(
      GAME_WIDTH / 2,
      WATER_Y,
      this.float ?? [scene.add.ellipse(0, 0, 12, 10, 0xef4444, 1), scene.add.ellipse(0, -4, 12, 5, 0xfef3c7, 1)],
    );
    this.bobber.setScrollFactor(0).setDepth(153).setVisible(false);
    // The water's sheets, a slice a frame from here on, so they are in before
    // the hero can reach the water; one that is not, the panel bakes as it
    // plays it. Baked here and now, they held the town's first frame to
    // 172ms.
    warmFieldFx(scene, RIPPLES, SPLASH);
    this.rings = fieldFxSprite(scene, RIPPLES, GAME_WIDTH / 2, WATER_Y, 1)
      .setScrollFactor(0)
      .setDepth(WATER_FX_DEPTH);
    this.spray = fieldFxSprite(scene, SPLASH, GAME_WIDTH / 2, WATER_Y, 1)
      .setScrollFactor(0)
      .setDepth(WATER_FX_DEPTH);
    this.spray.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.spray.setVisible(false));
    this.jet = fieldFxSprite(scene, GEYSER, GAME_WIDTH / 2, WATER_Y, 1)
      .setScrollFactor(0)
      .setDepth(WATER_FX_DEPTH);
    this.jet.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.jet.setVisible(false));
    if (picture && this.float) this.inView = [picture, this.float, this.rings, this.spray, this.jet];
    this.biteMark = scene.add
      .pixelText(GAME_WIDTH / 2 + 24, WATER_Y - 30, "!", retroStyle(10, "#ffd166"))
      // over a drawn view's pale hills and sky
      .setStroke("#1a1028", 4)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(153)
      .setVisible(false);
    // top-anchored under the water so the two-line catch result (fish, then
    // reward) grows downward instead of back up into the bobber
    this.status = scene.add
      .pixelText(GAME_WIDTH / 2, WATER_Y + 40, "", retroStyle(6, "#f5f5f5"))
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false)
      // every current line fits; this only catches a longer species name
      // added later before it spills past the border
      .setWordWrapWidth(PANEL_W - 60, true)
      .setAlign("center")
      // Press Start 2P has no built-in leading; without this the reward line
      // sits flush against the fish name above it
      .setLineSpacing(8);
    // top-anchored (y+252..272, where it was centered at y+262) so a rare
    // catch's second line grows down, to y+298, 6px above the hint (y+304)
    this.badge = scene.add
      .pixelText(GAME_WIDTH / 2, PANEL_TOP + 252, "", retroStyle(5, "#ffd166"))
      .setOrigin(0.5, 0)
      .setAlign("center")
      .setLineSpacing(6)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    this.count = scene.add
      .pixelText(GAME_WIDTH / 2, PANEL_TOP + 72, "", retroStyle(5, "#8ecbff"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    this.hint = scene.add
      .pixelText(GAME_WIDTH / 2, PANEL_TOP + PANEL_H - 26, "", retroStyle(5, "#9f9fd0"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    // Touch has no TAB key, so the log was out of reach there. This chip sits
    // right-aligned on the count row (x 870..970 at its widest, "BACK"),
    // clear of the count's 340px and of the title above, and a tap queues
    // the same page flip TAB does. Its slate fill (10px a side, 8px above and
    // below the word) is a Rectangle behind it, and the tap target.
    if (isTouchDevice()) {
      const right = GAME_WIDTH / 2 + PANEL_W / 2 - 20;
      this.pageChip = scene.add
        .pixelText(right - 10, PANEL_TOP + 72, "LOG", retroStyle(5, "#ffd166"))
        .setOrigin(1, 0.5)
        .setScrollFactor(0)
        .setDepth(152)
        .setVisible(false);
      this.pageBack = scene.add
        .rectangle(right, PANEL_TOP + 72, this.pageChip.width + 20, this.pageChip.height + 16, 0x334155)
        .setOrigin(1, 0.5)
        .setScrollFactor(0)
        .setDepth(this.pageChip.depth - 0.01)
        .setVisible(false);
      buttonFrame(this.pageBack, 0xffd166);
      this.pageBack.setInteractive({ useHandCursor: true }).on("pointerdown", () => {
        this.tabQueued = true;
      });
    }
    this.table.forEach((_f, i) => {
      this.logRows.push(
        scene.add
          .pixelText(GAME_WIDTH / 2 - LOG_W / 2, LOG_TOP + i * LOG_GAP, "", retroStyle(5, "#f5f5f5"))
          .setOrigin(0, 0.5)
          .setScrollFactor(0)
          .setDepth(152)
          .setVisible(false),
      );
    });

    const kb = scene.input.keyboard!;
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z).on(Phaser.Input.Keyboard.Events.DOWN, () => {
      this.zQueued = true;
    });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on(Phaser.Input.Keyboard.Events.DOWN, () => {
      this.zQueued = true;
    });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC).on(Phaser.Input.Keyboard.Events.DOWN, () => {
      this.escQueued = true;
    });
    // TAB flips pages like it flips the shop's buy/sell; no scene maps it to
    // a field action, so a press here can't leak out after the panel closes.
    // Left/right flip them too, as nothing else here uses them: a gamepad
    // sends no TAB (Gamepad.ts), and its d-pad comes in as the arrows. A
    // press while closed is dropped by open(), like TAB's.
    const flip = () => {
      this.tabQueued = true;
    };
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.TAB).on(Phaser.Input.Keyboard.Events.DOWN, flip);
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT).on(Phaser.Input.Keyboard.Events.DOWN, flip);
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT).on(Phaser.Input.Keyboard.Events.DOWN, flip);
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.H).on(Phaser.Input.Keyboard.Events.DOWN, flip);
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.L).on(Phaser.Input.Keyboard.Events.DOWN, flip);
  }

  open(): void {
    this.active = true;
    this.dirty = false;
    this.zQueued = false;
    this.escQueued = false;
    this.tabQueued = false;
    this.bobTween?.remove();
    this.bobTween = this.scene.tweens.add({
      targets: this.bobber,
      y: WATER_Y - 6,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: "sine.inout",
    });
    // the catch's sheet, needed a cast (4s and more) from now at the soonest
    warmFieldFx(this.scene, GEYSER);
    this.showFishing();
  }

  isActive(): boolean {
    return this.active;
  }

  // the float's part under the water, wherever its bob, a nibble or a bite has it
  private sink(): void {
    const f = this.float;
    if (f) f.setCrop(0, 0, f.width, Math.max(0, Math.round(WATERLINE - (this.bobber.y + f.y - f.height / 2))));
  }

  update(): void {
    if (!this.active) return;
    this.sink();
    if (this.escQueued) {
      this.escQueued = false;
      this.close();
      return;
    }
    if (this.tabQueued) {
      this.tabQueued = false;
      if (this.state === "log") this.showFishing();
      else this.showLog();
      return;
    }
    const now = this.scene.time.now;
    if (this.state === "cast") {
      if (this.nibbles.length > 0 && now >= this.nibbles[0]) {
        this.nibbles.shift();
        this.nibbleTween = this.scene.tweens.add({
          targets: this.bobber.list,
          y: `+=${NIBBLE_DIP}`,
          duration: 80,
          yoyo: true,
          ease: "quad.out",
        });
      }
      if (now >= this.castAt) {
        this.state = "bite";
        this.biteUntil = now + BITE_WINDOW;
        this.biteMark.setVisible(true);
        this.status.setText("!! BITE !!");
        // the idle bob rewrites the float's y every frame, so it would undo
        // this drop at once; it holds still until the next cast
        this.bobTween?.pause();
        this.bobber.setY(WATER_Y + 12);
        // the rings give way to the splash where the float went under
        this.rings.stop().setVisible(false);
        playFieldFx(this.spray, SPLASH);
        // a press made while casting must not carry into the window — only a
        // press inside the bite window (BITE_WINDOW) should count as a catch
        this.zQueued = false;
        Sfx.hit();
      }
    } else if (this.state === "bite") {
      if (this.zQueued) {
        this.zQueued = false;
        this.catchFish();
      } else if (now >= this.biteUntil) {
        this.state = "result";
        this.resultUntil = now + RESULT_HOLD;
        this.biteMark.setVisible(false);
        this.bobber.setY(WATER_Y);
        this.status.setText("IT GOT AWAY...");
        Sfx.error();
      }
    } else if (this.state === "result" && now >= this.resultUntil) {
      this.startCast();
    }
  }

  // one switch for every object, so a page can't leave a stray piece of the
  // other one on screen; null hides the whole panel
  private setPage(page: "fish" | "log" | null): void {
    const shown = page !== null;
    this.dim.setVisible(shown);
    this.panel.setVisible(shown);
    this.title.setVisible(shown);
    this.count.setVisible(shown);
    this.hint.setVisible(shown);
    if (this.pageChip && this.pageBack) {
      this.pageChip.setText(page === "log" ? "BACK" : "LOG").setVisible(shown);
      this.pageBack.setSize(this.pageChip.width + 20, this.pageChip.height + 16).setVisible(shown);
    }
    this.water.setVisible(page === "fish");
    this.bobber.setVisible(page === "fish");
    this.status.setVisible(page === "fish");
    this.biteMark.setVisible(false);
    this.badge.setVisible(false);
    // startCast() sets the rings going again on the fishing page
    this.rings.stop().setVisible(false);
    this.spray.stop().setVisible(false);
    this.jet.stop().setVisible(false);
    for (const row of this.logRows) row.setVisible(page === "log");
  }

  private showFishing(): void {
    this.setPage("fish");
    this.count.setText(`FISH CAUGHT: ${GameState.fishCaught}`);
    bindKeyHint(this.hint, FISH_HINT);
    this.startCast();
  }

  // the cast/bite timers simply stop while this page is up; TAB back starts
  // a fresh cast, so a bite can't expire unseen behind the log
  private showLog(): void {
    this.state = "log";
    this.setPage("log");
    this.title.setText("FISH LOG");
    this.count.setText(`LOGGED ${GameState.fishLogged()}/${TOTAL_FISH}`);
    bindKeyHint(this.hint, LOG_HINT);
    this.table.forEach((f, i) => {
      const best = GameState.fishLog[f.name];
      const caught = best !== undefined;
      // an unseen night fish still names when it bites — that line is the
      // whole reason to come back after dark. BEST is what the best roll
      // pays on a day without a derby, so it reads as the catch's own line did
      const text = caught
        ? `${f.name.padEnd(NAME_COL)}  BEST ${String(fishGold(best, false)).padStart(3)}G`
        : `${"???".padEnd(NAME_COL)}  ${f.night ? "NIGHT ONLY" : ""}`;
      this.logRows[i].setText(text);
      this.logRows[i].setColor(!caught ? DIM_TEXT : f.night ? "#c4b5fd" : "#f5f5f5");
    });
    Sfx.move();
  }

  private startCast(): void {
    this.state = "cast";
    const weather = this.weatherBite();
    const now = this.scene.time.now;
    this.castAt = now + Math.round(Phaser.Math.Between(CAST_MIN, CAST_MAX) * (weather?.wait ?? 1));
    // drawn after castAt, so the wait itself is rolled exactly as before
    const first = now + NIBBLE_START;
    const last = this.castAt - NIBBLE_LEAD;
    const times =
      last > first
        ? Array.from({ length: Phaser.Math.Between(0, NIBBLES_MAX) }, () => Phaser.Math.Between(first, last)).sort((a, b) => a - b)
        : [];
    this.nibbles = times.filter((t, i) => i === 0 || t - times[i - 1] >= NIBBLE_GAP);
    // re-read every cast: the clock keeps running while the panel is open,
    // so the title flips the moment the night fish start biting (or a derby
    // starts or ends). A derby swaps the title rather than growing it —
    // "NIGHT FISHING DERBY" (608px) left the panel, then 640, 16px a side
    this.title.setText(
      this.derby()
        ? isNight()
          ? "NIGHT DERBY"
          : "FISHING DERBY"
        : `${isNight() ? "NIGHT " : ""}${this.arctic ? "ICE FISHING" : "FISHING"}`,
    );
    // and the light over the water with it: the sky a fight would have here now
    const light = skyOverlay(this.arctic ? "Snow" : "Town");
    for (const o of this.inView) o.setTint(light);
    this.biteMark.setVisible(false);
    this.badge.setVisible(false);
    this.bobber.setY(WATER_Y);
    this.bobTween?.resume();
    // the float lands: the loop from its start, a drop's plink and a first ring
    playFieldFx(this.rings, RIPPLES);
    // the title has no room left (night and derby already swap it), so the
    // weather says itself under CASTING...; the longest, "BLIZZARD: SLOW
    // BITES", is 20 x 24 = 480px (x 400..880) inside the 700 panel
    this.status.setText(weather ? `CASTING...\n${weather.note}` : "CASTING...");
    // a Z press while casting must not carry into the bite window — only a
    // press inside the window (BITE_WINDOW) should count as a catch
    this.zQueued = false;
    Sfx.move();
  }

  // re-read every cast, like the title: the day (and its sky) can turn over
  // while the panel is open
  private weatherBite(): { wait: number; note: string } | null {
    if (this.arctic) return weatherToday("snow") === "blizzard" ? { wait: BLIZZARD_BITE_WAIT, note: "BLIZZARD: SLOW BITES" } : null;
    const sky = weatherToday("town");
    return isWet(sky) ? { wait: WET_BITE_WAIT, note: `${WEATHER_LABEL[sky]}: FASTER BITES` } : null;
  }

  // a town event, so only the village pond holds the derby — the snow
  // field's ice hole fishes at its usual rates
  private derby(): boolean {
    return !this.arctic && isEventToday("derby");
  }

  private catchFish(): void {
    this.state = "result";
    this.resultUntil = this.scene.time.now + RESULT_HOLD;
    this.biteMark.setVisible(false);
    this.bobber.setY(WATER_Y);
    // the bite's splash gives way to the catch's column, as the rings gave way to it
    this.spray.stop().setVisible(false);
    playFieldFx(this.jet, GEYSER);
    const biting = this.table.filter((f) => !f.night || isNight());
    let r = Math.random() * biting.reduce((sum, f) => sum + f.chance, 0);
    let fish: FishDef = biting[biting.length - 1];
    for (const f of biting) {
      if (r < f.chance) {
        fish = f;
        break;
      }
      r -= f.chance;
    }
    const roll = Phaser.Math.Between(fish.min, fish.max);
    const derby = this.derby();
    // gainGold()'s return value, not what the roll pays, so the message never
    // overstates what was actually credited near the gold cap
    const gold = GameState.gainGold(fishGold(roll, derby));
    GameState.fishCaught += 1;
    addIngredient(GameState.pantry, "fish");
    const rare = isRareFish(fish);
    if (rare) addIngredient(GameState.pantry, "rareFish");
    // the log keeps the fish's own roll, so a derby can't inflate a record
    const prev = GameState.fishLog[fish.name];
    const logged = GameState.logFish(fish.name, roll);
    this.dirty = true;
    this.count.setText(`FISH CAUGHT: ${GameState.fishCaught}`);
    // longest with the tag: "+63G (x1.5) +POTION", 19 x 24 = 456px
    let reward = `+${gold}G${derby ? ` (x${DERBY_MULT})` : ""}`;
    if (fish.bonusItem) {
      // a bag at the item's cap (itemCaps.ts) lands the fish without it
      if (GameState.gainItem(fish.bonusItem) > 0) reward += ` +${BONUS_LABEL[fish.bonusItem]}`;
    }
    this.status.setText(`CAUGHT: ${fish.name}!\n${reward}`);
    // under the reward, the ingredient for the kitchen (cooking.ts) and any
    // log news: "+1 FISH TO COOK  NEW BEST!" is 26 x 20 = 520px of the 660.
    // A rare bite's "+1 FISH +1 RARE FISH TO COOK" is 28 (560px), so its
    // news takes a line of its own below.
    // The log shows what a best pays, and rolls a few apart pay the same
    // (GOLDEN FISH's 80-120 pay 28-42G): a better roll that leaves that
    // number where it was is kept, but isn't news
    const news = logged === "new" ? "NEW!" : logged === "best" && fishGold(roll, false) > fishGold(prev ?? 0, false) ? "NEW BEST!" : "";
    const sep = news && (rare ? "\n" : "  ");
    this.badge.setText(`${rare ? "+1 FISH +1 RARE FISH" : "+1 FISH"} TO COOK${sep}${news}`).setVisible(true);
    // a new species gets the bestiary's capture jingle — same "added to the
    // book" moment — over the usual catch sounds
    if (logged === "new") Sfx.capture();
    else if (fish.bonusItem) Sfx.victory();
    else Sfx.pickup();
  }

  private close(): void {
    this.active = false;
    this.bobTween?.remove();
    this.setPage(null);
    if (this.dirty) GameState.save();
  }

  destroy(): void {
    this.bobTween?.remove();
    // close() lets a twitch finish (160ms) so the float's parts end back in
    // place; only here, with the float going away, is one cut short
    this.nibbleTween?.remove();
    this.dim.destroy();
    this.panel.destroy();
    this.title.destroy();
    this.water.destroy();
    this.bobber.destroy();
    this.rings.destroy();
    this.spray.destroy();
    this.jet.destroy();
    this.biteMark.destroy();
    this.status.destroy();
    this.badge.destroy();
    this.count.destroy();
    this.hint.destroy();
    this.pageChip?.destroy();
    this.pageBack?.destroy();
    for (const row of this.logRows) row.destroy();
  }
}
