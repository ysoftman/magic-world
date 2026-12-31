import type Phaser from "phaser";
import { ATTR_LABEL, type AttrKey, type Attrs } from "../attributes";
import type { BoardState } from "../boardRank";
import { GAME_WIDTH } from "../config";
import { MEALS } from "../cooking";
import { clock, expToNext, GameState, isNight, type QuestState } from "../gameState";
import { currentObjective } from "../objective";
import { ART_PX, makeTexture, type PixelMap, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { BLESSINGS } from "../shrine";
import { type Region, type Weather, weatherToday } from "../weather";
import { calm, soft } from "./fxKit";
import { EXP_LOOK, easeOut, Gauge, type Groove, HP_LOOK, HudFx, hudBezel, MP_LOOK } from "./hudFx";

export const STATUS_HUD_HEIGHT = 88;
export const STATUS_HUD_TOAST_Y = STATUS_HUD_HEIGHT + 12;
// Where a panel that reaches up into the HUD may start, so its top edge cuts
// no line of HUD glyphs (row 1 at y 14..34, row 2 at 58..78) in half: over
// both rows, or in the gap under row 1. At 28 and 61 the edge sliced through
// a row and left half-letters showing above the panel.
export const PANEL_TOP_OVER_HUD = 8;
export const PANEL_TOP_UNDER_HUD_ROW1 = 40;

// each scene's covers over the HUD (the two below): while one shows, what
// changes waits for the panel to close to move (StatusHud.follow), an arrow
// for a sword put on in the bag among it
const covers = new WeakMap<Phaser.Scene, Set<Phaser.GameObjects.Rectangle>>();
function noteCover(scene: Phaser.Scene, cover: Phaser.GameObjects.Rectangle): Phaser.GameObjects.Rectangle {
  let set = covers.get(scene);
  if (!set) {
    set = new Set();
    covers.set(scene, set);
  }
  const all = set;
  all.add(cover);
  cover.once("destroy", () => all.delete(cover));
  return cover;
}
const covered = (scene: Phaser.Scene): boolean => {
  // (the journal's is in its panel's container, hidden with it)
  for (const c of covers.get(scene) ?? []) if (c.visible && c.parentContainer?.visible !== false) return true;
  return false;
};

/**
 * For a panel whose top is PANEL_TOP_UNDER_HUD_ROW1 and which is narrower
 * than the HUD (1160 of its 1232): the HUD's own ground over its second row
 * (y 40..84, inside its trim), to go under the panel's dim. Without it
 * the row's two ends stood out beside the panel as cut words, "SL" of
 * SLIMES 0/5 on the left and the "6" of a blessing's GREED 6 on the right.
 * Shown and hidden with the panel, by showHudRow2Cover (not while the HUD is
 * hidden: there is no row to cover, only the map).
 */
export function hudRow2Cover(scene: Phaser.Scene): Phaser.GameObjects.Rectangle {
  const top = PANEL_TOP_UNDER_HUD_ROW1;
  const h = STATUS_HUD_HEIGHT - 4 - top;
  return noteCover(
    scene,
    scene.add
      .rectangle(GAME_WIDTH / 2, top + h / 2, GAME_WIDTH - 8, h, 0x0b0b2b, 1)
      .setScrollFactor(0)
      .setDepth(149.9)
      .setVisible(false),
  );
}
export const showHudRow2Cover = (cover: Phaser.GameObjects.Rectangle): void => {
  cover.setVisible(GameState.hudVisible);
};

/**
 * For a panel whose top is PANEL_TOP_OVER_HUD and which is narrower than the
 * HUD: the HUD's own ground over both its rows (y 4..84, inside its
 * trim), under the panel's `dim` and shown whenever that is. Without it the
 * rows' ends stood out either side of the panel as cut words: the hero's
 * name and "SEE E" of SEE ELDER on the left, the clock's last digits and the
 * sun on the right.
 */
export function coverHudUnder(scene: Phaser.Scene, dim: Phaser.GameObjects.Rectangle): void {
  const top = 4;
  const h = STATUS_HUD_HEIGHT - 4 - top;
  const cover = noteCover(
    scene,
    scene.add
      .rectangle(GAME_WIDTH / 2, top + h / 2, GAME_WIDTH - 8, h, 0x0b0b2b, 1)
      .setScrollFactor(0)
      .setDepth(149.9)
      .setVisible(false),
  );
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
const SKY_Y = ROW1_Y + GLYPH / 2;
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

// Each icon's second picture, its cells moved, so the sky's slot is never
// quite still: rain and its kin a step further down, the sun's rays drawn in,
// the moon's star small, the flake's points dimmed, the storm's bolt out.
const SUN_NEXT = [
  "................",
  "................",
  ".......RR.......",
  "...R........R...",
  "......yyYY......",
  ".....yyYYYY.....",
  "....yyYYYYYY....",
  "..R.yYYYYYYY.R..",
  "..R.YYYYYYYO.R..",
  "....YYYYYYOO....",
  ".....YYYYOO.....",
  "......YOOO......",
  "...R........R...",
  ".......RR.......",
  "................",
  "................",
];
const nextRows = (key: string, rows: readonly string[]): string[] => {
  switch (key) {
    case "sun":
      return SUN_NEXT;
    case "moon":
      return rows.map((row, y) => row.replace(/S/g, (ch, x: number) => (x === 11 && y === 7 ? ch : ".")));
    case "wx-rain":
      return [...rows.slice(0, 10), rows[13], rows[14], rows[12], rows[10], rows[11], rows[15]];
    case "wx-storm":
      return rows.map((row, y) => (y < 9 ? row : y === 11 ? "..B..........B.." : y === 12 ? ".B..........B..." : ".".repeat(16)));
    case "wx-snow":
      return rows.map((row) => row.replace(/[cC]/g, (ch) => (ch === "c" ? "C" : "c")));
    case "wx-blizzard":
      return rows.map((row, y) => (y < 10 ? row : `${row.slice(1)}.`));
    default:
      // the ash and its embers, a row down
      return [...rows.slice(0, 10), rows[15], ...rows.slice(10, 15)];
  }
};
const NEXT = "-b";
// how long the first picture shows and the second. The storm's bolt is out
// for a moment, and stays lit with FLASHES off
const SKY_MS: readonly [number, number] = [620, 620];
const STORM_MS: readonly [number, number] = [1700, 260];
// the old icon sinks out, the new one comes up in its place
const SKY_SWAP_MS = 170;
const SKY_SWAP_PX = 10;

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
// the gauges' line between the rows, y 44..50 (6px, three cells: light, body
// and shade), each in a groove a cell out from it, y 42..52
const BAR_TOP = 44;
const BAR_H = 6;
const EXP_BOX: Groove = { x: EXP_BAR_X, y: BAR_TOP, w: EXP_BAR_W, h: BAR_H };
const HP_BOX: Groove = { x: HP_X, y: BAR_TOP, w: STAT_BAR_W, h: BAR_H };
const MP_BOX: Groove = { x: MP_X, y: BAR_TOP, w: STAT_BAR_W, h: BAR_H };
// between the hero's half (to 712) and the world's (from 744)
const RULE_X = 728;

// how the HUD says a change (all of it in hudFx.ts): the figures of gold and
// the EXP bar run from what was last seen to what is, over these times
const GOLD_RUN_MS: readonly [number, number] = [240, 760];
const LEVEL_RUN_MS: readonly [number, number] = [420, 1500];
// a HUD just made (back from a fight) lets the map be seen before it moves
const ENTRY_WAIT_MS = 260;
// this near a level, a glint runs along the EXP bar now and then
const NEAR_LEVEL = 0.85;
const NEAR_LEVEL_MS = 3200;
// under row 2's words, over the HUD's foot
const GLINT_Y = 80;

/**
 * What the HUD last showed, kept past its scene: a fight is another scene,
 * and its field's HUD, made again, runs on from here to what the fight left
 * (gold counted up, EXP run in, the HP lost draining) instead of starting on
 * it. Only for the same hero: another slot's, or a new game, starts still.
 */
interface Seen {
  slot: number;
  name: string;
  gold: number;
  /** the level and the share of the way to the next, as one number */
  level: number;
  hp: number;
  mp: number;
  stats: Record<StatKey, number>;
  quest: string;
  caught: number;
  meal: string;
  blessing: string;
}
let seen: Seen | null = null;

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
  private bezel!: Phaser.GameObjects.Image;
  // the three gauges' fills, drawn into one Graphics when one of them moves
  private fills!: Phaser.GameObjects.Graphics;
  private hp = new Gauge(HP_BOX, HP_LOOK);
  private mp = new Gauge(MP_BOX, MP_LOOK);
  private exp = new Gauge(EXP_BOX, EXP_LOOK);
  private fx: HudFx;
  private dayNightIcon!: Phaser.GameObjects.Image;
  private region: Region | null;
  private lastIcon = "";
  private lines = {} as Record<Line, PixelText>;
  private statValues = {} as Record<StatKey, PixelText>;
  private texts: PixelText[] = [];
  private lastTexts = new Map<PixelText, string>();
  private lastColors = new Map<PixelText, string>();
  // the runs under way: from, to, and how far along
  private goldRun: Run | null = null;
  private levelRun: Run | null = null;
  private wait = ENTRY_WAIT_MS;
  private nearLevel = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.region = SCENE_REGION[scene.scene.key] ?? null;
    // opaque: at 0.6 the map's name tags under it ("HOME", "FARM",
    // "FISHING") read as part of the HUD — "QA HOME" beside the hero's name —
    // and even at 0.92 they still showed through. Its picture (hudBezel) lies
    // over it with the outline, the grooves and the gold line at the top
    this.panel = scene.add
      .rectangle(GAME_WIDTH / 2, STATUS_HUD_HEIGHT / 2, GAME_WIDTH, STATUS_HUD_HEIGHT, 0x0b0b2b, 1)
      .setScrollFactor(0)
      .setDepth(110);
    this.bezel = hudBezel(scene, STATUS_HUD_HEIGHT, RULE_X, [EXP_BOX, HP_BOX, MP_BOX]);
    this.fills = scene.add.graphics().setScrollFactor(0).setDepth(110.2);
    this.fx = new HudFx(scene);

    this.makeDayNightTextures();
    // centred on row 1's glyphs (y 24): 32px, y 8..40, so neither
    // PANEL_TOP_* edge cuts it either
    this.dayNightIcon = scene.add
      .image(GAME_WIDTH - 24, SKY_Y, "sun")
      .setOrigin(1, 0.5)
      .setScale(0.5)
      .setScrollFactor(0)
      .setDepth(111);

    for (const [line, x, y, color, originX] of LINES) this.lines[line] = this.addText(x, y, color, originX);
    for (const slot of STAT_SLOTS) {
      this.addText(slot.x, ROW2_Y, COLORS.statLabel).setText(slot.label);
      this.statValues[slot.key] = this.addText(slot.valueX, ROW2_Y, COLORS.statValue);
    }

    const now = seeNow();
    if (!seen || seen.slot !== now.slot || seen.name !== now.name || seen.level > now.level + 1) seen = now;
    this.showLevel(seen.level);
    this.hp.set(barShare(seen.hp, GameState.effMaxHp(), STAT_BAR_W), true);
    this.mp.set(barShare(seen.mp, GameState.player.maxMp, STAT_BAR_W), true);
    this.set(this.lines.gold, `G ${seen.gold}`);

    this.setVisible(GameState.hudVisible);
    this.update();
  }

  private makeDayNightTextures(): void {
    // Town and Dungeon scenes both construct a StatusHud, so generate the
    // icon textures only once per game.
    const icon = (key: string, rows: string[], palette: PixelMap): void => {
      if (!this.scene.textures.exists(key)) makeTexture(this.scene, key, rows, palette);
      if (!this.scene.textures.exists(key + NEXT)) makeTexture(this.scene, key + NEXT, nextRows(key, rows), palette);
    };
    icon("sun", SUN_ROWS, SUN_PALETTE);
    icon("moon", MOON_ROWS, MOON_PALETTE);
    for (const { key, rows, palette } of Object.values(WEATHER_ICONS)) icon(key, rows, palette);
  }

  private addText(x: number, y: number, color: string, originX = 0): PixelText {
    const t = this.scene.add.pixelText(x, y, "", retroStyle(HUD_FONT, color)).setOrigin(originX, 0).setScrollFactor(0).setDepth(111);
    this.texts.push(t);
    return t;
  }

  setVisible(visible: boolean): void {
    this.panel.setVisible(visible);
    this.bezel.setVisible(visible);
    this.fills.setVisible(visible);
    this.dayNightIcon.setVisible(visible);
    for (const t of this.texts) t.setVisible(visible);
    if (!visible) this.fx.clear();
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
    // a tab back from the background hands over seconds at once
    const dt = Math.min(50, this.scene.game.loop.delta);

    this.set(this.lines.name, p.name);
    this.set(this.lines.hp, `HP ${p.hp}/${maxHp}`, hpColor);
    this.set(this.lines.mp, `MP ${p.mp}/${p.maxMp}`);
    // species caught, counted as the bestiary's "CAUGHT n/13" counts them —
    // the number of catches (repeats and rare ones too) read 15 beside its
    // 12/13. No "/13": the count alone is the bestiary's to spell out
    const caught = GameState.caughtSpecies();
    this.set(this.lines.caught, `CAUGHT ${caught}`);
    this.set(this.lines.clock, clock());
    const quest = questLabel(q);
    this.set(this.lines.quest, quest);
    const meal = GameState.meal;
    this.set(this.lines.meal, meal ? `${MEALS[meal.key].tag} ${meal.left}` : "");
    const blessing = GameState.blessing;
    this.set(this.lines.blessing, blessing ? `${BLESSINGS[blessing.key].name} ${blessing.left}` : "");
    this.lines.blessing.setX(MEAL_TAG_RIGHT - (meal ? MEAL_TAG_W + TAG_GAP : 0));
    const stats = { atk: GameState.effAtk(), def: GameState.effDef(), ...GameState.attrs() };
    const figures = statFigures(stats.atk, stats.def, stats);
    for (const slot of STAT_SLOTS) this.set(this.statValues[slot.key], figures[slot.key]);

    this.stepSky();
    this.follow(
      {
        slot: GameState.saveSlot,
        name: p.name,
        gold: GameState.gold,
        level: levelNow(),
        hp: p.hp,
        mp: p.mp,
        stats: { atk: stats.atk, def: stats.def, spd: stats.spd, crit: stats.crit, regen: stats.regen },
        quest,
        caught,
        meal: meal?.key ?? "",
        blessing: blessing?.key ?? "",
      },
      hpRatio < 0.25,
      dt,
    );
  }

  // Re-read every frame, swapped only on a change: weatherToday() is a hash
  // of the day number, so the icon follows the weather over midnight (and
  // a rest() that jumps to the next dawn) with nothing to subscribe to.
  private stepSky(): void {
    const icon = skyIcon(this.region ? weatherToday(this.region) : null, isNight());
    const image = this.dayNightIcon;
    if (icon !== this.lastIcon) {
      const first = this.lastIcon === "";
      this.lastIcon = icon;
      if (first || calm() || !image.visible) {
        this.scene.tweens.killTweensOf(image);
        image.setTexture(icon).setY(SKY_Y).setAlpha(1);
        return;
      }
      const old = image.texture.key;
      this.scene.tweens.killTweensOf(image);
      this.scene.tweens.add({
        targets: image,
        y: SKY_Y + SKY_SWAP_PX,
        alpha: 0,
        duration: SKY_SWAP_MS,
        ease: "Quad.easeIn",
        onComplete: () => {
          if (image.texture.key === old) image.setTexture(this.lastIcon);
          image.setY(SKY_Y - SKY_SWAP_PX);
          this.scene.tweens.add({ targets: image, y: SKY_Y, alpha: 1, duration: SKY_SWAP_MS, ease: "Quad.easeOut" });
        },
      });
      return;
    }
    if (image.alpha < 1) return;
    const storm = icon === "wx-storm";
    const [on, off] = storm ? STORM_MS : SKY_MS;
    const second = !calm() && !(storm && soft()) && this.scene.time.now % (on + off) >= on;
    const key = second ? icon + NEXT : icon;
    if (image.texture.key !== key) image.setTexture(key);
  }

  // Moves what `now` has changed since the HUD last showed it (`seen`): not
  // while a panel covers the HUD, whose changes play as it closes, and with
  // nothing to see while it is hidden.
  private follow(now: Seen, low: boolean, dt: number): void {
    const was = seen ?? now;
    if (!this.panel.visible) {
      this.goldRun = this.levelRun = null;
      seen = now;
      this.settle(now, low);
      return;
    }
    if (covered(this.scene)) return;
    if (this.wait > 0) {
      this.wait -= dt;
      // the bars' colour and what they stood at, in place from the first frame
      this.hp.set(barShare(was.hp, GameState.effMaxHp(), STAT_BAR_W), true, low);
      this.redraw(dt);
      return;
    }
    seen = now;

    const maxHp = GameState.effMaxHp();
    this.hp.set(barShare(now.hp, maxHp, STAT_BAR_W), calm(), low);
    this.mp.set(barShare(now.mp, GameState.player.maxMp, STAT_BAR_W), calm());

    if (now.gold !== was.gold) {
      const from = this.goldRun ? runAt(this.goldRun) : was.gold;
      this.goldRun = startRun(from, now.gold, Math.log10(Math.abs(now.gold - from) + 1) / 3, GOLD_RUN_MS);
      if (now.gold > was.gold) {
        const w = `${now.gold}`.length * GLYPH;
        this.fx.gold(now.gold - was.gold, GOLD_X, BAR_TOP + BAR_H / 2);
        this.fx.glint("gold", GOLD_X, w + 2 * GLYPH, ROW1_Y + GLYPH + 2, 0xfde047);
      }
    }
    if (this.goldRun) {
      const v = stepRun(this.goldRun, dt);
      if (this.goldRun.t >= 1) this.goldRun = null;
      this.set(this.lines.gold, `G ${Math.round(v)}`);
    } else this.set(this.lines.gold, `G ${now.gold}`);

    if (now.level !== was.level) {
      const from = this.levelRun ? runAt(this.levelRun) : was.level;
      this.levelRun = now.level > from ? startRun(from, now.level, (now.level - from) / 2, LEVEL_RUN_MS) : null;
    }
    if (this.levelRun) {
      const before = Math.floor(runAt(this.levelRun));
      const v = stepRun(this.levelRun, dt);
      if (this.levelRun.t >= 1) this.levelRun = null;
      this.showLevel(v);
      this.exp.light();
      if (Math.floor(v) > before) this.fx.level(LV_RIGHT - 2.5 * GLYPH, ROW1_Y + GLYPH / 2);
      else if (this.scene.game.loop.frame % 4 === 0) this.fx.spark(this.exp.endX(), BAR_TOP + BAR_H / 2, 7);
    } else {
      this.showLevel(now.level);
      const share = now.level % 1;
      this.nearLevel = share >= NEAR_LEVEL && !calm() ? this.nearLevel + dt : 0;
      if (this.nearLevel > NEAR_LEVEL_MS) {
        this.nearLevel = 0;
        this.runGlint(share);
      }
    }

    for (const slot of STAT_SLOTS) {
      const [a, b] = [was.stats[slot.key], now.stats[slot.key]];
      if (a === b) continue;
      const w = this.statValues[slot.key].width;
      this.fx.arrow(`${slot.key}-arrow`, slot.valueX + w + 2, ROW2_Y, b > a);
      if (b > a) this.fx.glint(slot.key, slot.x, slot.valueX + w - slot.x, GLINT_Y, 0x4ade80);
    }
    if (now.quest !== was.quest) this.underline("quest", 0xfb923c);
    if (now.caught > was.caught) {
      const t = this.lines.caught;
      this.fx.glint("caught", CAUGHT_X, t.width, ROW1_Y + GLYPH + 4, 0x67e8f9);
      for (let i = 0; i < 3; i++) this.fx.spark(CAUGHT_X + t.width - GLYPH / 2, ROW1_Y + GLYPH + 6, 14);
    }
    if (now.meal && now.meal !== was.meal) this.underline("meal", 0xfdba74);
    if (now.blessing && now.blessing !== was.blessing) this.underline("blessing", 0xc4b5fd);
    this.redraw(dt);
  }

  private redraw(dt: number): void {
    this.fx.step(dt);
    // each steps, whichever moved
    const moved = [this.hp.step(dt), this.mp.step(dt), this.exp.step(dt)];
    if (!moved.includes(true)) return;
    this.fills.clear();
    for (const gauge of [this.exp, this.hp, this.mp]) gauge.draw(this.fills);
  }

  // straight to `now`, nothing trailing
  private settle(now: Seen, low: boolean): void {
    this.hp.set(barShare(now.hp, GameState.effMaxHp(), STAT_BAR_W), true, low);
    this.mp.set(barShare(now.mp, GameState.player.maxMp, STAT_BAR_W), true);
    this.set(this.lines.gold, `G ${now.gold}`);
    this.showLevel(now.level);
    this.redraw(0);
  }

  // LV and the EXP bar at `level`, its fraction the bar's share
  private showLevel(level: number): void {
    this.set(this.lines.lv, `LV ${Math.floor(level)}`);
    // its end on the 2px grid: a share of it in whole art cells
    this.exp.set(Math.round(((level % 1) * EXP_BAR_W) / ART_PX) / (EXP_BAR_W / ART_PX), true);
  }

  // the light run under row 2's line, with a glint at its end
  private underline(line: "quest" | "meal" | "blessing", color: number): void {
    const t = this.lines[line];
    const left = t.x - t.originX * t.width;
    this.fx.glint(line, left, t.width, GLINT_Y, color);
    this.fx.spark(left + t.width, GLINT_Y - 2, 4);
  }

  // a level close by: a soft light along what is filled
  private runGlint(share: number): void {
    const w = share * EXP_BAR_W;
    this.fx.live.play(
      900,
      (g, t) => {
        const at = EXP_BAR_X + Math.round((easeOut(t) * (w + 24) - 24) / ART_PX) * ART_PX;
        for (let i = 0; i < 3; i++) {
          const x = Math.max(EXP_BAR_X, at + i * 8);
          const end = Math.min(EXP_BAR_X + w, at + (i + 1) * 8);
          if (end > x) g.fillStyle(0xffffff, [0.25, 0.7, 0.35][i]).fillRect(x, BAR_TOP, end - x, BAR_H);
        }
      },
      "near",
    );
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

// a figure on its way from one value to another
interface Run {
  from: number;
  to: number;
  ms: number;
  t: number;
}
const startRun = (from: number, to: number, size: number, [least, most]: readonly [number, number]): Run => ({
  from,
  to,
  ms: calm() ? 1 : least + (most - least) * Math.min(1, size),
  t: 0,
});
const runAt = (r: Run): number => (r.t >= 1 ? r.to : r.from + (r.to - r.from) * easeOut(r.t));
const stepRun = (r: Run, dt: number): number => {
  r.t = Math.min(1, r.t + dt / r.ms);
  return runAt(r);
};

// the hero's level and the share of the way to the next as one number: 12.4
const levelNow = (): number => {
  const p = GameState.player;
  return p.level + Math.min(0.999, Math.max(0, p.exp / expToNext(p.level)));
};

function seeNow(): Seen {
  const p = GameState.player;
  const { spd, crit, regen } = GameState.attrs();
  return {
    slot: GameState.saveSlot,
    name: p.name,
    gold: GameState.gold,
    level: levelNow(),
    hp: p.hp,
    mp: p.mp,
    stats: { atk: GameState.effAtk(), def: GameState.effDef(), spd, crit, regen },
    quest: questLabel(GameState.quest),
    caught: GameState.caughtSpecies(),
    meal: GameState.meal?.key ?? "",
    blessing: GameState.blessing?.key ?? "",
  };
}
