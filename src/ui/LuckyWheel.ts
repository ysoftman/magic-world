import Phaser from "phaser";
import { Sfx } from "../audio";
import { GAME_HEIGHT, GAME_WIDTH, MAX_GOLD } from "../config";
import { isEventToday } from "../events";
import { GameState } from "../gameState";
import { DIM_TEXT, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { calm, soft } from "./fxKit";
import { bindKeyHint, keyHint } from "./Gamepad";
import { panelFrame, pickBand } from "./panelFrame";
import type { Share as WheelOutcome } from "./wheelArt";
import { COIN_GAP, COIN_MS, coinsFor, WheelView } from "./wheelView";

// The wheel on the left, the words on the right. The words' column is sized by
// its longest lines: "A WIN WOULD PASS 9999G!" (retroStyle(6), 24px a glyph)
// is 552px, x 538..1090 about COL_X, and the touch hint's 34 glyphs of 16px
// 544. That leaves 30px to the panel's right edge (x 160..1120) and 25 to the
// wheel's frame (WHEEL_X, 164 round), itself 24 off the left edge. The MENU
// column's band starts at x 1196.
const PANEL_W = 960;
const PANEL_H = 420;
const PANEL_TOP = GAME_HEIGHT / 2 - PANEL_H / 2;
const PANEL_LEFT = GAME_WIDTH / 2 - PANEL_W / 2;
const COL_X = 814;
const COL_W = 556;
const WHEEL_X = PANEL_LEFT + 188;
// its needle's head stands 5 over the frame: y 196..530 in the panel's 150..570
const WHEEL_Y = GAME_HEIGHT / 2 + 5;
// what the wheel throws keeps this far inside the panel's edge
const INSET = 12;
const GOLD_Y = PANEL_TOP + 74;
const ROW_GAP = 48;
const SPIN_HOLD = 800;
const SPIN_TICK = 90;
const RESULT_HOLD = 1400;

const WAGER_TIERS = [10, 50, 200, 1000];

// break-even by design (0*.4 + 1*.35 + 2*.2 + 5*.05 = 1.0x wager on average) —
// a real, frequent (40%) chance to lose the whole wager, not a disguised
// gold farm. Chances must sum to exactly 1 (same roll shape as FISH_TABLE).
// The wheel's wedges are cut from these (wheelArt.ts wedgesOf), so it always
// shows the odds it is rolled with.
const WHEEL_TABLE: WheelOutcome[] = [
  { name: "BUST", mult: 0, chance: 0.4 },
  { name: "REFUND", mult: 1, chance: 0.35 },
  { name: "DOUBLE", mult: 2, chance: 0.2 },
  { name: "JACKPOT", mult: 5, chance: 0.05 },
];

// LUCKY DAY (events.ts): more wins and fewer busts, but still break-even —
// 0*.37 + 1*.35 + 2*.25 + 5*.03 = 1.0x. Any edge above 1.0 would be a farm:
// the 1000G tier spins every ~2.2s with nothing to stop it short of the
// gold cap, so even +8% would out-earn every other town income. The luck is
// paid for out of the jackpot (5% -> 3%): a bust drops from 40% to 37%, a
// DOUBLE-or-better rises from 25% to 28%, and the swings get smaller.
const LUCKY_TABLE: WheelOutcome[] = [
  { name: "BUST", mult: 0, chance: 0.37 },
  { name: "REFUND", mult: 1, chance: 0.35 },
  { name: "DOUBLE", mult: 2, chance: 0.25 },
  { name: "JACKPOT", mult: 5, chance: 0.03 },
];

// A result's words in its wedge's colours, on the panel's navy
const RESULT_COLORS: Record<string, string> = { BUST: "#b6b6d2", REFUND: "#9cc8ff", DOUBLE: "#9dffbe", JACKPOT: "#ffe08a" };
const PLAIN = "#f5f5f5";

const todayTable = (): WheelOutcome[] => (isEventToday("lucky") ? LUCKY_TABLE : WHEEL_TABLE);

// A wager whose best win would carry the purse past MAX_GOLD is refused, as
// one it can't pay for is: gainGold() credits only what fits under the cap,
// so at 9935G a 1000G JACKPOT paid +64G and the other 936G were gone. Its
// row dims like an unaffordable one, and Z on it says why ("A WIN WOULD PASS
// 9999G!", 23 glyphs, 552px: one line of the status's 560px wrap).
const overflows = (tier: number): boolean => GameState.gold - tier + tier * Math.max(...todayTable().map((o) => o.mult)) > MAX_GOLD;

// the idle line between spins; on a lucky day it says so, broken by hand —
// left to the 420px wrap it would split as "LUCKY DAY! FEWER / BUSTS"
const idleText = (): string => (isEventToday("lucky") ? "LUCKY DAY!\nFEWER BUSTS" : "PICK A WAGER AND SPIN!");

type WheelState = "select" | "spinning" | "result";

export class LuckyWheel {
  private scene: Phaser.Scene;
  private active = false;
  private dirty = false;
  private index = 0;
  private state: WheelState = "select";
  private wager = 0;
  // the table the current spin was placed under, fixed at spin() so a day
  // rolling over mid-spin can't change the odds after the wager is paid
  private table = WHEEL_TABLE;
  // rolled as the wheel starts, which then turns to it; paid out once it stops
  private outcome = 0;
  private spinUntil = 0;
  private nextTick = 0;
  private resultUntil = 0;
  // the purse's number climbing as a win's coins reach it
  private climb?: { from: number; to: number; start: number; ms: number };

  private dim: Phaser.GameObjects.Rectangle;
  private panel: Phaser.GameObjects.Rectangle;
  private title: PixelText;
  private goldText: PixelText;
  private rows: PixelText[] = [];
  private cursor: PixelText;
  private status: PixelText;
  private hint: PixelText;
  private wheel: WheelView;

  private keyUp: Phaser.Input.Keyboard.Key;
  private keyDown: Phaser.Input.Keyboard.Key;
  private keyJ: Phaser.Input.Keyboard.Key;
  private keyK: Phaser.Input.Keyboard.Key;
  private keyZ: Phaser.Input.Keyboard.Key;
  private keyEsc: Phaser.Input.Keyboard.Key;

  private upQueued = false;
  private downQueued = false;
  private zQueued = false;
  private escQueued = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.wheel = new WheelView(scene, WHEEL_X, WHEEL_Y, {
      left: PANEL_LEFT + INSET,
      top: PANEL_TOP + INSET,
      right: PANEL_LEFT + PANEL_W - INSET,
      bottom: PANEL_TOP + PANEL_H - INSET,
    });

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
      .pixelText(COL_X, PANEL_TOP + 36, "LUCKY WHEEL", retroStyle(8, "#f472b6"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    // own line below the title, not beside it — "LUCKY WHEEL" at retroStyle(8)
    // runs wide enough to collide with a same-row gold readout
    this.goldText = scene.add
      .pixelText(COL_X, GOLD_Y, "G 0", retroStyle(6, "#8ecbff"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);

    const startY = PANEL_TOP + 130;
    const rowX = COL_X - 70;
    WAGER_TIERS.forEach((_tier, i) => {
      this.rows.push(
        scene.add
          .pixelText(rowX, startY + i * ROW_GAP, "", retroStyle(6, "#ffffff"))
          .setOrigin(0, 0.5)
          .setScrollFactor(0)
          .setDepth(152)
          .setVisible(false),
      );
    });
    this.cursor = scene.add
      .pixelText(0, 0, ">", retroStyle(6, "#ffd166"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    // from 18px before the cursor (x 718) past the longest row's end (1008), clear of the wheel's frame (to 512)
    pickBand(scene, () => this.cursor, { left: 18, right: 330, h: 40 });
    this.status = scene.add
      .pixelText(COL_X, PANEL_TOP + 330, "", retroStyle(6, PLAIN))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false)
      // some result/idle lines run wider than the column — wrap instead of
      // spilling onto the wheel, same fix as Fishing.ts's status text
      .setWordWrapWidth(COL_W, true)
      .setAlign("center")
      // leading for the two-line ones (LUCKY DAY's idle line): 56px, y
      // 302..358 from the panel's top, clear of the last row (to 286) and
      // the hint (from 376)
      .setLineSpacing(8);
    // only UP/DOWN/J/K are bound below — this is a single column, not a
    // grid, so no H/L to advertise; touch moves with the d-pad's arrows. At
    // y 526..542 it clears touch's Z disc, (1128, 584) and 52 round: x 1097 there
    this.hint = bindKeyHint(scene.add.pixelText(COL_X, PANEL_TOP + PANEL_H - 36, "", retroStyle(4, DIM_TEXT)), () =>
      keyHint("JK: MOVE   Z: SPIN   ESC: CLOSE", "D-PAD: MOVE   Z: SPIN   ESC: CLOSE"),
    )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);

    const kb = scene.input.keyboard!;
    this.keyUp = kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.keyDown = kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.keyJ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.J);
    this.keyK = kb.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    this.keyZ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    this.keyEsc = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    const DOWN = Phaser.Input.Keyboard.Events.DOWN;
    this.keyUp.on(DOWN, () => {
      this.upQueued = true;
    });
    this.keyK.on(DOWN, () => {
      this.upQueued = true;
    });
    this.keyDown.on(DOWN, () => {
      this.downQueued = true;
    });
    this.keyJ.on(DOWN, () => {
      this.downQueued = true;
    });
    this.keyZ.on(DOWN, () => {
      this.zQueued = true;
    });
    this.keyEsc.on(DOWN, () => {
      this.escQueued = true;
    });
  }

  open(): void {
    this.active = true;
    this.wheel.show(todayTable(), isEventToday("lucky"));
    this.climb = undefined;
    this.dirty = false;
    this.index = 0;
    this.state = "select";
    this.upQueued = false;
    this.downQueued = false;
    this.zQueued = false;
    this.escQueued = false;
    this.dim.setVisible(true);
    this.panel.setVisible(true);
    this.title.setVisible(true);
    this.goldText.setVisible(true);
    for (const t of this.rows) t.setVisible(true);
    this.cursor.setVisible(true);
    this.status.setVisible(true);
    this.hint.setVisible(true);
    this.say(idleText());
    this.refresh();
  }

  isActive(): boolean {
    return this.active;
  }

  update(): void {
    if (!this.active) return;
    // ESC is swallowed mid-spin — the wager is already deducted, and closing
    // before resolve() ran would forfeit it with no payout and no message
    if (this.escQueued) {
      this.escQueued = false;
      if (this.state !== "spinning") this.close();
      return;
    }
    const now = this.scene.time.now;
    this.wheel.update(now);
    this.climbGold(now);
    if (this.state === "select") {
      const prev = this.index;
      if (this.upQueued) {
        this.upQueued = false;
        this.index = (this.index + WAGER_TIERS.length - 1) % WAGER_TIERS.length;
      }
      if (this.downQueued) {
        this.downQueued = false;
        this.index = (this.index + 1) % WAGER_TIERS.length;
      }
      if (this.index !== prev) {
        Sfx.move();
        this.renderCursor();
      }
      if (this.zQueued) {
        this.zQueued = false;
        this.spin();
      }
    } else if (this.state === "spinning") {
      this.upQueued = false;
      this.downQueued = false;
      this.zQueued = false;
      if (now >= this.nextTick) {
        this.nextTick = now + SPIN_TICK;
        this.say(`${this.table[this.wheel.under()].name}...`);
      }
      if (now >= this.spinUntil) this.resolve();
    } else if (this.state === "result") {
      this.upQueued = false;
      this.downQueued = false;
      this.zQueued = false;
      if (now >= this.resultUntil) {
        this.state = "select";
        this.wheel.settle();
        this.say(idleText());
        this.refresh();
      }
    }
  }

  private spin(): void {
    const tier = WAGER_TIERS[this.index];
    if (GameState.gold < tier) {
      Sfx.error();
      this.say("NOT ENOUGH GOLD!");
      return;
    }
    if (overflows(tier)) {
      Sfx.error();
      this.say(`A WIN WOULD PASS ${MAX_GOLD}G!`);
      return;
    }
    GameState.gold -= tier;
    this.wager = tier;
    this.table = todayTable();
    this.outcome = this.roll();
    this.dirty = true;
    this.climb = undefined;
    this.goldText.setText(`G ${GameState.gold}`);
    this.state = "spinning";
    // the wager's coins go in the hub from its row, one more for each dearer row
    const from = { x: this.rows[this.index].x - 26, y: this.rows[this.index].y };
    this.spinUntil =
      this.scene.time.now + this.wheel.spin(this.table, this.table === LUCKY_TABLE, this.outcome, SPIN_HOLD, from, this.index + 1);
    this.nextTick = 0;
    Sfx.move();
  }

  // an outcome's place in the table, by its chances
  private roll(): number {
    let r = Math.random();
    for (let i = 0; i < this.table.length; i++) {
      if (r < this.table[i].chance) return i;
      r -= this.table[i].chance;
    }
    return this.table.length - 1;
  }

  private resolve(): void {
    const outcome = this.table[this.outcome];
    const before = GameState.gold;
    // gainGold()'s return value, not the raw payout — a jackpot rolled near
    // MAX_GOLD must report what actually landed, not the full 5x
    const gained = GameState.gainGold(this.wager * outcome.mult);
    // spun is spun, whatever the purse could take of it (achievements.ts)
    if (outcome.name === "JACKPOT") GameState.jackpots += 1;
    const color = RESULT_COLORS[outcome.name];
    if (outcome.mult === 0) {
      Sfx.error();
      this.say(`BUST! You lose ${this.wager}G...`, color);
    } else {
      Sfx.victory();
      this.say(`${outcome.name}! +${gained}G`, color);
    }
    this.wheel.land(this.outcome, { x: COL_X, y: GOLD_Y });
    // the number climbs from the first coin's landing to the last's
    if (calm() || !gained) this.goldText.setText(`G ${GameState.gold}`);
    else
      this.climb = {
        from: before,
        to: GameState.gold,
        start: this.scene.time.now + COIN_MS,
        ms: (coinsFor(outcome.mult) - 1) * COIN_GAP + 60,
      };
    // write the result out now, not on close() — a bust reloaded before
    // closing the panel must not get to keep the pre-spin gold (Shop/Fishing
    // can defer safely since neither of their outcomes is ever negative)
    GameState.save();
    this.state = "result";
    this.resultUntil = this.scene.time.now + RESULT_HOLD;
  }

  private say(text: string, color = PLAIN): void {
    this.status.setText(text).setColor(color);
  }

  private climbGold(now: number): void {
    const c = this.climb;
    if (!c) return;
    const t = Math.max(0, Math.min(1, (now - c.start) / c.ms));
    this.goldText.setText(`G ${Math.round(c.from + (c.to - c.from) * t)}`).setColor(t > 0 && t < 1 && !soft() ? "#fff0b8" : "#8ecbff");
    if (t >= 1) this.climb = undefined;
  }

  private refresh(): void {
    this.goldText.setText(`G ${GameState.gold}`);
    WAGER_TIERS.forEach((tier, i) => {
      const affordable = GameState.gold >= tier && !overflows(tier);
      this.rows[i].setText(`WAGER ${tier}G`).setColor(affordable ? "#ffffff" : DIM_TEXT);
    });
    this.renderCursor();
  }

  private renderCursor(): void {
    const target = this.rows[this.index];
    this.cursor.setPosition(target.x - 26, target.y);
  }

  private close(): void {
    this.active = false;
    this.dim.setVisible(false);
    this.panel.setVisible(false);
    this.title.setVisible(false);
    this.goldText.setVisible(false);
    for (const t of this.rows) t.setVisible(false);
    this.cursor.setVisible(false);
    this.status.setVisible(false);
    this.hint.setVisible(false);
    this.wheel.hide();
    if (this.dirty) GameState.save();
  }

  destroy(): void {
    this.dim.destroy();
    this.panel.destroy();
    this.title.destroy();
    this.goldText.destroy();
    for (const t of this.rows) t.destroy();
    this.cursor.destroy();
    this.status.destroy();
    this.hint.destroy();
    this.wheel.destroy();
    // keys are shared instances from kb.addKey (same keycode → same object);
    // destroying them would wipe other panels' listeners. Scene shutdown
    // already tears every Key down via KeyboardPlugin.removeAllKeys(true).
  }
}
