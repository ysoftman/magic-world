import Phaser from "phaser";
import * as healAoe from "pixelfx/fx/holy/heal-aoe";
import { ATTR_KEYS, ATTR_LABEL, type AttrKey, BOOST_STEP, levelAttrs } from "../attributes";
import { Sfx } from "../audio";
import { GAME_HEIGHT, GAME_WIDTH, MAX_LEVEL, PIXEL } from "../config";
import { MATERIAL_KEYS, MATERIALS, type MaterialKey } from "../drops";
import { type EquipmentKey, expToNext, GameState, refinedName, TONIC_ATTR, type TonicKey } from "../gameState";
import { capNote } from "../itemCaps";
import { ETHER_MP, HI_POTION_HP, itemInfo, MPOTION_MP, POTION_HP } from "../itemInfo";
import { bodyStyle, DIM_TEXT, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { MAX_MAPS, REGIONS, type TreasureRegion } from "../treasure";
import { type FieldFx, PanelFx } from "./fieldFx";
import { warmOwn } from "./fxKit";
import { bindKeyHint, keyHint, keyNames } from "./Gamepad";
import { CLASP, DRAUGHT, DUST, FALL, FIZZ, GLINT, RISE } from "./panelArt";
import { panelFrame, pickBand } from "./panelFrame";
import { PanelStage } from "./panelStage";
import { coverHudUnder, PANEL_TOP_OVER_HUD, STATUS_HUD_HEIGHT } from "./StatusHud";
import { isTouchDevice } from "./TouchControls";
import { drawTreasureMap } from "./TreasureDig";

type ConsumableKey = "potion" | "mPotion" | "candy" | "hiPotion" | "ether" | "elixir" | "bomb";

interface UseItem {
  label: string;
  key: ConsumableKey;
  kind: "use";
  use(): string;
}
interface EquipItem {
  label: string;
  key: EquipmentKey;
  kind: "equip";
}
// drunk in the bag for good (GameState.useTonic), on a second Z
interface TonicItem {
  label: string;
  key: TonicKey;
  kind: "tonic";
}
// held only for the BLACKSMITH; Z on one says so
interface MaterialItem {
  label: string;
  key: MaterialKey;
  kind: "material";
}
// a held treasure map (treasure.ts), by its place in GameState.treasureMaps
interface MapItem {
  label: string;
  key: "map";
  kind: "map";
  slot: number;
}
type InventoryItem = UseItem | TonicItem | EquipItem | MaterialItem | MapItem;

// a map's region in its own count column, 7 glyphs at most so it ends (x
// 508..676) short of the chart drawn beside it from x=680
const MAP_TAG: Record<TreasureRegion, string> = { town: "TOWN", dungeon: "CAVE", forest: "FOREST", snow: "SNOW", volcano: "VOLCANO" };

// 40, not 44 as before the tonics: ten consumable rows at 44 ran under the
// touch d-pad (see PANEL_TOP)
const INVENTORY_ROW_GAP = 40;

const CONSUMABLES: UseItem[] = [
  {
    label: "POTION",
    key: "potion",
    kind: "use",
    use: () => {
      const healed = Math.min(GameState.effMaxHp() - GameState.player.hp, POTION_HP);
      GameState.player.hp += healed;
      return healed > 0 ? `HP +${healed}!` : "HP is already full!";
    },
  },
  {
    label: "BOMB",
    key: "bomb",
    kind: "use",
    use: () => "Bomb is for battle!",
  },
  {
    label: "MPOTION",
    key: "mPotion",
    kind: "use",
    use: () => {
      const restored = Math.min(GameState.player.maxMp - GameState.player.mp, MPOTION_MP);
      GameState.player.mp += restored;
      return restored > 0 ? `MP +${restored}!` : "MP is already full!";
    },
  },
  {
    label: "CANDY",
    key: "candy",
    kind: "use",
    use: () => "Candy is for battle!",
  },
  {
    label: "HI-POTION",
    key: "hiPotion",
    kind: "use",
    use: () => {
      const healed = Math.min(GameState.effMaxHp() - GameState.player.hp, HI_POTION_HP);
      GameState.player.hp += healed;
      return healed > 0 ? `HP +${healed}!` : "HP is already full!";
    },
  },
  {
    label: "ETHER",
    key: "ether",
    kind: "use",
    use: () => {
      const restored = Math.min(GameState.player.maxMp - GameState.player.mp, ETHER_MP);
      GameState.player.mp += restored;
      return restored > 0 ? `MP +${restored}!` : "MP is already full!";
    },
  },
  {
    label: "ELIXIR",
    key: "elixir",
    kind: "use",
    use: () => {
      GameState.player.hp = GameState.effMaxHp();
      GameState.player.mp = GameState.player.maxMp;
      return "HP and MP fully restored!";
    },
  },
];

// A restore's moment (ui/fieldFx.ts): a seed of light sinks under the used
// item's icon and a ring rolls out from it, plus signs sprouting and floating
// up as it passes (holy/heal-aoe), in the HUD's colour for what came back
// (StatusHud's hp/mp, gold for both). One pixelfx pixel to a screen pixel,
// like the KITCHEN's dish, at half its reach (56): the ring is 114 x 22, under
// the icon and in the 20px gap below its row. The crop keeps the plus signs
// (to 50 over the floor) and cuts the seed's top and its flash's glow under
// the ring, where they reached two rows up and one down: 16 frames, a row of
// 1984x70.
const heal = (key: string, palette: string[]): FieldFx => ({
  key,
  sheet: { fx: healAoe, opts: { palette, reach: 56 }, span: [0.3, 2.2], frames: 16, crop: [66, 54, 190, 124] },
  // its 1.9s at 1.6x: the ring out by 0.6s, the last plus gone with the msg
  ms: 1200,
});
const HEAL_HP = heal("fx-item-hp", ["#052e16", "#14532d", "#166534", "#15803d", "#22c55e", "#4ade80", "#bbf7d0", "#ffffff"]);
const HEAL_MP = heal("fx-item-mp", ["#0c1a3d", "#172554", "#1e3a8a", "#1d4ed8", "#3b82f6", "#60a5fa", "#bfdbfe", "#ffffff"]);
const HEAL_ALL = heal("fx-item-elixir", ["#2a1405", "#5c3008", "#9a5a0e", "#d48e18", "#f5b92c", "#ffde5e", "#fff4bc", "#ffffff"]);
const HEALS: Partial<Record<ConsumableKey, FieldFx>> = {
  potion: HEAL_HP,
  hiPotion: HEAL_HP,
  mPotion: HEAL_MP,
  ether: HEAL_MP,
  elixir: HEAL_ALL,
};
// the floor under an icon: its foot (16 under its middle) and 4 more
const HEAL_FLOOR_DY = 20;
// what flies up from a drink to the figure it fills, and the figures it fills
const RESTORES: Partial<Record<ConsumableKey, { tints: number[]; cells: StatCell[] }>> = {
  potion: { tints: [0x4ade80, 0xbbf7d0], cells: ["hp"] },
  hiPotion: { tints: [0x4ade80, 0xbbf7d0], cells: ["hp"] },
  mPotion: { tints: [0x60a5fa, 0xbfdbfe], cells: ["mp"] },
  ether: { tints: [0x60a5fa, 0xbfdbfe], cells: ["mp"] },
  elixir: { tints: [0xffde5e, 0xfff4bc], cells: ["hp", "mp"] },
};
const TONIC_TINTS: Record<TonicKey, number> = { swiftTonic: 0x7dd3fc, luckTonic: 0xbef264, vitalTonic: 0xf9a8d4 };

const equip = (label: string, key: EquipmentKey): EquipItem => ({ label, key, kind: "equip" });
const tonic = (label: string, key: TonicKey): TonicItem => ({ label, key, kind: "tonic" });
// a second Z drinks a tonic, while the line that asked is up
const CONFIRM_HOLD_MS = 2400;

// Each kind gets its own column (interleaved kinds read as one jumbled list),
// two columns a page. The columns of both pages read as one strip, as in
// BestiaryUI: LEFT/RIGHT past a page's outer column lands on the other page.
// Weapons and body armor share a column, cheapest first, since each pair of
// rows is a choice for the same slot; accessories get their own.
const COLUMNS: Array<{ header: string; items: InventoryItem[] }> = [
  {
    header: "CONSUMABLES",
    items: [...CONSUMABLES, tonic("SWIFT TONIC", "swiftTonic"), tonic("LUCK TONIC", "luckTonic"), tonic("VITAL TONIC", "vitalTonic")],
  },
  { header: "MATERIALS", items: MATERIAL_KEYS.map((key): MaterialItem => ({ label: MATERIALS[key].name, key, kind: "material" })) },
  {
    header: "WEAPONS & ARMOR",
    items: [
      equip("SWORD", "sword"),
      equip("IRON SWORD", "ironSword"),
      equip("MYTHRIL SWORD", "mythrilSword"),
      equip("DRAKE BLADE", "drakeBlade"),
      equip("SHIELD", "shield"),
      equip("IRON SHIELD", "ironShield"),
      equip("MYTHRIL SHIELD", "mythrilShield"),
      equip("GLACIER MAIL", "glacierMail"),
    ],
  },
  {
    header: "ACCESSORIES",
    items: [
      equip("AMULET", "amulet"),
      equip("ANTIDOTE CHARM", "antidoteCharm"),
      equip("EMBER RING", "emberRing"),
      equip("LUCKY CHARM", "luckyCharm"),
      equip("SWIFT RING", "swiftRing"),
      equip("VITAL RING", "vitalRing"),
      equip("LIFE CHARM", "lifeCharm"),
      equip("TALISMAN", "talisman"),
    ],
  },
  // the third page: the maps on the left, the cursor's map drawn on the right
  {
    header: "TREASURE MAPS",
    items: Array.from({ length: MAX_MAPS }, (_, slot): MapItem => ({ label: `MAP ${slot + 1}`, key: "map", kind: "map", slot })),
  },
];
const PAGES = Math.ceil(COLUMNS.length / 2);
const INVENTORY_ITEMS = COLUMNS.flatMap((c) => c.items);
const SLOTS = COLUMNS.flatMap((c, col) => c.items.map((_, row) => ({ col, row })));
const INVENTORY_ROWS = Math.max(...COLUMNS.map((c) => c.items.length));
const firstOf = (col: number): number => COLUMNS.slice(0, col).reduce((n, c) => n + c.items.length, 0);
const pageOf = (i: number): number => Math.floor(SLOTS[i].col / 2);

// Each row is the item's icon (32px, BootScene "icon-<key>"), its name 8px
// after it and its count on a fixed column, so a long label like MYTHRIL
// SHIELD can't push its count into the next column the way one combined
// "LABEL xN" string did. The panel stays 1160 wide so its right edge
// (x=1220) clears the touch menu strip (x>=1222). The longest name (14 x 24 =
// 336px from x=720) ends a glyph (24px) short of its count: at 12px
// "ANTIDOTE CHARMx0" read as one word. The widest count, "x99 E" (5 x 24 =
// 120px, x 1080..1200), keeps 20px inside the panel; in the left column
// (x 520..640) it would reach the right column's cursor (x>=642), but only a
// hand-made save holds 99 of a worn piece — "x1 E" ends at 616, "x99" at 592.
// Worn gear says "E", not "(E)": the 168px of the old "x99 (E)" ran into
// that cursor once the names moved over for the icons; it's gold anyway.
// The height grows with the rows: 124 to the first row, 116 from the last
// row to the bottom (info, message and key lines, as in the shop). The pager
// shares the header row, right aligned: "< PAGE 1/3 >" (12 x 20 = 240px,
// x 940..1180) stays 40px clear of the longest right-column header,
// ACCESSORIES (11 x 20 = 220px from x=680).
const PANEL_W = 1160;
const FIRST_ROW_DY = 124;
const PANEL_H = FIRST_ROW_DY + (INVENTORY_ROWS - 1) * INVENTORY_ROW_GAP + 116;
// The ten consumable rows make it 600 tall. On a keyboard it hangs just under
// the HUD (y 88..688; centred it would start at 60, through the HUD's second
// row). On touch it's pinned over the HUD (statusHud.ts): the last row's
// icon, y 476..508, ends where the d-pad's up arrow (r44 round (150, 552))
// starts, and the right column's 8 rows (to y 428) are far above Z
// (y>=532). The info line sits at y 512..538, the msg at 545..571 and the
// key line at 580..596, as in the shop: the msg bounded by the d-pad's up
// arrow (x<=194) and Z (x>=1078 that high), at bodyStyle(22) 59 glyphs at
// most (826px, x 227..1053); the longest, "Take it to the BLACKSMITH!" and
// "HP and MP are already full!", are 27.
const PANEL_TOP = isTouchDevice() ? PANEL_TOP_OVER_HUD : Math.max(STATUS_HUD_HEIGHT, GAME_HEIGHT / 2 - PANEL_H / 2);
const COL_W = 560;
const NAME_X = GAME_WIDTH / 2 - PANEL_W / 2 + 60;
// a row's icon starts at NAME_X, its name ICON_DX after
const ICON_DX = 40;
const COUNT_DX = 400;
// a map row's region tag, a glyph further in than the counts so "VOLCANO"
// still ends before the chart
const MAP_TAG_DX = 388;
// an icon for none of it (count 0, an empty map slot), dimmed with its name
const ICON_NONE_ALPHA = 0.35;
// A refined piece's name carries its "+3" (refinedName). Past 14 glyphs at
// retroStyle(6) a name runs into its count ("MYTHRIL SHIELD+5", 16 x 24 =
// 384px from x=720, to 1104, over the count from 1080), and the panel can't
// widen (the touch strip), so such a name drops to retroStyle(5): 320px, to
// 1040, a glyph and more short of the count.
const NAME_GLYPHS = 14;
const STATUS_RIGHT_X = GAME_WIDTH / 2 + PANEL_W / 2 - 40;

// The hero's status over the columns, beside the title (left, x 120..280,
// retroStyle(8)): three columns of three stats in retroStyle(4), 16px a
// glyph, y 10..66 under the panel's top (rows at 10, 30 and 50: 4px apart,
// as Press Start 2P has no leading) and 8px over the header row (from 74).
// At (6) only HP/MP and ATK/DEF had room. Each stat is its label, its
// value a glyph after the column's longest label, and the share the hero's
// own level doesn't make, in green a glyph after the value ("ATK 24 (+6)"):
// HP the accessory's max HP, ATK/DEF the gear, its REFINE, the bestiary and
// PARTNER bonuses and a perk (effAtk/effDef over player.atk/def), SPD/CRIT/
// REGEN the gear and the tonics (attrs() over levelAttrs). At their widest:
//   x 384  "LV 30"           "HP 999/999 (+20)" (16 glyphs, to 640) "MP 999/999"
//   x 680  "EXP 759/760"     "ATK 999 (+99)" (13, to 888)           "DEF 999 (+99)"
//   x 924  "SPD   +99% (+99)" (to 1180)  "CRIT  99% (+99)"  "REGEN 99% (+99)"
// 40px between the first two columns, 36 before the third, which ends on
// the columns' right edge (STATUS_RIGHT_X); the second starts where the
// right column's icons do (x 680), 104px clear of the title.
type StatCell = "lv" | "hp" | "mp" | "exp" | "atk" | "def" | AttrKey;
const STAT_TOP = 10;
const STAT_ROW_GAP = 20;
const STAT_GLYPH = 4 * PIXEL;
const STAT_COLUMNS: Array<{ x: number; cells: Array<[StatCell, string]> }> = [
  {
    x: 384,
    cells: [
      ["lv", "LV"],
      ["hp", "HP"],
      ["mp", "MP"],
    ],
  },
  {
    x: NAME_X + COL_W,
    cells: [
      ["exp", "EXP"],
      ["atk", "ATK"],
      ["def", "DEF"],
    ],
  },
  { x: 924, cells: ATTR_KEYS.map((k): [StatCell, string] => [k, ATTR_LABEL[k]]) },
];
const STAT_LABEL = "#8ecbff";
const STAT_VALUE = "#f5f5f5";
const STAT_BONUS = "#86efac";
// The cursor item's "NAME: INFO" line, on its own row between the last item
// row and the msg (8 and 7px apart at bodyStyle(22)'s 26px), so a use/equip
// message never covers it. The longest, a refined sword's "DRAKE BLADE:
// WEAPON, ATK +13 (+5), SEAR: FIGHT MAY BURN", 55 glyphs, is 770px
// (x 255..1025): inside the panel, and on touch (y 512..538) clear of the
// d-pad's up arrow (x<=192 that high) and of Z (x>=1104).
const INFO_Y = PANEL_TOP + PANEL_H - 83;
// The key line under the msg, like every other panel's: without one nothing
// said Z wears a piece. At retroStyle(4) the touch one, 39 glyphs, is 624px
// (x 328..952; on touch y 580..596, clear of the d-pad's right arrow,
// x<=253 that high, of Z, x>=1076, and over ESC, y>=628), the keyboard's 38.
const HINT = (): string => keyHint("HJKL: MOVE   Z: USE/EQUIP   ESC: CLOSE", "D-PAD: MOVE   Z: USE/EQUIP   ESC: CLOSE");
// The chart of the cursor's map (ui/TreasureDig.ts), in the right half of
// the maps page: x 680..1180 under the column header (to y 94) and 16px over
// the info line, less its 6px frame. At 16px a cell the forest's 26 x 18 is
// 416 x 288, the biggest region, centred in 488 x 333.
const MAP_AREA = {
  x: NAME_X + COL_W + 6,
  y: PANEL_TOP + 110 + 6,
  w: STATUS_RIGHT_X - NAME_X - COL_W - 12,
  h: INFO_Y - 16 - PANEL_TOP - 110 - 12,
};

export class InventoryUI {
  private scene: Phaser.Scene;
  private active = false;
  private index = 0;
  private page = 0;

  private dim: Phaser.GameObjects.Rectangle;
  private panel: Phaser.GameObjects.Rectangle;
  private title: PixelText;
  private items: PixelText[] = [];
  private icons: Phaser.GameObjects.Image[] = [];
  private counts: PixelText[] = [];
  private headers: PixelText[] = [];
  private cursor: PixelText;
  // the status grid's labels, values and bonuses (STAT_COLUMNS)
  private statTexts: PixelText[] = [];
  private statValues = {} as Record<StatCell, PixelText>;
  private statBonuses = {} as Record<StatCell, PixelText>;
  private msg: PixelText;
  private info: PixelText;
  private hint: PixelText;
  private pager: PixelText;
  private mapView: Phaser.GameObjects.Graphics;
  private mapTitle: PixelText;
  private msgTimer?: Phaser.Time.TimerEvent;
  // the tonic row waiting on its second Z (see drinkTonic), -1 for none
  private pendingTonic = -1;
  // a restore's ring under the used icon
  private fx: PanelFx;
  private stage: PanelStage;

  private keyUp: Phaser.Input.Keyboard.Key;
  private keyDown: Phaser.Input.Keyboard.Key;
  private keyLeft: Phaser.Input.Keyboard.Key;
  private keyRight: Phaser.Input.Keyboard.Key;
  private keyH: Phaser.Input.Keyboard.Key;
  private keyK: Phaser.Input.Keyboard.Key;
  private keyJ: Phaser.Input.Keyboard.Key;
  private keyL: Phaser.Input.Keyboard.Key;
  private keyZ: Phaser.Input.Keyboard.Key;
  private keyEsc: Phaser.Input.Keyboard.Key;

  private upQueued = false;
  private downQueued = false;
  private leftQueued = false;
  private rightQueued = false;
  private zQueued = false;
  private escQueued = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.fx = new PanelFx(scene, HEAL_HP, HEAL_MP, HEAL_ALL);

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
    // on the left of the status grid, its middle on the grid's (y 38)
    this.title = scene.add
      .pixelText(NAME_X, PANEL_TOP + STAT_TOP + STAT_ROW_GAP + STAT_GLYPH / 2, "ITEMS", retroStyle(8, "#ffd166"))
      .setOrigin(0, 0.5)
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

    const startY = PANEL_TOP + FIRST_ROW_DY;
    INVENTORY_ITEMS.forEach((item, i) => {
      const { col, row } = SLOTS[i];
      const x = NAME_X + (col % 2) * COL_W;
      const y = startY + row * INVENTORY_ROW_GAP;
      this.icons.push(
        scene.add
          .image(x + 16, y, `icon-${item.key}`)
          .setScale(0.5)
          .setScrollFactor(0)
          .setDepth(152)
          .setVisible(false),
      );
      this.items.push(
        scene.add
          .pixelText(x + ICON_DX, y, item.label, retroStyle(6, "#ffffff"))
          .setOrigin(0, 0.5)
          .setScrollFactor(0)
          .setDepth(152)
          .setVisible(false),
      );
      this.counts.push(
        scene.add
          .pixelText(x + (item.kind === "map" ? MAP_TAG_DX : COUNT_DX), y, "x0", retroStyle(6, "#ffffff"))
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
    const band = pickBand(scene, () => this.cursor, { left: 18, right: 538, h: 38 });
    this.stage = new PanelStage(scene, this.panel, { dim: this.dim, band });

    const statText = (x: number, y: number, text: string, color: string): PixelText => {
      const t = scene.add.pixelText(x, y, text, retroStyle(4, color)).setOrigin(0, 0).setScrollFactor(0).setDepth(152).setVisible(false);
      this.statTexts.push(t);
      return t;
    };
    for (const { x, cells } of STAT_COLUMNS) {
      const valueX = x + (Math.max(...cells.map(([, label]) => label.length)) + 1) * STAT_GLYPH;
      cells.forEach(([cell, label], row) => {
        const y = PANEL_TOP + STAT_TOP + row * STAT_ROW_GAP;
        statText(x, y, label, STAT_LABEL);
        this.statValues[cell] = statText(valueX, y, "", STAT_VALUE);
        this.statBonuses[cell] = statText(valueX, y, "", STAT_BONUS);
      });
    }
    this.msg = scene.add
      .pixelText(GAME_WIDTH / 2, PANEL_TOP + PANEL_H - 50, "", bodyStyle(22, "#f5f5f5"))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    this.hint = bindKeyHint(scene.add.pixelText(GAME_WIDTH / 2, PANEL_TOP + PANEL_H - 20, "", retroStyle(4, DIM_TEXT)), HINT)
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
    this.pager = scene.add
      .pixelText(STATUS_RIGHT_X, PANEL_TOP + 84, "", retroStyle(5, "#9f9fd0"))
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    this.mapView = scene.add.graphics().setScrollFactor(0).setDepth(152).setVisible(false);
    // the map's region over its chart, on the header row: "TOWN FIELDS" is
    // 220px from x=680, 40px clear of the pager
    this.mapTitle = scene.add
      .pixelText(NAME_X + COL_W, PANEL_TOP + 84, "", retroStyle(5, "#fdba74"))
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(152)
      .setVisible(false);
    // tapping the pager's left or right half turns the page, as in BestiaryUI
    this.pager.setInteractive({ useHandCursor: true }).on("pointerdown", (p: Phaser.Input.Pointer) => {
      // to the next page's first column, wrapping by pages: by two columns
      // from the cursor's, an odd count of columns turned to the wrong page
      // (from ACCESSORIES ">" went back to the first)
      const pages = Math.ceil(COLUMNS.length / 2);
      const turn = p.x < this.pager.x - this.pager.width / 2 ? -1 : 1;
      if (this.active) this.toColumn(((this.page + turn + pages) % pages) * 2);
    });

    const kb = scene.input.keyboard!;
    this.keyUp = kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.keyDown = kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.keyLeft = kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.keyRight = kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    this.keyH = kb.addKey(Phaser.Input.Keyboard.KeyCodes.H);
    this.keyK = kb.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    this.keyJ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.J);
    this.keyL = kb.addKey(Phaser.Input.Keyboard.KeyCodes.L);
    this.keyZ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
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
    this.keyEsc.on(DOWN, () => {
      this.escQueued = true;
    });
  }

  open(): void {
    this.active = true;
    this.index = 0;
    this.page = 0;
    this.upQueued = false;
    this.downQueued = false;
    this.leftQueued = false;
    this.rightQueued = false;
    this.zQueued = false;
    this.escQueued = false;
    this.dim.setVisible(true);
    this.panel.setVisible(true);
    this.stage.open();
    this.stage.every(1700, () => this.shine());
    this.title.setVisible(true);
    for (const t of this.statTexts) t.setVisible(true);
    this.pendingTonic = -1;
    this.msg.setVisible(true);
    this.info.setVisible(true);
    this.hint.setVisible(true);
    this.pager.setVisible(true);
    this.cursor.setVisible(true);
    this.showPage();
    this.refresh();
    this.fx.warm();
    warmOwn(this.scene, CLASP, FIZZ, DUST, RISE, FALL, GLINT, DRAUGHT);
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
    const prev = this.index;
    if (this.upQueued) {
      this.upQueued = false;
      this.index = (this.index + INVENTORY_ITEMS.length - 1) % INVENTORY_ITEMS.length;
    }
    if (this.downQueued) {
      this.downQueued = false;
      this.index = (this.index + 1) % INVENTORY_ITEMS.length;
    }
    const dir = (this.rightQueued ? 1 : 0) - (this.leftQueued ? 1 : 0);
    this.leftQueued = false;
    this.rightQueued = false;
    if (dir !== 0) {
      this.toColumn(SLOTS[this.index].col + dir);
      return;
    }
    if (this.index !== prev) {
      this.pendingTonic = -1;
      Sfx.move();
      this.renderCursor();
    }
    if (this.zQueued) {
      this.zQueued = false;
      this.useItem();
    }
  }

  private useItem(): void {
    const item = INVENTORY_ITEMS[this.index];
    if (item.kind === "map") {
      this.refuse(GameState.treasureMaps[item.slot] ? "Find the X and press Z!" : "No map here!");
      return;
    }
    if (GameState.inventory[item.key] <= 0) {
      this.refuse("Not owned!");
      return;
    }
    if (item.kind === "material") {
      this.refuse("Take it to the BLACKSMITH!");
      return;
    }
    if (item.kind === "tonic") {
      this.drinkTonic(item.key);
      return;
    }
    if (item.kind === "equip") {
      const was = this.figures();
      const result = GameState.equipToggle(item.key);
      Sfx.buy();
      GameState.save();
      this.showMsg(result);
      this.refresh();
      this.worn(GameState.isEquipped(item.key), was);
      return;
    }
    switch (item.key) {
      case "candy":
        this.refuse("Candy is for battle!");
        return;
      case "bomb":
        this.refuse("Bomb is for battle!");
        return;
      case "potion":
      case "hiPotion":
        if (GameState.player.hp >= GameState.effMaxHp()) {
          this.refuse("HP is already full!");
          return;
        }
        break;
      case "mPotion":
      case "ether":
        if (GameState.player.mp >= GameState.player.maxMp) {
          this.refuse("MP is already full!");
          return;
        }
        break;
      case "elixir":
        if (GameState.player.hp >= GameState.effMaxHp() && GameState.player.mp >= GameState.player.maxMp) {
          this.refuse("HP and MP are already full!");
          return;
        }
        break;
    }
    const was = this.figures();
    GameState.inventory[item.key] -= 1;
    const result = item.use();
    Sfx.buy();
    GameState.save();
    this.showMsg(result);
    this.refresh();
    const heal = HEALS[item.key];
    const icon = this.icons[this.index];
    if (heal) this.fx.play(heal, icon.x, icon.y + HEAL_FLOOR_DY, 1);
    const drink = RESTORES[item.key];
    if (!drink) return;
    this.stage.pick();
    this.stage.pop(icon);
    this.stage.play(FIZZ, icon.x, icon.y).setTint(drink.tints[1]);
    for (const cell of drink.cells) {
      const to = this.statValues[cell];
      this.stage.flow([icon.x, icon.y], [to.x + 24, to.y + 8], {
        n: 9,
        tints: drink.tints,
        ms: 520,
        landed: () => this.tellStats(was, [cell]),
      });
    }
    if (GameState.inventory[item.key] === 0) this.stage.play(DUST, icon.x, icon.y);
  }

  private refuse(text: string): void {
    Sfx.error();
    this.stage.refuse();
    this.showMsg(text);
  }

  // A piece on: clasps close round its icon, and what it does to the hero
  // rises or falls beside those figures. Off: dust, and the same.
  private worn(on: boolean, was: Record<StatCell, [string, number]>): void {
    const icon = this.icons[this.index];
    this.stage.pick();
    this.stage.pop(icon);
    if (on) this.stage.play(CLASP, icon.x, icon.y).setTint(0xffd166);
    else this.stage.play(DUST, icon.x, icon.y);
    this.tellStats(was);
  }

  /** A light behind each figure that is not what it was, and which way it went in the gutter before its label. */
  private tellStats(was: Record<StatCell, [string, number]>, cells?: StatCell[]): void {
    const now = this.figures();
    // "90/190" by both its halves: a charm taken off lowers only the second
    const size = (figure: string): number => figure.split("/").reduce((n, part) => n + Number.parseInt(part, 10), 0);
    for (const cell of cells ?? (Object.keys(now) as StatCell[])) {
      const [before, after] = [was[cell], now[cell]];
      if (before[0] === after[0]) continue;
      const up = size(after[0]) > size(before[0]);
      const v = this.statValues[cell];
      const label = STAT_COLUMNS.find((c) => c.cells.some(([k]) => k === cell));
      if (!label) continue;
      const [l, r] = [label.x, v.x + v.width];
      this.stage.pulse((l + r) / 2, v.y + 8, (r - l) * 1.35, 18, up ? 0x4ade80 : 0xff6b6b, 800);
      this.stage.play(up ? RISE : FALL, l - 14, v.y + 8);
    }
  }

  // every so often a glint on one of the worn pieces on the page
  private shine(): void {
    const worn = this.icons.filter((icon, i) => {
      const item = INVENTORY_ITEMS[i];
      return icon.visible && item.kind === "equip" && GameState.isEquipped(item.key);
    });
    const icon = worn[Math.floor(Math.random() * worn.length)];
    if (icon) this.stage.play(GLINT, icon.x + 9, icon.y - 9, { add: true }).setTint(0xfff0b0);
  }

  private showMsg(text: string, hold = 1200): void {
    this.msgTimer?.remove();
    this.msg.setText(text);
    this.msgTimer = this.scene.time.addEvent({
      delay: hold,
      // a tonic waiting on its second Z lapses with the line that asked
      callback: () => {
        this.msg.setText("");
        this.pendingTonic = -1;
      },
    });
  }

  // A tonic is a permanent rise (GameState.useTonic) bought dear (thousands
  // of gold, shopItems.ts), so the first Z only says what it does and a
  // second drinks it: "REGEN +1% for good? Z: drink" is 29 glyphs, "Tonics
  // add no more: REGEN is at +2%" 35 (490px), both inside the msg line's 59.
  // At the tonics' limit (BOOST_MAX) nothing is spent and it says so at once.
  private drinkTonic(key: TonicKey): void {
    const attr = TONIC_ATTR[key];
    const label = ATTR_LABEL[attr];
    if (GameState.boostRoom(attr) <= 0) {
      this.refuse(`Tonics add no more: ${label} is at +${GameState.boosts[attr]}%`);
      return;
    }
    if (this.pendingTonic !== this.index) {
      this.pendingTonic = this.index;
      Sfx.move();
      this.stage.pick();
      this.showMsg(
        `${label} +${Math.min(BOOST_STEP[attr], GameState.boostRoom(attr))}% for good? ${keyNames("Z")}: drink`,
        CONFIRM_HOLD_MS,
      );
      return;
    }
    this.pendingTonic = -1;
    const was = this.figures();
    const rise = GameState.useTonic(key);
    if (rise <= 0) {
      this.refuse("Not owned!");
      return;
    }
    Sfx.buy();
    GameState.save();
    this.showMsg(`${label} +${rise}% for good!`);
    this.refresh();
    const icon = this.icons[this.index];
    this.fx.play(HEAL_ALL, icon.x, icon.y + HEAL_FLOOR_DY, 1);
    this.stage.pick();
    this.stage.pop(icon);
    this.stage.play(DRAUGHT, icon.x, icon.y).setTint(TONIC_TINTS[key]);
    const to = this.statValues[attr];
    this.stage.flow([icon.x, icon.y], [to.x + 24, to.y + 8], {
      n: 16,
      tints: [TONIC_TINTS[key], 0xffffff],
      ms: 680,
      spread: 420,
      landed: () => this.tellStats(was, [attr]),
    });
  }

  // the status grid's figures (STAT_COLUMNS), each with the share that isn't the level's
  private figures(): Record<StatCell, [string, number]> {
    const p = GameState.player;
    const a = GameState.attrs();
    const own = levelAttrs(p.level);
    const maxHp = GameState.effMaxHp();
    const atk = GameState.effAtk();
    const def = GameState.effDef();
    return {
      lv: [`${p.level}`, 0],
      hp: [`${p.hp}/${maxHp}`, maxHp - p.maxHp],
      mp: [`${p.mp}/${p.maxMp}`, 0],
      exp: [p.level >= MAX_LEVEL ? "MAX" : `${p.exp}/${expToNext(p.level)}`, 0],
      atk: [`${atk}`, atk - p.atk],
      def: [`${def}`, def - p.def],
      spd: [`+${a.spd}%`, a.spd - own.spd],
      crit: [`${a.crit}%`, a.crit - own.crit],
      regen: [`${a.regen}%`, a.regen - own.regen],
    };
  }

  // each bonus a glyph after its value
  private refreshStats(): void {
    for (const [cell, [value, bonus]] of Object.entries(this.figures()) as Array<[StatCell, [string, number]]>) {
      const v = this.statValues[cell].setText(value);
      this.statBonuses[cell].setText(bonus > 0 ? `(+${bonus})` : "").setX(v.x + (value.length + 1) * STAT_GLYPH);
    }
  }

  private refresh(): void {
    this.refreshStats();
    for (let i = 0; i < INVENTORY_ITEMS.length; i++) {
      const item = INVENTORY_ITEMS[i];
      if (item.kind === "map") {
        const map = GameState.treasureMaps[item.slot];
        this.items[i].setColor(map ? "#ffffff" : DIM_TEXT);
        this.icons[i].setAlpha(map ? 1 : ICON_NONE_ALPHA);
        this.counts[i].setText(map ? MAP_TAG[map.region] : "-").setColor(map ? "#ffffff" : DIM_TEXT);
        continue;
      }
      const count = GameState.inventory[item.key];
      const equipped = item.kind === "equip" && GameState.isEquipped(item.key);
      if (item.kind === "equip") {
        const name = refinedName(item.label, item.key);
        this.items[i].setText(name).setFontSize(`${(name.length > NAME_GLYPHS ? 5 : 6) * PIXEL}px`);
      }
      const color = equipped ? "#ffd166" : count > 0 ? "#ffffff" : DIM_TEXT;
      this.items[i].setColor(color);
      this.icons[i].setAlpha(count > 0 ? 1 : ICON_NONE_ALPHA);
      this.counts[i].setText(`x${count}` + (equipped ? " E" : "")).setColor(color);
    }
    this.renderCursor();
  }

  // same row in the target column (wrapping round the strip), or its last
  // row if that column is shorter; the cursor's page comes along with it
  private toColumn(col: number): void {
    const to = (col + COLUMNS.length) % COLUMNS.length;
    this.index = firstOf(to) + Math.min(SLOTS[this.index].row, COLUMNS[to].items.length - 1);
    this.pendingTonic = -1;
    Sfx.move();
    this.renderCursor();
  }

  private showPage(): void {
    this.items.forEach((t, i) => {
      const shown = pageOf(i) === this.page;
      t.setVisible(shown);
      this.icons[i].setVisible(shown);
      this.counts[i].setVisible(shown);
    });
    this.headers.forEach((t, col) => {
      t.setVisible(Math.floor(col / 2) === this.page);
    });
    this.pager.setText(`< PAGE ${this.page + 1}/${PAGES} >`);
  }

  // every cursor move and refresh lands here, so the info line always names
  // what the cursor is on and its page is the one shown
  private renderCursor(): void {
    if (pageOf(this.index) !== this.page) {
      this.stage.sweep((pageOf(this.index) - this.page + PAGES) % PAGES === 1 ? "right" : "left");
      this.page = pageOf(this.index);
      this.showPage();
    }
    const target = this.items[this.index];
    this.cursor.setPosition(target.x - ICON_DX - 26, target.y);
    const item = INVENTORY_ITEMS[this.index];
    if (item.kind !== "map") {
      this.info.setText(`${item.label}: ${itemInfo(item.key)}${capNote(GameState.inventory, item.key)}`);
      this.mapView.setVisible(false);
      this.mapTitle.setVisible(false);
      return;
    }
    // "MAP 1: DIG (Z) AT THE X - TOWN FIELDS" (37 glyphs, 518px), "MAP 1:
    // FOUND ON MONSTERS NOW AND THEN" (37): both inside the info line's 40.
    // The key is named: nothing else said Z is what digs
    const map = GameState.treasureMaps[item.slot];
    this.info.setText(
      map ? `${item.label}: DIG (Z) AT THE X - ${REGIONS[map.region].name}` : `${item.label}: FOUND ON MONSTERS NOW AND THEN`,
    );
    if (map) drawTreasureMap(this.mapView, map, MAP_AREA);
    this.mapView.setVisible(!!map);
    this.mapTitle.setText(map ? REGIONS[map.region].name : "").setVisible(!!map);
  }

  close(): void {
    this.active = false;
    this.dim.setVisible(false);
    this.panel.setVisible(false);
    this.title.setVisible(false);
    for (const t of this.statTexts) t.setVisible(false);
    this.pendingTonic = -1;
    this.msg.setVisible(false);
    this.msg.setText("");
    this.info.setVisible(false);
    this.hint.setVisible(false);
    this.pager.setVisible(false);
    this.mapView.setVisible(false);
    this.mapTitle.setVisible(false);
    this.msgTimer?.remove();
    this.fx.clear();
    this.stage.close();
    for (const t of this.items) t.setVisible(false);
    for (const t of this.counts) t.setVisible(false);
    for (const t of this.icons) t.setVisible(false);
    for (const t of this.headers) t.setVisible(false);
    this.cursor.setVisible(false);
  }

  destroy(): void {
    this.dim.destroy();
    this.panel.destroy();
    this.title.destroy();
    for (const t of this.statTexts) t.destroy();
    this.msg.destroy();
    this.info.destroy();
    this.hint.destroy();
    this.pager.destroy();
    this.mapView.destroy();
    this.mapTitle.destroy();
    this.msgTimer?.remove();
    this.fx.clear();
    this.stage.destroy();
    for (const t of this.items) t.destroy();
    for (const t of this.counts) t.destroy();
    for (const t of this.icons) t.destroy();
    for (const t of this.headers) t.destroy();
    this.cursor.destroy();
    // keys are shared instances from kb.addKey (same keycode → same object);
    // destroying them would wipe other panels' listeners. Scene shutdown
    // already tears every Key down via KeyboardPlugin.removeAllKeys(true).
  }
}
