import type Phaser from "phaser";
import { AOE_SPLASH, COMBO_CAP, COMBO_PCT, DEFEND_HEAVY_MULT, PARRY_MULT, PERFECT_MULT } from "../battleRules";
import { GAME_WIDTH } from "../config";
import { LIMIT_MULT } from "../limit";
import { bodyStyle, retroStyle } from "../pixelart";
import { bindKeyHint, keyHint } from "./Gamepad";
import { panelFrame } from "./panelFrame";

// The battle's own help: what each thing on the battle screen is, a row
// each, under the names the screen itself uses (the gauge's LIMIT, the tags'
// CHG and >MOVE, the ATB window's READY: its bars have no name of their
// own, their rows say whose, HERO, ALLY, FOE). A first-time line
// (BattleScene tip) says a thing once and the field's "?" lists keys;
// nothing said again what the full LIMIT gauge was. Opened from the menu ("?", or a tap on the hint line's HELP), closed by
// any key or tap, so it costs a fight nothing unless asked for (the battle
// clock and the queued actions stand still while it is up).
//
// Sixteen rows of bodyStyle(22) (14px a glyph) at a 28px pitch (its 26px
// line and 2 more: set solid, the rows read as one block, and the 4 of the
// fifteen rows before READY's left no room for a sixteenth): a name
// padded to NAME_W and its line, 60 glyphs a row at most (840px, the
// dialogue box's measure), from x 220. The panel is opaque and runs
// x 24..1256, y 16..596: over both stat windows whole (x 32..1248, y 24..200;
// a narrower one left their borders and the names' tops showing round it),
// both menu rows (to 560) and the hint line (to 586), short of the message
// box (from 604). Title at 52, rows 84..530 (16 x 26 + 15 x 2 = 446px, as
// fifteen at 30 were), the close hint at 560 (552..568). The figures are the
// rules' own constants, so a retune rewrites its row. Sixteen is all there
// is room for: a pack's TARGET row (BattleScene cycleTarget, the gold mark
// of ui/FoePlates.ts) came in as EVADE went into ATK+ DEF+'s, the one tag
// all three are (the foe's buff); ALL (the tag beside an ALL move's name,
// battleRules AOE_SPLASH), under TARGET as it is the target's move that
// spreads, as CHG went into >MOVE's, both the foe's window telling what it
// does next. The green +HP a READY pops with REGEN (attributes.ts, BattleScene
// regenTick) came in as SWORDS went into its row, both what the hero brings
// that ITEMS (the bag) lists: SPD, CRIT and the sword's nature.
const PANEL_X = 24;
const PANEL_TOP = 16;
const PANEL_W = GAME_WIDTH - PANEL_X * 2;
const PANEL_H = 580;
const NAME_W = 10;
const ROW_GLYPHS = 60;
const ROW_GAP = 2;
const TEXT_X = (GAME_WIDTH - ROW_GLYPHS * 14) / 2;
const pct = (share: number): string => `${Math.round(share * 100)}%`;

const rows = (): [string, string][] => [
  // a pick before it is queued (BattleScene reserve), gold till it goes; the
  // touch line's cancel is on the hint line itself (TAP HERE:CANCEL). 59 / 58.
  [
    "READY",
    keyHint("Your bar full: act. Pick early: it waits (gold); ESC drops.", "Your bar full: act. Pick early: it waits (gold) till then."),
  ],
  ["TARGET", keyHint("T, SHIFT+T or a click: the gold-marked foe is hit.", "Tap a foe: the gold-marked one is the one you hit.")],
  ["ALL", `Hits every foe: the gold-marked in full, the rest ${pct(AOE_SPLASH)}.`],
  ["PARRY", keyHint(`Any key as a foe's blow lands: ${pct(PARRY_MULT)} damage.`, `Tap as a foe's blow lands: ${pct(PARRY_MULT)} damage.`)],
  [
    "PERFECT",
    keyHint(
      `Any key as FIGHT's frame shuts gold: +${pct(PERFECT_MULT - 1)}, +MP.`,
      `Tap as FIGHT's frame shuts gold: +${pct(PERFECT_MULT - 1)}, +MP.`,
    ),
  ],
  ["COMBO", `FIGHTs in a row: +${pct(COMBO_PCT)} each, up to +${pct(COMBO_PCT * COMBO_CAP)}.`],
  [
    "LIMIT",
    keyHint(`The bar under your name. Full: L, a x${LIMIT_MULT} blow.`, `The bar under your name. Full: tap it for x${LIMIT_MULT}.`),
  ],
  ["DEFEND", `DEF tag till you act: CHG or blast ${pct(DEFEND_HEAVY_MULT)}; COUNTER.`],
  [">MOVE CHG", "Its next move. CHG: DEFEND; PARRY it (no breath): it reels."],
  ["ATK+ DEF+", "Its buff. Spells cut DEF+. EVADE: next hit misses."],
  ["PSN BRN", "Tick as the tagged one's bar fills. CHL: ATK down."],
  ["REACTION", "BRN+ICE, CHL+BOLT, PSN+FIRE: the status bursts."],
  ["WEAK", "Its weak element (x1.5), once you fought one."],
  ["AMBUSH!", "Its back: a free FIGHT. OFF GUARD!: it hits first."],
  ["ELITE", "FIERCE, STURDY or SWIFT: tougher, richer loot."],
  ["+HP REGEN", "As your bar fills. SPD, CRIT and swords: see ITEMS."],
];

export class BattleHelp {
  private readonly panel: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene) {
    const body = (): string =>
      rows()
        .map(([name, line]) => name.padEnd(NAME_W) + line)
        .join("\n");
    this.panel = scene.add
      .container(0, 0, [
        panelFrame(scene.add.rectangle(GAME_WIDTH / 2, PANEL_TOP + PANEL_H / 2, PANEL_W, PANEL_H, 0x0b0b2b, 1)),
        scene.add.pixelText(GAME_WIDTH / 2, PANEL_TOP + 36, "BATTLE HELP", retroStyle(6, "#ffd166")).setOrigin(0.5),
        bindKeyHint(scene.add.pixelText(TEXT_X, PANEL_TOP + 68, "", bodyStyle(22, "#f5f5f5")).setLineSpacing(ROW_GAP), body),
        bindKeyHint(scene.add.pixelText(GAME_WIDTH / 2, PANEL_TOP + PANEL_H - 36, "", retroStyle(4, "#8ecbff")), () =>
          keyHint("ANY KEY: CLOSE", "TAP: CLOSE"),
        ).setOrigin(0.5),
      ])
      .setDepth(260)
      .setVisible(false);
  }

  get open(): boolean {
    return this.panel.visible;
  }

  show(): void {
    this.panel.setVisible(true);
  }

  hide(): void {
    this.panel.setVisible(false);
  }
}
