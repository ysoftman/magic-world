import Phaser from "phaser";
import * as charmed from "pixelfx/fx/status/charmed";
import { Sfx } from "../audio";
import { COMPANION_SKILLS } from "../companionSkills";
import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { GameState } from "../gameState";
import { CATCHABLE, ENEMIES, type EnemyDef, type EnemySpecial } from "../monsters";
import { DIM_TEXT, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { sheetIcon } from "../sheetMonsters";
import { type FieldFx, PanelFx } from "./fieldFx";
import { bindKeyHint, keyHint } from "./Gamepad";
import { addMark, setMark } from "./markArt";
import { panelFrame, pickBand } from "./panelFrame";
import { coverHudUnder, PANEL_TOP_OVER_HUD } from "./StatusHud";

const SPECIES = Object.values(ENEMIES);

// Fixed pages of two columns x five rows, with the same pager as
// AchievementsUI. Shrinking the row gap to fit every species on one page ran
// out at 22 (a name+note block met the next row's), so the gap now stays put
// and a new species only ever adds a page.
const COLS = 2;
const ROWS = 5;
const PER_PAGE = COLS * ROWS;
const PAGES = Math.max(1, Math.ceil(SPECIES.length / PER_PAGE));
// a row is a 44px block (24px name, 4px, a 16px note) centered on its y, so
// 56 leaves 12px between rows, three times the gap under a name: a note
// reads as its own name's. Name and note used to touch (a 40px block at 52)
const ROW_GAP = 56;
const ROW_HALF = 22;
// Half size: the art's 2px cells a screen px each, as the panels' item icons
// are. At 0.63x (just under the row gap) a cell came out 1 or 2px by turns,
// the picture pulled out of shape; 32px for a 64px foe, 48px for a boss's
// 96px (48 cells), still 8px clear of the next row's.
const ICON_SCALE = 0.5;
// not wider: a touch device's menu-button strip starts at x=1220
const PANEL_W = 1160;
const COL_W = 560;
// per column: the cursor, the icon (32px at ICON_SCALE, a boss's 48px), then
// the name far enough right to clear the widest sprite. The cursor stands
// left of the icon: between icon and name it sat on the icon's right edge.
// Its ink (x 93..108 in the left column) keeps 30px inside the panel; in the
// right column (from x=653) it keeps 13px clear of a left-column line at
// NAME_W
const COL_X = GAME_WIDTH / 2 - PANEL_W / 2 + 40;
const CURSOR_DX = 2;
const ICON_DX = 40;
const NAME_DX = 84;
// a name line's room before the next column (col 2: before the panel edge)
const NAME_W = COL_W - NAME_DX - 20;

// Pinned over the HUD (statusHud.ts) like AchievementsUI and laid out top to
// bottom: title (32px), the rows, the pager (20px), the counter sized for its
// worst case, four lines (with a companion) 8px apart: y 390..510, then the
// hint (16px, y 526..542) where the other panels have theirs. The longest
// lines end at y=478, above the touch d-pad (y>=508) and Z (y>=532); the last,
// the short PARTNERS line ("PARTNERS 16 (BOND+5) ATK+3 DEF+3", 33 x 24 =
// 792px, x 244..1036), and the hint (800px at most, x 240..1040) sit between
// them, where the d-pad's up arrow reaches x=194 and Z starts at x=1095.
const PANEL_TOP = PANEL_TOP_OVER_HUD;
const TITLE_Y = PANEL_TOP + 36;
const ROW_Y = TITLE_Y + 16 + 16 + ROW_HALF;
const PAGER_Y = ROW_Y + (ROWS - 1) * ROW_GAP + ROW_HALF + 14 + 10;
const COUNTER_LINE_SPACING = 8;
const COUNTER_H = 4 * 24 + 3 * COUNTER_LINE_SPACING;
const COUNTER_TOP = PAGER_Y + 10 + 12;
const HINT_Y = COUNTER_TOP + COUNTER_H + 24;
const PANEL_H = HINT_Y + 28 - PANEL_TOP;

// A species not met yet is "???" beside its shape, flat: something to look
// for, its name kept. Not a boss's or a rare one's: a crown or a drake's wings
// on the first page would give the story's end away, and a rare one's shape is
// its common twin's, so it read as that one listed twice. Those are a "?" in a
// broken ring. 3:1 on the panel.
const SHAPE = 0x5c5c86;
const keptSecret = (def: EnemyDef): boolean => !!(def.boss || def.giant || def.rare);
// the companion's heart, between its icon (36px at most: x+22..x+58) and its name
const HEART_DX = 68;

// The hint's line doubles as the panel's message line, like the shop's and
// the forge's: a companion picked, a refusal or the all-caught news stands in
// for the hint a moment. As toasts they landed on this panel (the town's at
// y 100 on the hint, the fields' at y 176 on the first rows). retroStyle(5)
// is 20px a glyph: the longest, "ALL CAUGHT! SEE THE ELDER" (25, 500px: x
// 390..890) and "COMPANION: " + an 11-glyph MAGMA SLIME (22, 440px), sit well
// inside the panel (x 60..1220), and the line (y 524..544) clears the
// counter's last (to y 510).
const MSG_HOLD_MS = 1400;
const NEWS_HOLD_MS = 2600;

// A new companion's moment (ui/fieldFx.ts): a heart beats twice over its
// icon, throwing a heart-shaped ring with each beat, and little hearts float
// up out of the icon (status/charmed, its bond). The effect wraps a body
// (o.actor); this one is 20 blank pixels from the icon's middle up, so it
// paints no eyes or blush, only hearts: the big one 30 over the middle, in the
// 12px gap over the row's block, and all of it within 21 either side, the
// icon column (the names start 44 right of the icon's middle), from 49 over
// the middle to 10 under. One pixelfx pixel to a screen pixel, at the icon's
// own (64px art at 0.63): at 2px the heart would be 28px and the whole 84 x
// 118, over the names and two rows up.
const HEART_BODY = 20;
const HEARTS: FieldFx = {
  key: "fx-bestiary-hearts",
  sheet: {
    fx: charmed,
    opts: {
      actor: {
        mask: { w: HEART_BODY, h: HEART_BODY, data: new Uint8Array(HEART_BODY * HEART_BODY) },
        pixels: new Uint32Array(HEART_BODY * HEART_BODY),
        x: -HEART_BODY / 2,
        y: -HEART_BODY,
        w: HEART_BODY,
        h: HEART_BODY,
        k: 2,
        head: [0, -HEART_BODY],
        chest: [0, -HEART_BODY / 2],
        eyes: [],
      },
    },
    // two beats of the loop, from just before a beat: 30 frames, 1440x64
    span: [1, 3],
    frames: 30,
    crop: [6, 16, 54, 80],
  },
  ms: 2000,
  // in before the first beat (0.25s), out after the last hearts' pops
  fade: [200, 500],
};

// A seen species' combat notes (weakness, special move, enrage) sit on a
// small second line under its name. Sharing the name's line meant
// abbreviating and then measure-and-dropping them, and once specials were
// added most of the roster ran out of column width.
const NAME_DY = -10;
const NOTE_DY = 14;
const SPECIAL_NOTE: Record<EnemySpecial["kind"], string> = { poison: "POISON", freeze: "FREEZE", regen: "REGEN" };

// The note is two parts, told apart by label and color: what hurts the
// monster ("WEAK:FIRE", orange) and what it does ("CAN:FREEZE,ENRAGE", dim).
// As one line, "WEAK:BOLT  POISON" read as weak to bolt and to poison. The
// CAN part starts on a column of its own, past the widest WEAK part (9 x 16
// = 144px) and a glyph; the longest, "CAN:FREEZE,ENRAGE" (17 x 16 = 272px),
// ends at 432px, inside NAME_W.
const WEAK_COLOR = "#fdba74";
const CAN_DX = 160;
// A PARTNER (BOND+5, GameState.isPartner) says so in gold at the note line's
// right end, NAME_W (x 344..456 past the name's x for its 112px). Only a
// caught species can be one, and its CAN part ends by 320 ("CAN:POISON",
// "CAN:FREEZE", "CAN:ENRAGE" past a WEAK one), 24px short of the tag.
const PARTNER_COLOR = "#ffd166";
function speciesNotes(def: EnemyDef, partner = false): { weak: string; can: string } {
  // Two moves (monsters.ts `move2`): "CAN:POISON,STINGS" and
  // "CAN:POISON,SIPHON", the longest, are "CAN:FREEZE,ENRAGE"'s 17 glyphs. A
  // PARTNER's line has only 11 before its tag (x 344 past a WEAK part), so
  // there the second is a "+": "CAN:POISON+".
  const moves = [def.move?.name, def.move2?.name].filter(Boolean);
  const moveNote = moves.length > 1 && partner ? `${moves[0]}+` : moves.join(",");
  const can = [
    def.special ? SPECIAL_NOTE[def.special.kind] : "",
    // its move, by the name its battle tag shows (monsters.ts EnemyMove); no
    // ordinary species has a special as well, and "CAN:HARDEN" is
    // "CAN:POISON"'s 10. A boss's is left out: "CAN:REGEN,SPORES,ENRAGE" would
    // be 368px, past the name column.
    (!def.boss && !def.giant && moveNote) || "",
    // every boss/giant enrages once at low HP (BattleScene.enemyTurn)
    def.boss || def.giant ? "ENRAGE" : "",
  ].filter(Boolean);
  return {
    weak: def.weakness ? `WEAK:${def.weakness.toUpperCase()}` : "",
    can: can.length > 0 ? `CAN:${can.join(",")}` : "",
  };
}

const slotX = (s: number): number => COL_X + Math.floor(s / ROWS) * COL_W;
const slotY = (s: number): number => ROW_Y + (s % ROWS) * ROW_GAP;

export class BestiaryUI {
  private scene: Phaser.Scene;
  private active = false;
  private allCaughtShown = false;
  // index runs over all of SPECIES; page always holds it
  private index = 0;
  private page = 0;

  private dim: Phaser.GameObjects.Rectangle;
  private panel: Phaser.GameObjects.Rectangle;
  private title: PixelText;
  private hint: PixelText;
  private msg: PixelText;
  private msgTimer?: Phaser.Time.TimerEvent;
  private pager: PixelText;
  private counter: PixelText;
  // one icon/name/note set per slot on a page, refilled on every page turn
  private icons: Phaser.GameObjects.Sprite[] = [];
  private rows: PixelText[] = [];
  private weakNotes: PixelText[] = [];
  private canNotes: PixelText[] = [];
  private partnerTags: PixelText[] = [];
  private cursor: PixelText;
  private heart: Phaser.GameObjects.Image;
  // a new companion's hearts over its icon
  private fx: PanelFx;

  private keyEsc: Phaser.Input.Keyboard.Key;
  private keyB: Phaser.Input.Keyboard.Key;
  private keyUp: Phaser.Input.Keyboard.Key;
  private keyDown: Phaser.Input.Keyboard.Key;
  private keyLeft: Phaser.Input.Keyboard.Key;
  private keyRight: Phaser.Input.Keyboard.Key;
  private keyH: Phaser.Input.Keyboard.Key;
  private keyJ: Phaser.Input.Keyboard.Key;
  private keyK: Phaser.Input.Keyboard.Key;
  private keyL: Phaser.Input.Keyboard.Key;
  private keyZ: Phaser.Input.Keyboard.Key;
  private closeQueued = false;
  private upQueued = false;
  private downQueued = false;
  private leftQueued = false;
  private rightQueued = false;
  private zQueued = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.fx = new PanelFx(scene, HEARTS);
    this.dim = scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.5)
      .setScrollFactor(0)
      .setDepth(150)
      .setVisible(false);
    coverHudUnder(scene, this.dim);
    // opaque: it reaches up over the HUD (y 0..88), whose lines showed through at 0.95
    this.panel = panelFrame(scene.add.rectangle(GAME_WIDTH / 2, PANEL_TOP + PANEL_H / 2, PANEL_W, PANEL_H, 0x0b0b2b, 1))
      .setScrollFactor(0)
      .setDepth(151)
      .setVisible(false);
    this.title = scene.add
      .pixelText(GAME_WIDTH / 2, TITLE_Y, "BESTIARY", retroStyle(8, "#ffd166"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    this.hint = bindKeyHint(
      scene.add.pixelText(GAME_WIDTH / 2, HINT_Y, "", retroStyle(4, DIM_TEXT)),
      // the key line, in the other panels' form (B/ESC closed it unsaid);
      // 50 glyphs at most, 800px (x 240..1040)
      () => keyHint("HJKL: MOVE   Z/CLICK: SET COMPANION   B/ESC: CLOSE", "D-PAD: MOVE   Z/TAP: SET COMPANION   B/ESC: CLOSE"),
    )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    this.msg = scene.add
      .pixelText(GAME_WIDTH / 2, HINT_Y, "", retroStyle(5, "#f5f5f5"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    // the arrows are tappable too: the left half turns back, the right on
    this.pager = scene.add
      .pixelText(GAME_WIDTH / 2, PAGER_Y, "", retroStyle(5, "#9f9fd0"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    this.pager.setInteractive({ useHandCursor: true }).on("pointerdown", (p: Phaser.Input.Pointer) => {
      this.turnPage(p.x < this.pager.x ? -1 : 1);
    });
    // top-anchored at its reserved slot, so a three-line counter (no
    // companion) just ends higher instead of creeping up toward the pager
    this.counter = scene.add
      .pixelText(GAME_WIDTH / 2, COUNTER_TOP, "", retroStyle(6, "#8ecbff"))
      .setOrigin(0.5, 0)
      .setLineSpacing(COUNTER_LINE_SPACING)
      .setAlign("center")
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);

    for (let s = 0; s < PER_PAGE; s++) {
      const x = slotX(s);
      const y = slotY(s);
      const icon = scene.add
        .sprite(x + ICON_DX, y, SPECIES[0].texture)
        // the source art is a full 64px tile; 1.4x overlapped the rows above
        // and below it
        .setScale(ICON_SCALE)
        .setScrollFactor(0)
        .setDepth(152)
        .setVisible(false);
      this.icons.push(icon);
      const row = scene.add
        .pixelText(x + NAME_DX, y, "", retroStyle(6, DIM_TEXT))
        .setOrigin(0, 0.5)
        .setScrollFactor(0)
        .setDepth(152)
        .setVisible(false);
      this.rows.push(row);
      const note = (color: string) =>
        scene.add
          .pixelText(x + NAME_DX, y + NOTE_DY, "", retroStyle(4, color))
          .setOrigin(0, 0.5)
          .setScrollFactor(0)
          .setDepth(152)
          .setVisible(false);
      const weak = note(WEAK_COLOR);
      const can = note(DIM_TEXT);
      this.weakNotes.push(weak);
      this.canNotes.push(can);
      this.partnerTags.push(
        note(PARTNER_COLOR)
          .setOrigin(1, 0.5)
          .setX(x + NAME_DX + NAME_W),
      );

      // click/tap a caught species to make it the battle companion (HJKL+Z
      // does the same thing via trySelectCompanion, see update()); a click on
      // an unseen "???" row (still hit-testable — Text keeps its full box
      // even when showing the placeholder) is a no-op via the caught check
      const select = () => this.selectSlot(s);
      icon.setInteractive({ useHandCursor: true }).on("pointerdown", select);
      row.setInteractive({ useHandCursor: true }).on("pointerdown", select);
      weak.setInteractive({ useHandCursor: true }).on("pointerdown", select);
      can.setInteractive({ useHandCursor: true }).on("pointerdown", select);
    }
    this.heart = addMark(scene, 0, 0, "friend");
    this.cursor = scene.add
      .pixelText(0, 0, ">", retroStyle(6, "#ffd166"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    pickBand(scene, () => this.cursor, { left: 18, right: 540, h: 54 });

    const kb = scene.input.keyboard!;
    this.keyEsc = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.keyB = kb.addKey(Phaser.Input.Keyboard.KeyCodes.B);
    const queueClose = () => {
      this.closeQueued = true;
    };
    this.keyEsc.on(Phaser.Input.Keyboard.Events.DOWN, queueClose);
    this.keyB.on(Phaser.Input.Keyboard.Events.DOWN, queueClose);

    // HJKL/arrows move a cursor over the columns, Z confirms — same scheme as
    // InventoryUI. LEFT/RIGHT past a page's outer column turn the page (the
    // touch d-pad sends the arrows), see update()
    this.keyUp = kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.keyDown = kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.keyLeft = kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.keyRight = kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    this.keyH = kb.addKey(Phaser.Input.Keyboard.KeyCodes.H);
    this.keyJ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.J);
    this.keyK = kb.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    this.keyL = kb.addKey(Phaser.Input.Keyboard.KeyCodes.L);
    this.keyZ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    const DOWN = Phaser.Input.Keyboard.Events.DOWN;
    const queue = (flag: "upQueued" | "downQueued" | "leftQueued" | "rightQueued") => () => {
      this[flag] = true;
    };
    this.keyUp.on(DOWN, queue("upQueued"));
    this.keyK.on(DOWN, queue("upQueued"));
    this.keyDown.on(DOWN, queue("downQueued"));
    this.keyJ.on(DOWN, queue("downQueued"));
    this.keyLeft.on(DOWN, queue("leftQueued"));
    this.keyH.on(DOWN, queue("leftQueued"));
    this.keyRight.on(DOWN, queue("rightQueued"));
    this.keyL.on(DOWN, queue("rightQueued"));
    this.keyZ.on(DOWN, () => {
      this.zQueued = true;
    });
  }

  // a click or tap also moves the cursor there, so a Z afterwards agrees
  private selectSlot(s: number): void {
    const i = this.page * PER_PAGE + s;
    if (i >= SPECIES.length) return;
    this.index = i;
    this.renderCursor();
    this.trySelectCompanion(SPECIES[i]);
  }

  // shared by mouse click and the Z-key confirm
  private trySelectCompanion(def: EnemyDef): void {
    if (GameState.companion === def.name) return;
    if (!GameState.caught.includes(def.name)) {
      // seen-but-not-caught rows are selectable but did nothing here, which
      // looked identical to the click/key not registering at all
      Sfx.error();
      this.showMsg("NOT CAUGHT YET");
      return;
    }
    GameState.companion = def.name;
    Sfx.buy();
    this.showMsg(`COMPANION: ${def.name}`);
    GameState.save();
    this.refresh();
    const icon = this.icons[this.index % PER_PAGE];
    this.fx.play(HEARTS, icon.x, icon.y, 1);
  }

  private showMsg(text: string, hold = MSG_HOLD_MS): void {
    this.msgTimer?.remove();
    this.msg.setText(text).setVisible(true);
    this.hint.setVisible(false);
    this.msgTimer = this.scene.time.addEvent({ delay: hold, callback: () => this.clearMsg() });
  }

  private clearMsg(): void {
    this.msgTimer?.remove();
    this.msgTimer = undefined;
    this.msg.setText("").setVisible(false);
    this.hint.setVisible(this.active);
  }

  open(): void {
    this.active = true;
    this.fx.warm();
    this.index = 0;
    this.page = 0;
    this.closeQueued = false;
    this.upQueued = false;
    this.downQueued = false;
    this.leftQueued = false;
    this.rightQueued = false;
    this.zQueued = false;
    this.dim.setVisible(true);
    this.panel.setVisible(true);
    this.title.setVisible(true);
    this.hint.setVisible(true);
    this.pager.setVisible(true);
    this.counter.setVisible(true);
    for (const t of this.rows) t.setVisible(true);
    for (const t of [...this.weakNotes, ...this.canNotes, ...this.partnerTags]) t.setVisible(true);
    this.cursor.setVisible(true);
    this.refresh();
  }

  close(): void {
    this.active = false;
    this.fx.clear();
    this.clearMsg();
    this.dim.setVisible(false);
    this.panel.setVisible(false);
    this.title.setVisible(false);
    this.hint.setVisible(false);
    this.pager.setVisible(false);
    this.counter.setVisible(false);
    this.heart.setVisible(false);
    for (const s of this.icons) s.setVisible(false);
    for (const t of this.rows) t.setVisible(false);
    for (const t of [...this.weakNotes, ...this.canNotes, ...this.partnerTags]) t.setVisible(false);
    this.cursor.setVisible(false);
  }

  isActive(): boolean {
    return this.active;
  }

  update(): void {
    if (!this.active) return;
    if (this.closeQueued) {
      this.closeQueued = false;
      this.close();
      return;
    }
    const prev = this.index;
    const n = SPECIES.length;
    if (this.upQueued) {
      this.upQueued = false;
      this.index = (this.index + n - 1) % n;
    }
    if (this.downQueued) {
      this.downQueued = false;
      this.index = (this.index + 1) % n;
    }
    if (this.leftQueued || this.rightQueued) {
      const dir = this.rightQueued ? 1 : -1;
      this.leftQueued = false;
      this.rightQueued = false;
      // the columns of every page read as one strip, so stepping past a
      // page's outer column lands on the next (or previous) page, wrapping
      // like the pager; a short last column clamps to its last species
      const strips = Math.ceil(n / ROWS);
      const strip = (Math.floor(this.index / ROWS) + dir + strips) % strips;
      this.index = Math.min(strip * ROWS + (this.index % ROWS), n - 1);
    }
    if (this.index !== prev) {
      Sfx.move();
      const page = Math.floor(this.index / PER_PAGE);
      if (page !== this.page) {
        this.page = page;
        // the hearts were over the last page's icon
        this.fx.clear();
        this.refresh();
      } else {
        this.renderCursor();
      }
    }
    if (this.zQueued) {
      this.zQueued = false;
      this.trySelectCompanion(SPECIES[this.index]);
    }
  }

  private turnPage(dir: number): void {
    if (PAGES === 1) return;
    this.page = (this.page + dir + PAGES) % PAGES;
    this.fx.clear();
    // same slot on the new page, or its last species if that page is shorter
    this.index = Math.min(this.page * PER_PAGE + (this.index % PER_PAGE), SPECIES.length - 1);
    Sfx.move();
    this.refresh();
  }

  private renderCursor(): void {
    const s = this.index % PER_PAGE;
    this.cursor.setPosition(slotX(s) + CURSOR_DX, slotY(s));
  }

  private refresh(): void {
    // CAUGHT is scored against CATCHABLE — bosses appear in the list but can
    // never be caught, so counting them would make 100% unreachable.
    const seen = SPECIES.filter((def) => GameState.seenMonsters.includes(def.name)).length;
    const caught = GameState.caughtSpecies();
    const title = GameState.bestiaryTitle();
    const bonus = GameState.bestiaryBonus();
    // "BOND+n ATK" lost its " ATK" to make room for the skill: at 24px a
    // glyph the line has 1080px (45 glyphs) and the longest pairing, "FIRE
    // IMP" + "FIREBALL", makes it 43 (1032px). companionSkills.ts keeps any
    // new species within that.
    const skill = GameState.companion ? COMPANION_SKILLS[GameState.companion] : undefined;
    const companionLine = GameState.companion
      ? `\nCOMPANION: ${GameState.companion}  BOND+${GameState.companionBondBonus(GameState.companion)}${skill ? `  SKILL:${skill.name}` : ""}`
      : "";
    // last, as the short line that fits between the touch buttons; it says
    // what makes a PARTNER, as the rows' gold tags only show the ones made
    const partners = GameState.partnerBonus();
    this.counter.setText(
      `SEEN ${seen}/${SPECIES.length}  CAUGHT ${caught}/${CATCHABLE.length}${title ? `  RANK:${title}` : ""}\n` +
        `COMPLETION BONUS ATK+${bonus} DEF+${bonus}${companionLine}\n` +
        `PARTNERS ${GameState.partnerCount()} (BOND+5)  ATK+${partners} DEF+${partners}`,
    );
    if (caught === CATCHABLE.length && !this.allCaughtShown) {
      this.allCaughtShown = true;
      this.showMsg("ALL CAUGHT! SEE THE ELDER", NEWS_HOLD_MS);
    }
    this.heart.setVisible(false);
    this.pager.setText(PAGES > 1 ? `< PAGE ${this.page + 1}/${PAGES} >` : "PAGE 1/1");
    for (let s = 0; s < PER_PAGE; s++) {
      const def = SPECIES[this.page * PER_PAGE + s];
      const icon = this.icons[s];
      const row = this.rows[s];
      // the last page's unused slots are blanked, not hidden, so open/close
      // stay the only things that toggle the texts' visibility
      if (!def) {
        icon.setVisible(false);
        row.setText("");
        this.weakNotes[s].setText("");
        this.canNotes[s].setText("");
        this.partnerTags[s].setText("");
        continue;
      }
      const rowSeen = GameState.seenMonsters.includes(def.name);
      const rowCaught = GameState.caught.filter((n) => n === def.name).length;
      const isCompanion = rowCaught > 0 && def.name === GameState.companion;
      // every foe's art at ICON_SCALE, its cells a px whatever its size; one
      // with a sprite sheet its idle packed at the size (sheetMonsters.ts),
      // a texel a px, not its map picture shrunk here
      const packedIcon = sheetIcon(this.scene, def.texture);
      if (!rowSeen && keptSecret(def)) setMark(icon, "unknown");
      else icon.setTexture(packedIcon ?? def.texture);
      icon.setScale(packedIcon || (!rowSeen && keptSecret(def)) ? 1 : ICON_SCALE).setVisible(true);
      if (rowSeen || keptSecret(def)) icon.clearTint();
      else icon.setTint(SHAPE).setTintMode(Phaser.TintModes.FILL);
      if (isCompanion) this.heart.setPosition(slotX(s) + HEART_DX, slotY(s)).setVisible(true);
      // the tap box the picture's, not the first page's SLIME (64px) it was made with
      icon.input?.hitArea.setTo(0, 0, icon.width, icon.height);
      const partner = rowCaught > 0 && GameState.isPartner(def.name);
      const { weak, can } = rowSeen ? speciesNotes(def, partner) : { weak: "", can: "" };
      // a row without a note (unseen, or a plain SLIME) keeps its name
      // centered on the icon instead of floating above an empty line
      row.setY(slotY(s) + (weak || can || partner ? NAME_DY : 0)).setColor(!rowSeen ? DIM_TEXT : isCompanion ? "#4ade80" : "#ffffff");
      this.weakNotes[s].setText(weak);
      this.canNotes[s].setText(can).setX(slotX(s) + NAME_DX + (weak ? CAN_DX : 0));
      this.partnerTags[s].setText(partner ? "PARTNER" : "");
      if (!rowSeen) {
        row.setText("???");
        continue;
      }
      // "CURSED GOBLIN (x10)" (19 glyphs, 456px) just fits NAME_W; past it the
      // count sheds its parentheses first, then goes
      const labels = rowCaught > 0 ? [`${def.name} (x${rowCaught})`, `${def.name} x${rowCaught}`] : [];
      labels.push(def.name);
      for (const label of labels) {
        row.setText(label);
        if (row.width <= NAME_W) break;
      }
    }
    this.renderCursor();
  }

  destroy(): void {
    this.fx.clear();
    this.dim.destroy();
    this.panel.destroy();
    this.title.destroy();
    this.msgTimer?.remove();
    this.hint.destroy();
    this.msg.destroy();
    this.pager.destroy();
    this.counter.destroy();
    for (const s of this.icons) s.destroy();
    for (const t of this.rows) t.destroy();
    for (const t of [...this.weakNotes, ...this.canNotes, ...this.partnerTags]) t.destroy();
    this.cursor.destroy();
    this.heart.destroy();
    // keys are shared instances from kb.addKey (same keycode → same object);
    // destroying them would wipe other panels' listeners. Scene shutdown
    // already tears every Key down via KeyboardPlugin.removeAllKeys(true).
  }
}
