import type Phaser from "phaser";
import { ATTR_LABEL, type AttrKey, type Attrs } from "../attributes";
import type { BoardState } from "../boardRank";
import { GAME_WIDTH } from "../config";
import { MEALS } from "../cooking";
import { clock, expToNext, GameState, isNight, type QuestState } from "../gameState";
import { currentObjective } from "../objective";
import { ART_PX, gridOutline, makeTexture, type PixelMap, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { BLESSINGS } from "../shrine";
import { type Region, type Weather, weatherToday } from "../weather";
import { FRAME_LINE } from "./panelFrame";

export const STATUS_HUD_HEIGHT = 88;
export const STATUS_HUD_TOAST_Y = STATUS_HUD_HEIGHT + 12;
// Where a panel that reaches up into the HUD may start, so its top edge cuts
// no line of HUD glyphs (row 1 at y 14..34, row 2 at 58..78) in half: over
// both rows, or in the gap under row 1. At 28 and 61 the edge sliced through
// a row and left half-letters showing above the panel.
export const PANEL_TOP_OVER_HUD = 8;
export const PANEL_TOP_UNDER_HUD_ROW1 = 40;

/**
 * For a panel whose top is PANEL_TOP_UNDER_HUD_ROW1 and which is narrower
 * than the HUD (1160 of its 1232): the HUD's own ground over its second row
 * (y 40..86, inside its outline), to go under the panel's dim. Without it
 * the row's two ends stood out beside the panel as cut words, "SL" of
 * SLIMES 0/5 on the left and the "6" of a blessing's GREED 6 on the right.
 * Shown and hidden with the panel, by showHudRow2Cover (not while the HUD is
 * hidden: there is no row to cover, only the map).
 */
export function hudRow2Cover(scene: Phaser.Scene): Phaser.GameObjects.Rectangle {
  const top = PANEL_TOP_UNDER_HUD_ROW1;
  const h = STATUS_HUD_HEIGHT - 2 - top;
  return scene.add
    .rectangle(GAME_WIDTH / 2, top + h / 2, GAME_WIDTH - 4, h, 0x0b0b2b, 1)
    .setScrollFactor(0)
    .setDepth(149.9)
    .setVisible(false);
}
export const showHudRow2Cover = (cover: Phaser.GameObjects.Rectangle): void => {
  cover.setVisible(GameState.hudVisible);
};

/**
 * For a panel whose top is PANEL_TOP_OVER_HUD and which is narrower than the
 * HUD: the HUD's own ground over both its rows (y 4..86, under the accent
 * line), under the panel's `dim` and shown whenever that is. Without it the
 * rows' ends stood out either side of the panel as cut words: the hero's
 * name and "SEE E" of SEE ELDER on the left, the clock's last digits and the
 * sun on the right.
 */
export function coverHudUnder(scene: Phaser.Scene, dim: Phaser.GameObjects.Rectangle): void {
  const top = 4;
  const h = STATUS_HUD_HEIGHT - 2 - top;
  const cover = scene.add
    .rectangle(GAME_WIDTH / 2, top + h / 2, GAME_WIDTH - 4, h, 0x0b0b2b, 1)
    .setScrollFactor(0)
    .setDepth(149.9)
    .setVisible(false);
  const follow = (): void => {
    cover.setVisible(dim.visible && GameState.hudVisible);
  };
  scene.events.on("postupdate", follow);
  scene.events.once("shutdown", () => scene.events.off("postupdate", follow));
}

// The single quest slot shows whichever chapter is currently open: the label
// of objective.ts's current step, the same walk of the chain the minimap's
// marker follows. Exported for the title screen's save card, which passes the
// save's own caught list rather than the live one, and null for the board's
// standing, which a card doesn't know (objective.ts).
export function questLabel(q: QuestState, caught: readonly string[] = GameState.caught, board: BoardState | null = GameState): string {
  return currentObjective(q, caught, board).label;
}

const COLORS = {
  name: "#ffffff",
  lv: "#fbbf24",
  hp: "#4ade80",
  mp: "#60a5fa",
  gold: "#fde047",
  time: "#e2e8f0",
  quest: "#fb923c",
  caught: "#67e8f9",
  meal: "#fdba74",
  blessing: "#c4b5fd",
  // the hero's stats on row 2: the bag's label blue (InventoryUI) and white
  statLabel: "#8ecbff",
  statValue: "#f5f5f5",
};

// Every line is retroStyle(4): a glyph 16px square, its dots 2px as the
// art's cells (retroStyle(5)'s 2.5px dots came out 2 and 3px). At (5) the
// two rows were full, with no room for ATK, DEF, SPD, CRIT and REGEN. Each
// row's glyphs sit in the middle of its band: y 16..32 in row 1's 14..34,
// 60..76 in row 2's 58..78, so neither PANEL_TOP_* edge (8, 40) cuts one.
const HUD_FONT = 4;
const GLYPH = HUD_FONT * 4;
const ROW1_Y = 16;
const ROW2_Y = 60;
// Two halves at their widest, 32px apart, from 24px side margins. The hero's
// half, x 24..712:
//   row 1  name (12 glyphs, 24..216), LV (right at 328, "LV 30" from 248),
//          HP 360..520 and MP 552..712 ("HP 999/999", 10 glyphs)
//   bars   y 44..50: EXP under the name and LV (24..328, the LV's gold),
//          HP and MP under theirs (160px, as wide as "HP 999/999")
//   row 2  ATK DEF SPD CRIT REGEN (STAT_SLOTS, 24..712)
// The world's half, x 744..1256:
//   row 1  G 744..840 ("G 9999"), CAUGHT 872..1016 ("CAUGHT 99"), the clock
//          right at 1184 ("12:00" from 1104), the sky icon 1224..1256
//   row 2  the quest 744..904 ("JOBS 12/20", 10 glyphs), the meal's tag right
//          at 1256 ("FEAST 14", MEAL_LEFT_MAX: 1128..1256), a blessing's
//          ("GREED 6") 24px left of it (992..1104) or in its place alone
const NAME_X = 24;
const LV_RIGHT = 328;
const HP_X = 360;
const MP_X = 552;
const GOLD_X = 744;
const CAUGHT_X = 872;
const CLOCK_RIGHT = 1184;
const QUEST_X = 744;
const EXP_BAR_X = NAME_X;
const EXP_BAR_W = LV_RIGHT - NAME_X;
const MEAL_TAG_RIGHT = 1256;
const MEAL_TAG_W = 8 * GLYPH;
const TAG_GAP = 24;

// Row 2's hero stats, each its label and its value at a fixed x, so the line
// keeps still as the figures change. Laid out at their widest, "ATK 999",
// "DEF 999", "SPD +99%", "CRIT 99%" and "REGEN 99%", a glyph apart: ATK
// 24..136, DEF 152..264, SPD 280..408, CRIT 424..552, REGEN 568..712, under
// the name .. MP of row 1 to the pixel. Label and value in two colours, so
// "ATK 999 DEF 999" reads as two stats and not one run of words.
type StatKey = "atk" | "def" | AttrKey;
const STAT_WIDEST: Array<[StatKey, string, string]> = [
  ["atk", "ATK", "999"],
  ["def", "DEF", "999"],
  ["spd", ATTR_LABEL.spd, "+99%"],
  ["crit", ATTR_LABEL.crit, "99%"],
  ["regen", ATTR_LABEL.regen, "99%"],
];
const STAT_SLOTS: Array<{ key: StatKey; label: string; x: number; valueX: number }> = [];
for (let x = NAME_X, i = 0; i < STAT_WIDEST.length; i++) {
  const [key, label, widest] = STAT_WIDEST[i];
  const valueX = x + (label.length + 1) * GLYPH;
  STAT_SLOTS.push({ key, label, x, valueX });
  x = valueX + (widest.length + 1) * GLYPH;
}
// the figure in each stat's slot: SPD a rise on the gauge (+0% at Lv1), the
// others as they are
function statFigures(atk: number, def: number, a: Attrs): Record<StatKey, string> {
  return { atk: `${atk}`, def: `${def}`, spd: `+${a.spd}%`, crit: `${a.crit}%`, regen: `${a.regen}%` };
}

// Day/night indicator icons: 16-cell grids baked through Scale2x to 64px and
// drawn at half that, so each Scale2x cell is one screen pixel, as the item
// icons are (BootScene "icon-<key>"). Lit from the top left. A yellow sun with
// rays, a pale crescent moon with one star. Drawn as a right-anchored image
// on row 1 so it can't overlap the GOLD segment.
const SUN_ROWS = [
  "................",
  ".......RR.......",
  "..R....RR....R..",
  "...R........R...",
  "......yyYY......",
  ".....yyYYYY.....",
  "....yyYYYYYY....",
  ".RR.yYYYYYYY.RR.",
  ".RR.YYYYYYYO.RR.",
  "....YYYYYYOO....",
  ".....YYYYOO.....",
  "......YOOO......",
  "...R........R...",
  "..R....RR....R..",
  ".......RR.......",
  "................",
];
const SUN_PALETTE: PixelMap = { y: 0xfef9c3, Y: 0xfde047, O: 0xf59e0b, R: 0xfbbf24 };

const MOON_ROWS = [
  "................",
  "........MMm.....",
  "......MMmmmd....",
  ".....MMmmd......",
  "....MMmmd.......",
  "...MMmmd........",
  "...Mmmmd...S....",
  "...Mmmd...SSS...",
  "...mmmd....S....",
  "...mmmmd........",
  "...mmmdd........",
  "....mmmdd.......",
  ".....mmddd......",
  "......mmdddd....",
  "........ddd.....",
  "................",
];
const MOON_PALETTE: PixelMap = { M: 0xf8fafc, m: 0xcbd5e1, d: 0x94a3b8, S: 0xfde68a };

// Weather takes the sun/moon's slot (same 32px, same spot) whenever the sky
// isn't clear: a cloud with rain, a storm cloud with a bolt, a snowflake, a
// cloud with gusts and flakes for a blizzard, an ash cloud with an ember. The
// same art day and night — on a rainy night the cloud is the sky, not the
// moon, and the clock beside it already says which half of the day it is.
// Falling bits of one colour never touch corner to corner, or Scale2x joins
// them into slashes; the rain's streaks do, on purpose.
const CLOUD_ROWS = [
  "................",
  "......hhhh......",
  ".....hWWWWs.....",
  "..hh.hWWWWWs....",
  ".hWWhWWWWWWW.hs.",
  ".hWWWWWWWWWWWWs.",
  ".WWWWWWWWWWWWWs.",
  ".sWWWWWWWWWWsss.",
  "..GGGGGGGGGGGG..",
];
const PALE_CLOUD: PixelMap = { h: 0xf8fafc, W: 0xe2e8f0, s: 0xcbd5e1, G: 0x94a3b8 };
const WEATHER_ICONS: Partial<Record<Weather, { key: string; rows: string[]; palette: PixelMap }>> = {
  rain: {
    key: "wx-rain",
    rows: [
      ...CLOUD_ROWS,
      "................",
      "....B...B...B...",
      "...B...B...B....",
      "................",
      "..B...B...B...B.",
      ".B...B...B...B..",
      "................",
    ],
    palette: { ...PALE_CLOUD, B: 0x60a5fa },
  },
  storm: {
    key: "wx-storm",
    rows: [
      ...CLOUD_ROWS,
      ".......YY.......",
      "......YY........",
      ".....YYYYY......",
      "..B.....YY...B..",
      ".B.....YY...B...",
      ".......Y........",
      "................",
    ],
    palette: { h: 0x94a3b8, W: 0x64748b, s: 0x475569, G: 0x334155, Y: 0xfde047, B: 0x60a5fa },
  },
  snow: {
    key: "wx-snow",
    rows: [
      "................",
      ".......C........",
      "......cCc.......",
      "..c....C....c...",
      "...C...C...C....",
      "....C..C..C.....",
      ".....C.C.C......",
      ".c....CCC....c..",
      ".cCCCCCWCCCCCc..",
      ".c....CCC....c..",
      ".....C.C.C......",
      "....C..C..C.....",
      "...C...C...C....",
      "..c....C....c...",
      "......cCc.......",
      ".......C........",
    ],
    palette: { C: 0xbae6fd, c: 0x7dd3fc, W: 0xffffff },
  },
  blizzard: {
    key: "wx-blizzard",
    rows: [
      ...CLOUD_ROWS,
      "................",
      ".wwwwwwww...S...",
      ".........w......",
      "..S....ww...S...",
      "...............S",
      "....S..wwwwwww..",
      "..............w.",
    ],
    palette: { ...PALE_CLOUD, S: 0xffffff, w: 0x7dd3fc },
  },
  ashfall: {
    key: "wx-ash",
    rows: [
      ...CLOUD_ROWS,
      "................",
      "..g.....e...g...",
      "........e.......",
      "....g..eEe....g.",
      ".e......e..g....",
      "...g........e...",
      "..........g.....",
    ],
    palette: { h: 0xa8a29e, W: 0x78716c, s: 0x57534e, G: 0x44403c, g: 0xa8a29e, e: 0xf97316, E: 0xfde68a },
  },
};

// Scene key -> weather region. Scenes without a sky (or a HUD that isn't in
// this list) keep the plain sun/moon, which is also what the cave's "none" is.
const SCENE_REGION: Record<string, Region> = {
  Town: "town",
  Forest: "forest",
  Snow: "snow",
  Dungeon: "dungeon",
  Volcano: "volcano",
};

function skyIcon(weather: Weather | null, night: boolean): string {
  return (weather && WEATHER_ICONS[weather]?.key) ?? (night ? "moon" : "sun");
}

// How much of a `width`px bar `cur` of `max` fills, as its x scale: its end on
// the 2px art grid, and never at odds with the figures beside it. Anything
// over 0 shows a cell (HP 1/999 rounded to an empty bar) and anything short
// of full leaves one dark (998/999 rounded to a full one).
export function barShare(cur: number, max: number, width: number): number {
  const all = Math.round(width / ART_PX);
  if (max <= 0 || cur <= 0) return 0;
  if (cur >= max) return 1;
  return Math.min(all - 1, Math.max(1, Math.round((cur / max) * all))) / all;
}
// the dark bar a gauge fills, so how far a full one reaches shows
export const BAR_TRACK = 0x2a2a4a;
// as wide as "HP 999/999" over them (10 glyphs)
const STAT_BAR_W = 10 * GLYPH;
// the gauges' line between the rows, y 44..50: 6px, as a 5px bar was half an
// art cell off the 2px grid
const BAR_Y = 47;
const BAR_H = 6;

// The HUD's text lines, each a PixelText at a fixed place (see the layout
// above); the stats' labels and values follow as STAT_SLOTS pairs.
type Line = "name" | "lv" | "hp" | "mp" | "gold" | "caught" | "clock" | "quest" | "meal" | "blessing";
const LINES: Array<[Line, x: number, y: number, color: string, originX: number]> = [
  ["name", NAME_X, ROW1_Y, COLORS.name, 0],
  ["lv", LV_RIGHT, ROW1_Y, COLORS.lv, 1],
  ["hp", HP_X, ROW1_Y, COLORS.hp, 0],
  ["mp", MP_X, ROW1_Y, COLORS.mp, 0],
  ["gold", GOLD_X, ROW1_Y, COLORS.gold, 0],
  ["caught", CAUGHT_X, ROW1_Y, COLORS.caught, 0],
  ["clock", CLOCK_RIGHT, ROW1_Y, COLORS.time, 1],
  ["quest", QUEST_X, ROW2_Y, COLORS.quest, 0],
  ["meal", MEAL_TAG_RIGHT, ROW2_Y, COLORS.meal, 1],
  ["blessing", MEAL_TAG_RIGHT, ROW2_Y, COLORS.blessing, 1],
];

// Compact top-of-screen overlay: the hero's name, level, HP/MP and stats on
// the left half, gold, catches, the clock and sky, the quest and the meal and
// blessing tags on the right, the EXP, HP and MP gauges between the rows.
// Everything is scroll-locked and drawn above the night/dungeon overlays so
// it stays legible.
export class StatusHud {
  private scene: Phaser.Scene;
  private panel!: Phaser.GameObjects.Rectangle;
  private accent!: Phaser.GameObjects.Rectangle;
  private hpBar!: Phaser.GameObjects.Rectangle;
  private mpBar!: Phaser.GameObjects.Rectangle;
  private expBar!: Phaser.GameObjects.Rectangle;
  private barTracks: Phaser.GameObjects.Rectangle[] = [];
  private dayNightIcon!: Phaser.GameObjects.Image;
  private region: Region | null;
  private lastIcon = "";
  private lines = {} as Record<Line, PixelText>;
  private statValues = {} as Record<StatKey, PixelText>;
  private texts: PixelText[] = [];
  private lastTexts = new Map<PixelText, string>();
  private lastColors = new Map<PixelText, string>();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.region = SCENE_REGION[scene.scene.key] ?? null;
    // opaque: at 0.6 the map's name tags under it ("HOME", "FARM",
    // "FISHING") read as part of the HUD — "QA HOME" beside the hero's name —
    // and even at 0.92 they still showed through. Its outline 2px on the
    // screen's 2px grid as the art's cells (was 1px): the band still y 0..88,
    // its edges at x 1, 1279 and y -1, 87, the line along the foot y 86..88
    this.panel = gridOutline(
      scene.add
        .rectangle(GAME_WIDTH / 2, STATUS_HUD_HEIGHT / 2 - 1, GAME_WIDTH - 2, STATUS_HUD_HEIGHT, 0x0b0b2b, 1)
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(110),
      FRAME_LINE,
    );
    this.accent = scene.add.rectangle(0, 0, GAME_WIDTH, 4, 0xfbbf24, 0.9).setOrigin(0, 0).setScrollFactor(0).setDepth(111);

    this.makeDayNightTextures();
    // centred on row 1's glyphs (y 24): 32px, y 8..40, so neither
    // PANEL_TOP_* edge cuts it either
    this.dayNightIcon = scene.add
      .image(GAME_WIDTH - 24, ROW1_Y + GLYPH / 2, "sun")
      .setOrigin(1, 0.5)
      .setScale(0.5)
      .setScrollFactor(0)
      .setDepth(111);

    for (const [line, x, y, color, originX] of LINES) this.lines[line] = this.addText(x, y, color, originX);
    for (const slot of STAT_SLOTS) {
      this.addText(slot.x, ROW2_Y, COLORS.statLabel).setText(slot.label);
      this.statValues[slot.key] = this.addText(slot.valueX, ROW2_Y, COLORS.statValue);
    }

    // Each gauge on a dark track as long as a full one, so how far it has to
    // go shows: bare and short, a full bar under "HP 900/900" read as not full.
    const bar = (x: number, w: number, color: number): Phaser.GameObjects.Rectangle =>
      scene.add.rectangle(x, BAR_Y, w, BAR_H, color, 1).setOrigin(0, 0.5).setScrollFactor(0).setDepth(110);
    this.barTracks = [bar(EXP_BAR_X, EXP_BAR_W, BAR_TRACK), bar(HP_X, STAT_BAR_W, BAR_TRACK), bar(MP_X, STAT_BAR_W, BAR_TRACK)];
    // EXP in the LV's gold: under the level it fills toward, and not the HP
    // bar's green beside it
    this.expBar = bar(EXP_BAR_X, EXP_BAR_W, 0xfbbf24);
    this.hpBar = bar(HP_X, STAT_BAR_W, 0x4ade80);
    this.mpBar = bar(MP_X, STAT_BAR_W, 0x60a5fa);

    this.setVisible(GameState.hudVisible);
    this.update();
  }

  private makeDayNightTextures(): void {
    // Town and Dungeon scenes both construct a StatusHud, so generate the
    // icon textures only once per game.
    if (!this.scene.textures.exists("sun")) {
      makeTexture(this.scene, "sun", SUN_ROWS, SUN_PALETTE);
    }
    if (!this.scene.textures.exists("moon")) {
      makeTexture(this.scene, "moon", MOON_ROWS, MOON_PALETTE);
    }
    for (const icon of Object.values(WEATHER_ICONS)) {
      if (!this.scene.textures.exists(icon.key)) makeTexture(this.scene, icon.key, icon.rows, icon.palette);
    }
  }

  private addText(x: number, y: number, color: string, originX = 0): PixelText {
    const t = this.scene.add.pixelText(x, y, "", retroStyle(HUD_FONT, color)).setOrigin(originX, 0).setScrollFactor(0).setDepth(111);
    this.texts.push(t);
    return t;
  }

  setVisible(visible: boolean): void {
    this.panel.setVisible(visible);
    this.accent.setVisible(visible);
    for (const t of this.barTracks) t.setVisible(visible);
    this.hpBar.setVisible(visible);
    this.mpBar.setVisible(visible);
    this.expBar.setVisible(visible);
    this.dayNightIcon.setVisible(visible);
    for (const t of this.texts) t.setVisible(visible);
  }

  isVisible(): boolean {
    return this.panel.visible;
  }

  forceRefresh(): void {
    this.lastTexts.clear();
    this.lastColors.clear();
  }

  update(): void {
    const p = GameState.player;
    const q = GameState.quest;
    const maxHp = GameState.effMaxHp();
    const hpRatio = maxHp > 0 ? p.hp / maxHp : 0;
    const hpColor = hpRatio < 0.25 ? "#ef4444" : hpRatio < 0.5 ? "#fbbf24" : COLORS.hp;

    this.set(this.lines.name, p.name);
    this.set(this.lines.lv, `LV ${p.level}`);
    this.set(this.lines.hp, `HP ${p.hp}/${maxHp}`, hpColor);
    this.set(this.lines.mp, `MP ${p.mp}/${p.maxMp}`);
    this.set(this.lines.gold, `G ${GameState.gold}`);
    // species caught, counted as the bestiary's "CAUGHT n/13" counts them —
    // the number of catches (repeats and rare ones too) read 15 beside its
    // 12/13. No "/13": the count alone is the bestiary's to spell out
    this.set(this.lines.caught, `CAUGHT ${GameState.caughtSpecies()}`);
    this.set(this.lines.clock, clock());
    this.set(this.lines.quest, questLabel(q));
    const meal = GameState.meal;
    this.set(this.lines.meal, meal ? `${MEALS[meal.key].tag} ${meal.left}` : "");
    const blessing = GameState.blessing;
    this.set(this.lines.blessing, blessing ? `${BLESSINGS[blessing.key].name} ${blessing.left}` : "");
    this.lines.blessing.setX(MEAL_TAG_RIGHT - (meal ? MEAL_TAG_W + TAG_GAP : 0));
    const figures = statFigures(GameState.effAtk(), GameState.effDef(), GameState.attrs());
    for (const slot of STAT_SLOTS) this.set(this.statValues[slot.key], figures[slot.key]);

    // Re-read every frame, swapped only on a change: weatherToday() is a hash
    // of the day number, so the icon follows the weather over midnight (and
    // a rest() that jumps to the next dawn) with nothing to subscribe to.
    const icon = skyIcon(this.region ? weatherToday(this.region) : null, isNight());
    if (icon !== this.lastIcon) {
      this.lastIcon = icon;
      this.dayNightIcon.setTexture(icon);
    }

    this.hpBar.setScale(barShare(p.hp, maxHp, STAT_BAR_W), 1);
    this.mpBar.setScale(barShare(p.mp, p.maxMp, STAT_BAR_W), 1);
    // its end on the 2px grid: a share of it in whole art cells
    const exp = Math.min(1, Math.max(0, p.exp / expToNext(p.level)));
    this.expBar.setScale(Math.round((exp * EXP_BAR_W) / ART_PX) / (EXP_BAR_W / ART_PX), 1);
  }

  // a line's text and colour, swapped only on a change
  private set(t: PixelText, text: string, color?: string): void {
    if (text === this.lastTexts.get(t) && (color === undefined || color === this.lastColors.get(t))) return;
    this.lastTexts.set(t, text);
    t.setText(text);
    if (color !== undefined) {
      this.lastColors.set(t, color);
      t.setColor(color);
    }
  }
}
