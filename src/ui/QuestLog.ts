import Phaser from "phaser";
import { ringStep } from "../art/marks";
import { BOARD_PAY_STEP, boardGift, boardJobs, boardRankDue, boardRankName, nextBoardRank } from "../boardRank";
import { DEEDS } from "../bounties";
import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { canDeliver, deliveryReward, materialName, todaysDelivery } from "../delivery";
import { FAVOR_GIVERS, favorProgress, favorStatus, favorStep } from "../favors";
import { econDay, GameState } from "../gameState";
import { allSpeciesCaught, CATCHABLE } from "../monsters";
import { BOSS_LEVEL, type QuestStep, type QuestStepId, questSteps } from "../objective";
import { OMEN_REGION_NAMES, OMENS, omenOn } from "../omen";
import { PEDDLER_REGION_NAMES, peddlerRegion } from "../peddler";
import { perkDue, perkLine } from "../perks";
import { bodyStyle, DIM_TEXT, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { SEAL_REGIONS, sealsDone } from "../seals";
import { SHARDS_TOTAL } from "../shards";
import { tipTold } from "../unlockTips";
import { bindKeyHint, keyHint } from "./Gamepad";
import { addMark, setMark } from "./markArt";
import { panelFrame } from "./panelFrame";
import { hudRow2Cover, showHudRow2Cover } from "./StatusHud";
import { hideTouchButtons } from "./TouchControls";

// Rows are pooled, sized to the most each column can ever hold at once.
// IN PROGRESS: up to 5 ELDER steps (all four bosses can fall before any is
// reported, with the slime hunt still open; CATCH EVERY BEAST only shows once
// the KING SLIME and MOSS GOLEM rewards are paid), 1 HUNTER job (each is
// offered only after the previous one pays out), the bounty and the
// delivery: 8. COMPLETED: 5 ELDER steps, the bestiary, 5 HUNTER jobs, the
// bounty and the delivery: 13. The townsfolk's favors come after all of
// that (up to 3 taken on plus one "need help" row, 3 finished chains): they
// have no deadline, so when a column overflows they are what gives way to a
// last "+N MORE" row. A new quest line needs these (and the gaps below, or
// PANEL_H) bumped, or has to sit behind the favors. The board's rank
// (boardRank.ts) sits after the delivery, ahead of the favors: with it the
// worst case is 9, and only that one (five ELDER steps open at once) puts
// the rank itself behind "+N MORE".
const ACTIVE_ROWS = 8;
const DONE_ROWS = 13;

// The panel spans x 60..1220: it ends where the touch menu column starts
// (x>=1222), like the other panels. Widths (Press Start 2P: chars x size x
// 4px; the details' bodyStyle(22): 14px a glyph), against at least a 20px
// inner margin:
// - a row's mark (markArt.ts), 16px, at each column's left edge, x 84..100
//   and 716..732, its text 8px after it
// - IN PROGRESS title, retroStyle(5): "DELIVERY: 4 SPIDER SILK" 23 x 20 = 460,
//   x 108..568, leaving 20px before the right-aligned "READY" at 588..688.
//   A boss step's "LV24!" is as long; its longest title, "SLAY THE GLACIER
//   GOLEM", 22 x 20 = 440, ends at 548
// - its detail, bodyStyle(22): "ONE MAGMA SLIME, FIRE IMP, SALAMANDER" 37 x
//   14 = 518, x 108..626, 90px short of the COMPLETED column at 716
// - COMPLETED, retroStyle(5): "DELIVERY: 4 SPIDER SILK" 460px, x 740..1200,
//   20px inside the panel's 1220 edge
// Heights (Press Start 2P lines measure exactly 1em; a detail's caps sit
// -7..+8 of its y, descenders to +11): 8 two-line rows 56px apart end at
// PANEL_TOP+575 (the last detail line), 27px clear of the close hint's top
// (PANEL_TOP+602). A detail sits 22px under its title: its caps start 5px
// under the title's glyphs and end 16px over the next title's (at 26 it was
// 9 and 12, and a detail read as either's); 13 one-line rows 34px apart (36 until the
// SILK job made it 13) end at PANEL_TOP+568. The 640px panel leaves 40px
// above and below.
const PANEL_W = 1160;
const PANEL_H = 640;
const PANEL_LEFT = GAME_WIDTH / 2 - PANEL_W / 2;
const PANEL_TOP = GAME_HEIGHT / 2 - PANEL_H / 2;
const ACTIVE_X = PANEL_LEFT + 24;
const PROGRESS_R = PANEL_LEFT + 628;
const DONE_X = PANEL_LEFT + 656;
// a mark's middle, and the text after it, from its column's left edge
const MARK_DX = 8;
const ACTIVE_TEXT_X = ACTIVE_X + 24;
const DONE_TEXT_X = DONE_X + 24;
// 14px under the perks' line and 18 over the first row: at +100 the header sat
// 6px under the one and 26 over what it heads
const HEADER_Y = PANEL_TOP + 108;
const ROW_Y = PANEL_TOP + 150;
const ACTIVE_GAP = 56;
const DETAIL_DY = 22;
const DONE_GAP = 34;

const PROGRESS_COLOR = "#ffd166";
const READY_COLOR = "#4ade80";
const HINT_COLOR = "#8ecbff";
// a boss's level while the hero is under it: the HARD tag's soft red, 8.4:1
// on the panel. Not colour alone: the "!" after it says so too.
const UNDER_LEVEL_COLOR = "#ff8a8a";

interface Objective {
  title: string;
  // reward collected: the row moves to the COMPLETED column
  done: boolean;
  // goal met but the reward is still waiting with `giver`
  ready: boolean;
  // "3/5", "NEW", a boss's level ("LV18", "LV18!" while the hero is under it,
  // first run only, BOSS_LEVEL), or ""
  progress: string;
  // the progress slot's colour when not READY; PROGRESS_COLOR if unset
  progressColor?: string;
  giver: string;
  hint: string; // where to go while the goal is still open
  // what stands before an open row (markArt.ts): how far a count has come, a
  // boss, or something new; a READY one's is a gift whatever this says
  mark?: string;
}

// a count toward a goal, as its row's figures and its ring. Counters are
// unbounded in GameState and clamped here, the same display-time clamp the
// NPCs use.
const tally = (have: number, need: number): Pick<Objective, "progress" | "mark"> => ({
  progress: `${Math.min(have, need)}/${need}`,
  mark: `ring-${ringStep(have, need)}`,
});

// The journal's words for each chain step; which steps show and in what state
// is objective.ts's questSteps(), the same judgment the HUD slot and minimap
// marker pick their one step from.
const STEP_TEXT: Record<QuestStepId, { title: string; hint: string }> = {
  slimes: { title: "HUNT 5 SLIMES", hint: "SLIMES LURK IN THE TALL GRASS" },
  king: { title: "SLAY THE KING SLIME", hint: "IT WAITS DEEP IN THE CAVE" },
  moss: { title: "SLAY THE MOSS GOLEM", hint: "IT LURKS IN THE FOREST" },
  glacier: { title: "SLAY THE GLACIER GOLEM", hint: "IT SLEEPS PAST THE SNOW PASS" },
  drake: { title: "SLAY THE FLAME DRAKE", hint: "IT RULES THE VOLCANO" },
  bats: { title: "SLAY 4 BATS", hint: "BATS NEST IN THE CAVE" },
  catch: { title: "CATCH 3 NEW BEASTS", hint: "THROW CANDY IN BATTLE" },
  silk: { title: "BRING 3 SPIDER SILK", hint: "THE FOREST'S SPIDERS DROP IT" },
  yetis: { title: "SLAY 3 YETIS", hint: "YETIS ROAM PAST THE SNOW PASS" },
  fire: { title: "CATCH EACH FIRE BEAST", hint: "ONE MAGMA SLIME, FIRE IMP, SALAMANDER" },
};

// a HUNTER job not taken yet: only say work is waiting
const OFFER: Objective = {
  title: "THE HUNTER HAS A JOB",
  done: false,
  ready: false,
  progress: "NEW",
  mark: "new",
  giver: "HUNTER",
  hint: "TALK TO THE HUNTER",
};

// The chain steps come from questSteps(); the bestiary and bounty rows aren't
// part of that chain and are judged here, mirroring the ELDER's and the
// BOUNTY BOARD's own branches in TownScene.
function objectives(): Objective[] {
  const q = GameState.quest;
  // a boss's tuned level (objective.ts BOSS_LEVEL), so an open region's lair
  // isn't walked into six levels short. HARD MODE raises the bosses and
  // keeps the hero's level, so the number means nothing there: first run only
  const level = (s: QuestStep): Pick<Objective, "progress" | "progressColor" | "mark"> => {
    const lv = GameState.ngPlus === 0 ? BOSS_LEVEL[s.id] : undefined;
    if (lv === undefined) return { progress: "", mark: "boss" };
    const under = GameState.player.level < lv;
    return {
      progress: `LV${lv}${under ? "!" : ""}`,
      progressColor: under ? UNDER_LEVEL_COLOR : undefined,
      mark: under ? "boss-over" : "boss",
    };
  };
  const row = (s: QuestStep): Objective =>
    s.state === "offered"
      ? OFFER
      : {
          ...STEP_TEXT[s.id],
          done: s.state === "done",
          ready: s.state === "ready",
          ...(s.need > 0 ? tally(s.have, s.need) : level(s)),
          giver: s.giver,
        };
  const steps = questSteps(q, GameState.caught).filter((s) => s.state !== "hidden");
  const list = steps.filter((s) => s.giver === "ELDER").map(row);
  // the ELDER neither mentions nor pays the bestiary reward until the forest
  // reward is handed over, even if every beast is already caught
  if (q.forestReward) {
    const caught = GameState.caughtSpecies();
    list.push({
      title: "CATCH EVERY BEAST",
      done: q.bestiaryReward,
      ready: allSpeciesCaught(GameState.caught),
      ...tally(caught, CATCHABLE.length),
      giver: "ELDER",
      hint: "THROW CANDY IN BATTLE",
    });
  }
  list.push(...steps.filter((s) => s.giver === "HUNTER").map(row));

  // the board rerolls on its first read of a new day (rollBountyIfStale) — a
  // write the journal must not make, so a missing or yesterday's bounty just
  // points the player at the board
  const b = GameState.bounty;
  if (!b || b.day !== econDay()) {
    list.push({
      title: "DAILY BOUNTY",
      done: false,
      ready: false,
      progress: "NEW",
      mark: "new",
      giver: "BOUNTY BOARD",
      hint: "CHECK THE BOUNTY BOARD",
    });
  } else {
    list.push({
      title: `BOUNTY: ${b.target}`,
      done: b.claimed,
      ready: b.have >= b.need,
      ...tally(b.have, b.need),
      giver: "BOUNTY BOARD",
      // a deed's line says how (bounties.ts), a kill bounty's that it is the day's
      hint: b.kind ? `${DEEDS[b.kind].hint} - ${b.reward}G` : `REWARD ${b.reward}G - TODAY ONLY`,
    });
  }
  // today's request even before the board is read: todaysDelivery() works it
  // out without writing, the same answer the board will freeze. Progress is
  // what's in the bag, so READY means it can be handed in now.
  const d = todaysDelivery();
  const pay = deliveryReward(d.material, d.need);
  list.push({
    title: `DELIVERY: ${d.need} ${materialName(d.material)}`,
    done: d.done,
    ready: canDeliver(d),
    ...tally(GameState.inventory[d.material], d.need),
    giver: "BOUNTY BOARD",
    hint: `PAYS ${pay.gold}G${pay.bomb ? " + BOMB" : ""} - TODAY ONLY`,
  });
  // the board's rank (boardRank.ts): what the two rows above add up to. The
  // title is at most 21 glyphs ("BOUNTY RANK: CHAMPION"), the hint 36
  // ("LEGEND: ATK +2 DEF +2, BOUNTIES +10%"); READY when the board has the
  // next rank to hand over, COMPLETED at LEGEND.
  const rank = nextBoardRank(GameState);
  list.push({
    title: `BOUNTY RANK: ${boardRankName(GameState.boardRank)}`,
    done: !rank,
    ready: boardRankDue(GameState),
    ...(rank ? tally(boardJobs(GameState), rank.jobs) : { progress: "" }),
    giver: "BOUNTY BOARD",
    hint: rank ? `${rank.name}: ${boardGift(rank)}, BOUNTIES +${Math.round(BOARD_PAY_STEP * 100)}%` : "",
  });
  // the townsfolk (favors.ts): each favor taken on, a finished chain, and
  // one row for whoever still has one to offer ("ASK BY DAY: FARMER, FISHER,
  // TRAVELER" is 36 glyphs, 504px)
  for (const key of FAVOR_GIVERS) {
    const status = favorStatus(key);
    const step = favorStep(key);
    const giver = key.toUpperCase();
    if (status === "done") {
      list.push({ title: `${giver}'S FAVORS`, done: true, ready: false, progress: "", giver, hint: "" });
    } else if (step && (status === "open" || status === "ready")) {
      const { have, need } = favorProgress(key);
      list.push({ title: step.title, done: false, ready: status === "ready", ...tally(have, need), giver, hint: step.hint });
    }
  }
  const asking = FAVOR_GIVERS.filter((k) => favorStatus(k) === "offer").map((k) => k.toUpperCase());
  if (asking.length > 0) {
    list.push({
      title: "TOWNSFOLK NEED HELP",
      done: false,
      ready: false,
      progress: "NEW",
      mark: "new",
      giver: "",
      hint: `ASK BY DAY: ${asking.join(", ")}`,
    });
  }
  return list;
}

// a column's rows, or all but the last of them and a "+N MORE" in its place
function fit<T>(rows: T[], cap: number, more: (n: number) => T): T[] {
  return rows.length > cap ? [...rows.slice(0, cap - 1), more(rows.length - cap + 1)] : rows;
}

// shown in place of an empty IN PROGRESS column: with every quest line paid
// out and today's bounty claimed, tomorrow's bounty is all that's left
const ALL_DONE: Objective = {
  title: "ALL CAUGHT UP!",
  done: false,
  ready: false,
  progress: "",
  mark: "done",
  giver: "",
  hint: "A NEW BOUNTY IS POSTED EACH DAY",
};

interface ActiveRow {
  mark: Phaser.GameObjects.Image;
  title: PixelText;
  progress: PixelText;
  detail: PixelText;
}

// Quest journal shown with Q: what's still open (with progress and where to
// go, or who to report to once it's met) beside what's already paid out.
// Read-only over GameState. Same dim + panel modal as AchievementsUI, held in
// one container so open/close is a single visibility flip; ESC closes, and Q
// through FieldPanels (only FieldKeys tells a q from :q's).
export class QuestLog {
  private scene: Phaser.Scene;
  private active = false;
  private root: Phaser.GameObjects.Container;
  // the HUD's second row, whose ends show beside the panel (StatusHud.ts)
  private hudCover: Phaser.GameObjects.Rectangle;
  private title: PixelText;
  private hard: PixelText;
  private perks: PixelText;
  private stars: PixelText;
  private peddler: PixelText;
  private omen: PixelText;
  private activeRows: ActiveRow[] = [];
  private doneRows: PixelText[] = [];
  private doneMarks: Phaser.GameObjects.Image[] = [];
  private closeQueued = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const text = (x: number, y: number, size: number, color: string, value = ""): PixelText =>
      scene.add.pixelText(x, y, value, retroStyle(size, color)).setOrigin(0, 0.5);

    for (let i = 0; i < ACTIVE_ROWS; i++) {
      const y = ROW_Y + i * ACTIVE_GAP;
      this.activeRows.push({
        mark: addMark(scene, ACTIVE_X + MARK_DX, y, "new"),
        title: text(ACTIVE_TEXT_X, y, 5, "#ffffff"),
        progress: text(PROGRESS_R, y, 5, PROGRESS_COLOR).setOrigin(1, 0.5),
        detail: scene.add.pixelText(ACTIVE_TEXT_X, y + DETAIL_DY, "", bodyStyle(22, HINT_COLOR)).setOrigin(0, 0.5),
      });
    }
    for (let i = 0; i < DONE_ROWS; i++) {
      this.doneMarks.push(addMark(scene, DONE_X + MARK_DX, ROW_Y + i * DONE_GAP, "done"));
      this.doneRows.push(text(DONE_TEXT_X, ROW_Y + i * DONE_GAP, 5, "#7fbf7f"));
    }
    // 5 x 32 = 160px, x=560..720. A replay's "HARD 99" is a tag after it on
    // its baseline, retroStyle(4): 112px from x=736, to 848. As part of a
    // title ("QUEST JOURNAL  HARD 9", 672px from x=304) it reached within
    // 12px of the omen's line left of it and ran under the PEDDLER's.
    this.title = scene.add.pixelText(GAME_WIDTH / 2, PANEL_TOP + 40, "QUEST", retroStyle(8, "#ffd166")).setOrigin(0.5);
    this.hard = scene.add.pixelText(GAME_WIDTH / 2 + 96, PANEL_TOP + 56, "", retroStyle(4, "#ff8a8a")).setOrigin(0, 1);

    // The perks taken (perks.ts), or that one is waiting, on a line between
    // the title (to PANEL_TOP+56) and the column headers (from +96): y 66..82
    // at retroStyle(4). "PERKS: MIGHT VIGOR TRADE SURGE FLEET TAMER BREAK",
    // the longest seven, is 46 x 16 = 736px, x 272..1008.
    this.perks = scene.add.pixelText(GAME_WIDTH / 2, PANEL_TOP + 74, "", retroStyle(4, "#c4b5fd")).setOrigin(0.5);

    // Either side of the title, two rows of retroStyle(4) 26px apart (y
    // 10..26 and 36..52; the title's glyphs run 24..56, the perks' line
    // 66..82). Three rows a side at a 20px pitch (a "PEDDLER TODAY" heading
    // over the field's name, and each field's shards as "C3 F3 S3 V3"
    // between the two counts) read as one small block each.
    // Right: the star shards found (shards.ts), "STARS 12/12" (176px, x
    // 1020..1196, 24 inside the panel's edge and 156px right of a replay's
    // HARD tag), over the seals whose keepers are gone (seals.ts),
    // "SEALS 4/4".
    this.stars = scene.add
      .pixelText(PANEL_LEFT + PANEL_W - 24, PANEL_TOP + 10, "", retroStyle(4, "#8ecbff"))
      .setOrigin(1, 0)
      .setAlign("right")
      .setLineSpacing(10);

    // Left: where the PEDDLER is today (peddler.ts), "PEDDLER: VOLCANO" (16 x
    // 16 = 256px, x 84..340, 92px short of the title), over the day's omen
    // and its field (omen.ts), "GOLD: VOLCANO" (208px, x 84..292). Both end
    // over the perks' line (from y 66, which reaches x 272 at its longest).
    this.peddler = scene.add.pixelText(ACTIVE_X, PANEL_TOP + 10, "", retroStyle(4, "#4fd1c0"));
    this.omen = scene.add.pixelText(ACTIVE_X, PANEL_TOP + 36, "", retroStyle(4, "#fbbf24"));

    this.hudCover = hudRow2Cover(scene).setVisible(true);
    this.root = scene.add
      .container(0, 0, [
        this.hudCover,
        scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.5),
        // opaque: it reaches up over the HUD (y 0..88), whose lines showed through at 0.95
        panelFrame(scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, PANEL_W, PANEL_H, 0x0b0b2b, 1)),
        this.title,
        this.hard,
        this.perks,
        this.stars,
        this.peddler,
        this.omen,
        text(ACTIVE_X, HEADER_Y, 6, HINT_COLOR, "IN PROGRESS"),
        text(DONE_X, HEADER_Y, 6, HINT_COLOR, "COMPLETED"),
        ...this.activeRows.flatMap((r) => [r.mark, r.title, r.progress, r.detail]),
        ...this.doneMarks,
        ...this.doneRows,
        bindKeyHint(scene.add.pixelText(GAME_WIDTH / 2, PANEL_TOP + PANEL_H - 30, "", retroStyle(4, HINT_COLOR)), () =>
          keyHint("Q/ESC: CLOSE"),
        ).setOrigin(0.5),
      ])
      .setScrollFactor(0)
      .setDepth(150)
      .setVisible(false);

    // e.repeat is ignored so a held ESC doesn't close it again once the OS
    // key repeat kicks in
    const queueClose = (_k: Phaser.Input.Keyboard.Key, e: KeyboardEvent) => {
      if (!e.repeat) this.closeQueued = true;
    };
    scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC).on(Phaser.Input.Keyboard.Events.DOWN, queueClose);
  }

  open(): void {
    this.active = true;
    // cleared here (not in the constructor) so an ESC pressed while it was
    // shut (closing a talk) doesn't close it as it opens
    this.closeQueued = false;
    this.refresh();
    showHudRow2Cover(this.hudCover);
    this.root.setVisible(true);
    // on touch the d-pad sits on the last IN PROGRESS rows and Z on the tenth
    // COMPLETED one; this panel reads neither, only ESC/Q
    hideTouchButtons(this.scene, ["dpad", "z"]);
  }

  close(): void {
    this.active = false;
    this.root.setVisible(false);
    hideTouchButtons(this.scene, []);
  }

  isActive(): boolean {
    return this.active;
  }

  update(): void {
    if (!this.active) return;
    // S hides and shows the HUD under an open panel too: the cover follows
    showHudRow2Cover(this.hudCover);
    if (!this.closeQueued) return;
    this.closeQueued = false;
    this.close();
  }

  private refresh(): void {
    // a replay's chapters read the same as the first run's, so the cycle is
    // the one thing that tells the two journals apart
    this.hard.setText(GameState.ngPlus > 0 ? `HARD ${GameState.ngPlus}` : "");
    // Each corner line once what it counts has opened and the town's tip has
    // said so (fieldGates.ts, unlockTips.ts tipTold, as the fields' area line,
    // sceneCommon areaLeft): the shards after 3 wins, the seals and the
    // PEDDLER after the MOSS GOLEM (one tip, "seals"), the day's omen after the
    // GLACIER GOLEM. In a new game's first journal they stood as counters and
    // a field's name that nothing had named yet.
    this.stars.setText(
      [
        tipTold("shards") ? `STARS ${GameState.shards.length}/${SHARDS_TOTAL}` : "",
        tipTold("seals") ? `SEALS ${sealsDone(GameState.seals)}/${SEAL_REGIONS.length}` : "",
      ]
        .filter((line) => line)
        .join("\n"),
    );
    const peddler = tipTold("seals") ? peddlerRegion(econDay(), GameState) : null;
    this.peddler.setText(peddler ? `PEDDLER: ${PEDDLER_REGION_NAMES[peddler]}` : "");
    const omen = tipTold("omens") ? omenOn(econDay(), GameState) : null;
    this.omen.setText(omen ? `${OMENS[omen.kind].tag}: ${OMEN_REGION_NAMES[omen.region]}` : "");
    const taken = GameState.perks;
    this.perks
      .setText(
        perkDue(taken, GameState.player.level) ? "A PERK AWAITS: SEE THE ELDER" : taken.length > 0 ? `PERKS: ${perkLine(taken)}` : "",
      )
      .setColor(perkDue(taken, GameState.player.level) ? PROGRESS_COLOR : "#c4b5fd");
    const all = objectives();
    const open = all.filter((o) => !o.done);
    const done = all.filter((o) => o.done);
    const shown =
      open.length > 0
        ? fit(open, ACTIVE_ROWS, (n) => ({ ...ALL_DONE, title: `+${n} MORE`, mark: undefined, hint: "FINISH ONE TO SEE THE REST" }))
        : [ALL_DONE];
    this.activeRows.forEach((row, i) => {
      const o = shown[i];
      const mark = o?.ready ? "ready" : o?.mark;
      if (mark) setMark(row.mark, mark);
      row.mark.setVisible(!!mark);
      row.title.setText(o?.title ?? "");
      row.progress
        .setText(o ? (o.ready ? "READY" : o.progress) : "")
        .setColor(o?.ready ? READY_COLOR : (o?.progressColor ?? PROGRESS_COLOR));
      row.detail.setText(o ? (o.ready ? `REPORT TO THE ${o.giver}` : o.hint) : "").setColor(o?.ready ? READY_COLOR : HINT_COLOR);
    });
    const doneText = fit(
      done.map((o) => o.title),
      DONE_ROWS,
      (n) => `+${n} MORE`,
    );
    this.doneRows.forEach((row, i) => {
      const t = doneText[i];
      this.doneMarks[i].setVisible(i < done.length && !!t);
      row.setText(t ?? (i === 0 ? "NONE YET" : "")).setColor(t ? "#7fbf7f" : DIM_TEXT);
    });
  }

  destroy(): void {
    this.root.destroy();
    // keys are shared instances from kb.addKey (same keycode → same object);
    // destroying them would wipe other panels' listeners. Scene shutdown
    // already tears every Key down via KeyboardPlugin.removeAllKeys(true).
  }
}
