import Phaser from "phaser";
import { ATTR_KEYS, ATTR_LABEL, type AttrKey, BOOST_STEP, EQUIP_ATTRS } from "../attributes";
import { Sfx } from "../audio";
import { GAME_HEIGHT, GAME_WIDTH, MAX_GOLD, PIXEL } from "../config";
import { isRefinable, REFINE_STEP } from "../drops";
import { eventToday, MARKET_DISCOUNT, shopPrice } from "../events";
import {
  EQUIP_BONUS,
  EQUIP_MAXHP,
  EQUIP_RESIST,
  EQUIP_SLOT,
  type EquipmentKey,
  econDay,
  GameState,
  isTonic,
  refinedName,
  TONIC_ATTR,
} from "../gameState";
import { capNote } from "../itemCaps";
import { itemInfo } from "../itemInfo";
import { bodyStyle, DIM_TEXT, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { SHOP_ITEMS, type ShopItem } from "../shopItems";
import { GOLD_BURST, PanelFx } from "./fieldFx";
import { warmOwn } from "./fxKit";
import { bindKeyHint, keyHint, keyNames } from "./Gamepad";
import { CLASP, DUST, GLINT } from "./panelArt";
import { buttonFrame, panelFrame, pickBand } from "./panelFrame";
import { PanelStage } from "./panelStage";
import { coverHudUnder, PANEL_TOP_OVER_HUD, STATUS_HUD_HEIGHT } from "./StatusHud";
import { PanelKeeper } from "./speakerFace";
import { isTouchDevice } from "./TouchControls";

// A tonic the hero can't drink: its attribute's tonic share (GameState
// boosts) already at BOOST_MAX, or as near it as the ones in the bag will
// take it. It reads MAX in the price column and isn't sold, as a full bag's
// FULL isn't: bought, it could only be sold back at half.
function tonicMaxed(invKey: string): boolean {
  if (!isTonic(invKey)) return false;
  const attr = TONIC_ATTR[invKey];
  return GameState.boostRoom(attr) <= GameState.inventory[invKey] * BOOST_STEP[attr];
}

// half the buy price, floored, never free
const sellPrice = (price: number): number => Math.max(1, Math.floor(price / 2));
// how long a sale that wipes a REFINE level waits on its second Z
const CONFIRM_HOLD_MS = 2400;

// A bought piece goes straight on when its slot is empty or it beats what's
// worn on every count the stats read (effAtk/effDef's EQUIP_BONUS and REFINE,
// effMaxHp's EQUIP_MAXHP, resists()' EQUIP_RESIST, attrs()' EQUIP_ATTRS) and
// on one of them by more. Bought and not worn, a SWORD left ATK where it was
// until the player found Z on page 2 of ITEMS. A charm for the AMULET is a
// trade (poison against +10 max HP), as is a SWIFT RING for it (SPD against
// it), so those stay the player's call. Without the REFINE, a MYTHRIL SWORD
// (6) went on over an IRON SWORD+3 (7) for ATK -1.
function outclassesWorn(key: EquipmentKey): boolean {
  const worn = GameState.equipped[EQUIP_SLOT[key]];
  if (!worn) return true;
  const bonus = (k: EquipmentKey): number => EQUIP_BONUS[k] + GameState.refineOf(k) * REFINE_STEP;
  const hp = (k: EquipmentKey): number => EQUIP_MAXHP[k] ?? 0;
  const resists = (k: EquipmentKey) => EQUIP_RESIST[k] ?? [];
  const attr = (k: EquipmentKey, a: AttrKey): number => EQUIP_ATTRS[k]?.[a] ?? 0;
  const noWorse =
    bonus(key) >= bonus(worn) &&
    hp(key) >= hp(worn) &&
    resists(worn).every((r) => resists(key).includes(r)) &&
    ATTR_KEYS.every((a) => attr(key, a) >= attr(worn, a));
  return (
    noWorse &&
    (bonus(key) > bonus(worn) ||
      hp(key) > hp(worn) ||
      resists(key).length > resists(worn).length ||
      ATTR_KEYS.some((a) => attr(key, a) > attr(worn, a)))
  );
}

// "MYTHRIL SHIELD" -> "Mythril Shield", the case the shop's messages use
const titleCase = (name: string): string => name.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

// One column per kind rather than splitting the list in half, so the headers
// stay true whatever their lengths, two columns a page as in the bag
// (InventoryUI): the supplies and the weapons and armor on the first, the
// tonics and the accessories on the second. On one page the 22 rows the
// tonics and the attribute accessories brought (10 supplies, 12 pieces) were
// 730px tall, past the screen. Each page pairs a short-named column on the
// left with a long-named one on the right (see PRICE_DX). The columns read as
// one strip: LEFT/RIGHT past a page's outer column lands on the other page.
const isAccessory = (item: ShopItem): boolean => !!item.key && EQUIP_SLOT[item.key] === "accessory";
const COLUMNS: Array<{ header: string; items: ShopItem[] }> = [
  { header: "SUPPLIES", items: SHOP_ITEMS.filter((item) => !item.key && !isTonic(item.invKey)) },
  { header: "WEAPONS & ARMOR", items: SHOP_ITEMS.filter((item) => !!item.key && !isAccessory(item)) },
  { header: "TONICS", items: SHOP_ITEMS.filter((item) => isTonic(item.invKey)) },
  { header: "ACCESSORIES", items: SHOP_ITEMS.filter(isAccessory) },
];
// every row, column by column: the cursor's index is into this
const LIST = COLUMNS.flatMap((c) => c.items);
const SLOTS = COLUMNS.flatMap((c, col) => c.items.map((_, row) => ({ col, row })));
const slotOf = (i: number): { col: number; row: number } => SLOTS[i];
const firstOf = (col: number): number => COLUMNS.slice(0, col).reduce((n, c) => n + c.items.length, 0);
const pageOf = (i: number): number => Math.floor(SLOTS[i].col / 2);
const PAGES = Math.ceil(COLUMNS.length / 2);
const SHOP_ROWS = Math.max(...COLUMNS.map((c) => c.items.length));
const SHOP_ROW_GAP = 44;

// Each row is the item's icon (32px, BootScene "icon-<key>"), its name 8px
// after it and its price on a column of its own, so prices line up in a
// readable money column and a long name can't shove the next column
// sideways. The right column's prices sit further out than the left's
// (x 1050 against 456): its names run to 14 glyphs (MYTHRIL SHIELD, ANTIDOTE
// CHARM: 336px from x=680, to 1016), the left's to 11 (SWIFT TONIC, to 424;
// the supplies' to 9, HI-POTION). The left's widest price, "LOCKED" or a
// tonic's "+2500G" (6 x 24 = 144px, to 600), stays short of the cursor
// beside the right column (x>=602); the right's, the same 144px from
// x=1050, ends 26px inside the right edge. The height grows with the rows:
// 130 to the first row, 116 from the last row to the bottom (msg + hint).
const PANEL_W = 1160;
const PANEL_H = 202 + SHOP_ROWS * SHOP_ROW_GAP;
// Seven rows at most (SUPPLIES), 510 tall: centred on a keyboard, under the
// HUD (y 105..615). On touch it's pinned over the HUD instead, so the last
// row (y 390..414) ends well above the d-pad (y>=508) and Z (y>=532). The
// msg then sits at y 455..481, clear of both: at bodyStyle(22) 59 glyphs
// (826px, x 227..1053) at most — the longest message, "Antidote Charm:
// blocks poison!", is 30 (420px).
const PANEL_TOP = isTouchDevice() ? PANEL_TOP_OVER_HUD : Math.max(STATUS_HUD_HEIGHT, GAME_HEIGHT / 2 - PANEL_H / 2);
const COL_W = 520;
const NAME_X = GAME_WIDTH / 2 - PANEL_W / 2 + 60;
// a row's icon starts at its column's x, its name ICON_DX after, its price
// PRICE_DX[col] after
const ICON_DX = 40;
const PRICE_DX = [336, 410];
// a sell row ("IRON SHIELD (x1) (E)") may run past the price column; drop
// the count, then the (E) — the gold color still marks it as worn. A name
// ends a glyph (24px) short of its price: with the left prices at x 456,
// "MPOTION (x1)" ran up to 8px from its "+7G" and read as one word (its
// count is still on the info line). A refined piece keeps its "+3"
// (refinedName) to the last: "MYTHRIL SHIELD+5" alone (16 x 24 = 384px) is
// past the right column's 346px, so it drops to retroStyle(5) (320px) rather
// than lose the level.
const sellNameW = (col: number): number => PRICE_DX[col % 2] - ICON_DX - 24;
// an icon for what can't be had here and now (LOCKED, SOLD, none to sell)
const ICON_NONE_ALPHA = 0.35;
// The cursor item's "NAME: INFO" line, on its own row halfway between the
// last item row and the msg (9 and 7px apart at bodyStyle(22)'s 26px), so a
// buy/sell message never covers it. The longest, a tonic's 48 glyphs ("VITAL
// TONIC: REGEN +1% FOR GOOD, UP TO +2% (2/2)"), is 672px (x 304..976): inside
// the panel, and on touch (y 422..448) far above the d-pad and Z.
const INFO_Y = PANEL_TOP + PANEL_H - 83;

// A trade's moment: coins fly between the purse (the gold figure) and the
// row's icon, out for a buy, where the gold burst meets them as the KITCHEN's
// dish has it (GOLD_BURST), and in for a sale. How many go by the price, so a
// sword is dearer to the eye than a potion.
const coinsFor = (gold: number): number => Math.min(12, 3 + Math.floor(Math.log2(1 + gold / 8)));

export class ShopUI {
  private scene: Phaser.Scene;
  private active = false;
  private index = 0;
  private mode: "buy" | "sell" = "buy";
  // the day the prices on screen were worked out for (see update())
  private day = -1;

  private dim: Phaser.GameObjects.Rectangle;
  private panel: Phaser.GameObjects.Rectangle;
  private title: PixelText;
  private items: PixelText[] = [];
  private icons: Phaser.GameObjects.Image[] = [];
  private prices: PixelText[] = [];
  private headers: PixelText[] = [];
  // "< 1/2 >" on the header row, tapped on either half to turn the page
  private pager: PixelText;
  private page = 0;
  private cursor: PixelText;
  private goldText: PixelText;
  private msg: PixelText;
  private info: PixelText;
  private hint: PixelText;
  private modeChip?: PixelText;
  private modeChipBack?: Phaser.GameObjects.Rectangle;
  private msgTimer?: Phaser.Time.TimerEvent;
  // the row whose sale waits on a second Z (see sell()), -1 for none
  private pendingSell = -1;
  // a buy's burst on the row's icon
  private fx: PanelFx;
  // under a left column four rows short of the longest (the tonics'), over
  // the info line: 124x172, her feet 18px over it
  private keeper: PanelKeeper;
  private stage: PanelStage;

  private keyUp: Phaser.Input.Keyboard.Key;
  private keyDown: Phaser.Input.Keyboard.Key;
  private keyLeft: Phaser.Input.Keyboard.Key;
  private keyRight: Phaser.Input.Keyboard.Key;
  private keyH: Phaser.Input.Keyboard.Key;
  private keyJ: Phaser.Input.Keyboard.Key;
  private keyK: Phaser.Input.Keyboard.Key;
  private keyL: Phaser.Input.Keyboard.Key;
  private keyZ: Phaser.Input.Keyboard.Key;
  private keyTab: Phaser.Input.Keyboard.Key;
  private keyB: Phaser.Input.Keyboard.Key;
  private keyU: Phaser.Input.Keyboard.Key;
  private keyEsc: Phaser.Input.Keyboard.Key;

  private upQueued = false;
  private downQueued = false;
  private leftQueued = false;
  private rightQueued = false;
  private zQueued = false;
  private tabQueued = false;
  private escQueued = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.keeper = new PanelKeeper(scene, "shop", NAME_X + 240, INFO_Y - 18);
    this.fx = new PanelFx(scene, GOLD_BURST);

    this.dim = scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.5)
      .setScrollFactor(0)
      .setDepth(150)
      .setVisible(false);
    if (PANEL_TOP === PANEL_TOP_OVER_HUD) coverHudUnder(scene, this.dim);
    // opaque: it reaches up over the HUD (y 0..88), whose lines showed through at 0.95
    this.panel = panelFrame(scene.add.rectangle(GAME_WIDTH / 2, PANEL_TOP + PANEL_H / 2, PANEL_W, PANEL_H, 0x0b0b2b, 1))
      .setScrollFactor(0)
      .setDepth(151)
      .setVisible(false);
    this.title = scene.add
      .pixelText(GAME_WIDTH / 2, PANEL_TOP + 40, "SHOP", retroStyle(8, "#ffd166"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);

    COLUMNS.forEach(({ header }, col) => {
      this.headers.push(
        scene.add
          .pixelText(NAME_X + (col % 2) * COL_W, PANEL_TOP + 84, header, retroStyle(5, "#8ecbff"))
          .setOrigin(0, 0.5)
          .setScrollFactor(0)
          .setDepth(152)
          .setVisible(false),
      );
    });

    const startY = PANEL_TOP + 130;
    LIST.forEach((item, i) => {
      const { col, row } = slotOf(i);
      const x = NAME_X + (col % 2) * COL_W;
      const y = startY + row * SHOP_ROW_GAP;
      this.icons.push(
        scene.add
          .image(x + 16, y, `icon-${item.invKey}`)
          .setScale(0.5)
          .setScrollFactor(0)
          .setDepth(152)
          .setVisible(false),
      );
      this.items.push(
        scene.add
          .pixelText(x + ICON_DX, y, item.name, retroStyle(6, "#ffffff"))
          .setOrigin(0, 0.5)
          .setScrollFactor(0)
          .setDepth(152)
          .setVisible(false),
      );
      this.prices.push(
        scene.add
          .pixelText(x + PRICE_DX[col % 2], y, "", retroStyle(6, "#ffffff"))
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
    const band = pickBand(scene, () => this.cursor, { left: 18, right: (c) => (c.x < NAME_X + COL_W / 2 ? 510 : 588), h: 40 });
    this.stage = new PanelStage(scene, this.panel, { dim: this.dim, band });
    // The pager shares the header row, right aligned at the panel's inner
    // column edge: "< 1/2 >" in retroStyle(4) (7 x 16 = 112px, x 1068..1180,
    // y 76..92 under the panel's top), 128px clear of the longest right-hand
    // header, WEAPONS & ARMOR (15 x 20 = 300px from x=640; the bag's "< PAGE
    // 1/3 >" would have touched it). Tapping its left or right half turns the
    // page, as in the bag. The tap box reaches 16px left, 12 right and 14 up
    // and down past the glyphs (x 1052..1192, y 62..106): the 16px-tall line
    // alone was 7 CSS px on a landscape phone. It stops short of the touch
    // menu's strip (x>=1196) and of the first row's icons (y>=114).
    this.pager = scene.add
      .pixelText(GAME_WIDTH / 2 + PANEL_W / 2 - 40, PANEL_TOP + 84, `< 1/${PAGES} >`, retroStyle(4, "#9f9fd0"))
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    const tap = new Phaser.Geom.Rectangle(-16, -14, this.pager.width + 28, this.pager.height + 28);
    this.pager.setInteractive({ hitArea: tap, hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
    this.pager.on("pointerdown", (p: Phaser.Input.Pointer) => {
      const turn = p.x < this.pager.x - this.pager.width / 2 ? -1 : 1;
      if (this.active) this.toColumn(((this.page + turn + PAGES) % PAGES) * 2);
    });

    this.goldText = scene.add
      .pixelText(GAME_WIDTH / 2 + PANEL_W / 2 - 40, PANEL_TOP + 40, "G 0", retroStyle(6, "#8ecbff"))
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    this.msg = scene.add
      .pixelText(GAME_WIDTH / 2, PANEL_TOP + PANEL_H - 50, "", bodyStyle(22, "#f5f5f5"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    this.info = scene.add
      .pixelText(GAME_WIDTH / 2, INFO_Y, "", bodyStyle(22, "#9f9fd0"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    // the keyboard line (896px) would run under the d-pad and ESC on touch,
    // which switches modes with the chip below instead of TAB. A pad switches
    // with LB/RB (B/U, below) and its line is as long, 57 glyphs (912px), so
    // on a touch screen it gives up D-PAD: MOVE: 43 glyphs, x 296..984, on its
    // y 490..506 clear of the d-pad (y>=508) and Z (y>=532).
    this.hint = bindKeyHint(scene.add.pixelText(GAME_WIDTH / 2, PANEL_TOP + PANEL_H - 20, "", retroStyle(4, DIM_TEXT)), () =>
      keyHint("HJKL: MOVE   Z: BUY/SELL   TAB: SWITCH MODE   ESC: CLOSE", "D-PAD: MOVE   Z: BUY/SELL   ESC: CLOSE", {
        pad: `${isTouchDevice() ? "" : "HJKL: MOVE   "}Z: BUY/SELL   B/U: SWITCH MODE   ESC: CLOSE`,
      }),
    )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    // Touch has no TAB key, so selling was out of reach there; this chip on
    // the title row (x 120..220, clear of the centered title) names the other
    // mode and a tap queues the same switch TAB does. The chip is its label
    // 10px in from the left of a slate back 8px taller each way, the back
    // the tap target.
    if (isTouchDevice()) {
      this.modeChip = scene.add
        .pixelText(NAME_X + 10, PANEL_TOP + 40, "", retroStyle(5, "#ffd166"))
        .setOrigin(0, 0.5)
        .setScrollFactor(0)
        .setDepth(152)
        .setVisible(false);
      this.modeChipBack = scene.add
        .rectangle(NAME_X, PANEL_TOP + 40, 20, this.modeChip.height + 16, 0x334155)
        .setOrigin(0, 0.5)
        .setScrollFactor(0)
        .setDepth(151.99)
        .setVisible(false);
      buttonFrame(this.modeChipBack, 0xffd166);
      this.modeChipBack.setInteractive({ useHandCursor: true }).on("pointerdown", () => {
        this.tabQueued = true;
      });
    }

    const kb = scene.input.keyboard!;
    this.keyUp = kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.keyDown = kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.keyLeft = kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.keyRight = kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    this.keyH = kb.addKey(Phaser.Input.Keyboard.KeyCodes.H);
    this.keyJ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.J);
    this.keyK = kb.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    this.keyL = kb.addKey(Phaser.Input.Keyboard.KeyCodes.L);
    this.keyZ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
    this.keyTab = kb.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
    this.keyB = kb.addKey(Phaser.Input.Keyboard.KeyCodes.B);
    this.keyU = kb.addKey(Phaser.Input.Keyboard.KeyCodes.U);
    this.keyEsc = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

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
    // B and U switch too: a gamepad sends no TAB, its left/right move between
    // the columns, and its shoulder pair LB/RB comes in as B and U
    // (Gamepad.ts). Under the shop the town takes those two and drops them
    // (TownScene's uiBlocking branch), so neither opens its own panel.
    const switchMode = () => {
      this.tabQueued = true;
    };
    this.keyTab.on(DOWN, switchMode);
    this.keyB.on(DOWN, switchMode);
    this.keyU.on(DOWN, switchMode);
    this.keyEsc.on(DOWN, () => {
      this.escQueued = true;
    });
  }

  open(): void {
    this.active = true;
    this.fx.warm();
    this.index = 0;
    this.mode = "buy";
    this.pendingSell = -1;
    this.upQueued = false;
    this.downQueued = false;
    this.leftQueued = false;
    this.rightQueued = false;
    this.zQueued = false;
    this.tabQueued = false;
    this.escQueued = false;
    this.dim.setVisible(true);
    this.panel.setVisible(true);
    this.stage.open();
    this.stage.every(2300, () => this.shine());
    warmOwn(this.scene, CLASP, DUST, GLINT);
    this.title.setVisible(true);
    this.goldText.setVisible(true);
    this.msg.setVisible(true);
    this.info.setVisible(true);
    this.hint.setVisible(true);
    this.modeChip?.setVisible(true);
    this.modeChipBack?.setVisible(true);
    this.pager.setVisible(true);
    this.cursor.setVisible(true);
    this.page = 0;
    this.showPage();
    this.refresh();
  }

  isActive(): boolean {
    return this.active;
  }

  update(): void {
    if (!this.active) return;
    if (this.escQueued) {
      this.escQueued = false;
      this.close();
      return;
    }
    // the town clock keeps running behind the panel; re-price the moment a
    // market day starts or ends rather than charging what isn't shown
    if (econDay() !== this.day) this.refresh();
    if (this.tabQueued) {
      this.tabQueued = false;
      this.mode = this.mode === "buy" ? "sell" : "buy";
      this.pendingSell = -1;
      Sfx.move();
      this.stage.sweep(this.mode === "sell" ? "right" : "left");
      this.refresh();
    }
    const prev = this.index;
    if (this.upQueued) {
      this.upQueued = false;
      this.index = (this.index + LIST.length - 1) % LIST.length;
    }
    if (this.downQueued) {
      this.downQueued = false;
      this.index = (this.index + 1) % LIST.length;
    }
    const dir = (this.rightQueued ? 1 : 0) - (this.leftQueued ? 1 : 0);
    this.leftQueued = false;
    this.rightQueued = false;
    if (dir !== 0) this.toColumn(slotOf(this.index).col + dir);
    else if (this.index !== prev) {
      this.pendingSell = -1;
      Sfx.move();
      this.renderCursor();
    }
    if (this.zQueued) {
      this.zQueued = false;
      if (this.mode === "buy") this.buy();
      else this.sell();
    }
  }

  // same row in the target column (wrapping round the strip), or its last
  // row if that column is shorter; the cursor's page comes along with it
  private toColumn(col: number): void {
    const to = (col + COLUMNS.length) % COLUMNS.length;
    this.index = firstOf(to) + Math.min(slotOf(this.index).row, COLUMNS[to].items.length - 1);
    this.pendingSell = -1;
    Sfx.move();
    this.renderCursor();
  }

  private showPage(): void {
    LIST.forEach((_, i) => {
      const shown = pageOf(i) === this.page;
      this.items[i].setVisible(shown);
      this.icons[i].setVisible(shown);
      this.prices[i].setVisible(shown);
    });
    this.headers.forEach((t, col) => {
      t.setVisible(Math.floor(col / 2) === this.page);
    });
    this.pager.setText(`< ${this.page + 1}/${PAGES} >`);
    this.keeper.show(COLUMNS[this.page * 2].items.length <= SHOP_ROWS - 4);
  }

  private buy(): void {
    const item = LIST[this.index];
    if (item.unlocked && !item.unlocked()) {
      this.refuse(item.lockedMsg ?? "Not for sale yet!");
      return;
    }
    if (item.key && GameState.inventory[item.key] > 0) {
      this.refuse("Already owned!");
      return;
    }
    // "Tonics add no more SPD!" 24 glyphs, "Your tonics will reach the REGEN
    // cap!" 37: both inside the msg line's 59
    if (isTonic(item.invKey) && tonicMaxed(item.invKey)) {
      const label = ATTR_LABEL[TONIC_ATTR[item.invKey]];
      this.refuse(GameState.inventory[item.invKey] > 0 ? `Your tonics will reach the ${label} cap!` : `Tonics add no more ${label}!`);
      return;
    }
    // a consumable at its cap (itemCaps.ts): refused as a full purse's sale is
    if (GameState.itemRoom(item.invKey) <= 0) {
      this.refuse("Bag is full!");
      return;
    }
    const price = shopPrice(item.price);
    if (GameState.gold < price) {
      this.refuse("Not enough gold!");
      return;
    }
    GameState.gold -= price;
    GameState.gainItem(item.invKey);
    // "Antidote Charm equipped!" and "Mythril Shield equipped!", the
    // longest, are 24 glyphs; the info line still says what it does
    const worn = item.key !== undefined && outclassesWorn(item.key);
    if (item.key && worn) GameState.equipToggle(item.key);
    Sfx.buy();
    GameState.save();
    this.showMsg(worn ? `${titleCase(item.name)} equipped!` : item.msg);
    this.refresh();
    // on the icon, at the screen's own pixel: its ring 41px round, within the
    // rows either side and the panel's left edge (the icon at x 136)
    const icon = this.icons[this.index];
    const purse = this.purse();
    this.stage.pick();
    this.stage.pop(icon);
    this.stage.pulse(purse[0], purse[1], 220, 30, 0xffb347);
    this.stage.flow(purse, [icon.x, icon.y], {
      n: coinsFor(price),
      mote: "coin",
      landed: () => {
        this.fx.play(GOLD_BURST, icon.x, icon.y, 1);
        if (worn) this.stage.play(CLASP, icon.x, icon.y).setTint(0xffd166);
      },
    });
  }

  private refuse(text: string): void {
    Sfx.error();
    this.stage.refuse();
    this.showMsg(text);
  }

  // the middle of the gold figure, wherever its digits end
  private purse(): [number, number] {
    return [this.goldText.x - this.goldText.width / 2, this.goldText.y];
  }

  // every so often a glint off the purse
  private shine(): void {
    const [x, y] = this.purse();
    this.stage.play(GLINT, x + (Math.random() - 0.5) * this.goldText.width, y - 8, { add: true }).setTint(0xbfe0ff);
  }

  private sell(): void {
    const item = LIST[this.index];
    const count = GameState.inventory[item.invKey];
    if (count <= 0) {
      this.refuse("Nothing to sell!");
      return;
    }
    // refused whenever the price won't all fit under the cap: at 9998G a
    // 160G MYTHRIL SWORD went for the 1G that did
    if (GameState.gold + sellPrice(item.price) > MAX_GOLD) {
      this.refuse("Gold is full!");
      return;
    }
    // The last copy of a refined piece takes its REFINE level with it (bought
    // back, it starts at +0), so that sale asks for a second Z first: "Its +5
    // will be lost! Z: sell" is 28 glyphs, 392px (x 444..836), inside the
    // touch msg line's 714. A second copy keeps the level, so it sells at once.
    const lost = item.key && count === 1 ? GameState.refineOf(item.key) : 0;
    if (lost > 0 && this.pendingSell !== this.index) {
      this.pendingSell = this.index;
      Sfx.error();
      this.stage.pick();
      this.showMsg(`Its +${lost} will be lost! ${keyNames("Z")}: sell`, CONFIRM_HOLD_MS);
      return;
    }
    this.pendingSell = -1;
    // only unequip when this was the last copy — a duplicate from a quest
    // reward (e.g. a second MYTHRIL SWORD) should stay worn
    if (item.key && count === 1 && GameState.isEquipped(item.key)) GameState.unequip(EQUIP_SLOT[item.key]);
    GameState.inventory[item.invKey] -= 1;
    if (isRefinable(item.invKey) && GameState.inventory[item.invKey] === 0 && !GameState.isEquipped(item.invKey)) {
      delete GameState.refine[item.invKey];
    }
    const gold = GameState.gainGold(sellPrice(item.price));
    Sfx.buy();
    GameState.save();
    this.showMsg(`Sold for ${gold}G!`);
    this.refresh();
    const icon = this.icons[this.index];
    this.stage.pick();
    this.stage.pop(icon);
    if (count === 1) this.stage.play(DUST, icon.x, icon.y);
    const purse = this.purse();
    this.stage.flow([icon.x, icon.y], purse, {
      n: coinsFor(gold),
      mote: "coin",
      landed: () => {
        this.stage.pulse(purse[0], purse[1], 240, 32, 0xffd166);
        this.stage.play(GLINT, purse[0], purse[1] - 8, { add: true }).setTint(0xfff0b0);
      },
    });
  }

  private showMsg(text: string, hold = 1200): void {
    this.msgTimer?.remove();
    this.keeper.say(text);
    this.msg.setText(text);
    this.msgTimer = this.scene.time.addEvent({
      delay: hold,
      // a sale waiting on its second Z lapses with the line that asked
      callback: () => {
        this.msg.setText("");
        this.pendingSell = -1;
      },
    });
  }

  private refresh(): void {
    this.day = econDay();
    // Only buying is discounted (sell prices stay at half the list price),
    // so the tag rides on the buy title alone. "SHOP - MARKET DAY -20%" is
    // 22 x 32 = 704px (x 288..992): clear of the gold readout (x>=1036) and
    // of the touch mode chip (x<=220).
    const market = eventToday()?.kind === "market";
    this.goldText.setText(`G ${GameState.gold}`);
    this.title.setText(this.mode === "sell" ? "SHOP - SELL" : market ? `SHOP - MARKET DAY -${Math.round(MARKET_DISCOUNT * 100)}%` : "SHOP");
    if (this.modeChip) {
      this.modeChip.setText(this.mode === "buy" ? "SELL" : "BUY");
      this.modeChipBack?.setSize(this.modeChip.width + 20, this.modeChip.height + 16);
    }
    for (let i = 0; i < LIST.length; i++) {
      const item = LIST[i];
      if (this.mode === "sell") {
        const count = GameState.inventory[item.invKey];
        const equipped = item.key ? GameState.isEquipped(item.key) : false;
        const color = equipped ? "#ffd166" : count > 0 ? "#ffffff" : DIM_TEXT;
        const worn = equipped ? " (E)" : "";
        const name = count > 0 ? refinedName(item.name, item.invKey) : item.name;
        const labels = count > 0 ? [`${name} (x${count})${worn}`, `${name}${worn}`, name] : [name];
        this.items[i].setFontSize(`${6 * PIXEL}px`);
        for (const label of labels) {
          this.items[i].setText(label);
          if (this.items[i].width <= sellNameW(slotOf(i).col)) break;
        }
        if (this.items[i].width > sellNameW(slotOf(i).col)) this.items[i].setFontSize(`${5 * PIXEL}px`);
        this.items[i].setColor(color);
        this.icons[i].setAlpha(count > 0 ? 1 : ICON_NONE_ALPHA);
        this.prices[i].setText(count > 0 ? `+${sellPrice(item.price)}G` : "NONE").setColor(color);
        continue;
      }
      const locked = item.unlocked ? !item.unlocked() : false;
      const owned = item.key ? GameState.inventory[item.key] > 0 : false;
      // A tonic that would go undrunk reads MAX, before FULL: its bag cap
      // (itemCaps.ts) is the count that drinks its attribute to BOOST_MAX, so
      // a full bag of one is a maxed one, and Z on it says so (buy()).
      const maxed = !locked && tonicMaxed(item.invKey);
      // a consumable the bag is full of (itemCaps.ts) dims as an owned piece does
      const full = !locked && !owned && !maxed && GameState.itemRoom(item.invKey) <= 0;
      const color = locked ? "#9b72f8" : owned || full || maxed ? DIM_TEXT : "#ffffff";
      this.items[i]
        .setFontSize(`${6 * PIXEL}px`)
        .setText(item.name)
        .setColor(color);
      this.icons[i].setAlpha(locked || owned || full || maxed ? ICON_NONE_ALPHA : 1);
      // a market-day price is green, so the cut reads at a glance
      this.prices[i]
        .setText(locked ? "LOCKED" : owned ? "SOLD" : full ? "FULL" : maxed ? "MAX" : `${shopPrice(item.price)}G`)
        .setColor(market && !locked && !owned && !full && !maxed ? "#a3e635" : color);
    }
    this.renderCursor();
  }

  // every cursor move and refresh lands here, so the info line always names
  // what the cursor is on — a LOCKED item included, so the player can see
  // what the boss fight opens up (Z on it still names that boss)
  private renderCursor(): void {
    if (pageOf(this.index) !== this.page) {
      this.stage.sweep(pageOf(this.index) > this.page ? "right" : "left");
      this.page = pageOf(this.index);
      this.showPage();
    }
    const target = this.items[this.index];
    this.cursor.setPosition(target.x - ICON_DX - 26, target.y);
    const item = LIST[this.index];
    this.info.setText(`${item.name}: ${itemInfo(item.invKey)}${capNote(GameState.inventory, item.invKey)}`);
  }

  private close(): void {
    this.active = false;
    this.fx.clear();
    this.keeper.show(false);
    this.stage.close();
    this.dim.setVisible(false);
    this.panel.setVisible(false);
    this.title.setVisible(false);
    this.goldText.setVisible(false);
    this.msg.setVisible(false);
    this.msg.setText("");
    this.info.setVisible(false);
    this.hint.setVisible(false);
    this.modeChip?.setVisible(false);
    this.modeChipBack?.setVisible(false);
    this.msgTimer?.remove();
    for (const t of this.items) t.setVisible(false);
    for (const t of this.icons) t.setVisible(false);
    for (const t of this.prices) t.setVisible(false);
    for (const t of this.headers) t.setVisible(false);
    this.pager.setVisible(false);
    this.cursor.setVisible(false);
  }

  destroy(): void {
    this.fx.clear();
    this.keeper.destroy();
    this.stage.destroy();
    this.dim.destroy();
    this.panel.destroy();
    this.title.destroy();
    this.goldText.destroy();
    this.msg.destroy();
    this.info.destroy();
    this.hint.destroy();
    this.modeChip?.destroy();
    this.modeChipBack?.destroy();
    this.msgTimer?.remove();
    for (const t of this.items) t.destroy();
    for (const t of this.icons) t.destroy();
    for (const t of this.prices) t.destroy();
    for (const t of this.headers) t.destroy();
    this.pager.destroy();
    this.cursor.destroy();
    // keys are shared instances from kb.addKey (same keycode → same object);
    // destroying them would wipe other panels' listeners. Scene shutdown
    // already tears every Key down via KeyboardPlugin.removeAllKeys(true).
  }
}
