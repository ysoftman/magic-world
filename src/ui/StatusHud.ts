import type Phaser from "phaser";
import type { BoardState } from "../boardRank";
import { GAME_WIDTH } from "../config";
import { MEALS } from "../cooking";
import { clock, expToNext, GameState, isNight, type QuestState } from "../gameState";
import { currentObjective } from "../objective";
import { ART_PX, gridOutline, makeTexture, type PixelMap, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { BLESSINGS } from "../shrine";
import { type Region, type Weather, weatherToday } from "../weather";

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
  exp: "#86efac",
  meal: "#fdba74",
  blessing: "#c4b5fd",
};

// The EXP bar runs x 516..1256 on row 2; while a meal (cooking.ts) is on,
// its tag and battles left take the bar's right end instead: a stacked meal's
// "FEAST 14" (MEAL_LEFT_MAX) is 160px right-aligned at 1256 (from 1096), the
// bar stops 16px short of it.
const EXP_BAR_X = 516;
const EXP_BAR_W = 740;
const MEAL_TAG_RIGHT = 1256;
const MEAL_TAG_W = 160;
// A shrine's blessing (shrine.ts) is a tag of the same kind, "STONE 6" 140px
// at most: alone it has the meal's place, with a meal it sits 20px left of the
// meal's widest (x 936..1076). The bar stops 16px short of the leftmost tag:
// 564px under the meal, 584px under the blessing, 404px under both.
const BLESSING_TAG_W = 140;
const TAG_GAP = 20;
const expBarW = (meal: boolean, blessing: boolean): number =>
  !meal && !blessing
    ? EXP_BAR_W
    : MEAL_TAG_RIGHT - (meal ? MEAL_TAG_W : 0) - (blessing ? BLESSING_TAG_W : 0) - (meal && blessing ? TAG_GAP : 0) - 16 - EXP_BAR_X;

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
// as wide as "HP 999/999" over them (10 x 20)
const STAT_BAR_W = 200;

// Compact top-of-screen overlay: colored stat segments on row 1, quest/caught
// and the EXP bar on row 2, HP/MP thin bars under the values. Everything is
// scroll-locked and drawn above the night/dungeon overlays so it stays legible;
// a sun/moon image in the top-right corner marks the day/night state.
export class StatusHud {
  private scene: Phaser.Scene;
  private panel!: Phaser.GameObjects.Rectangle;
  private accent!: Phaser.GameObjects.Rectangle;
  private hpBar!: Phaser.GameObjects.Rectangle;
  private mpBar!: Phaser.GameObjects.Rectangle;
  private barTracks: Phaser.GameObjects.Rectangle[] = [];
  private expTrack!: Phaser.GameObjects.Rectangle;
  private expBar!: Phaser.GameObjects.Rectangle;
  private dayNightIcon!: Phaser.GameObjects.Image;
  private region: Region | null;
  private lastIcon = "";
  private segments: PixelText[] = [];
  private lastTexts: string[] = [];
  private lastColors: string[] = [];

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
      0xffffff,
    );
    this.accent = scene.add.rectangle(0, 0, GAME_WIDTH, 4, 0xfbbf24, 0.9).setOrigin(0, 0).setScrollFactor(0).setDepth(111);

    this.makeDayNightTextures();
    this.dayNightIcon = scene.add
      .image(GAME_WIDTH - 24, 26, "sun")
      .setOrigin(1, 0.5)
      .setScale(0.5)
      .setScrollFactor(0)
      .setDepth(111);

    // Row 1 is laid out on even 40px-gap slots between 24px side margins,
    // using each segment's max span so the gaps stay uniform at max values
    // (size-5 font = 20px/char, name reserves 12 chars):
    // name(240) | LV(100, right-anchored) | HP(200) | MP(200) | G(120) |
    // clock(100, right-anchored) | icon(32).
    this.addSegment(24, 14, 5, COLORS.name);
    this.addSegment(404, 14, 5, COLORS.lv, 1);
    this.addSegment(444, 14, 5, COLORS.hp);
    this.addSegment(684, 14, 5, COLORS.mp);
    this.addSegment(924, 14, 5, COLORS.gold);
    this.addSegment(1184, 14, 5, COLORS.time, 1);
    this.addSegment(24, 58, 5, COLORS.quest);
    this.addSegment(248, 58, 5, COLORS.caught);
    this.addSegment(452, 58, 5, COLORS.exp);
    this.addSegment(MEAL_TAG_RIGHT, 58, 5, COLORS.meal, 1);
    this.addSegment(MEAL_TAG_RIGHT, 58, 5, COLORS.blessing, 1);

    // y 44..50, 6px: a 5px bar was half an art cell off the 2px grid. Each
    // on a dark track as wide as its figures at their widest ("HP 999/999",
    // 200px; MP's ends at x=884, 40px short of G): bare and 192px, a full
    // bar under "HP 900/900" stopped short of the text and read as not full,
    // and nothing showed how long a full one was.
    this.barTracks = [444, 684].map((x) =>
      scene.add.rectangle(x, 47, STAT_BAR_W, 6, BAR_TRACK, 1).setOrigin(0, 0.5).setScrollFactor(0).setDepth(110),
    );
    this.hpBar = scene.add.rectangle(444, 47, STAT_BAR_W, 6, 0x4ade80, 1).setOrigin(0, 0.5).setScrollFactor(0).setDepth(110);
    this.mpBar = scene.add.rectangle(684, 47, STAT_BAR_W, 6, 0x60a5fa, 1).setOrigin(0, 0.5).setScrollFactor(0).setDepth(110);
    this.expTrack = scene.add.rectangle(EXP_BAR_X, 68, EXP_BAR_W, 8, BAR_TRACK, 1).setOrigin(0, 0.5).setScrollFactor(0).setDepth(110);
    this.expBar = scene.add.rectangle(EXP_BAR_X, 68, EXP_BAR_W, 8, 0x22c55e, 1).setOrigin(0, 0.5).setScrollFactor(0).setDepth(110);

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

  private addSegment(x: number, y: number, size: number, color: string, originX = 0): void {
    const t = this.scene.add.pixelText(x, y, "", retroStyle(size, color)).setOrigin(originX, 0).setScrollFactor(0).setDepth(111);
    this.segments.push(t);
    this.lastTexts.push("");
    this.lastColors.push("");
  }

  setVisible(visible: boolean): void {
    this.panel.setVisible(visible);
    this.accent.setVisible(visible);
    for (const t of this.barTracks) t.setVisible(visible);
    this.expTrack.setVisible(visible);
    this.hpBar.setVisible(visible);
    this.mpBar.setVisible(visible);
    this.expBar.setVisible(visible);
    this.dayNightIcon.setVisible(visible);
    for (const t of this.segments) t.setVisible(visible);
  }

  isVisible(): boolean {
    return this.panel.visible;
  }

  forceRefresh(): void {
    this.lastTexts = this.lastTexts.map(() => "");
    this.lastColors = this.lastColors.map(() => "");
  }

  update(): void {
    const p = GameState.player;
    const q = GameState.quest;
    const maxHp = GameState.effMaxHp();
    const hpRatio = maxHp > 0 ? p.hp / maxHp : 0;
    const hpColor = hpRatio < 0.25 ? "#ef4444" : hpRatio < 0.5 ? "#fbbf24" : COLORS.hp;

    this.setSegment(0, p.name, COLORS.name);
    this.setSegment(1, `LV ${p.level}`, COLORS.lv);
    this.setSegment(2, `HP ${p.hp}/${maxHp}`, hpColor);
    this.setSegment(3, `MP ${p.mp}/${p.maxMp}`, COLORS.mp);
    this.setSegment(4, `G ${GameState.gold}`, COLORS.gold);
    this.setSegment(5, clock(), COLORS.time);
    this.setSegment(6, questLabel(q), COLORS.quest);
    // species caught, counted as the bestiary's "CAUGHT n/13" counts them —
    // the number of catches (repeats and rare ones too) read 15 beside its
    // 12/13. No "/13" here: "CAUGHT 13/13" (240px from x=248) would run
    // into EXP at 452; "CAUGHT 13" ends at 428
    this.setSegment(7, `CAUGHT ${GameState.caughtSpecies()}`, COLORS.caught);
    this.setSegment(8, "EXP", COLORS.exp);
    const meal = GameState.meal;
    this.setSegment(9, meal ? `${MEALS[meal.key].tag} ${meal.left}` : "", COLORS.meal);
    const blessing = GameState.blessing;
    this.setSegment(10, blessing ? `${BLESSINGS[blessing.key].name} ${blessing.left}` : "", COLORS.blessing);
    this.segments[10].setX(MEAL_TAG_RIGHT - (meal ? MEAL_TAG_W + TAG_GAP : 0));

    // Re-read every frame, swapped only on a change: weatherToday() is a hash
    // of the day number, so the icon follows the weather over midnight (and
    // a rest() that jumps to the next dawn) with nothing to subscribe to.
    const icon = skyIcon(this.region ? weatherToday(this.region) : null, isNight());
    if (icon !== this.lastIcon) {
      this.lastIcon = icon;
      this.dayNightIcon.setTexture(icon);
    }

    // each bar's end on the 2px grid: a share of it in whole art cells
    const cells = (share: number, w: number, of = w): number => (Math.round((Math.max(0, share) * w) / ART_PX) * ART_PX) / of;
    this.hpBar.setScale(barShare(p.hp, maxHp, STAT_BAR_W), 1);
    this.mpBar.setScale(barShare(p.mp, p.maxMp, STAT_BAR_W), 1);
    const barW = expBarW(!!meal, !!blessing);
    this.expTrack.setScale(barW / EXP_BAR_W, 1);
    this.expBar.setScale(cells(Math.min(1, p.exp / expToNext(p.level)), barW, EXP_BAR_W), 1);
  }

  private setSegment(index: number, text: string, color: string): void {
    if (text === this.lastTexts[index] && color === this.lastColors[index]) return;
    this.lastTexts[index] = text;
    this.lastColors[index] = color;
    this.segments[index].setText(text).setColor(color);
  }
}
